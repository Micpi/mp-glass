"""What counts as a habit, and what counts as a hand on a switch, without a Home Assistant installation."""
import asyncio
import datetime as dt
import importlib.util
from pathlib import Path
import random
import sys
import time
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import AsyncMock, MagicMock

ROOT = Path(__file__).parents[1] / "custom_components/mp_glass"


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


core = load("mp_habits_core", ROOT / "habits_core.py")
MONDAY = dt.date(2026, 11, 2)


def notes(book, entity, days, hour, minute, state="on", percent=40, sunset=None):
    for i, day in enumerate(days):
        at = dt.datetime.combine(day, dt.time(hour, minute)) + dt.timedelta(minutes=(i % 3) * 5)
        book.note(entity, at, state, percent, {} if percent is None else {"brightness": round(percent * 2.55)}, sunset(i, at) if sunset else None)


def week(count, start=MONDAY):
    days = [start + dt.timedelta(days=i) for i in range(21)]
    return [d for d in days if d.weekday() < 5][:count]


class HabitTests(unittest.TestCase):
    def test_five_evenings_of_the_week_make_one_habit_of_the_room(self):
        book, days = core.Notebook(), week(5)
        notes(book, "light.a", days, 19, 0, percent=40)
        notes(book, "light.b", days, 19, 5, percent=42)
        found = core.find_habits(book.notes, days[-1], lambda _e: "salon")
        self.assertEqual(len(found), 1)
        habit = found[0]
        self.assertEqual((habit["kind"], habit["days"], habit["weekdays"], habit["percent"], habit["times"]), ("light-on", "week", [0, 1, 2, 3, 4], 40, 5))
        self.assertTrue(19 * 60 <= habit["minute"] <= 19 * 60 + 15)
        self.assertEqual([t["entity_id"] for t in habit["entities"]], ["light.a", "light.b"])
        self.assertEqual(habit["entities"][0]["attributes"], {"brightness": 102})

    def test_four_evenings_or_scattered_hours_or_values_are_not_a_habit(self):
        book = core.Notebook()
        notes(book, "light.a", week(4), 19, 0)
        for i, day in enumerate(week(8)):
            notes(book, "light.b", [day], 8 + i, 0)
            notes(book, "light.c", [day], 20, 0, percent=10 + i * 12)
        self.assertEqual(core.find_habits(book.notes, week(8)[-1]), [])

    def test_every_day_the_weekend_alone_and_an_abandoned_habit(self):
        every = [MONDAY + dt.timedelta(days=i) for i in range(7)]
        book = core.Notebook()
        notes(book, "light.a", every, 19, 0)
        self.assertEqual([(h["days"], h["weekdays"]) for h in core.find_habits(book.notes, every[-1])], [("every", [])])
        self.assertEqual(core.find_habits(book.notes, every[-1] + dt.timedelta(days=6)), [])
        weekends = [d for d in (MONDAY + dt.timedelta(days=i) for i in range(21)) if d.weekday() >= 5]
        book = core.Notebook()
        notes(book, "light.a", weekends, 10, 0)
        self.assertEqual([(h["days"], h["weekdays"]) for h in core.find_habits(book.notes, weekends[-1])], [("weekend", [5, 6])])

    def test_after_midnight_stays_the_evening_before(self):
        book, days = core.Notebook(), week(5)
        for i, day in enumerate(days):
            at = dt.datetime.combine(day, dt.time(23, 50)) + dt.timedelta(minutes=i * 6)
            book.note("light.a", at, "off", None, {})
        habit = core.find_habits(book.notes, days[-1])[0]
        self.assertEqual((habit["kind"], habit["minute"], habit["weekdays"]), ("light-off", 2, [1, 2, 3, 4, 5]))

    def test_blinds_that_follow_the_sun(self):
        book, days = core.Notebook(), week(8)
        for i, day in enumerate(days):
            sunset = dt.datetime.combine(day, dt.time(18, 0)) - dt.timedelta(minutes=i * 5)
            book.note("cover.a", sunset + dt.timedelta(minutes=10), "closed", None, {"current_position": 0}, 10)
        habit = core.find_habits(book.notes, days[-1])[0]
        self.assertEqual((habit["kind"], habit["sunset"]), ("cover-closed", 10))

    def test_a_slide_is_one_gesture_and_keeps_its_last_value(self):
        book, at = core.Notebook(), dt.datetime(2026, 11, 2, 19, 0)
        for i, percent in enumerate((10, 30, 40)):
            book.note("light.a", at + dt.timedelta(minutes=i), "on", percent, {})
        self.assertEqual([(n["m"], n["p"]) for n in book.notes], [(15 * 60, 40)])

    def test_an_answer_holds_even_when_the_habit_drifts(self):
        book, days = core.Notebook(), week(6)
        notes(book, "light.a", days, 19, 0)
        habit = core.find_habits(book.notes, days[-1])[0]
        book.answer(habit, "no", 1000)
        book = core.Notebook(book.as_dict())
        self.assertTrue(book.answered({**habit, "id": "x", "minute": habit["minute"] + 40}))
        self.assertFalse(book.answered({**habit, "minute": habit["minute"] + 300}))
        self.assertEqual(book.quiet_until, 1000 + 20 * 3600)

    def test_off_and_forget_erase_what_was_noted(self):
        book = core.Notebook()
        notes(book, "light.a", week(5), 19, 0)
        book.switch(False)
        self.assertEqual(book.notes, [])
        self.assertFalse(book.note("light.a", dt.datetime(2026, 11, 2, 19), "on", 40, {}))
        self.assertFalse(core.Notebook(book.as_dict()).enabled)

    def test_a_full_notebook_is_read_quickly(self):
        random.seed(1)
        book = core.Notebook()
        for i in range(core.MAX_NOTES):
            day = MONDAY + dt.timedelta(days=i % 28)
            book.notes.append({"e": f"light.l{i % 20}", "d": day.isoformat(), "m": random.randrange(1440), "z": None, "s": random.choice(["on", "off"]), "p": None, "a": {}})
        start = time.perf_counter()
        core.find_habits(book.notes, MONDAY + dt.timedelta(days=27))
        self.assertLess(time.perf_counter() - start, 20)


