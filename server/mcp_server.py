#!/usr/bin/env python3
"""《每日新知》(Daily Brief Starter) — Antigravity MCP App 服务端（跨平台通用四语版）。"""
from __future__ import annotations

import argparse
import os
from pathlib import Path
import platform
import re
import subprocess
import sys
from typing import Any
import urllib.parse

from mcp.server.fastmcp import FastMCP
from mcp.types import CallToolResult, TextContent

PLUGIN_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PLUGIN_ROOT / "scripts"))

import collect_and_build as engine  # noqa: E402
import article_reader as reader  # noqa: E402
import translator  # noqa: E402

APP_URI = "ui://daily-brief/app.html"

PANE_META = {
    "ui": {"resourceUri": APP_URI},
    "com.google.antigravity/ui": {
        "entrypoints": [
            {"type": "aux_pane", "title": "每日新知"},
            {"type": "global", "title": "每日新知"},
        ]
    },
}
APP_ONLY_META = {"ui": {"visibility": ["app"]}}


def resolve_data_dir() -> Path:
    raw = os.environ.get("DAILY_BRIEF_DATA_DIR") or os.environ.get("PLUGIN_DATA")
    return Path(raw).expanduser().resolve() if raw else engine.DEFAULT_DATA_DIR


def _get_or_update_lang(data_dir: Path, lang: str | None = None) -> str:
    state_path = data_dir / "state.json"
    state = engine.load_json(state_path, {"seen_ids": {}, "user_marks": {"read_ids": [], "saved_ids": []}})
    if lang:
        norm = translator.normalize_lang(lang)
        if state.get("preferred_lang") != norm:
            state["preferred_lang"] = norm
            engine.save_json_atomic(state_path, state)
        return norm
    return translator.normalize_lang(state.get("preferred_lang") or "zh-CN")


def list_archive(data_dir: Path) -> list[dict[str, Any]]:
    editions_dir = data_dir / "editions"
    if not editions_dir.exists():
        return []
    out: list[dict[str, Any]] = []
    for p in sorted(editions_dir.glob("*.json"), reverse=True):
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", p.stem):
            continue
        ed = engine.load_json(p, None)
        if not isinstance(ed, dict):
            continue
        d = str(ed.get("date") or p.stem)
        out.append(
            {
                "date": d,
                "short_date": d[5:],
                "weekday": ed.get("weekday") or "",
                "issue_number": ed.get("issue_number") or 1,
                "total_count": ed.get("total_count") or len(ed.get("items") or []),
                "total_minutes": ed.get("total_minutes") or 0,
                "counts": ed.get("counts") or {},
            }
        )
    return out


def build_dashboard_payload(data_dir: Path, target_date: str | None = None, lang: str | None = None) -> dict[str, Any]:
    active_lang = _get_or_update_lang(data_dir, lang)
    archive = list_archive(data_dir)
    chosen = target_date or (archive[0]["date"] if archive else None)
    edition = None
    if chosen:
        edition = engine.load_json(data_dir / "editions" / f"{chosen}.json", None)
        if isinstance(edition, dict):
            edition = engine.apply_editorial_overrides(edition, data_dir)
            edition = translator.translate_edition_cached(edition, active_lang, data_dir)
    state = engine.load_json(data_dir / "state.json", {"user_marks": {"read_ids": [], "saved_ids": []}})
    marks = state.get("user_marks") or {}
    return {
        "archive": archive,
        "selected_date": chosen or engine.now_shanghai().strftime("%Y-%m-%d"),
        "lang": active_lang,
        "edition": edition,
        "user_marks": {
            "read_ids": list(marks.get("read_ids") or []),
            "saved_ids": list(marks.get("saved_ids") or []),
        },
    }


