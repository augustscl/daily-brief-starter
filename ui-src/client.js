import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const state = {
  archive: [],
  selectedDate: '',
  edition: null,
  readIds: new Set(),
  savedIds: new Set(),
  sourceFilter: 'ALL',
  trackFilter: 'ALL',
  viewMode: 'RANKED',
  searchQuery: '',
  loading: true,
  regenerating: false,
  toastMsg: '',
  theme: 'light',
  canAttachContext: false,
  mobileRailOpen: false,

  // 客户端内嵌自适应阅读器状态
  activeItemId: null,
  readerLoading: false,
  readerArticle: null,
  readerStyleMode: 'ORIGIN', // 'ORIGIN' (默认沿用原文排版) | 'CLEAN' (暖纸净读)
  readerExpanded: false,     // false = 右侧 64% 分屏抽屉 | true = 100% 全宽专注阅读
};

let mcpApp = null;
let toastTimer = null;
let readerReqSeq = 0;
const articleMemCache = new Map();

function showToast(msg) {
  state.toastMsg = msg;
  renderToast();
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    state.toastMsg = '';
    renderToast();
  }, 2500);
}

function setTheme(themeName) {
  const next = themeName === 'dark' ? 'dark' : 'light';
  state.theme = next;
  document.documentElement.setAttribute('data-theme', next);
  try {
    applyDocumentTheme(next);
  } catch (_) {}
}

function applyPayload(payload) {
  if (!payload || typeof payload !== 'object') return;
  if (Array.isArray(payload.archive)) {
    state.archive = payload.archive;
  }
  if (payload.selected_date) {
    state.selectedDate = payload.selected_date;
  }
  if (payload.edition !== undefined) {
    state.edition = payload.edition;
    if (payload.edition && payload.edition.date) {
      state.selectedDate = payload.edition.date;
    }
  }
  if (payload.user_marks) {
    state.readIds = new Set(payload.user_marks.read_ids || []);
    state.savedIds = new Set(payload.user_marks.saved_ids || []);
  }
  state.loading = false;
  renderApp();
}

async function callServer(toolName, args = {}) {
  if (!mcpApp) return null;
  const res = await mcpApp.callServerTool({
    name: toolName,
    arguments: args,
  });
  return res?.structuredContent || null;
}

async function selectEditionDate(dateStr) {
  if (!dateStr || state.regenerating) return;
  state.selectedDate = dateStr;
  state.sourceFilter = 'ALL';
  state.activeItemId = null;
  state.readerArticle = null;
  state.mobileRailOpen = false;
  state.loading = true;
  renderApp();
  try {
    const data = await callServer('app_get_dashboard', { date: dateStr });
    if (data) applyPayload(data);
  } catch (err) {
    state.loading = false;
    showToast('读取往期失败：' + (err?.message || '请稍后重试'));
    renderApp();
  }
}

async function regenerateCurrent() {
  if (state.regenerating) return;
  state.regenerating = true;
  renderApp();
  showToast('正在重新扫描四路信源并计算相关度…');
  try {
    const data = await callServer('app_regenerate_edition', {
      date: state.selectedDate || undefined,
    });
    state.regenerating = false;
    if (data) {
      applyPayload(data);
      showToast(`已刷新本期（共 ${data?.edition?.total_count || 0} 条精选信号）`);
    } else {
      renderApp();
    }
  } catch (err) {
    state.regenerating = false;
    showToast('重新生成未完成：' + (err?.message || '请检查服务状态'));
    renderApp();
  }
}

async function markItem(itemId, kind, explicitValue = undefined) {
  const targetSet = kind === 'saved' ? state.savedIds : state.readIds;
  const nextVal = explicitValue !== undefined ? explicitValue : !targetSet.has(itemId);
  if (nextVal) targetSet.add(itemId);
  else targetSet.delete(itemId);
  renderApp();

  if (!mcpApp) return;
  try {
    const data = await callServer('app_toggle_mark', {
      item_id: itemId,
      kind,
      value: nextVal,
    });
    if (data?.user_marks) {
      state.readIds = new Set(data.user_marks.read_ids || []);
      state.savedIds = new Set(data.user_marks.saved_ids || []);
      renderApp();
    }
  } catch (_) {}
}