def runtime_module():
    """habits.py with the few pieces of Home Assistant it touches."""
    def module(name, **values):
        made = ModuleType(name)
        made.__dict__.update(values)
        return made

    same = lambda f: f
    api = module("homeassistant.components.websocket_api", websocket_command=lambda _s: same, require_admin=same)
    names = {
        "voluptuous": module("voluptuous", Required=lambda k, **_: k, In=lambda v: v),
        "homeassistant": module("homeassistant"),
        "homeassistant.components": module("homeassistant.components", websocket_api=api),
        "homeassistant.const": module("homeassistant.const", EVENT_CALL_SERVICE="call_service", EVENT_STATE_CHANGED="state_changed", SUN_EVENT_SUNSET="sunset"),
        "homeassistant.core": module("homeassistant.core", callback=same),
        "homeassistant.helpers": module("homeassistant.helpers", area_registry=MagicMock(), device_registry=MagicMock(), entity_registry=MagicMock()),
        "homeassistant.helpers.event": module("homeassistant.helpers.event", async_track_time_change=MagicMock()),
        "homeassistant.helpers.storage": module("homeassistant.helpers.storage", Store=MagicMock()),
        "homeassistant.helpers.sun": module("homeassistant.helpers.sun", get_astral_event_date=lambda *_: None),
        "homeassistant.util": module("homeassistant.util", dt=SimpleNamespace(now=lambda: dt.datetime(2026, 11, 2, 19, 0))),
        "mpx": module("mpx", __path__=[str(ROOT)]),
    }
    kept = {name: sys.modules.get(name) for name in names}
    sys.modules.update(names)
    try:
        names["homeassistant.helpers"].entity_registry.async_get.return_value.async_get.return_value = None
        return load("mpx.habits", ROOT / "habits.py")
    finally:
        for name, value in kept.items():
            if value is None:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = value


