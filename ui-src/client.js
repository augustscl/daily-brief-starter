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
    topicInIssue: '✦ 本期选题池',
    weeklyNav: '📊 近7日盘点',
    archiveLabel: '往期归档',
    syncArchiveBtn: '↻ 刷新',
    syncArchiveBusy: '↻ 同步中',
    syncArchiveTip: '读取本机最新已出刊记录并切到最新一期',
    archiveEmpty: '暂无归档记录',
    channelStatus: '信源通道状态',
    autoPublishAt: (t) => `每天 ${t} 自动出刊`,
    settingsBtn: '⚙ 偏好设置',
    settingsFullBtn: '⚙ 偏好与信源设置',
    railBtn: '☰ 往期',
    topNotice: '点标题右侧直读（含 GitHub README）· 支持存选题回流 Obsidian 与四语切换。',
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
    searchPlaceholder: '搜标题、摘要、关键词…',
    globalSearchBtn: '跨期全搜',
    globalSearchBanner: (q, n) => `跨期全搜「${q}」：共命中 ${n} 条往期信号`,
    exitGlobalSearch: '返回本期',
    viewRanked: '相关度榜',
    viewGrouped: '按板块',
    sectionCount: (n) => `${n} 篇`,
    scoreTitle: (s) => `个人相关度评分 ${s}/100`,
    readBadge: '已读',
    minutes: (m) => `${m} 分钟`,
    savedBtn: '★ 已藏',
    saveBtn: '☆ 收藏',
    topicSavedBtn: '✦ 已入池',
    topicBtn: '✦ 存选题',
    angles: ['公众号长文', '生财实战帖', '视频号口播', 'Skill 灵感', '企业陪跑案例'],
    angleLabel: '切入角度：',
    notePlaceholder: '写一句切入想法或实测切口（留空也可直接存入 Obsidian）…',
    saveToObsBtn: '✦ 存入 Obsidian',
    saveAndOpenBtn: '存入并打开',
    cancelBtn: '取消',
    savedTopicPrefix: '✦ 已入选题池',
    openInboxBtn: '◈ 打开选题池',
    dismissBtn: '✕ 少推此类',
    undoBtn: '撤销',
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
    weeklyKicker: (n, r) => `近 ${n} 期高优内参复盘 · ${r}`,
    weeklyTitle: '近 7 日核心信号与选题盘点',
    backTodayBtn: '← 返回今日刊次',
    copyWeeklyBtn: '📋 复制周报 Markdown',
    exportWeeklyBtn: '◈ 归档周报至 Obsidian',
    kpiTotal: '累计精选信号',
    kpiTotalSub: (n) => `覆盖最近 ${n} 期`,
    kpiTierS: 'S 级强相关必看',
    kpiTierSSub: '高优先级实操信号',
    kpiTopics: '✦ 已入选题池',
    kpiTopicsSub: (n) => `另已收藏 ★ ${n} 篇`,
    kpiRead: '累计已精读',
    kpiReadSub: (m) => `总库容量约 ${m} 分钟`,
    trackDistTitle: '各业务方向信号热度',
    fbInsightTitle: '偏好自学习洞察',
    fbPosLabel: '常收藏 / 存选题热词：',
    fbNegLabel: '已降权 / 折叠特征：',
    fbEmpty: '日常点击「★ 收藏」「✦ 存选题」或「✕ 少推此类」后，系统会自动学习你的偏好权重。',
    applyLearnedBtn: '⚡ 一键写回偏好权重',
    weeklyTopHeading: '近期选题池、收藏与 S 级高分榜',
    toastRegenStart: '正在重新扫描信源并计算相关度…',
    toastRegenDone: (n) => `已刷新本期（共 ${n} 条精选信号）`,
    toastAttached: '已附入当前对话输入框上方',
    toastLangSwitched: (label) => `已切换为 ${label}`,
    toastTopicSaved: (f) => `已存入 Obsidian「${f}」`,
    toastDismissed: '已折叠该条，后续将调低同类权重',
    toastUndoDone: '已恢复该条目并撤销降权',
    toastWeeklyCopied: '周报 Markdown 已复制到剪贴板',
    toastWeeklyExported: '周报已归档至本地 Obsidian 目录',
    toastProfileSaved: '偏好配置已保存生效',
    toastSyncedNewIssue: (n, d, cnt) => `已同步最新第 ${n} 期（${d} · 共 ${cnt} 篇）`,
    toastSyncedUpToDate: (n, d) => `已同步至最新一期（#${n} · ${d}）`,
  },
  'zh-TW': {
    allSelected: '今日全部精選',
    tierSMust: 'S 級強相關必看',
    savedInIssue: '★ 本期收藏',
    topicInIssue: '✦ 本期選題池',
    weeklyNav: '📊 近7日盤點',
    archiveLabel: '往期歸檔',
    syncArchiveBtn: '↻ 重新整理',
    syncArchiveBusy: '↻ 同步中',
    syncArchiveTip: '讀取本機最新已出刊記錄並切到最新一期',
    archiveEmpty: '暫無歸檔記錄',
    channelStatus: '信源通道狀態',
    autoPublishAt: (t) => `每天 ${t} 自動出刊`,
    settingsBtn: '⚙ 偏好設定',
    settingsFullBtn: '⚙ 偏好與信源設定',
    railBtn: '☰ 往期',
    topNotice: '點標題右側直讀（含 GitHub README）· 支援存選題回流 Obsidian 與四語切換。',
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
    searchPlaceholder: '搜標題、摘要、關鍵字…',
    globalSearchBtn: '跨期全搜',
    globalSearchBanner: (q, n) => `跨期全搜「${q}」：共命中 ${n} 條往期訊號`,
    exitGlobalSearch: '返回本期',
    viewRanked: '相關度榜',
    viewGrouped: '按板塊',
    sectionCount: (n) => `${n} 篇`,
    scoreTitle: (s) => `個人相關度評分 ${s}/100`,
    readBadge: '已讀',
    minutes: (m) => `${m} 分鐘`,
    savedBtn: '★ 已藏',
    saveBtn: '☆ 收藏',
    topicSavedBtn: '✦ 已入池',
    topicBtn: '✦ 存選題',
    angles: ['公眾號長文', '實戰拆解帖', '短影音口播', 'Skill 靈感', '企業陪跑案例'],
    angleLabel: '切入角度：',
    notePlaceholder: '寫一句切入想法或實測切口（留空也可直接存入 Obsidian）…',
    saveToObsBtn: '✦ 存入 Obsidian',
    saveAndOpenBtn: '存入並開啟',
    cancelBtn: '取消',
    savedTopicPrefix: '✦ 已入選題池',
    openInboxBtn: '◈ 開啟選題池',
    dismissBtn: '✕ 少推此類',
    undoBtn: '復原',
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
    weeklyKicker: (n, r) => `近 ${n} 期高優內參複盤 · ${r}`,
    weeklyTitle: '近 7 日核心訊號與選題盤點',
    backTodayBtn: '← 返回今日刊次',
    copyWeeklyBtn: '📋 複製週報 Markdown',
    exportWeeklyBtn: '◈ 歸檔週報至 Obsidian',
    kpiTotal: '累計精選訊號',
    kpiTotalSub: (n) => `涵蓋最近 ${n} 期`,
    kpiTierS: 'S 級強相關必看',
    kpiTierSSub: '高優先級實操訊號',
    kpiTopics: '✦ 已入選題池',
    kpiTopicsSub: (n) => `另已收藏 ★ ${n} 篇`,
    kpiRead: '累計已精讀',
    kpiReadSub: (m) => `總庫容量約 ${m} 分鐘`,
    trackDistTitle: '各業務方向訊號熱度',
    fbInsightTitle: '偏好自學習洞察',
    fbPosLabel: '常收藏 / 存選題熱詞：',
    fbNegLabel: '已降權 / 折疊特徵：',
    fbEmpty: '日常點擊「★ 收藏」「✦ 存選題」或「✕ 少推此類」後，系統會自動學習你的偏好權重。',
    applyLearnedBtn: '⚡ 一鍵寫回偏好權重',
    weeklyTopHeading: '近期選題池、收藏與 S 級高分榜',
    toastRegenStart: '正在重新掃描信源並計算相關度…',
    toastRegenDone: (n) => `已重新整理本期（共 ${n} 條精選訊號）`,
    toastAttached: '已附入目前對話輸入框上方',
    toastLangSwitched: (label) => `已切換為 ${label}`,
    toastTopicSaved: (f) => `已存入 Obsidian「${f}」`,
    toastDismissed: '已折疊該條，後續將調低同類權重',
    toastUndoDone: '已恢復該條目並撤銷降權',
    toastWeeklyCopied: '週報 Markdown 已複製到剪貼簿',
    toastWeeklyExported: '週報已歸檔至本機 Obsidian 目錄',
    toastProfileSaved: '偏好設定已儲存生效',
    toastSyncedNewIssue: (n, d, cnt) => `已同步最新第 ${n} 期（${d} · 共 ${cnt} 篇）`,
    toastSyncedUpToDate: (n, d) => `已同步至最新一期（#${n} · ${d}）`,
  },
  ja: {
    allSelected: '本日の全厳選',
    tierSMust: 'Sランク必読',
    savedInIssue: '★ 保存済み',
    topicInIssue: '✦ ネタ帳登録済',
    weeklyNav: '📊 直近7日まとめ',
    archiveLabel: 'バックナンバー',
    syncArchiveBtn: '↻ 更新',
    syncArchiveBusy: '↻ 同期中',
    syncArchiveTip: '最新の自動発行データを読み込む',
    archiveEmpty: 'アーカイブなし',
    channelStatus: 'ソース接続状況',
    autoPublishAt: (t) => `毎日 ${t} 自動発行`,
    settingsBtn: '⚙ 設定',
    settingsFullBtn: '⚙ ソース・重み設定',
    railBtn: '☰ 過去号',
    topNotice: 'タイトルをクリックして右側に本文展開（GitHub README対応）· Obsidian連携・4言語切替。',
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
    searchPlaceholder: 'キーワード検索…',
    globalSearchBtn: '全期間検索',
    globalSearchBanner: (q, n) => `全期間検索「${q}」：過去号から ${n} 件ヒット`,
    exitGlobalSearch: '最新号に戻る',
    viewRanked: '関連度順',
    viewGrouped: '分野別',
    sectionCount: (n) => `${n} 本`,
    scoreTitle: (s) => `関連度スコア ${s}/100`,
    readBadge: '既読',
    minutes: (m) => `${m} 分`,
    savedBtn: '★ 保存済',
    saveBtn: '☆ 保存',
    topicSavedBtn: '✦ ネタ帳済',
    topicBtn: '✦ ネタ帳へ',
    angles: ['長文記事', '実践検証', 'ショート動画', 'Skill案', '導入事例'],
    angleLabel: '切り口：',
    notePlaceholder: 'メモや活用アイデアを入力（空欄のままObsidian保存も可）…',
    saveToObsBtn: '✦ Obsidianに保存',
    saveAndOpenBtn: '保存して開く',
    cancelBtn: 'キャンセル',
    savedTopicPrefix: '✦ ネタ帳保存済',
    openInboxBtn: '◈ ネタ帳を開く',
    dismissBtn: '✕ 興味なし',
    undoBtn: '元に戻す',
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
    weeklyKicker: (n, r) => `直近 ${n} 号の振り返り · ${r}`,
    weeklyTitle: '直近7日間の重要シグナル＆ネタ棚卸し',
    backTodayBtn: '← 本日の号へ戻る',
    copyWeeklyBtn: '📋 週報Markdownをコピー',
    exportWeeklyBtn: '◈ Obsidianへ週報保存',
    kpiTotal: '厳選記事合計',
    kpiTotalSub: (n) => `直近 ${n} 号を集計`,
    kpiTierS: 'Sランク必読',
    kpiTierSSub: '高優先度シグナル',
    kpiTopics: '✦ ネタ帳登録',
    kpiTopicsSub: (n) => `お気に入り ★ ${n} 本`,
    kpiRead: '既読数',
    kpiReadSub: (m) => `総読了目安 約 ${m} 分`,
    trackDistTitle: '分野別シグナル分布',
    fbInsightTitle: '好み学習インサイト',
    fbPosLabel: 'よく保存するキーワード：',
    fbNegLabel: '非表示・減点キーワード：',
    fbEmpty: '「★ 保存」「✦ ネタ帳へ」「✕ 興味なし」を使うと自動的に重みを学習します。',
    applyLearnedBtn: '⚡ 学習した重みを設定に反映',
    weeklyTopHeading: '直近のネタ帳・保存済み・Sランク上位',
    toastRegenStart: 'ソースを再スキャン中…',
    toastRegenDone: (n) => `最新号を更新しました（全 ${n} 件）`,
    toastAttached: 'チャット入力欄に添付しました',
    toastLangSwitched: (label) => `表示言語を ${label} に切り替えました`,
    toastTopicSaved: (f) => `Obsidian「${f}」に追記しました`,
    toastDismissed: '非表示にしました（類似トピックの重みを下げます）',
    toastUndoDone: '元に戻しました',
    toastWeeklyCopied: '週報Markdownをコピーしました',
    toastWeeklyExported: 'Obsidianフォルダに週報を保存しました',
    toastProfileSaved: '設定を保存しました',
    toastSyncedNewIssue: (n, d, cnt) => `最新 第 ${n} 号（${d} · 全 ${cnt} 本）を読み込みました`,
    toastSyncedUpToDate: (n, d) => `最新号に同期済みです（#${n} · ${d}）`,
  },
  ko: {
    allSelected: '오늘의 전체 엄선',
    tierSMust: 'S급 필수 확인',
    savedInIssue: '★ 저장됨',
    topicInIssue: '✦ 글감 보관함',
    weeklyNav: '📊 최근 7일 요약',
    archiveLabel: '지난 호 아카이브',
    syncArchiveBtn: '↻ 새로고침',
    syncArchiveBusy: '↻ 동기화중',
    syncArchiveTip: '최신 발행본 목록 불러오기',
    archiveEmpty: '아카이브 없음',
    channelStatus: '소스 연결 상태',
    autoPublishAt: (t) => `매일 ${t} 자동 발행`,
    settingsBtn: '⚙ 환경설정',
    settingsFullBtn: '⚙ 소스 및 가중치 설정',
    railBtn: '☰ 지난호',
    topNotice: '제목 클릭 시 우측 본문 열람 (GitHub README 지원) · Obsidian 글감 저장 및 4개국어 전환.',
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
    searchPlaceholder: '제목, 요약, 키워드 검색…',
    globalSearchBtn: '전체기간 검색',
    globalSearchBanner: (q, n) => `전체기간 검색 「${q}」: 총 ${n}건 일치`,
    exitGlobalSearch: '이번 호로 복귀',
    viewRanked: '관련도순',
    viewGrouped: '분야별',
    sectionCount: (n) => `${n}편`,
    scoreTitle: (s) => `관련도 점수 ${s}/100`,
    readBadge: '읽음',
    minutes: (m) => `${m}분`,
    savedBtn: '★ 저장됨',
    saveBtn: '☆ 저장',
    topicSavedBtn: '✦ 글감저장됨',
    topicBtn: '✦ 글감저장',
    angles: ['블로그 장문', '실전 분석글', '숏폼 대본', 'Skill 아이디어', '기업 컨설팅 사례'],
    angleLabel: '기획 각도：',
    notePlaceholder: '한 줄 메모나 활용 아이디어를 입력하세요 (비워두고 저장 가능)…',
    saveToObsBtn: '✦ Obsidian에 저장',
    saveAndOpenBtn: '저장 후 열기',
    cancelBtn: '취소',
    savedTopicPrefix: '✦ 글감 보관됨',
    openInboxBtn: '◈ 글감노트 열기',
    dismissBtn: '✕ 관심없음',
    undoBtn: '실행취소',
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
    weeklyKicker: (n, r) => `최근 ${n}호 핵심 리뷰 · ${r}`,
    weeklyTitle: '최근 7일 핵심 시그널 및 글감 결산',
    backTodayBtn: '← 오늘 호로 돌아가기',
    copyWeeklyBtn: '📋 주간리포트 Markdown 복사',
    exportWeeklyBtn: '◈ Obsidian에 주간리포트 저장',
    kpiTotal: '누적 엄선 시그널',
    kpiTotalSub: (n) => `최근 ${n}호 기준`,
    kpiTierS: 'S급 필수 시그널',
    kpiTierSSub: '최우선 실전 항목',
    kpiTopics: '✦ 글감 보관함',
    kpiTopicsSub: (n) => `별도 저장 ★ ${n}편`,
    kpiRead: '누적 정독 완료',
    kpiReadSub: (m) => `총 분량 약 ${m}분`,
    trackDistTitle: '분야별 시그널 비중',
    fbInsightTitle: '선호도 자동학습 인사이트',
    fbPosLabel: '자주 저장한 키워드：',
    fbNegLabel: '비관심 감점 키워드：',
    fbEmpty: '「★ 저장」「✦ 글감저장」「✕ 관심없음」을 클릭하면 취향 가중치를 자동 학습합니다.',
    applyLearnedBtn: '⚡ 학습된 가중치 일괄 반영',
    weeklyTopHeading: '최근 글감 · 저장됨 · S급 상위 리스트',
    toastRegenStart: '소스를 다시 스캔하는 중…',
    toastRegenDone: (n) => `이번 호가 갱신되었습니다 (총 ${n}편)`,
    toastAttached: '현재 대화 입력창에 첨부되었습니다',
    toastLangSwitched: (label) => `언어가 ${label}로 전환되었습니다`,
    toastTopicSaved: (f) => `Obsidian 「${f}」에 저장되었습니다`,
    toastDismissed: '항목을 숨겼습니다 (유사 주제 가중치 하향)',
    toastUndoDone: '숨김을 취소하고 복원했습니다',
    toastWeeklyCopied: '주간 리포트 Markdown이 복사되었습니다',
    toastWeeklyExported: 'Obsidian 폴더에 주간 리포트가 저장되었습니다',
    toastProfileSaved: '환경설정이 저장되었습니다',
    toastSyncedNewIssue: (n, d, cnt) => `최신 제 ${n}호 (${d} · 총 ${cnt}편) 동기화 완료`,
    toastSyncedUpToDate: (n, d) => `이미 최신 호입니다 (#${n} · ${d})`,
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
  topicIds: new Set(),
  topicNotes: {},
  dismissedIds: new Set(),
  feedbackSummary: null,
  obsidianInboxFile: '',

  sourceFilter: 'ALL',  // 'ALL' | 'TIER_S' | 'SAVED' | 'TOPIC' | 'UNREAD' | 'WEEKLY' | <groupName>
  trackFilter: 'ALL',
  levelFilter: 'ALL',   // 'ALL' | 'L1' | 'L2' | 'L3'
  viewMode: 'RANKED',
  searchQuery: '',
  globalSearch: false,
  archiveSearchLoading: false,
  archiveSearchResults: [],

  // 一键存选题批注状态
  composingTopicId: null,
  composingInReader: false,
  topicDraftAngle: '',
  topicDraftNote: '',
  savingTopic: false,

  // 负反馈撤销状态
  lastDismissedId: null,
  lastDismissedDate: null,

  // 近7日盘点状态
  weeklyLoading: false,
  weeklyDigest: null,

  // 偏好设置抽屉状态
  settingsOpen: false,
  settingsTab: 'BASIC', // 'BASIC' | 'SOURCES' | 'TRACKS'
  settingsSaving: false,
  profileDraft: null,

  loading: true,
  regenerating: false,
  syncingArchive: false,
  toastMsg: '',
  toastUndoable: false,
  theme: 'light',
  canAttachContext: false,
  mobileRailOpen: false,

  // 客户端内嵌自适应阅读器状态
  activeItemId: null,
  activeItemDate: null,
  readerLoading: false,
  readerArticle: null,
  readerStyleMode: 'ORIGIN',
  readerTransMode: 'TRANS',
  readerExpanded: false,
};

