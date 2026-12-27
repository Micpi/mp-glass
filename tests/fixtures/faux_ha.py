"""A Home Assistant just real enough for the plan 3D tool: its WebSocket and image routes, with the actual project
repository, schema, geometry contract and image storage of the integration behind them. Never a real home.

Usage: python faux_ha.py <seed.json> <images folder>; prints its port, stops when its input closes.
"""
import asyncio
import importlib.util
import json
from pathlib import Path
import sys
from uuid import uuid4

from aiohttp import web, WSMsgType
from jsonschema.exceptions import ValidationError

ROOT = Path(__file__).parents[2] / "custom_components/mp_glass"


def load(name):
    spec = importlib.util.spec_from_file_location(f"mp_{name}", ROOT / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


project, backdrop, proposals = load("project"), load("backdrop"), load("proposals_core")
facts, scenes, extras = load("facts_core"), load("scenes_core"), load("proposals_extras")
seed = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
folder = Path(sys.argv[2])


class Store:
    async def async_save(self, record):
        json.dumps(record)


def initial():
    value = project.default_project("Maison de démonstration")
    if seed.get("spatial"):
        value["spatial"] = seed["spatial"]
    return {"revision": 3, "project": value}


validator = project.load_validator()
repository = project.ProjectRepository(Store(), validator, initial())
book = proposals.ProposalBook(Store(), repository, lambda value: project.validate_project(validator, value),
                               check_extras=lambda items: extras.clean_extras(items, scenes.validate_scene, facts.clean_fact, facts.PERSONAS, facts.TOPICS))
known, stored = facts.Facts(seed.get("facts")), scenes.SceneBook(seed.get("scenes"))


async def answer(message):
    kind = message["type"]
    if kind == "mp_glass/project/get":
        return {**repository.read(), "version": seed["version"], "deployed": True}
    if kind == "mp_glass/project/save":
        record = await repository.save(message["revision"], message["project"])
        backdrop.prune(folder, backdrop.referenced(record["project"]))
        return record
    if kind.startswith("mp_glass/proposals/") and seed.get("proposals", True):
        action, identifier = kind.rsplit("/", 1)[1], message.get("proposal_id")
        if action == "list":
            return {"proposals": book.summaries()}
        if action == "get":
            return book.read(identifier)
        if action == "create":
            return {"id": await book.create(message["revision"], message["project"], message["title"], message.get("message", ""), message.get("author", ""), message.get("replaces"), message.get("extras"))}
        if action in ("accept", "take_back"):
            return await getattr(book, action)(identifier, message["revision"], message["project"], *([message["extras"]] if "extras" in message else []))
        await (book.withdraw(identifier) if action == "withdraw" else book.refuse(identifier, message.get("note", "")))
        return {}
    if kind == "mp_glass/scenes/list":
        return {"scenes": [{**scene, "entity_id": None, "editable": True} for scene in stored.records.values()], "candidates": [s["entity_id"] for s in seed.get("states", [])], "native": [], "can_create": True}
    if kind == "mp_glass/assistant/facts":
        return {"facts": list(known.items.values()), "persona": known.persona, "max": facts.MAX_FACTS}
    if kind == "mp_glass/guests/list":
        return {"guests": seed.get("guests", [])}
    if kind == "auth/current_user":
        return {"id": "1", "is_admin": True}
    registry = {"config/area_registry/list": "areas", "config/floor_registry/list": "floors", "config/device_registry/list": "devices", "config/entity_registry/list": "entities", "get_states": "states"}
    return seed.get(registry[kind], [])


async def socket(request):
    ws = web.WebSocketResponse(max_msg_size=0)
    await ws.prepare(request)
    await ws.send_json({"type": "auth_required"})
    if (await ws.receive_json()).get("access_token") != seed["token"]:
        await ws.send_json({"type": "auth_invalid"})
        return ws
    await ws.send_json({"type": "auth_ok"})
    async for item in ws:
        if item.type != WSMsgType.TEXT:
            break
        message, error = json.loads(item.data), None
        try:
            result = await answer(message)
        except (ValidationError, ValueError):
            error = "invalid_project"
        except proposals.ProposalError as err:
            error = err.code
        except project.RevisionConflict:
            error = "conflict"
        except KeyError:
            error = "unknown_command"
        await ws.send_json({"id": message["id"], "type": "result", "success": error is None, **({"error": {"code": error, "message": error}} if error else {"result": result})})
    return ws


def allowed(request):
    return request.headers.get("Authorization") == f"Bearer {seed['token']}"


async def post(request):
    if not allowed(request):
        return web.Response(status=401)
    data = await request.read()
    extension = backdrop.image_extension(data, request.content_type)
    if not extension:
        return web.json_response({"error": "invalid_file"}, status=400)
    identifier = uuid4().hex
    backdrop.store(folder, identifier, data, extension)
    return web.json_response({"id": identifier}, status=201)


async def get(request):
    path = backdrop.find(folder, request.match_info["id"]) if allowed(request) else None
    return web.FileResponse(path, headers={"Content-Type": backdrop.CONTENT_TYPES[path.suffix[1:]]}) if path else web.Response(status=404)


async def main():
    app = web.Application(client_max_size=backdrop.MAX_FILE)
    app.add_routes([web.get("/api/websocket", socket), web.post("/api/mp_glass/spatial/backdrop", post), web.get("/api/mp_glass/spatial/backdrop/{id}", get)])
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "127.0.0.1", 0)
    await site.start()
    print(site._server.sockets[0].getsockname()[1], flush=True)
    await asyncio.get_running_loop().run_in_executor(None, sys.stdin.read)
    await runner.cleanup()


asyncio.run(main())
