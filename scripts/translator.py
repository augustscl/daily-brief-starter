#!/usr/bin/env python3
"""《每日新知》(Daily Brief Starter v1.2) — 零 API 账单多语言极速翻译与排版保护模块。

支持语种：
- zh-CN (简体中文)
- zh-TW (繁體中文)
- ja    (日本語)
- ko    (한국어)

核心特性：
1. 动态专有名词保护：自动合并 profile.json 中的品牌名、本地 Obsidian 库名及技术协议词，绝不误翻。
2. 代码与媒体保护：跳过 <pre>、<svg>、<img> 整棵子树，行内 <code>...</code> 占位还原，100% 保留原版排版样式。
3. 双轨 HTML 输出：一次请求同时产出「仅看译文」与「原文+译文上下双语对照」两套富文本 HTML，前端零延迟瞬切。
4. 本地落盘缓存：翻译结果按内容哈希缓存在 plugin_data/daily-brief/translation_cache/，二次切换毫秒级响应。
"""
from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import copy
import hashlib
from html import escape, unescape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from typing import Any
import urllib.parse
import urllib.request

SUPPORTED_LANGS = ("zh-CN", "zh-TW", "ja", "ko")
PLUGIN_ROOT = Path(__file__).resolve().parents[1]

BASE_PROTECTED_PHRASES = (
    "Skills over MCP",
    "Google Workspace",
    "Google Cloud",
    "Hacker News",
    "Claude Code",
    "GitHub Gist",
    "Shadow DOM",
    "Antigravity",
    "WorkBuddy",
    "OpenCode",
    "DeepSeek",
    "Obsidian",
    "FastMCP",
    "OpenAI",
    "Gemini",
    "Claude",
    "GitHub",
    "Pillow",
    "Codex",
    "每日新知",
)

_ACRONYM_BOUNDARY_PAT = (
    r"\b[A-Za-z0-9_.-]{2,}/[A-Za-z0-9_.-]{2,}\b"
    r"|\b(?:LLMs?|Agents?|Skills?|Prompts?|Tokens?|Wiki|MCP|FDE|IMA|RAG|SOP|CLI|APIs?|SDKs?|JSON|Markdown|WebP|Stars|Forks)\b"
)


def _build_term_pattern() -> re.Pattern[str]:
    phrases = set(BASE_PROTECTED_PHRASES)
    for cfg_name in ("profile.json", "profile.example.json"):
        p = PLUGIN_ROOT / cfg_name
        if p.exists():
            try:
                prof = json.loads(p.read_text(encoding="utf-8"))
                if isinstance(prof, dict):
                    if prof.get("brand_title"):
                        phrases.add(str(prof["brand_title"]).strip())
                    for v in prof.get("obsidian_vaults") or []:
                        if isinstance(v, dict) and v.get("name"):
                            phrases.add(str(v["name"]).strip())
                    ima_kb = (prof.get("ima") or {}).get("knowledge_base_name")
                    if ima_kb:
                        phrases.add(str(ima_kb).strip())
                break
            except Exception:
                pass
    ordered = sorted((x for x in phrases if len(x) >= 2), key=len, reverse=True)
    return re.compile(
        "|".join(re.escape(t) for t in ordered) + "|" + _ACRONYM_BOUNDARY_PAT,
        flags=re.IGNORECASE,
    )


_TERM_PATTERN = _build_term_pattern()

_CJK_RE = re.compile(r"[\u4e00-\u9fff]")
_KANA_HANGUL_RE = re.compile(r"[\u3040-\u30ff\uac00-\ud7af]")
_LATIN_WORD_RE = re.compile(r"[A-Za-z]{2,}")

BATCH_SEP = "\n\n===9527===\n\n"
BATCH_SPLIT_RE = re.compile(r"===\s*9527\s*===")
MAX_BATCH_CHARS = 2400
_MEM_SENTENCE_CACHE: dict[tuple[str, str, str], str] = {}

UA_BROWSER = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)


def normalize_lang(lang: str | None) -> str:
    if not lang:
        return "zh-CN"
    cleaned = lang.strip()
    if cleaned in SUPPORTED_LANGS:
        return cleaned
    low = cleaned.lower()
    if low in ("zh", "zh-cn", "zh_cn", "zh-hans"):
        return "zh-CN"
    if low in ("zh-tw", "zh_tw", "zh-hk", "zh-hant"):
        return "zh-TW"
    if low.startswith("ja"):
        return "ja"
    if low.startswith("ko"):
        return "ko"
    return "zh-CN"


