"""Nexus notes what is set by hand at home and offers to make a habit of it (see habits_core.py for what a habit is).

Only lamps and blinds, only what a person did on a screen or on a switch: what an automation, a script or a scene sets
is left out. No name of who did it is kept, and nothing leaves Home Assistant.
"""
import logging
import re
import time

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.const import EVENT_CALL_SERVICE, EVENT_STATE_CHANGED, SUN_EVENT_SUNSET
from homeassistant.core import callback
from homeassistant.helpers import area_registry as ar, device_registry as dr, entity_registry as er
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.helpers.sun import get_astral_event_date
from homeassistant.util import dt as dt_util

from . import habits_core as core
from .const import DOMAIN
from .scenes_core import snapshot

_LOGGER = logging.getLogger(__name__)
KEY = "mp_glass_habits"
STORE_KEY = f"{DOMAIN}.nexus_habits"
DOMAINS = ("light.", "cover.")
SHADES = {"shutter", "blind", "curtain", "shade", "awning"}
# A cover that does not say what it is may be a gate: its name decides.
GATES = re.compile(r"garage|portail|portillon|porte|gate|door|tor\b|cancello|ворота", re.I)
# A lamp that fades or a blind that travels still reports after the order: those reports are not a hand on a switch.
ECHO_SECONDS = 180
SAVE_SECONDS = 60
MAX_CONTEXTS = 500


class HabitRuntime:
    def __init__(self, hass):
        self.hass = hass
        self.store = Store(hass, 1, STORE_KEY)
        self.book = core.Notebook()
        self.habits = []
        self.programs = {}
        self.echoes = {}
        self.people = {}
        self.sunsets = {}
        self.unsubs = []

    async def load(self):
        self.book = core.Notebook(await self.store.async_load())
        self.unsubs = [
            self.hass.bus.async_listen(EVENT_CALL_SERVICE, self.called),
            self.hass.bus.async_listen("automation_triggered", self.program),
            self.hass.bus.async_listen("script_started", self.program),
            self.hass.bus.async_listen(EVENT_STATE_CHANGED, self.changed, event_filter=self.concerns),
            async_track_time_change(self.hass, self.nightly, hour=4, minute=10, second=0),
        ]
        await self.read_habits()

    async def close(self):
        for unsub in self.unsubs:
            unsub()
        self.unsubs = []
        # What was noted in the last minute is kept.
        await self.store.async_save(self.book.as_dict())

    def save(self):
        self.store.async_delay_save(self.book.as_dict, SAVE_SECONDS)

    # ——— Who did it ———
    @callback
    def program(self, event):
        """What this context sets from now on comes from an automation, a script or a scene."""
        self.programs[event.context.id] = True
        while len(self.programs) > MAX_CONTEXTS:
            self.programs.pop(next(iter(self.programs)))

    @callback
    def called(self, event):
        context, domain = event.context, event.data.get("domain")
        automatic = context.user_id is None or context.parent_id is not None or context.id in self.programs
        if domain in ("scene", "script", "automation") or automatic:
            self.program(event)
        if domain in ("light", "cover") and automatic:
            for entity_id in self.targeted(event.data.get("service_data") or {}):
                self.echo(entity_id)

    def targeted(self, data):
        def listed(key):
            value = data.get(key) or []
            return [value] if isinstance(value, str) else list(value)

        found = set(listed("entity_id"))
        devices, areas = set(listed("device_id")), set(listed("area_id"))
        if devices or areas:
            for entry in er.async_get(self.hass).entities.values():
                if entry.entity_id.startswith(DOMAINS) and (entry.device_id in devices or self.area_id(entry) in areas):
                    found.add(entry.entity_id)
        return found

    def echo(self, entity_id):
        self.echoes[entity_id] = time.monotonic() + ECHO_SECONDS

    def area_id(self, entry):
        if entry.area_id:
            return entry.area_id
        device = dr.async_get(self.hass).async_get(entry.device_id) if entry.device_id else None
        return device.area_id if device else None

    # ——— What was done ———
    @callback
    def concerns(self, data):
        return self.book.enabled and data["entity_id"].startswith(DOMAINS)

    @callback
    def changed(self, event):
        entity_id, old, new = event.data["entity_id"], event.data.get("old_state"), event.data.get("new_state")
        if old is None or new is None or not self.followed(entity_id, new):
            return
        before, after = self.value(old), self.value(new)
        context = event.context
        if context.id in self.programs or context.parent_id is not None:
            self.echo(entity_id)
            return
        # Moving, unknown, or the same as before: nothing to note yet.
        if before is None or after is None or before[:2] == after[:2]:
            return
        now = dt_util.now()
        if context.user_id is None:
            if self.echoes.get(entity_id, 0) > time.monotonic():
                return
            self.write(entity_id, now, after)
        elif context.user_id in self.people:
            if self.people[context.user_id]:
                self.write(entity_id, now, after)
        else:
            self.hass.async_create_task(self.meet(context.user_id, entity_id, now, after))

    async def meet(self, user_id, entity_id, now, after):
        """An add-on acts under an account of the system: it is not a person."""
        user = await self.hass.auth.async_get_user(user_id)
        self.people[user_id] = bool(user and not user.system_generated)
        if self.people[user_id]:
            self.write(entity_id, now, after)
        else:
            self.echo(entity_id)

    def followed(self, entity_id, state):
        # A group repeats what its members do.
        if state.attributes.get("entity_id"):
            return False
        entry = er.async_get(self.hass).async_get(entity_id)
        if entry and (entry.hidden_by or entry.entity_category):
            return False
        if entity_id.startswith("light."):
            return True
        kind = state.attributes.get("device_class")
        return kind in SHADES or not kind and not GATES.search(f"{entity_id} {state.name}")

    @staticmethod
    def value(state):
        """(state, percent, what a scene needs), None while it moves or cannot be read."""
        wanted = ("on", "off") if state.entity_id.startswith("light.") else ("open", "closed", "opening", "closing")
        if state.state not in wanted:
            return None
        if state.state in ("opening", "closing"):
            return (state.state, None, {})
        target = snapshot(state.entity_id, state.state, state.attributes)
        attributes = {k: v for k, v in target["attributes"].items() if k != "effect"}
        raw = attributes.get("brightness" if state.entity_id.startswith("light.") else "current_position")
        percent = None
        if target["state"] in ("on", "open") and isinstance(raw, (int, float)):
            percent = max(1, round(raw / 2.55)) if state.entity_id.startswith("light.") else round(raw)
        return (target["state"], percent, attributes)

    def write(self, entity_id, now, after):
        state, percent, attributes = after
        if state in ("opening", "closing"):
            return
        if self.book.note(entity_id, now, state, percent, attributes, self.after_sunset(now)):
            self.save()

    def after_sunset(self, now):
        day = core.logical(now)[0]
        if day not in self.sunsets:
            sunset = get_astral_event_date(self.hass, SUN_EVENT_SUNSET, day)
            self.sunsets = {day: sunset}
        sunset = self.sunsets[day]
        return round((now - sunset).total_seconds() / 60) if sunset else None

    # ——— What it says ———
    async def nightly(self, _now):
        await self.read_habits()

    async def read_habits(self):
        today = core.logical(dt_util.now())[0]
        self.book.prune(today)
        if not self.book.enabled:
            self.habits = []
            return
        entities, areas = er.async_get(self.hass), ar.async_get(self.hass)
        places = {}
        for entity_id in {n["e"] for n in self.book.notes}:
            entry = entities.async_get(entity_id)
            area = areas.async_get_area(self.area_id(entry)) if entry and self.area_id(entry) else None
            places[entity_id] = area.id if area else None
        try:
            self.habits = await self.hass.async_add_executor_job(core.find_habits, list(self.book.notes), today, places.get)
        except Exception:
            # A note that cannot be read must never stop Nexus from starting.
            _LOGGER.exception("MP Nexus could not read the habits of the house")
            self.habits = []
        self.save()

    def offered(self):
        """The one habit to propose now, with only the devices still there."""
        if not self.book.enabled or time.time() < self.book.quiet_until:
            return None
        for habit in self.habits:
            if self.book.answered(habit):
                continue
            there = [t for t in habit["entities"] if (s := self.hass.states.get(t["entity_id"])) and s.state not in ("unavailable", "unknown")]
            if there:
                return {**habit, "entities": there}
        return None

    def view(self):
        return {"enabled": self.book.enabled, "noted": len(self.book.notes), "habit": self.offered()}


