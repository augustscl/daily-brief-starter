#!/usr/bin/env bash
set -euo pipefail

# 《每日新知》(daily-brief) Antigravity 侧边栏插件一键安装脚本 (macOS / Linux)
SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${DAILY_BRIEF_PLUGIN_DIR:-$HOME/.gemini/config/plugins/daily-brief}"
DATA_DIR="${DAILY_BRIEF_DATA_DIR:-$HOME/.gemini/antigravity/plugin_data/daily-brief}"
SIDECAR_DIR="${DAILY_BRIEF_SIDECAR_DIR:-$HOME/.gemini/config/sidecars/daily-brief-11am}"
PYTHON_BIN="${PYTHON_BIN:-python3}"

echo "==> [1/5] 检查 Python 环境..."
if ! command -v "$PYTHON_BIN" >/dev/null 2>&1; then
  echo "未检测到 python3，请先安装 Python 3.10 及以上版本。" >&2
  exit 1
fi

mkdir -p "$TARGET_DIR" "$DATA_DIR"

echo "==> [2/5] 同步插件文件至 $TARGET_DIR ..."
for item in plugin.json mcp_config.json profile.example.json README.md CUSTOMIZE.md assets scripts server ui ui-src skills; do
  if [ -e "$SRC_DIR/$item" ]; then
    rm -rf "$TARGET_DIR/$item"
    cp -R "$SRC_DIR/$item" "$TARGET_DIR/$item"
  fi
done
chmod +x "$TARGET_DIR/scripts/collect_and_build.py" "$TARGET_DIR/server/mcp_server.py"

if [ ! -f "$TARGET_DIR/profile.json" ]; then
  cp "$TARGET_DIR/profile.example.json" "$TARGET_DIR/profile.json"
  echo "    已初始化个人配置文件: $TARGET_DIR/profile.json"
else
  echo "    保留已有个人配置文件: $TARGET_DIR/profile.json"
fi

echo "==> [3/5] 创建独立虚拟环境并安装依赖 (mcp, Pillow)..."
if [ ! -x "$TARGET_DIR/.venv/bin/python" ]; then
  "$PYTHON_BIN" -m venv "$TARGET_DIR/.venv"
fi
"$TARGET_DIR/.venv/bin/pip" install --quiet --upgrade pip
"$TARGET_DIR/.venv/bin/pip" install --quiet mcp Pillow

echo "==> [4/5] 写入每日 11:00 自动出刊定时任务模板..."
mkdir -p "$SIDECAR_DIR"
if [ ! -f "$SIDECAR_DIR/sidecar.json" ]; then
  cat > "$SIDECAR_DIR/sidecar.json" <<EOF
{
  "builtin": "schedule",
  "args": [
    "CRON_TZ=Asia/Shanghai 0 11 * * *",
    "agentapi",
    "new-conversation",
    "--",
    "请按 daily-brief-curator 技能执行今日《每日新知》自动出刊：1) 使用 search_web 检索过去 24 小时 X 平台与主流科技媒体的热门 AI 动态，将 6-10 条带有真实 URL 的信号写入 $DATA_DIR/web_signals/ 当日 JSON；2) 运行 $TARGET_DIR/.venv/bin/python $TARGET_DIR/scripts/collect_and_build.py --data-dir $DATA_DIR 合并本地知识库与全网信号；3) 按 profile.json 里的关注方向精修今日总述与高分条目写入 editorial_overrides 当日 JSON 后重跑一次脚本完成出刊。"
  ],
  "restart_policy": "always",
  "display_name": "每日新知 11:00 自动出刊",
  "description": "每天上午 11:00（北京时间）自动扫描本地知识库与全网热讯并生成《每日新知》。",
  "agent_permissions": {
    "access_grants": [
      "command($TARGET_DIR/.venv/bin/python $TARGET_DIR/scripts/collect_and_build.py)",
      "read_file($TARGET_DIR)",
      "read_file($DATA_DIR)",
      "write_file($DATA_DIR)"
    ]
  }
}
EOF
fi

echo "==> [5/5] 试跑生成首期《每日新知》示范数据..."
"$TARGET_DIR/.venv/bin/python" "$TARGET_DIR/scripts/collect_and_build.py" --data-dir "$DATA_DIR"

echo ""
echo "✅ 安装完成！"
echo "1. 打开 Antigravity 桌面端（若已打开，按 Cmd+R / Ctrl+R 刷新窗口）"
echo "2. 点击左侧边栏 Plugins -> 每日新知，即可打开全屏内参工作台"
echo "3. 如需接入本地 Obsidian 库或修改关注方向，编辑 $TARGET_DIR/profile.json（或让 Agent 帮你改）"
echo "4. 如需开启每日 11:00 自动出刊，点左侧栏 Automations 开启「每日新知 11:00 自动出刊」开关"
