#!/usr/bin/env python3
"""《每日新知》(Daily Brief Starter v1.2) — Antigravity MCP App 服务端。

支持能力：
- 分屏原版直读（Obsidian 原稿 / 公众号 / 媒体专栏 / GitHub 仓库 README / Gist）
- 简中 / 繁中 / 日语 / 韩语 四语全文互译与双语对照
- 一键「✦ 存选题」带切入角度批注回流本地 Obsidian 选题池
- 跨期全局秒搜 + 「📊 近7日盘点」复盘与周报导出
- 「✕ 少推此类」负反馈折叠与个人相关度权重自学习
- 面板内可视化「⚙ 偏好设置」读写与定时任务同步
"""
from __future__ import annotations

import argparse
import copy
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


def _load_state(data_dir: Path) -> dict[str, Any]:
    state = engine.load_json(
        data_dir / "state.json",
        {"seen_ids": {}, "user_marks": {"read_ids": [], "saved_ids": [], "topic_ids": [], "topic_notes": {}}},
    )
    marks = state.setdefault("user_marks", {})
    marks.setdefault("read_ids", [])
    marks.setdefault("saved_ids", [])
    marks.setdefault("topic_ids", [])
    marks.setdefault("topic_notes", {})
    engine.ensure_feedback_struct(state)
    return state


def _format_user_marks(state: dict[str, Any]) -> dict[str, Any]:
    marks = state.get("user_marks") or {}
    fb = state.get("feedback") or {}
    return {
        "read_ids": list(marks.get("read_ids") or []),
        "saved_ids": list(marks.get("saved_ids") or []),
        "topic_ids": list(marks.get("topic_ids") or []),
        "topic_notes": dict(marks.get("topic_notes") or {}),
        "dismissed_ids": list(fb.get("dismissed_ids") or []),
    }


def _get_or_update_lang(data_dir: Path, lang: str | None = None) -> str:
    state_path = data_dir / "state.json"
    state = _load_state(data_dir)
    if lang:
        norm = translator.normalize_lang(lang)
        if state.get("preferred_lang") != norm:
            state["preferred_lang"] = norm
            engine.save_json_atomic(state_path, state)
        return norm
    return translator.normalize_lang(state.get("preferred_lang") or "zh-CN")


def list_archive(data_dir: Path, dismissed_ids: set[str] | None = None) -> list[dict[str, Any]]:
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
        items = [x for x in (ed.get("items") or []) if not dismissed_ids or x.get("id") not in dismissed_ids]
        out.append(
            {
                "date": d,
                "short_date": d[5:],
                "weekday": ed.get("weekday") or "",
                "issue_number": ed.get("issue_number") or 1,
                "total_count": len(items),
                "total_minutes": sum(int(x.get("read_minutes") or 4) for x in items),
                "counts": ed.get("counts") or {},
            }
        )
    return out


def _find_item_across_editions(
    data_dir: Path,
    item_id: str,
    preferred_date: str | None = None,
) -> tuple[dict[str, Any] | None, str]:
    editions_dir = data_dir / "editions"
    if preferred_date:
        ed = engine.load_json(editions_dir / f"{preferred_date}.json", None)
        if isinstance(ed, dict):
            ed = engine.apply_editorial_overrides(ed, data_dir)
            hit = next((it for it in (ed.get("items") or []) if it.get("id") == item_id), None)
            if hit is not None:
                return hit, str(ed.get("date") or preferred_date)
    if editions_dir.exists():
        for p in sorted(editions_dir.glob("*.json"), reverse=True):
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", p.stem):
                continue
            ed = engine.load_json(p, None)
            if isinstance(ed, dict):
                ed = engine.apply_editorial_overrides(ed, data_dir)
                hit = next((it for it in (ed.get("items") or []) if it.get("id") == item_id), None)
                if hit is not None:
                    return hit, str(ed.get("date") or p.stem)
    return None, preferred_date or engine.now_shanghai().strftime("%Y-%m-%d")