async function openExternalOrObsidian(url, itemId = null) {
  if (!url) return;
  if (itemId && !state.readIds.has(itemId)) {
    markItem(itemId, 'read', true);
  }

  if (url.startsWith('obsidian://')) {
    if (mcpApp) {
      try {
        await callServer('app_open_target', { target_url: url });
        showToast('正在唤起本地 Obsidian 打开对应笔记…');
        return;
      } catch (_) {}
    }
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }

  if (mcpApp) {
    try {
      const res = await mcpApp.openLink({ url });
      if (!res?.isError) return;
    } catch (_) {}
    try {
      await callServer('app_open_target', { target_url: url });
      return;
    } catch (_) {}
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

// ---------------------------------------------------------------------------
// 客户端内嵌自适应阅读器核心逻辑
// ---------------------------------------------------------------------------

async function openInReader(itemId, forceRefresh = false) {
  if (!itemId) return;
  const seq = ++readerReqSeq;
  state.activeItemId = itemId;
  state.mobileRailOpen = false;

  if (!state.readIds.has(itemId)) {
    markItem(itemId, 'read', true);
  }

  const cacheKey = `${state.selectedDate}:${itemId}`;
  if (!forceRefresh && articleMemCache.has(cacheKey)) {
    state.readerArticle = articleMemCache.get(cacheKey);
    state.readerLoading = false;
    renderApp();
    scrollReaderToTop();
    return;
  }

  state.readerLoading = true;
  state.readerArticle = null;
  renderApp();

  try {
    const data = await callServer('app_read_article', {
      item_id: itemId,
      date: state.selectedDate || undefined,
      force_refresh: Boolean(forceRefresh),
    });
    if (seq !== readerReqSeq) return;
    state.readerLoading = false;
    if (data && data.ok) {
      articleMemCache.set(cacheKey, data);
      state.readerArticle = data;
    } else {
      const fallbackItem = (state.edition?.items || []).find((x) => x.id === itemId);
      state.readerArticle = {
        ok: true,
        item_id: itemId,
        style_kind: 'external_only',
        style_label: '精选摘要卡片',
        title: fallbackItem?.title || '未获取到正文',
        author: fallbackItem?.source_badge || '',
        published_at: '',
        original_html: `<div class="fallback-snapshot"><p>${escapeHtml(fallbackItem?.summary || '')}</p></div>`,
        clean_html: `<div class="fallback-snapshot"><p>${escapeHtml(fallbackItem?.summary || '')}</p></div>`,
        toc: [],
        lazy_images: [],
        source_url: fallbackItem?.url || '',
        obsidian_url: fallbackItem?.obsidian_url || '',
        why_me: fallbackItem?.why_me || '',
      };
    }
    renderApp();
    scrollReaderToTop();
  } catch (err) {
    if (seq !== readerReqSeq) return;
    state.readerLoading = false;
    showToast('正文加载未完成，可点右上角在浏览器打开');
    renderApp();
  }
}

function closeReader() {
  readerReqSeq++;
  state.activeItemId = null;
  state.readerArticle = null;
  state.readerLoading = false;
  state.readerExpanded = false;
  renderApp();
}

function stepReaderArticle(delta) {
  const list = getFilteredItems();
  if (!list.length || !state.activeItemId) return;
  const idx = list.findIndex((x) => x.id === state.activeItemId);
  const nextIdx = idx + delta;
  if (nextIdx >= 0 && nextIdx < list.length) {
    const nextItem = list[nextIdx];
    openInReader(nextItem.id);
    // 让左侧对应卡片平滑滚入视野
    requestAnimationFrame(() => {
      const cardEl = document.querySelector(`.feed-card[data-item-id="${CSS.escape(nextItem.id)}"]`);
      if (cardEl) cardEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }
}

function scrollReaderToTop() {
  const scroller = document.getElementById('reader-scroll-box');
  if (scroller) scroller.scrollTop = 0;
}

function buildShadowStyles(styleKind, isCleanMode, isDarkTheme) {
  // 暖纸净读模式（明暗自适应、统一衬线标题与清爽段落节奏）
  if (isCleanMode) {
    const bg = isDarkTheme ? '#191d1f' : '#ffffff';
    const ink = isDarkTheme ? '#eae9e4' : '#181c1d';
    const inkSub = isDarkTheme ? '#b7bec0' : '#374042';
    const line = isDarkTheme ? '#2c3437' : '#e5e3db';
    const accent = isDarkTheme ? '#47bcc9' : '#176b75';
    const codeBg = isDarkTheme ? '#111416' : '#f4f3ee';

    return `
      :host { display: block; }
      .shadow-sheet {
        background: ${bg};
        color: ${ink};
        border: 1px solid ${line};
        border-radius: 14px;
        padding: 30px 34px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif;
        font-size: 16px;
        line-height: 1.85;
        word-break: break-word;
      }
      h1, h2, h3, h4 {
        font-family: "Songti SC", "STSong", "Noto Serif CJK SC", Georgia, serif;
        color: ${ink};
        line-height: 1.4;
        margin: 1.6em 0 0.65em;
      }
      h2 { font-size: 20px; border-bottom: 1px solid ${line}; padding-bottom: 6px; }
      h3 { font-size: 17.5px; }
      p, .clean-block { margin: 0 0 1.05em; color: ${inkSub}; }
      .clean-block:empty { display: none; }
      strong, b { color: ${ink}; font-weight: 650; }
      a { color: ${accent}; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
      blockquote, .obs-callout {
        margin: 1.2em 0;
        padding: 12px 16px;
        border-left: 3px solid ${accent};
        background: ${codeBg};
        border-radius: 0 8px 8px 0;
        color: ${inkSub};
      }
      .callout-title { font-weight: 700; color: ${accent}; margin-bottom: 4px; }
      ul, ol { margin: 0.8em 0 1.2em; padding-left: 1.5em; color: ${inkSub}; }
      li { margin-bottom: 0.45em; }
      figure, .clean-figure, .md-figure { margin: 1.3em 0; text-align: center; }
      img { max-width: 100% !important; height: auto !important; border-radius: 8px; }
      pre {
        background: ${codeBg};
        border: 1px solid ${line};
        border-radius: 8px;
        padding: 13px 15px;
        overflow-x: auto;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 13px;
        line-height: 1.6;
      }
      code {
        background: ${codeBg};
        padding: 2px 5px;
        border-radius: 4px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 0.9em;
      }
      pre code { background: transparent; padding: 0; }
      .code-lang { font-size: 11px; color: ${accent}; font-family: monospace; margin-bottom: 4px; }
      .table-scroll { overflow-x: auto; margin: 1.2em 0; }
      table { width: 100%; border-collapse: collapse; font-size: 14px; }
      th, td { border: 1px solid ${line}; padding: 8px 11px; text-align: left; }
      th { background: ${codeBg}; font-weight: 600; }
      .wiki-chip {
        display: inline-block;
        background: ${codeBg};
        color: ${accent};
        padding: 1px 6px;
        border-radius: 4px;
        font-size: 0.9em;
      }
      hr { border: none; border-top: 1px solid ${line}; margin: 1.8em 0; }
      .fallback-snapshot { padding: 8px 0; }
      .fallback-notice {
        padding: 10px 14px;
        border-radius: 8px;
        background: ${codeBg};
        color: ${inkSub};
        font-size: 13.5px;
        margin-bottom: 16px;
      }
    `;
  }

  // 原版排版模式：按来源特征匹配原生视觉容器
  if (styleKind === 'wechat') {
    // 微信公众号原版样式基于浅色画布编写内联色值，采用仿真微信白纸画卷承载以保证 100% 色彩还原不反色
    const frameBorder = isDarkTheme ? '#2c3437' : '#e6e4dc';
    return `
      :host { display: block; }
      .shadow-sheet {
        background: #ffffff;
        color: #191919;
        border: 1px solid ${frameBorder};
        border-radius: 14px;
        padding: 32px 34px;
        font-family: -apple-system-font, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", Arial, sans-serif;
        font-size: 16px;
        line-height: 1.75;
        letter-spacing: 0.034em;
        word-wrap: break-word;
        overflow-wrap: break-word;
      }
      .origin-article-root p { margin-top: 0; margin-bottom: 1em; min-height: 1em; }
      .origin-article-root img {
        max-width: 100% !important;
        height: auto !important;
        display: block;
        margin: 12px auto;
        border-radius: 4px;
      }
      .origin-article-root svg { max-width: 100% !important; height: auto; }
      .origin-article-root section, .origin-article-root div { max-width: 100% !important; box-sizing: border-box !important; }
      .origin-article-root table { max-width: 100% !important; border-collapse: collapse; }
      .origin-article-root pre { overflow-x: auto; background: #f6f8fa; padding: 12px; border-radius: 6px; font-size: 13px; }
      .origin-article-root blockquote {
        margin: 1em 0;
        padding-left: 12px;
        border-left: 3px solid #d0d7de;
        color: #57606a;
      }
      .origin-article-root a { color: #576b95; text-decoration: none; cursor: pointer; }
      .origin-article-root a:hover { text-decoration: underline; }
    `;
  }

  // Obsidian 本地笔记原稿风 / GitHub Gist 技术文档风 / 科技媒体专栏风
  const bg = isDarkTheme ? '#181c1e' : '#ffffff';
  const ink = isDarkTheme ? '#ecebe6' : '#1b1f23';
  const ink2 = isDarkTheme ? '#bdc4c6' : '#353c40';
  const line = isDarkTheme ? '#2b3236' : '#e4e2da';
  const well = isDarkTheme ? '#111416' : '#f6f6f2';
  const accent = isDarkTheme ? '#4cc2d0' : '#176b75';
  const calloutBg = isDarkTheme ? '#172b2f' : '#eef6f7';

  return `
    :host { display: block; }
    .shadow-sheet {
      background: ${bg};
      color: ${ink};
      border: 1px solid ${line};
      border-radius: 14px;
      padding: 28px 32px;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif;
      font-size: 15.5px;
      line-height: 1.78;
      word-break: break-word;
    }
    h1, h2, h3, h4 { color: ${ink}; line-height: 1.38; margin: 1.5em 0 0.6em; font-weight: 700; }
    h2 { font-size: 19px; padding-bottom: 6px; border-bottom: 1px solid ${line}; }
    h3 { font-size: 16.5px; color: ${accent}; }
    p { margin: 0 0 1em; color: ${ink2}; }
    strong, b { color: ${ink}; font-weight: 650; }
    a { color: ${accent}; text-decoration: none; border-bottom: 1px solid currentColor; cursor: pointer; }
    ul, ol { margin: 0.6em 0 1.15em; padding-left: 1.45em; color: ${ink2}; }
    li { margin-bottom: 0.42em; }
    blockquote {
      margin: 1.1em 0;
      padding: 10px 15px;
      border-left: 3px solid ${accent};
      background: ${well};
      border-radius: 0 8px 8px 0;
      color: ${ink2};
    }
    .obs-callout {
      margin: 1.15em 0;
      padding: 12px 16px;
      border-left: 3.5px solid ${accent};
      background: ${calloutBg};
      border-radius: 8px;
    }
    .callout-title { font-weight: 700; font-size: 13.5px; color: ${accent}; margin-bottom: 5px; }
    .callout-body { font-size: 14px; color: ${ink2}; }
    .wiki-chip {
      display: inline-block;
      background: ${calloutBg};
      color: ${accent};
      padding: 1px 7px;
      border-radius: 5px;
      font-size: 13px;
      font-weight: 500;
    }
    .code-block-wrap {
      margin: 1.15em 0;
      border: 1px solid ${line};
      border-radius: 9px;
      overflow: hidden;
      background: ${well};
    }
    .code-lang {
      padding: 5px 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11.5px;
      font-weight: 600;
      color: ${accent};
      border-bottom: 1px solid ${line};
    }
    pre {
      margin: 0;
      padding: 13px 15px;
      overflow-x: auto;
      background: ${well};
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 13px;
      line-height: 1.6;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.88em;
      background: ${well};
      padding: 2px 5px;
      border-radius: 4px;
    }
    pre code { background: transparent; padding: 0; }
    .table-scroll { overflow-x: auto; margin: 1.15em 0; }
    table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
    th, td { border: 1px solid ${line}; padding: 7px 10px; text-align: left; }
    th { background: ${well}; font-weight: 650; color: ${ink}; }
    figure, .md-figure { margin: 1.2em 0; text-align: center; }
    img { max-width: 100% !important; height: auto !important; border-radius: 8px; border: 1px solid ${line}; }
    .md-missing-img { color: ${ink2}; font-size: 12.5px; font-style: italic; }
    hr { border: none; border-top: 1px solid ${line}; margin: 1.6em 0; }
    .fallback-snapshot { padding: 4px 0; }
    .fallback-notice {
      padding: 11px 14px;
      border-radius: 8px;
      background: ${calloutBg};
      color: ${ink};
      font-size: 13.5px;
      margin-bottom: 14px;
    }
    .snapshot-why {
      margin-top: 12px;
      padding: 10px 14px;
      background: ${well};
      border-radius: 8px;
      font-size: 13.5px;
    }
  `;
}

function mountReaderShadowDom() {
  const host = document.getElementById('reader-shadow-host');
  const art = state.readerArticle;
  if (!host || !art) return;

  const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const isClean = state.readerStyleMode === 'CLEAN';
  const htmlBody = isClean ? (art.clean_html || art.original_html) : (art.original_html || art.clean_html);
  const cssText = buildShadowStyles(art.style_kind, isClean, state.theme === 'dark');

  shadow.innerHTML = `
    <style>${cssText}</style>
    <div class="shadow-sheet">${htmlBody || ''}</div>
  `;

  // 拦截正文内部超链接，走客户端安全外跳
  shadow.querySelectorAll('a[href]').forEach((aEl) => {
    aEl.addEventListener('click', (ev) => {
      ev.preventDefault();
      const href = aEl.getAttribute('href');
      if (href) openExternalOrObsidian(href, art.item_id);
    });
  });

  // 超过 8 张配图的长图文，按序异步补齐剩余懒加载图片
  const lazyList = Array.isArray(art.lazy_images) ? art.lazy_images : [];
  if (lazyList.length > 0 && mcpApp) {
    (async () => {
      for (const entry of lazyList) {
        if (!state.readerArticle || state.readerArticle.item_id !== art.item_id) break;
        const imgNode = shadow.querySelector(`img[data-lazy-idx="${entry.idx}"]`);
        if (!imgNode) continue;
        try {
          const res = await callServer('app_fetch_image', { image_url: entry.url });
          if (res?.ok && res.data_uri) {
            imgNode.setAttribute('src', res.data_uri);
            imgNode.classList.remove('lazy-pending');
          }
        } catch (_) {}
      }
    })();
  }
}

function jumpToShadowHeading(secId) {
  const host = document.getElementById('reader-shadow-host');
  if (!host?.shadowRoot) return;
  const target = host.shadowRoot.getElementById(secId);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

async function attachItemToChat(item) {
  if (!mcpApp || !state.canAttachContext) return;
  const md = [
    `【每日新知引用】${item.title}`,
    `- 来源：${item.source_badge}（相关度 ${item.relevance_tier}·${item.relevance_score}）`,
    `- 摘要：${item.summary}`,
    `- 与我何干：${item.why_me || ''}`,
    `- 链接：${item.url}`,
  ].join('\n');
  try {
    await mcpApp.updateModelContext({
      content: [{ type: 'text', text: md }],
    });
    showToast('已附入当前对话输入框上方');
  } catch (_) {
    showToast('当前视图不支持附入对话');
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractDomainLabel(url) {
  if (!url) return '';
  if (url.startsWith('obsidian://')) return 'Obsidian 本地库';
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^www\./, '');
    if (h === 'mp.weixin.qq.com') return '微信公众号原文';
    if (h === 'scys.com') return 'scys.com 生财原帖';
    if (h === 'biji.com') return 'biji.com 得到原笔记';
    if (h === 'x.com' || h === 'twitter.com') return 'x.com 原帖';
    return h;
  } catch (_) {
    return '原文链接';
  }
}

function getFilteredItems() {
  const items = state.edition?.items || [];
  const q = state.searchQuery.trim().toLowerCase();
  return items.filter((it) => {
    if (state.sourceFilter === 'TIER_S' && it.relevance_tier !== 'S') return false;
    if (state.sourceFilter === 'UNREAD' && state.readIds.has(it.id)) return false;
    if (state.sourceFilter === 'SAVED' && !state.savedIds.has(it.id)) return false;
    if (
      !['ALL', 'TIER_S', 'UNREAD', 'SAVED'].includes(state.sourceFilter) &&
      it.source_group !== state.sourceFilter
    ) {
      return false;
    }
    if (state.trackFilter !== 'ALL' && it.track !== state.trackFilter) {
      return false;
    }
    if (q) {
      const hay = `${it.title || ''} ${it.summary || ''} ${it.why_me || ''} ${it.source_badge || ''} ${it.author || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderCardHtml(it, rankIndex) {
  const isRead = state.readIds.has(it.id);
  const isSaved = state.savedIds.has(it.id);
  const isActive = state.activeItemId === it.id;
  const tier = it.relevance_tier || 'A';
  const score = it.relevance_score || 75;
  const webUrl = it.web_url || (it.url && !it.url.startsWith('obsidian://') ? it.url : '');
  const domainLabel = extractDomainLabel(webUrl || it.url);
  const related = Array.isArray(it.related_sources) ? it.related_sources : [];

  return `
    <article class="feed-card ${isRead ? 'is-read' : ''} ${isActive ? 'is-active-reading' : ''}" data-item-id="${escapeHtml(it.id)}">
      <div class="card-meta">
        <div class="meta-left">
          <span class="tier-badge tier-${escapeHtml(tier.toLowerCase())}" title="个人相关度评分 ${score}/100">
            ${escapeHtml(tier)} · ${score}
          </span>
          <span class="source-pill">${escapeHtml(it.source_badge || it.source_group)}</span>
          <span class="track-pill">${escapeHtml(it.track || 'AI动态')}</span>
          ${isRead ? '<span class="read-pill">已读</span>' : ''}
        </div>
        <div class="meta-right">
          <span class="read-time">${it.read_minutes || 4} 分钟</span>
          <button type="button" class="icon-btn ${isSaved ? 'is-saved' : ''}" data-action="toggle-save" data-id="${escapeHtml(it.id)}" title="${isSaved ? '取消收藏' : '加入收藏'}">
            ${isSaved ? '★ 已藏' : '☆ 收藏'}
          </button>
          ${state.canAttachContext ? `<button type="button" class="icon-btn" data-action="attach" data-id="${escapeHtml(it.id)}" title="作为上下文附入当前对话">+ 对话</button>` : ''}
        </div>
      </div>

      <h3 class="card-title">
        <a href="#read-${escapeHtml(it.id)}" data-action="open-reader" data-id="${escapeHtml(it.id)}">
          <span class="rank-num">${String(rankIndex).padStart(2, '0')}</span>${escapeHtml(it.title)}
        </a>
      </h3>

      <p class="card-summary">${escapeHtml(it.summary)}</p>

      ${it.why_me ? `
        <div class="why-me-box">
          <span class="why-label">与我何干</span>
          <span class="why-text">${escapeHtml(it.why_me)}</span>
        </div>
      ` : ''}

      <div class="card-footer">
        <div class="jump-actions">
          <button type="button" class="jump-link inline-read-btn" data-action="open-reader" data-id="${escapeHtml(it.id)}">
            📖 客户端内精读
          </button>
          ${webUrl ? `
            <button type="button" class="jump-link primary-jump" data-action="open-link" data-url="${escapeHtml(webUrl)}" data-id="${escapeHtml(it.id)}">
              ↗ 原网页 <span class="jump-domain">(${escapeHtml(domainLabel)})</span>
            </button>
          ` : ''}
          ${it.obsidian_url ? `
            <button type="button" class="jump-link obsidian-jump" data-action="open-link" data-url="${escapeHtml(it.obsidian_url)}" data-id="${escapeHtml(it.id)}">
              ◈ 在 Obsidian 打开
            </button>
          ` : ''}
          <button type="button" class="jump-link subtle-toggle" data-action="toggle-read" data-id="${escapeHtml(it.id)}">
            ${isRead ? '标为未读' : '标为已读'}
          </button>
        </div>

        ${related.length > 0 ? `
          <div class="cluster-row">
            <span class="cluster-label">同事件交叉信源：</span>
            ${related.map((r) => `
              <button type="button" class="cluster-chip" data-action="open-link" data-url="${escapeHtml(r.url)}" data-id="${escapeHtml(it.id)}" title="${escapeHtml(r.title)}">
                ↗ ${escapeHtml(r.source_badge)}
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>
    </article>
  `;
}

function renderStreamHtml(filteredItems) {
  if (state.loading) {
    return `<div class="empty-box"><div class="spinner"></div><p>正在加载《每日新知》内参流…</p></div>`;
  }
  if (!state.edition) {
    return `
      <div class="empty-box">
        <p>尚未生成今日刊次。</p>
        <button type="button" class="regen-btn" data-action="regenerate">立即扫描四路信源成刊</button>
      </div>
    `;
  }
  if (filteredItems.length === 0) {
    return `
      <div class="empty-box">
        <p>当前筛选条件下没有匹配的条目。</p>
        <button type="button" class="jump-link primary-jump" data-action="reset-filters">清除筛选查看全部 (${state.edition.total_count || 0} 篇)</button>
      </div>
    `;
  }

  if (state.viewMode === 'RANKED') {
    return `<div class="cards-stack">${filteredItems.map((it, idx) => renderCardHtml(it, idx + 1)).join('')}</div>`;
  }

  const trackOrder = Array.isArray(state.edition?.track_names) && state.edition.track_names.length
    ? state.edition.track_names
    : [...new Set((state.edition?.items || []).map((x) => x.track || '行业动态'))];
  const groups = new Map();
  for (const t of trackOrder) groups.set(t, []);
  for (const it of filteredItems) {
    const key = groups.has(it.track) ? it.track : (trackOrder[trackOrder.length - 1] || '行业动态');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(it);
  }

  let globalIdx = 1;
  const sections = [];
  for (const [trackName, arr] of groups.entries()) {
    if (!arr.length) continue;
    sections.push(`
      <section class="track-section">
        <div class="section-heading">
          <h2>${escapeHtml(trackName)}</h2>
          <span class="section-count">${arr.length} 篇</span>
        </div>
        <div class="cards-stack">
          ${arr.map((it) => renderCardHtml(it, globalIdx++)).join('')}
        </div>
      </section>
    `);
  }
  return sections.join('');
}

function renderReaderPaneHtml(filteredItems) {
  if (!state.activeItemId) return '';

  const curIdx = filteredItems.findIndex((x) => x.id === state.activeItemId);
  const hasPrev = curIdx > 0;
  const hasNext = curIdx >= 0 && curIdx < filteredItems.length - 1;
  const isSaved = state.savedIds.has(state.activeItemId);
  const art = state.readerArticle;
  const toc = Array.isArray(art?.toc) ? art.toc : [];
  const extUrl = art?.source_url && !art.source_url.startsWith('obsidian://') ? art.source_url : '';

  return `
    <aside class="reader-pane">
      <div class="reader-topbar">
        <div class="reader-bar-left">
          <button type="button" class="reader-nav-btn" data-action="close-reader" title="关闭阅读抽屉 (Esc)">
            ✕ 收起
          </button>
          <button type="button" class="reader-nav-btn" data-action="toggle-expand" title="切换分屏或全宽专注模式">
            ${state.readerExpanded ? '⤡ 恢复分屏' : '⤢ 拉满全宽'}
          </button>
          <button type="button" class="reader-nav-btn" data-action="reader-prev" ${hasPrev ? '' : 'disabled'} title="上一篇">
            ↑ 上一篇
          </button>
          <button type="button" class="reader-nav-btn" data-action="reader-next" ${hasNext ? '' : 'disabled'} title="下一篇">
            ↓ 下一篇
          </button>
          ${art?.style_label ? `<span class="style-skin-badge">${escapeHtml(art.style_label)}</span>` : ''}
        </div>

        <div class="reader-bar-right">
          <div class="mode-switch" title="切换原版富文本排版与暖纸净读排版">
            <button type="button" class="mode-btn ${state.readerStyleMode === 'ORIGIN' ? 'active' : ''}" data-action="set-reader-style" data-value="ORIGIN">
              原版排版
            </button>
            <button type="button" class="mode-btn ${state.readerStyleMode === 'CLEAN' ? 'active' : ''}" data-action="set-reader-style" data-value="CLEAN">
              暖纸净读
            </button>
          </div>

          <button type="button" class="reader-nav-btn ${isSaved ? 'is-saved' : ''}" data-action="toggle-save" data-id="${escapeHtml(state.activeItemId)}">
            ${isSaved ? '★ 已藏' : '☆ 收藏'}
          </button>
          ${art?.obsidian_url ? `
            <button type="button" class="reader-nav-btn" data-action="open-link" data-url="${escapeHtml(art.obsidian_url)}" data-id="${escapeHtml(state.activeItemId)}">
              ◈ Obsidian
            </button>
          ` : ''}
          ${extUrl ? `
            <button type="button" class="reader-nav-btn" data-action="open-link" data-url="${escapeHtml(extUrl)}" data-id="${escapeHtml(state.activeItemId)}">
              ↗ 浏览器打开
            </button>
          ` : ''}
        </div>
      </div>

      <div id="reader-scroll-box" class="reader-scroll">
        <div class="reader-container">
          ${state.readerLoading ? `
            <div class="empty-box">
              <div class="spinner"></div>
              <p>正在拉取原文排版与高清配图…</p>
            </div>
          ` : art ? `
            <header class="reader-doc-header">
              <h1 class="reader-doc-title">${escapeHtml(art.title)}</h1>
              <div class="reader-doc-byline">
                ${art.relevance_tier ? `<span class="tier-badge tier-${escapeHtml(art.relevance_tier.toLowerCase())}">${escapeHtml(art.relevance_tier)} · ${art.relevance_score || ''}</span>` : ''}
                ${art.author ? `<span>作者 / 来源：<strong>${escapeHtml(art.author)}</strong></span>` : ''}
                ${art.published_at ? `<span>发布：${escapeHtml(art.published_at)}</span>` : ''}
              </div>
              ${art.why_me ? `
                <div class="reader-why-banner">
                  <strong>与我何干：</strong>${escapeHtml(art.why_me)}
                </div>
              ` : ''}
            </header>

            ${toc.length >= 2 ? `
              <nav class="reader-toc-bar">
                <span class="toc-label">章节速跳：</span>
                ${toc.slice(0, 10).map((sec) => `
                  <button type="button" class="toc-chip" data-action="jump-toc" data-sec="${escapeHtml(sec.id)}">
                    ${escapeHtml(sec.text)}
                  </button>
                `).join('')}
              </nav>
            ` : ''}

            <div id="reader-shadow-host"></div>
          ` : ''}
        </div>
      </div>
    </aside>
  `;
}

function renderToast() {
  const el = document.getElementById('toast-root');
  if (!el) return;
  el.innerHTML = state.toastMsg ? `<div class="toast-pill">${escapeHtml(state.toastMsg)}</div>` : '';
}

function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;

  // 记录主列表滚动条位置以便局部切换时不跳动
  const prevMainStage = root.querySelector('.main-stage');
  const prevMainScroll = prevMainStage ? prevMainStage.scrollTop : 0;

  const ed = state.edition;
  const counts = ed?.counts || { '全网与X': 0 };
  const countEntries = Object.entries(counts);
  const brandTitle = ed?.brand_title || '每日新知';
  const brandSub = ed?.brand_subtitle || '本地知识库 · 全网热讯 · 个人内参';
  const mastheadKicker = ed?.masthead_kicker || '个人 AI 与行业实操内参';
  const trackNames = Array.isArray(ed?.track_names) && ed.track_names.length
    ? ed.track_names
    : ['Skill与智能体', '商业变现与落地', '内容创作与知识库', '前沿模型与行业'];
  const allItems = ed?.items || [];
  const sCount = allItems.filter((x) => x.relevance_tier === 'S').length;
  const savedInEdition = allItems.filter((x) => state.savedIds.has(x.id)).length;
  const unreadCount = allItems.filter((x) => !state.readIds.has(x.id)).length;
  const filtered = getFilteredItems();

  const diag = ed?.diagnostics || {};
  const imaOk = !diag.ima_chaos || diag.ima_chaos.status === 'ok';
  const hasReader = Boolean(state.activeItemId);

  const shellClasses = [
    'workspace-shell',
    state.mobileRailOpen ? 'rail-open' : '',
    hasReader ? 'has-reader' : '',
    hasReader && state.readerExpanded ? 'reader-expanded' : '',
  ].filter(Boolean).join(' ');

  root.innerHTML = `
    <div class="${shellClasses}">
      <aside class="left-rail">
        <div class="rail-brand">
          <div class="brand-title-row">
            <span class="brand-dot"></span>
            <span class="brand-name">${escapeHtml(brandTitle)}</span>
          </div>
          <div class="brand-sub">${escapeHtml(brandSub)}</div>
        </div>

        <div class="rail-quick">
          <button type="button" class="quick-item ${state.sourceFilter === 'ALL' ? 'active' : ''}" data-action="set-source" data-value="ALL">
            <span>今日全部精选</span>
            <span class="quick-num">${ed?.total_count || 0}</span>
          </button>
          <button type="button" class="quick-item ${state.sourceFilter === 'TIER_S' ? 'active' : ''}" data-action="set-source" data-value="TIER_S">
            <span>S 级强相关必看</span>
            <span class="quick-num accent-num">${sCount}</span>
          </button>
          <button type="button" class="quick-item ${state.sourceFilter === 'SAVED' ? 'active' : ''}" data-action="set-source" data-value="SAVED">
            <span>★ 本期收藏</span>
            <span class="quick-num">${savedInEdition}</span>
          </button>
        </div>

        <div class="rail-section-label">往期归档</div>
        <div class="archive-list">
          ${state.archive.length === 0 ? `<div class="archive-empty">暂无归档记录</div>` : state.archive.map((row) => `
            <button type="button" class="archive-item ${row.date === state.selectedDate ? 'active' : ''}" data-action="select-date" data-date="${escapeHtml(row.date)}">
              <div class="archive-date-row">
                <span class="archive-md">${escapeHtml(row.short_date)}</span>
                <span class="archive-wk">${escapeHtml(row.weekday)}</span>
                <span class="archive-issue">#${row.issue_number}</span>
              </div>
              <div class="archive-stat">
                ${row.total_count} 篇 · 约 ${row.total_minutes} 分钟
              </div>
            </button>
          `).join('')}
        </div>

        <div class="rail-footer">
          <div class="footer-status-title">信源通道状态</div>
          <div class="status-grid">
            ${countEntries.map(([gName]) => `<span class="status-chip ok">● ${escapeHtml(gName)}</span>`).join('')}
          </div>
          <div class="footer-meta">
            ${escapeHtml(ed?.curation_mode || '个人相关度权重')} · 每天 ${escapeHtml(ed?.schedule_time || '11:00')} 自动出刊
          </div>
        </div>
      </aside>

      <main class="main-stage">
        <div class="stage-inner">
          <div class="top-notice-bar">
            <div class="notice-left">
              <button type="button" class="mobile-menu-btn" data-action="toggle-rail">☰ 往期</button>
              <span class="notice-copy">点任意标题在右侧直接展开原版正文（每天 11:00 自动扫描四路信源）。</span>
            </div>
            <div class="notice-actions">
              <button type="button" class="ghost-btn" data-action="toggle-theme" title="切换暖纸浅色 / 深墨暗色">
                ${state.theme === 'dark' ? '☀ 暖纸' : '☾ 深色'}
              </button>
              <button type="button" class="regen-btn ${state.regenerating ? 'is-busy' : ''}" data-action="regenerate" ${state.regenerating ? 'disabled' : ''}>
                ${state.regenerating ? '↻ 扫描中…' : '↻ 重新生成'}
              </button>
            </div>
          </div>

          ${ed ? `
            <header class="masthead">
              <div class="issue-kicker">第 ${ed.issue_number || 1} 期 · ${escapeHtml(mastheadKicker)}</div>
              <h1 class="display-date">${escapeHtml(ed.display_date || ed.date)}</h1>
              <div class="masthead-stats">
                ${countEntries.map(([gName, cnt]) => `<span>${escapeHtml(gName)} ${cnt}</span><span class="dot">·</span>`).join('')}
                <span>共 ${ed.total_count || 0} 篇（约 ${ed.total_minutes || 0} 分钟）</span>
              </div>
            </header>

            <section class="lead-digest">
              <div class="digest-kicker">今日综述 · 核心信号</div>
              <p class="digest-body">${escapeHtml(ed.lead_summary || '')}</p>
            </section>

            <section class="toolbar">
              <div class="filter-tabs">
                ${[
                  ['ALL', `全部 (${ed.total_count || 0})`],
                  ['TIER_S', `S级 (${sCount})`],
                  ...countEntries.map(([gName, cnt]) => [gName, `${gName} (${cnt})`]),
                  ['UNREAD', `未读 (${unreadCount})`],
                ].map(([val, label]) => `
                  <button type="button" class="tab-chip ${state.sourceFilter === val ? 'active' : ''}" data-action="set-source" data-value="${escapeHtml(val)}">
                    ${escapeHtml(label)}
                  </button>
                `).join('')}
              </div>

              <div class="toolbar-second-row">
                <div class="track-chips">
                  ${[
                    ['ALL', '全部方向'],
                    ...trackNames.map((t) => [t, t]),
                  ].map(([val, label]) => `
                    <button type="button" class="sub-chip ${state.trackFilter === val ? 'active' : ''}" data-action="set-track" data-value="${escapeHtml(val)}">
                      ${escapeHtml(label)}
                    </button>
                  `).join('')}
                </div>

                <div class="right-controls">
                  <div class="search-wrap">
                    <input id="search-input" type="search" placeholder="搜标题、摘要、与我何干…" value="${escapeHtml(state.searchQuery)}" />
                  </div>
                  <div class="mode-switch">
                    <button type="button" class="mode-btn ${state.viewMode === 'RANKED' ? 'active' : ''}" data-action="set-view" data-value="RANKED">相关度榜</button>
                    <button type="button" class="mode-btn ${state.viewMode === 'GROUPED' ? 'active' : ''}" data-action="set-view" data-value="GROUPED">按板块</button>
                  </div>
                </div>
              </div>
            </section>
          ` : ''}

          <section class="stream-container">
            ${renderStreamHtml(filtered)}
          </section>
        </div>
      </main>

      ${renderReaderPaneHtml(filtered)}
    </div>
  `;

  const nextMainStage = root.querySelector('.main-stage');
  if (nextMainStage && prevMainScroll > 0) {
    nextMainStage.scrollTop = prevMainScroll;
  }

  if (hasReader && state.readerArticle && !state.readerLoading) {
    mountReaderShadowDom();
  }

  const searchEl = document.getElementById('search-input');
  if (searchEl) {
    searchEl.addEventListener('input', (ev) => {
      const pos = ev.target.selectionStart;
      state.searchQuery = ev.target.value;
      renderApp();
      const nextInput = document.getElementById('search-input');
      if (nextInput) {
        nextInput.focus();
        try { nextInput.setSelectionRange(pos, pos); } catch (_) {}
      }
    });
  }
}

document.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.getAttribute('data-action');

  if (action === 'open-reader') {
    ev.preventDefault();
    openInReader(btn.getAttribute('data-id'));
  } else if (action === 'close-reader') {
    closeReader();
  } else if (action === 'toggle-expand') {
    state.readerExpanded = !state.readerExpanded;
    renderApp();
  } else if (action === 'reader-prev') {
    stepReaderArticle(-1);
  } else if (action === 'reader-next') {
    stepReaderArticle(1);
  } else if (action === 'set-reader-style') {
    state.readerStyleMode = btn.getAttribute('data-value') || 'ORIGIN';
    renderApp();
  } else if (action === 'jump-toc') {
    jumpToShadowHeading(btn.getAttribute('data-sec'));
  } else if (action === 'open-link') {
    ev.preventDefault();
    openExternalOrObsidian(btn.getAttribute('data-url'), btn.getAttribute('data-id'));
  } else if (action === 'select-date') {
    selectEditionDate(btn.getAttribute('data-date'));
  } else if (action === 'regenerate') {
    regenerateCurrent();
  } else if (action === 'set-source') {
    state.sourceFilter = btn.getAttribute('data-value') || 'ALL';
    state.mobileRailOpen = false;
    renderApp();
  } else if (action === 'set-track') {
    state.trackFilter = btn.getAttribute('data-value') || 'ALL';
    renderApp();
  } else if (action === 'set-view') {
    state.viewMode = btn.getAttribute('data-value') || 'RANKED';
    renderApp();
  } else if (action === 'reset-filters') {
    state.sourceFilter = 'ALL';
    state.trackFilter = 'ALL';
    state.searchQuery = '';
    renderApp();
  } else if (action === 'toggle-save') {
    markItem(btn.getAttribute('data-id'), 'saved');
  } else if (action === 'toggle-read') {
    markItem(btn.getAttribute('data-id'), 'read');
  } else if (action === 'attach') {
    const id = btn.getAttribute('data-id');
    const item = (state.edition?.items || []).find((x) => x.id === id);
    if (item) attachItemToChat(item);
  } else if (action === 'toggle-theme') {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
    renderApp();
  } else if (action === 'toggle-rail') {
    state.mobileRailOpen = !state.mobileRailOpen;
    renderApp();
  }
});

// 键盘快捷键支持：Esc 关闭抽屉，上下方向键或 J/K 快速切篇（输入框聚焦时不触发）
document.addEventListener('keydown', (ev) => {
  if (!state.activeItemId) return;
  const tag = (ev.target?.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea') return;
  if (ev.key === 'Escape') {
    if (state.readerExpanded) {
      state.readerExpanded = false;
      renderApp();
    } else {
      closeReader();
    }
  } else if (ev.key === 'j') {
    stepReaderArticle(1);
  } else if (ev.key === 'k') {
    stepReaderArticle(-1);
  }
});

async function bootstrap() {
  renderApp();

  if (window.__INITIAL_BRIEF_DATA__ && window.parent === window) {
    applyPayload(window.__INITIAL_BRIEF_DATA__);
    return;
  }

  try {
    const app = new App({ name: '每日新知', version: '1.1.0' }, {}, { autoResize: false });
    mcpApp = app;

    app.ontoolinput = () => {
      state.loading = true;
      renderApp();
    };

    app.ontoolresult = (result) => {
      if (result?.structuredContent) {
        applyPayload(result.structuredContent);
      }
    };

    app.onhostcontextchanged = (ctx) => {
      if (ctx?.theme) {
        setTheme(ctx.theme);
        renderApp();
      }
      if (ctx?.styles?.variables) {
        try { applyHostStyleVariables(ctx.styles.variables); } catch (_) {}
      }
    };

    await app.connect();
    const ctx = app.getHostContext();
    if (ctx?.theme) setTheme(ctx.theme);
    if (ctx?.styles?.variables) {
      try { applyHostStyleVariables(ctx.styles.variables); } catch (_) {}
    }
    const caps = app.getHostCapabilities();
    state.canAttachContext = Boolean(caps?.updateModelContext);

    setTimeout(async () => {
      if (state.loading && !state.edition) {
        try {
          const data = await callServer('app_get_dashboard', {});
          if (data) applyPayload(data);
        } catch (_) {
          state.loading = false;
          renderApp();
        }
      }
    }, 350);
  } catch (_) {
    if (window.__INITIAL_BRIEF_DATA__) {
      applyPayload(window.__INITIAL_BRIEF_DATA__);
    } else {
      state.loading = false;
      renderApp();
    }
  }
}

bootstrap();
