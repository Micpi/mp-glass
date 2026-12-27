"""The commands the MP Nexus tool and the Studio use for proposals, without a running Home Assistant."""
import importlib.util
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import AsyncMock, Mock, patch

ROOT = Path(__file__).parents[1] / "custom_components/mp_glass"


def load():
    """The real modules under a package that is not Home Assistant's, on stand-ins for what they take from it."""
    vol = types.ModuleType("voluptuous")
    vol.Required = vol.Optional = lambda key, **kwargs: key
    vol.All = vol.Match = vol.Range = lambda *args, **kwargs: None
    names = ["homeassistant", "homeassistant.components", "homeassistant.components.websocket_api", "homeassistant.components.persistent_notification", "homeassistant.core", "homeassistant.helpers", "homeassistant.helpers.storage"]
    ha = {name: types.ModuleType(name) for name in names}
    ws, notes = ha[names[2]], ha[names[3]]
    ws.websocket_command = lambda schema: lambda func: setattr(func, "type", schema["type"]) or func
    ws.require_admin = lambda func: setattr(func, "admin", True) or func
    ws.async_response = lambda func: func
    ws.event_message = lambda identifier, event: {"id": identifier, "event": event}
    notes.async_create, notes.async_dismiss = Mock(), Mock()
    ha[names[1]].websocket_api, ha[names[1]].persistent_notification = ws, notes
    ha["homeassistant.core"].callback = lambda func: func

    class Store:
        def __init__(self, *args):
            self.async_load, self.async_save = AsyncMock(return_value=None), AsyncMock()

    ha["homeassistant.helpers.storage"].Store = Store
    package = types.ModuleType("mp_proposals")
    package.__path__ = [str(ROOT)]
    const = types.ModuleType("mp_proposals.const")
    const.DOMAIN = "mp_glass"
    with patch.dict(sys.modules, {**ha, "voluptuous": vol, "mp_proposals": package, "mp_proposals.const": const}):
        found = []
        for name in ("project", "proposals_core", "proposals"):
            spec = importlib.util.spec_from_file_location(f"mp_proposals.{name}", ROOT / f"{name}.py")
            sys.modules[spec.name] = module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
            found.append(module)
    return found[0], found[2], notes, Store


class ProposalsWsTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.project, self.api, self.notes, store = load()
        validator = self.project.load_validator()
        self.repository = self.project.ProjectRepository(store(), validator, {"revision": 4, "project": self.project.default_project("Maison")})
        self.cleanup = AsyncMock()
        self.hass = types.SimpleNamespace(data={}, config=types.SimpleNamespace(language="fr"))
        await self.api.async_setup_proposals(self.hass, self.repository, lambda value: self.project.validate_project(validator, value), self.cleanup)
        self.commands = {command.type: command for command in self.api.COMMANDS}

    async def call(self, kind, **msg):
        conn = types.SimpleNamespace(send_result=Mock(), send_error=Mock())
        await self.commands[f"mp_glass/proposals/{kind}"](self.hass, conn, {"id": 7, **msg})
        return conn.send_error.call_args.args[1] if conn.send_error.called else conn.send_result.call_args.args[1]

    def named(self, name):
        return self.repository.read()["project"] | {"project": {"name": name}}

    async def propose(self):
        return (await self.call("create", revision=self.repository.read()["revision"], project=self.named("Villa"), title="Nouveau nom", message="", author="Claude"))["id"]

    def test_only_an_administrator_reaches_them(self):
        self.assertEqual(len(self.commands), 8)
        self.assertTrue(all(getattr(command, "admin", False) for command in self.commands.values()))

    async def test_a_notification_waits_with_the_proposal_and_says_nothing_of_it(self):
        await self.propose()
        text = self.notes.async_create.call_args.args[1]
        self.assertIn("/mp-glass-settings?section=proposals", text)
        self.assertNotIn("Nouveau nom", text)
        self.notes.async_dismiss.reset_mock()
        waiting = (await self.call("list"))["proposals"][0]
        await self.call("refuse", proposal_id=waiting["id"], note="Non merci")
        self.notes.async_dismiss.assert_called_once()
        self.assertEqual((await self.call("list"))["proposals"][0]["note"], "Non merci")

    async def test_accepts_on_the_house_as_it_is_now_or_answers_a_conflict(self):
        identifier = await self.propose()
        self.assertEqual(self.repository.read()["project"]["project"]["name"], "Maison")
        self.assertEqual(await self.call("accept", proposal_id=identifier, revision=3, project=self.named("Villa")), "conflict")
        self.assertEqual(await self.call("accept", proposal_id=identifier, revision=4, project={"project": {}}), "invalid_project")
        saved = await self.call("accept", proposal_id=identifier, revision=4, project=self.named("Villa"))
        self.assertEqual([saved["revision"], saved["project"]["project"]["name"]], [5, "Villa"])
        self.cleanup.assert_awaited_once()
        self.assertEqual(await self.call("refuse", proposal_id=identifier, note=""), "already_decided")
        back = await self.call("take_back", proposal_id=identifier, revision=5, project=self.named("Maison"))
        self.assertEqual(back["project"]["project"]["name"], "Maison")

    async def test_tells_the_studio_as_it_happens(self):
        conn = types.SimpleNamespace(send_result=Mock(), send_error=Mock(), send_message=Mock(), subscriptions={})
        self.commands["mp_glass/proposals/subscribe"](self.hass, conn, {"id": 9})
        await self.propose()
        last = conn.send_message.call_args.args[0]
        self.assertEqual([last["id"], last["event"]["proposals"][0]["title"]], [9, "Nouveau nom"])
        self.api.async_unload_proposals(self.hass)
        self.assertEqual(await self.call("list"), "not_loaded")


if __name__ == "__main__":
    unittest.main()
