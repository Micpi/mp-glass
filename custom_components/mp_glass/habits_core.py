"""What a household does by hand, day after day, without Home Assistant: the notes, and the habits read from them.

A note is what one lamp or one blind was set to by someone: {"e": entity, "d": day, "m": minute, "z": minutes after
sunset or None, "s": state, "p": percent or None, "a": what a scene needs to bring it back}. A day goes from 4 in the
morning to 4 in the morning, so that an evening that ends after midnight stays one evening. Dates are passed in.
"""
import datetime as dt
import hashlib
from statistics import median, median_low, pstdev

DAY_START = 4 * 60
DAY = 24 * 60
KEEP_DAYS = 28
MAX_NOTES = 6000
# One gesture: dimming a lamp sends many values, only the last one counts.
SETTLE_MINUTES = 10
# The same moment, the same value.
AROUND_MINUTES = 30
AROUND_PERCENT = 10
# Lamps of a room set within this time are one habit.
TOGETHER_MINUTES = 20
# Days looked at, days it takes, and how long ago the last one may be. A weekend gives too few days in two weeks.
SPANS = {"every": (14, 5, 4), "week": (14, 5, 5), "weekend": (28, 4, 8)}
MAX_ANSWERS = 200
MAX_ENTITIES = 80


def logical(moment):
    """The day a moment belongs to, and its minute counted from 4 in the morning."""
    shifted = moment - dt.timedelta(minutes=DAY_START)
    return shifted.date(), shifted.hour * 60 + shifted.minute


def _date(note):
    return dt.date.fromisoformat(note["d"])


def _weekend(day):
    return day.weekday() >= 5


def _same(a, b):
    if a["s"] != b["s"]:
        return False
    if a["p"] is None or b["p"] is None:
        return a["p"] is b["p"]
    return abs(a["p"] - b["p"]) <= AROUND_PERCENT


def _overlap(a, b):
    a, b = set(a), set(b)
    return len(a & b) / max(1, min(len(a), len(b)))


def _usual(notes, today):
    """The moment and the value one device meets on the most days: the notes of it, one a day, or None."""
    best = None
    for days, (span, needed, fresh) in SPANS.items():
        kept = [n for n in notes if 0 <= (today - _date(n)).days < span and (days == "every" or _weekend(_date(n)) == (days == "weekend"))]
        if len({n["d"] for n in kept}) < needed:
            continue
        found = None
        for pivot in kept:
            by_day = {}
            for n in kept:
                away = abs(n["m"] - pivot["m"])
                if away <= AROUND_MINUTES and _same(n, pivot) and (n["d"] not in by_day or away < abs(by_day[n["d"]]["m"] - pivot["m"])):
                    by_day[n["d"]] = n
            if len(by_day) < needed:
                continue
            group = sorted(by_day.values(), key=lambda n: n["d"])
            dates = [_date(n) for n in group]
            # « Every day » means both the week and the weekend.
            if days == "every" and (sum(map(_weekend, dates)) < 2 or sum(not _weekend(d) for d in dates) < 3):
                continue
            if (today - dates[-1]).days > fresh:
                continue
            rank = (len(group), -pstdev([n["m"] for n in group]))
            if found is None or rank > found[0]:
                found = (rank, group)
        if found:
            # A habit of every day is told as such rather than as one of the week.
            best = (days, found[1])
            break
    return best


def _moment(groups):
    """When it happens: at an hour, or around the sunset when it clearly follows the sun."""
    notes = [n for group in groups for n in group]
    minute = int(median(n["m"] for n in notes))
    sun = [n["z"] for n in notes if n.get("z") is not None]
    if len(sun) == len(notes) and abs(median(sun)) <= 60:
        clock, solar = pstdev([n["m"] for n in notes]), pstdev(sun)
        if clock >= 5 and solar <= clock * .6:
            return minute, int(round(median(sun) / 5) * 5)
    return minute, None


def find_habits(notes, today, place_of=lambda entity_id: None):
    """The habits of the house, the surest first. `place_of` names the room of a device, None when it has none."""
    per_entity = {}
    for note in notes:
        per_entity.setdefault(note["e"], []).append(note)
    singles = []
    for entity_id, own in sorted(per_entity.items()):
        # A device may have a habit in the morning and another in the evening: each takes its notes with it.
        for _ in range(4):
            usual = _usual(own, today)
            if usual is None:
                break
            days, group = usual
            singles.append({"entity": entity_id, "days": days, "group": group, "m": median(n["m"] for n in group)})
            used = {(n["d"], n["m"]) for n in group}
            own = [n for n in own if (n["d"], n["m"]) not in used]
    gathered = []
    for single in sorted(singles, key=lambda s: s["m"]):
        domain = single["entity"].split(".", 1)[0]
        state = single["group"][-1]["s"]
        place = place_of(single["entity"]) or single["entity"]
        key = (place, domain, single["days"], state if domain == "cover" else "")
        home = next((g for g in gathered if g["key"] == key and abs(g["m"] - single["m"]) <= TOGETHER_MINUTES and all(s["entity"] != single["entity"] for s in g["singles"])), None)
        if home:
            home["singles"].append(single)
        else:
            gathered.append({"key": key, "m": single["m"], "singles": [single]})
    habits = [_habit(g) for g in gathered]
    return sorted(habits, key=lambda h: (-h["times"], h["minute"], h["id"]))


