#!/usr/bin/env python3
"""《每日新知》(Daily Brief Starter v1.2) — 配置驱动的多源增量扫描、GitHub 热榜、负反馈自调权与成刊引擎。

所有个人路径、Obsidian 选题回流路径、GitHub 检索词、RSS 信源、关注方向权重与过滤词均从插件根目录 profile.json 读取，
复刻者无需修改代码即可在面板内可视化定制自己的行业内参工作台。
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
    ("心智", "认知"),
]

ACTION_BONUS_WORDS = (
    "实操", "实战", "复盘", "开源", "发布", "上线", "实测", "教程",
    "从0到1", "从 0 到 1", "万粉", "变现", "流水", "收益", "源码", "框架",
)
FLUFF_PENALTY_WORDS = (
    "震惊", "居然", "颠覆", "炸裂", "史诗级", "刚刚！", "疯了", "彻底火了",
)
WECHAT_BLOCKED_MARKERS = (
    "环境异常", "完成验证后即可继续访问", "请完成验证后继续访问",
    "访问过于频繁", "操作频繁，请稍后再试", "请完成安全验证",
)
SIGNAL_STOPWORDS = {
    "the", "and", "for", "with", "how", "why", "from", "new", "app", "pro",
    "com", "https", "http", "www", "github", "open", "source", "using",
    "based", "tool", "tools", "ai", "人工智能", "大模型", "开源", "笔记",
    "方法论", "全网热讯", "精华帖", "风向标", "海外热榜",
}

SOURCE_LEVEL_META: dict[str, tuple[str, str]] = {
    "L1": ("L1·一手", "一手权威信源：厂商官方发布、开源仓库源码、学术论文或官方统计数据，可直接核验"),
    "L2": ("L2·精编", "专业二审信源：主流科技商业媒体报道、社群加精复盘或体系化课程方法论，引用数据请标明作者口径"),
    "L3": ("L3·风向", "社区风向信源：社媒热议、风向标短帖、独立博客或待核传闻，成稿引用前请回溯核对一手出处"),
}

L1_EXACT_HOSTS = {
    "github.com", "gist.github.com", "gitlab.com", "huggingface.co",
    "arxiv.org", "nature.com", "science.org", "nber.org", "jamanetwork.com",
    "openreview.net", "dl.acm.org", "ieee.org",
    "openai.com", "platform.openai.com", "anthropic.com", "claude.ai", "code.claude.com",
    "deepmind.google", "blog.google", "ai.google.dev", "cloud.google.com",
    "ai.meta.com", "about.fb.com", "deepseek.com", "api-docs.deepseek.com",
    "qwenlm.github.io", "mistral.ai", "x.ai", "docs.x.ai",
    "microsoft.com", "blogs.microsoft.com", "developer.apple.com", "machinelearning.apple.com",
    "developers.cloudflare.com", "blog.cloudflare.com", "modelcontextprotocol.io",
    "vercel.com", "cursor.com", "docs.cursor.com",
}
L1_HOST_SUFFIXES = (
    ".gov", ".gov.cn", ".edu", ".edu.cn", ".ac.uk", ".ac.jp",
    ".googleblog.com", ".github.io",
)
L2_MEDIA_HOSTS = {
    "jiqizhixin.com", "qbitai.com", "geekpark.net", "36kr.com", "latepost.com",
    "huxiu.com", "tmtpost.com", "infoq.cn", "infoq.com", "sspai.com", "ifanr.com",
    "venturebeat.com", "techcrunch.com", "theverge.com", "wired.com", "arstechnica.com",
    "mittechnologyreview.com", "reuters.com", "bloomberg.com", "ft.com", "wsj.com",
    "nytimes.com", "economist.com", "dataconomy.com", "semafor.com", "theinformation.com",
    "zdnet.com", "cnbc.com", "fortune.com", "forbes.com", "mp.weixin.qq.com",
}
L3_SOCIAL_HOSTS = {
    "x.com", "twitter.com", "news.ycombinator.com", "reddit.com", "v2ex.com",
    "xiaohongshu.com", "weibo.com", "zhihu.com", "zhuanlan.zhihu.com",
    "okjike.com", "m.okjike.com", "threads.net", "bsky.app", "linux.do",
}
HEARSAY_MARKERS = (
    "据称", "网传", "传闻", "爆料", "小道消息", "未经证实", "未证实",
    "没有披露平台", "未披露平台", "疑似泄露", "内部爆料",
)


def _extract_host(url: str) -> str:
    if not url or url.startswith("obsidian://"):
        return ""
    try:
        h = urllib.parse.urlsplit(url).hostname or ""
        return h.lower().removeprefix("www.")
    except Exception:
        return ""


def infer_source_level(item: dict[str, Any]) -> tuple[str, str, str]:
    """根据显式标记、真实 URL 域名、渠道类型与文本传闻特征推断三级信源角标 (L1/L2/L3)。"""
    explicit = str(item.get("source_level") or "").strip().upper()
    if explicit in SOURCE_LEVEL_META:
        lbl, desc = SOURCE_LEVEL_META[explicit]
        return explicit, lbl, str(item.get("source_level_note") or desc)

    iid = str(item.get("id") or "")
    web_url = str(item.get("web_url") or item.get("url") or "").strip()
    host = _extract_host(web_url)
    badge = str(item.get("source_badge") or "")
    hint = str(item.get("topic_hint") or "")
    text_sample = f"{item.get('title') or ''} {item.get('summary') or ''}"

    # 1. 官方一手域名 / 开源代码库 / 学术与政府权威域名 -> L1
    if iid.startswith("gh:") or host in L1_EXACT_HOSTS or (host and host.endswith(L1_HOST_SUFFIXES)):
        if host.endswith(".github.io") and host not in L1_EXACT_HOSTS and not any(
            v in host for v in ("openai", "google", "anthropic", "qwen", "deepseek", "meta", "microsoft", "huggingface")
        ):
            pass
        else:
            lbl, desc = SOURCE_LEVEL_META["L1"]
            return "L1", lbl, desc

    # 2. 明显含有“据称/传闻/爆料/未披露平台”等待核表述的非官方条目 -> L3
    if any(m in text_sample for m in HEARSAY_MARKERS):
        lbl, desc = SOURCE_LEVEL_META["L3"]
        return "L3", lbl, "含待核转述或未披露关键证据，成稿引用前请二次核实一手出处"

    # 3. 社媒平台、讨论串、风向标碎片帖 -> L3
    if host in L3_SOCIAL_HOSTS or any( host.endswith("." + s) for s in L3_SOCIAL_HOSTS if host ):
        lbl, desc = SOURCE_LEVEL_META["L3"]
        return "L3", lbl, desc

    if item.get("local_path") or iid.startswith(("obs:", "scys:", "getnote:")):
        if "风向标" in badge or "风向标" in hint:
            lbl, desc = SOURCE_LEVEL_META["L3"]
            return "L3", lbl, "社区风向标短帖，适合捕捉早苗头，引用经营数字前请核实"
        lbl, desc = SOURCE_LEVEL_META["L2"]
        return "L2", lbl, "本地知识库加精复盘或结构化方法论笔记，引用数据请注明作者口径"

    if iid.startswith("ima"):
        lbl, desc = SOURCE_LEVEL_META["L2"]
        return "L2", lbl, desc

    # 4. 主流专业科技/商业媒体与配置内高优 RSS -> L2
    if host in L2_MEDIA_HOSTS or any(host.endswith("." + m) for m in L2_MEDIA_HOSTS if host):
        lbl, desc = SOURCE_LEVEL_META["L2"]
        return "L2", lbl, desc

    if iid.startswith("web:") and not iid.startswith(("web:hn:", "web:signal:")):
        # 来自 profile.json 明确订阅的官方/头部 RSS
        if any(k in badge.lower() for k in ("openai", "deepmind", "hugging face", "claude", "anthropic", "官方", "releases")):
            lbl, desc = SOURCE_LEVEL_META["L1"]
            return "L1", lbl, desc
        lbl, desc = SOURCE_LEVEL_META["L2"]
        return "L2", lbl, desc

    # 5. 其余个人博客、聚合站、HN讨论或未识别外链 -> 默认归入 L3 风向（严格遵循三级数据质量标识法）
    lbl, desc = SOURCE_LEVEL_META["L3"]
    return "L3", lbl, desc


def ensure_item_source_level(item: dict[str, Any], force_recompute: bool = False) -> dict[str, Any]:
    if not isinstance(item, dict):
        return item
    cur = str(item.get("source_level") or "").strip().upper()
    if force_recompute or cur not in SOURCE_LEVEL_META or not item.get("source_level_label"):
        if force_recompute:
            item.pop("source_level", None)
        lvl, lbl, note = infer_source_level(item)
        item["source_level"] = lvl
        item["source_level_label"] = lbl
        item["source_level_note"] = note
    for rel in item.get("related_sources") or []:
        if isinstance(rel, dict) and rel.get("source_level") not in SOURCE_LEVEL_META:
            rlvl, rlbl, _ = infer_source_level(rel)
            rel["source_level"] = rlvl
            rel["source_level_label"] = rlbl
    return item


def ensure_edition_source_levels(edition: dict[str, Any] | None) -> dict[str, Any] | None:
    if not isinstance(edition, dict):
        return edition
    level_counts = {"L1": 0, "L2": 0, "L3": 0}
    for it in edition.get("items") or []:
        ensure_item_source_level(it)
        lvl = str(it.get("source_level") or "L2")
        if lvl in level_counts:
            level_counts[lvl] += 1
    edition["source_level_counts"] = level_counts
    return edition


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
    base = load_json(example, {})
    if not isinstance(base, dict):
        base = {}
    if custom.exists():
        data = load_json(custom, {})
        if isinstance(data, dict) and data:
            merged = dict(base)
            merged.update(data)
            return merged
    return base


def sync_sidecar_schedule(schedule_time: str) -> list[str]:
    """若本机存在关联 daily-brief 的 sidecar 定时任务，同步更新其北京时间触发时刻。"""
    m = re.match(r"^(\d{1,2}):(\d{2})$", (schedule_time or "").strip())
    if not m:
        return []
    hh, mm = int(m.group(1)), int(m.group(2))
    if not (0 <= hh <= 23 and 0 <= mm <= 59):
        return []
    sidecars_root = Path.home() / ".gemini" / "config" / "sidecars"
    if not sidecars_root.exists():
        return []

    updated: list[str] = []
    time_str = f"{hh:02d}:{mm:02d}"
    for sc_file in sidecars_root.glob("*/sidecar.json"):
        cfg = load_json(sc_file, None)
        if not isinstance(cfg, dict) or cfg.get("builtin") != "schedule":
            continue
        args = cfg.get("args")
        if not isinstance(args, list) or len(args) < 2:
            continue
        joined_args = " ".join(str(x) for x in args)
        if "daily-brief" not in joined_args:
            continue
        cron_expr = f"CRON_TZ=Asia/Shanghai {mm} {hh} * * *"
        changed = False
        if args[0] != cron_expr:
            args[0] = cron_expr
            changed = True
        disp = str(cfg.get("display_name") or "")
        new_disp = re.sub(r"\d{1,2}:\d{2}", time_str, disp) if disp else f"每日新知 {time_str} 自动出刊"
        if new_disp != disp:
            cfg["display_name"] = new_disp
            changed = True
        desc = str(cfg.get("description") or "")
        if desc:
            new_desc = re.sub(r"\d{1,2}:\d{2}", time_str, desc)
            if new_desc != desc:
                cfg["description"] = new_desc
                changed = True
        if changed:
            save_json_atomic(sc_file, cfg)
            updated.append(str(sc_file))
    return updated


def save_profile(profile_data: dict[str, Any], plugin_root: Path | None = None) -> dict[str, Any]:
    """校验并原子保存 profile.json，同时同步更新本地定时任务配置。"""
    root = plugin_root or PLUGIN_ROOT
    current = load_profile(root)
    merged = dict(current)

    for str_key in ("brand_title", "brand_subtitle", "masthead_kicker", "schedule_time", "obsidian_inbox_file"):
        if str_key in profile_data and isinstance(profile_data[str_key], str):
            val = profile_data[str_key].strip()
            if val or str_key == "obsidian_inbox_file":
                merged[str_key] = val

    for int_key, lo, hi in (("lookback_hours", 6, 168), ("max_total_items", 5, 80)):
        if int_key in profile_data:
            try:
                merged[int_key] = max(lo, min(hi, int(profile_data[int_key])))
            except Exception:
                pass

    if "enable_hacker_news" in profile_data:
        merged["enable_hacker_news"] = bool(profile_data["enable_hacker_news"])

    if isinstance(profile_data.get("obsidian_vaults"), list):
        clean_vaults = []
        for v in profile_data["obsidian_vaults"]:
            if not isinstance(v, dict):
                continue
            name = str(v.get("name") or "").strip() or "本地笔记库"
            path = str(v.get("path") or "").strip()
            if not path:
                continue
            clean_vaults.append(
                {
                    "enabled": bool(v.get("enabled", False)),
                    "name": name,
                    "id_prefix": str(v.get("id_prefix") or "obs").strip(),
                    "badge_prefix": str(v.get("badge_prefix") or "").strip(),
                    "path": path,
                    "daily_log_subdir": str(v.get("daily_log_subdir") or "").strip(),
                    "notes_subdir": str(v.get("notes_subdir") or "").strip(),
                    "exclude_content_types": [str(x).strip() for x in (v.get("exclude_content_types") or []) if str(x).strip()],
                    "exclude_keywords": [str(x).strip() for x in (v.get("exclude_keywords") or []) if str(x).strip()],
                }
            )
        merged["obsidian_vaults"] = clean_vaults

    if isinstance(profile_data.get("ima"), dict):
        ima_in = profile_data["ima"]
        cur_ima = dict(merged.get("ima") or {})
        cur_ima["enabled"] = bool(ima_in.get("enabled", cur_ima.get("enabled", False)))
        if "knowledge_base_name" in ima_in:
            cur_ima["knowledge_base_name"] = str(ima_in.get("knowledge_base_name") or "").strip() or "个人知识库"
        if "max_items" in ima_in:
            try:
                cur_ima["max_items"] = max(3, min(40, int(ima_in["max_items"])))
            except Exception:
                pass
        if "api_module_path" in ima_in:
            cur_ima["api_module_path"] = str(ima_in.get("api_module_path") or "").strip()
        merged["ima"] = cur_ima

    if isinstance(profile_data.get("github_trending"), dict):
        gh_in = profile_data["github_trending"]
        cur_gh = dict(merged.get("github_trending") or {})
        cur_gh["enabled"] = bool(gh_in.get("enabled", True))
        cur_gh["group_name"] = str(gh_in.get("group_name") or cur_gh.get("group_name") or "GitHub开源").strip()
        if isinstance(gh_in.get("queries"), list):
            qs = [str(q).strip() for q in gh_in["queries"] if str(q).strip()]
            if qs:
                cur_gh["queries"] = qs[:5]
        for k, lo, hi, df in (("min_stars", 5, 5000, 25), ("created_within_days", 3, 90, 14), ("limit", 2, 15, 6)):
            if k in gh_in:
                try:
                    cur_gh[k] = max(lo, min(hi, int(gh_in[k])))
                except Exception:
                    cur_gh.setdefault(k, df)
        merged["github_trending"] = cur_gh

    if isinstance(profile_data.get("rss_sources"), list):
        clean_rss = []
        for idx, r in enumerate(profile_data["rss_sources"]):
            if not isinstance(r, dict):
                continue
            url = str(r.get("url") or "").strip()
            name = str(r.get("name") or "").strip()
            if not url or not name:
                continue
            rid = str(r.get("id") or re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or f"rss-{idx+1}")
            try:
                lim = max(1, min(15, int(r.get("limit") or 5)))
            except Exception:
                lim = 5
            clean_rss.append(
                {
                    "id": rid,
                    "name": name,
                    "url": url,
                    "tier": str(r.get("tier") or "T1"),
                    "lang": str(r.get("lang") or "zh"),
                    "limit": lim,
                }
            )
        merged["rss_sources"] = clean_rss

    if isinstance(profile_data.get("tracks"), list):
        old_tpl_map = {
            str(t.get("track")): t.get("why_templates")
            for t in (merged.get("tracks") or [])
            if isinstance(t, dict) and t.get("track")
        }
        clean_tracks = []
        for t in profile_data["tracks"]:
            if not isinstance(t, dict):
                continue
            t_name = str(t.get("track") or "").strip()
            if not t_name:
                continue
            try:
                w = max(5, min(45, int(t.get("weight") or 20)))
            except Exception:
                w = 20
            kws = [str(k).strip() for k in (t.get("keywords") or []) if str(k).strip()]
            tpls = t.get("why_templates") or old_tpl_map.get(t_name) or [
                f"命中「{t_name}」关注方向，建议点开右侧精读评估是否可复用。"
            ]
            clean_tracks.append(
                {
                    "track": t_name,
                    "weight": w,
                    "keywords": kws,
                    "why_templates": [str(x).strip() for x in tpls if str(x).strip()],
                }
            )
        if clean_tracks:
            merged["tracks"] = clean_tracks

    if isinstance(profile_data.get("promo_skip_words"), list):
        merged["promo_skip_words"] = [
            str(w).strip() for w in profile_data["promo_skip_words"] if str(w).strip()
        ]

    save_json_atomic(root / "profile.json", merged)
    sync_sidecar_schedule(str(merged.get("schedule_time") or "11:00"))
    return merged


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


def resolve_obsidian_url_for_file(file_path: Path) -> str:
    """自动向上探测包含 .obsidian 的库根目录，生成精准的 obsidian:// 打开链接。"""
    resolved = file_path.expanduser().resolve()
    for parent in resolved.parents:
        if (parent / ".obsidian").is_dir():
            rel = str(resolved.relative_to(parent)).replace("\\", "/")
            return make_obsidian_url(parent.name, rel)
    for v in load_profile().get("obsidian_vaults") or []:
        if isinstance(v, dict) and v.get("path"):
            vp = Path(str(v["path"])).expanduser().resolve()
            try:
                rel = str(resolved.relative_to(vp)).replace("\\", "/")
                return make_obsidian_url(vp.name, rel)
            except ValueError:
                continue
    return ""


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
# 1. 本地 Obsidian 知识库通用增量扫描（支持多库配置与既有 ID 前缀兼容）
# ---------------------------------------------------------------------------

