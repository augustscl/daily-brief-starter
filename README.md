# 每日新知 (Daily Brief Starter for Antigravity)

一套运行在 **Google Antigravity 2.0 桌面端（`v2.34.0+`）** 左侧边栏的个人定制内参工作台插件（当前版本 **`v1.3.0`**）。

不需要装 Docker、不需要配 PostgreSQL 数据库、也不需要额外买第三方大模型 API Key：每天定时扫描你本机的 **Obsidian 知识库新增笔记**、**GitHub 热门新开源仓库**、可选 **腾讯 IMA 知识库** 与 **全网 / X 热门资讯**，按你自己的业务相关度打分聚簇成刊；点击任意标题即可在客户端右侧 **64% 分屏抽屉**里直读正文或一键存入本地 Obsidian 选题池。

![每日新知左侧栏全屏内参工作台](docs/preview-dashboard.webp)

![点击任意标题在右侧分屏抽屉直读原版排版与本地笔记](docs/preview-reader.webp)

---

## 一、最快安装法（连手动下载都不用，直接发给 Antigravity）

打开 **Antigravity 桌面端**（任意工作区窗口），直接把下面这段话复制发给对话框里的 Agent，它会自动拉取仓库、询问你的定制方向并完成全部安装：

```text
请将 https://github.com/augustscl/daily-brief-starter.git 克隆到 ~/Downloads/daily-brief-starter（若本机未配 git 可直接下载最新 Release 压缩包解压），读取其中的 README.md、CUSTOMIZE.md 和 profile.example.json，帮我在本机安装并定制《每日新知》左侧栏全屏插件。

在修改配置前，先向我确认 4 个问题：
1. 我电脑上要接入哪几个本地 Obsidian 知识库或 Markdown 文件夹（以及选题池回流保存到哪份 .md 文件、有没有需要排除的内部会议关键词）；
2. 我眼下最关心的 3-4 个核心业务或学习方向是什么（用来帮我生成专属的相关度打分词典和「与我何干」实操提示）；
3. 我平时常看的行业公众号、博客、GitHub 主题词或 RSS 地址有哪些（没特别指定就先用默认高质量 AI 信源）；
4. 每天自动扫描出刊定在几点最顺手（默认北京时间 11:00）。

等我回复确认后，请自动执行 bash install.sh 完成独立环境安装，写入我的 ~/.gemini/config/plugins/daily-brief/profile.json，现场实跑生成今天第 1 期内容，并告诉我在哪里点开面板和开启定时开关。
```

---

## 二、命令行手动一键安装（macOS / Linux）

前置条件：已安装 **Antigravity 桌面端（`v2.34.0+`）** 与 **Python 3.10+**（前端 `ui/app.html` 已预编译打包，无需安装 Node.js）。

```bash
git clone https://github.com/augustscl/daily-brief-starter.git
cd daily-brief-starter
bash install.sh
```

