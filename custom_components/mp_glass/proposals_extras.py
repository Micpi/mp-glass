"""What a proposal may ask beside the project: a scene, the style of Nexus, something it should know, a guest to invite.

These live in stores of their own. The Studio applies them through the same commands as a person would, once accepted; here they
are only checked, so that nothing else can wait in a proposal. A guest is a name and rights: the link or the password is made
later by the person who hands it over, and never passes through an assistant. No Home Assistant import.
"""
import math
import re

MAX_EXTRAS = 20
IDENTIFIER = re.compile(r"[a-f0-9]{32}")


def _exactly(value, required, optional=()):
    if not isinstance(value, dict) or set(value) - set(required) - set(optional) or set(required) - set(value):
        raise ValueError("invalid_extra")


def clean_extras(items, validate_scene, clean_fact, personas, topics):
    """The extras as they are kept, or ValueError."""
    if not isinstance(items, list) or len(items) > MAX_EXTRAS:
        raise ValueError("invalid_extra")

    def fact(value):
        _exactly(value, ("text", "topic"))
        text = clean_fact(value["text"]) if isinstance(value["text"], str) else None
        if text is None or value["topic"] not in topics:
            raise ValueError("invalid_extra")
        return {"text": text, "topic": value["topic"]}

    def sides(item, read):
        """`before` and `after`, either of which may be missing: something added, or removed."""
        found = {side: read(item[side]) for side in ("before", "after") if item.get(side) is not None}
        if not found:
            raise ValueError("invalid_extra")
        return found

    def persona(value):
        if not isinstance(value, str) or value not in personas:
            raise ValueError("invalid_extra")
        return value

    def guest(value):
        _exactly(value, ("name", "kind", "profile", "local_only"), ("until",))
        name, until = value["name"], value.get("until")
        if not isinstance(name, str) or not 1 <= len(name.strip()) <= 40 or not isinstance(value["local_only"], bool):
            raise ValueError("invalid_extra")
        if value["kind"] not in ("temporary", "permanent") or value["profile"] not in ("read", "user"):
            raise ValueError("invalid_extra")
        if until is not None and (isinstance(until, bool) or not isinstance(until, (int, float)) or not math.isfinite(until)):
            raise ValueError("invalid_extra")
        kept = {"name": name.strip(), "kind": value["kind"], "profile": value["profile"], "local_only": value["local_only"]}
        return kept | ({"until": until} if until is not None and value["kind"] == "temporary" else {})

    result, seen = [], set()
    for item in items:
        kind = item.get("kind") if isinstance(item, dict) else None
        if kind == "scene":
            _exactly(item, ("kind", "id"), ("before", "after"))
            if not isinstance(item["id"], str) or not IDENTIFIER.fullmatch(item["id"]):
                raise ValueError("invalid_extra")
            kept, key = {"kind": kind, "id": item["id"], **sides(item, validate_scene)}, item["id"]
        elif kind == "persona":
            _exactly(item, ("kind", "after"), ("before",))
            kept, key = {"kind": kind, **sides(item, persona)}, kind
        elif kind == "fact":
            _exactly(item, ("kind",), ("before", "after"))
            kept = {"kind": kind, **sides(item, fact)}
            key = f"fact:{kept.get('before')}:{kept.get('after')}"
        elif kind == "guest":
            # One at a time: each invitation is made by hand.
            _exactly(item, ("kind", "after"))
            kept, key = {"kind": kind, "after": guest(item["after"])}, kind
        else:
            raise ValueError("invalid_extra")
        if key in seen:
            raise ValueError("invalid_extra")
        seen.add(key)
        result.append(kept)
    return result