def _filter_dismissed_from_edition(edition: dict[str, Any], dismissed_set: set[str]) -> dict[str, Any]:
    if not dismissed_set or not isinstance(edition, dict):
        return edition
    items = edition.get("items") or []
    kept = [it for it in items if it.get("id") not in dismissed_set]
    if len(kept) == len(items):
        return edition
    ed = copy.deepcopy(edition)
    ed["items"] = kept
    ed["total_count"] = len(kept)
    ed["total_minutes"] = sum(int(x.get("read_minutes") or 4) for x in kept)
    old_counts = ed.get("counts") or {}
    ed["counts"] = {k: sum(1 for x in kept if x.get("source_group") == k) for k in old_counts}
    return ed


def build_dashboard_payload(data_dir: Path, target_date: str | None = None, lang: str | None = None) -> dict[str, Any]:
    active_lang = _get_or_update_lang(data_dir, lang)
    state = _load_state(data_dir)
    dismissed_set = set((state.get("feedback") or {}).get("dismissed_ids") or [])
    archive = list_archive(data_dir, dismissed_ids=dismissed_set)
    chosen = target_date or (archive[0]["date"] if archive else None)
    edition = None
    if chosen:
        edition = engine.load_json(data_dir / "editions" / f"{chosen}.json", None)
        if isinstance(edition, dict):
            edition = engine.apply_editorial_overrides(edition, data_dir, dismissed_ids=dismissed_set)
            edition = translator.translate_edition_cached(edition, active_lang, data_dir)
            edition = _filter_dismissed_from_edition(edition, dismissed_set)
            engine.ensure_edition_source_levels(edition)
    profile = engine.load_profile()
    return {
        "archive": archive,
        "selected_date": chosen or engine.now_shanghai().strftime("%Y-%m-%d"),
        "lang": active_lang,
        "edition": edition,
        "user_marks": _format_user_marks(state),
        "feedback_summary": engine.compute_feedback_suggestions(state, profile),
        "obsidian_inbox_file": str(profile.get("obsidian_inbox_file") or ""),
    }