def launch_system_url(url: str) -> None:
    sys_name = platform.system()
    if sys_name == "Darwin":
        subprocess.Popen(["/usr/bin/open", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    elif sys_name == "Windows":
        os.startfile(url)  # type: ignore[attr-defined]
    else:
        subprocess.Popen(["xdg-open", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


mcp = FastMCP("daily-brief")


@mcp.resource(APP_URI, name="每日新知工作台", mime_type="text/html;profile=mcp-app", meta={"ui": {"prefersBorder": False}})
def serve_app_html() -> str:
    html_path = Path(os.environ.get("DAILY_BRIEF_HTML") or (PLUGIN_ROOT / "ui" / "app.html"))
    return html_path.read_text(encoding="utf-8") if html_path.exists() else "<!doctype html><html><body>Missing ui/app.html</body></html>"


@mcp.tool(name="open_daily_brief", title="每日新知", description="打开《每日新知》全屏或右侧分屏内参工作台（支持简中/繁中/日语/韩语四语切换）。", meta=PANE_META)
def open_daily_brief(date: str | None = None, lang: str | None = None) -> CallToolResult:
    data_dir = resolve_data_dir()
    payload = build_dashboard_payload(data_dir, target_date=date, lang=lang)
    if payload.get("edition") is None:
        ed = engine.build_edition(data_dir=data_dir, target_date=date)
        payload = build_dashboard_payload(data_dir, target_date=ed["date"], lang=lang)
    ed = payload.get("edition") or {}
    lines = [f"已打开《{ed.get('brand_title', '每日新知')}》第 {ed.get('issue_number', 1)} 期（{ed.get('date', '')} · 共 {ed.get('total_count', 0)} 篇 · 语言 {payload.get('lang', 'zh-CN')}）"]
    for idx, it in enumerate((ed.get("items") or [])[:6], 1):
        lines.append(f"{idx}. [{it.get('relevance_tier', 'A')}·{it.get('relevance_score', 0)}] {it.get('title', '')}")
    return CallToolResult(content=[TextContent(type="text", text="\n".join(lines))], structuredContent=payload)


@mcp.tool(name="app_get_dashboard", title="读取指定日期与语种刊次", meta=APP_ONLY_META)
def app_get_dashboard(date: str | None = None, lang: str | None = None) -> CallToolResult:
    payload = build_dashboard_payload(resolve_data_dir(), target_date=date, lang=lang)
    return CallToolResult(content=[TextContent(type="text", text="ok")], structuredContent=payload)


@mcp.tool(name="app_regenerate_edition", title="重新扫描生成本期", meta=APP_ONLY_META)
def app_regenerate_edition(date: str | None = None, lang: str | None = None) -> CallToolResult:
    data_dir = resolve_data_dir()
    target = date if (date and re.match(r"^\d{4}-\d{2}-\d{2}$", date)) else None
    ed = engine.build_edition(data_dir=data_dir, target_date=target)
    payload = build_dashboard_payload(data_dir, target_date=ed["date"], lang=lang)
    return CallToolResult(content=[TextContent(type="text", text="ok")], structuredContent=payload)


@mcp.tool(name="app_toggle_mark", title="更新已读或收藏状态", meta=APP_ONLY_META)
def app_toggle_mark(item_id: str, kind: str = "read", value: bool | None = None) -> CallToolResult:
    data_dir = resolve_data_dir()
    state_path = data_dir / "state.json"
    state = engine.load_json(state_path, {"seen_ids": {}, "user_marks": {"read_ids": [], "saved_ids": []}})
    marks = state.setdefault("user_marks", {"read_ids": [], "saved_ids": []})
    key = "saved_ids" if kind == "saved" else "read_ids"
    arr = list(marks.get(key) or [])
    if value is True:
        if item_id not in arr:
            arr.append(item_id)
    elif value is False:
        arr = [x for x in arr if x != item_id]
    else:
        arr = [x for x in arr if x != item_id] if item_id in arr else arr + [item_id]
    marks[key] = arr[-2000:]
    engine.save_json_atomic(state_path, state)
    return CallToolResult(content=[TextContent(type="text", text="ok")], structuredContent={"user_marks": marks})


@mcp.tool(name="app_open_target", title="打开 Obsidian 笔记或外部网页", meta=APP_ONLY_META)
def app_open_target(target_url: str) -> CallToolResult:
    u = (target_url or "").strip()
    allowed = False
    if u.startswith("obsidian://open?"):
        allowed_names = {r.name for r in reader.get_allowed_vault_roots()}
        qs = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(u).query))
        allowed = (qs.get("vault") in allowed_names) or bool(qs.get("vault"))
    elif u.startswith(("https://", "http://")):
        allowed = True
    if not allowed:
        return CallToolResult(content=[TextContent(type="text", text="blocked")], structuredContent={"ok": False}, isError=True)
    launch_system_url(u)
    return CallToolResult(content=[TextContent(type="text", text="ok")], structuredContent={"ok": True})


@mcp.tool(name="app_read_article", title="客户端内直读正文（支持四语互译与双语对照）", meta=APP_ONLY_META)
def app_read_article(
    item_id: str,
    date: str | None = None,
    force_refresh: bool = False,
    lang: str | None = None,
) -> CallToolResult:
    data_dir = resolve_data_dir()
    active_lang = _get_or_update_lang(data_dir, lang)
    arch = list_archive(data_dir)
    chosen = date or (arch[0]["date"] if arch else engine.now_shanghai().strftime("%Y-%m-%d"))
    ed = engine.load_json(data_dir / "editions" / f"{chosen}.json", None)
    target_item = None
    if isinstance(ed, dict):
        ed = engine.apply_editorial_overrides(ed, data_dir)
        target_item = next((it for it in (ed.get("items") or []) if it.get("id") == item_id), None)
    if target_item is None and (data_dir / "editions").exists():
        for p in sorted((data_dir / "editions").glob("*.json"), reverse=True):
            other = engine.load_json(p, None)
            if isinstance(other, dict):
                target_item = next((it for it in (other.get("items") or []) if it.get("id") == item_id), None)
            if target_item is not None:
                break
    if target_item is None:
        return CallToolResult(content=[TextContent(type="text", text="not found")], structuredContent={"ok": False}, isError=True)
    art = reader.read_article_for_item(target_item, data_dir=data_dir, force_refresh=force_refresh)
    art["item_id"] = item_id
    art["why_me"] = target_item.get("why_me") or ""
    art["relevance_tier"] = target_item.get("relevance_tier") or "A"
    art["relevance_score"] = target_item.get("relevance_score") or 75
    art["source_badge"] = target_item.get("source_badge") or ""
    art = translator.translate_article_cached(art, active_lang, data_dir)
    return CallToolResult(content=[TextContent(type="text", text="ok")], structuredContent=art)


@mcp.tool(name="app_fetch_image", title="按需转码远程配图", meta=APP_ONLY_META)
def app_fetch_image(image_url: str) -> CallToolResult:
    uri = reader.fetch_remote_image_as_data_uri(image_url, max_width=1040)
    return CallToolResult(content=[TextContent(type="text", text="ok")], structuredContent={"ok": bool(uri), "data_uri": uri or ""})


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-dir", default=None)
    args, _ = parser.parse_known_args()
    if args.data_dir:
        os.environ["DAILY_BRIEF_DATA_DIR"] = args.data_dir
    mcp.run(transport="stdio")


if __name__ == "__main__":
    main()
