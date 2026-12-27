"""Changes proposed by an assistant (Claude through the MP Nexus tool) and decided by a person in the Studio.

A proposal never changes the house by itself: it keeps the project it started from and the one it would lead to. The Studio
shows both, saves the project when it is accepted, and can take it back later. `extras` hold what lives beside the project
(see proposals_extras). No Home Assistant import.
"""
import asyncio
from copy import deepcopy
import time
from uuid import uuid4

# Projects may hold a whole estate: few are kept, the oldest decided ones go first.
MAX_WAITING = 8
MAX_DECIDED = 6
LIMITS = {"title": 80, "message": 600, "author": 40, "note": 300}
SUMMARY = ("id", "title", "message", "author", "created", "status", "decided", "note", "revision")


class ProposalError(Exception):
    """Refused for the reason in `code`, which the WebSocket API sends as it is."""

    def __init__(self, code):
        super().__init__(code)
        self.code = code


def clean(value, field):
    """One line of plain text for a title or an author, a few for a message; never longer than the Studio can show."""
    text = "".join(c for c in str(value or "") if c.isprintable() or (c == "\n" and field in ("message", "note"))).strip()
    return text[:LIMITS[field]]


class ProposalBook:
    def __init__(self, store, repository, validate, data=None, now=time.time, check_extras=None):
        self.store, self.repository, self.validate, self.now = store, repository, validate, now
        self.check_extras = check_extras
        self.items = [item for item in (data or {}).get("items", []) if isinstance(item, dict) and item.get("id")]
        self.lock = asyncio.Lock()
        self._listeners = set()

    # ——— Reading ———
    def summaries(self):
        """Newest first, without the projects."""
        return [{key: item[key] for key in SUMMARY if key in item} | {"reversible": item["status"] == "accepted" and "base" in item} for item in reversed(self.items)]

    def waiting(self):
        return [item for item in self.items if item["status"] == "waiting"]

    def read(self, identifier):
        return deepcopy(self._find(identifier))

    def projects(self):
        """Every project kept here: their images must not be cleaned up."""
        return [item[key] for item in self.items for key in ("base", "project") if key in item]

    def subscribe(self, send):
        self._listeners.add(send)
        send({"proposals": self.summaries()})
        return lambda: self._listeners.discard(send)

    def _find(self, identifier):
        for item in self.items:
            if item["id"] == identifier:
                return item
        raise ProposalError("unknown_proposal")

    async def _commit(self, items):
        decided = [item for item in items if item["status"] != "waiting"]
        gone = {item["id"] for item in sorted(decided, key=lambda item: item.get("decided", 0))[:max(0, len(decided) - MAX_DECIDED)]}
        items = [item for item in items if item["id"] not in gone]
        await self.store.async_save({"items": items})
        self.items = items
        for send in tuple(self._listeners):
            send({"proposals": self.summaries()})

    def _extras(self, extras):
        if not extras:
            return []
        if self.check_extras is None:
            raise ValueError("invalid_extra")
        return self.check_extras(extras)

    # ——— Writing ———
    async def create(self, revision, project, title, message="", author="", replaces=None, extras=None):
        project, extras = self.validate(project), self._extras(extras)
        async with self.lock:
            record = self.repository.read()
            if record["revision"] != revision:
                raise ProposalError("conflict")
            if project == record["project"] and not extras:
                raise ProposalError("nothing_changed")
            title = clean(title, "title")
            if not title:
                raise ProposalError("no_title")
            items = [item for item in self.items if not (item["id"] == replaces and item["status"] == "waiting")]
            if sum(item["status"] == "waiting" for item in items) >= MAX_WAITING:
                raise ProposalError("too_many_proposals")
            item = {"id": uuid4().hex, "title": title, "message": clean(message, "message"), "author": clean(author, "author") or "Claude",
                    "created": self.now(), "status": "waiting", "revision": revision, "base": record["project"], "project": project,
                    **({"extras": extras} if extras else {})}
            await self._commit([*items, item])
            return item["id"]

    async def withdraw(self, identifier):
        async with self.lock:
            if self._find(identifier)["status"] != "waiting":
                raise ProposalError("already_decided")
            await self._commit([item for item in self.items if item["id"] != identifier])

    async def refuse(self, identifier, note=""):
        async with self.lock:
            item = self._find(identifier)
            if item["status"] != "waiting":
                raise ProposalError("already_decided")
            await self._replace(item, {"status": "refused", "note": clean(note, "note")}, drop=("base", "project", "extras"))

    async def accept(self, identifier, revision, project, extras=None):
        """Saves the project the person has seen, which may hold a part of the proposal only; `extras` are those the Studio
        has just applied, with what they replaced."""
        return await self._save(identifier, "waiting", revision, project, self._extras(extras))

    async def take_back(self, identifier, revision, project):
        """Saves the project without an accepted proposal; what was changed since stays, as the Studio worked it out."""
        return await self._save(identifier, "accepted", revision, project)

    async def _save(self, identifier, expected, revision, project, extras=()):
        async with self.lock:
            item = self._find(identifier)
            if item["status"] != expected or "base" not in item:
                raise ProposalError("already_decided")
            before = self.repository.read()["project"]
            record = await self.repository.save(revision, project)
            if expected == "waiting":
                # An invitation is ended from the page of the guests: alone, it leaves nothing to come back to.
                undone = [extra for extra in extras if extra["kind"] != "guest"]
                if undone or before != record["project"]:
                    await self._replace(item, {"status": "accepted", "base": before, "project": record["project"], "extras": undone})
                else:
                    await self._replace(item, {"status": "accepted"}, drop=("base", "project", "extras"))
            else:
                await self._replace(item, {"status": "taken_back"}, drop=("base", "project", "extras"))
            return record

    async def _replace(self, item, patch, drop=()):
        changed = {key: value for key, value in item.items() if key not in drop} | patch | {"decided": self.now()}
        await self._commit([changed if other["id"] == item["id"] else other for other in self.items])
