import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const LANG_OPTIONS = [
  ['zh-CN', '简中'],
  ['zh-TW', '繁中'],
  ['ja', '日本語'],
  ['ko', '한국어'],
];

const I18N = {
  'zh-CN': {
    allSelected: '今日全部精选',
    tierSMust: 'S 级强相关必看',
    savedInIssue: '★ 本期收藏',
    archiveLabel: '往期归档',
    archiveEmpty: '暂无归档记录',
    channelStatus: '信源通道状态',
    autoPublishAt: (t) => `每天 ${t} 自动出刊`,
    railBtn: '☰ 往期',
    topNotice: '点任意标题在右侧直接展开正文 · 顶栏可一键切换简/繁/日/韩四语阅读。',
    themeLight: '☀ 暖纸',
    themeDark: '☾ 深色',
    regenBusy: '↻ 扫描中…',
    regenBtn: '↻ 重新生成',
    translating: '正在切换语言…',
    issuePrefix: (n, k) => `第 ${n} 期 · ${k}`,
    issueStats: (cnt, mins) => `共 ${cnt} 篇（约 ${mins} 分钟）`,
    archiveStat: (cnt, mins) => `${cnt} 篇 · 约 ${mins} 分钟`,
    digestKicker: '今日综述 · 核心信号',
    tabAll: (n) => `全部 (${n})`,
    tabTierS: (n) => `S级 (${n})`,
    tabUnread: (n) => `未读 (${n})`,
    allTracks: '全部方向',
    searchPlaceholder: '搜标题、摘要、与我何干…',
    viewRanked: '相关度榜',
    viewGrouped: '按板块',
    sectionCount: (n) => `${n} 篇`,
    scoreTitle: (s) => `个人相关度评分 ${s}/100`,
    readBadge: '已读',
    minutes: (m) => `${m} 分钟`,
    savedBtn: '★ 已藏',
    saveBtn: '☆ 收藏',
    attachBtn: '+ 对话',
    attachTitle: '作为上下文附入当前对话',
    whyLabel: '与我何干',
    readInline: '📖 客户端内精读',
    openWeb: '↗ 原网页',
    openObsidian: '◈ 在 Obsidian 打开',
    markUnread: '标为未读',
    markRead: '标为已读',
    clusterLabel: '同事件交叉信源：',
    loadingStream: '正在加载《每日新知》内参流…',
    emptyEdition: '尚未生成今日刊次。',
    buildNowBtn: '立即扫描信源成刊',
    emptyFilter: '当前筛选条件下没有匹配的条目。',
    clearFilterBtn: (n) => `清除筛选查看全部 (${n} 篇)`,
    closeReader: '✕ 收起',
    expandFull: '⤢ 拉满全宽',
    restoreSplit: '⤡ 恢复分屏',
    prevArt: '↑ 上一篇',
    nextArt: '↓ 下一篇',
    modeTrans: '仅看译文',
    modeBilingual: '双语对照',
    modeRaw: '看原文',
    styleOrigin: '原版排版',
    styleClean: '暖纸净读',
    openBrowser: '↗ 浏览器打开',
    loadingArticle: '正在提取排版与多语种内容…',
    authorLabel: '作者 / 来源：',
    pubLabel: '发布：',
    tocLabel: '章节速跳：',
    toastRegenStart: '正在重新扫描信源并计算相关度…',
    toastRegenDone: (n) => `已刷新本期（共 ${n} 条精选信号）`,
    toastAttached: '已附入当前对话输入框上方',
    toastLangSwitched: (label) => `已切换为 ${label}`,
  },
  'zh-TW': {
    allSelected: '今日全部精選',
    tierSMust: 'S 級強相關必看',
    savedInIssue: '★ 本期收藏',
    archiveLabel: '往期歸檔',
    archiveEmpty: '暫無歸檔記錄',
    channelStatus: '信源通道狀態',
    autoPublishAt: (t) => `每天 ${t} 自動出刊`,
    railBtn: '☰ 往期',
    topNotice: '點任意標題在右側直接展開正文 · 頂欄可一鍵切換簡/繁/日/韓四語閱讀。',
    themeLight: '☀ 暖紙',
    themeDark: '☾ 深色',
    regenBusy: '↻ 掃描中…',
    regenBtn: '↻ 重新產生',
    translating: '正在切換語言…',
    issuePrefix: (n, k) => `第 ${n} 期 · ${k}`,
    issueStats: (cnt, mins) => `共 ${cnt} 篇（約 ${mins} 分鐘）`,
    archiveStat: (cnt, mins) => `${cnt} 篇 · 約 ${mins} 分鐘`,
    digestKicker: '今日綜述 · 核心訊號',
    tabAll: (n) => `全部 (${n})`,
    tabTierS: (n) => `S級 (${n})`,
    tabUnread: (n) => `未讀 (${n})`,
    allTracks: '全部方向',
    searchPlaceholder: '搜標題、摘要、與我何干…',
    viewRanked: '相關度榜',
    viewGrouped: '按板塊',
    sectionCount: (n) => `${n} 篇`,
    scoreTitle: (s) => `個人相關度評分 ${s}/100`,
    readBadge: '已讀',
    minutes: (m) => `${m} 分鐘`,
    savedBtn: '★ 已藏',
    saveBtn: '☆ 收藏',
    attachBtn: '+ 對話',
    attachTitle: '作為上下文附入目前對話',
    whyLabel: '與我何干',
    readInline: '📖 用戶端內精讀',
    openWeb: '↗ 原網頁',
    openObsidian: '◈ 在 Obsidian 開啟',
    markUnread: '標為未讀',
    markRead: '標為已讀',
    clusterLabel: '同事件交叉信源：',
    loadingStream: '正在載入《每日新知》內參流…',
    emptyEdition: '尚未產生今日刊次。',
    buildNowBtn: '立即掃描信源成刊',
    emptyFilter: '目前篩選條件下沒有符合的條目。',
    clearFilterBtn: (n) => `清除篩選查看全部 (${n} 篇)`,
    closeReader: '✕ 收起',
    expandFull: '⤢ 拉滿全寬',
    restoreSplit: '⤡ 恢復分屏',
    prevArt: '↑ 上一篇',
    nextArt: '↓ 下一篇',
    modeTrans: '僅看譯文',
    modeBilingual: '雙語對照',
    modeRaw: '看原文',
    styleOrigin: '原版排版',
    styleClean: '暖紙淨讀',
    openBrowser: '↗ 瀏覽器開啟',
    loadingArticle: '正在提取排版與多語種內容…',
    authorLabel: '作者 / 來源：',
    pubLabel: '發佈：',
    tocLabel: '章節速跳：',
    toastRegenStart: '正在重新掃描信源並計算相關度…',
    toastRegenDone: (n) => `已重新整理本期（共 ${n} 條精選訊號）`,
    toastAttached: '已附入目前對話輸入框上方',
    toastLangSwitched: (label) => `已切換為 ${label}`,
  },
  ja: {
    allSelected: '本日の全厳選',
    tierSMust: 'Sランク必読',
    savedInIssue: '★ 保存済み',
    archiveLabel: 'バックナンバー',
    archiveEmpty: 'アーカイブなし',
    channelStatus: 'ソース接続状況',
    autoPublishAt: (t) => `毎日 ${t} 自動発行`,
    railBtn: '☰ 過去号',
    topNotice: 'タイトルをクリックして右側に本文を展開 · 上部バーで4言語（簡/繁/日/韓）切替に対応。',
    themeLight: '☀ ライト',
    themeDark: '☾ ダーク',
    regenBusy: '↻ スキャン中…',
    regenBtn: '↻ 再生成',
    translating: '言語を切替中…',
    issuePrefix: (n, k) => `第 ${n} 号 · ${k}`,
    issueStats: (cnt, mins) => `全 ${cnt} 本（約 ${mins} 分）`,
    archiveStat: (cnt, mins) => `${cnt} 本 · 約 ${mins} 分`,
    digestKicker: '本日の総括 · コアシグナル',
    tabAll: (n) => `すべて (${n})`,
    tabTierS: (n) => `Sランク (${n})`,
    tabUnread: (n) => `未読 (${n})`,
    allTracks: '全分野',
    searchPlaceholder: 'タイトル・要約・示唆を検索…',
    viewRanked: '関連度順',
    viewGrouped: '分野別',
    sectionCount: (n) => `${n} 本`,
    scoreTitle: (s) => `関連度スコア ${s}/100`,
    readBadge: '既読',
    minutes: (m) => `${m} 分`,
    savedBtn: '★ 保存済',
    saveBtn: '☆ 保存',
    attachBtn: '+ チャット',
    attachTitle: '現在の会話コンテキストに添付',
    whyLabel: '自分への示唆',
    readInline: '📖 アプリ内で精読',
    openWeb: '↗ 元ページ',
    openObsidian: '◈ Obsidianで開く',
    markUnread: '未読に戻す',
    markRead: '既読にする',
    clusterLabel: '関連ソース：',
    loadingStream: '『毎日新知』を読み込み中…',
    emptyEdition: '本日の号はまだ生成されていません。',
    buildNowBtn: '今すぐスキャンして発行',
    emptyFilter: '条件に一致する記事がありません。',
    clearFilterBtn: (n) => `フィルタ解除 (${n} 本)`,
    closeReader: '✕ 閉じる',
    expandFull: '⤢ 全幅表示',
    restoreSplit: '⤡ 分割に戻す',
    prevArt: '↑ 前の記事',
    nextArt: '↓ 次の記事',
    modeTrans: '翻訳のみ',
    modeBilingual: '二言語対照',
    modeRaw: '原文表示',
    styleOrigin: '元レイアウト',
    styleClean: 'クリーン読書',
    openBrowser: '↗ ブラウザで開く',
    loadingArticle: '記事レイアウトと翻訳を読み込み中…',
    authorLabel: '著者 / 出典：',
    pubLabel: '公開：',
    tocLabel: '目次ジャンプ：',
    toastRegenStart: 'ソースを再スキャン中…',
    toastRegenDone: (n) => `最新号を更新しました（全 ${n} 件）`,
    toastAttached: 'チャット入力欄に添付しました',
    toastLangSwitched: (label) => `表示言語を ${label} に切り替えました`,
  },
  ko: {
    allSelected: '오늘의 전체 엄선',
    tierSMust: 'S급 필수 확인',
    savedInIssue: '★ 저장됨',
    archiveLabel: '지난 호 아카이브',
    archiveEmpty: '아카이브 없음',
    channelStatus: '소스 연결 상태',
    autoPublishAt: (t) => `매일 ${t} 자동 발행`,
    railBtn: '☰ 지난호',
    topNotice: '제목을 클릭하면 오른쪽 분할 창에서 본문이 열립니다 · 상단에서 4개 국어 즉시 전환 가능.',
    themeLight: '☀ 라이트',
    themeDark: '☾ 다크',
    regenBusy: '↻ 스캔 중…',
    regenBtn: '↻ 다시 생성',
    translating: '언어 전환 중…',
    issuePrefix: (n, k) => `제 ${n} 호 · ${k}`,
    issueStats: (cnt, mins) => `총 ${cnt}편 (약 ${mins}분)`,
    archiveStat: (cnt, mins) => `${cnt}편 · 약 ${mins}분`,
    digestKicker: '오늘의 요약 · 핵심 시그널',
    tabAll: (n) => `전체 (${n})`,
    tabTierS: (n) => `S급 (${n})`,
    tabUnread: (n) => `안 읽음 (${n})`,
    allTracks: '전체 분야',
    searchPlaceholder: '제목, 요약, 시사점 검색…',
    viewRanked: '관련도순',
    viewGrouped: '분야별',
    sectionCount: (n) => `${n}편`,
    scoreTitle: (s) => `관련도 점수 ${s}/100`,
    readBadge: '읽음',
    minutes: (m) => `${m}분`,
    savedBtn: '★ 저장됨',
    saveBtn: '☆ 저장',
    attachBtn: '+ 대화첨부',
    attachTitle: '현재 대화 컨텍스트에 첨부',
    whyLabel: '나와의 연관성',
    readInline: '📖 앱 내 정독',
    openWeb: '↗ 원문 웹페이지',
    openObsidian: '◈ Obsidian에서 열기',
    markUnread: '안 읽음 표시',
    markRead: '읽음 표시',
    clusterLabel: '교차 출처：',
    loadingStream: '브리핑 스트림을 불러오는 중…',
    emptyEdition: '오늘 발행본이 아직 없습니다.',
    buildNowBtn: '지금 스캔하여 발행',
    emptyFilter: '선택한 필터와 일치하는 항목이 없습니다.',
    clearFilterBtn: (n) => `필터 초기화 (${n}편)`,
    closeReader: '✕ 닫기',
    expandFull: '⤢ 전체 너비',
    restoreSplit: '⤡ 분할 보기',
    prevArt: '↑ 이전 글',
    nextArt: '↓ 다음 글',
    modeTrans: '번역만 보기',
    modeBilingual: '이중언어 대조',
    modeRaw: '원문 보기',
    styleOrigin: '원본 레이아웃',
    styleClean: '클린 읽기',
    openBrowser: '↗ 브라우저 열기',
    loadingArticle: '본문 레이아웃과 번역을 불러오는 중…',
    authorLabel: '작성자 / 출처：',
    pubLabel: '발행：',
    tocLabel: '섹션 이동：',
    toastRegenStart: '소스를 다시 스캔하는 중…',
    toastRegenDone: (n) => `이번 호가 갱신되었습니다 (총 ${n}편)`,
    toastAttached: '현재 대화 입력창에 첨부되었습니다',
    toastLangSwitched: (label) => `언어가 ${label}로 전환되었습니다`,
  },
};

