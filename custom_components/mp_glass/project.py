"""Strict project contract; no Home Assistant runtime dependency."""
from copy import deepcopy
import asyncio
import json
import logging
from pathlib import Path

from jsonschema import Draft7Validator

# Loaded both inside Home Assistant and by standalone contract tests.
import importlib.util
_spec = importlib.util.spec_from_file_location("mp_spatial_contract", Path(__file__).with_name("spatial_contract.py"))
_contract = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_contract)


def load_validator():
    """Load once via executor at integration setup."""
    schema = json.loads(Path(__file__).with_name("project.schema.json").read_text(encoding="utf-8"))
    Draft7Validator.check_schema(schema)
    return Draft7Validator(schema)


def default_project(name="MP Nexus"):
    words = [word for word in name.strip().split() if word and word.casefold() not in {"i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"}]
    logo_mark = "".join(word[0] for word in words[:2]).upper() or "MP"
    return {
        "schema_version": 2,
        "project": {"name": name},
        "appearance": {
            "preset": "glass-blue", "logoMark": logo_mark, "accent": "#69b7ff", "secondaryAccent": "#efbd8b",
            "glassTint": "#12344f", "glassOpacity": 0.62, "glassBlur": 22,
            "borderStrength": 0.2, "shadowStrength": 0.35, "radius": 22,
            "backgroundDim": 0.44, "backgroundPosition": "right",
            "backgroundBlur": 0, "backgroundSaturation": 1,
            "density": "comfortable", "fontStyle": "elegant", "iconStyle": "tile",
            "cardStyle": "standard", "cardColumns": 4, "cardGap": 12,
            "maxWidth": 1560, "heroHeight": 455, "motion": True,
            "showHero": True, "showClock": True, "showOverview": False,
            "showFooter": True, "showSettingsShortcut": True,
            "showCardDetails": True, "showBrightness": True,
            "eyebrow": "Une maison plus simple à vivre",
            "subtitle": "Vos équipements sont prêts, pièce par pièce.",
            "quote": "Les plus beaux moments commencent à la maison.",
            "sectionTitle": "Lumières",
            "sectionSubtitle": "Contrôle rapide de tous les éclairages détectés"
        },
        "navigation": {"items": ["home", "lights", "rooms"], "showLabels": True},
        "interface": {"version": 2},
        "roles": {},
        "overrides": {},
    }


def migrate_project(value):
    """Migrate stored project configuration without discarding user choices."""
    source = deepcopy(value)
    if source.get("schema_version") == 1:
        migrated = default_project(source.get("project", {}).get("name", "MP Nexus"))
        migrated.update(source)
        migrated["schema_version"] = 2
        migrated["appearance"] = {**default_project()["appearance"], **source.get("appearance", {})}
        migrated["navigation"] = {"items": ["home", "lights", "rooms"], "showLabels": True}
        # A schema 1 project never chose an interface: keep the classic one rather than the new default.
        if "interface" not in source:
            migrated.pop("interface", None)
        return migrated
    return source


def validate_project(validator, value):
    validator.validate(value)
    if "spatial" in value:
        _contract.validate_geometry(value["spatial"])
    return deepcopy(value)


class RevisionConflict(Exception):
    """The editor is stale."""


class ScreenUpdates:
    """One channel per HA instance, kept across integration reloads."""

    def __init__(self, deployed=True):
        self.deployed = deployed
        self._listeners = set()
        self._snapshot = None

    def subscribe(self, send):
        # No await between attaching and the first snapshot, including after a reconnect.
        if self._snapshot is not None:
            send(deepcopy(self._snapshot))
        self._listeners.add(send)
        return lambda: self._listeners.discard(send)

    def unload(self):
        # Keep active sockets, but never replay the previous installation to a new one.
        self._snapshot = None

    def set_deployed(self, deployed):
        if deployed == self.deployed:
            return
        self.deployed = deployed
        if self._snapshot is not None:
            self._snapshot["deployed"] = deployed
            self._broadcast()

    def publish(self, record, previous=None):
        # Only send an invalidation for the rest of the project. Large plans, roles
        # and device overrides never travel in the subscription itself.
        project = record["project"]
        screens = project.get("interface", {}).get("screens", {})
        config_revision = record["revision"]
        if previous is not None and self._snapshot is not None:
            def dashboard_config(value):
                return {**value, "interface": value.get("interface", {}).get("version", 1)}

            if dashboard_config(project) == dashboard_config(previous):
                config_revision = self._snapshot["config_revision"]
                if screens == self._snapshot["screens"]:
                    self._snapshot["revision"] = record["revision"]
                    return
        self._snapshot = {"revision": record["revision"], "screens": deepcopy(screens),
                          "config_revision": config_revision, "deployed": self.deployed}
        self._broadcast()

    def _broadcast(self):
        for send in tuple(self._listeners):
            try:
                send(deepcopy(self._snapshot))
            except Exception:
                # One closed socket must not interrupt delivery or fail a committed save.
                self._listeners.discard(send)
                logging.getLogger(__name__).debug("Screen subscriber disconnected", exc_info=True)


class ProjectRepository:
    """Serialize writes and only expose committed records."""

    def __init__(self, store, validator, record, screens=None):
        validate_project(validator, record["project"])
        self.store = store
        self.validator = validator
        self.record = deepcopy(record)
        self.lock = asyncio.Lock()
        self.screens = screens if screens is not None else ScreenUpdates()
        self.screens.publish(self.record)

    def read(self):
        return deepcopy(self.record)

    async def save(self, revision, value):
        project = validate_project(self.validator, value)
        async with self.lock:
            if revision != self.record["revision"]:
                raise RevisionConflict
            record = {"revision": revision + 1, "project": project}
            await self.store.async_save(record)
            previous = self.record["project"]
            self.record = record
            self.screens.publish(record, previous)
        return self.read()
