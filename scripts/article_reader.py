#!/usr/bin/env python3
"""《每日新知》(Daily Brief Starter) — 多信源正文清洗与图片转码模块（零硬编码路径版）。

从 profile.json 动态读取允许读取的本地 Obsidian 库根目录，严防目录越界访问。
"""
from __future__ import annotations

import base64
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
from html import escape, unescape
from html.parser import HTMLParser
import io
import json
from pathlib import Path
import re
from typing import Any
import urllib.parse
import urllib.request

from PIL import Image

import collect_and_build as engine

BLOCKED_PAGE_MARKERS = (
    "环境异常", "完成验证后即可继续访问", "请完成验证后继续访问",
    "访问过于频繁", "操作频繁，请稍后再试", "请完成安全验证",
)
PAYWALL_MARKERS = ("购买后阅读全文", "付费后阅读全文", "订阅后阅读全文")

SAFE_RICH_TAGS = {
    "div", "section", "article", "header", "footer", "aside", "nav",
    "p", "span", "strong", "b", "em", "i", "u", "s", "del", "mark", "small", "sub", "sup",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "ul", "ol", "li", "dl", "dt", "dd",
    "blockquote", "pre", "code", "hr", "br",
    "table", "thead", "tbody", "tr", "th", "td",
    "figure", "figcaption", "img", "a",
    "svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon",
}
VOID_TAGS = {"br", "hr", "img", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon"}
IGNORED_SUBTREE_TAGS = {"script", "style", "noscript", "iframe", "object", "embed", "form", "button"}

INLINE_EAGER_IMAGE_LIMIT = 8
MAX_SINGLE_IMAGE_BYTES = 10 * 1024 * 1024
MAX_HTML_BYTES = 6 * 1024 * 1024
UA_DESKTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"


def get_allowed_vault_roots() -> list[Path]:
    profile = engine.load_profile()
    roots: list[Path] = []
    for v in profile.get("obsidian_vaults") or []:
        if isinstance(v, dict) and v.get("path"):
            p = Path(str(v["path"])).expanduser()
            if p.exists():
                roots.append(p.resolve())
    return roots


def _clean_inline_style(style_val: str, is_root: bool = False) -> str:
    if not style_val:
        return ""
    s = style_val
    if re.search(r"expression\s*\(|javascript\s*:|behavior\s*:", s, flags=re.I):
        return ""
    s = re.sub(r"url\s*\([^)]*\)", "none", s, flags=re.I)
    s = re.sub(r"visibility\s*:\s*hidden\s*;?", "", s, flags=re.I)
    if is_root:
        s = re.sub(r"opacity\s*:\s*0(?:\.0+)?\s*;?", "", s, flags=re.I)
    s = re.sub(r"position\s*:\s*(?:fixed|sticky)\s*;?", "position: relative;", s, flags=re.I)
    return s.strip()


def transcode_image_bytes_to_data_uri(raw_bytes: bytes, max_width: int = 1040) -> str | None:
    if not raw_bytes or len(raw_bytes) > MAX_SINGLE_IMAGE_BYTES:
        return None
    try:
        with Image.open(io.BytesIO(raw_bytes)) as im:
            fmt = (im.format or "").upper()
            if im.width <= 3 or im.height <= 3 or im.width * im.height > 36_000_000:
                return None
            if fmt == "GIF" and len(raw_bytes) <= 900 * 1024:
                return f"data:image/gif;base64,{base64.b64encode(raw_bytes).decode('ascii')}"
            work = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
            if work.width > max_width:
                work = work.resize((max_width, max(1, int(round(work.height * (max_width / work.width))))), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            work.save(buf, format="WEBP", quality=82, method=4)
            return f"data:image/webp;base64,{base64.b64encode(buf.getvalue()).decode('ascii')}"
    except Exception:
        return None


def fetch_remote_image_as_data_uri(url: str, max_width: int = 1040) -> str | None:
    if not url or not url.startswith(("https://", "http://")):
        return None
    req = urllib.request.Request(
        unescape(url).strip(),
        headers={"User-Agent": UA_DESKTOP, "Accept": "image/webp,image/apng,image/*,*/*;q=0.8"},
    )
    try:
        with urllib.request.urlopen(req, timeout=6.5) as resp:
            if resp.status != 200:
                return None
            data = resp.read(MAX_SINGLE_IMAGE_BYTES + 1)
            if len(data) > MAX_SINGLE_IMAGE_BYTES:
                return None
            return transcode_image_bytes_to_data_uri(data, max_width=max_width)
    except Exception:
        return None


def local_image_as_data_uri(img_path: Path, allowed_root: Path) -> str | None:
    try:
        resolved = img_path.resolve(strict=True)
        resolved.relative_to(allowed_root)
        return transcode_image_bytes_to_data_uri(resolved.read_bytes(), max_width=1080) if resolved.is_file() else None
    except Exception:
        return None


class _SubtreeSanitizer(HTMLParser):
    def __init__(self, base_url: str, target_mode: str = "wechat") -> None:
        super().__init__(convert_charrefs=False)
        self.base_url = base_url
        self.target_mode = target_mode
        self.capturing = False
        self.capture_depth = 0
        self.ignored_depth = 0
        self.rich_out: list[str] = []
        self.clean_out: list[str] = []
        self.image_urls: list[str] = []
        self.toc: list[dict[str, Any]] = []
        self._heading_tag: str | None = None
        self._heading_buf: list[str] = []

    def _is_target_start(self, tag: str, ad: dict[str, str]) -> bool:
        if self.target_mode == "wechat":
            return ad.get("id") == "js_content"
        if tag == "article":
            return True
        cls_id = f"{ad.get('id', '')} {ad.get('class', '')}".lower()
        return tag in ("div", "main", "section") and any(
            k in cls_id for k in ("article-content", "post-content", "entry-content", "main-content", "article_content", "prose", "markdown-body")
        )

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        ad = {k.lower(): (v or "") for k, v in attrs}
        if not self.capturing:
            if self._is_target_start(tag, ad):
                self.capturing = True
                self.capture_depth = 1
                rs = _clean_inline_style(ad.get("style", ""), is_root=True)
                self.rich_out.append(f'<div class="origin-article-root"{f" style=\"{escape(rs, quote=True)}\"" if rs else ""}>')
                self.clean_out.append('<div class="clean-article-root">')
            return
        if tag not in VOID_TAGS:
            self.capture_depth += 1
        if tag in IGNORED_SUBTREE_TAGS or self.ignored_depth > 0:
            if tag not in VOID_TAGS:
                self.ignored_depth += 1
            return
        if tag not in SAFE_RICH_TAGS:
            return
        if tag == "img":
            raw_src = (ad.get("data-src") or ad.get("data-original") or ad.get("src") or "").strip()
            if not raw_src or raw_src.startswith("data:image/svg+xml"):
                return
            full_src = urllib.parse.urljoin(self.base_url, unescape(raw_src))
            if not full_src.startswith(("https://", "http://")):
                return
            idx = len(self.image_urls)
            self.image_urls.append(full_src)
            slot = f"__READER_IMG_SLOT_{idx}__"
            alt = escape(ad.get("alt", ""), quote=True)
            self.rich_out.append(f'<img src="{slot}" data-img-idx="{idx}" alt="{alt}" loading="lazy" />')
            self.clean_out.append(f'<figure class="clean-figure"><img src="{slot}" data-img-idx="{idx}" alt="{alt}" loading="lazy" /></figure>')
            return

        anchor_attr = ""
        if tag in ("h1", "h2", "h3"):
            sec_id = f"sec-{len(self.toc) + 1}"
            anchor_attr = f' id="{sec_id}"'
            self._heading_tag = tag
            self._heading_buf = [sec_id]

        rich_attrs: list[str] = [anchor_attr] if anchor_attr else []
        if tag == "a":
            href = unescape(ad.get("href", "")).strip()
            if href.startswith(("https://", "http://")):
                rich_attrs.append(f' href="{escape(href, quote=True)}" data-ext-link="1"')
        st = _clean_inline_style(ad.get("style", ""))
        if st:
            rich_attrs.append(f' style="{escape(st, quote=True)}"')
        attr_str = "".join(rich_attrs)
        self.rich_out.append(f"<{tag}{attr_str} />" if tag in VOID_TAGS else f"<{tag}{attr_str}>")

        if tag in {"p", "h1", "h2", "h3", "h4", "blockquote", "pre", "code", "ul", "ol", "li", "table", "thead", "tbody", "tr", "th", "td", "strong", "b", "em", "a", "br", "hr"}:
            clean_attr = anchor_attr
            if tag == "a":
                href = unescape(ad.get("href", "")).strip()
                if href.startswith(("https://", "http://")):
                    clean_attr += f' href="{escape(href, quote=True)}" data-ext-link="1"'
            self.clean_out.append(f"<{tag}{clean_attr} />" if tag in VOID_TAGS else f"<{tag}{clean_attr}>")
        elif tag in {"section", "div"}:
            self.clean_out.append('<div class="clean-block">')

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if not self.capturing or tag in VOID_TAGS:
            return
        if self.ignored_depth > 0:
            self.ignored_depth -= 1
            self.capture_depth -= 1
            if self.capture_depth <= 0:
                self.capturing = False
            return
        self.capture_depth -= 1
        if self.capture_depth <= 0:
            self.capturing = False
            self.rich_out.append("</div>")
            self.clean_out.append("</div>")
            return
        if self._heading_tag == tag and self._heading_buf:
            sec_id = self._heading_buf[0]
            txt = re.sub(r"\s+", " ", "".join(self._heading_buf[1:])).strip()
            if txt:
                self.toc.append({"id": sec_id, "level": int(tag[1]), "text": txt[:60]})
            self._heading_tag, self._heading_buf = None, []
        if tag in SAFE_RICH_TAGS:
            self.rich_out.append(f"</{tag}>")
        if tag in {"p", "h1", "h2", "h3", "h4", "blockquote", "pre", "code", "ul", "ol", "li", "table", "thead", "tbody", "tr", "th", "td", "strong", "b", "em", "a"}:
            self.clean_out.append(f"</{tag}>")
        elif tag in {"section", "div"}:
            self.clean_out.append("</div>")

    def handle_data(self, data: str) -> None:
        if not self.capturing or self.ignored_depth > 0:
            return
        esc = escape(data)
        self.rich_out.append(esc)
        self.clean_out.append(esc)
        if self._heading_tag is not None:
            self._heading_buf.append(data)

    def handle_entityref(self, name: str) -> None:
        if self.capturing and self.ignored_depth == 0:
            self.handle_data(unescape(f"&{name};"))

    def handle_charref(self, name: str) -> None:
        if self.capturing and self.ignored_depth == 0:
            self.handle_data(unescape(f"&#{name};"))


def _hydrate_images(rich_html: str, clean_html: str, image_urls: list[str]) -> tuple[str, str, list[dict[str, Any]]]:
    eager_urls = image_urls[:INLINE_EAGER_IMAGE_LIMIT]
    resolved_map: dict[int, str] = {}
    if eager_urls:
        with ThreadPoolExecutor(max_workers=6) as pool:
            futs = {pool.submit(fetch_remote_image_as_data_uri, u): idx for idx, u in enumerate(eager_urls)}
            for fut in as_completed(futs):
                idx = futs[fut]
                try:
                    uri = fut.result()
                    if uri:
                        resolved_map[idx] = uri
                except Exception:
                    pass
    placeholder = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
    lazy_list: list[dict[str, Any]] = []
    for idx, orig_url in enumerate(image_urls):
        slot = f"__READER_IMG_SLOT_{idx}__"
        if idx in resolved_map:
            rich_html = rich_html.replace(slot, resolved_map[idx])
            clean_html = clean_html.replace(slot, resolved_map[idx])
        else:
            rich_html = rich_html.replace(f'src="{slot}" data-img-idx="{idx}"', f'src="{placeholder}" data-lazy-idx="{idx}" class="lazy-pending"')
            clean_html = clean_html.replace(f'src="{slot}" data-img-idx="{idx}"', f'src="{placeholder}" data-lazy-idx="{idx}" class="lazy-pending"')
            lazy_list.append({"idx": idx, "url": orig_url})
    return rich_html, clean_html, lazy_list


def _inline_md(text: str, md_dir: Path | None = None, vault_root: Path | None = None) -> str:
    code_slots: list[str] = []
    def save_code(m: re.Match[str]) -> str:
        code_slots.append(f"<code>{escape(m.group(1))}</code>")
        return f"@@INLINE_CODE_{len(code_slots) - 1}@@"
    s = re.sub(r"`([^`\n]+)`", save_code, text)

    img_slots: list[str] = []
    def save_img(m: re.Match[str]) -> str:
        alt = escape(m.group(1) or "", quote=True)
        target = urllib.parse.unquote((m.group(2) or m.group(3) or "").strip())
        uri = fetch_remote_image_as_data_uri(target) if target.startswith(("https://", "http://")) else (
            local_image_as_data_uri(md_dir / target, vault_root) if (md_dir and vault_root and target) else None
        )
        img_slots.append(f'<figure class="md-figure"><img src="{uri}" alt="{alt}" /></figure>' if uri else f'<span class="md-missing-img">[配图：{alt or escape(Path(target).name)}]</span>')
        return f"@@INLINE_IMG_{len(img_slots) - 1}@@"
    s = re.sub(r"!\[([^\]\n]*)\]\(\s*(?:<([^>]+)>|([^\s)]+))[^\n)]*\)", save_img, s)

    def save_wiki(m: re.Match[str]) -> str:
        inner = m.group(1)
        label = inner.split("|", 1)[1] if "|" in inner else Path(inner).name
        img_slots.append(f'<span class="wiki-chip">[[{escape(label.strip())}]]</span>')
        return f"@@INLINE_IMG_{len(img_slots) - 1}@@"
    s = re.sub(r"\[\[([^\]]+)\]\]", save_wiki, s)

    def save_link(m: re.Match[str]) -> str:
        label = escape(m.group(1))
        href = (m.group(2) or m.group(3) or "").strip()
        if href.startswith(("https://", "http://", "obsidian://")):
            img_slots.append(f'<a href="{escape(href, quote=True)}" data-ext-link="1">{label}</a>')
            return f"@@INLINE_IMG_{len(img_slots) - 1}@@"
        return label
    s = re.sub(r"\[([^\]]+)\]\(\s*(?:<([^>]+)>|([^\s)]+))\s*\)", save_link, s)

    s = escape(s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    for i, frag in enumerate(img_slots):
        s = s.replace(f"@@INLINE_IMG_{i}@@", frag)
    for i, frag in enumerate(code_slots):
        s = s.replace(f"@@INLINE_CODE_{i}@@", frag)
    return s


def render_markdown_document(md_text: str, md_dir: Path | None = None, vault_root: Path | None = None, strip_first_h1: bool = True) -> tuple[str, list[dict[str, Any]]]:
    if md_text.startswith("---\n"):
        end = md_text.find("\n---\n", 4)
        if end != -1:
            md_text = md_text[end + 5 :]
    md_text = re.sub(r"<!--.*?-->", "", md_text, flags=re.S)
    lines = md_text.splitlines()
    out: list[str] = ['<div class="obsidian-note-body">']
    toc: list[dict[str, Any]] = []
    i, skipped_h1 = 0, False

    while i < len(lines):
        stripped = lines[i].strip()
        if not stripped:
            i += 1
            continue
        if stripped.startswith("```"):
            lang = escape(stripped[3:].strip())
            buf: list[str] = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith("```"):
                buf.append(lines[i])
                i += 1
            i += 1
            out.append(f'<div class="code-block-wrap">{f"<div class=\"code-lang\">{lang}</div>" if lang else ""}<pre><code>{escape(chr(10).join(buf))}</code></pre></div>')
            continue
        m_h = re.match(r"^(#{1,5})\s+(.+)$", stripped)
        if m_h:
            lvl, raw_t = len(m_h.group(1)), m_h.group(2).strip()
            if lvl == 1 and strip_first_h1 and not skipped_h1:
                skipped_h1 = True
                i += 1
                continue
            sec_id = f"sec-{len(toc) + 1}"
            if lvl <= 3:
                toc.append({"id": sec_id, "level": lvl, "text": re.sub(r"[#*`\[\]]", "", raw_t)[:60]})
            out.append(f'<h{lvl} id="{sec_id}">{_inline_md(raw_t, md_dir, vault_root)}</h{lvl}>')
            i += 1
            continue
        if stripped.startswith(">"):
            q_lines: list[str] = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                q_lines.append(re.sub(r"^\s*>\s?", "", lines[i]))
                i += 1
            out.append(f"<blockquote>{'<br />'.join(_inline_md(x, md_dir, vault_root) for x in q_lines)}</blockquote>")
            continue
        if re.match(r"^[-*+]\s+", stripped):
            lis: list[str] = []
            while i < len(lines) and re.match(r"^\s*[-*+]\s+", lines[i]):
                lis.append(f"<li>{_inline_md(re.sub(r'^\\s*[-*+]\\s+', '', lines[i]).strip(), md_dir, vault_root)}</li>")
                i += 1
            out.append(f"<ul>{''.join(lis)}</ul>")
            continue
        out.append(f"<p>{_inline_md(stripped, md_dir, vault_root)}</p>")
        i += 1

    out.append("</div>")
    return "\n".join(out), toc


def _fallback_card(item: dict[str, Any], reason: str) -> dict[str, Any]:
    html = (
        f'<div class="fallback-snapshot"><div class="fallback-notice">{escape(reason)}</div>'
        f'<p>{escape(str(item.get("summary") or ""))}</p></div>'
    )
    return {
        "ok": True,
        "style_kind": "external_only",
        "style_label": "精选摘要快照",
        "title": item.get("title") or "",
        "author": item.get("author") or item.get("source_badge") or "",
        "published_at": str(item.get("published_at") or "")[:16].replace("T", " "),
        "original_html": html,
        "clean_html": html,
        "toc": [],
        "lazy_images": [],
        "source_url": str(item.get("web_url") or item.get("url") or ""),
        "obsidian_url": item.get("obsidian_url") or "",
    }


def read_article_for_item(item: dict[str, Any], data_dir: Path, force_refresh: bool = False) -> dict[str, Any]:
    cache_key = hashlib.sha1(f"v1:{item.get('id')}:{item.get('local_path')}:{item.get('url')}".encode("utf-8")).hexdigest()[:16]
    cache_path = data_dir / "article_cache" / f"{cache_key}.json"
    if not force_refresh and cache_path.exists():
        cached = engine.load_json(cache_path, None)
        if isinstance(cached, dict) and cached.get("style_kind") != "external_only":
            return cached

    if item.get("local_path"):
        md_path = Path(str(item["local_path"]))
        for root in get_allowed_vault_roots():
            try:
                resolved = md_path.resolve(strict=True)
                resolved.relative_to(root)
                html_doc, toc = render_markdown_document(resolved.read_text(encoding="utf-8", errors="replace"), md_dir=resolved.parent, vault_root=root)
                res = {
                    "ok": True,
                    "style_kind": "obsidian",
                    "style_label": f"Obsidian · {root.name} 笔记原稿",
                    "title": item.get("title") or resolved.stem,
                    "author": item.get("author") or root.name,
                    "published_at": str(item.get("published_at") or "")[:16].replace("T", " "),
                    "original_html": html_doc,
                    "clean_html": html_doc,
                    "toc": toc,
                    "lazy_images": [],
                    "source_url": item.get("web_url") or item.get("url") or "",
                    "obsidian_url": item.get("obsidian_url") or "",
                }
                engine.save_json_atomic(cache_path, res)
                return res
            except Exception:
                continue

    url = str(item.get("web_url") or item.get("url") or "").strip()
    if not url or url.startswith("obsidian://"):
        return _fallback_card(item, "本地未找到对应文件，请点击外部打开查看。")

    host = (urllib.parse.urlsplit(url).hostname or "").lower()
    if host in {"x.com", "www.x.com", "twitter.com"}:
        return _fallback_card(item, "X 平台单条推文需登录态访问，已展示核心摘要，点右上角可在系统浏览器打开原帖。")

    if host == "gist.github.com":
        m = re.search(r"gist\.github\.com/([^/]+)/([0-9a-fA-F]+)", url)
        if m:
            try:
                raw_req = urllib.request.Request(f"https://gist.github.com/{m.group(1)}/{m.group(2)}/raw", headers={"User-Agent": UA_DESKTOP})
                with urllib.request.urlopen(raw_req, timeout=7) as r2:
                    raw_md = r2.read(1024 * 1024).decode("utf-8", errors="replace")
                html_doc, toc = render_markdown_document(raw_md, strip_first_h1=False)
                res = {
                    "ok": True,
                    "style_kind": "gist",
                    "style_label": f"GitHub Gist 原稿 · @{m.group(1)}",
                    "title": item.get("title") or "GitHub Gist",
                    "author": f"@{m.group(1)}",
                    "published_at": str(item.get("published_at") or "")[:10],
                    "original_html": html_doc,
                    "clean_html": html_doc,
                    "toc": toc,
                    "lazy_images": [],
                    "source_url": url,
                    "obsidian_url": "",
                }
                engine.save_json_atomic(cache_path, res)
                return res
            except Exception:
                pass

    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA_DESKTOP, "Accept": "text/html,application/xhtml+xml"})
        with urllib.request.urlopen(req, timeout=8.5) as resp:
            final_url = resp.geturl()
            raw_html = resp.read(MAX_HTML_BYTES).decode("utf-8", errors="replace")
    except Exception as exc:
        return _fallback_card(item, f"原网页连接超时（{type(exc).__name__}），可点右上角在系统浏览器打开。")

    head_sample = re.sub(r"<[^>]+>", " ", raw_html[:35000])
    if any(m in head_sample for m in BLOCKED_PAGE_MARKERS):
        return _fallback_card(item, "该页面触发平台环境验证，遵循安全准则不自动绕过，请点右上角在默认浏览器查看。")
    if any(m in head_sample for m in PAYWALL_MARKERS):
        return _fallback_card(item, "该页面包含付费阅读限制，请点右上角在浏览器打开。")

    mode = "wechat" if host == "mp.weixin.qq.com" else "article"
    sanitizer = _SubtreeSanitizer(base_url=final_url, target_mode=mode)
    sanitizer.feed(raw_html)
    sanitizer.close()
    rich_raw, clean_raw = "".join(sanitizer.rich_out), "".join(sanitizer.clean_out)
    if len(re.sub(r"<[^>]+>|\s+", "", rich_raw)) < 60:
        return _fallback_card(item, "该页面采用动态脚本渲染正文，已展示摘要，可点右上角在浏览器查看完整版。")

    rich_h, clean_h, lazy_imgs = _hydrate_images(rich_raw, clean_raw, sanitizer.image_urls)
    res = {
        "ok": True,
        "style_kind": "wechat" if mode == "wechat" else "web_article",
        "style_label": "微信公众号原版排版" if mode == "wechat" else f"媒体专栏排版 · {item.get('source_badge') or host}",
        "title": item.get("title") or "",
        "author": item.get("author") or host,
        "published_at": str(item.get("published_at") or "")[:16].replace("T", " "),
        "original_html": rich_h,
        "clean_html": clean_h,
        "toc": sanitizer.toc,
        "lazy_images": lazy_imgs,
        "source_url": final_url,
        "obsidian_url": "",
    }
    engine.save_json_atomic(cache_path, res)
    return res
