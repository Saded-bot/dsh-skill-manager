# dsh-skill-manager

技能管理插件：在 DSH 设置界面（设置 → 插件 → 技能管理）可视化列出全部技能，一键启用/禁用。

- 热拔插：开关 = 重命名 `SKILL.md` ⇄ `SKILL.md.disabled`，新会话立即生效，无需重启 DSH。
- 扫描范围：全局技能 `C:\Users\19125\.dsh\skills`、预设技能 `C:\Users\19125\.dsh\.agent-presets`、各工作区 `.dsh\skills`。
- 宿主路由：`GET /skill-api/list`、`POST /skill-api/toggle`。
- 不碰 `/api` RPC 拦截器，只用 `webServer` 独立路由。
