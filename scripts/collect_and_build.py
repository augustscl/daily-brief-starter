#!/usr/bin/env python3
"""《每日新知》(Daily Brief Starter) — 配置驱动的多源增量扫描、去重聚簇与个人相关度成刊引擎。

所有个人路径、RSS 信源、关注方向权重与内部笔记过滤词均从插件根目录 profile.json 读取，
复刻者无需修改本脚本代码即可定制自己的行业内参工作台。
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
from html import unescape
from html.parser import HTMLParser
import importlib.util
import json
import os
from pathlib import Path
import re
from typing import Any
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

SHANGHAI_TZ = timezone(timedelta(hours=8))
PLUGIN_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATA_DIR = Path.home() / ".gemini" / "antigravity" / "plugin_data" / "daily-brief"
WEEKDAY_CN = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]

FORBIDDEN_REPLACEMENTS = [
    ("——", "，"),
    ("值得注意的是，", ""),
    ("值得注意的是", ""),
    ("需要强调的是，", ""),
    ("需要强调的是", ""),
    ("综上所述，", ""),
    ("综上所述", ""),
    ("赋能", "支持"),
    ("助力", "帮助"),
    ("闭环", "完整链路"),
    ("抓手", "切入点"),
    ("颗粒度", "细节"),
    ("底层逻辑", "核心机制"),
]

ACTION_BONUS_WORDS = (
    "实操", "实战", "复盘", "开源", "发布", "上线", "实测", "教程",
    "从0到1", "从 0 到 1", "万粉", "变现", "流水", "收益", "源码", "框架",
)
FLUFF_PENALTY_WORDS = (
    "震惊", "居然", "颠覆", "炸裂", "史诗级", "刚刚！", "疯了",
)
WECHAT_BLOCKED_MARKERS = (
    "环境异常", "完成验证后即可继续访问", "请完成验证后继续访问",
    "访问过于频繁", "操作频繁，请稍后再试", "请完成安全验证",
)


def now_shanghai() -> datetime:
    return datetime.now(SHANGHAI_TZ)


def load_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def save_json_atomic(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)


def load_profile(plugin_root: Path | None = None) -> dict[str, Any]:
    root = plugin_root or PLUGIN_ROOT
    custom = root / "profile.json"
    example = root / "profile.example.json"
    if custom.exists():
        data = load_json(custom, {})
        if isinstance(data, dict) and data:
            return data
    data = load_json(example, {})
    return data if isinstance(data, dict) else {}


def clean_prose(text: str) -> str:
    if not text:
        return ""
    s = unescape(str(text))
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", s)
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)
    s = re.sub(r"https?://\S+", "", s)
    s = re.sub(r"不是([^，。；！？]{1,24})，而是", r"跳过\1，直接转向", s)
    s = re.sub(r"并非([^，。；！？]{1,24})，而是", r"不靠\1，直接靠", s)
    for bad, good in FORBIDDEN_REPLACEMENTS:
        s = s.replace(bad, good)
    s = re.sub(r"[ \t\u00a0]+", " ", s)
    s = re.sub(r"\n{2,}", " ", s)
    return s.strip()


def truncate_sentences(text: str, max_chars: int = 190) -> str:
    s = clean_prose(text)
    if len(s) <= max_chars:
        return s
    cut = s[:max_chars]
    for sep in ("。", "！", "？", "；", ". "):
        idx = cut.rfind(sep)
        if idx >= int(max_chars * 0.55):
            return cut[: idx + len(sep)].strip()
    return cut.rstrip("，、,; ") + "…"


def estimate_read_minutes(text: str, default: int = 4) -> int:
    chars = len(re.sub(r"\s+", "", text or ""))
    return default if chars <= 0 else max(2, min(25, round(chars / 450)))


def make_obsidian_url(vault_name: str, rel_md_path: str) -> str:
    rel_no_ext = re.sub(r"\.md$", "", rel_md_path)
    return (
        "obsidian://open?vault="
        + urllib.parse.quote(vault_name, safe="")
        + "&file="
        + urllib.parse.quote(rel_no_ext, safe="/")
    )


def parse_frontmatter(md_text: str) -> tuple[dict[str, Any], str]:
    if not md_text.startswith("---\n"):
        return {}, md_text
    end = md_text.find("\n---\n", 4)
    if end == -1:
        return {}, md_text
    raw_fm = md_text[4:end]
    body = md_text[end + 5 :]
    meta: dict[str, Any] = {}
    for line in raw_fm.splitlines():
        if ":" not in line:
            continue
        k, v = line.split(":", 1)
        k, v = k.strip(), v.strip()
        if not k:
            continue
        if v.startswith("[") and v.endswith("]"):
            try:
                meta[k] = json.loads(v)
                continue
            except Exception:
                pass
        meta[k] = v.strip('"').strip("'")
    return meta, body


# ---------------------------------------------------------------------------
# 1. 本地 Obsidian 知识库通用增量扫描（支持多库配置）
# ---------------------------------------------------------------------------

def collect_obsidian_vault(
    vault_cfg: dict[str, Any],
    target_date: str,
    lookback_hours: int = 32,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    v_name = str(vault_cfg.get("name") or "本地笔记库")
    diag: dict[str, Any] = {"source": v_name, "status": "ok", "count": 0, "filtered": 0}
    if not vault_cfg.get("enabled", False):
        diag["status"] = "disabled"
        return [], diag

    vault_path = Path(str(vault_cfg.get("path") or "")).expanduser().resolve()
    if not vault_path.exists():
        diag["status"] = "vault_missing"
        return [], diag

    exclude_types = tuple(vault_cfg.get("exclude_content_types") or [])
    exclude_keywords = tuple(vault_cfg.get("exclude_keywords") or [])
    daily_subdir = str(vault_cfg.get("daily_log_subdir") or "").strip()
    notes_subdir = str(vault_cfg.get("notes_subdir") or "").strip()

    candidate_paths: set[Path] = set()
    if daily_subdir:
        daily_log = vault_path / daily_subdir / f"{target_date}.md"
        if daily_log.exists():
            log_text = daily_log.read_text(encoding="utf-8", errors="replace")
            for match in re.finditer(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]", log_text):
                rel = match.group(1).strip()
                if rel.startswith(("90-", "80-", "99-", "00-")) or Path(rel).name.startswith("00-"):
                    continue
                md_path = vault_path / (rel if rel.endswith(".md") else f"{rel}.md")
                if md_path.exists():
                    candidate_paths.add(md_path)

    target_dt = datetime.strptime(target_date, "%Y-%m-%d").replace(
        hour=23, minute=59, second=59, tzinfo=SHANGHAI_TZ
    )
    cutoff_dt = target_dt - timedelta(hours=lookback_hours)

    scan_root = (vault_path / notes_subdir) if notes_subdir else vault_path
    if scan_root.exists():
        for md_path in scan_root.rglob("*.md"):
            rel_parts = md_path.relative_to(vault_path).parts
            if any(p.startswith((".", "90-", "99-", "80-", "报表")) for p in rel_parts):
                continue
            if md_path.name.startswith("00-"):
                continue
            try:
                mtime = datetime.fromtimestamp(md_path.stat().st_mtime, tz=SHANGHAI_TZ)
                if cutoff_dt <= mtime <= target_dt + timedelta(hours=2):
                    candidate_paths.add(md_path)
            except OSError:
                continue

    items: list[dict[str, Any]] = []
    for md_path in sorted(candidate_paths):
        try:
            raw = md_path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        meta, body = parse_frontmatter(raw)
        title = str(meta.get("title") or md_path.stem).strip()

        m_ctype = re.search(r"-\s*\*\*内容类型\*\*\s*：\s*([^\n]+)", body)
        content_label = m_ctype.group(1).strip() if m_ctype else str(meta.get("content_type") or "")
        if any(ex in content_label for ex in exclude_types):
            diag["filtered"] += 1
            continue
        head_sample = f"{title}\n{content_label}\n{body[:800]}"
        if any(kw in head_sample for kw in exclude_keywords):
            diag["filtered"] += 1
            continue

        summary = ""
        for pat in (
            r"##\s*摘要\s*\n+(.+?)(?=\n##\s|\Z)",
            r"####\s*录音总结\s*\n+(.+?)(?=\n\*\*|\n###|\n##|\Z)",
        ):
            m_s = re.search(pat, body, flags=re.S)
            if m_s:
                summary = truncate_sentences(m_s.group(1), 195)
                break
        if not summary:
            paras = [
                ln.strip()
                for ln in body.splitlines()
                if ln.strip() and not ln.strip().startswith(("#", "<!--", "- ", "!", "["))
            ]
            summary = truncate_sentences(" ".join(paras[:3]), 190)

        rel_path = str(md_path.relative_to(vault_path))
        obs_url = make_obsidian_url(vault_path.name, rel_path)
        orig_url = str(meta.get("original_url") or "")
        if not orig_url:
            m_lk = re.search(r"https?://[^\s<>)\"']+", body[:500])
            if m_lk:
                orig_url = m_lk.group(0)

        uid = hashlib.sha1(f"{vault_path.name}:{rel_path}".encode("utf-8")).hexdigest()[:12]
        badge_suffix = content_label.split("/")[0].strip() if content_label else "笔记"
        items.append(
            {
                "id": f"obs:{uid}",
                "title": clean_prose(title),
                "summary": summary or f"来自本地 Obsidian 知识库「{v_name}」，点击可在右侧直接展开全文。",
                "source_group": v_name,
                "source_badge": f"{v_name}·{badge_suffix}"[:16],
                "author": str(meta.get("author") or v_name),
                "topic_hint": str(meta.get("primary_topic") or content_label),
                "published_at": str(meta.get("published") or target_date),
                "url": orig_url or obs_url,
                "web_url": orig_url,
                "obsidian_url": obs_url,
                "local_path": str(md_path),
                "read_minutes": estimate_read_minutes(body, default=5),
                "raw_tags": meta.get("topics") if isinstance(meta.get("topics"), list) else [v_name],
            }
        )

    diag["count"] = len(items)
    return items, diag


# ---------------------------------------------------------------------------
# 2. 可选腾讯 IMA 个人知识库扫描
# ---------------------------------------------------------------------------

class _MetaParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.meta_desc = ""
        self.site_name = ""
        self.in_content = 0
        self.in_p = False
        self.ignored = 0
        self.paragraphs: list[str] = []
        self._buf: list[str] = []
        self.visible_head: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        ad = {k.lower(): (v or "") for k, v in attrs}
        if tag in ("script", "style", "noscript"):
            self.ignored += 1
            return
        if tag == "meta":
            prop = ad.get("property", "").lower() or ad.get("name", "").lower()
            content = ad.get("content", "").strip()
            if prop in ("og:description", "description") and content and not self.meta_desc:
                self.meta_desc = content
            elif prop in ("og:site_name", "twitter:site") and content and not self.site_name:
                self.site_name = content
        if ad.get("id") == "js_content" or tag == "article":
            self.in_content += 1
        elif self.in_content > 0 and tag in ("div", "section"):
            self.in_content += 1
        if tag in ("p", "section") and self.in_content > 0:
            self.in_p = True

    def handle_endtag(self, tag: str) -> None:
        if tag in ("script", "style", "noscript") and self.ignored > 0:
            self.ignored -= 1
            return
        if tag in ("p", "section") and self.in_p:
            txt = "".join(self._buf).strip()
            self._buf.clear()
            if len(txt) >= 22 and len(self.paragraphs) < 5:
                self.paragraphs.append(txt)
            self.in_p = False
        if self.in_content > 0 and tag in ("div", "section", "article"):
            self.in_content -= 1

    def handle_data(self, data: str) -> None:
        if self.ignored > 0:
            return
        if len(self.visible_head) < 40:
            self.visible_head.append(data)
        if self.in_p and len(self.paragraphs) < 5:
            self._buf.append(data)


def _fetch_public_snippet(url: str) -> tuple[str, str]:
    if not url or not url.startswith("https://"):
        return "", ""
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"},
    )
    try:
        with urllib.request.urlopen(req, timeout=4.5) as resp:
            if resp.status != 200:
                return "", ""
            raw = resp.read(220 * 1024).decode("utf-8", errors="replace")
    except Exception:
        return "", ""
    parser = _MetaParser()
    try:
        parser.feed(raw)
    except Exception:
        return "", ""
    if any(m in " ".join(parser.visible_head) for m in WECHAT_BLOCKED_MARKERS):
        return "", ""
    m_nick = re.search(r'var\s+nickname\s*=\s*htmlDecode\("([^"]+)"\)|id="js_name"[^>]*>\s*([^<\s]+)', raw)
    account = (m_nick.group(1) or m_nick.group(2) or "").strip() if m_nick else parser.site_name
    snippet = " ".join(parser.paragraphs[:3]) or parser.meta_desc
    return truncate_sentences(snippet, 195), clean_prose(account)


def collect_ima_optional(
    ima_cfg: dict[str, Any],
    target_date: str,
    state: dict[str, Any],
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    kb_name = str(ima_cfg.get("knowledge_base_name") or "IMA知识库")
    diag: dict[str, Any] = {"source": kb_name, "status": "disabled", "count": 0}
    if not ima_cfg.get("enabled", False):
        return [], diag

    # 支持直接读取 ~/.config/ima/{client_id,api_key} 调用官方只读端点
    cid_file = Path.home() / ".config" / "ima" / "client_id"
    key_file = Path.home() / ".config" / "ima" / "api_key"
    client_id = os.environ.get("IMA_OPENAPI_CLIENTID") or (cid_file.read_text().strip() if cid_file.exists() else "")
    api_key = os.environ.get("IMA_OPENAPI_APIKEY") or (key_file.read_text().strip() if key_file.exists() else "")
    if not client_id or not api_key:
        diag["status"] = "credentials_missing"
        return [], diag

    def ima_post(endpoint: str, body: dict[str, Any]) -> dict[str, Any]:
        req = urllib.request.Request(
            f"https://ima.qq.com/{endpoint}",
            data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
            headers={
                "ima-openapi-clientid": client_id,
                "ima-openapi-apikey": api_key,
                "Content-Type": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        if payload.get("code") not in (0, None) and "data" not in payload:
            raise RuntimeError(f"ima_code_{payload.get('code')}")
        return payload.get("data") or payload

    try:
        kb_id = state.get("ima_kb_id")
        if not kb_id:
            s_res = ima_post("openapi/wiki/v1/search_knowledge_base", {"query": kb_name, "cursor": "", "limit": 10})
            for row in s_res.get("info_list") or []:
                if row.get("kb_name", row.get("name")) == kb_name:
                    kb_id = row.get("kb_id") or row.get("id")
                    break
            if kb_id:
                state["ima_kb_id"] = kb_id
        if not kb_id:
            diag["status"] = "kb_not_found"
            return [], diag

        page = ima_post("openapi/wiki/v1/get_knowledge_list", {"knowledge_base_id": kb_id, "folder_id": "", "cursor": "", "limit": 40})
        rows = [r for r in (page.get("info_list") or page.get("knowledge_list") or []) if r.get("media_type") != 99 and r.get("media_id")]
    except Exception as exc:
        state.pop("ima_kb_id", None)
        diag["status"] = f"error:{type(exc).__name__}"
        return [], diag

    max_items = int(ima_cfg.get("max_items") or 15)
    seen_ima: dict[str, str] = state.setdefault("ima_root_seen", {})
    media_cache: dict[str, dict[str, str]] = state.setdefault("ima_media_cache", {})
    is_seed = not bool(seen_ima)
    selected: list[dict[str, Any]] = []

    for r in rows:
        mid = str(r["media_id"])
        if is_seed:
            if len(selected) < max_items:
                selected.append(r)
                seen_ima[mid] = target_date
            else:
                seen_ima[mid] = "baseline"
        else:
            prev = seen_ima.get(mid)
            if prev in (None, target_date) and len(selected) < max_items:
                selected.append(r)
                seen_ima[mid] = target_date

    items: list[dict[str, Any]] = []
    for r in selected:
        mid = str(r["media_id"])
        title = clean_prose(str(r.get("title") or "未命名条目"))
        cached = media_cache.get(mid)
        if not cached:
            pub_url = ""
            try:
                info = ima_post("openapi/wiki/v1/get_media_info", {"media_id": mid})
                for cand in [r.get("source_url"), info.get("original_url"), info.get("source_url"), (info.get("url_info") or {}).get("url")]:
                    if isinstance(cand, str) and cand.startswith("https://") and ".myqcloud.com" not in cand:
                        pub_url = cand
                        break
            except Exception:
                pub_url = ""
            snippet, account = _fetch_public_snippet(pub_url) if pub_url else ("", "")
            cached = {"url": pub_url, "snippet": snippet, "account": account}
            media_cache[mid] = cached

        url = cached.get("url") or "https://ima.qq.com/"
        snippet = cached.get("snippet") or f"收录于 IMA「{kb_name}」，点击标题可在右侧展开阅读原文。"
        account = cached.get("account") or ""
        badge = f"{kb_name[:6]}·{account}" if account else kb_name[:12]
        items.append(
            {
                "id": f"ima:{mid}",
                "title": title,
                "summary": snippet,
                "source_group": kb_name,
                "source_badge": badge[:18],
                "author": account or kb_name,
                "topic_hint": "",
                "published_at": target_date,
                "url": url,
                "obsidian_url": "",
                "local_path": "",
                "read_minutes": estimate_read_minutes(snippet, default=5),
                "raw_tags": r.get("tags") or [],
            }
        )

    diag["status"] = "ok"
    diag["count"] = len(items)
    return items, diag


# ---------------------------------------------------------------------------
# 3. 全网 RSS + Hacker News + 实时搜索注入
# ---------------------------------------------------------------------------

def _parse_feed_datetime(raw: str) -> datetime | None:
    if not raw:
        return None
    raw = raw.strip()
    try:
        dt = parsedate_to_datetime(raw)
        return dt.astimezone(SHANGHAI_TZ) if dt.tzinfo else dt.replace(tzinfo=timezone.utc).astimezone(SHANGHAI_TZ)
    except Exception:
        pass
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        return dt.astimezone(SHANGHAI_TZ) if dt.tzinfo else dt.replace(tzinfo=SHANGHAI_TZ)
    except Exception:
        return None


def _fetch_single_rss(src: dict[str, Any], cutoff_dt: datetime) -> list[dict[str, Any]]:
    req = urllib.request.Request(
        src["url"],
        headers={"User-Agent": "Mozilla/5.0 DailyBriefStarter/1.0", "Accept": "application/rss+xml, application/xml, text/xml, */*"},
    )
    try:
        with urllib.request.urlopen(req, timeout=7) as resp:
            xml_bytes = resp.read(1024 * 1024)
        root = ET.fromstring(xml_bytes)
    except Exception:
        return []

    limit = int(src.get("limit") or 6)
    out: list[dict[str, Any]] = []
    channel_items = root.findall(".//item")
    if channel_items:
        for el in channel_items[: limit * 2]:
            title = (el.findtext("title") or "").strip()
            link = (el.findtext("link") or "").strip()
            desc = (el.findtext("description") or "").strip()
            pub = el.findtext("pubDate") or ""
            dt = _parse_feed_datetime(pub)
            if dt and dt < cutoff_dt:
                continue
            if not title or not link:
                continue
            uid = hashlib.sha1(link.encode("utf-8")).hexdigest()[:12]
            out.append(
                {
                    "id": f"web:{src.get('id', 'rss')}:{uid}",
                    "title": clean_prose(title),
                    "summary": truncate_sentences(desc, 190) or f"来自 {src['name']} 的最新公开报道，点击可在右侧展开阅读。",
                    "source_group": "全网与X",
                    "source_badge": src["name"],
                    "author": src["name"],
                    "topic_hint": src.get("tier", "T1"),
                    "published_at": dt.isoformat() if dt else "",
                    "url": link,
                    "obsidian_url": "",
                    "local_path": "",
                    "read_minutes": 4,
                    "raw_tags": [src["name"]],
                }
            )
            if len(out) >= limit:
                break
        return out

    ns = {"atom": "http://www.w3.org/2005/Atom"}
    entries = root.findall(".//atom:entry", ns) or root.findall(".//entry")
    for el in entries[: limit * 2]:
        title = (el.findtext("atom:title", default="", namespaces=ns) or el.findtext("title") or "").strip()
        link = ""
        for lk in el.findall("atom:link", ns) + el.findall("link"):
            href = lk.attrib.get("href", "").strip()
            if href and lk.attrib.get("rel", "alternate") in ("alternate", ""):
                link = href
                break
        summary_raw = el.findtext("atom:summary", default="", namespaces=ns) or el.findtext("summary") or ""
        pub = el.findtext("atom:published", default="", namespaces=ns) or el.findtext("updated") or ""
        dt = _parse_feed_datetime(pub)
        if dt and dt < cutoff_dt:
            continue
        if not title or not link:
            continue
        if re.match(r"^v?\d+\.\d+", title):
            title = f"{src['name']} {title} 更新发布"
        uid = hashlib.sha1(link.encode("utf-8")).hexdigest()[:12]
        out.append(
            {
                "id": f"web:{src.get('id', 'atom')}:{uid}",
                "title": clean_prose(title),
                "summary": truncate_sentences(summary_raw, 190) or f"来自 {src['name']} 的官方更新说明。",
                "source_group": "全网与X",
                "source_badge": src["name"],
                "author": src["name"],
                "topic_hint": src.get("tier", "T1"),
                "published_at": dt.isoformat() if dt else "",
                "url": link,
                "obsidian_url": "",
                "local_path": "",
                "read_minutes": 4,
                "raw_tags": [src["name"]],
            }
        )
        if len(out) >= limit:
            break
    return out


def _fetch_hn_hot(cutoff_dt: datetime) -> list[dict[str, Any]]:
    ts = int(cutoff_dt.timestamp())
    api_url = (
        "https://hn.algolia.com/api/v1/search?"
        f"query=AI+OR+LLM+OR+Claude+OR+Gemini+OR+OpenAI+OR+MCP+OR+Agent&tags=story"
        f"&numericFilters=created_at_i>{ts},points>75&hitsPerPage=6"
    )
    req = urllib.request.Request(api_url, headers={"User-Agent": "DailyBriefStarter/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=6) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except Exception:
        return []
    out: list[dict[str, Any]] = []
    for hit in data.get("hits", [])[:5]:
        title = str(hit.get("title") or "").strip()
        url = str(hit.get("url") or f"https://news.ycombinator.com/item?id={hit.get('objectID')}")
        points = int(hit.get("points") or 0)
        comments = int(hit.get("num_comments") or 0)
        if not title:
            continue
        badge = "X 热议 · HN" if ("x.com/" in url or "twitter.com/" in url) else f"HN 热榜 · {points}分"
        out.append(
            {
                "id": f"web:hn:{hit.get('objectID')}",
                "title": clean_prose(title),
                "summary": f"海外开发者社区高赞讨论（Hacker News {points} 赞 · {comments} 条评论），点击可在右侧直读或跳转原链。",
                "source_group": "全网与X",
                "source_badge": badge,
                "author": "Hacker News",
                "topic_hint": "海外热榜",
                "published_at": str(hit.get("created_at") or ""),
                "url": url,
                "obsidian_url": "",
                "local_path": "",
                "read_minutes": 5,
                "raw_tags": ["HackerNews"],
            }
        )
    return out


def collect_web_and_signals(
    profile: dict[str, Any],
    target_date: str,
    data_dir: Path,
    lookback_hours: int = 36,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    diag: dict[str, Any] = {"source": "全网与X", "status": "ok", "count": 0}
    target_dt = datetime.strptime(target_date, "%Y-%m-%d").replace(
        hour=23, minute=59, second=59, tzinfo=SHANGHAI_TZ
    )
    cutoff_dt = target_dt - timedelta(hours=lookback_hours)

    rss_list = profile.get("rss_sources") if isinstance(profile.get("rss_sources"), list) else []
    collected: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futs = [pool.submit(_fetch_single_rss, src, cutoff_dt) for src in rss_list if isinstance(src, dict) and src.get("url")]
        if profile.get("enable_hacker_news", True):
            futs.append(pool.submit(_fetch_hn_hot, cutoff_dt))
        for f in as_completed(futs):
            try:
                collected.extend(f.result())
            except Exception:
                continue

    injected = load_json(data_dir / "web_signals" / f"{target_date}.json", [])
    if isinstance(injected, dict):
        injected = injected.get("items", [])
    if isinstance(injected, list):
        for raw in injected:
            if not isinstance(raw, dict) or not raw.get("title") or not raw.get("url"):
                continue
            url = str(raw["url"]).strip()
            uid = str(raw.get("id") or f"web:signal:{hashlib.sha1(url.encode()).hexdigest()[:12]}")
            is_x = "x.com/" in url or "twitter.com/" in url
            default_badge = "X 平台热议" if is_x else "全网热讯"
            collected.append(
                {
                    "id": uid,
                    "title": clean_prose(str(raw["title"])),
                    "summary": truncate_sentences(str(raw.get("summary") or ""), 200),
                    "why_me": clean_prose(str(raw.get("why_me") or "")),
                    "source_group": "全网与X",
                    "source_badge": str(raw.get("source_badge") or default_badge),
                    "author": str(raw.get("author") or default_badge),
                    "topic_hint": str(raw.get("track") or ""),
                    "published_at": str(raw.get("published_at") or target_date),
                    "url": url,
                    "obsidian_url": "",
                    "local_path": "",
                    "read_minutes": int(raw.get("read_minutes") or 4),
                    "raw_tags": raw.get("tags") if isinstance(raw.get("tags"), list) else [],
                    "manual_score": raw.get("relevance_score"),
                }
            )

    diag["count"] = len(collected)
    return collected, diag


# ---------------------------------------------------------------------------
# 4. 个人相关度评分与同事件聚簇
# ---------------------------------------------------------------------------

def score_item(item: dict[str, Any], tracks: list[dict[str, Any]]) -> dict[str, Any]:
    haystack = " ".join(
        [
            str(item.get("title") or ""),
            str(item.get("summary") or ""),
            str(item.get("topic_hint") or ""),
            " ".join(str(t) for t in (item.get("raw_tags") or [])),
        ]
    ).lower()

    score = 60 if item.get("local_path") else 56
    if "精华" in str(item.get("source_badge") or ""):
        score += 4

    best_track = tracks[0]["track"] if tracks else "行业动态"
    best_gain = 0
    best_why = "公开新动态，可点击标题在右侧阅读器查看一手原文。"

    for rule in tracks:
        kws = [str(k).lower() for k in (rule.get("keywords") or [])]
        hits = [k for k in kws if k in haystack]
        if hits:
            w = int(rule.get("weight") or 20)
            gain = min(w, int(w * 0.56) + (len(hits) - 1) * 4)
            score += int(gain * 0.50)
            if gain > best_gain:
                best_gain = gain
                best_track = str(rule.get("track") or best_track)
                tpls = rule.get("why_templates") or [best_why]
                idx = int(hashlib.md5(item["title"].encode("utf-8")).hexdigest(), 16) % len(tpls)
                best_why = str(tpls[idx])

    score += min(9, sum(1 for w in ACTION_BONUS_WORDS if w in haystack) * 3)
    score -= sum(1 for w in FLUFF_PENALTY_WORDS if w in str(item.get("title") or "")) * 8

    if isinstance(item.get("manual_score"), (int, float)):
        score = int(round(0.35 * score + 0.65 * float(item["manual_score"])))

    score = max(42, min(98, score))
    tier = "S" if score >= 86 else ("A" if score >= 74 else "B")

    item["relevance_score"] = score
    item["relevance_tier"] = tier
    item["track"] = item.get("track") or best_track
    if not item.get("why_me"):
        item["why_me"] = best_why
    return item


def _tokens_for_cluster(title: str, summary: str = "") -> set[str]:
    s = f"{title} {summary[:90]}".lower()
    en_words = {
        w for w in re.findall(r"[a-z0-9][a-z0-9.\-+]{2,}", s)
        if w not in {"the", "and", "for", "with", "how", "why", "from", "new", "app", "pro", "com", "https", "http", "www"}
    }
    zh_clean = re.sub(r"[^\u4e00-\u9fff]", "", title.lower())
    zh_bigrams = {zh_clean[i : i + 2] for i in range(len(zh_clean) - 1)} - {
        "人工智能", "大模型", "智能体", "是什么", "怎么", "如何", "为什么", "发布", "最新",
    }
    return en_words | zh_bigrams


def cluster_and_dedupe(items: list[dict[str, Any]], promo_words: list[str]) -> list[dict[str, Any]]:
    by_url: dict[str, dict[str, Any]] = {}
    unique_items: list[dict[str, Any]] = []
    for it in sorted(items, key=lambda x: x.get("relevance_score", 0), reverse=True):
        combined = f"{it.get('title', '')} {it.get('summary', '')[:80]}"
        if any(w in combined for w in promo_words):
            continue
        norm_url = re.sub(r"[?#].*$", "", str(it.get("url") or "")).rstrip("/")
        if norm_url and norm_url in by_url and not norm_url.startswith("obsidian://"):
            by_url[norm_url].setdefault("related_sources", []).append(
                {"source_badge": it["source_badge"], "title": it["title"], "url": it.get("obsidian_url") or it["url"]}
            )
            continue
        if norm_url:
            by_url[norm_url] = it
        unique_items.append(it)

    clusters: list[tuple[set[str], dict[str, Any]]] = []
    for it in unique_items:
        toks = _tokens_for_cluster(it["title"], it.get("summary", ""))
        merged = False
        if len(toks) >= 2:
            for c_toks, leader in clusters:
                inter = toks & c_toks
                en_inter = {w for w in inter if re.match(r"^[a-z0-9]", w)}
                union = max(1, min(len(toks), len(c_toks)))
                if len(en_inter) >= 2 or (len(inter) >= 4 and (len(inter) / union) >= 0.55):
                    leader.setdefault("related_sources", []).append(
                        {"source_badge": it["source_badge"], "title": it["title"], "url": it.get("obsidian_url") or it["url"]}
                    )
                    leader["relevance_score"] = min(99, leader["relevance_score"] + 2)
                    if leader["relevance_score"] >= 86:
                        leader["relevance_tier"] = "S"
                    merged = True
                    break
        if not merged:
            clusters.append((toks, it))

    result = [leader for _, leader in clusters]
    result.sort(key=lambda x: (x.get("relevance_score", 0), 1 if x.get("obsidian_url") else 0), reverse=True)
    return result


def apply_editorial_overrides(edition: dict[str, Any], data_dir: Path) -> dict[str, Any]:
    ov = load_json(data_dir / "editorial_overrides" / f"{edition['date']}.json", None)
    if not isinstance(ov, dict):
        return edition
    if ov.get("lead_summary"):
        edition["lead_summary"] = clean_prose(str(ov["lead_summary"]))
    if ov.get("curation_mode"):
        edition["curation_mode"] = str(ov["curation_mode"])
    item_map = ov.get("items")
    if isinstance(item_map, dict):
        for it in edition.get("items", []):
            patch = item_map.get(it["id"])
            if not isinstance(patch, dict):
                continue
            for field in ("title", "summary", "why_me", "track", "relevance_tier"):
                if patch.get(field):
                    it[field] = clean_prose(str(patch[field])) if field in ("title", "summary", "why_me") else patch[field]
            if isinstance(patch.get("relevance_score"), (int, float)):
                it["relevance_score"] = int(patch["relevance_score"])
                it["relevance_tier"] = "S" if it["relevance_score"] >= 86 else ("A" if it["relevance_score"] >= 74 else "B")
        edition["items"].sort(key=lambda x: x.get("relevance_score", 0), reverse=True)
    return edition


def build_edition(
    data_dir: Path,
    target_date: str | None = None,
    lookback_hours: int | None = None,
) -> dict[str, Any]:
    profile = load_profile()
    now = now_shanghai()
    date_str = target_date or now.strftime("%Y-%m-%d")
    dt_obj = datetime.strptime(date_str, "%Y-%m-%d")
    hours = int(lookback_hours or profile.get("lookback_hours") or 32)
    max_total = int(profile.get("max_total_items") or 30)

    state_path = data_dir / "state.json"
    state = load_json(state_path, {"seen_ids": {}, "user_marks": {"read_ids": [], "saved_ids": []}})
    seen_ids: dict[str, str] = state.setdefault("seen_ids", {})

    raw_all: list[dict[str, Any]] = []
    diagnostics: dict[str, Any] = {}
    configured_groups: list[str] = []

    for v_cfg in profile.get("obsidian_vaults") or []:
        if isinstance(v_cfg, dict) and v_cfg.get("enabled"):
            g_name = str(v_cfg.get("name") or "本地笔记")
            configured_groups.append(g_name)
            v_items, v_diag = collect_obsidian_vault(v_cfg, date_str, lookback_hours=hours)
            raw_all.extend(v_items)
            diagnostics[g_name] = v_diag

    ima_cfg = profile.get("ima") or {}
    if isinstance(ima_cfg, dict) and ima_cfg.get("enabled"):
        ima_name = str(ima_cfg.get("knowledge_base_name") or "IMA知识库")
        configured_groups.append(ima_name)
        i_items, i_diag = collect_ima_optional(ima_cfg, date_str, state)
        raw_all.extend(i_items)
        diagnostics[ima_name] = i_diag

    configured_groups.append("全网与X")
    w_items, w_diag = collect_web_and_signals(profile, date_str, data_dir, lookback_hours=max(hours, 36))
    raw_all.extend(w_items)
    diagnostics["全网与X"] = w_diag

    tracks = profile.get("tracks") if isinstance(profile.get("tracks"), list) else []
    promo_words = profile.get("promo_skip_words") if isinstance(profile.get("promo_skip_words"), list) else []

    fresh_items: list[dict[str, Any]] = []
    for it in raw_all:
        prev = seen_ids.get(it["id"])
        if prev and prev != date_str:
            continue
        fresh_items.append(score_item(it, tracks))

    clustered = cluster_and_dedupe(fresh_items, promo_words)
    final_items = clustered[:max_total]
    for it in final_items:
        seen_ids[it["id"]] = date_str

    counts: dict[str, int] = {}
    for g in configured_groups:
        counts[g] = sum(1 for x in final_items if x["source_group"] == g)
    total_minutes = sum(int(x.get("read_minutes") or 4) for x in final_items)

    editions_dir = data_dir / "editions"
    editions_dir.mkdir(parents=True, exist_ok=True)
    existing_dates = sorted(
        {p.stem for p in editions_dir.glob("*.json") if re.match(r"^\d{4}-\d{2}-\d{2}$", p.stem)} | {date_str}
    )
    issue_number = existing_dates.index(date_str) + 1

    top_highlights = "；".join(f"《{it['title'][:28]}》" for it in final_items[:3])
    src_summary = "、".join(f"{k} {v} 篇" for k, v in counts.items())
    lead = (
        f"本期共扫描收录 {len(final_items)} 条精选信号（{src_summary}）。"
        f"排在最前面的核心看点包括：{top_highlights}。"
        f"点击任意卡片标题即可在右侧直接展开原版排版正文。"
        if final_items
        else "当前时间窗口内暂未扫到新增条目，可点击右上角「重新生成」复扫或检查 profile.json 信源配置。"
    )

    edition: dict[str, Any] = {
        "date": date_str,
        "issue_number": issue_number,
        "brand_title": str(profile.get("brand_title") or "每日新知"),
        "brand_subtitle": str(profile.get("brand_subtitle") or "本地知识库 · 全网热讯 · 个人内参"),
        "masthead_kicker": str(profile.get("masthead_kicker") or "个人 AI 与行业实操内参"),
        "schedule_time": str(profile.get("schedule_time") or "11:00"),
        "track_names": [str(t.get("track")) for t in tracks if t.get("track")],
        "display_date": f"{dt_obj.month} 月 {dt_obj.day} 日 · {WEEKDAY_CN[dt_obj.weekday()]}",
        "weekday": WEEKDAY_CN[dt_obj.weekday()],
        "generated_at": now.strftime("%Y-%m-%d %H:%M:%S"),
        "published_hm": now.strftime("%H:%M"),
        "curation_mode": "个人相关度权重引擎",
        "counts": counts,
        "total_count": len(final_items),
        "total_minutes": total_minutes,
        "lead_summary": lead,
        "diagnostics": diagnostics,
        "items": final_items,
    }
    edition = apply_editorial_overrides(edition, data_dir)

    save_json_atomic(editions_dir / f"{date_str}.json", edition)
    save_json_atomic(state_path, state)
    return edition


def main() -> None:
    parser = argparse.ArgumentParser(description="构建《每日新知》指定日期刊次")
    parser.add_argument("--data-dir", default=os.environ.get("PLUGIN_DATA") or str(DEFAULT_DATA_DIR))
    parser.add_argument("--date", default=None)
    parser.add_argument("--lookback-hours", type=int, default=None)
    args = parser.parse_args()

    data_dir = Path(args.data_dir).expanduser().resolve()
    ed = build_edition(data_dir=data_dir, target_date=args.date, lookback_hours=args.lookback_hours)
    print(
        json.dumps(
            {
                "ok": True,
                "date": ed["date"],
                "issue_number": ed["issue_number"],
                "total_count": ed["total_count"],
                "counts": ed["counts"],
                "edition_file": str(data_dir / "editions" / f"{ed['date']}.json"),
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
