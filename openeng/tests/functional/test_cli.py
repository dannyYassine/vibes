from pathlib import Path

import pytest

from openeng.config import Settings
from openeng.main import main


@pytest.fixture(autouse=True)
def openrouter_key(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")


def test_missing_workspace_exits_nonzero(tmp_path: Path, capsys):
    code = main(["enrich", str(tmp_path / "nope")])

    assert code == 1
    assert "workspace not found" in capsys.readouterr().err


def test_enrich_without_api_key_reports_agent_error(tmp_path: Path, monkeypatch, capsys):
    (tmp_path / "a.py").write_text("x")
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)

    code = main(["enrich", str(tmp_path)])

    assert code == 1
    assert "OPENROUTER_API_KEY is not set" in capsys.readouterr().err


def test_plan_without_enrichment_exits_nonzero(tmp_path: Path, capsys):
    (tmp_path / "a.py").write_text("x")

    code = main(["plan", str(tmp_path), "do a thing"])

    assert code == 1
    assert "run `openeng enrich" in capsys.readouterr().err


def test_parser_requires_a_command(capsys):
    with pytest.raises(SystemExit):
        main([])


def test_settings_read_model_from_env(monkeypatch):
    monkeypatch.setenv("OPENENG_MODEL", "deepseek/deepseek-v4.1-flash-1017")

    assert Settings.from_env().model == "deepseek/deepseek-v4.1-flash-1017"