let mcpApp = null;
let toastTimer = null;
let searchDebounceTimer = null;
let readerReqSeq = 0;
let langReqSeq = 0;
let searchReqSeq = 0;
let lastSilentSyncTs = 0;
const articleMemCache = new Map();
const editionMemCache = new Map();

function getShanghaiTodayStr() {
  try {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  } catch (_) {
    return new Date().toISOString().slice(0, 10);
  }
}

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

const SOURCE_LEVEL_I18N = {
  'zh-CN': {
    allShort: '全等级',
    L1: ['L1·一手', 'L1 一手权威：厂商官方发布、开源仓库源码、学术论文或官方统计，数据可直接核验'],
    L2: ['L2·精编', 'L2 专业二审：主流科技媒体报道、社群加精复盘或体系课程方法论，引用数据请注明作者口径'],
    L3: ['L3·风向', 'L3 社区风向：社媒热议、风向标短帖、独立博客或待核传闻，成稿引用前请回溯核对一手出处'],
  },
  'zh-TW': {
    allShort: '全等級',
    L1: ['L1·一手', 'L1 一手權威：官方發佈、開源倉庫原始碼、學術論文或官方統計，可直接核驗'],
    L2: ['L2·精編', 'L2 專業二審：主流媒體報導、社群加精複盤或體系方法論，引用數據請註明作者口徑'],
    L3: ['L3·風向', 'L3 社群風向：社媒熱議、風向標短帖、部落格或待核傳聞，引用前建議核對一手出處'],
  },
  ja: {
    allShort: '全レベル',
    L1: ['L1·一次', 'L1 一次情報：公式発表・OSSリポジトリ・査読論文・政府統計（直接検証可能）'],
    L2: ['L2·厳選', 'L2 専門メディア・厳選実践記・体系的知見（数値引用時は出典明記）'],
    L3: ['L3·動向', 'L3 SNS話題・コミュニティ速報・個人ブログ（引用前に一次情報の確認を推奨）'],
  },
  ko: {
    allShort: '전체등급',
    L1: ['L1·1차', 'L1 1차 출처: 공식 발표·오픈소스 저장소·논문·공식 통계 (직접 검증 가능)'],
    L2: ['L2·엄선', 'L2 전문 미디어 보도·엄선 실전 후기·체계적 방법론'],
    L3: ['L3·동향', 'L3 SNS 화제·커뮤니티 속보·개인 블로그 (인용 전 원출처 확인 권장)'],
  },
};

function resolveSourceLevelInfo(it) {
  const raw = String(it?.source_level || '').toUpperCase();
  const lvl = (raw === 'L1' || raw === 'L2' || raw === 'L3') ? raw : 'L2';
  const pack = SOURCE_LEVEL_I18N[state.lang] || SOURCE_LEVEL_I18N['zh-CN'];
  const [label, defaultTip] = pack[lvl] || pack.L2;
  const tip = (state.lang === 'zh-CN' && it?.source_level_note) ? `${label}｜${it.source_level_note}` : defaultTip;
  return { level: lvl, label, tip };
}

