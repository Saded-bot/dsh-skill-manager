# dsh-skill-manager

A DeepSeek Harness (DSH) plugin that lists all skills in the settings page (Settings → Plugins → Skills) and lets you enable / disable them with one click.

- Hot-swap: toggling renames `SKILL.md` ⇄ `SKILL.md.disabled` inside the skill directory. New sessions pick it up immediately, no DSH restart needed.
- Scans: `$DSH_HOME/skills` (global skills), `$DSH_HOME/.agent-presets` (preset skills), and `<workspace>/.dsh/skills` for every workspace listed in `$DSH_HOME/storages/workspace.json`.
- Host routes: `GET /skill-api/list`, `POST /skill-api/toggle`.
- Does not touch the `/api` RPC interceptor; uses standalone `webServer` routes.

## Install

```bash
cd "$DSH_HOME/profiles/web"
pnpm add "file:/path/to/dsh-skill-manager"
```

Or copy this directory into `$DSH_HOME/profiles/web/node_modules/dsh-skill-manager` and append the following to `$DSH_HOME/profiles/web/cordis.patch.yml`:

```yaml
- insert:
    - id: skill-manager
      name: dsh-skill-manager
```

Restart DSH to load the plugin.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/skill-api/list` | Returns `{ ok, skills: [{ id, name, description, source, dir, enabled }] }` |
| POST | `/skill-api/toggle` | Body `{ dir, enabled }`; switches `SKILL.md` ⇄ `SKILL.md.disabled` |

## License

MIT
