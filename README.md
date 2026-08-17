# dsh-skill-manager

DSH 技能管理插件：在设置页（设置 → 插件 → 技能管理）可视化列出全部技能，一键启用 / 禁用。

- 热拔插：开关 = 重命名技能目录下的 `SKILL.md` ⇄ `SKILL.md.disabled`，新会话立即生效，无需重启 DSH。
- 扫描范围：`$DSH_HOME/skills`（全局技能）、`$DSH_HOME/.agent-presets`（预设技能）、各工作区的 `.dsh/skills`（工作区清单读取 `$DSH_HOME/storages/workspace.json`）。
- 宿主路由：`GET /skill-api/list`、`POST /skill-api/toggle`。
- 不占用 `/api` RPC 拦截器，只用 `webServer` 独立路由。

## 安装

```bash
cd "$DSH_HOME/profiles/web"
pnpm add "file:/path/to/dsh-skill-manager"
```

或者把本目录复制到 `$DSH_HOME/profiles/web/node_modules/dsh-skill-manager`，并在 `$DSH_HOME/profiles/web/cordis.patch.yml` 追加：

```yaml
- insert:
    - id: skill-manager
      name: dsh-skill-manager
```

重启 DSH 后生效。

## API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/skill-api/list` | 返回 `{ ok, skills: [{ id, name, description, source, dir, enabled }] }` |
| POST | `/skill-api/toggle` | body `{ dir, enabled }`，切换 `SKILL.md` ⇄ `SKILL.md.disabled` |

## 许可证

MIT