def _classify_source_lang(text: str) -> str:
    s = _TERM_PATTERN.sub("", text)
    if _KANA_HANGUL_RE.search(s):
        return "other"
    cjk_cnt = len(_CJK_RE.findall(s))
    latin_words = len(_LATIN_WORD_RE.findall(s))
    if cjk_cnt >= 2 and cjk_cnt * 2 >= latin_words:
        return "zh"
    if latin_words >= 2 or (cjk_cnt == 0 and any(ch.isalpha() for ch in s)):
        return "en"
    return "neutral"


def needs_translation(text: str, target_lang: str) -> bool:
    s = (text or "").strip()
    if not s or len(s) <= 1:
        return False
    if s.startswith(("http://", "https://", "obsidian://", "/", "~/")):
        return False
    src_kind = _classify_source_lang(s)
    if src_kind == "neutral":
        return False
    if target_lang == "zh-CN":
        return src_kind != "zh"
    return True


def _protect_tokens(text: str, extra_html_codes: list[str] | None = None) -> tuple[str, list[str]]:
    vault: list[str] = []
    work = text

    if extra_html_codes:
        for snippet in extra_html_codes:
            idx = len(vault)
            vault.append(snippet)
            work = work.replace(snippet, f"⟦K{idx}⟧", 1)

    def _repl_term(m: re.Match[str]) -> str:
        idx = len(vault)
        vault.append(m.group(0))
        return f"⟦K{idx}⟧"

    work = _TERM_PATTERN.sub(_repl_term, work)
    return work, vault


def _restore_tokens(translated: str, vault: list[str]) -> str:
    if not vault:
        return translated

    def _repl(m: re.Match[str]) -> str:
        idx = int(m.group(1))
        return vault[idx] if 0 <= idx < len(vault) else m.group(0)

    return re.sub(r"[⟦\[\(]\s*[Kk]\s*(\d+)\s*[⟧\]\)]", _repl, translated)


def _call_gtx_single_batch(batch: list[str], sl: str, tl: str) -> list[str]:
    if not batch:
        return []
    joined = BATCH_SEP.join(batch)
    qs = urllib.parse.urlencode(
        {
            "client": "gtx",
            "sl": sl,
            "tl": tl,
            "hl": tl,
            "dt": "t",
            "q": joined,
        }
    )
    url = f"https://translate.googleapis.com/translate_a/single?{qs}"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": UA_BROWSER,
            "Accept-Language": f"{tl},en;q=0.8",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=9.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        merged = "".join(seg[0] for seg in (data[0] or []) if seg and seg[0])
        parts = [p.strip() for p in BATCH_SPLIT_RE.split(merged)]
        if len(parts) == len(batch):
            return parts
    except Exception:
        pass

    if len(batch) == 1:
        try:
            qs1 = urllib.parse.urlencode({"client": "gtx", "sl": sl, "tl": tl, "hl": tl, "dt": "t", "q": batch[0]})
            req1 = urllib.request.Request(
                f"https://translate.googleapis.com/translate_a/single?{qs1}",
                headers={"User-Agent": UA_BROWSER, "Accept-Language": f"{tl},en;q=0.8"},
            )
            with urllib.request.urlopen(req1, timeout=7.5) as resp1:
                d1 = json.loads(resp1.read().decode("utf-8"))
            return ["".join(seg[0] for seg in (d1[0] or []) if seg and seg[0]).strip() or batch[0]]
        except Exception:
            return list(batch)

    mid = len(batch) // 2
    return _call_gtx_single_batch(batch[:mid], sl, tl) + _call_gtx_single_batch(batch[mid:], sl, tl)


