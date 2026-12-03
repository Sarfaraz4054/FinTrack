"""One-command setup for FinTrack.

Run from the project root:   python bootstrap.py      (Windows: py bootstrap.py)

It will:
  1. create backend/.venv and install the Python packages
  2. create backend/.env with a fresh random SECRET_KEY
  3. create the database tables with Alembic
  4. install the frontend packages with npm and create frontend/.env
"""
import os
import secrets
import shutil
import subprocess
import sys
import venv
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
FRONTEND = ROOT / "frontend"


def run(cmd, cwd):
    print("\n> " + " ".join(str(c) for c in cmd))
    subprocess.check_call([str(c) for c in cmd], cwd=cwd)


def main():
    if sys.version_info < (3, 10):
        sys.exit("Python 3.10 or newer is required (3.11+ recommended).")

    # ---- backend ----
    venv_dir = BACKEND / ".venv"
    if not venv_dir.exists():
        print("Creating virtual environment...")
        venv.create(venv_dir, with_pip=True)
    bin_dir = venv_dir / ("Scripts" if os.name == "nt" else "bin")
    py = bin_dir / ("python.exe" if os.name == "nt" else "python")

    run([py, "-m", "pip", "install", "--upgrade", "pip"], BACKEND)
    run([py, "-m", "pip", "install", "-r", "requirements.txt"], BACKEND)

    env_file = BACKEND / ".env"
    if not env_file.exists():
        text = (BACKEND / ".env.example").read_text()
        text = text.replace("replace-with-a-long-random-string", secrets.token_urlsafe(48))
        env_file.write_text(text)
        print("Created backend/.env with a new SECRET_KEY")

    versions = BACKEND / "alembic" / "versions"
    if not any(versions.glob("*.py")):
        run([py, "-m", "alembic", "revision", "--autogenerate", "-m", "create initial tables"], BACKEND)
    run([py, "-m", "alembic", "upgrade", "head"], BACKEND)

    # ---- frontend ----
    fe_env = FRONTEND / ".env"
    if not fe_env.exists():
        shutil.copy(FRONTEND / ".env.example", fe_env)
        print("Created frontend/.env")
    npm = shutil.which("npm")
    if npm:
        run([npm, "install"], FRONTEND)
    else:
        print("\nWARNING: npm was not found. Install Node.js from nodejs.org, then run 'npm install' inside frontend/.")

    print("\nSetup complete. Now follow the 'Run the app' section of INSTRUCTIONS.md")


if __name__ == "__main__":
    main()