async def async_setup_habits(hass):
    runtime = hass.data[KEY] = HabitRuntime(hass)
    await runtime.load()


async def async_unload_habits(hass):
    runtime = hass.data.pop(KEY, None)
    if runtime:
        await runtime.close()


def _runtime(hass, connection, msg):
    runtime = hass.data.get(KEY)
    if runtime is None:
        connection.send_error(msg["id"], "not_loaded", "MP Nexus is not loaded")
    return runtime


@websocket_api.websocket_command({vol.Required("type"): "mp_glass/habits/get"})
@websocket_api.require_admin
@callback
def websocket_get(hass, connection, msg):
    if runtime := _runtime(hass, connection, msg):
        connection.send_result(msg["id"], runtime.view())


@websocket_api.websocket_command({vol.Required("type"): "mp_glass/habits/answer", vol.Required("habit"): str, vol.Required("reply"): vol.In(["scene", "routine", "no"])})
@websocket_api.require_admin
@callback
def websocket_answer(hass, connection, msg):
    if runtime := _runtime(hass, connection, msg):
        habit = next((h for h in runtime.habits if h["id"] == msg["habit"]), None)
        if habit and not runtime.book.answered(habit):
            runtime.book.answer(habit, msg["reply"], time.time())
            runtime.save()
        connection.send_result(msg["id"], runtime.view())


@websocket_api.websocket_command({vol.Required("type"): "mp_glass/habits/enable", vol.Required("enabled"): bool})
@websocket_api.require_admin
@callback
def websocket_enable(hass, connection, msg):
    if runtime := _runtime(hass, connection, msg):
        runtime.book.switch(msg["enabled"])
        if not msg["enabled"]:
            runtime.habits = []
        runtime.save()
        connection.send_result(msg["id"], runtime.view())


@websocket_api.websocket_command({vol.Required("type"): "mp_glass/habits/forget"})
@websocket_api.require_admin
@callback
def websocket_forget(hass, connection, msg):
    if runtime := _runtime(hass, connection, msg):
        runtime.book.forget()
        runtime.habits = []
        runtime.save()
        connection.send_result(msg["id"], runtime.view())


COMMANDS = (websocket_get, websocket_answer, websocket_enable, websocket_forget)