def translate_plain_list(texts: list[str], target_lang: str) -> list[str]:
    tl = normalize_lang(target_lang)
    results = list(texts)

    unique_jobs: dict[tuple[str, str], tuple[str, list[str]]] = {}
    index_to_key: dict[int, tuple[str, str]] = {}

    for idx, raw in enumerate(texts):
        if not needs_translation(raw, tl):
            continue
        src_kind = _classify_source_lang(raw)
        sl = "zh-CN" if src_kind == "zh" else ("en" if src_kind == "en" else "auto")
        mem_hit = _MEM_SENTENCE_CACHE.get((sl, tl, raw))
        if mem_hit is not None:
            results[idx] = mem_hit
            continue
        key = (sl, raw)
        index_to_key[idx] = key
        if key not in unique_jobs:
            protected, vault = _protect_tokens(raw)
            unique_jobs[key] = (protected, vault)

    if not unique_jobs:
        return results

    chunks: list[tuple[str, list[tuple[str, str]], list[str]]] = []
    for sl_group in ("zh-CN", "en", "auto"):
        keys_in_group = [k for k in unique_jobs if k[0] == sl_group]
        cur_keys: list[tuple[str, str]] = []
        cur_strs: list[str] = []
        cur_len = 0
        for k in keys_in_group:
            p_str = unique_jobs[k][0]
            add_len = len(p_str) + len(BATCH_SEP)
            if cur_strs and cur_len + add_len > MAX_BATCH_CHARS:
                chunks.append((sl_group, cur_keys, cur_strs))
                cur_keys, cur_strs, cur_len = [], [], 0
            cur_keys.append(k)
            cur_strs.append(p_str)
            cur_len += add_len
        if cur_strs:
            chunks.append((sl_group, cur_keys, cur_strs))

    resolved_map: dict[tuple[str, str], str] = {}
    with ThreadPoolExecutor(max_workers=min(4, len(chunks))) as pool:
        futs = [
            (c_keys, pool.submit(_call_gtx_single_batch, c_strs, sl_g, tl))
            for sl_g, c_keys, c_strs in chunks
        ]
        for c_keys, fut in futs:
            trans_list = fut.result()
            for k, tr_raw in zip(c_keys, trans_list):
                _, vault = unique_jobs[k]
                restored = _restore_tokens(tr_raw, vault)
                resolved_map[k] = restored
                if len(_MEM_SENTENCE_CACHE) < 8000:
                    _MEM_SENTENCE_CACHE[(k[0], tl, k[1])] = restored

    for idx, key in index_to_key.items():
        if key in resolved_map and resolved_map[key]:
            results[idx] = resolved_map[key]

    return results


def translate_items_list(items: list[dict[str, Any]], target_lang: str) -> list[dict[str, Any]]:
    """对跨期搜索或周报精选卡片列表进行批量翻译。"""
    tl = normalize_lang(target_lang)
    if not items:
        return []
    out_items = copy.deepcopy(items)
    pool: list[str] = []
    slots: list[tuple[int, int, int, int, int]] = []
    for it in out_items:
        base = len(pool)
        pool.extend(
            [
                str(it.get("title") or ""),
                str(it.get("summary") or ""),
                str(it.get("why_me") or ""),
                str(it.get("source_badge") or ""),
                str(it.get("track") or ""),
            ]
        )
        slots.append((base, base + 1, base + 2, base + 3, base + 4))
    tr = translate_plain_list(pool, tl)
    for it, (i0, i1, i2, i3, i4) in zip(out_items, slots):
        it["orig_title"] = it.get("title")
        it["title"] = tr[i0]
        it["summary"] = tr[i1]
        if it.get("why_me"):
            it["why_me"] = tr[i2]
        if it.get("source_badge"):
            it["source_badge"] = tr[i3]
        if it.get("track"):
            it["track"] = tr[i4]
    return out_items


# ---------------------------------------------------------------------------
# HTML 正文双轨翻译器（保留原版内联样式、代码块、图片，同时生成译文版与双语对照版）
# ---------------------------------------------------------------------------