def launch_system_url(url: str) -> None:
    sys_name = platform.system()
    if sys_name == "Darwin":
        subprocess.Popen(["/usr/bin/open", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    elif sys_name == "Windows":
        os.startfile(url)  # type: ignore[attr-defined]
    else:
        subprocess.Popen(["xdg-open", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def _resolve_inbox_path(profile: dict[str, Any]) -> Path:
    override = os.environ.get("DAILY_BRIEF_INBOX_OVERRIDE")
    if override:
        return Path(override).expanduser().resolve()
    raw = str(profile.get("obsidian_inbox_file") or "~/Documents/每日新知选题池.md").strip()
    return Path(raw).expanduser().resolve()


mcp = FastMCP("daily-brief")


@mcp.resource(APP_URI, name="每日新知工作台", mime_type="text/html;profile=mcp-app", meta={"ui": {"prefersBorder": False}})
def serve_app_html() -> str:
    html_path = Path(os.environ.get("DAILY_BRIEF_HTML") or (PLUGIN_ROOT / "ui" / "app.html"))
    return html_path.read_text(encoding="utf-8") if html_path.exists() else "<!doctype html><html><body>Missing ui/app.html</body></html>"


@mcp.tool(name="open_daily_brief", title="每日新知", description="打开《每日新知》全屏或右侧分屏内参工作台（支持四语切换、存选题回流 Obsidian、跨期全搜与近7日盘点）。", meta=PANE_META)
def open_daily_brief(date: str | None = None, lang: str | None = None) -> CallToolResult:
    data_dir = resolve_data_dir()
    payload = build_dashboard_payload(data_dir, target_date=date, lang=lang)
    if payload.get("edition") is None:
        ed = engine.build_edition(data_dir=data_dir, target_date=date)
        payload = build_dashboard_payload(data_dir, target_date=ed["date"], lang=lang)
    ed = payload.get("edition") or {}
    lines = [f"已打开《{ed.get('brand_title', '每日新知')}》第 {ed.get('issue_number', 1)} 期（{ed.get('date', '')} · 共 {ed.get('total_count', 0)} 篇 · 语言 {payload.get('lang', 'zh-CN')}）"]
    for idx, it in enumerate((ed.get("items") or [])[:6], 1):
        sl_lbl = it.get("source_level_label") or it.get("source_level") or "L2·精编"
        lines.append(f"{idx}. [{it.get('relevance_tier', 'A')}·{it.get('relevance_score', 0)} | {sl_lbl}] {it.get('title', '')}")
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
def app_toggle_mark(item_id: str, kind: str = "read", value: bool | None = None, date: str | None = None) -> CallToolResult:
    data_dir = resolve_data_dir()
    state_path = data_dir / "state.json"
    state = _load_state(data_dir)
    marks = state["user_marks"]
    key = "saved_ids" if kind == "saved" else "read_ids"
    arr = list(marks.get(key) or [])
    was_in = item_id in arr
    if value is True:
        next_val = True
        if not was_in:
            arr.append(item_id)
    elif value is False:
        next_val = False
        arr = [x for x in arr if x != item_id]
    else:
        next_val = not was_in
        arr = [x for x in arr if x != item_id] if was_in else arr + [item_id]
    marks[key] = arr[-2000:]

    prof = engine.load_profile()
    if kind == "saved" and next_val and not was_in:
        hit_item, _ = _find_item_across_editions(data_dir, item_id, date)
        if hit_item:
            engine.record_item_feedback(state, hit_item, "positive", prof.get("tracks"))

    engine.save_json_atomic(state_path, state)
    return CallToolResult(
        content=[TextContent(type="text", text="ok")],
        structuredContent={
            "user_marks": _format_user_marks(state),
            "feedback_summary": engine.compute_feedback_suggestions(state, prof),
        },
    )


@mcp.tool(name="app_save_to_obsidian", title="一键存选题与批注回流 Obsidian", meta=APP_ONLY_META)
def app_save_to_obsidian(
    item_id: str,
    date: str | None = None,
    angle: str = "",
    note: str = "",
    open_after: bool = False,
) -> CallToolResult:
    data_dir = resolve_data_dir()
    hit_item, ed_date = _find_item_across_editions(data_dir, item_id, date)
    if hit_item is None:
        return CallToolResult(content=[TextContent(type="text", text="not found")], structuredContent={"ok": False}, isError=True)

    prof = engine.load_profile()
    inbox_path = _resolve_inbox_path(prof)
    inbox_path.parent.mkdir(parents=True, exist_ok=True)

    now = engine.now_shanghai()
    today_heading = f"## {now.strftime('%Y-%m-%d')}"
    hm_str = now.strftime("%Y-%m-%d %H:%M")

    clean_angle = angle.strip()
    clean_note = note.strip()
    angle_prefix = f"[{clean_angle}] " if clean_angle else ""
    engine.ensure_item_source_level(hit_item)
    title = str(hit_item.get("title") or "未命名选题").strip()
    tier = str(hit_item.get("relevance_tier") or "A")
    score = hit_item.get("relevance_score") or 75
    track = str(hit_item.get("track") or "")
    badge = str(hit_item.get("source_badge") or hit_item.get("source_group") or "")
    src_lvl_lbl = str(hit_item.get("source_level_label") or hit_item.get("source_level") or "L2·精编")
    web_url = str(hit_item.get("web_url") or (hit_item.get("url") if not str(hit_item.get("url") or "").startswith("obsidian://") else "") or "")
    obs_item_url = str(hit_item.get("obsidian_url") or "")

    links_parts = []
    if web_url:
        links_parts.append(f"[查看原链]({web_url})")
    if obs_item_url:
        links_parts.append(f"[本地原稿]({obs_item_url})")
    links_str = (" · " + " · ".join(links_parts)) if links_parts else ""

    entry_lines = [
        f"### - [ ] {angle_prefix}{title}",
        f"- **收录时间**：{hm_str}（刊次 {ed_date}） · **相关度**：{tier} · {score}（{track}）",
        f"- **信息来源**：`[{src_lvl_lbl}]` {badge}{links_str}",
        f"- **核心摘要**：{hit_item.get('summary') or ''}",
    ]
    if hit_item.get("why_me"):
        entry_lines.append(f"- **与我何干**：{hit_item.get('why_me')}")
    if clean_note:
        entry_lines.append(f"- **切入想法**：{clean_note}")
    entry_block = "\n".join(entry_lines) + "\n"

    existing = inbox_path.read_text(encoding="utf-8", errors="replace") if inbox_path.exists() else ""
    if not existing.strip():
        doc_text = (
            f"# {prof.get('brand_title') or '每日新知'} · 灵感与选题池\n\n"
            "> 由《每日新知》侧边栏工作台一键回流沉淀，可直接在此勾选排期或附入对话展开成稿。\n\n"
            f"{today_heading}\n\n{entry_block}"
        )
    elif today_heading in existing:
        idx = existing.find(today_heading) + len(today_heading)
        doc_text = existing[:idx] + "\n\n" + entry_block + existing[idx:].lstrip("\n")
        if not doc_text.endswith("\n"):
            doc_text += "\n"
    else:
        # Insert newest date section right below top intro or append cleanly
        m_first_h2 = re.search(r"^##\s+\d{4}-\d{2}-\d{2}", existing, flags=re.M)
        if m_first_h2:
            pos = m_first_h2.start()
            doc_text = existing[:pos] + f"{today_heading}\n\n{entry_block}\n" + existing[pos:]
        else:
            doc_text = existing.rstrip() + f"\n\n{today_heading}\n\n{entry_block}"

    tmp = inbox_path.with_suffix(inbox_path.suffix + ".tmp")
    tmp.write_text(doc_text, encoding="utf-8")
    tmp.replace(inbox_path)

    state_path = data_dir / "state.json"
    state = _load_state(data_dir)
    marks = state["user_marks"]
    t_ids = list(marks.get("topic_ids") or [])
    if item_id not in t_ids:
        t_ids.append(item_id)
    marks["topic_ids"] = t_ids[-2000:]
    marks.setdefault("topic_notes", {})[item_id] = {
        "angle": clean_angle,
        "note": clean_note,
        "at": hm_str,
    }
    engine.record_item_feedback(state, hit_item, "positive", prof.get("tracks"))
    engine.save_json_atomic(state_path, state)

    obs_inbox_url = engine.resolve_obsidian_url_for_file(inbox_path)
    if open_after:
        launch_system_url(obs_inbox_url or inbox_path.as_uri())

    return CallToolResult(
        content=[TextContent(type="text", text="ok")],
        structuredContent={
            "ok": True,
            "file_path": str(inbox_path),
            "file_name": inbox_path.name,
            "obsidian_url": obs_inbox_url,
            "user_marks": _format_user_marks(state),
            "feedback_summary": engine.compute_feedback_suggestions(state, prof),
        },
    )


@mcp.tool(name="app_feedback_item", title="少推此类负反馈或撤销", meta=APP_ONLY_META)
def app_feedback_item(item_id: str, date: str | None = None, action: str = "dismiss") -> CallToolResult:
    data_dir = resolve_data_dir()
    state_path = data_dir / "state.json"
    state = _load_state(data_dir)
    prof = engine.load_profile()
    hit_item, _ = _find_item_across_editions(data_dir, item_id, date)
    target_obj = hit_item or {"id": item_id, "title": "", "raw_tags": []}

    polarity = "undo_negative" if action == "undo_dismiss" else "negative"
    engine.record_item_feedback(state, target_obj, polarity, prof.get("tracks"))
    engine.save_json_atomic(state_path, state)

    return CallToolResult(
        content=[TextContent(type="text", text="ok")],
        structuredContent={
            "ok": True,
            "action": action,
            "item_id": item_id,
            "user_marks": _format_user_marks(state),
            "feedback_summary": engine.compute_feedback_suggestions(state, prof),
        },
    )


@mcp.tool(name="app_search_archive", title="跨期全局秒搜往期精选", meta=APP_ONLY_META)
def app_search_archive(query: str, lang: str | None = None, limit: int = 40) -> CallToolResult:
    data_dir = resolve_data_dir()
    active_lang = _get_or_update_lang(data_dir, lang)
    q = (query or "").strip().lower()
    tokens = [tk for tk in re.split(r"\s+", q) if tk]
    if not tokens:
        return CallToolResult(content=[TextContent(type="text", text="empty")], structuredContent={"ok": True, "query": "", "total": 0, "items": []})

    state = _load_state(data_dir)
    dismissed_set = set((state.get("feedback") or {}).get("dismissed_ids") or [])
    editions_dir = data_dir / "editions"
    matched: list[dict[str, Any]] = []
    seen_item_ids: set[str] = set()

    if editions_dir.exists():
        for p in sorted(editions_dir.glob("*.json"), reverse=True):
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", p.stem):
                continue
            ed = engine.load_json(p, None)
            if not isinstance(ed, dict):
                continue
            ed = engine.apply_editorial_overrides(ed, data_dir, dismissed_ids=dismissed_set)
            ed_date = str(ed.get("date") or p.stem)
            issue_num = int(ed.get("issue_number") or 1)
            for it in ed.get("items") or []:
                iid = str(it.get("id") or "")
                if not iid or iid in seen_item_ids or iid in dismissed_set:
                    continue
                hay = " ".join(
                    [
                        str(it.get("title") or ""),
                        str(it.get("summary") or ""),
                        str(it.get("why_me") or ""),
                        str(it.get("source_badge") or ""),
                        str(it.get("source_level") or ""),
                        str(it.get("source_level_label") or ""),
                        str(it.get("author") or ""),
                        str(it.get("track") or ""),
                        " ".join(str(t) for t in (it.get("raw_tags") or [])),
                    ]
                ).lower()
                if all(tk in hay for tk in tokens):
                    seen_item_ids.add(iid)
                    cp = copy.deepcopy(it)
                    cp["edition_date"] = ed_date
                    cp["short_date"] = ed_date[5:]
                    cp["issue_number"] = issue_num
                    matched.append(cp)
                    if len(matched) >= limit:
                        break
            if len(matched) >= limit:
                break

    translated_items = translator.translate_items_list(matched, active_lang)
    return CallToolResult(
        content=[TextContent(type="text", text="ok")],
        structuredContent={
            "ok": True,
            "query": query,
            "total": len(translated_items),
            "items": translated_items,
        },
    )


@mcp.tool(name="app_get_weekly_digest", title="近7日高优信号盘点与周报导出", meta=APP_ONLY_META)
def app_get_weekly_digest(lang: str | None = None, export_to_obsidian: bool = False) -> CallToolResult:
    data_dir = resolve_data_dir()
    active_lang = _get_or_update_lang(data_dir, lang)
    state = _load_state(data_dir)
    prof = engine.load_profile()
    marks = state["user_marks"]
    saved_set = set(marks.get("saved_ids") or [])
    topic_set = set(marks.get("topic_ids") or [])
    read_set = set(marks.get("read_ids") or [])
    topic_notes = marks.get("topic_notes") or {}
    dismissed_set = set((state.get("feedback") or {}).get("dismissed_ids") or [])

    editions_dir = data_dir / "editions"
    recent_files = sorted(
        [p for p in (editions_dir.glob("*.json") if editions_dir.exists() else []) if re.match(r"^\d{4}-\d{2}-\d{2}$", p.stem)],
        reverse=True,
    )[:7]

    all_items: list[dict[str, Any]] = []
    dates_included: list[str] = []
    track_counter: dict[str, dict[str, int]] = {}
    source_counter: dict[str, int] = {}

    for p in recent_files:
        ed = engine.load_json(p, None)
        if not isinstance(ed, dict):
            continue
        ed = engine.apply_editorial_overrides(ed, data_dir, dismissed_ids=dismissed_set)
        d_str = str(ed.get("date") or p.stem)
        issue_num = int(ed.get("issue_number") or 1)
        dates_included.append(d_str)
        for it in ed.get("items") or []:
            iid = str(it.get("id") or "")
            if iid in dismissed_set:
                continue
            cp = copy.deepcopy(it)
            cp["edition_date"] = d_str
            cp["short_date"] = d_str[5:]
            cp["issue_number"] = issue_num
            all_items.append(cp)

            trk = str(it.get("track") or "其他")
            st = track_counter.setdefault(trk, {"count": 0, "s_count": 0})
            st["count"] += 1
            if it.get("relevance_tier") == "S":
                st["s_count"] += 1

            sg = str(it.get("source_group") or "全网与X")
            source_counter[sg] = source_counter.get(sg, 0) + 1

    total_items = len(all_items)
    tier_s_count = sum(1 for x in all_items if x.get("relevance_tier") == "S")
    saved_in_7d = [x for x in all_items if x.get("id") in saved_set]
    topic_in_7d = [x for x in all_items if x.get("id") in topic_set]
    read_in_7d = sum(1 for x in all_items if x.get("id") in read_set)
    total_mins = sum(int(x.get("read_minutes") or 4) for x in all_items)

    def _priority_key(x: dict[str, Any]) -> tuple[int, int, int, str]:
        iid = str(x.get("id") or "")
        return (
            1 if iid in topic_set else 0,
            1 if iid in saved_set else 0,
            int(x.get("relevance_score") or 0),
            str(x.get("edition_date") or ""),
        )

    highlights_raw = sorted(all_items, key=_priority_key, reverse=True)[:16]
    date_range = f"{dates_included[-1][5:]} ~ {dates_included[0][5:]}" if dates_included else ""

    # Generate crisp Markdown weekly review
    md_lines = [
        f"# {prof.get('brand_title') or '每日新知'} · 近 {len(dates_included)} 期高优信号盘点（{date_range}）",
        "",
        f"- **盘点范围**：共 {len(dates_included)} 期 · 精选 {total_items} 篇（S 级必看 {tier_s_count} 篇 · 已精读 {read_in_7d} 篇 · ★ 收藏 {len(saved_in_7d)} 篇 · ✦ 入选题池 {len(topic_in_7d)} 篇）",
        "- **信源分布**：" + "、".join(f"{k} {v} 篇" for k, v in sorted(source_counter.items(), key=lambda x: x[1], reverse=True)),
        "- **赛道热度**：" + "、".join(f"{k} {v['count']} 篇（S级 {v['s_count']}）" for k, v in sorted(track_counter.items(), key=lambda x: x[1]["count"], reverse=True)),
        "",
        "## 一、已入选题池与重点收藏",
        "",
    ]
    starred_pool = [x for x in highlights_raw if x.get("id") in topic_set or x.get("id") in saved_set]
    if starred_pool:
        for it in starred_pool:
            iid = str(it["id"])
            tn = topic_notes.get(iid) or {}
            tag_str = f"[{tn.get('angle')}] " if tn.get("angle") else ("✦ 选题 " if iid in topic_set else "★ 收藏 ")
            url_s = str(it.get("web_url") or it.get("url") or "")
            sl_lbl = it.get("source_level_label") or it.get("source_level") or "L2·精编"
            md_lines.append(f"- **{tag_str}{it['title']}**（{it['short_date']} · [{sl_lbl}] {it.get('source_badge')} · {it.get('relevance_tier')}·{it.get('relevance_score')}）")
            md_lines.append(f"  - 摘要：{it.get('summary')}")
            if tn.get("note"):
                md_lines.append(f"  - 切入批注：{tn['note']}")
            elif it.get("why_me"):
                md_lines.append(f"  - 与我何干：{it['why_me']}")
            if url_s:
                md_lines.append(f"  - 链接：{url_s}")
    else:
        md_lines.append("- 暂未标记选题或收藏，以下为近期评分最高的 S 级核心信号：")

    md_lines.extend(["", "## 二、近期 S 级高分看点 Top 榜", ""])
    for idx, it in enumerate([x for x in highlights_raw if x.get("id") not in topic_set][:10], 1):
        sl_lbl = it.get("source_level_label") or it.get("source_level") or "L2·精编"
        md_lines.append(
            f"{idx}. **[{it.get('relevance_tier')}·{it.get('relevance_score')} | {sl_lbl}] {it['title']}**（{it['short_date']} · {it.get('source_badge')}）— {it.get('why_me') or it.get('summary')}"
        )
    markdown_report = "\n".join(md_lines) + "\n"

    exported_path = ""
    exported_obs_url = ""
    if export_to_obsidian:
        inbox_p = _resolve_inbox_path(prof)
        inbox_p.parent.mkdir(parents=True, exist_ok=True)
        weekly_p = inbox_p.parent / f"每日新知近7日盘点-{engine.now_shanghai().strftime('%Y-%m-%d')}.md"
        tmp = weekly_p.with_suffix(".md.tmp")
        tmp.write_text(markdown_report, encoding="utf-8")
        tmp.replace(weekly_p)
        exported_path = str(weekly_p)
        exported_obs_url = engine.resolve_obsidian_url_for_file(weekly_p)

    # Localize track names & highlight cards if needed
    track_rows = [
        {
            "track": k,
            "count": v["count"],
            "s_count": v["s_count"],
            "pct": round(v["count"] * 100 / max(1, total_items)),
        }
        for k, v in sorted(track_counter.items(), key=lambda x: x[1]["count"], reverse=True)
    ]
    if active_lang != "zh-CN" and track_rows:
        tr_names = translator.translate_plain_list([r["track"] for r in track_rows], active_lang)
        for r, tn in zip(track_rows, tr_names):
            r["track"] = tn

    highlights_localized = translator.translate_items_list(highlights_raw, active_lang)

    return CallToolResult(
        content=[TextContent(type="text", text="ok")],
        structuredContent={
            "ok": True,
            "edition_count": len(dates_included),
            "date_range": date_range,
            "total_items": total_items,
            "tier_s_count": tier_s_count,
            "saved_count": len(saved_in_7d),
            "topic_count": len(topic_in_7d),
            "read_count": read_in_7d,
            "total_minutes": total_mins,
            "track_stats": track_rows,
            "highlights": highlights_localized,
            "markdown_report": markdown_report,
            "exported_path": exported_path,
            "exported_obsidian_url": exported_obs_url,
            "feedback_summary": engine.compute_feedback_suggestions(state, prof),
        },
    )


@mcp.tool(name="app_get_profile", title="读取个人偏好配置与自学习建议", meta=APP_ONLY_META)
def app_get_profile() -> CallToolResult:
    data_dir = resolve_data_dir()
    state = _load_state(data_dir)
    prof = engine.load_profile()
    return CallToolResult(
        content=[TextContent(type="text", text="ok")],
        structuredContent={
            "ok": True,
            "profile": prof,
            "feedback_summary": engine.compute_feedback_suggestions(state, prof),
        },
    )


@mcp.tool(name="app_save_profile", title="保存可视化偏好配置并可选重跑", meta=APP_ONLY_META)
def app_save_profile(
    profile_data: dict[str, Any] | None = None,
    apply_learned: bool = False,
    rebuild_now: bool = False,
    date: str | None = None,
    lang: str | None = None,
) -> CallToolResult:
    data_dir = resolve_data_dir()
    state_path = data_dir / "state.json"
    state = _load_state(data_dir)

    if isinstance(profile_data, dict) and profile_data:
        saved_prof = engine.save_profile(profile_data)
    else:
        saved_prof = engine.load_profile()

    if apply_learned:
        saved_prof = engine.apply_feedback_to_profile(state)
        engine.save_json_atomic(state_path, state)

    translator._TERM_PATTERN = translator._build_term_pattern()

    dash = None
    if rebuild_now:
        target = date if (date and re.match(r"^\d{4}-\d{2}-\d{2}$", date)) else None
        ed = engine.build_edition(data_dir=data_dir, target_date=target)
        dash = build_dashboard_payload(data_dir, target_date=ed["date"], lang=lang)
    else:
        dash = build_dashboard_payload(data_dir, target_date=date, lang=lang)

    return CallToolResult(
        content=[TextContent(type="text", text="ok")],
        structuredContent={
            "ok": True,
            "profile": saved_prof,
            "feedback_summary": engine.compute_feedback_suggestions(_load_state(data_dir), saved_prof),
            "dashboard": dash,
        },
    )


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
    target_item, ed_date = _find_item_across_editions(data_dir, item_id, date)
    if target_item is None:
        return CallToolResult(content=[TextContent(type="text", text="not found")], structuredContent={"ok": False}, isError=True)
    engine.ensure_item_source_level(target_item)
    art = reader.read_article_for_item(target_item, data_dir=data_dir, force_refresh=force_refresh)
    art["item_id"] = item_id
    art["edition_date"] = ed_date
    art["why_me"] = target_item.get("why_me") or ""
    art["relevance_tier"] = target_item.get("relevance_tier") or "A"
    art["relevance_score"] = target_item.get("relevance_score") or 75
    art["source_badge"] = target_item.get("source_badge") or ""
    art["source_level"] = target_item.get("source_level") or "L2"
    art["source_level_label"] = target_item.get("source_level_label") or "L2·精编"
    art["source_level_note"] = target_item.get("source_level_note") or ""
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