def collect_obsidian_vault(
    vault_cfg: dict[str, Any],
    target_date: str,
    lookback_hours: int = 32,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    v_name = str(vault_cfg.get("name") or "本地笔记库")
    id_prefix = str(vault_cfg.get("id_prefix") or "obs").strip() or "obs"
    badge_prefix = str(vault_cfg.get("badge_prefix") or v_name).strip() or v_name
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
    daily_log_exists = False
    if daily_subdir:
        daily_log = vault_path / daily_subdir / f"{target_date}.md"
        if daily_log.exists():
            daily_log_exists = True
            log_text = daily_log.read_text(encoding="utf-8", errors="replace")
            for match in re.finditer(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]", log_text):
                rel = match.group(1).strip()
                if rel.startswith(("90-", "80-", "99-", "00-")) or Path(rel).name.startswith("00-"):
                    continue
                md_path = vault_path / (rel if rel.endswith(".md") else f"{rel}.md")
                if md_path.exists() and not md_path.name.startswith("00-"):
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
            m_fn_dt = re.match(r"^(\d{4}-\d{2}-\d{2})\s+(\d{2})-(\d{2})-(\d{2})", md_path.name)
            eff_dt: datetime | None = None
            if m_fn_dt:
                try:
                    eff_dt = datetime(
                        int(m_fn_dt.group(1)[:4]),
                        int(m_fn_dt.group(1)[5:7]),
                        int(m_fn_dt.group(1)[8:10]),
                        int(m_fn_dt.group(2)),
                        int(m_fn_dt.group(3)),
                        int(m_fn_dt.group(4)),
                        tzinfo=SHANGHAI_TZ,
                    )
                except ValueError:
                    eff_dt = None
            if eff_dt is None:
                try:
                    eff_dt = datetime.fromtimestamp(md_path.stat().st_mtime, tz=SHANGHAI_TZ)
                except OSError:
                    continue
            if cutoff_dt <= eff_dt <= target_dt + timedelta(hours=2):
                candidate_paths.add(md_path)

    items: list[dict[str, Any]] = []
    for md_path in sorted(candidate_paths):
        try:
            raw = md_path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        meta, body = parse_frontmatter(raw)
        collected_str = str(meta.get("collected") or "")
        if collected_str and daily_subdir and not daily_log_exists:
            try:
                c_dt = datetime.fromisoformat(collected_str)
                if c_dt < cutoff_dt or c_dt > target_dt + timedelta(hours=2):
                    continue
            except ValueError:
                pass

        title = str(meta.get("title") or md_path.stem).strip()
        m_ctype = re.search(r"-\s*\*\*内容类型\*\*\s*：\s*([^\n]+)", body)
        content_label = (
            m_ctype.group(1).strip()
            if m_ctype
            else str(meta.get("content_type") or ("风向标" if "风向标" in str(md_path) else ""))
        )
        if any(ex in content_label for ex in exclude_types):
            diag["filtered"] += 1
            continue
        head_sample = f"{title}\n{content_label}\n{body[:900]}"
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
                if ln.strip() and not ln.strip().startswith(("#", "<!--", "- ", "!", "[", "作者："))
            ]
            summary = truncate_sentences(" ".join(paras[:3]), 190)

        rel_path = str(md_path.relative_to(vault_path))
        obs_url = make_obsidian_url(vault_path.name, rel_path)
        orig_url = str(meta.get("original_url") or "")
        if not orig_url:
            m_lk = re.search(r"https?://[^\s<>)\"']+", body[:550])
            if m_lk:
                orig_url = m_lk.group(0)

        if meta.get("source_id"):
            uid = str(meta["source_id"])
        elif meta.get("getnote_id"):
            uid = str(meta["getnote_id"])
        else:
            uid = hashlib.sha1(f"{vault_path.name}:{rel_path}".encode("utf-8")).hexdigest()[:12]

        default_suffix = "精华帖" if id_prefix == "scys" else ("方法论" if id_prefix == "getnote" else "笔记")
        badge_suffix = content_label.split("/")[0].strip() if content_label else default_suffix
        items.append(
            {
                "id": f"{id_prefix}:{uid}",
                "title": clean_prose(title),
                "summary": summary or f"来自本地 Obsidian 知识库「{v_name}」，点击可在右侧直接展开全文。",
                "source_group": v_name,
                "source_badge": f"{badge_prefix}·{badge_suffix}"[:16],
                "author": str(meta.get("author") or f"{v_name}笔记"),
                "topic_hint": str(meta.get("primary_topic") or content_label),
                "published_at": str(meta.get("published") or collected_str or target_date),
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
# 2. 可选腾讯 IMA 个人知识库扫描（兼容本地只读模块与 ~/.config/ima）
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
            if len(txt) >= 22 and len(self.paragraphs) < 6:
                self.paragraphs.append(txt)
            self.in_p = False
        if self.in_content > 0 and tag in ("div", "section", "article"):
            self.in_content -= 1

    def handle_data(self, data: str) -> None:
        if self.ignored > 0:
            return
        if len(self.visible_head) < 40:
            self.visible_head.append(data)
        if self.in_p and len(self.paragraphs) < 6:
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
    account = ""
    if m_nick:
        account = (m_nick.group(1) or m_nick.group(2) or "").strip()
    elif parser.site_name and parser.site_name != "微信公众平台":
        account = parser.site_name
    good_paras = [
        p for p in parser.paragraphs
        if not any(skip in p for skip in ("点击蓝字", "关注我们", "星标", "转载", "识别二维码", "编辑 |", "作者 |"))
    ]
    snippet = " ".join(good_paras[:3]) or parser.meta_desc
    return truncate_sentences(snippet, 195), clean_prose(account)


def collect_ima_optional(
    ima_cfg: dict[str, Any],
    target_date: str,
    state: dict[str, Any],
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    kb_name = str(ima_cfg.get("knowledge_base_name") or "IMA知识库")
    id_prefix = str(ima_cfg.get("id_prefix") or "ima").strip() or "ima"
    badge_prefix = str(ima_cfg.get("badge_prefix") or kb_name[:6]).strip() or kb_name[:6]
    diag: dict[str, Any] = {"source": kb_name, "status": "disabled", "count": 0}
    if not ima_cfg.get("enabled", False):
        return [], diag

    ima_call = None
    mod_path_str = str(ima_cfg.get("api_module_path") or "").strip()
    if mod_path_str:
        mod_path = Path(mod_path_str).expanduser()
        if mod_path.exists():
            try:
                spec = importlib.util.spec_from_file_location("_ima_ro_mod", mod_path)
                if spec and spec.loader:
                    ima_mod = importlib.util.module_from_spec(spec)
                    spec.loader.exec_module(ima_mod)
                    ro_client = ima_mod.ReadOnlyClient()
                    ima_call = ro_client.api
            except Exception:
                ima_call = None

    if ima_call is None:
        cid_file = Path.home() / ".config" / "ima" / "client_id"
        key_file = Path.home() / ".config" / "ima" / "api_key"
        client_id = os.environ.get("IMA_OPENAPI_CLIENTID") or (cid_file.read_text().strip() if cid_file.exists() else "")
        api_key = os.environ.get("IMA_OPENAPI_APIKEY") or (key_file.read_text().strip() if key_file.exists() else "")
        if not client_id or not api_key:
            diag["status"] = "credentials_missing"
            return [], diag

        def _direct_ima_post(endpoint: str, body: dict[str, Any]) -> dict[str, Any]:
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

        ima_call = _direct_ima_post

    try:
        kb_id = state.get("ima_kb_id") or state.get("ima_chaos_kb_id")
        if not kb_id:
            s_res = ima_call("openapi/wiki/v1/search_knowledge_base", {"query": kb_name, "cursor": "", "limit": 10})
            for row in s_res.get("info_list") or []:
                if row.get("kb_name", row.get("name")) == kb_name:
                    kb_id = row.get("kb_id") or row.get("id")
                    break
            if kb_id:
                state["ima_kb_id"] = kb_id
        if not kb_id:
            diag["status"] = "kb_not_found"
            return [], diag

        rows: list[dict[str, Any]] = []
        cursor = ""
        for _ in range(2):
            page = ima_call("openapi/wiki/v1/get_knowledge_list", {"knowledge_base_id": kb_id, "folder_id": "", "cursor": cursor, "limit": 50})
            for r in (page.get("info_list") or page.get("knowledge_list") or []):
                if r.get("media_type") != 99 and r.get("media_id"):
                    rows.append(r)
            if page.get("is_end") or not page.get("next_cursor") or len(rows) >= 35:
                break
            cursor = page["next_cursor"]
    except Exception as exc:
        state.pop("ima_kb_id", None)
        diag["status"] = f"error:{type(exc).__name__}"
        return [], diag

    max_items = int(ima_cfg.get("max_items") or 16)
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

    raw_candidates: list[dict[str, Any]] = []
    need_snippet: list[dict[str, Any]] = []
    for r in selected:
        mid = str(r["media_id"])
        title = clean_prose(str(r.get("title") or "未命名条目"))
        cached = media_cache.get(mid)
        if isinstance(cached, dict) and cached.get("url"):
            raw_candidates.append(
                {
                    "mid": mid,
                    "title": title,
                    "tags": r.get("tags") or [],
                    "url": cached["url"],
                    "snippet": cached.get("snippet", ""),
                    "account": cached.get("account", ""),
                }
            )
            continue
        pub_url = ""
        try:
            info = ima_call("openapi/wiki/v1/get_media_info", {"media_id": mid})
            for cand in [r.get("source_url"), info.get("original_url"), info.get("source_url"), (info.get("url_info") or {}).get("url")]:
                if isinstance(cand, str) and cand.startswith("https://") and ".myqcloud.com" not in cand:
                    pub_url = cand
                    break
        except Exception:
            pub_url = ""
        entry = {"mid": mid, "title": title, "tags": r.get("tags") or [], "url": pub_url, "snippet": "", "account": ""}
        raw_candidates.append(entry)
        if pub_url:
            need_snippet.append(entry)

    if need_snippet:
        with ThreadPoolExecutor(max_workers=5) as pool:
            futs = {pool.submit(_fetch_public_snippet, e["url"]): e for e in need_snippet}
            for fut in as_completed(futs):
                e = futs[fut]
                try:
                    e["snippet"], e["account"] = fut.result()
                except Exception:
                    e["snippet"], e["account"] = "", ""
                media_cache[e["mid"]] = {"url": e["url"], "snippet": e["snippet"], "account": e["account"]}

    items: list[dict[str, Any]] = []
    for e in raw_candidates:
        url = e.get("url") or "https://ima.qq.com/"
        account = e.get("account") or ""
        is_wx = "mp.weixin.qq.com" in url
        badge = f"{badge_prefix}·{account}" if account else (f"{badge_prefix}·公众号" if is_wx else kb_name[:12])
        snippet = e.get("snippet") or f"收录于 IMA「{kb_name}」，点击标题可在右侧展开阅读原文。"
        items.append(
            {
                "id": f"{id_prefix}:{e['mid']}",
                "title": e["title"],
                "summary": snippet,
                "source_group": kb_name,
                "source_badge": badge[:18],
                "author": account or f"{kb_name}精选",
                "topic_hint": " ".join(str(x) for x in e["tags"]),
                "published_at": target_date,
                "url": url,
                "obsidian_url": "",
                "local_path": "",
                "read_minutes": estimate_read_minutes(snippet, default=5),
                "raw_tags": e["tags"],
            }
        )

    diag["status"] = "ok"
    diag["count"] = len(items)
    return items, diag


# ---------------------------------------------------------------------------
# 3. GitHub 热门新开源 AI / Agent / Skill 仓库扫描（免密钥 API + Trending 兜底）
# ---------------------------------------------------------------------------

def _search_github_query(query_expr: str, created_since: str, min_stars: int) -> list[dict[str, Any]]:
    q = f"({query_expr}) created:>={created_since} stars:>={min_stars}"
    qs = urllib.parse.urlencode({"q": q, "sort": "stars", "order": "desc", "per_page": 8})
    url = f"https://api.github.com/search/repositories?{qs}"
    headers = {
        "User-Agent": "DailyBriefStarter/1.2",
        "Accept": "application/vnd.github+json",
    }
    gh_tok = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if gh_tok:
        headers["Authorization"] = f"Bearer {gh_tok}"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=7.5) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        return payload.get("items") or []
    except Exception:
        return []


def _fetch_github_trending_fallback() -> list[dict[str, Any]]:
    """当未登录 IP 偶发触发 GitHub Search 频控时，自动降级解析 github.com/trending。"""
    req = urllib.request.Request(
        "https://github.com/trending?since=daily",
        headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"},
    )
    try:
        with urllib.request.urlopen(req, timeout=7.5) as resp:
            html_str = resp.read(900 * 1024).decode("utf-8", errors="replace")
    except Exception:
        return []
    out: list[dict[str, Any]] = []
    for block in re.findall(r"<article[^>]*class=\"[^\"]*Box-row[^\"]*\"[^>]*>([\s\S]*?)</article>", html_str)[:15]:
        m_repo = re.search(r"<h2[^>]*>[\s\S]*?<a[^>]*href=\"/([^/\"?#]+/[^/\"?#]+)\"", block)
        if not m_repo:
            continue
        full_name = m_repo.group(1).strip()
        m_desc = re.search(r"<p[^>]*class=\"[^\"]*col-9[^\"]*\"[^>]*>([\s\S]*?)</p>", block)
        desc = clean_prose(m_desc.group(1)) if m_desc else ""
        if not re.search(r"\b(ai|llm|agent|mcp|skill|claude|gemini|openai|rag|code|model|prompt|workflow)\b", f"{full_name} {desc}", re.I):
            continue
        m_stars = re.search(r"/stargazers\"[^>]*>\s*([\d,]+)", block)
        stars = int(m_stars.group(1).replace(",", "")) if m_stars else 100
        out.append(
            {
                "full_name": full_name,
                "html_url": f"https://github.com/{full_name}",
                "description": desc,
                "stargazers_count": stars,
                "language": "",
                "topics": ["github-trending"],
                "owner": {"login": full_name.split("/")[0]},
                "created_at": "",
            }
        )
    return out


def collect_github_trending(
    gh_cfg: dict[str, Any],
    target_date: str,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    group_name = str(gh_cfg.get("group_name") or "GitHub开源").strip() or "GitHub开源"
    diag: dict[str, Any] = {"source": group_name, "status": "disabled", "count": 0}
    if not gh_cfg.get("enabled", True):
        return [], diag

    days = max(3, min(90, int(gh_cfg.get("created_within_days") or 14)))
    min_stars = max(5, int(gh_cfg.get("min_stars") or 25))
    limit = max(2, min(15, int(gh_cfg.get("limit") or 6)))
    queries = gh_cfg.get("queries") if isinstance(gh_cfg.get("queries"), list) else [
        "mcp-server OR agent-skills OR claude-code OR codex",
        "ai-agent OR llm-workflow OR rag",
    ]
    target_dt = datetime.strptime(target_date, "%Y-%m-%d")
    since_str = (target_dt - timedelta(days=days)).strftime("%Y-%m-%d")

    raw_repos: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=min(4, max(1, len(queries)))) as pool:
        futs = [pool.submit(_search_github_query, str(q), since_str, min_stars) for q in queries[:4] if str(q).strip()]
        for f in as_completed(futs):
            try:
                raw_repos.extend(f.result())
            except Exception:
                continue

    if not raw_repos:
        raw_repos = _fetch_github_trending_fallback()

    by_repo: dict[str, dict[str, Any]] = {}
    for r in raw_repos:
        fn = str(r.get("full_name") or "").strip()
        if not fn or fn in by_repo:
            continue
        by_repo[fn] = r

    sorted_repos = sorted(by_repo.values(), key=lambda x: int(x.get("stargazers_count") or 0), reverse=True)[: limit * 2]
    items: list[dict[str, Any]] = []
    for r in sorted_repos[:limit]:
        full_name = str(r.get("full_name") or "")
        desc = clean_prose(str(r.get("description") or ""))
        stars = int(r.get("stargazers_count") or 0)
        lang = str(r.get("language") or "").strip()
        topics = [str(t) for t in (r.get("topics") or []) if str(t)][:6]
        owner = str((r.get("owner") or {}).get("login") or full_name.split("/")[0])
        url = str(r.get("html_url") or f"https://github.com/{full_name}")

        short_desc = truncate_sentences(desc, 68) if desc else "近期高增长 AI 开源仓库"
        title = f"{full_name}：{short_desc}"
        lang_tag = f" · {lang}" if lang else ""
        topic_tag = f" · 标签 {', '.join(topics[:3])}" if topics else ""
        summary = (
            f"GitHub 近期飙升开源项目（★ {stars:,}{lang_tag}{topic_tag}）。"
            f"{truncate_sentences(desc, 155) if desc else '点击标题可在右侧直接渲染仓库 README 架构文档与双语对照。'}"
        )
        safe_id = re.sub(r"[^a-z0-9_.-]+", "__", full_name.lower())
        items.append(
            {
                "id": f"gh:{safe_id}",
                "title": title,
                "summary": summary,
                "source_group": group_name,
                "source_badge": f"GitHub · ★ {stars:,}",
                "author": f"@{owner}",
                "topic_hint": " ".join([*topics, lang]).strip(),
                "published_at": str(r.get("created_at") or target_date)[:10],
                "url": url,
                "web_url": url,
                "obsidian_url": "",
                "local_path": "",
                "read_minutes": 5,
                "raw_tags": ["GitHub", "开源", *topics[:4]],
            }
        )

    diag["status"] = "ok"
    diag["count"] = len(items)
    return items, diag


# ---------------------------------------------------------------------------
# 4. 全网 RSS + Hacker News + 实时搜索注入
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
        headers={"User-Agent": "Mozilla/5.0 DailyBriefStarter/1.2", "Accept": "application/rss+xml, application/xml, text/xml, */*"},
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
    req = urllib.request.Request(api_url, headers={"User-Agent": "DailyBriefStarter/1.2"})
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
                    "source_level": str(raw.get("source_level") or "").strip().upper() or None,
                    "source_level_note": str(raw.get("source_level_note") or "").strip() or None,
                }
            )

    diag["count"] = len(collected)
    return collected, diag


