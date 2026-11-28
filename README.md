# 每日新知 (Daily Brief Starter for Antigravity)

一套运行在 **Google Antigravity 2.0 桌面端（`v2.34.0+`）** 左侧边栏的个人定制内参工作台插件。

不需要装 Docker、不需要配 PostgreSQL 数据库、也不需要额外买第三方大模型 API Key：每天定时扫描你本机的 **Obsidian 知识库新增笔记**、可选 **腾讯 IMA 知识库** 与 **全网 / X 热门资讯**，按你自己的业务相关度打分聚簇成刊；点击任意标题即可在客户端右侧 **64% 分屏抽屉**里沿用原文排版直读正文。

![每日新知左侧栏全屏内参工作台](docs/preview-dashboard.webp)

![点击任意标题在右侧分屏抽屉直读原版排版与本地笔记](docs/preview-reader.webp)

---

## 一、最快安装法（连手动下载都不用，直接发给 Antigravity）

打开 **Antigravity 桌面端**（任意工作区窗口），直接把下面这段话复制发给对话框里的 Agent，它会自动拉取仓库、询问你的定制方向并完成全部安装：

```text
请将 https://github.com/augustscl/daily-brief-starter.git 克隆到 ~/Downloads/daily-brief-starter（若本机未配 git 可直接下载最新 Release 压缩包解压），读取其中的 README.md、CUSTOMIZE.md 和 profile.example.json，帮我在本机安装并定制《每日新知》左侧栏全屏插件。

在修改配置前，先向我确认 4 个问题：
1. 我电脑上要接入哪几个本地 Obsidian 知识库或 Markdown 文件夹（以及有没有需要自动排除的内部会议、客户纪要关键词）；
2. 我眼下最关心的 3-4 个核心业务或学习方向是什么（用来帮我生成专属的相关度打分词典和「与我何干」实操提示）；
3. 我平时常看的行业公众号、博客或 RSS 地址有哪些（没特别指定就先用默认高质量 AI 信源）；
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
2. 初始化个人配置文件 `~/.gemini/config/plugins/daily-brief/profile.json`（后续升级不覆盖已有个人配置）；
3. 在插件目录内创建独立 `.venv` 虚拟环境并仅安装 `mcp` 与 `Pillow`；
4. 创建每日 11:00 定时任务模板 `~/.gemini/config/sidecars/daily-brief-11am/sidecar.json`；
5. 立即拉取内置公开信源生成第 1 期示范刊次。

安装跑完后：
- 在 Antigravity 桌面端按 **`Cmd + R`**（Windows 按 `Ctrl + R`）刷新窗口；
- 点击左侧边栏 **`Plugins` → `每日新知`**，即可展开全屏纸感内参工作台；
- 如需开启每天 11:00 自动出刊，点左侧边栏 **`Automations`**，打开 **`每日新知 11:00 自动出刊`** 开关即可。

---

## 三、核心特性

- **简/繁/日/韩四语全局联动 + 双语对照阅读（v1.1.0 新增）**：顶栏一键切换 `简体中文`、`繁體中文`、`日本語`、`한국어`，无需配置任何第三方 API Key；右侧阅读器支持 **「仅看译文 / 双语对照 / 看原文」** 零延迟瞬切，自动保护 `<pre><code>` 代码块与 `Antigravity`、`Obsidian`、`MCP`、`LLM` 等专有术语不被误译，翻译结果自动落盘缓存。
- **零改代码定制个人权重**：所有知识库路径、行业 RSS、业务方向关键词与内部会议拦截词全部集中在 `profile.json`，改配置无需碰代码（详见 [CUSTOMIZE.md](CUSTOMIZE.md)）。
- **零上下文损耗架构**：基于 MCP Apps（SEP-1865 标准）双入口挂载（`global` 全屏主页 + `aux_pane` 右侧停靠栏），切换往期、筛选、收藏与拉取全文均走 `visibility: ["app"]` 私有通道，日常对话 **0 Token 损耗**。
- **右侧 64% 分屏自适应阅读器**：
  - **微信公众号**：提取 `#js_content` 富文本节点并在独立 `Shadow DOM` 沙箱内渲染，服务端无 Referer 拉取微信配图并用 `Pillow` 转成 WebP 内联返回，1:1 保留原号排版且不裂图；
  - **本地 Obsidian 笔记**：毫秒级直读本机 `.md` 原稿与本地图片附件，自动提取顶部章节速跳芯片，支持一键唤起本地 Obsidian 定位原文件；
  - **GitHub Gist / 科技媒体专栏**：免 API 配额拉取 `/raw` 原稿，右上角支持一键切换 **「原版排版 / 暖纸净读」**，支持键盘 `j / k` 切上下篇与 `Esc` 收起。
- **同事件多源聚簇与硬广过滤**：多路信源报道同一事件时自动合并主卡并挂交叉信源芯片；自动剔除大会报名、直播预约等软文噪音。

---

## 四、目录结构与二次开发说明

```text
daily-brief-starter/
├── plugin.json                        # Antigravity 插件清单
├── mcp_config.json                    # 本地 Python MCP 服务启动声明
├── profile.example.json               # 个人配置模板（安装后生成 profile.json）
├── install.sh                         # 一键安装与环境初始化脚本
├── scripts/
│   ├── collect_and_build.py           # 多源增量采集、去重聚簇与相关度打分引擎
│   └── article_reader.py              # 正文提取、样式安全清洗与 Pillow 配图转码
├── server/
│   └── mcp_server.py                  # 暴露 ui:// 资源、全屏入口与前端交互接口
├── ui/
│   └── app.html                       # 已打包好的单文件前端（开箱即用，免装 Node）
├── ui-src/                            # 前端源码（仅在自行魔改界面样式时使用）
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

打包完成后在 Antigravity 按 `Cmd + R` 重载窗口即可看到新界面。

---

## 致谢与协议

- 卡片流暖纸墨青配色与同事件聚簇思路参考了卡兹克开源的 [KKKKhazix/AIHOT](https://github.com/KKKKhazix/AIHOT)。
- 本项目采用 [MIT License](LICENSE) 开源。
