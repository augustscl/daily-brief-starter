---
name: daily-brief-curator
description: >-
  读取插件根目录 profile.json 里的个人知识库路径、关注方向与排除规则，检索全网与 X 平台热门资讯并生成精修版《每日新知》。当用户或每日定时任务要求生成、更新或定制《每日新知》时使用。
---

# 每日新知主编工作流 (Daily Brief Curator)

1. 读取 `~/.gemini/config/plugins/daily-brief/profile.json` 确认当前用户设定的核心业务方向（`tracks`）与输出风格。
2. 使用 `search_web` 围绕用户的核心方向检索过去 24 小时 X 平台（`domain="x.com"`）及主流媒体的高价值动态，将 6–10 条核实带有真实 URL 的信号写入 `~/.gemini/antigravity/plugin_data/daily-brief/web_signals/<YYYY-MM-DD>.json`。
3. 运行 `~/.gemini/config/plugins/daily-brief/.venv/bin/python ~/.gemini/config/plugins/daily-brief/scripts/collect_and_build.py --data-dir ~/.gemini/antigravity/plugin_data/daily-brief` 合并本地 Obsidian 库与全网信号。
4. 审阅生成的当日 `editions/<YYYY-MM-DD>.json`，按「标题自洽、答案前置摘要、每条一句具体实操『与我何干』、剔除空洞套话」原则精修今日总述与高分条目，并复核三级信源角标 `source_level`（`L1` 官方一手/开源仓库/论文统计；`L2` 专业媒体/加精复盘；`L3` 社媒热议/风向标短帖/待核传闻），写入 `editorial_overrides/<YYYY-MM-DD>.json` 后重跑一次脚本生效。