# ---------------------------------------------------------------------------
# 5. 正负反馈信号提取与个人相关度自适应调权引擎
# ---------------------------------------------------------------------------

def extract_item_signal_tokens(item: dict[str, Any], tracks: list[dict[str, Any]] | None = None) -> list[str]:
    """从条目标题、标签与命中的关注词中提取可用于偏好自学习的关键词特征。"""
    title = str(item.get("orig_title") or item.get("title") or "")
    summary = str(item.get("summary") or "")
    hay = f"{title} {summary[:120]}".lower()
    found: list[str] = []

    for rule in tracks or []:
        for kw in rule.get("keywords") or []:
            k = str(kw).strip().lower()
            if len(k) >= 2 and k in hay and k not in found:
                found.append(k)

    for tag in item.get("raw_tags") or []:
        t = str(tag).strip().lower()
        if 2 <= len(t) <= 18 and t not in SIGNAL_STOPWORDS and t not in found:
            found.append(t)

    for w in re.findall(r"[a-z][a-z0-9.\-+]{2,16}", title.lower()):
        if w not in SIGNAL_STOPWORDS and not w.isdigit() and w not in found:
            found.append(w)

    for zh in re.findall(r"[\u4e00-\u9fff]{2,5}", title):
        if zh not in SIGNAL_STOPWORDS and len(found) < 10 and zh not in found:
            found.append(zh[:4])

    return found[:8]


