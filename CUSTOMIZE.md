# 把它改成你的行业与知识库 (CUSTOMIZE.md)

在 `v1.2.0` 中，你可以直接点击《每日新知》面板顶栏或左下角的 **「⚙ 偏好设置」** 抽屉，在可视化表单里直接修改全部配置并点 **「💾 保存并重跑本期」** 立即生效；也依然可以直接编辑 `~/.gemini/config/plugins/daily-brief/profile.json`。

---

## 1. 配置一键「✦ 存选题」回流的 Obsidian 文件路径

`obsidian_inbox_file` 指定点击卡片或阅读器里的 **「✦ 存选题」** 时，灵感与批注自动写入哪份本地 Markdown 文件：

```json
"obsidian_inbox_file": "~/Documents/MyObsidianVault/每日新知选题池.md"
```

- 文件不存在时会自动创建标题与导语，后续每次保存按 `## YYYY-MM-DD` 日期归类追加 `- [ ]` 待办卡片；
- 若该路径位于本地 Obsidian 仓库内（上级目录含 `.obsidian`），点 **「存入并打开」** 会自动通过 `obsidian://open` 协议定位到该笔记。

---

## 2. 接入你的本地 Obsidian 知识库

在 `obsidian_vaults` 数组里可以配置一个或多个本地 Obsidian 仓库，把 `"enabled"` 改为 `true`：

```json
"obsidian_vaults": [
  {
    "enabled": true,
    "name": "个人阅读库",
    "id_prefix": "obs",
    "path": "~/Documents/ReadingVault",
    "daily_log_subdir": "",
    "notes_subdir": "",
    "exclude_content_types": ["工作会议", "商务洽谈", "内部周会"],
    "exclude_keywords": ["商务报价", "合同草稿", "内部纪要"]
  }
]
```

- `path`：支持 `~` 缩写路径，自动扫描最近 `lookback_hours` 小时内新增或更新的 `.md` 笔记（自动跳过 `.obsidian`、`00-` 索引页与附件管理目录）。
- `daily_log_subdir`：如果你的库每天有一份类似 `80-每日采集/2026-11-28.md` 的双链汇总日志，填上子目录名后会优先按双链精确抓取当日新增。
- `exclude_content_types` / `exclude_keywords`：如果你的笔记库里混有内部会议录音或私人事务，填上对应标签或词根即可在扫描阶段自动剔除。

---

## 3. 配置 GitHub 热门新开源仓库扫描

`github_trending` 控制每日检索哪些方向的近期高增长开源项目（无需配置 GitHub Token，若环境变量中存在 `GITHUB_TOKEN` 则自动复用更高配额）：

```json
"github_trending": {
  "enabled": true,
  "group_name": "GitHub开源",
  "queries": [
    "mcp-server OR agent-skills OR claude-code OR codex",
    "ai-agent OR llm-workflow OR obsidian-plugin"
  ],
  "min_stars": 25,
  "created_within_days": 14,
  "limit": 6
}
```

如果做纯非技术行业（如法律合规、财税、消费品牌），可在偏好设置里直接关闭该开关。

---

## 4. 替换你的行业 RSS 信源

在 `rss_sources` 数组里增删任意标准 RSS 2.0 或 Atom 订阅地址：

```json
{
  "id": "my-industry-feed",
  "name": "行业周刊",
  "url": "https://example.com/feed.xml",
  "tier": "T1",
  "lang": "zh",
  "limit": 6
}
```

---

## 5. 定制「相关度打分尺子」（`tracks`）与负反馈自调优

`tracks` 数组决定哪条资讯能拿 **S 级（86 分以上）** 排在第一屏，以及每张卡片底下那句 **「与我何干」** 怎么写：

```json
{
  "track": "跨境选品与供应链",
  "weight": 26,
  "keywords": ["tiktok shop", "亚马逊", "选品", "物流", "关税", "独立站", "roi"],
  "why_templates": [
    "涉及平台政策或选品算账变化，可对照检查当前在售链接利润率。",
    "可整理进本周团队选品复盘会参考。"
  ]
}
```

- 建议保留 **3 到 4 个方向**，最核心的主业方向 `weight` 设 `25–28`，泛行业背景设 `15–18`。
- 日常阅读时点击 **`★ 收藏`**、**`✦ 存选题`** 或 **`✕ 少推此类`**，系统会在本地 `state.json` 中累积正负特征词得分，并在「⚙ 偏好设置 → 赛道权重与自学习」中提供一键采纳写回按钮。

---

## 6. 可选：接入腾讯 IMA 个人知识库

如果你日常把微信公众号文章收藏进腾讯 IMA 知识库：
1. 将 IMA OpenAPI 的只读凭据分别保存在 `~/.config/ima/client_id` 与 `~/.config/ima/api_key`（权限设为 `chmod 600`）；
2. 在「⚙ 偏好设置」或 `profile.json` 中将 `ima.enabled` 设为 `true`，并把 `ima.knowledge_base_name` 改为你在 IMA 中的知识库准确名称。