const state = {
  archive: [],
  selectedDate: '',
  lang: 'zh-CN',
  switchingLang: false,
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
  readerStyleMode: 'ORIGIN',  // 'ORIGIN' (原版排版) | 'CLEAN' (暖纸净读)
  readerTransMode: 'TRANS',   // 'TRANS' (仅看译文) | 'BILINGUAL' (双语对照) | 'RAW' (看原文)
  readerExpanded: false,
};

let mcpApp = null;
let toastTimer = null;
let readerReqSeq = 0;
let langReqSeq = 0;
const articleMemCache = new Map();
const editionMemCache = new Map();

const WEEKDAY_MAP = {
  '周一': { 'zh-CN': '周一', 'zh-TW': '週一', ja: '月曜', ko: '월요일' },
  '周二': { 'zh-CN': '周二', 'zh-TW': '週二', ja: '火曜', ko: '화요일' },
  '周三': { 'zh-CN': '周三', 'zh-TW': '週三', ja: '水曜', ko: '수요일' },
  '周四': { 'zh-CN': '周四', 'zh-TW': '週四', ja: '木曜', ko: '목요일' },
  '周五': { 'zh-CN': '周五', 'zh-TW': '週五', ja: '金曜', ko: '금요일' },
  '周六': { 'zh-CN': '周六', 'zh-TW': '週六', ja: '土曜', ko: '토요일' },
  '周日': { 'zh-CN': '周日', 'zh-TW': '週日', ja: '日曜', ko: '일요일' },
};