habits = runtime_module()


def state(entity_id, value, /, **attributes):
    return SimpleNamespace(entity_id=entity_id, state=value, attributes=attributes, name=attributes.get("friendly_name", entity_id))


class WatchTests(unittest.TestCase):
    def setUp(self):
        self.rt = habits.HabitRuntime(MagicMock())
        self.rt.people = {"me": True, "addon": False}

    def change(self, old, new, user=None, parent=None, ident="c1"):
        self.rt.changed(SimpleNamespace(context=SimpleNamespace(id=ident, user_id=user, parent_id=parent), data={"entity_id": new.entity_id, "old_state": old, "new_state": new}))
        return [(n["e"], n["s"], n["p"]) for n in self.rt.book.notes]

    def call(self, domain, user=None, parent=None, ident="c1", **data):
        self.rt.called(SimpleNamespace(context=SimpleNamespace(id=ident, user_id=user, parent_id=parent), data={"domain": domain, "service_data": data}))

    def lamp(self, value="on", **attributes):
        return state("light.a", value, **attributes)

    def test_a_person_on_a_screen_and_a_hand_on_a_switch_are_noted(self):
        self.call("light", user="me", entity_id="light.a")
        self.assertEqual(self.change(self.lamp("off"), self.lamp(brightness=102), user="me"), [("light.a", "on", 40)])
        self.rt.book.notes = []
        self.assertEqual(self.change(self.lamp(brightness=102), self.lamp("off"), ident="c2"), [("light.a", "off", None)])

    def test_automations_scenes_and_addons_are_not_nor_what_the_device_reports_after_them(self):
        self.call("light", entity_id="light.a")
        self.assertEqual(self.change(self.lamp("off"), self.lamp(brightness=20)), [])
        self.assertEqual(self.change(self.lamp(brightness=20), self.lamp(brightness=200), ident="later"), [])
        self.rt.echoes = {}
        self.call("scene", user="me", ident="s1", entity_id="scene.soir")
        self.assertEqual(self.change(self.lamp("off"), self.lamp(), user="me", ident="s1"), [])
        self.rt.echoes = {}
        self.assertEqual(self.change(self.lamp("off"), self.lamp(), user="addon", ident="n1"), [])
        self.assertEqual(self.change(self.lamp("off"), self.lamp(), user="me", parent="p", ident="n2"), [])

    def test_a_time_automation_is_known_by_its_context(self):
        self.rt.program(SimpleNamespace(context=SimpleNamespace(id="a1")))
        self.assertEqual(self.change(self.lamp("off"), self.lamp(), ident="a1"), [])

    def test_an_unknown_account_is_looked_up_once(self):
        self.rt.hass.auth.async_get_user = AsyncMock(return_value=SimpleNamespace(system_generated=False))
        self.rt.hass.async_create_task = asyncio.run
        self.assertEqual(self.change(self.lamp("off"), self.lamp(), user="new"), [("light.a", "on", None)])
        self.assertTrue(self.rt.people["new"])

    def test_gates_groups_moves_and_returns_from_unavailable_are_left_out(self):
        blind = lambda value, **a: state("cover.a", value, device_class="shutter", supported_features=7, **a)
        self.assertEqual(self.change(blind("open", current_position=100), blind("closing", current_position=100), user="me"), [])
        self.assertEqual(self.change(blind("closing", current_position=3), blind("closed", current_position=0), ident="c2"), [("cover.a", "closed", None)])
        self.rt.book.notes = []
        for kind, name in (("garage", "Volet"), ("gate", "Volet"), (None, "Portail"), ("door", "x")):
            self.assertEqual(self.change(state("cover.g", "open", device_class=kind, friendly_name=name), state("cover.g", "closed", device_class=kind, friendly_name=name)), [])
        self.assertEqual(self.change(self.lamp("off", entity_id=["light.b"]), self.lamp(entity_id=["light.b"])), [])
        self.assertEqual(self.change(self.lamp("unavailable"), self.lamp()), [])


if __name__ == "__main__":
    unittest.main()