function t() {
  return I18N[state.lang] || I18N['zh-CN'];
}

function showToast(msg, undoable = false) {
  state.toastMsg = msg;
  state.toastUndoable = undoable;
  renderToast();
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    state.toastMsg = '';
    state.toastUndoable = false;
    renderToast();
  }, undoable ? 5000 : 2600);
}

function setTheme(themeName) {
  const next = themeName === 'dark' ? 'dark' : 'light';
  state.theme = next;
  document.documentElement.setAttribute('data-theme', next);
  try {
    applyDocumentTheme(next);
  } catch (_) {}
}

function syncUserMarks(marks) {
  if (!marks) return;
  state.readIds = new Set(marks.read_ids || []);
  state.savedIds = new Set(marks.saved_ids || []);
  state.topicIds = new Set(marks.topic_ids || []);
  state.topicNotes = marks.topic_notes || {};
  state.dismissedIds = new Set(marks.dismissed_ids || []);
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
  if (payload.feedback_summary) {
    state.feedbackSummary = payload.feedback_summary;
  }
  if (payload.obsidian_inbox_file !== undefined) {
    state.obsidianInboxFile = payload.obsidian_inbox_file || '';
  }
  if (payload.user_marks) {
    syncUserMarks(payload.user_marks);
  }
  if (payload.edition !== undefined) {
    state.edition = payload.edition;
    if (payload.edition && payload.edition.date) {
      state.selectedDate = payload.edition.date;
      editionMemCache.set(`${state.selectedDate}:${state.lang}`, payload.edition);
    }
    const validGroups = new Set(Object.keys(payload.edition?.counts || {}));
    if (
      !['ALL', 'TIER_S', 'UNREAD', 'SAVED', 'TOPIC', 'WEEKLY'].includes(state.sourceFilter) &&
      !validGroups.has(state.sourceFilter)
    ) {
      state.sourceFilter = 'ALL';
    }
    const validTracks = new Set(payload.edition?.track_names || []);
    if (state.trackFilter !== 'ALL' && validTracks.size > 0 && !validTracks.has(state.trackFilter)) {
      state.trackFilter = 'ALL';
    }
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
  if (state.sourceFilter === 'WEEKLY') state.sourceFilter = 'ALL';
  state.globalSearch = false;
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

async function openWeeklyDigest() {
  state.sourceFilter = 'WEEKLY';
  state.globalSearch = false;
  state.mobileRailOpen = false;
  state.weeklyLoading = true;
  renderApp();
  try {
    const data = await callServer('app_get_weekly_digest', { lang: state.lang, export_to_obsidian: false });
    state.weeklyLoading = false;
    if (data?.ok) {
      state.weeklyDigest = data;
      if (data.feedback_summary) state.feedbackSummary = data.feedback_summary;
    }
    renderApp();
  } catch (err) {
    state.weeklyLoading = false;
    showToast(err?.message || 'Weekly load failed');
    renderApp();
  }
}

async function copyWeeklyMarkdown() {
  const md = state.weeklyDigest?.markdown_report || '';
  if (!md) return;
  try {
    await navigator.clipboard.writeText(md);
    showToast(t().toastWeeklyCopied);
    return;
  } catch (_) {}
  const ta = document.createElement('textarea');
  ta.value = md;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  document.body.removeChild(ta);
  showToast(t().toastWeeklyCopied);
}

async function exportWeeklyToObsidian() {
  try {
    const data = await callServer('app_get_weekly_digest', { lang: state.lang, export_to_obsidian: true });
    if (data?.ok) {
      state.weeklyDigest = data;
      showToast(t().toastWeeklyExported);
      if (data.exported_obsidian_url) {
        await openExternalOrObsidian(data.exported_obsidian_url);
      }
    }
  } catch (err) {
    showToast(err?.message || 'Export failed');
  }
}

async function runGlobalArchiveSearch(queryStr) {
  const q = (queryStr || '').trim();
  const seq = ++searchReqSeq;
  if (!q) {
    state.archiveSearchResults = [];
    state.archiveSearchLoading = false;
    refreshStreamContainerOnly();
    return;
  }
  state.archiveSearchLoading = true;
  refreshStreamContainerOnly();
  try {
    const data = await callServer('app_search_archive', { query: q, lang: state.lang, limit: 45 });
    if (seq !== searchReqSeq) return;
    state.archiveSearchLoading = false;
    state.archiveSearchResults = data?.items || [];
    refreshStreamContainerOnly();
  } catch (_) {
    if (seq !== searchReqSeq) return;
    state.archiveSearchLoading = false;
    refreshStreamContainerOnly();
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
  const openDate = state.activeItemDate || state.selectedDate;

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
      const artKey = `${openDate}:${nextLang}:${openItemId}`;
      if (articleMemCache.has(artKey)) {
        tasks.push(Promise.resolve(articleMemCache.get(artKey)));
      } else {
        tasks.push(
          callServer('app_read_article', {
            item_id: openItemId,
            date: openDate || undefined,
            lang: nextLang,
          })
        );
      }
    } else {
      tasks.push(Promise.resolve(null));
    }

    if (state.sourceFilter === 'WEEKLY') {
      tasks.push(callServer('app_get_weekly_digest', { lang: nextLang, export_to_obsidian: false }));
    }

    const [dashData, artData, wkData] = await Promise.all(tasks);
    if (seq !== langReqSeq) return;
    state.switchingLang = false;

    if (openItemId && artData && artData.ok) {
      articleMemCache.set(`${openDate}:${nextLang}:${openItemId}`, artData);
      state.readerArticle = artData;
      state.readerLoading = false;
    } else if (openItemId) {
      state.readerLoading = false;
    }
    if (wkData?.ok) {
      state.weeklyDigest = wkData;
    }
    if (state.globalSearch && state.searchQuery.trim()) {
      runGlobalArchiveSearch(state.searchQuery);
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

async function syncLatestFromDisk({ silent = false } = {}) {
  if (!mcpApp || state.regenerating || state.syncingArchive) return;
  if (silent) {
    const nowMs = Date.now();
    if (nowMs - lastSilentSyncTs < 25000) return;
    lastSilentSyncTs = nowMs;
  } else {
    state.syncingArchive = true;
    renderApp();
  }

  const prevSelected = state.selectedDate;
  const prevTopArchive = state.archive?.[0]?.date || '';

  try {
    if (!silent) {
      editionMemCache.clear();
      articleMemCache.clear();
    }
    const data = await callServer('app_get_dashboard', { lang: state.lang });
    state.syncingArchive = false;
    if (!data) {
      if (!silent) renderApp();
      return;
    }

    const newTopDate = data?.archive?.[0]?.date || data?.selected_date || '';
    if (silent) {
      const hasNewerIssue = Boolean(newTopDate && prevTopArchive && newTopDate > prevTopArchive);
      if (!hasNewerIssue) return;
      editionMemCache.clear();
      const wasOnPreviousTop = !prevSelected || prevSelected === prevTopArchive;
      if (wasOnPreviousTop && !state.activeItemId && !state.settingsOpen && state.sourceFilter !== 'WEEKLY') {
        applyPayload(data);
        const ed = data.edition || {};
        showToast(t().toastSyncedNewIssue(ed.issue_number || 1, (ed.date || newTopDate).slice(5), ed.total_count || 0));
      } else if (Array.isArray(data.archive)) {
        state.archive = data.archive;
        renderApp();
      }
      return;
    }

    if (state.sourceFilter === 'WEEKLY') state.sourceFilter = 'ALL';
    state.globalSearch = false;
    state.activeItemId = null;
    state.readerArticle = null;
    applyPayload(data);

    const ed = data.edition || {};
    const shortD = (ed.date || newTopDate || '').slice(5);
    if (newTopDate && newTopDate !== prevSelected) {
      showToast(t().toastSyncedNewIssue(ed.issue_number || 1, shortD, ed.total_count || 0));
    } else {
      showToast(t().toastSyncedUpToDate(ed.issue_number || 1, shortD));
    }
  } catch (err) {
    state.syncingArchive = false;
    if (!silent) {
      showToast(err?.message || 'Sync failed');
      renderApp();
    }
  }
}

async function regenerateCurrent() {
  if (state.regenerating) return;
  state.regenerating = true;
  renderApp();
  showToast(t().toastRegenStart);
  try {
    const todayStr = getShanghaiTodayStr();
    const topArchDate = state.archive?.[0]?.date || '';
    // 若面板跨天未关且当前停留在旧的榜首日期，点「重新生成」默认生成今天的新刊而非重扫昨天
    const targetDate = (state.selectedDate && state.selectedDate === topArchDate && todayStr > topArchDate)
      ? todayStr
      : (state.selectedDate || undefined);
    const data = await callServer('app_regenerate_edition', {
      date: targetDate,
      lang: state.lang,
    });
    state.regenerating = false;
    editionMemCache.clear();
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
      date: state.selectedDate || undefined,
    });
    if (data?.user_marks) syncUserMarks(data.user_marks);
    if (data?.feedback_summary) state.feedbackSummary = data.feedback_summary;
    renderApp();
  } catch (_) {}
}

function openTopicComposer(itemId, inReader = false) {
  if (state.composingTopicId === itemId && state.composingInReader === inReader) {
    state.composingTopicId = null;
    state.composingInReader = false;
    renderApp();
    return;
  }
  const existing = state.topicNotes[itemId] || {};
  state.composingTopicId = itemId;
  state.composingInReader = inReader;
  state.topicDraftAngle = existing.angle || t().angles[0] || '';
  state.topicDraftNote = existing.note || '';
  renderApp();
  requestAnimationFrame(() => {
    const inp = document.getElementById('topic-note-input');
    if (inp) inp.focus();
  });
}

async function submitSaveToObsidian(itemId, openAfter = false) {
  if (!itemId || state.savingTopic) return;
  const itemObj = findVisibleItemById(itemId);
  const itemDate = itemObj?.edition_date || state.activeItemDate || state.selectedDate;
  state.savingTopic = true;
  renderApp();
  try {
    const data = await callServer('app_save_to_obsidian', {
      item_id: itemId,
      date: itemDate || undefined,
      angle: state.topicDraftAngle || '',
      note: state.topicDraftNote || '',
      open_after: Boolean(openAfter),
    });
    state.savingTopic = false;
    state.composingTopicId = null;
    state.composingInReader = false;
    if (data?.ok) {
      if (data.user_marks) syncUserMarks(data.user_marks);
      if (data.feedback_summary) state.feedbackSummary = data.feedback_summary;
      showToast(t().toastTopicSaved(data.file_name || '每日新知选题池.md'));
    }
    renderApp();
  } catch (err) {
    state.savingTopic = false;
    showToast(err?.message || 'Save failed');
    renderApp();
  }
}

async function dismissItem(itemId) {
  if (!itemId) return;
  const itemObj = findVisibleItemById(itemId);
  const itemDate = itemObj?.edition_date || state.selectedDate;
  state.dismissedIds.add(itemId);
  state.lastDismissedId = itemId;
  state.lastDismissedDate = itemDate;
  if (state.activeItemId === itemId) {
    closeReader();
  } else {
    renderApp();
  }
  showToast(t().toastDismissed, true);

  try {
    const data = await callServer('app_feedback_item', {
      item_id: itemId,
      date: itemDate || undefined,
      action: 'dismiss',
    });
    if (data?.user_marks) syncUserMarks(data.user_marks);
    if (data?.feedback_summary) state.feedbackSummary = data.feedback_summary;
    renderApp();
  } catch (_) {}
}

async function undoDismissItem() {
  const itemId = state.lastDismissedId;
  if (!itemId) return;
  const itemDate = state.lastDismissedDate || state.selectedDate;
  state.dismissedIds.delete(itemId);
  state.lastDismissedId = null;
  showToast(t().toastUndoDone, false);
  renderApp();

  try {
    const data = await callServer('app_feedback_item', {
      item_id: itemId,
      date: itemDate || undefined,
      action: 'undo_dismiss',
    });
    if (data?.user_marks) syncUserMarks(data.user_marks);
    if (data?.feedback_summary) state.feedbackSummary = data.feedback_summary;
    const dash = await callServer('app_get_dashboard', { date: state.selectedDate || undefined, lang: state.lang });
    if (dash) applyPayload(dash);
  } catch (_) {}
}

// ---------------------------------------------------------------------------
// ⚙ 偏好与信源设置抽屉逻辑
// ---------------------------------------------------------------------------

async function openSettingsDrawer(initialTab = 'BASIC') {
  state.settingsOpen = true;
  state.settingsTab = initialTab;
  renderApp();
  try {
    const data = await callServer('app_get_profile', {});
    if (data?.ok && data.profile) {
      state.profileDraft = JSON.parse(JSON.stringify(data.profile));
      if (!state.profileDraft.github_trending) {
        state.profileDraft.github_trending = {
          enabled: true,
          group_name: 'GitHub开源',
          queries: ['mcp-server OR agent-skills OR claude-code'],
          min_stars: 25,
          created_within_days: 14,
          limit: 6,
        };
      }
      if (data.feedback_summary) state.feedbackSummary = data.feedback_summary;
      renderApp();
    }
  } catch (err) {
    showToast(err?.message || 'Failed to load profile');
  }
}

async function saveProfileSettings(rebuildNow = false, applyLearned = false) {
  if (state.settingsSaving) return;
  state.settingsSaving = true;
  renderApp();
  try {
    const data = await callServer('app_save_profile', {
      profile_data: state.profileDraft || undefined,
      apply_learned: Boolean(applyLearned),
      rebuild_now: Boolean(rebuildNow),
      date: state.selectedDate || undefined,
      lang: state.lang,
    });
    state.settingsSaving = false;
    if (data?.ok) {
      state.profileDraft = JSON.parse(JSON.stringify(data.profile));
      if (data.feedback_summary) state.feedbackSummary = data.feedback_summary;
      editionMemCache.clear();
      if (!applyLearned) {
        state.settingsOpen = false;
      }
      if (data.dashboard) {
        applyPayload(data.dashboard);
      } else {
        renderApp();
      }
      showToast(rebuildNow ? t().toastRegenDone(data.dashboard?.edition?.total_count || 0) : t().toastProfileSaved);
    } else {
      renderApp();
    }
  } catch (err) {
    state.settingsSaving = false;
    showToast(err?.message || 'Save failed');
    renderApp();
  }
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

function findVisibleItemById(itemId) {
  const fromEd = (state.edition?.items || []).find((x) => x.id === itemId);
  if (fromEd) return fromEd;
  const fromSearch = (state.archiveSearchResults || []).find((x) => x.id === itemId);
  if (fromSearch) return fromSearch;
  const fromWeekly = (state.weeklyDigest?.highlights || []).find((x) => x.id === itemId);
  return fromWeekly || null;
}

async function openInReader(itemId, forceRefresh = false, explicitDate = null) {
  if (!itemId) return;
  const seq = ++readerReqSeq;
  const itemObj = findVisibleItemById(itemId);
  const itemDate = explicitDate || itemObj?.edition_date || state.selectedDate;

  state.activeItemId = itemId;
  state.activeItemDate = itemDate;
  state.composingInReader = false;
  state.mobileRailOpen = false;

  if (!state.readIds.has(itemId)) {
    markItem(itemId, 'read', true);
  }

  const cacheKey = `${itemDate}:${state.lang}:${itemId}`;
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
      date: itemDate || undefined,
      force_refresh: Boolean(forceRefresh),
      lang: state.lang,
    });
    if (seq !== readerReqSeq) return;
    state.readerLoading = false;
    if (data && data.ok) {
      articleMemCache.set(cacheKey, data);
      state.readerArticle = data;
    } else {
      state.readerArticle = {
        ok: true,
        item_id: itemId,
        style_kind: 'external_only',
        style_label: itemObj?.source_badge || '',
        title: itemObj?.title || '',
        author: itemObj?.source_badge || '',
        published_at: '',
        original_html: `<div class="fallback-snapshot"><p>${escapeHtml(itemObj?.summary || '')}</p></div>`,
        clean_html: `<div class="fallback-snapshot"><p>${escapeHtml(itemObj?.summary || '')}</p></div>`,
        toc: [],
        lazy_images: [],
        source_url: itemObj?.url || '',
        obsidian_url: itemObj?.obsidian_url || '',
        why_me: itemObj?.why_me || '',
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
  state.activeItemDate = null;
  state.readerArticle = null;
  state.readerLoading = false;
  state.readerExpanded = false;
  state.composingInReader = false;
  renderApp();
}

function stepReaderArticle(delta) {
  const list = getActiveListItems();
  if (!list.length || !state.activeItemId) return;
  const idx = list.findIndex((x) => x.id === state.activeItemId);
  const nextIdx = idx + delta;
  if (nextIdx >= 0 && nextIdx < list.length) {
    const nextItem = list[nextIdx];
    openInReader(nextItem.id, false, nextItem.edition_date || null);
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
        margin-right: 4px;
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
      margin: 0 0 1.35em;
      padding: 12px 16px;
      border-left: 3.5px solid ${accent};
      background: ${calloutBg};
      border-radius: 8px;
    }
    .callout-title { font-weight: 700; font-size: 13.5px; color: ${accent}; margin-bottom: 5px; }
    .callout-body { font-size: 13.8px; color: ${ink2}; }
    .wiki-chip {
      display: inline-block;
      background: ${calloutBg};
      color: ${accent};
      padding: 1px 7px;
      border-radius: 5px;
      font-size: 12.5px;
      font-weight: 500;
      margin: 2px 4px 2px 0;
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
  const sl = resolveSourceLevelInfo(item);
  const md = [
    `【${state.edition?.brand_title || '每日新知'}】${item.title}`,
    `- 来源：[${sl.label}] ${item.source_badge}（${item.relevance_tier}·${item.relevance_score}）`,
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
    if (h === 'github.com') return 'GitHub';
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
  const items = (state.edition?.items || []).filter((it) => !state.dismissedIds.has(it.id));
  const q = state.searchQuery.trim().toLowerCase();
  return items.filter((it) => {
    if (state.sourceFilter === 'TIER_S' && it.relevance_tier !== 'S') return false;
    if (state.sourceFilter === 'UNREAD' && state.readIds.has(it.id)) return false;
    if (state.sourceFilter === 'SAVED' && !state.savedIds.has(it.id)) return false;
    if (state.sourceFilter === 'TOPIC' && !state.topicIds.has(it.id)) return false;
    if (
      !['ALL', 'TIER_S', 'UNREAD', 'SAVED', 'TOPIC', 'WEEKLY'].includes(state.sourceFilter) &&
      it.source_group !== state.sourceFilter
    ) {
      return false;
    }
    if (state.trackFilter !== 'ALL' && it.track !== state.trackFilter) {
      return false;
    }
    if (state.levelFilter !== 'ALL' && resolveSourceLevelInfo(it).level !== state.levelFilter) {
      return false;
    }
    if (q && !state.globalSearch) {
      const sl = resolveSourceLevelInfo(it);
      const hay = `${it.title || ''} ${it.orig_title || ''} ${it.summary || ''} ${it.why_me || ''} ${it.source_badge || ''} ${sl.level} ${sl.label} ${it.author || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function getActiveListItems() {
  if (state.sourceFilter === 'WEEKLY') {
    return (state.weeklyDigest?.highlights || []).filter((it) => !state.dismissedIds.has(it.id));
  }
  if (state.globalSearch && state.searchQuery.trim()) {
    return (state.archiveSearchResults || []).filter((it) => !state.dismissedIds.has(it.id));
  }
  return getFilteredItems();
}

function renderTopicComposerHtml(itemId) {
  const ui = t();
  return `
    <div class="topic-composer" data-composer-for="${escapeHtml(itemId)}">
      <div class="composer-angles">
        <span class="composer-label">${escapeHtml(ui.angleLabel)}</span>
        ${ui.angles.map((ang) => `
          <button type="button" class="angle-chip ${state.topicDraftAngle === ang ? 'active' : ''}" data-action="pick-angle" data-angle="${escapeHtml(ang)}">
            ${escapeHtml(ang)}
          </button>
        `).join('')}
      </div>
      <div class="composer-input-row">
        <input id="topic-note-input" class="composer-input" type="text" placeholder="${escapeHtml(ui.notePlaceholder)}" value="${escapeHtml(state.topicDraftNote)}" data-item-id="${escapeHtml(itemId)}" />
        <button type="button" class="primary-solid-btn" data-action="submit-topic" data-id="${escapeHtml(itemId)}" data-open="0" ${state.savingTopic ? 'disabled' : ''}>
          ${escapeHtml(ui.saveToObsBtn)}
        </button>
        <button type="button" class="ghost-btn" data-action="submit-topic" data-id="${escapeHtml(itemId)}" data-open="1" ${state.savingTopic ? 'disabled' : ''}>
          ${escapeHtml(ui.saveAndOpenBtn)}
        </button>
        <button type="button" class="ghost-btn" data-action="cancel-topic">
          ${escapeHtml(ui.cancelBtn)}
        </button>
      </div>
    </div>
  `;
}

function renderCardHtml(it, rankIndex) {
  const ui = t();
  const isRead = state.readIds.has(it.id);
  const isSaved = state.savedIds.has(it.id);
  const isTopic = state.topicIds.has(it.id);
  const topicNoteObj = state.topicNotes[it.id] || null;
  const isActive = state.activeItemId === it.id;
  const isComposing = state.composingTopicId === it.id && !state.composingInReader;
  const tier = it.relevance_tier || 'A';
  const score = it.relevance_score || 75;
  const srcLvl = resolveSourceLevelInfo(it);
  const webUrl = it.web_url || (it.url && !it.url.startsWith('obsidian://') ? it.url : '');
  const domainLabel = extractDomainLabel(webUrl || it.url);
  const related = Array.isArray(it.related_sources) ? it.related_sources : [];
  const edDateAttr = it.edition_date ? `data-date="${escapeHtml(it.edition_date)}"` : '';

  return `
    <article class="feed-card ${isRead ? 'is-read' : ''} ${isActive ? 'is-active-reading' : ''}" data-item-id="${escapeHtml(it.id)}">
      <div class="card-meta">
        <div class="meta-left">
          <span class="tier-badge tier-${escapeHtml(tier.toLowerCase())}" title="${escapeHtml(ui.scoreTitle(score))}">
            ${escapeHtml(tier)} · ${score}
          </span>
          <span class="src-level-badge src-level-${escapeHtml(srcLvl.level.toLowerCase())}" title="${escapeHtml(srcLvl.tip)}">
            ${escapeHtml(srcLvl.label)}
          </span>
          ${it.short_date ? `<span class="issue-date-pill">${escapeHtml(it.short_date)} #${it.issue_number || 1}</span>` : ''}
          <span class="source-pill">${escapeHtml(it.source_badge || it.source_group)}</span>
          <span class="track-pill">${escapeHtml(it.track || '')}</span>
          ${isRead ? `<span class="read-pill">${escapeHtml(ui.readBadge)}</span>` : ''}
        </div>
        <div class="meta-right">
          <span class="read-time">${escapeHtml(ui.minutes(it.read_minutes || 4))}</span>
          <button type="button" class="icon-btn ${isSaved ? 'is-saved' : ''}" data-action="toggle-save" data-id="${escapeHtml(it.id)}">
            ${escapeHtml(isSaved ? ui.savedBtn : ui.saveBtn)}
          </button>
          <button type="button" class="icon-btn ${isTopic ? 'is-topic' : ''}" data-action="open-topic" data-id="${escapeHtml(it.id)}" data-in-reader="0">
            ${escapeHtml(isTopic ? ui.topicSavedBtn : ui.topicBtn)}
          </button>
          ${state.canAttachContext ? `<button type="button" class="icon-btn" data-action="attach" data-id="${escapeHtml(it.id)}" title="${escapeHtml(ui.attachTitle)}">${escapeHtml(ui.attachBtn)}</button>` : ''}
        </div>
      </div>

      <h3 class="card-title">
        <a href="#read-${escapeHtml(it.id)}" data-action="open-reader" data-id="${escapeHtml(it.id)}" ${edDateAttr}>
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

      ${isTopic && topicNoteObj && !isComposing ? `
        <div class="saved-topic-banner">
          <span>
            <strong>${escapeHtml(ui.savedTopicPrefix)}${topicNoteObj.angle ? ` [${escapeHtml(topicNoteObj.angle)}]` : ''}</strong>
            ${topicNoteObj.note ? `：${escapeHtml(topicNoteObj.note)}` : ''}
          </span>
          <button type="button" class="icon-btn" data-action="open-topic" data-id="${escapeHtml(it.id)}" data-in-reader="0">✎</button>
        </div>
      ` : ''}

      ${isComposing ? renderTopicComposerHtml(it.id) : ''}

      <div class="card-footer">
        <div class="jump-actions">
          <button type="button" class="jump-link inline-read-btn" data-action="open-reader" data-id="${escapeHtml(it.id)}" ${edDateAttr}>
            ${escapeHtml(ui.readInline)}
          </button>
          <button type="button" class="jump-link topic-jump-btn" data-action="open-topic" data-id="${escapeHtml(it.id)}" data-in-reader="0">
            ${escapeHtml(isTopic ? ui.topicSavedBtn : ui.topicBtn)}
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

          <span class="footer-right-group">
            <button type="button" class="subtle-toggle" data-action="toggle-read" data-id="${escapeHtml(it.id)}">
              ${escapeHtml(isRead ? ui.markUnread : ui.markRead)}
            </button>
            <button type="button" class="dismiss-btn" data-action="dismiss-item" data-id="${escapeHtml(it.id)}">
              ${escapeHtml(ui.dismissBtn)}
            </button>
          </span>
        </div>

        ${related.length > 0 ? `
          <div class="cluster-row">
            <span class="cluster-label">${escapeHtml(ui.clusterLabel)}</span>
            ${related.map((r) => {
              const rsl = resolveSourceLevelInfo(r);
              return `
              <button type="button" class="cluster-chip" data-action="open-link" data-url="${escapeHtml(r.url)}" data-id="${escapeHtml(it.id)}" title="${escapeHtml(r.title)}">
                ↗ [${escapeHtml(rsl.level)}] ${escapeHtml(r.source_badge)}
              </button>
              `;
            }).join('')}
          </div>
        ` : ''}
      </div>
    </article>
  `;
}

function renderStreamHtml(filteredItems) {
  const ui = t();
  if (state.globalSearch && state.searchQuery.trim()) {
    const hits = (state.archiveSearchResults || []).filter((it) => !state.dismissedIds.has(it.id));
    return `
      <div class="archive-search-banner">
        <span><strong>${escapeHtml(ui.globalSearchBanner(state.searchQuery.trim(), hits.length))}</strong></span>
        <button type="button" class="ghost-btn" data-action="exit-global-search">${escapeHtml(ui.exitGlobalSearch)}</button>
      </div>
      ${state.archiveSearchLoading ? `
        <div class="empty-box"><div class="spinner"></div><p>${escapeHtml(ui.loadingStream)}</p></div>
      ` : hits.length === 0 ? `
        <div class="empty-box"><p>${escapeHtml(ui.emptyFilter)}</p></div>
      ` : `
        <div class="cards-stack">${hits.map((it, idx) => renderCardHtml(it, idx + 1)).join('')}</div>
      `}
    `;
  }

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

function renderWeeklyDigestViewHtml() {
  const ui = t();
  if (state.weeklyLoading || !state.weeklyDigest) {
    return `<div class="empty-box" style="margin-top:20px;"><div class="spinner"></div><p>${escapeHtml(ui.loadingStream)}</p></div>`;
  }
  const wk = state.weeklyDigest;
  const fb = wk.feedback_summary || state.feedbackSummary || {};
  const highlights = (wk.highlights || []).filter((it) => !state.dismissedIds.has(it.id));

  return `
    <div class="weekly-header">
      <div class="weekly-title-block">
        <div class="issue-kicker">${escapeHtml(ui.weeklyKicker(wk.edition_count || 0, wk.date_range || ''))}</div>
        <h1>${escapeHtml(ui.weeklyTitle)}</h1>
      </div>
      <div class="weekly-actions">
        <button type="button" class="ghost-btn" data-action="set-source" data-value="ALL">${escapeHtml(ui.backTodayBtn)}</button>
        <button type="button" class="ghost-btn" data-action="copy-weekly">${escapeHtml(ui.copyWeeklyBtn)}</button>
        <button type="button" class="primary-solid-btn" data-action="export-weekly">${escapeHtml(ui.exportWeeklyBtn)}</button>
      </div>
    </div>

    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(ui.kpiTotal)}</div>
        <div class="kpi-val">${wk.total_items || 0}</div>
        <div class="kpi-sub">${escapeHtml(ui.kpiTotalSub(wk.edition_count || 0))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(ui.kpiTierS)}</div>
        <div class="kpi-val accent">${wk.tier_s_count || 0}</div>
        <div class="kpi-sub">${escapeHtml(ui.kpiTierSSub)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(ui.kpiTopics)}</div>
        <div class="kpi-val ok">${wk.topic_count || 0}</div>
        <div class="kpi-sub">${escapeHtml(ui.kpiTopicsSub(wk.saved_count || 0))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(ui.kpiRead)}</div>
        <div class="kpi-val">${wk.read_count || 0}</div>
        <div class="kpi-sub">${escapeHtml(ui.kpiReadSub(wk.total_minutes || 0))}</div>
      </div>
    </section>

    <section class="weekly-panels-row">
      <div class="panel-box">
        <div class="panel-box-title">
          <span>${escapeHtml(ui.trackDistTitle)}</span>
        </div>
        ${(wk.track_stats || []).map((r) => `
          <div class="track-bar-row">
            <div class="track-bar-meta">
              <span><strong>${escapeHtml(r.track)}</strong></span>
              <span>${r.count} 篇 · S级 ${r.s_count} (${r.pct}%)</span>
            </div>
            <div class="track-bar-track">
              <div class="track-bar-fill" style="width:${Math.max(5, r.pct)}%"></div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="panel-box">
        <div class="panel-box-title">
          <span>${escapeHtml(ui.fbInsightTitle)}</span>
          ${fb.has_recommendations ? `
            <button type="button" class="ghost-btn" data-action="apply-learned-weights">${escapeHtml(ui.applyLearnedBtn)}</button>
          ` : ''}
        </div>
        ${(fb.positive_top?.length || fb.negative_top?.length) ? `
          ${fb.positive_top?.length ? `
            <div class="cfg-hint">${escapeHtml(ui.fbPosLabel)}</div>
            <div class="token-pills-wrap">
              ${fb.positive_top.map((x) => `<span class="pos-token">+ ${escapeHtml(x.token)} (${x.count})</span>`).join('')}
            </div>
          ` : ''}
          ${fb.negative_top?.length ? `
            <div class="cfg-hint">${escapeHtml(ui.fbNegLabel)}</div>
            <div class="token-pills-wrap">
              ${fb.negative_top.map((x) => `<span class="neg-token">− ${escapeHtml(x.token)} (${x.count})</span>`).join('')}
            </div>
          ` : ''}
        ` : `<p class="cfg-hint" style="margin:6px 0 0; line-height:1.6;">${escapeHtml(ui.fbEmpty)}</p>`}
      </div>
    </section>

    <section class="track-section">
      <div class="section-heading">
        <h2>${escapeHtml(ui.weeklyTopHeading)}</h2>
        <span class="section-count">${escapeHtml(ui.sectionCount(highlights.length))}</span>
      </div>
      <div class="cards-stack">
        ${highlights.map((it, idx) => renderCardHtml(it, idx + 1)).join('')}
      </div>
    </section>
  `;
}

function renderSettingsDrawerHtml() {
  if (!state.settingsOpen) return '';
  const p = state.profileDraft;
  const fb = state.feedbackSummary || {};
  const gh = p?.github_trending || {};
  const ima = p?.ima || {};
  const vaults = Array.isArray(p?.obsidian_vaults) ? p.obsidian_vaults : [];
  const rssList = Array.isArray(p?.rss_sources) ? p.rss_sources : [];
  const tracks = Array.isArray(p?.tracks) ? p.tracks : [];

  return `
    <div class="drawer-backdrop">
      <aside class="settings-drawer">
        <div class="drawer-header">
          <h2>⚙ 偏好与信源可视化配置</h2>
          <button type="button" class="ghost-btn" data-action="close-settings">✕ 关闭</button>
        </div>

        <div class="drawer-tabs">
          <button type="button" class="tab-chip ${state.settingsTab === 'BASIC' ? 'active' : ''}" data-action="set-cfg-tab" data-tab="BASIC">
            ① 基础与选题回流
          </button>
          <button type="button" class="tab-chip ${state.settingsTab === 'SOURCES' ? 'active' : ''}" data-action="set-cfg-tab" data-tab="SOURCES">
            ② 信源开关与仓库
          </button>
          <button type="button" class="tab-chip ${state.settingsTab === 'TRACKS' ? 'active' : ''}" data-action="set-cfg-tab" data-tab="TRACKS">
            ③ 赛道权重与自学习 ${fb.has_recommendations ? '●' : ''}
          </button>
        </div>

        <div class="drawer-body">
          ${!p ? `<div class="empty-box"><div class="spinner"></div><p>正在读取 profile.json…</p></div>` : state.settingsTab === 'BASIC' ? `
            <div class="cfg-card">
              <div class="cfg-card-title">刊头与排期设置</div>
              <div class="cfg-grid-2">
                <div class="cfg-field">
                  <label>内参名称 (brand_title)</label>
                  <input type="text" data-cfg="brand_title" value="${escapeHtml(p.brand_title || '')}" />
                </div>
                <div class="cfg-field">
                  <label>刊头定位语 (masthead_kicker)</label>
                  <input type="text" data-cfg="masthead_kicker" value="${escapeHtml(p.masthead_kicker || '')}" />
                </div>
              </div>
              <div class="cfg-field">
                <label>左侧栏副标题 (brand_subtitle)</label>
                <input type="text" data-cfg="brand_subtitle" value="${escapeHtml(p.brand_subtitle || '')}" />
              </div>
              <div class="cfg-grid-3">
                <div class="cfg-field">
                  <label>每日出刊时间 (北京时间)</label>
                  <input type="time" data-cfg="schedule_time" value="${escapeHtml(p.schedule_time || '11:00')}" />
                </div>
                <div class="cfg-field">
                  <label>增量回溯窗口 (小时)</label>
                  <input type="number" min="6" max="168" data-cfg-num="lookback_hours" value="${p.lookback_hours || 32}" />
                </div>
                <div class="cfg-field">
                  <label>单期精选篇数上限</label>
                  <input type="number" min="5" max="80" data-cfg-num="max_total_items" value="${p.max_total_items || 30}" />
                </div>
              </div>
              <div class="cfg-hint">修改每日出刊时间后，会自动同步更新本机 Automations 定时触发配置。</div>
            </div>

            <div class="cfg-card">
              <div class="cfg-card-title">✦ 一键「存选题」Obsidian 回流目标文件</div>
              <div class="cfg-field">
                <label>选题池 Markdown 文件路径 (支持 ~/ 相对主目录)</label>
                <input type="text" data-cfg="obsidian_inbox_file" value="${escapeHtml(p.obsidian_inbox_file || '')}" placeholder="~/Documents/MyObsidianVault/每日新知选题池.md" />
              </div>
              <div class="cfg-hint">在卡片或右侧阅读器点击「✦ 存选题」时，会自动按日期分级追加待办卡片至该文件，无需手动建表。</div>
            </div>
          ` : state.settingsTab === 'SOURCES' ? `
            <div class="cfg-card">
              <div class="cfg-card-head">
                <label class="switch-label">
                  <input type="checkbox" data-cfg-gh-bool="enabled" ${gh.enabled !== false ? 'checked' : ''} />
                  <span>启用 GitHub 热门新开源 AI 仓库扫描（支持 README 分屏直读）</span>
                </label>
              </div>
              <div class="cfg-grid-3">
                <div class="cfg-field">
                  <label>最低 Star 门槛</label>
                  <input type="number" min="5" max="5000" data-cfg-gh-num="min_stars" value="${gh.min_stars || 25}" />
                </div>
                <div class="cfg-field">
                  <label>新仓创建天数内</label>
                  <input type="number" min="3" max="90" data-cfg-gh-num="created_within_days" value="${gh.created_within_days || 14}" />
                </div>
                <div class="cfg-field">
                  <label>单期收录上限</label>
                  <input type="number" min="2" max="15" data-cfg-gh-num="limit" value="${gh.limit || 6}" />
                </div>
              </div>
              <div class="cfg-field">
                <label>GitHub 检索主题式（每行一条）</label>
                <textarea data-cfg-gh-queries="1">${escapeHtml((gh.queries || []).join('\n'))}</textarea>
              </div>
            </div>

            <div class="cfg-card">
              <div class="cfg-card-head">
                <span class="cfg-card-title">本地 Obsidian 知识库接入</span>
                <button type="button" class="ghost-btn" data-action="cfg-add-vault">+ 新增本地库</button>
              </div>
              ${vaults.map((v, idx) => `
                <div class="cfg-subitem">
                  <div class="cfg-row-inline">
                    <label class="switch-label">
                      <input type="checkbox" data-vault-idx="${idx}" data-vault-bool="enabled" ${v.enabled ? 'checked' : ''} />
                      <span>启用「${escapeHtml(v.name || '知识库')}」</span>
                    </label>
                    <button type="button" class="danger-link-btn" data-action="cfg-del-vault" data-idx="${idx}">删除</button>
                  </div>
                  <div class="cfg-grid-2">
                    <div class="cfg-field">
                      <label>显示名称</label>
                      <input type="text" data-vault-idx="${idx}" data-vault-str="name" value="${escapeHtml(v.name || '')}" />
                    </div>
                    <div class="cfg-field">
                      <label>本地文件夹路径</label>
                      <input type="text" data-vault-idx="${idx}" data-vault-str="path" value="${escapeHtml(v.path || '')}" />
                    </div>
                  </div>
                  <div class="cfg-grid-2">
                    <div class="cfg-field">
                      <label>每日采集子目录 (选填)</label>
                      <input type="text" data-vault-idx="${idx}" data-vault-str="daily_log_subdir" value="${escapeHtml(v.daily_log_subdir || '')}" />
                    </div>
                    <div class="cfg-field">
                      <label>笔记扫描子目录 (选填)</label>
                      <input type="text" data-vault-idx="${idx}" data-vault-str="notes_subdir" value="${escapeHtml(v.notes_subdir || '')}" />
                    </div>
                  </div>
                  <div class="cfg-field">
                    <label>内部会议/私密排除词（逗号分隔，命中即跳过不入刊）</label>
                    <input type="text" data-vault-idx="${idx}" data-vault-csv="exclude_keywords" value="${escapeHtml((v.exclude_keywords || []).join(', '))}" />
                  </div>
                </div>
              `).join('')}
            </div>

            <div class="cfg-card">
              <div class="cfg-card-title">社区热榜与可选 IMA 知识库</div>
              <div class="cfg-grid-2">
                <label class="switch-label">
                  <input type="checkbox" data-cfg-bool="enable_hacker_news" ${p.enable_hacker_news !== false ? 'checked' : ''} />
                  <span>接入 Hacker News 高赞 AI 讨论</span>
                </label>
                <label class="switch-label">
                  <input type="checkbox" data-cfg-ima-bool="enabled" ${ima.enabled ? 'checked' : ''} />
                  <span>接入腾讯 IMA 知识库</span>
                </label>
              </div>
              ${ima.enabled ? `
                <div class="cfg-grid-2">
                  <div class="cfg-field">
                    <label>IMA 知识库名称</label>
                    <input type="text" data-cfg-ima-str="knowledge_base_name" value="${escapeHtml(ima.knowledge_base_name || '')}" />
                  </div>
                  <div class="cfg-field">
                    <label>单次最多拉取篇数</label>
                    <input type="number" min="3" max="40" data-cfg-ima-num="max_items" value="${ima.max_items || 15}" />
                  </div>
                </div>
              ` : ''}
            </div>

            <div class="cfg-card">
              <div class="cfg-card-head">
                <span class="cfg-card-title">公开 RSS / Atom 一手信源 (${rssList.length})</span>
                <button type="button" class="ghost-btn" data-action="cfg-add-rss">+ 新增 RSS</button>
              </div>
              ${rssList.map((r, idx) => `
                <div class="rss-row">
                  <input type="text" placeholder="名称" data-rss-idx="${idx}" data-rss-str="name" value="${escapeHtml(r.name || '')}" style="border:1px solid var(--line-strong);border-radius:6px;padding:4px 7px;background:var(--bg);color:var(--ink);font-size:12px;" />
                  <input type="text" placeholder="https://.../rss.xml" data-rss-idx="${idx}" data-rss-str="url" value="${escapeHtml(r.url || '')}" style="border:1px solid var(--line-strong);border-radius:6px;padding:4px 7px;background:var(--bg);color:var(--ink);font-size:12px;" />
                  <input type="number" min="1" max="15" title="单源上限" data-rss-idx="${idx}" data-rss-num="limit" value="${r.limit || 5}" style="border:1px solid var(--line-strong);border-radius:6px;padding:4px 6px;background:var(--bg);color:var(--ink);font-size:12px;" />
                  <button type="button" class="danger-link-btn" data-action="cfg-del-rss" data-idx="${idx}">✕</button>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="cfg-card">
              <div class="cfg-card-head">
                <span class="cfg-card-title">偏好自学习状态（已折叠 ${fb.dismissed_count || 0} 条）</span>
                <button type="button" class="primary-solid-btn" data-action="apply-learned-weights" ${fb.has_recommendations ? '' : 'disabled'}>
                  ⚡ 一键采纳推荐权重与热词
                </button>
              </div>
              ${(fb.weight_adjustments?.length || fb.new_keyword_candidates?.length || fb.mute_word_candidates?.length) ? `
                <div class="cfg-hint">
                  ${fb.weight_adjustments?.map((a) => `方向「${escapeHtml(a.track)}」建议权重 ${a.current} → ${a.recommended}`).join(' · ')}
                  ${fb.new_keyword_candidates?.length ? ` | 建议新增正向词：${escapeHtml(fb.new_keyword_candidates.join(', '))}` : ''}
                  ${fb.mute_word_candidates?.length ? ` | 建议屏蔽词：${escapeHtml(fb.mute_word_candidates.join(', '))}` : ''}
                </div>
              ` : `<div class="cfg-hint">随着你日常点击「★ 收藏」「✦ 存选题」与「✕ 少推此类」，此处会自动生成权重微调与新关键词建议。</div>`}
            </div>

            <div class="cfg-card">
              <div class="cfg-card-head">
                <span class="cfg-card-title">个人业务关注方向与权重 (${tracks.length})</span>
                <button type="button" class="ghost-btn" data-action="cfg-add-track">+ 新增方向</button>
              </div>
              ${tracks.map((trk, idx) => `
                <div class="cfg-subitem">
                  <div class="cfg-row-inline">
                    <strong>方向 #${idx + 1}</strong>
                    <button type="button" class="danger-link-btn" data-action="cfg-del-track" data-idx="${idx}">删除</button>
                  </div>
                  <div class="cfg-grid-2">
                    <div class="cfg-field">
                      <label>方向名称</label>
                      <input type="text" data-trk-idx="${idx}" data-trk-str="track" value="${escapeHtml(trk.track || '')}" />
                    </div>
                    <div class="cfg-field">
                      <label>基础相关度权重 (5–45)</label>
                      <input type="number" min="5" max="45" data-trk-idx="${idx}" data-trk-num="weight" value="${trk.weight || 20}" />
                    </div>
                  </div>
                  <div class="cfg-field">
                    <label>命中加分关键词（逗号分隔）</label>
                    <textarea data-trk-idx="${idx}" data-trk-csv="keywords">${escapeHtml((trk.keywords || []).join(', '))}</textarea>
                  </div>
                </div>
              `).join('')}
            </div>

            <div class="cfg-card">
              <div class="cfg-card-title">营销噪音与报名水帖屏蔽词</div>
              <div class="cfg-field">
                <label>标题或导语命中任意词即自动跳过（逗号分隔）</label>
                <textarea data-cfg-csv="promo_skip_words">${escapeHtml((p.promo_skip_words || []).join(', '))}</textarea>
              </div>
            </div>
          `}
        </div>

        <div class="drawer-footer">
          <button type="button" class="ghost-btn" data-action="close-settings">取消</button>
          <button type="button" class="ghost-btn" data-action="save-settings" data-rebuild="0" ${state.settingsSaving ? 'disabled' : ''}>
            💾 仅保存配置
          </button>
          <button type="button" class="primary-solid-btn" data-action="save-settings" data-rebuild="1" ${state.settingsSaving ? 'disabled' : ''}>
            ${state.settingsSaving ? '正在保存处理…' : '💾 保存并重跑本期'}
          </button>
        </div>
      </aside>
    </div>
  `;
}

function renderReaderPaneHtml(activeList) {
  if (!state.activeItemId) return '';
  const ui = t();

  const curIdx = activeList.findIndex((x) => x.id === state.activeItemId);
  const hasPrev = curIdx > 0;
  const hasNext = curIdx >= 0 && curIdx < activeList.length - 1;
  const isSaved = state.savedIds.has(state.activeItemId);
  const isTopic = state.topicIds.has(state.activeItemId);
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
          <button type="button" class="reader-nav-btn ${isTopic ? 'is-topic' : ''}" data-action="open-topic" data-id="${escapeHtml(state.activeItemId)}" data-in-reader="1">
            ${escapeHtml(isTopic ? ui.topicSavedBtn : ui.topicBtn)}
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
                ${(() => {
                  const rsl = resolveSourceLevelInfo(art);
                  return `<span class="src-level-badge src-level-${escapeHtml(rsl.level.toLowerCase())}" title="${escapeHtml(rsl.tip)}">${escapeHtml(rsl.label)}</span>`;
                })()}
                ${art.author ? `<span>${escapeHtml(ui.authorLabel)}<strong>${escapeHtml(art.author)}</strong></span>` : ''}
                ${art.published_at ? `<span>${escapeHtml(ui.pubLabel)}${escapeHtml(art.published_at)}</span>` : ''}
              </div>
              ${dispWhy ? `
                <div class="reader-why-banner">
                  <strong>${escapeHtml(ui.whyLabel)}：</strong>${escapeHtml(dispWhy)}
                </div>
              ` : ''}
              ${state.composingInReader && state.composingTopicId === state.activeItemId ? renderTopicComposerHtml(state.activeItemId) : ''}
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
  if (!state.toastMsg) {
    el.innerHTML = '';
    return;
  }
  el.innerHTML = `
    <div class="toast-pill">
      <span>${escapeHtml(state.toastMsg)}</span>
      ${state.toastUndoable ? `<button type="button" class="toast-undo-btn" data-action="undo-dismiss">${escapeHtml(t().undoBtn)}</button>` : ''}
    </div>
  `;
}

function refreshStreamContainerOnly() {
  const container = document.getElementById('stream-container-box');
  if (!container) return;
  container.innerHTML = renderStreamHtml(getFilteredItems());
}

function bindLiveInputs(root) {
  const searchEl = root.querySelector('#search-input');
  if (searchEl) {
    searchEl.addEventListener('input', (ev) => {
      state.searchQuery = ev.target.value;
      if (state.globalSearch) {
        if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
          runGlobalArchiveSearch(state.searchQuery);
        }, 180);
      } else {
        refreshStreamContainerOnly();
      }
    });
  }

  const topicInput = root.querySelector('#topic-note-input');
  if (topicInput) {
    topicInput.addEventListener('input', (ev) => {
      state.topicDraftNote = ev.target.value;
    });
    topicInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        submitSaveToObsidian(topicInput.getAttribute('data-item-id'), false);
      }
    });
  }

  // Settings Drawer live bindings (zero full-page re-render while typing)
  const drawer = root.querySelector('.settings-drawer');
  if (drawer && state.profileDraft) {
    drawer.addEventListener('input', (ev) => {
      const el = ev.target;
      const p = state.profileDraft;
      if (!p) return;
      const splitCsv = (s) => s.split(/[,，\n]/).map((x) => x.trim()).filter(Boolean);

      if (el.hasAttribute('data-cfg')) {
        p[el.getAttribute('data-cfg')] = el.value;
      } else if (el.hasAttribute('data-cfg-num')) {
        p[el.getAttribute('data-cfg-num')] = Number(el.value) || 0;
      } else if (el.hasAttribute('data-cfg-csv')) {
        p[el.getAttribute('data-cfg-csv')] = splitCsv(el.value);
      } else if (el.hasAttribute('data-cfg-gh-num')) {
        p.github_trending = p.github_trending || {};
        p.github_trending[el.getAttribute('data-cfg-gh-num')] = Number(el.value) || 10;
      } else if (el.hasAttribute('data-cfg-gh-queries')) {
        p.github_trending = p.github_trending || {};
        p.github_trending.queries = el.value.split('\n').map((x) => x.trim()).filter(Boolean);
      } else if (el.hasAttribute('data-cfg-ima-str')) {
        p.ima = p.ima || {};
        p.ima[el.getAttribute('data-cfg-ima-str')] = el.value;
      } else if (el.hasAttribute('data-cfg-ima-num')) {
        p.ima = p.ima || {};
        p.ima[el.getAttribute('data-cfg-ima-num')] = Number(el.value) || 15;
      } else if (el.hasAttribute('data-vault-idx')) {
        const idx = Number(el.getAttribute('data-vault-idx'));
        const v = p.obsidian_vaults?.[idx];
        if (!v) return;
        if (el.hasAttribute('data-vault-str')) v[el.getAttribute('data-vault-str')] = el.value;
        if (el.hasAttribute('data-vault-csv')) v[el.getAttribute('data-vault-csv')] = splitCsv(el.value);
      } else if (el.hasAttribute('data-rss-idx')) {
        const idx = Number(el.getAttribute('data-rss-idx'));
        const r = p.rss_sources?.[idx];
        if (!r) return;
        if (el.hasAttribute('data-rss-str')) r[el.getAttribute('data-rss-str')] = el.value;
        if (el.hasAttribute('data-rss-num')) r[el.getAttribute('data-rss-num')] = Number(el.value) || 5;
      } else if (el.hasAttribute('data-trk-idx')) {
        const idx = Number(el.getAttribute('data-trk-idx'));
        const trk = p.tracks?.[idx];
        if (!trk) return;
        if (el.hasAttribute('data-trk-str')) trk[el.getAttribute('data-trk-str')] = el.value;
        if (el.hasAttribute('data-trk-num')) trk[el.getAttribute('data-trk-num')] = Number(el.value) || 20;
        if (el.hasAttribute('data-trk-csv')) trk[el.getAttribute('data-trk-csv')] = splitCsv(el.value);
      }
    });

    drawer.addEventListener('change', (ev) => {
      const el = ev.target;
      const p = state.profileDraft;
      if (!p || el.type !== 'checkbox') return;
      if (el.hasAttribute('data-cfg-bool')) {
        p[el.getAttribute('data-cfg-bool')] = el.checked;
      } else if (el.hasAttribute('data-cfg-gh-bool')) {
        p.github_trending = p.github_trending || {};
        p.github_trending[el.getAttribute('data-cfg-gh-bool')] = el.checked;
      } else if (el.hasAttribute('data-cfg-ima-bool')) {
        p.ima = p.ima || {};
        p.ima[el.getAttribute('data-cfg-ima-bool')] = el.checked;
        renderApp();
      } else if (el.hasAttribute('data-vault-bool')) {
        const idx = Number(el.getAttribute('data-vault-idx'));
        if (p.obsidian_vaults?.[idx]) {
          p.obsidian_vaults[idx][el.getAttribute('data-vault-bool')] = el.checked;
          renderApp();
        }
      }
    });
  }
}

function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;
  const ui = t();

  const prevMainStage = root.querySelector('.main-stage');
  const prevMainScroll = prevMainStage ? prevMainStage.scrollTop : 0;
  const prevDrawerBody = root.querySelector('.drawer-body');
  const prevDrawerScroll = prevDrawerBody ? prevDrawerBody.scrollTop : 0;

  const ed = state.edition;
  const counts = ed?.counts || {};
  const countEntries = Object.entries(counts);
  const brandTitle = ed?.brand_title || '每日新知';
  const brandSub = ed?.brand_subtitle || 'Obsidian · GitHub · Web';
  const mastheadKicker = ed?.masthead_kicker || 'AI Brief';
  const trackNames = Array.isArray(ed?.track_names) && ed.track_names.length
    ? ed.track_names
    : [...new Set((ed?.items || []).map((x) => x.track).filter(Boolean))];
  const allItems = (ed?.items || []).filter((x) => !state.dismissedIds.has(x.id));
  const sCount = allItems.filter((x) => x.relevance_tier === 'S').length;
  const savedInEdition = allItems.filter((x) => state.savedIds.has(x.id)).length;
  const topicInEdition = allItems.filter((x) => state.topicIds.has(x.id)).length;
  const unreadCount = allItems.filter((x) => !state.readIds.has(x.id)).length;
  const filtered = getFilteredItems();
  const activeList = getActiveListItems();

  const hasReader = Boolean(state.activeItemId);
  const isWeekly = state.sourceFilter === 'WEEKLY';
  const hasRecs = Boolean(state.feedbackSummary?.has_recommendations);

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
          <button type="button" class="quick-item ${state.sourceFilter === 'ALL' && !state.globalSearch ? 'active' : ''}" data-action="set-source" data-value="ALL">
            <span>${escapeHtml(ui.allSelected)}</span>
            <span class="quick-num">${allItems.length}</span>
          </button>
          <button type="button" class="quick-item ${state.sourceFilter === 'TIER_S' ? 'active' : ''}" data-action="set-source" data-value="TIER_S">
            <span>${escapeHtml(ui.tierSMust)}</span>
            <span class="quick-num accent-num">${sCount}</span>
          </button>
          <button type="button" class="quick-item ${state.sourceFilter === 'SAVED' ? 'active' : ''}" data-action="set-source" data-value="SAVED">
            <span>${escapeHtml(ui.savedInIssue)}</span>
            <span class="quick-num">${savedInEdition}</span>
          </button>
          <button type="button" class="quick-item ${state.sourceFilter === 'TOPIC' ? 'active' : ''}" data-action="set-source" data-value="TOPIC">
            <span>${escapeHtml(ui.topicInIssue)}</span>
            <span class="quick-num ok-num">${topicInEdition}</span>
          </button>
          <button type="button" class="quick-item ${isWeekly ? 'active' : ''}" data-action="open-weekly">
            <span>${escapeHtml(ui.weeklyNav)}</span>
            <span class="quick-num">7d</span>
          </button>
        </div>

        <div class="rail-section-row">
          <span class="rail-section-label">${escapeHtml(ui.archiveLabel)}</span>
          <button type="button" class="rail-sync-btn ${state.syncingArchive ? 'is-busy' : ''}" data-action="sync-latest" title="${escapeHtml(ui.syncArchiveTip)}" ${state.syncingArchive ? 'disabled' : ''}>
            ${escapeHtml(state.syncingArchive ? ui.syncArchiveBusy : ui.syncArchiveBtn)}
          </button>
        </div>
        <div class="archive-list">
          ${state.archive.length === 0 ? `<div class="archive-empty">${escapeHtml(ui.archiveEmpty)}</div>` : state.archive.map((row) => `
            <button type="button" class="archive-item ${!isWeekly && row.date === state.selectedDate ? 'active' : ''}" data-action="select-date" data-date="${escapeHtml(row.date)}">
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
          <button type="button" class="rail-settings-btn" data-action="open-settings">
            <span>${escapeHtml(ui.settingsFullBtn)}</span>
            ${hasRecs ? '<span class="rec-dot" title="有可采纳的偏好权重建议"></span>' : ''}
          </button>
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
              <button type="button" class="ghost-btn" data-action="open-settings">
                ${escapeHtml(ui.settingsBtn)}${hasRecs ? ' ●' : ''}
              </button>
              <button type="button" class="ghost-btn" data-action="toggle-theme">
                ${escapeHtml(state.theme === 'dark' ? ui.themeLight : ui.themeDark)}
              </button>
              <button type="button" class="regen-btn ${state.regenerating ? 'is-busy' : ''}" data-action="regenerate" ${state.regenerating ? 'disabled' : ''}>
                ${escapeHtml(state.regenerating ? ui.regenBusy : ui.regenBtn)}
              </button>
            </div>
          </div>

          ${isWeekly ? renderWeeklyDigestViewHtml() : `
            ${ed ? `
              <header class="masthead">
                <div class="issue-kicker">${escapeHtml(ui.issuePrefix(ed.issue_number || 1, mastheadKicker))}</div>
                <h1 class="display-date">${escapeHtml(ed.display_date || ed.date)}</h1>
                <div class="masthead-stats">
                  ${countEntries.map(([gName, cnt]) => `<span>${escapeHtml(gName)} ${cnt}</span><span class="dot">·</span>`).join('')}
                  <span>${escapeHtml(ui.issueStats(allItems.length, ed.total_minutes || 0))}</span>
                </div>
              </header>

              <section class="lead-digest">
                <div class="digest-kicker">${escapeHtml(ui.digestKicker)}</div>
                <p class="digest-body">${escapeHtml(ed.lead_summary || '')}</p>
              </section>

              <section class="toolbar">
                <div class="filter-tabs">
                  ${[
                    ['ALL', ui.tabAll(allItems.length)],
                    ['TIER_S', ui.tabTierS(sCount)],
                    ...countEntries.map(([gName, cnt]) => [gName, `${gName} (${cnt})`]),
                    ['UNREAD', ui.tabUnread(unreadCount)],
                  ].map(([val, label]) => `
                    <button type="button" class="tab-chip ${state.sourceFilter === val && !state.globalSearch ? 'active' : ''}" data-action="set-source" data-value="${escapeHtml(val)}">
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
                    <div class="mode-switch" title="按三级信源质量筛选 (L1一手 / L2精编 / L3风向)">
                      ${(() => {
                        const pack = SOURCE_LEVEL_I18N[state.lang] || SOURCE_LEVEL_I18N['zh-CN'];
                        return [
                          ['ALL', pack.allShort, '显示全部等级信源'],
                          ['L1', 'L1', pack.L1[1]],
                          ['L2', 'L2', pack.L2[1]],
                          ['L3', 'L3', pack.L3[1]],
                        ].map(([lv, lbl, tip]) => `
                          <button type="button" class="mode-btn ${state.levelFilter === lv ? 'active' : ''}" data-action="set-level" data-value="${lv}" title="${escapeHtml(tip)}">${escapeHtml(lbl)}</button>
                        `).join('');
                      })()}
                    </div>
                    <div class="search-wrap">
                      <input id="search-input" type="search" placeholder="${escapeHtml(ui.searchPlaceholder)}" value="${escapeHtml(state.searchQuery)}" />
                      <button type="button" class="global-search-toggle ${state.globalSearch ? 'active' : ''}" data-action="toggle-global-search" title="跨所有往期归档全文检索">
                        ${escapeHtml(ui.globalSearchBtn)}
                      </button>
                    </div>
                    <div class="mode-switch">
                      <button type="button" class="mode-btn ${state.viewMode === 'RANKED' ? 'active' : ''}" data-action="set-view" data-value="RANKED">${escapeHtml(ui.viewRanked)}</button>
                      <button type="button" class="mode-btn ${state.viewMode === 'GROUPED' ? 'active' : ''}" data-action="set-view" data-value="GROUPED">${escapeHtml(ui.viewGrouped)}</button>
                    </div>
                  </div>
                </div>
              </section>
            ` : ''}

            <section id="stream-container-box" class="stream-container">
              ${renderStreamHtml(filtered)}
            </section>
          `}
        </div>
      </main>

      ${renderReaderPaneHtml(activeList)}
    </div>
    ${renderSettingsDrawerHtml()}
  `;

  const nextMainStage = root.querySelector('.main-stage');
  if (nextMainStage && prevMainScroll > 0) {
    nextMainStage.scrollTop = prevMainScroll;
  }
  const nextDrawerBody = root.querySelector('.drawer-body');
  if (nextDrawerBody && prevDrawerScroll > 0) {
    nextDrawerBody.scrollTop = prevDrawerScroll;
  }

  if (hasReader && state.readerArticle && !state.readerLoading) {
    mountReaderShadowDom();
  }

  bindLiveInputs(root);
}

document.addEventListener('click', (ev) => {
  if (ev.target && ev.target.classList && ev.target.classList.contains('drawer-backdrop')) {
    state.settingsOpen = false;
    renderApp();
    return;
  }
  const btn = ev.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.getAttribute('data-action');

  if (action === 'set-lang') {
    switchLanguage(btn.getAttribute('data-lang'));
  } else if (action === 'open-reader') {
    ev.preventDefault();
    openInReader(btn.getAttribute('data-id'), false, btn.getAttribute('data-date') || null);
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
  } else if (action === 'sync-latest') {
    syncLatestFromDisk({ silent: false });
  } else if (action === 'regenerate') {
    regenerateCurrent();
  } else if (action === 'set-source') {
    state.sourceFilter = btn.getAttribute('data-value') || 'ALL';
    state.globalSearch = false;
    state.mobileRailOpen = false;
    renderApp();
  } else if (action === 'open-weekly') {
    openWeeklyDigest();
  } else if (action === 'copy-weekly') {
    copyWeeklyMarkdown();
  } else if (action === 'export-weekly') {
    exportWeeklyToObsidian();
  } else if (action === 'toggle-global-search') {
    state.globalSearch = !state.globalSearch;
    renderApp();
    if (state.globalSearch && state.searchQuery.trim()) {
      runGlobalArchiveSearch(state.searchQuery);
    }
    requestAnimationFrame(() => {
      const inp = document.getElementById('search-input');
      if (inp) inp.focus();
    });
  } else if (action === 'exit-global-search') {
    state.globalSearch = false;
    state.searchQuery = '';
    renderApp();
  } else if (action === 'set-track') {
    state.trackFilter = btn.getAttribute('data-value') || 'ALL';
    renderApp();
  } else if (action === 'set-level') {
    state.levelFilter = btn.getAttribute('data-value') || 'ALL';
    renderApp();
  } else if (action === 'set-view') {
    state.viewMode = btn.getAttribute('data-value') || 'RANKED';
    renderApp();
  } else if (action === 'reset-filters') {
    state.sourceFilter = 'ALL';
    state.trackFilter = 'ALL';
    state.levelFilter = 'ALL';
    state.searchQuery = '';
    state.globalSearch = false;
    renderApp();
  } else if (action === 'toggle-save') {
    markItem(btn.getAttribute('data-id'), 'saved');
  } else if (action === 'toggle-read') {
    markItem(btn.getAttribute('data-id'), 'read');
  } else if (action === 'open-topic') {
    openTopicComposer(btn.getAttribute('data-id'), btn.getAttribute('data-in-reader') === '1');
  } else if (action === 'pick-angle') {
    const ang = btn.getAttribute('data-angle') || '';
    state.topicDraftAngle = state.topicDraftAngle === ang ? '' : ang;
    renderApp();
    requestAnimationFrame(() => {
      const inp = document.getElementById('topic-note-input');
      if (inp) inp.focus();
    });
  } else if (action === 'submit-topic') {
    submitSaveToObsidian(btn.getAttribute('data-id'), btn.getAttribute('data-open') === '1');
  } else if (action === 'cancel-topic') {
    state.composingTopicId = null;
    state.composingInReader = false;
    renderApp();
  } else if (action === 'dismiss-item') {
    dismissItem(btn.getAttribute('data-id'));
  } else if (action === 'undo-dismiss') {
    undoDismissItem();
  } else if (action === 'open-settings') {
    openSettingsDrawer(state.feedbackSummary?.has_recommendations ? 'TRACKS' : 'BASIC');
  } else if (action === 'close-settings' || action === 'backdrop-close') {
    state.settingsOpen = false;
    renderApp();
  } else if (action === 'set-cfg-tab') {
    state.settingsTab = btn.getAttribute('data-tab') || 'BASIC';
    renderApp();
  } else if (action === 'cfg-add-vault') {
    if (state.profileDraft) {
      state.profileDraft.obsidian_vaults = state.profileDraft.obsidian_vaults || [];
      state.profileDraft.obsidian_vaults.push({
        enabled: true,
        name: '新本地知识库',
        id_prefix: 'obs',
        path: '~/Documents/MyObsidianVault',
        daily_log_subdir: '',
        notes_subdir: '',
        exclude_content_types: [],
        exclude_keywords: [],
      });
      renderApp();
    }
  } else if (action === 'cfg-del-vault') {
    const idx = Number(btn.getAttribute('data-idx'));
    if (state.profileDraft?.obsidian_vaults) {
      state.profileDraft.obsidian_vaults.splice(idx, 1);
      renderApp();
    }
  } else if (action === 'cfg-add-rss') {
    if (state.profileDraft) {
      state.profileDraft.rss_sources = state.profileDraft.rss_sources || [];
      state.profileDraft.rss_sources.push({ name: '新订阅源', url: 'https://', tier: 'T1', lang: 'zh', limit: 5 });
      renderApp();
    }
  } else if (action === 'cfg-del-rss') {
    const idx = Number(btn.getAttribute('data-idx'));
    if (state.profileDraft?.rss_sources) {
      state.profileDraft.rss_sources.splice(idx, 1);
      renderApp();
    }
  } else if (action === 'cfg-add-track') {
    if (state.profileDraft) {
      state.profileDraft.tracks = state.profileDraft.tracks || [];
      state.profileDraft.tracks.push({ track: '新关注方向', weight: 20, keywords: ['ai', 'agent'] });
      renderApp();
    }
  } else if (action === 'cfg-del-track') {
    const idx = Number(btn.getAttribute('data-idx'));
    if (state.profileDraft?.tracks && state.profileDraft.tracks.length > 1) {
      state.profileDraft.tracks.splice(idx, 1);
      renderApp();
    }
  } else if (action === 'save-settings') {
    saveProfileSettings(btn.getAttribute('data-rebuild') === '1', false);
  } else if (action === 'apply-learned-weights') {
    saveProfileSettings(false, true);
  } else if (action === 'attach') {
    const id = btn.getAttribute('data-id');
    const item = findVisibleItemById(id);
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
  const tag = (ev.target?.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea') {
    if (ev.key === 'Escape' && state.composingTopicId) {
      state.composingTopicId = null;
      state.composingInReader = false;
      renderApp();
    }
    return;
  }
  if (ev.key === 'Escape') {
    if (state.settingsOpen) {
      state.settingsOpen = false;
      renderApp();
      return;
    }
    if (!state.activeItemId) return;
    if (state.readerExpanded) {
      state.readerExpanded = false;
      renderApp();
    } else {
      closeReader();
    }
  } else if (state.activeItemId && ev.key === 'j') {
    stepReaderArticle(1);
  } else if (state.activeItemId && ev.key === 'k') {
    stepReaderArticle(-1);
  }
});

async function bootstrap() {
  renderApp();
  try {
    mcpApp = new App(
      { name: 'daily-brief-ui', version: '1.2.0' },
      {},
      { autoResize: false }
    );

    mcpApp.ontoolresult = (result) => {
      if (result?.structuredContent) {
        applyPayload(result.structuredContent);
      }
    };

    mcpApp.onhostcontextchanged = (ctx) => {
      if (ctx?.theme) setTheme(ctx.theme);
      if (ctx?.styles?.variables) {
        try { applyHostStyleVariables(ctx.styles.variables); } catch (_) {}
      }
    };

    await mcpApp.connect();
    const initCtx = mcpApp.getHostContext?.();
    if (initCtx?.theme) setTheme(initCtx.theme);
    const caps = mcpApp.getHostCapabilities?.();
    state.canAttachContext = Boolean(caps?.updateModelContext);

    const data = await callServer('app_get_dashboard', {});
    if (data) applyPayload(data);

    // 面板常驻不关时：切回窗口焦点或每 60 秒静默检查本机是否刚生成了新一天刊次
    window.addEventListener('focus', () => syncLatestFromDisk({ silent: true }));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') syncLatestFromDisk({ silent: true });
    });
    setInterval(() => {
      if (document.visibilityState === 'visible') syncLatestFromDisk({ silent: true });
    }, 60000);
  } catch (_) {
    state.loading = false;
    renderApp();
  }
}

bootstrap();