> 若未配置 Git，也可直接在右侧 **[Releases](https://github.com/augustscl/daily-brief-starter/releases/latest)** 下载 `daily-brief-starter.zip` 解压后执行 `bash install.sh`。

脚本会自动完成 5 件事：
1. 将插件文件同步至 `~/.gemini/config/plugins/daily-brief/`；
2. 初始化个人配置文件 `~/.gemini/config/plugins/daily-brief/profile.json`（后续升级保留已有个人配置）；
3. 在插件目录内创建独立 `.venv` 虚拟环境并仅安装 `mcp` 与 `Pillow`；
4. 创建每日 11:00 定时任务模板 `~/.gemini/config/sidecars/daily-brief-11am/sidecar.json`；
5. 立即拉取内置公开信源生成第 1 期示范刊次。

安装跑完后：
- 在 Antigravity 桌面端按 **`Cmd + R`**（Windows 按 `Ctrl + R`）刷新窗口；
- 点击左侧边栏 **`Plugins` → `每日新知`**，即可展开全屏纸感内参工作台；
- 如需调整信源、关键词权重或出刊时间，直接点面板内的 **`⚙ 偏好设置`** 可视化修改并保存；
- 如需开启每天自动出刊，点左侧边栏 **`Automations`**，打开 **`每日新知 11:00 自动出刊`** 开关即可。

---

## 三、核心特性（含 `v1.3.0` 全新升级）

- **L1 / L2 / L3 三级信源质量角标与一键筛选（v1.3.0 新增）**：每张卡片与阅读器自动标识信源等级（`L1·一手` 官方公告/开源源码/论文统计、`L2·精编` 头部媒体与加精复盘、`L3·风向` 社媒热议与风向标短帖），顶栏支持按 `全等级 / L1 / L2 / L3` 瞬时过滤，存入 Obsidian 选题池与周报时同步带入等级标签。
- **往期归档一键「↻ 刷新」+ 跨天静默自动同步（v1.3.0 新增）**：面板跨天常驻不关闭时，切回窗口焦点或每 60 秒自动静默检测本机新出刊 JSON 并平滑切换；左侧归档栏旁同步提供 `↻ 刷新` 按钮，毫秒级读取最新已落盘刊次而无需重复抓取。
- **一键「✦ 存选题」回流本地 Obsidian（v1.2.0）**：在卡片流或右侧阅读器点 `✦ 存选题`，可选切入角度芯片（如公众号长文、实战拆解帖、短视频口播、Skill 灵感）并补一句批注，自动按日期分级追加到你指定的本地 Obsidian `.md` 选题池，支持一键唤起 Obsidian 定位查看。
- **跨期全局秒搜 +「📊 近7日盘点」复盘看板（v1.2.0 新增）**：搜索框旁内置 `跨期全搜` 开关，零数据库毫秒级检索所有往期归档并支持分屏直读；左侧栏新增 `📊 近7日盘点` 视图，自动汇总近 7 期篇数、S 级看点、赛道分布与已存选题，支持一键复制或归档周报 Markdown 到 Obsidian。
- **GitHub 热门新仓库接入 + `README.md` 原生分屏直读（v1.2.0 新增）**：免 Token 检索近期飙升的开源 AI / MCP / Agent 仓库，点击卡片直接在右侧渲染仓库统计指标、完整 `README.md` 表格代码与相对路径架构图，同时支持四语双语对照。
- **「✕ 少推此类」负反馈折叠与偏好权重自调优（v1.2.0 新增）**：不感兴趣的内容点 `✕ 少推此类` 立即折叠（支持撤销），系统结合你的 `★ 收藏`、`✦ 存选题` 与折叠记录自动学习关键词加减分，并在偏好设置里提供一键写回权重建议。
- **面板内可视化「⚙ 偏好设置」抽屉（v1.2.0 新增）**：无需手改 JSON，直接在侧拉抽屉内增删本地 Obsidian 库、GitHub 检索词、RSS 订阅源、赛道权重与每日出刊时间（修改时间自动同步后台定时任务）。
- **简/繁/日/韩四语全局联动 + 双语对照阅读（v1.1.0）**：顶栏一键切换 `简体中文`、`繁體中文`、`日本語`、`한국어`，右侧阅读器支持 **「仅看译文 / 双语对照 / 看原文」** 零延迟瞬切，自动保护代码块与专有技术名词不被误译。
- **右侧 64% 分屏自适应阅读器（零上下文损耗）**：基于 MCP Apps（SEP-1865 标准）双入口挂载，日常浏览与拉取全文走 `visibility: ["app"]` 私有通道，主对话 **0 Token 损耗**；支持微信公众号原版排版（Pillow 转码 WebP 防裂图）、本地 Obsidian 笔记、GitHub 仓库与 Gist 原稿直读。

---

## 四、目录结构与二次开发说明

```text
daily-brief-starter/
├── plugin.json                        # Antigravity 插件清单 (v1.2.0)
├── mcp_config.json                    # 本地 Python MCP 服务启动声明
├── profile.example.json               # 个人配置模板（安装后生成 profile.json）
├── install.sh                         # 一键安装与环境初始化脚本
├── scripts/
│   ├── collect_and_build.py           # 多源增量采集、GitHub 热榜、负反馈自调权与成刊引擎
│   ├── article_reader.py              # 正文清洗、GitHub README 渲染与 Pillow 配图转码
│   └── translator.py                  # 免密钥四语并发翻译、术语保护与双轨 HTML 生成
├── server/
│   └── mcp_server.py                  # 暴露 ui:// 资源、存选题、跨期全搜、周报与配置接口
├── ui/
│   └── app.html                       # 已预打包单文件前端（开箱即用，免装 Node）
├── ui-src/                            # 前端源码（仅在自行定制界面样式时使用）
│   ├── client.js
│   ├── template.html
│   └── build.mjs
└── skills/
    └── daily-brief-curator/SKILL.md   # 每日定时搜索 X 热讯与润色摘要技能
```

如果你修改了 `ui-src/` 下的前端源码，可在本地通过 `esbuild` 重新打包单文件 `ui/app.html`（内置 `new Function()` 语法自检防截断）：

```bash
npm install --no-save @modelcontextprotocol/ext-apps esbuild
node ui-src/build.mjs ~/.gemini/config/plugins/daily-brief/ui/app.html
```

打包完成后在 Antigravity 按 `Cmd + R` 重载窗口即可看到新界面（若修改了 `server/` 或 `scripts/` 下的 Python 代码，需重启一次 `mcp_server.py` 进程）。

---

## 致谢与协议

- 卡片流暖纸墨青配色与同事件聚簇思路参考了卡兹克开源的 [KKKKhazix/AIHOT](https://github.com/KKKKhazix/AIHOT)。
- 本项目采用 [MIT License](LICENSE) 开源。