_LEAF_BLOCK_TAGS = {"p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "figcaption", "td", "th", "blockquote", "section", "div"}
_SKIP_TRANSLATE_TAGS = {"pre", "svg", "script", "style"}
_VOID_HTML_TAGS = {"br", "hr", "img", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon"}
_INLINE_CODE_RE = re.compile(r"<code\b[^>]*>[\s\S]*?</code>|<img\b[^>]*/?>", flags=re.I)
_STRIP_TAGS_RE = re.compile(r"<[^>]+>")
MAX_ARTICLE_TRANSLATE_BLOCKS = 120


class _DomBlockCollector(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=False)
        self.tokens: list[tuple[str, str]] = []
        self._skip_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        raw = self.get_starttag_text() or f"<{t}>"
        if t in _SKIP_TRANSLATE_TAGS or self._skip_depth > 0:
            if t not in _VOID_HTML_TAGS:
                self._skip_depth += 1
            self.tokens.append(("raw", raw))
            return
        if t in _VOID_HTML_TAGS:
            self.tokens.append(("raw", raw))
        elif t in _LEAF_BLOCK_TAGS:
            self.tokens.append(("b_open", raw))
            self.tokens.append(("b_tag", t))
        else:
            self.tokens.append(("raw", raw))

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        raw = self.get_starttag_text() or f"<{tag.lower()} />"
        self.tokens.append(("raw", raw))

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if self._skip_depth > 0:
            self._skip_depth -= 1
            self.tokens.append(("raw", f"</{t}>"))
            return
        if t in _LEAF_BLOCK_TAGS:
            self.tokens.append(("b_close", f"</{t}>"))
        else:
            self.tokens.append(("raw", f"</{t}>"))

    def handle_data(self, data: str) -> None:
        self.tokens.append(("text", data))

    def handle_entityref(self, name: str) -> None:
        self.tokens.append(("text", f"&{name};"))

    def handle_charref(self, name: str) -> None:
        self.tokens.append(("text", f"&#{name};"))


def translate_article_html_pair(html_str: str, target_lang: str) -> tuple[str, str]:
    if not html_str or not html_str.strip():
        return html_str, html_str

    tl = normalize_lang(target_lang)
    parser = _DomBlockCollector()
    parser.feed(html_str)
    toks = parser.tokens

    leaf_spans: list[tuple[int, int, str, str, list[str]]] = []
    i = 0
    n = len(toks)
    while i < n:
        if toks[i][0] == "b_open" and i + 1 < n and toks[i + 1][0] == "b_tag":
            b_tag = toks[i + 1][1]
            j = i + 2
            has_nested_block = False
            inner_parts: list[str] = []
            while j < n:
                tk_kind, tk_val = toks[j]
                if tk_kind == "b_open":
                    has_nested_block = True
                    break
                if tk_kind == "b_close" and tk_val == f"</{b_tag}>":
                    break
                inner_parts.append(tk_val)
                j += 1
            if not has_nested_block and j < n and toks[j][0] == "b_close":
                inner_html = "".join(inner_parts)
                inline_kept = _INLINE_CODE_RE.findall(inner_html)
                tmp_html = inner_html
                code_slots: list[str] = []
                for idx_c, c_snip in enumerate(inline_kept):
                    tok_c = f"⟦H{idx_c}⟧"
                    code_slots.append(c_snip)
                    tmp_html = tmp_html.replace(c_snip, tok_c, 1)
                plain_txt = unescape(_STRIP_TAGS_RE.sub("", tmp_html)).strip()
                if needs_translation(plain_txt, tl):
                    leaf_spans.append((i, j, b_tag, plain_txt, code_slots))
                    if len(leaf_spans) >= MAX_ARTICLE_TRANSLATE_BLOCKS:
                        break
                    i = j + 1
                    continue
        i += 1

    if not leaf_spans:
        return html_str, html_str

    plain_inputs = [sp[3] for sp in leaf_spans]
    translated_plains = translate_plain_list(plain_inputs, tl)

    span_map = {
        sp[0]: (sp[1], sp[2], sp[3], tr_txt, sp[4])
        for sp, tr_txt in zip(leaf_spans, translated_plains)
    }

    trans_only_out: list[str] = []
    bilingual_out: list[str] = []

    idx = 0
    while idx < n:
        if idx in span_map:
            end_j, b_tag, src_plain, tr_plain, code_slots = span_map[idx]
            open_raw = toks[idx][1]
            orig_inner = "".join(toks[k][1] for k in range(idx + 2, end_j))
            close_raw = toks[end_j][1]

            safe_tr = escape(tr_plain)
            for idx_c, c_snip in enumerate(code_slots):
                safe_tr = re.sub(
                    rf"[⟦\[\(]\s*[Hh]\s*{idx_c}\s*[⟧\]\)]",
                    lambda _, s=c_snip: s,
                    safe_tr,
                )

            trans_only_out.append(f"{open_raw}{safe_tr}{close_raw}")

            norm_src = re.sub(r"\s+", "", _STRIP_TAGS_RE.sub("", safe_tr))
            norm_orig = re.sub(r"\s+", "", unescape(_STRIP_TAGS_RE.sub("", orig_inner)))
            if norm_src and norm_src != norm_orig:
                if b_tag in ("li", "td", "th"):
                    bilingual_out.append(
                        f'{open_raw}{orig_inner}<div class="bilingual-sub" lang="{tl}">{safe_tr}</div>{close_raw}'
                    )
                else:
                    bilingual_out.append(
                        f'{open_raw}{orig_inner}{close_raw}<div class="bilingual-sub" lang="{tl}">{safe_tr}</div>'
                    )
            else:
                bilingual_out.append(f"{open_raw}{orig_inner}{close_raw}")

            idx = end_j + 1
            continue

        tk_kind, tk_val = toks[idx]
        if tk_kind != "b_tag":
            trans_only_out.append(tk_val)
            bilingual_out.append(tk_val)
        idx += 1

    return "".join(trans_only_out), "".join(bilingual_out)


def _cache_dir(data_dir: Path) -> Path:
    d = data_dir / "translation_cache"
    d.mkdir(parents=True, exist_ok=True)
    return d


def translate_edition_cached(edition: dict[str, Any], target_lang: str, data_dir: Path) -> dict[str, Any]:
    tl = normalize_lang(target_lang)
    if not isinstance(edition, dict):
        return edition

    raw_sig = json.dumps(
        {
            "date": edition.get("date"),
            "gen": edition.get("generated_at"),
            "lead": edition.get("lead_summary"),
            "ids": [(it.get("id"), it.get("title"), it.get("why_me")) for it in (edition.get("items") or [])],
        },
        ensure_ascii=False,
    )
    digest = hashlib.sha256(raw_sig.encode("utf-8")).hexdigest()[:16]
    cache_file = _cache_dir(data_dir) / f"ed_{edition.get('date', 'unknown')}_{tl}_{digest}.json"
    if cache_file.exists():
        try:
            return json.loads(cache_file.read_text(encoding="utf-8"))
        except Exception:
            pass

    ed = copy.deepcopy(edition)
    ed["lang"] = tl

    pool_texts: list[str] = []

    def _push(val: Any) -> int:
        s = str(val or "")
        idx = len(pool_texts)
        pool_texts.append(s)
        return idx

    i_brand = _push(ed.get("brand_title") or "每日新知")
    i_sub = _push(ed.get("brand_subtitle") or "")
    i_kicker = _push(ed.get("masthead_kicker") or "个人 AI 与商业实操内参")
    i_mode = _push(ed.get("curation_mode") or "")
    i_date = _push(ed.get("display_date") or "")
    i_wk = _push(ed.get("weekday") or "")
    i_lead = _push(ed.get("lead_summary") or "")

    orig_counts: dict[str, int] = ed.get("counts") or {}
    count_keys = list(orig_counts.keys())
    i_count_keys = [_push(k) for k in count_keys]

    orig_tracks: list[str] = list(
        ed.get("track_names")
        or list(dict.fromkeys(it.get("track") or "行业动态" for it in (ed.get("items") or [])))
    )
    i_tracks = [_push(t) for t in orig_tracks]

    item_slots: list[dict[str, Any]] = []
    for it in ed.get("items") or []:
        rel_slots = [(_push(r.get("source_badge")), _push(r.get("title"))) for r in (it.get("related_sources") or [])]
        item_slots.append(
            {
                "title": _push(it.get("title")),
                "summary": _push(it.get("summary")),
                "why_me": _push(it.get("why_me")),
                "badge": _push(it.get("source_badge")),
                "rel": rel_slots,
            }
        )

    tr_pool = translate_plain_list(pool_texts, tl)

    ed["brand_title"] = tr_pool[i_brand]
    if ed.get("brand_subtitle"):
        ed["brand_subtitle"] = tr_pool[i_sub]
    ed["masthead_kicker"] = tr_pool[i_kicker]
    if ed.get("curation_mode"):
        ed["curation_mode"] = tr_pool[i_mode]
    if ed.get("display_date"):
        ed["display_date"] = tr_pool[i_date]
    if ed.get("weekday"):
        ed["weekday"] = tr_pool[i_wk]
    ed["lead_summary"] = tr_pool[i_lead]

    group_map = {orig_k: tr_pool[idx_k] for orig_k, idx_k in zip(count_keys, i_count_keys)}
    ed["counts"] = {group_map[k]: v for k, v in orig_counts.items()}

    track_map = {orig_t: tr_pool[idx_t] for orig_t, idx_t in zip(orig_tracks, i_tracks)}
    ed["track_names"] = [track_map[t] for t in orig_tracks]

    for it, sl_info in zip(ed.get("items") or [], item_slots):
        it["orig_title"] = it.get("title")
        it["title"] = tr_pool[sl_info["title"]]
        it["summary"] = tr_pool[sl_info["summary"]]
        if it.get("why_me"):
            it["why_me"] = tr_pool[sl_info["why_me"]]
        if it.get("source_badge"):
            it["source_badge"] = tr_pool[sl_info["badge"]]
        if it.get("source_group") in group_map:
            it["source_group"] = group_map[it["source_group"]]
        if it.get("track") in track_map:
            it["track"] = track_map[it["track"]]
        for r_obj, (i_rb, i_rt) in zip(it.get("related_sources") or [], sl_info["rel"]):
            if r_obj.get("source_badge"):
                r_obj["source_badge"] = tr_pool[i_rb]
            if r_obj.get("title"):
                r_obj["title"] = tr_pool[i_rt]

    try:
        tmp = cache_file.with_suffix(".tmp")
        tmp.write_text(json.dumps(ed, ensure_ascii=False), encoding="utf-8")
        tmp.replace(cache_file)
    except Exception:
        pass
    return ed


def translate_article_cached(article: dict[str, Any], target_lang: str, data_dir: Path) -> dict[str, Any]:
    tl = normalize_lang(target_lang)
    if not isinstance(article, dict) or not article.get("ok"):
        return article

    orig_html = str(article.get("original_html") or "")
    clean_html = str(article.get("clean_html") or orig_html)
    sig_src = f"{article.get('item_id')}|{article.get('title')}|{len(orig_html)}|{orig_html[:500]}|{article.get('why_me')}"
    digest = hashlib.sha256(sig_src.encode("utf-8")).hexdigest()[:16]
    cache_file = _cache_dir(data_dir) / f"art_{tl}_{digest}.json"

    if cache_file.exists():
        try:
            cached = json.loads(cache_file.read_text(encoding="utf-8"))
            merged = copy.deepcopy(article)
            merged.update(cached)
            return merged
        except Exception:
            pass

    toc_list = article.get("toc") or []
    meta_inputs = [
        str(article.get("title") or ""),
        str(article.get("why_me") or ""),
        str(article.get("style_label") or ""),
        *[str(sec.get("text") or "") for sec in toc_list],
    ]
    tr_meta = translate_plain_list(meta_inputs, tl)

    tr_orig_html, bi_orig_html = translate_article_html_pair(orig_html, tl)
    if clean_html == orig_html:
        tr_clean_html, bi_clean_html = tr_orig_html, bi_orig_html
    else:
        tr_clean_html, bi_clean_html = translate_article_html_pair(clean_html, tl)

    has_any_diff = (tr_orig_html != orig_html) or (tr_meta[0] != meta_inputs[0])

    patch = {
        "lang": tl,
        "has_translation": has_any_diff,
        "orig_title": article.get("title") or "",
        "orig_why_me": article.get("why_me") or "",
        "orig_toc": toc_list,
        "trans_title": tr_meta[0] or article.get("title") or "",
        "trans_why_me": tr_meta[1] if article.get("why_me") else "",
        "trans_style_label": tr_meta[2] if article.get("style_label") else "",
        "trans_toc": [
            {"id": sec.get("id"), "level": sec.get("level"), "text": tr_txt}
            for sec, tr_txt in zip(toc_list, tr_meta[3:])
        ],
        "trans_original_html": tr_orig_html,
        "bilingual_original_html": bi_orig_html,
        "trans_clean_html": tr_clean_html,
        "bilingual_clean_html": bi_clean_html,
    }

    try:
        tmp = cache_file.with_suffix(".tmp")
        tmp.write_text(json.dumps(patch, ensure_ascii=False), encoding="utf-8")
        tmp.replace(cache_file)
    except Exception:
        pass

    out = copy.deepcopy(article)
    out.update(patch)
    return out
