/**
 * dsh-skill-manager · 客户端插件
 * 设置页「技能管理」标签：可视化技能列表 + 一键启用/禁用开关（热拔插）。
 * 通过 fetch('/skill-api/*') 调宿主路由。
 */
window.__ModuleLoader__.load({
  id: 'dsh-skill-manager',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
    const React = require('react')
    const { useState, useEffect } = React

    const CSS = `
.skm-wrap { font-size: 13px; line-height: 1.5; color: var(--dsw-alias-label-primary, #e6e6e6); max-width: 680px; }
.skm-head { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.skm-badge { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 20px; background: linear-gradient(135deg, var(--dsw-alias-brand-primary, #4f8cff), #7b5cff); box-shadow: 0 4px 14px rgba(79,140,255,.35); }
.skm-title { font-size: 16px; font-weight: 700; margin: 0; }
.skm-sub { font-size: 11px; color: var(--dsw-alias-label-secondary, #999); }
.skm-hint { margin: 8px 0 12px; font-size: 11px; color: var(--dsw-alias-label-secondary, #999); border: 1px dashed var(--dsw-alias-border-l1, rgba(128,128,128,.3)); border-radius: 10px; padding: 8px 12px; }
.skm-item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.25)); border-radius: 12px; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.06)); margin-bottom: 8px; }
.skm-item.off { opacity: .55; }
.skm-info { flex: 1; min-width: 0; }
.skm-name { font-weight: 700; font-size: 13px; }
.skm-name .tag { display: inline-block; margin-left: 8px; font-size: 10px; font-weight: 600; color: var(--dsw-alias-label-secondary, #999); border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.3)); border-radius: 999px; padding: 1px 8px; vertical-align: 1px; }
.skm-name .tag.on { color: var(--dsw-alias-state-success-primary, #2ecc71); border-color: rgba(46,204,113,.4); }
.skm-name .tag.off { color: var(--dsw-alias-state-error-primary, #ff6b6b); border-color: rgba(255,107,107,.4); }
.skm-desc { font-size: 11px; color: var(--dsw-alias-label-secondary, #999); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.skm-switch { position: relative; display: inline-block; width: 40px; height: 22px; flex-shrink: 0; }
.skm-switch input { position: absolute; opacity: 0; width: 0; height: 0; }
.skm-switch-track { position: absolute; inset: 0; border-radius: 999px; background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.38)); transition: background .2s; cursor: pointer; }
.skm-switch-thumb { position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.3); transition: transform .2s; }
.skm-switch input:checked + .skm-switch-track { background: var(--dsw-alias-brand-primary, #4f8cff); }
.skm-switch input:checked + .skm-switch-track .skm-switch-thumb { transform: translateX(18px); }
.skm-actions { display: flex; gap: 10px; margin-top: 14px; }
.skm-btn { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.4)); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.12)); color: var(--dsw-alias-label-primary, inherit); border-radius: 10px; padding: 8px 18px; font-size: 13px; font-weight: 600; }
.skm-btn:hover { filter: brightness(1.1); }
.skm-btn.primary { background: var(--dsw-alias-brand-primary, #4f8cff); border-color: transparent; color: #fff; }
.skm-err { color: var(--dsw-alias-state-error-primary, #ff6b6b); font-size: 11px; margin-top: 8px; }
`
    function injectCss() {
      if (typeof document !== 'undefined' && document.querySelector('style[data-plugin-css="dsh-skill-manager"]') === null) {
        const tag = document.createElement('style')
        tag.setAttribute('data-plugin-css', JSON.stringify('dsh-skill-manager'))
        tag.textContent = CSS
        document.head.appendChild(tag)
      }
    }

    const name = 'skill-manager-client'
    const inject = []

    async function api(path, options) {
      const res = await fetch('/skill-api' + path, options)
      return res.json()
    }

    function apply(ctx) {
      injectCss()
      const slots = ctx.get('slots')
      if (slots === undefined) return

      function SettingsView() {
        const [skills, setSkills] = useState(null)
        const [busy, setBusy] = useState(false)
        const [error, setError] = useState(null)

        const refresh = () => {
          api('/list').then((s) => { setSkills(s && s.skills ? s.skills : []); setError(null) })
            .catch((e) => { setError('无法读取技能列表：' + String(e && e.message || e)) })
        }

        useEffect(() => { refresh() }, [])

        const toggle = (sk) => {
          setBusy(true)
          api('/toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dir: sk.dir, enabled: !sk.enabled }),
          }).then((r) => {
            setBusy(false)
            if (r && r.ok) { setSkills(r.skills || []); setError(null) }
            else setError('切换失败：' + ((r && r.error) || '未知错误'))
          }).catch((e) => { setBusy(false); setError('切换失败：' + String(e && e.message || e)) })
        }

        const rows = (skills === null ? [] : skills).map((sk) =>
          React.createElement('div', { className: 'skm-item' + (sk.enabled ? '' : ' off'), key: sk.id + sk.source },
            React.createElement('div', { className: 'skm-info' },
              React.createElement('div', { className: 'skm-name' },
                sk.name,
                React.createElement('span', { className: 'tag' }, sk.source),
                React.createElement('span', { className: 'tag ' + (sk.enabled ? 'on' : 'off') }, sk.enabled ? '已启用' : '已禁用'),
              ),
              React.createElement('div', { className: 'skm-desc' }, sk.description || '(无描述)'),
            ),
            React.createElement('label', { className: 'skm-switch' },
              React.createElement('input', { type: 'checkbox', checked: sk.enabled, disabled: busy, onChange: () => toggle(sk) }),
              React.createElement('span', { className: 'skm-switch-track' }, React.createElement('span', { className: 'skm-switch-thumb' })),
            ),
          ),
        )

        return React.createElement('div', { className: 'skm-wrap' },
          React.createElement('div', { className: 'skm-head' },
            React.createElement('div', { className: 'skm-badge' }, '🧰'),
            React.createElement('div', null,
              React.createElement('h3', { className: 'skm-title' }, '技能管理'),
              React.createElement('div', { className: 'skm-sub' }, '可视化技能列表 · 一键启用/禁用 · 热拔插无需重启'),
            ),
          ),
          React.createElement('div', { className: 'skm-hint' },
            '热拔插原理：开关直接重命名技能目录里的 SKILL.md ⇄ SKILL.md.disabled，新会话立即生效，不用重启 DSH。预设技能禁用请谨慎（可能影响人格）。',
          ),
          rows.length > 0 ? rows : React.createElement('div', { className: 'skm-sub' }, '扫描中…（若长时间无内容，检查宿主插件是否加载）'),
          React.createElement('div', { className: 'skm-actions' },
            React.createElement('button', { className: 'skm-btn primary', disabled: busy, onClick: refresh }, '↻ 刷新列表'),
          ),
          error ? React.createElement('div', { className: 'skm-err' }, error) : null,
        )
      }

      slots.inject('settings.plugins.tab', () => slots.register(
        { name: 'settings.plugins.tab', id: 'skill-manager', order: 30, label: '技能管理' },
        () => React.createElement(SettingsView, null),
      ))
    }

    module.exports = { name, inject, apply }
    return module.exports
  },
})
