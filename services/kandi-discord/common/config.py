import os
import re
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")

_IDENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")

def env(name, default=None, required=False):
    value = os.getenv(name, default)
    if required and not value:
        raise SystemExit(f"Required environment variable is missing: {name}")
    return value

def ident(name, default):
    value = env(name, default)
    if not _IDENT.fullmatch(value):
        raise SystemExit(f"{name} must contain only letters, numbers and underscores")
    return value

def flag(name, default="false"):
    return env(name, default).strip().lower() in ("1", "true", "yes", "on")

def opt_int(name):
    value = env(name)
    return int(value) if value else None