def ensure_feedback_struct(state: dict[str, Any]) -> dict[str, Any]:
    fb = state.setdefault("feedback", {})
    fb.setdefault("dismissed_ids", [])
    fb.setdefault("positive_tokens", {})
    fb.setdefault("negative_tokens", {})
    fb.setdefault("source_delta", {})
    fb.setdefault("track_delta", {})
    fb.setdefault("dismissed_log", [])
    return fb


def record_item_feedback(
    state: dict[str, Any],
    item: dict[str, Any],
    polarity: str,
    tracks: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """记录正反馈（收藏/存选题）或负反馈（少推此类/撤销），实时累积偏好权重。"""
    fb = ensure_feedback_struct(state)
    item_id = str(item.get("id") or "")
    tokens = extract_item_signal_tokens(item, tracks)
    src_badge = str(item.get("source_badge") or item.get("source_group") or "").split("·")[0].strip()
    trk = str(item.get("track") or "").strip()

    pos_map: dict[str, int] = fb["positive_tokens"]
    neg_map: dict[str, int] = fb["negative_tokens"]
    src_map: dict[str, int] = fb["source_delta"]
    trk_map: dict[str, int] = fb["track_delta"]

    if polarity == "positive":
        for tk in tokens[:6]:
            pos_map[tk] = min(30, int(pos_map.get(tk, 0)) + 1)
        if src_badge:
            src_map[src_badge] = max(-10, min(10, int(src_map.get(src_badge, 0)) + 1))
        if trk:
            trk_map[trk] = max(-12, min(12, int(trk_map.get(trk, 0)) + 1))

    elif polarity == "negative":
        if item_id and item_id not in fb["dismissed_ids"]:
            fb["dismissed_ids"].append(item_id)
            fb["dismissed_ids"] = fb["dismissed_ids"][-1000:]
        for tk in tokens[:6]:
            neg_map[tk] = min(30, int(neg_map.get(tk, 0)) + 1)
        if src_badge:
            src_map[src_badge] = max(-10, min(10, int(src_map.get(src_badge, 0)) - 2))
        if trk:
            trk_map[trk] = max(-12, min(12, int(trk_map.get(trk, 0)) - 1))
        fb["dismissed_log"] = [
            x for x in fb.get("dismissed_log", []) if x.get("id") != item_id
        ] + [
            {
                "id": item_id,
                "title": str(item.get("orig_title") or item.get("title") or "")[:80],
                "source_badge": str(item.get("source_badge") or ""),
                "track": trk,
                "tokens": tokens[:5],
                "at": now_shanghai().strftime("%Y-%m-%d %H:%M"),
            }
        ]
        fb["dismissed_log"] = fb["dismissed_log"][-120:]

    elif polarity == "undo_negative":
        fb["dismissed_ids"] = [x for x in fb.get("dismissed_ids", []) if x != item_id]
        prev_entry = next((x for x in fb.get("dismissed_log", []) if x.get("id") == item_id), None)
        undo_tokens = (prev_entry.get("tokens") if prev_entry else None) or tokens[:6]
        for tk in undo_tokens:
            if tk in neg_map:
                neg_map[tk] = max(0, int(neg_map[tk]) - 1)
                if neg_map[tk] == 0:
                    neg_map.pop(tk, None)
        if src_badge and src_badge in src_map:
            src_map[src_badge] = min(10, int(src_map[src_badge]) + 2)
        if trk and trk in trk_map:
            trk_map[trk] = min(12, int(trk_map[trk]) + 1)
        fb["dismissed_log"] = [x for x in fb.get("dismissed_log", []) if x.get("id") != item_id]

    return fb


def compute_feedback_suggestions(state: dict[str, Any], profile: dict[str, Any] | None = None) -> dict[str, Any]:
    """汇总正负反馈学习结果，生成可视化偏好建议与一键写回数据。"""
    prof = profile or load_profile()
    fb = ensure_feedback_struct(state)
    pos_map: dict[str, int] = fb.get("positive_tokens") or {}
    neg_map: dict[str, int] = fb.get("negative_tokens") or {}
    trk_delta: dict[str, int] = fb.get("track_delta") or {}

    existing_kws = {
        str(k).strip().lower()
        for t in (prof.get("tracks") or [])
        for k in (t.get("keywords") or [])
    }
    existing_skip = {str(w).strip().lower() for w in (prof.get("promo_skip_words") or [])}

    pos_top = sorted(
        [(k, v) for k, v in pos_map.items() if v > 0 and neg_map.get(k, 0) < v],
        key=lambda x: x[1],
        reverse=True,
    )[:8]
    neg_top = sorted(
        [(k, v) for k, v in neg_map.items() if v > 0 and v > pos_map.get(k, 0)],
        key=lambda x: x[1],
        reverse=True,
    )[:8]

    new_kw_candidates = [k for k, cnt in pos_top if cnt >= 1 and k not in existing_kws and len(k) >= 2][:5]
    mute_candidates = [k for k, cnt in neg_top if cnt >= 2 and k not in existing_skip and k not in existing_kws][:4]

    weight_adjustments = []
    for t in prof.get("tracks") or []:
        t_name = str(t.get("track") or "")
        cur_w = int(t.get("weight") or 20)
        d = int(trk_delta.get(t_name, 0))
        if d != 0:
            rec_w = max(8, min(40, cur_w + max(-4, min(5, d))))
            if rec_w != cur_w:
                weight_adjustments.append({"track": t_name, "current": cur_w, "recommended": rec_w, "delta": rec_w - cur_w})

    return {
        "dismissed_count": len(fb.get("dismissed_ids") or []),
        "positive_top": [{"token": k, "count": v} for k, v in pos_top],
        "negative_top": [{"token": k, "count": v} for k, v in neg_top],
        "new_keyword_candidates": new_kw_candidates,
        "mute_word_candidates": mute_candidates,
        "weight_adjustments": weight_adjustments,
        "has_recommendations": bool(new_kw_candidates or mute_candidates or weight_adjustments),
    }


def apply_feedback_to_profile(state: dict[str, Any], plugin_root: Path | None = None) -> dict[str, Any]:
    """将累积自学习的赛道权重、高频偏好词与屏蔽词一键合并写回 profile.json。"""
    prof = load_profile(plugin_root)
    sug = compute_feedback_suggestions(state, prof)
    adj_map = {x["track"]: x["recommended"] for x in sug["weight_adjustments"]}

    tracks = list(prof.get("tracks") or [])
    for idx, t in enumerate(tracks):
        t_name = str(t.get("track") or "")
        if t_name in adj_map:
            t["weight"] = adj_map[t_name]
        if idx == 0 and sug["new_keyword_candidates"]:
            cur_kws = list(t.get("keywords") or [])
            for nk in sug["new_keyword_candidates"]:
                if nk not in cur_kws:
                    cur_kws.append(nk)
            t["keywords"] = cur_kws

    skip_words = list(prof.get("promo_skip_words") or [])
    for mw in sug["mute_word_candidates"]:
        if mw not in skip_words:
            skip_words.append(mw)
    prof["promo_skip_words"] = skip_words
    prof["tracks"] = tracks

    fb = ensure_feedback_struct(state)
    fb["track_delta"] = {}
    return save_profile(prof, plugin_root)


# ---------------------------------------------------------------------------
# 6. 个人相关度评分与同事件聚簇
# ---------------------------------------------------------------------------

def score_item(
    item: dict[str, Any],
    tracks: list[dict[str, Any]],
    feedback_state: dict[str, Any] | None = None,
) -> dict[str, Any]:
    haystack = " ".join(
        [
            str(item.get("title") or ""),
            str(item.get("summary") or ""),
            str(item.get("topic_hint") or ""),
            " ".join(str(t) for t in (item.get("raw_tags") or [])),
        ]
    ).lower()

    score = 60 if item.get("local_path") else (58 if str(item.get("id") or "").startswith("gh:") else 56)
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

    learned_delta = 0
    if isinstance(feedback_state, dict):
        pos_tokens = feedback_state.get("positive_tokens") or {}
        neg_tokens = feedback_state.get("negative_tokens") or {}
        src_delta = feedback_state.get("source_delta") or {}
        trk_delta = feedback_state.get("track_delta") or {}

        pos_boost = sum(min(3, int(cnt)) for tk, cnt in pos_tokens.items() if len(tk) >= 2 and tk in haystack)
        neg_Drag = sum(min(4, int(cnt) * 2) for tk, cnt in neg_tokens.items() if len(tk) >= 2 and tk in haystack)
        src_key = str(item.get("source_badge") or item.get("source_group") or "").split("·")[0].strip()
        s_adj = int(src_delta.get(src_key, 0))
        t_adj = int(trk_delta.get(best_track, 0))

        learned_delta = max(-14, min(10, min(8, pos_boost) - min(12, neg_Drag) + max(-4, min(4, s_adj)) + max(-3, min(3, t_adj))))
        score += learned_delta

    if isinstance(item.get("manual_score"), (int, float)):
        score = int(round(0.35 * score + 0.65 * float(item["manual_score"]))) + max(-8, min(5, learned_delta))

    score = max(42, min(98, score))
    tier = "S" if score >= 86 else ("A" if score >= 74 else "B")

    item["relevance_score"] = score
    item["relevance_tier"] = tier
    if learned_delta != 0:
        item["learned_delta"] = learned_delta
    item["track"] = item.get("track") or best_track
    if not item.get("why_me"):
        item["why_me"] = best_why
    ensure_item_source_level(item)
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
        ensure_item_source_level(it)
        norm_url = re.sub(r"[?#].*$", "", str(it.get("url") or "")).rstrip("/")
        if norm_url and norm_url in by_url and not norm_url.startswith("obsidian://"):
            by_url[norm_url].setdefault("related_sources", []).append(
                {
                    "source_badge": it["source_badge"],
                    "source_level": it.get("source_level", "L2"),
                    "source_level_label": it.get("source_level_label", "L2·精编"),
                    "title": it["title"],
                    "url": it.get("obsidian_url") or it["url"],
                }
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
                        {
                            "source_badge": it["source_badge"],
                            "source_level": it.get("source_level", "L2"),
                            "source_level_label": it.get("source_level_label", "L2·精编"),
                            "title": it["title"],
                            "url": it.get("obsidian_url") or it["url"],
                        }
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


def apply_editorial_overrides(edition: dict[str, Any], data_dir: Path, dismissed_ids: set[str] | None = None) -> dict[str, Any]:
    ov = load_json(data_dir / "editorial_overrides" / f"{edition['date']}.json", None)
    if isinstance(ov, dict):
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
                if patch.get("source_level"):
                    sl = str(patch["source_level"]).strip().upper()
                    if sl in SOURCE_LEVEL_META:
                        lbl, desc = SOURCE_LEVEL_META[sl]
                        it["source_level"] = sl
                        it["source_level_label"] = lbl
                        it["source_level_note"] = str(patch.get("source_level_note") or desc)
                if isinstance(patch.get("relevance_score"), (int, float)):
                    it["relevance_score"] = int(patch["relevance_score"])
                    it["relevance_tier"] = "S" if it["relevance_score"] >= 86 else ("A" if it["relevance_score"] >= 74 else "B")
            edition["items"].sort(key=lambda x: x.get("relevance_score", 0), reverse=True)

    if dismissed_ids:
        kept = [it for it in (edition.get("items") or []) if it.get("id") not in dismissed_ids]
        if len(kept) != len(edition.get("items") or []):
            edition["items"] = kept
            edition["total_count"] = len(kept)
            edition["total_minutes"] = sum(int(x.get("read_minutes") or 4) for x in kept)
            old_counts = edition.get("counts") or {}
            edition["counts"] = {k: sum(1 for x in kept if x.get("source_group") == k) for k in old_counts}
    ensure_edition_source_levels(edition)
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
    state = load_json(state_path, {"seen_ids": {}, "user_marks": {"read_ids": [], "saved_ids": [], "topic_ids": []}})
    seen_ids: dict[str, str] = state.setdefault("seen_ids", {})
    fb_state = ensure_feedback_struct(state)
    dismissed_set = set(fb_state.get("dismissed_ids") or [])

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

    gh_cfg = profile.get("github_trending")
    if isinstance(gh_cfg, dict) and gh_cfg.get("enabled", True):
        gh_group = str(gh_cfg.get("group_name") or "GitHub开源")
        configured_groups.append(gh_group)
        g_items, g_diag = collect_github_trending(gh_cfg, date_str)
        raw_all.extend(g_items)
        diagnostics[gh_group] = g_diag

    configured_groups.append("全网与X")
    w_items, w_diag = collect_web_and_signals(profile, date_str, data_dir, lookback_hours=max(hours, 36))
    raw_all.extend(w_items)
    diagnostics["全网与X"] = w_diag

    tracks = profile.get("tracks") if isinstance(profile.get("tracks"), list) else []
    promo_words = profile.get("promo_skip_words") if isinstance(profile.get("promo_skip_words"), list) else []

    fresh_items: list[dict[str, Any]] = []
    for it in raw_all:
        if it["id"] in dismissed_set:
            continue
        prev = seen_ids.get(it["id"])
        if prev and prev != date_str:
            continue
        fresh_items.append(score_item(it, tracks, fb_state))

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
        f"点击任意卡片标题即可在右侧直接展开原版排版正文或存入 Obsidian 选题池。"
        if final_items
        else "当前时间窗口内暂未扫到新增条目，可点击右上角「重新生成」复扫或点左侧「偏好设置」调整信源。"
    )

    edition: dict[str, Any] = {
        "date": date_str,
        "issue_number": issue_number,
        "brand_title": str(profile.get("brand_title") or "每日新知"),
        "brand_subtitle": str(profile.get("brand_subtitle") or "本地知识库 · GitHub · 全网热讯 · 个人内参"),
        "masthead_kicker": str(profile.get("masthead_kicker") or "个人 AI 与行业实操内参"),
        "schedule_time": str(profile.get("schedule_time") or "11:00"),
        "track_names": [str(t.get("track")) for t in tracks if t.get("track")],
        "display_date": f"{dt_obj.month} 月 {dt_obj.day} 日 · {WEEKDAY_CN[dt_obj.weekday()]}",
        "weekday": WEEKDAY_CN[dt_obj.weekday()],
        "generated_at": now.strftime("%Y-%m-%d %H:%M:%S"),
        "published_hm": now.strftime("%H:%M"),
        "curation_mode": "个人相关度自调权引擎",
        "counts": counts,
        "total_count": len(final_items),
        "total_minutes": total_minutes,
        "lead_summary": lead,
        "diagnostics": diagnostics,
        "items": final_items,
    }
    edition = apply_editorial_overrides(edition, data_dir, dismissed_ids=dismissed_set)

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
