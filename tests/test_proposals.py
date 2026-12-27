"""Changes an assistant proposes: nothing is saved before a person accepts, and an accepted one can be taken back."""
import asyncio
from copy import deepcopy
import importlib.util
from pathlib import Path
import unittest

from jsonschema.exceptions import ValidationError

ROOT = Path(__file__).parents[1] / "custom_components/mp_glass"


def load(name):
    spec = importlib.util.spec_from_file_location(f"mp_{name}", ROOT / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


project, core = load("project"), load("proposals_core")


class Store:
    def __init__(self):
        self.saved = None

    async def async_save(self, data):
        self.saved = deepcopy(data)


class ProposalsTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.validator = project.load_validator()
        self.repository = project.ProjectRepository(Store(), self.validator, {"revision": 4, "project": project.default_project("Maison")})
        self.store, self.clock = Store(), 100
        self.book = self.open()

    def open(self, data=None):
        return core.ProposalBook(self.store, self.repository, lambda value: project.validate_project(self.validator, value), data, lambda: self.clock)

    def named(self, name):
        return self.repository.read()["project"] | {"project": {"name": name}}

    async def propose(self, name="Villa", **extra):
        return await self.book.create(self.repository.read()["revision"], self.named(name), extra.pop("title", "Nouveau nom"), **extra)

    async def code(self, call):
        with self.assertRaises(core.ProposalError) as caught:
            await call
        return caught.exception.code

    async def test_waits_for_a_person_then_can_be_taken_back(self):
        events = []
        self.book.subscribe(events.append)
        before = self.repository.read()
        identifier = await self.propose(message="Plus court.", author="Claude")
        self.assertEqual(self.repository.read(), before)
        self.assertEqual([(p["title"], p["status"], p["reversible"]) for p in events[-1]["proposals"]], [("Nouveau nom", "waiting", False)])
        self.assertNotIn("project", events[-1]["proposals"][0])
        full = self.book.read(identifier)
        self.assertEqual((full["base"]["project"]["name"], full["project"]["project"]["name"]), ("Maison", "Villa"))
        record = await self.book.accept(identifier, 4, full["project"])
        self.assertEqual((record["revision"], record["project"]["project"]["name"]), (5, "Villa"))
        self.assertTrue(self.book.summaries()[0]["reversible"])
        self.assertEqual(await self.code(self.book.accept(identifier, 5, full["project"])), "already_decided")
        # Kept across a restart of Home Assistant.
        self.book = self.open(self.store.saved)
        await self.book.take_back(identifier, 5, self.book.read(identifier)["base"])
        self.assertEqual(self.repository.read()["project"]["project"]["name"], "Maison")
        self.assertEqual((self.book.summaries()[0]["status"], self.book.summaries()[0]["reversible"], self.book.projects()), ("taken_back", False, []))

    async def test_refused_with_a_word_and_replaced(self):
        first = await self.propose()
        second = await self.propose("Mas", replaces=first)
        self.assertEqual([p["id"] for p in self.book.summaries()], [second])
        await self.book.refuse(second, "Plus simple\nsvp\x00" + "x" * 400)
        item = self.book.summaries()[0]
        self.assertEqual((item["status"], len(item["note"]), "\x00" in item["note"]), ("refused", 300, False))
        self.assertNotIn("project", self.book.read(second))
        self.assertEqual(await self.code(self.book.withdraw(second)), "already_decided")
        self.assertEqual(await self.code(self.book.refuse("f" * 32)), "unknown_proposal")

    async def test_invalid_stale_empty_or_too_many(self):
        with self.assertRaises(ValidationError):
            await self.book.create(4, self.named("x") | {"token": "secret"}, "Non")
        self.assertEqual(await self.code(self.book.create(3, self.named("Villa"), "Ancien")), "conflict")
        self.assertEqual(await self.code(self.book.create(4, self.named("Maison"), "Rien")), "nothing_changed")
        self.assertEqual(await self.code(self.propose(title=" \n ")), "no_title")
        ids = [await self.propose(f"Maison {n}") for n in range(core.MAX_WAITING)]
        self.assertEqual(await self.code(self.propose()), "too_many_proposals")
        # An invalid or stale save leaves the proposal waiting.
        with self.assertRaises(project.RevisionConflict):
            await self.book.accept(ids[0], 3, self.named("Maison 0"))
        self.assertEqual(self.book.read(ids[0])["status"], "waiting")
        for identifier in ids:
            self.clock += 1
            await self.book.refuse(identifier)
        kept = self.book.summaries()
        self.assertEqual([p["id"] for p in kept], ids[:-core.MAX_DECIDED - 1:-1])
        await self.book.withdraw(await self.propose())
        self.assertEqual(len(self.book.summaries()), core.MAX_DECIDED)

    async def test_two_at_once_save_once(self):
        identifier = await self.propose()
        value = self.book.read(identifier)["project"]
        results = await asyncio.gather(self.book.accept(identifier, 4, value), self.book.accept(identifier, 4, value), return_exceptions=True)
        self.assertEqual(sum(isinstance(r, core.ProposalError) for r in results), 1)
        self.assertEqual(self.repository.read()["revision"], 5)


if __name__ == "__main__":
    unittest.main()
