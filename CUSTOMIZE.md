# 把它改成你的行业与知识库 (CUSTOMIZE.md)

安装完成后，打开 `~/.gemini/config/plugins/daily-brief/profile.json` 即可定制全部行为，无需改动任何 Python 或前端代码。改完保存后，在《每日新知》右上角点一下 **「↻ 重新生成」** 立即生效。

---

## 1. 接入你的本地 Obsidian 知识库

在 `obsidian_vaults` 数组里可以配置一个或多个本地 Obsidian 仓库，把 `"enabled"` 改为 `true`：

```json
"obsidian_vaults": [
  {
    "enabled": true,
    "name": "个人阅读库",
    "path": "~/Documents/ReadingVault",
    "daily_log_subdir": "",
    "notes_subdir": "",
    "exclude_content_types": ["工作会议", "商务洽谈", "内部周会"],
    "exclude_keywords": ["商务报价", "合同草稿", "内部纪要"]
  }
]
```

- `path`：支持 `~` 缩写路径，自动扫描最近 `lookback_hours` 小时内新增或更新的 `.md` 笔记（自动跳过 `.obsidian`、`00-` 索引页与附件管理目录）。
- `daily_log_subdir`：如果你的库每天有一份类似 `80-每日采集/2026-11-27.md` 的双链汇总日志，填上子目录名后会优先按双链精确抓取当日新增。
- `exclude_content_types` / `exclude_keywords`：如果你的笔记库里混有内部会议录音或私人事务，填上对应标签或词根即可在扫描阶段自动剔除。

---

## 2. 替换你的行业 RSS 信源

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

如果做非科技行业（例如法律合规、跨境电商、宏观投研），可以把 `"enable_hacker_news"` 设为 `false`，防止混入通用编程热帖。

---

## 3. 定制你的「相关度打分尺子」（`tracks`）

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
- 当每日 11:00 定时任务运行时，Antigravity Agent 还会读取 `tracks` 为当天排在前面的重点卡片逐条手写更具体的「与我何干」判断。

---

## 4. 可选：接入腾讯 IMA 个人知识库

如果你日常把微信公众号文章收藏进腾讯 IMA 知识库：
1. 将 IMA OpenAPI 的只读凭据分别保存在 `~/.config/ima/client_id` 与 `~/.config/ima/api_key`（权限设为 `chmod 600`）；
2. 在 `profile.json` 中将 `ima.enabled` 设为 `true`，并把 `ima.knowledge_base_name` 改为你在 IMA 中的知识库准确名称。