function localizeWeekday(wk) {
  return WEEKDAY_MAP[wk]?.[state.lang] || wk || '';
}

function t() {
  return I18N[state.lang] || I18N['zh-CN'];
}

function showToast(msg) {
  state.toastMsg = msg;
  renderToast();
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    state.toastMsg = '';
    renderToast();
  }, 2400);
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
  if (payload.lang && I18N[payload.lang]) {
    state.lang = payload.lang;
    document.documentElement.setAttribute('lang', payload.lang);
  }
  if (payload.selected_date) {
    state.selectedDate = payload.selected_date;
  }
  if (payload.edition !== undefined) {
    state.edition = payload.edition;
    if (payload.edition && payload.edition.date) {
      state.selectedDate = payload.edition.date;
      editionMemCache.set(`${state.selectedDate}:${state.lang}`, payload.edition);
    }
    // 若切换语种导致当前信源/方向分类词变化，重置为 ALL 防止筛选空置
    const validGroups = new Set(Object.keys(payload.edition?.counts || {}));
    if (
      !['ALL', 'TIER_S', 'UNREAD', 'SAVED'].includes(state.sourceFilter) &&
      !validGroups.has(state.sourceFilter)
    ) {
      state.sourceFilter = 'ALL';
    }
    const validTracks = new Set(payload.edition?.track_names || []);
    if (state.trackFilter !== 'ALL' && validTracks.size > 0 && !validTracks.has(state.trackFilter)) {
      state.trackFilter = 'ALL';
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
  const cachedEd = editionMemCache.get(`${dateStr}:${state.lang}`);
  if (cachedEd) {
    state.edition = cachedEd;
    renderApp();
    return;
  }
  state.loading = true;
  renderApp();
  try {
    const data = await callServer('app_get_dashboard', { date: dateStr, lang: state.lang });
    if (data) applyPayload(data);
  } catch (err) {
    state.loading = false;
    showToast(err?.message || 'Error');
    renderApp();
  }
}

async function switchLanguage(nextLang) {
  if (!nextLang || !I18N[nextLang] || nextLang === state.lang || state.switchingLang) return;
  const seq = ++langReqSeq;
  const prevLang = state.lang;
  state.lang = nextLang;
  document.documentElement.setAttribute('lang', nextLang);

  const label = (LANG_OPTIONS.find((x) => x[0] === nextLang) || [nextLang, nextLang])[1];
  const openItemId = state.activeItemId;

  const memKey = `${state.selectedDate}:${nextLang}`;
  if (editionMemCache.has(memKey) && !openItemId) {
    state.edition = editionMemCache.get(memKey);
    state.sourceFilter = 'ALL';
    state.trackFilter = 'ALL';
    renderApp();
    callServer('app_get_dashboard', { date: state.selectedDate || undefined, lang: nextLang }).catch(() => {});
    showToast(t().toastLangSwitched(label));
    return;
  }

  state.switchingLang = true;
  if (openItemId) state.readerLoading = true;
  renderApp();
  showToast(t().translating);

  try {
    const tasks = [
      callServer('app_get_dashboard', {
        date: state.selectedDate || undefined,
        lang: nextLang,
      }),
    ];
    if (openItemId) {
      const artKey = `${state.selectedDate}:${nextLang}:${openItemId}`;
      if (articleMemCache.has(artKey)) {
        tasks.push(Promise.resolve(articleMemCache.get(artKey)));
      } else {
        tasks.push(
          callServer('app_read_article', {
            item_id: openItemId,
            date: state.selectedDate || undefined,
            lang: nextLang,
          })
        );
      }
    }

    const [dashData, artData] = await Promise.all(tasks);
    if (seq !== langReqSeq) return;
    state.switchingLang = false;

    if (openItemId && artData && artData.ok) {
      articleMemCache.set(`${state.selectedDate}:${nextLang}:${openItemId}`, artData);
      state.readerArticle = artData;
      state.readerLoading = false;
    } else if (openItemId) {
      state.readerLoading = false;
    }

    if (dashData) {
      applyPayload(dashData);
    } else {
      renderApp();
    }
    showToast(t().toastLangSwitched(label));
  } catch (err) {
    if (seq !== langReqSeq) return;
    state.switchingLang = false;
    state.readerLoading = false;
    state.lang = prevLang;
    renderApp();
    showToast(err?.message || 'Language switch failed');
  }
}

async function regenerateCurrent() {
  if (state.regenerating) return;
  state.regenerating = true;
  renderApp();
  showToast(t().toastRegenStart);
  try {
    const data = await callServer('app_regenerate_edition', {
      date: state.selectedDate || undefined,
      lang: state.lang,
    });
    state.regenerating = false;
    if (data) {
      applyPayload(data);
      showToast(t().toastRegenDone(data?.edition?.total_count || 0));
    } else {
      renderApp();
    }
  } catch (err) {
    state.regenerating = false;
    showToast(err?.message || 'Error');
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

  const cacheKey = `${state.selectedDate}:${state.lang}:${itemId}`;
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
      lang: state.lang,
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
        style_label: fallbackItem?.source_badge || '',
        title: fallbackItem?.title || '',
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
  } catch (_) {
    if (seq !== readerReqSeq) return;
    state.readerLoading = false;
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
  const bilingualCss = (accentColor, biBg, biInk) => `
    .bilingual-sub {
      margin: -0.35em 0 1.05em;
      padding: 6px 12px;
      border-left: 2.5px solid ${accentColor};
      background: ${biBg};
      border-radius: 0 7px 7px 0;
      color: ${biInk};
      font-size: 0.94em;
      line-height: 1.72;
    }
    li > .bilingual-sub, td > .bilingual-sub, th > .bilingual-sub {
      margin: 5px 0 3px;
    }
  `;

  if (isCleanMode) {
    const bg = isDarkTheme ? '#191d1f' : '#ffffff';
    const ink = isDarkTheme ? '#eae9e4' : '#181c1d';
    const inkSub = isDarkTheme ? '#b7bec0' : '#374042';
    const line = isDarkTheme ? '#2c3437' : '#e5e3db';
    const accent = isDarkTheme ? '#47bcc9' : '#176b75';
    const codeBg = isDarkTheme ? '#111416' : '#f4f3ee';
    const biBg = isDarkTheme ? '#16282c' : '#eef6f7';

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
      ${bilingualCss(accent, biBg, ink)}
    `;
  }

  if (styleKind === 'wechat') {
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
      ${bilingualCss('#176b75', '#f0f7f8', '#152022')}
    `;
  }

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
    ${bilingualCss(accent, calloutBg, ink)}
  `;
}

function selectReaderBodyHtml(art) {
  if (!art) return '';
  const isClean = state.readerStyleMode === 'CLEAN';
  const baseOrig = art.original_html || art.clean_html || '';
  const baseClean = art.clean_html || art.original_html || '';

  if (!art.has_translation || state.readerTransMode === 'RAW') {
    return isClean ? baseClean : baseOrig;
  }
  if (state.readerTransMode === 'BILINGUAL') {
    return isClean
      ? (art.bilingual_clean_html || art.trans_clean_html || baseClean)
      : (art.bilingual_original_html || art.trans_original_html || baseOrig);
  }
  return isClean
    ? (art.trans_clean_html || baseClean)
    : (art.trans_original_html || baseOrig);
}

function mountReaderShadowDom() {
  const host = document.getElementById('reader-shadow-host');
  const art = state.readerArticle;
  if (!host || !art) return;

  const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
  const isClean = state.readerStyleMode === 'CLEAN';
  const htmlBody = selectReaderBodyHtml(art);
  const cssText = buildShadowStyles(art.style_kind, isClean, state.theme === 'dark');

  shadow.innerHTML = `
    <style>${cssText}</style>
    <div class="shadow-sheet">${htmlBody || ''}</div>
  `;

  shadow.querySelectorAll('a[href]').forEach((aEl) => {
    aEl.addEventListener('click', (ev) => {
      ev.preventDefault();
      const href = aEl.getAttribute('href');
      if (href) openExternalOrObsidian(href, art.item_id);
    });
  });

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
    `【${state.edition?.brand_title || '每日新知'}】${item.title}`,
    `- 来源：${item.source_badge}（${item.relevance_tier}·${item.relevance_score}）`,
    `- 摘要：${item.summary}`,
    `- ${t().whyLabel}：${item.why_me || ''}`,
    `- 链接：${item.url}`,
  ].join('\n');
  try {
    await mcpApp.updateModelContext({
      content: [{ type: 'text', text: md }],
    });
    showToast(t().toastAttached);
  } catch (_) {}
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
  if (url.startsWith('obsidian://')) return 'Obsidian';
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^www\./, '');
    if (h === 'mp.weixin.qq.com') return 'WeChat';
    if (h === 'scys.com') return 'scys.com';
    if (h === 'biji.com') return 'biji.com';
    return h;
  } catch (_) {
    return '';
  }
}

function renderLangSwitchHtml() {
  return `
    <div class="lang-switch ${state.switchingLang ? 'is-busy' : ''}" title="切换阅读语言 (简中 / 繁中 / 日本語 / 한국어)">
      ${LANG_OPTIONS.map(([code, label]) => `
        <button type="button" class="lang-btn ${state.lang === code ? 'active' : ''}" data-action="set-lang" data-lang="${code}">
          ${escapeHtml(label)}
        </button>
      `).join('')}
    </div>
  `;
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
      const hay = `${it.title || ''} ${it.orig_title || ''} ${it.summary || ''} ${it.why_me || ''} ${it.source_badge || ''} ${it.author || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderCardHtml(it, rankIndex) {
  const ui = t();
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
          <span class="tier-badge tier-${escapeHtml(tier.toLowerCase())}" title="${escapeHtml(ui.scoreTitle(score))}">
            ${escapeHtml(tier)} · ${score}
          </span>
          <span class="source-pill">${escapeHtml(it.source_badge || it.source_group)}</span>
          <span class="track-pill">${escapeHtml(it.track || '')}</span>
          ${isRead ? `<span class="read-pill">${escapeHtml(ui.readBadge)}</span>` : ''}
        </div>
        <div class="meta-right">
          <span class="read-time">${escapeHtml(ui.minutes(it.read_minutes || 4))}</span>
          <button type="button" class="icon-btn ${isSaved ? 'is-saved' : ''}" data-action="toggle-save" data-id="${escapeHtml(it.id)}">
            ${escapeHtml(isSaved ? ui.savedBtn : ui.saveBtn)}
          </button>
          ${state.canAttachContext ? `<button type="button" class="icon-btn" data-action="attach" data-id="${escapeHtml(it.id)}" title="${escapeHtml(ui.attachTitle)}">${escapeHtml(ui.attachBtn)}</button>` : ''}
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
          <span class="why-label">${escapeHtml(ui.whyLabel)}</span>
          <span class="why-text">${escapeHtml(it.why_me)}</span>
        </div>
      ` : ''}

      <div class="card-footer">
        <div class="jump-actions">
          <button type="button" class="jump-link inline-read-btn" data-action="open-reader" data-id="${escapeHtml(it.id)}">
            ${escapeHtml(ui.readInline)}
          </button>
          ${webUrl ? `
            <button type="button" class="jump-link primary-jump" data-action="open-link" data-url="${escapeHtml(webUrl)}" data-id="${escapeHtml(it.id)}">
              ${escapeHtml(ui.openWeb)} ${domainLabel ? `<span class="jump-domain">(${escapeHtml(domainLabel)})</span>` : ''}
            </button>
          ` : ''}
          ${it.obsidian_url ? `
            <button type="button" class="jump-link obsidian-jump" data-action="open-link" data-url="${escapeHtml(it.obsidian_url)}" data-id="${escapeHtml(it.id)}">
              ${escapeHtml(ui.openObsidian)}
            </button>
          ` : ''}
          <button type="button" class="jump-link subtle-toggle" data-action="toggle-read" data-id="${escapeHtml(it.id)}">
            ${escapeHtml(isRead ? ui.markUnread : ui.markRead)}
          </button>
        </div>

        ${related.length > 0 ? `
          <div class="cluster-row">
            <span class="cluster-label">${escapeHtml(ui.clusterLabel)}</span>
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
  const ui = t();
  if (state.loading) {
    return `<div class="empty-box"><div class="spinner"></div><p>${escapeHtml(ui.loadingStream)}</p></div>`;
  }
  if (!state.edition) {
    return `
      <div class="empty-box">
        <p>${escapeHtml(ui.emptyEdition)}</p>
        <button type="button" class="regen-btn" data-action="regenerate">${escapeHtml(ui.buildNowBtn)}</button>
      </div>
    `;
  }
  if (filteredItems.length === 0) {
    return `
      <div class="empty-box">
        <p>${escapeHtml(ui.emptyFilter)}</p>
        <button type="button" class="jump-link primary-jump" data-action="reset-filters">${escapeHtml(ui.clearFilterBtn(state.edition.total_count || 0))}</button>
      </div>
    `;
  }

  if (state.viewMode === 'RANKED') {
    return `<div class="cards-stack">${filteredItems.map((it, idx) => renderCardHtml(it, idx + 1)).join('')}</div>`;
  }

  const trackOrder = Array.isArray(state.edition?.track_names) && state.edition.track_names.length
    ? state.edition.track_names
    : [...new Set((state.edition?.items || []).map((x) => x.track || 'AI'))];
  const groups = new Map();
  for (const trk of trackOrder) groups.set(trk, []);
  for (const it of filteredItems) {
    const key = groups.has(it.track) ? it.track : (trackOrder[trackOrder.length - 1] || 'AI');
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
          <span class="section-count">${escapeHtml(ui.sectionCount(arr.length))}</span>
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
  const ui = t();

  const curIdx = filteredItems.findIndex((x) => x.id === state.activeItemId);
  const hasPrev = curIdx > 0;
  const hasNext = curIdx >= 0 && curIdx < filteredItems.length - 1;
  const isSaved = state.savedIds.has(state.activeItemId);
  const art = state.readerArticle;

  const isRaw = !art?.has_translation || state.readerTransMode === 'RAW';
  const dispTitle = isRaw
    ? (art?.orig_title || art?.title || '')
    : (art?.trans_title || art?.title || '');
  const dispWhy = isRaw
    ? (art?.orig_why_me || art?.why_me || '')
    : (art?.trans_why_me || art?.why_me || '');
  const dispStyleLabel = isRaw
    ? (art?.style_label || '')
    : (art?.trans_style_label || art?.style_label || '');
  const toc = Array.isArray(isRaw ? (art?.orig_toc || art?.toc) : (art?.trans_toc || art?.toc))
    ? (isRaw ? (art?.orig_toc || art?.toc) : (art?.trans_toc || art?.toc))
    : [];
  const extUrl = art?.source_url && !art.source_url.startsWith('obsidian://') ? art.source_url : '';

  return `
    <aside class="reader-pane">
      <div class="reader-topbar">
        <div class="reader-bar-left">
          <button type="button" class="reader-nav-btn" data-action="close-reader" title="Esc">
            ${escapeHtml(ui.closeReader)}
          </button>
          <button type="button" class="reader-nav-btn" data-action="toggle-expand">
            ${escapeHtml(state.readerExpanded ? ui.restoreSplit : ui.expandFull)}
          </button>
          <button type="button" class="reader-nav-btn" data-action="reader-prev" ${hasPrev ? '' : 'disabled'}>
            ${escapeHtml(ui.prevArt)}
          </button>
          <button type="button" class="reader-nav-btn" data-action="reader-next" ${hasNext ? '' : 'disabled'}>
            ${escapeHtml(ui.nextArt)}
          </button>
          ${dispStyleLabel ? `<span class="style-skin-badge">${escapeHtml(dispStyleLabel)}</span>` : ''}
        </div>

        <div class="reader-bar-right">
          ${state.readerExpanded ? renderLangSwitchHtml() : ''}

          ${art?.has_translation ? `
            <div class="mode-switch">
              <button type="button" class="mode-btn ${state.readerTransMode === 'TRANS' ? 'active' : ''}" data-action="set-reader-trans" data-value="TRANS">
                ${escapeHtml(ui.modeTrans)}
              </button>
              <button type="button" class="mode-btn ${state.readerTransMode === 'BILINGUAL' ? 'active' : ''}" data-action="set-reader-trans" data-value="BILINGUAL">
                ${escapeHtml(ui.modeBilingual)}
              </button>
              <button type="button" class="mode-btn ${state.readerTransMode === 'RAW' ? 'active' : ''}" data-action="set-reader-trans" data-value="RAW">
                ${escapeHtml(ui.modeRaw)}
              </button>
            </div>
          ` : ''}

          <div class="mode-switch">
            <button type="button" class="mode-btn ${state.readerStyleMode === 'ORIGIN' ? 'active' : ''}" data-action="set-reader-style" data-value="ORIGIN">
              ${escapeHtml(ui.styleOrigin)}
            </button>
            <button type="button" class="mode-btn ${state.readerStyleMode === 'CLEAN' ? 'active' : ''}" data-action="set-reader-style" data-value="CLEAN">
              ${escapeHtml(ui.styleClean)}
            </button>
          </div>

          <button type="button" class="reader-nav-btn ${isSaved ? 'is-saved' : ''}" data-action="toggle-save" data-id="${escapeHtml(state.activeItemId)}">
            ${escapeHtml(isSaved ? ui.savedBtn : ui.saveBtn)}
          </button>
          ${art?.obsidian_url ? `
            <button type="button" class="reader-nav-btn" data-action="open-link" data-url="${escapeHtml(art.obsidian_url)}" data-id="${escapeHtml(state.activeItemId)}">
              ◈ Obsidian
            </button>
          ` : ''}
          ${extUrl ? `
            <button type="button" class="reader-nav-btn" data-action="open-link" data-url="${escapeHtml(extUrl)}" data-id="${escapeHtml(state.activeItemId)}">
              ${escapeHtml(ui.openBrowser)}
            </button>
          ` : ''}
        </div>
      </div>

      <div id="reader-scroll-box" class="reader-scroll">
        <div class="reader-container">
          ${state.readerLoading ? `
            <div class="empty-box">
              <div class="spinner"></div>
              <p>${escapeHtml(ui.loadingArticle)}</p>
            </div>
          ` : art ? `
            <header class="reader-doc-header">
              <h1 class="reader-doc-title">${escapeHtml(dispTitle)}</h1>
              <div class="reader-doc-byline">
                ${art.relevance_tier ? `<span class="tier-badge tier-${escapeHtml(art.relevance_tier.toLowerCase())}">${escapeHtml(art.relevance_tier)} · ${art.relevance_score || ''}</span>` : ''}
                ${art.author ? `<span>${escapeHtml(ui.authorLabel)}<strong>${escapeHtml(art.author)}</strong></span>` : ''}
                ${art.published_at ? `<span>${escapeHtml(ui.pubLabel)}${escapeHtml(art.published_at)}</span>` : ''}
              </div>
              ${dispWhy ? `
                <div class="reader-why-banner">
                  <strong>${escapeHtml(ui.whyLabel)}：</strong>${escapeHtml(dispWhy)}
                </div>
              ` : ''}
            </header>

            ${toc.length >= 2 ? `
              <nav class="reader-toc-bar">
                <span class="toc-label">${escapeHtml(ui.tocLabel)}</span>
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
  const ui = t();

  const prevMainStage = root.querySelector('.main-stage');
  const prevMainScroll = prevMainStage ? prevMainStage.scrollTop : 0;

  const ed = state.edition;
  const counts = ed?.counts || {};
  const countEntries = Object.entries(counts);
  const brandTitle = ed?.brand_title || '每日新知';
  const brandSub = ed?.brand_subtitle || 'Obsidian · IMA · Web';
  const mastheadKicker = ed?.masthead_kicker || 'AI Brief';
  const trackNames = Array.isArray(ed?.track_names) && ed.track_names.length
    ? ed.track_names
    : [...new Set((ed?.items || []).map((x) => x.track).filter(Boolean))];
  const allItems = ed?.items || [];
  const sCount = allItems.filter((x) => x.relevance_tier === 'S').length;
  const savedInEdition = allItems.filter((x) => state.savedIds.has(x.id)).length;
  const unreadCount = allItems.filter((x) => !state.readIds.has(x.id)).length;
  const filtered = getFilteredItems();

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
            <span>${escapeHtml(ui.allSelected)}</span>
            <span class="quick-num">${ed?.total_count || 0}</span>
          </button>
          <button type="button" class="quick-item ${state.sourceFilter === 'TIER_S' ? 'active' : ''}" data-action="set-source" data-value="TIER_S">
            <span>${escapeHtml(ui.tierSMust)}</span>
            <span class="quick-num accent-num">${sCount}</span>
          </button>
          <button type="button" class="quick-item ${state.sourceFilter === 'SAVED' ? 'active' : ''}" data-action="set-source" data-value="SAVED">
            <span>${escapeHtml(ui.savedInIssue)}</span>
            <span class="quick-num">${savedInEdition}</span>
          </button>
        </div>

        <div class="rail-section-label">${escapeHtml(ui.archiveLabel)}</div>
        <div class="archive-list">
          ${state.archive.length === 0 ? `<div class="archive-empty">${escapeHtml(ui.archiveEmpty)}</div>` : state.archive.map((row) => `
            <button type="button" class="archive-item ${row.date === state.selectedDate ? 'active' : ''}" data-action="select-date" data-date="${escapeHtml(row.date)}">
              <div class="archive-date-row">
                <span class="archive-md">${escapeHtml(row.short_date)}</span>
                <span class="archive-wk">${escapeHtml(localizeWeekday(row.weekday))}</span>
                <span class="archive-issue">#${row.issue_number}</span>
              </div>
              <div class="archive-stat">
                ${escapeHtml(ui.archiveStat(row.total_count, row.total_minutes))}
              </div>
            </button>
          `).join('')}
        </div>

        <div class="rail-footer">
          <div class="footer-status-title">${escapeHtml(ui.channelStatus)}</div>
          <div class="status-grid">
            ${countEntries.map(([gName]) => `<span class="status-chip ok">● ${escapeHtml(gName)}</span>`).join('')}
          </div>
          <div class="footer-meta">
            ${escapeHtml(ed?.curation_mode || '')} · ${escapeHtml(ui.autoPublishAt(ed?.schedule_time || '11:00'))}
          </div>
        </div>
      </aside>

      <main class="main-stage">
        <div class="stage-inner">
          <div class="top-notice-bar">
            <div class="notice-left">
              <button type="button" class="mobile-menu-btn" data-action="toggle-rail">${escapeHtml(ui.railBtn)}</button>
              <span class="notice-copy">${escapeHtml(ui.topNotice)}</span>
            </div>
            <div class="notice-actions">
              ${renderLangSwitchHtml()}
              <button type="button" class="ghost-btn" data-action="toggle-theme">
                ${escapeHtml(state.theme === 'dark' ? ui.themeLight : ui.themeDark)}
              </button>
              <button type="button" class="regen-btn ${state.regenerating ? 'is-busy' : ''}" data-action="regenerate" ${state.regenerating ? 'disabled' : ''}>
                ${escapeHtml(state.regenerating ? ui.regenBusy : ui.regenBtn)}
              </button>
            </div>
          </div>

          ${ed ? `
            <header class="masthead">
              <div class="issue-kicker">${escapeHtml(ui.issuePrefix(ed.issue_number || 1, mastheadKicker))}</div>
              <h1 class="display-date">${escapeHtml(ed.display_date || ed.date)}</h1>
              <div class="masthead-stats">
                ${countEntries.map(([gName, cnt]) => `<span>${escapeHtml(gName)} ${cnt}</span><span class="dot">·</span>`).join('')}
                <span>${escapeHtml(ui.issueStats(ed.total_count || 0, ed.total_minutes || 0))}</span>
              </div>
            </header>

            <section class="lead-digest">
              <div class="digest-kicker">${escapeHtml(ui.digestKicker)}</div>
              <p class="digest-body">${escapeHtml(ed.lead_summary || '')}</p>
            </section>

            <section class="toolbar">
              <div class="filter-tabs">
                ${[
                  ['ALL', ui.tabAll(ed.total_count || 0)],
                  ['TIER_S', ui.tabTierS(sCount)],
                  ...countEntries.map(([gName, cnt]) => [gName, `${gName} (${cnt})`]),
                  ['UNREAD', ui.tabUnread(unreadCount)],
                ].map(([val, label]) => `
                  <button type="button" class="tab-chip ${state.sourceFilter === val ? 'active' : ''}" data-action="set-source" data-value="${escapeHtml(val)}">
                    ${escapeHtml(label)}
                  </button>
                `).join('')}
              </div>

              <div class="toolbar-second-row">
                <div class="track-chips">
                  ${[
                    ['ALL', ui.allTracks],
                    ...trackNames.map((trk) => [trk, trk]),
                  ].map(([val, label]) => `
                    <button type="button" class="sub-chip ${state.trackFilter === val ? 'active' : ''}" data-action="set-track" data-value="${escapeHtml(val)}">
                      ${escapeHtml(label)}
                    </button>
                  `).join('')}
                </div>

                <div class="right-controls">
                  <div class="search-wrap">
                    <input id="search-input" type="search" placeholder="${escapeHtml(ui.searchPlaceholder)}" value="${escapeHtml(state.searchQuery)}" />
                  </div>
                  <div class="mode-switch">
                    <button type="button" class="mode-btn ${state.viewMode === 'RANKED' ? 'active' : ''}" data-action="set-view" data-value="RANKED">${escapeHtml(ui.viewRanked)}</button>
                    <button type="button" class="mode-btn ${state.viewMode === 'GROUPED' ? 'active' : ''}" data-action="set-view" data-value="GROUPED">${escapeHtml(ui.viewGrouped)}</button>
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

  if (action === 'set-lang') {
    switchLanguage(btn.getAttribute('data-lang'));
  } else if (action === 'open-reader') {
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
  } else if (action === 'set-reader-trans') {
    state.readerTransMode = btn.getAttribute('data-value') || 'TRANS';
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
    const app = new App({ name: '每日新知', version: '1.2.0' }, {}, { autoResize: false });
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
