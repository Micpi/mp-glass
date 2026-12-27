"""WebSocket API of the changes an assistant proposes: written by the MP Nexus tool, decided in the Studio. Administrators only."""
import voluptuous as vol
from jsonschema.exceptions import ValidationError

from homeassistant.components import persistent_notification, websocket_api
from homeassistant.core import callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from .facts_core import PERSONAS, TOPICS, clean_fact
from .project import RevisionConflict
from .proposals_core import ProposalBook, ProposalError
from .proposals_extras import clean_extras
from .scenes_core import validate_scene

KEY = "mp_glass_proposals"
NOTIFICATION = "mp_glass_proposals"
IDENTIFIER = vol.Match(r"^[a-f0-9]{32}$")
REVISION = vol.All(int, vol.Range(min=0))


async def async_setup_proposals(hass, repository, validate, cleanup):
    store = Store(hass, 1, f"{DOMAIN}.proposals")
    book = ProposalBook(store, repository, validate, await store.async_load(),
                        check_extras=lambda items: clean_extras(items, validate_scene, clean_fact, PERSONAS, TOPICS))
    book.cleanup = cleanup
    hass.data[KEY] = book
    notify(hass, book)


def async_unload_proposals(hass):
    hass.data.pop(KEY, None)


def kept_projects(hass):
    book = hass.data.get(KEY)
    return book.projects() if book else []


def notify(hass, book):
    """One notification for all that waits; gone as soon as nothing does. Seen by every user: it says no more than that."""
    if not (count := len(book.waiting())):
        persistent_notification.async_dismiss(hass, NOTIFICATION)
        return
    if (hass.config.language or "").startswith("fr"):
        text = "Un changement proposé attend votre accord" if count == 1 else f"{count} changements proposés attendent votre accord"
        text += " : [ouvrir le Studio](/mp-glass-settings?section=proposals)."
    else:
        text = "A proposed change awaits your approval" if count == 1 else f"{count} proposed changes await your approval"
        text += ": [open the Studio](/mp-glass-settings?section=proposals)."
    persistent_notification.async_create(hass, text, title="MP Nexus", notification_id=NOTIFICATION)


async def _answer(hass, connection, msg, action):
    book = hass.data.get(KEY)
    if book is None:
        connection.send_error(msg["id"], "not_loaded", "MP Nexus is not loaded")
        return
    try:
        result = await action(book)
    except ProposalError as err:
        connection.send_error(msg["id"], err.code, err.code)
    except RevisionConflict:
        connection.send_error(msg["id"], "conflict", "Reload before saving")
    except (ValidationError, ValueError):
        connection.send_error(msg["id"], "invalid_project", "Invalid project schema")
    else:
        notify(hass, book)
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command({vol.Required("type"): "mp_glass/proposals/list"})
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_list(hass, connection, msg):
    async def action(book):
        return {"proposals": book.summaries()}
    await _answer(hass, connection, msg, action)


@websocket_api.websocket_command({vol.Required("type"): "mp_glass/proposals/subscribe"})
@websocket_api.require_admin
@callback
def websocket_subscribe(hass, connection, msg):
    book = hass.data.get(KEY)
    if book is None:
        connection.send_error(msg["id"], "not_loaded", "MP Nexus is not loaded")
        return
    connection.send_result(msg["id"])
    connection.subscriptions[msg["id"]] = book.subscribe(lambda event: connection.send_message(websocket_api.event_message(msg["id"], event)))


@websocket_api.websocket_command({vol.Required("type"): "mp_glass/proposals/get", vol.Required("proposal_id"): IDENTIFIER})
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_get(hass, connection, msg):
    async def action(book):
        return book.read(msg["proposal_id"])
    await _answer(hass, connection, msg, action)


@websocket_api.websocket_command({
    vol.Required("type"): "mp_glass/proposals/create", vol.Required("revision"): REVISION, vol.Required("project"): dict, vol.Required("title"): str,
    vol.Optional("message", default=""): str, vol.Optional("author", default=""): str, vol.Optional("replaces"): IDENTIFIER, vol.Optional("extras"): list})
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_create(hass, connection, msg):
    async def action(book):
        return {"id": await book.create(msg["revision"], msg["project"], msg["title"], msg["message"], msg["author"], msg.get("replaces"), msg.get("extras"))}
    await _answer(hass, connection, msg, action)


@websocket_api.websocket_command({vol.Required("type"): "mp_glass/proposals/withdraw", vol.Required("proposal_id"): IDENTIFIER})
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_withdraw(hass, connection, msg):
    async def action(book):
        await book.withdraw(msg["proposal_id"])
        return {}
    await _answer(hass, connection, msg, action)


@websocket_api.websocket_command({vol.Required("type"): "mp_glass/proposals/refuse", vol.Required("proposal_id"): IDENTIFIER, vol.Optional("note", default=""): str})
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_refuse(hass, connection, msg):
    async def action(book):
        await book.refuse(msg["proposal_id"], msg["note"])
        return {}
    await _answer(hass, connection, msg, action)


def _saving(kind, method, optional=None):
    @websocket_api.websocket_command({vol.Required("type"): kind, vol.Required("proposal_id"): IDENTIFIER, vol.Required("revision"): REVISION, vol.Required("project"): dict, **(optional or {})})
    @websocket_api.require_admin
    @websocket_api.async_response
    async def command(hass, connection, msg):
        async def action(book):
            record = await getattr(book, method)(msg["proposal_id"], msg["revision"], msg["project"], *([msg["extras"]] if "extras" in msg else []))
            await book.cleanup(record)
            return record
        await _answer(hass, connection, msg, action)
    return command


websocket_accept = _saving("mp_glass/proposals/accept", "accept", {vol.Optional("extras"): list})
websocket_take_back = _saving("mp_glass/proposals/take_back", "take_back")
COMMANDS = (websocket_list, websocket_subscribe, websocket_get, websocket_create, websocket_withdraw, websocket_refuse, websocket_accept, websocket_take_back)