def _habit(gathered):
    place, domain, days, _state = gathered["key"]
    singles = gathered["singles"][:MAX_ENTITIES]
    minute, sunset = _moment([s["group"] for s in singles])
    targets, percents = [], []
    for single in singles:
        group = single["group"]
        last = group[-1]
        attributes = dict(last["a"])
        if last["p"] is not None:
            percent = int(median_low([n["p"] for n in group]))
            if domain == "light":
                attributes["brightness"] = max(1, round(percent * 2.55))
            else:
                attributes["current_position"] = percent
            percents.append(percent)
        targets.append({"entity_id": single["entity"], "state": last["s"], "attributes": attributes})
    lit = [t for t in targets if t["state"] in ("on", "open")]
    kind = ("light-on" if lit else "light-off") if domain == "light" else ("cover-open" if lit else "cover-closed")
    shown = len(percents) == len(lit) and percents and max(percents) - min(percents) <= AROUND_PERCENT
    percent = int(median_low(percents)) if shown else None
    if kind == "cover-open" and percent is not None and percent >= 95:
        percent = None
    real = (minute + DAY_START) % DAY
    # After midnight, an evening of the week belongs to the next day of the calendar.
    late = minute + DAY_START >= DAY
    weekdays = {"every": [], "week": [0, 1, 2, 3, 4], "weekend": [5, 6]}[days]
    ident = hashlib.sha256(f"{place}|{domain}|{kind}|{days}|{minute // 30}|{','.join(sorted(t['entity_id'] for t in targets))}".encode()).hexdigest()[:16]
    return {"id": ident, "kind": kind, "days": days, "weekdays": sorted((d + late) % 7 for d in weekdays), "minute": real,
            "sunset": sunset, "percent": percent, "times": max(len(s["group"]) for s in singles), "entities": targets}


class Notebook:
    """The notes of the house and the answers given to what was proposed."""

    def __init__(self, record=None):
        record = record or {}
        self.enabled = record.get("enabled", True) is not False
        self.notes = [n for n in record.get("notes", []) if isinstance(n, dict) and {"e", "d", "m", "s", "p", "a"} <= set(n)]
        self.answers = list(record.get("answers", []))
        self.quiet_until = record.get("quiet_until", 0)

    def as_dict(self):
        return {"enabled": self.enabled, "notes": self.notes, "answers": self.answers, "quiet_until": self.quiet_until}

    def note(self, entity_id, moment, state, percent, attributes, after_sunset=None):
        if not self.enabled:
            return False
        day, minute = logical(moment)
        entry = {"e": entity_id, "d": day.isoformat(), "m": minute, "z": after_sunset, "s": state, "p": percent, "a": attributes}
        last = next((i for i in range(len(self.notes) - 1, -1, -1) if self.notes[i]["e"] == entity_id), None)
        if last is not None and self.notes[last]["d"] == entry["d"] and 0 <= minute - self.notes[last]["m"] <= SETTLE_MINUTES:
            # The gesture goes on: it keeps the moment it began.
            entry["m"], entry["z"] = self.notes[last]["m"], self.notes[last].get("z")
            del self.notes[last]
        self.notes.append(entry)
        if len(self.notes) > MAX_NOTES:
            del self.notes[:len(self.notes) - MAX_NOTES]
        return True

    def prune(self, today):
        self.notes = [n for n in self.notes if 0 <= (today - _date(n)).days < KEEP_DAYS]

    def answered(self, habit):
        """Whether the household already said yes or no to this habit, or to one so close that it is the same."""
        ids = [t["entity_id"] for t in habit["entities"]]
        for a in self.answers:
            apart = abs(a["minute"] - habit["minute"])
            if a["kind"] == habit["kind"] and min(apart, DAY - apart) <= 60 and _overlap(a["entities"], ids) >= .5:
                return True
        return False

    def answer(self, habit, reply, now):
        self.answers = [*self.answers, {"kind": habit["kind"], "minute": habit["minute"], "entities": [t["entity_id"] for t in habit["entities"]], "reply": reply}][-MAX_ANSWERS:]
        # One card at a time, and not two on the same day.
        self.quiet_until = now + 20 * 3600

    def switch(self, enabled):
        self.enabled = enabled
        if not enabled:
            self.notes = []

    def forget(self):
        self.notes, self.answers, self.quiet_until = [], [], 0
