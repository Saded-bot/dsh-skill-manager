import { promises as fsp } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const name = 'skill-manager';
export const inject = ['webServer', 'sandboxPolicy'];

// 技能文件命名约定
const SKILL_MD = 'SKILL.md';
const DISABLED_MD = 'SKILL.md.disabled';
const SKILL_EXT_RE = /^SKILL\.md(\.disabled)?$/;

// 以 DSH_HOME 为根，缺省取用户目录下的 .dsh
const HOME = (typeof process !== 'undefined' && process.env && process.env.DSH_HOME)
  ? process.env.DSH_HOME
  : path.join(os.homedir(), '.dsh');
const GLOBAL_SKILLS = path.join(HOME, 'skills');
const PRESET_ROOT = path.join(HOME, '.agent-presets');

// 读取请求体 JSON
function readJson(req) {
  return new Promise((resolve) => {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', (c) => { data += c; });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch (e) { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}

// 写 JSON 响应
function json(res, code, payload) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

// 注册一条精确匹配的 HTTP 路由
function route(ctx, method, p, handler) {
  ctx.webServer.register({
    kind: 'exact',
    path: p,
    handler: async (req, res) => {
      try {
        if (req.method !== method) { json(res, 405, { error: 'method not allowed' }); return; }
        await handler(req, res);
      } catch (e) {
        json(res, 500, { error: String((e && e.message) || e) });
      }
    },
  });
}

// 解析 SKILL.md 的 frontmatter
function parseFrontmatter(text) {
  const m = /^---\s*\n([\s\S]*?)\n---/.exec(text || '');
  if (!m) return null;
  const fm = m[1];
  const nameM = /^name:\s*([^\r\n]+)/m.exec(fm);
  const descM = /^description:\s*([^\r\n]+)/m.exec(fm);
  return {
    name: nameM ? nameM[1].trim() : '',
    description: descM ? descM[1].trim() : '',
  };
}

// 从 workspace.json 收集各工作区的技能目录
async function workspaceSkillDirs() {
  const dirs = [];
  try {
    const wj = path.join(HOME, 'storages', 'workspace.json');
    const raw = JSON.parse(await fsp.readFile(wj, 'utf8'));
    const t = raw && raw.tables && raw.tables.workspaces ? raw.tables.workspaces : {};
    for (const k of Object.keys(t)) {
      const p = t[k] && t[k].path;
      if (typeof p === 'string' && p) {
        const d = path.join(p, '.dsh', 'skills');
        if (dirs.indexOf(d) === -1) dirs.push(d);
      }
    }
  } catch (e) {}
  return dirs;
}

// 全部技能根目录：全局 + 预设 + 各工作区
async function allRoots() {
  const rs = [GLOBAL_SKILLS, PRESET_ROOT];
  for (const d of await workspaceSkillDirs()) rs.push(d);
  return rs;
}

function classify(dir) {
  const d = dir.replace(/\\/g, '/');
  const g = GLOBAL_SKILLS.replace(/\\/g, '/');
  const pr = PRESET_ROOT.replace(/\\/g, '/');
  if (d.startsWith(pr)) return '预设技能';
  if (d.startsWith(g)) return '全局技能';
  if (/\.dsh\/skills/.test(d)) return '工作区技能';
  return '其他';
}

async function walk(dir, depth, acc) {
  if (depth < 0) return;
  let ents = [];
  try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, depth - 1, acc);
    else if (SKILL_EXT_RE.test(e.name)) acc.push(p);
  }
}

// 扫描全部技能（含禁用态）
async function collectSkills() {
  const files = [];
  for (const r of await allRoots()) await walk(r, 4, files);
  const skills = [];
  for (const f of files) {
    const dir = path.dirname(f);
    const enabled = path.basename(f) === SKILL_MD;
    let text = '';
    try { text = await fsp.readFile(f, 'utf8'); } catch (e) {}
    const fm = parseFrontmatter(text);
    skills.push({
      id: path.basename(dir),
      name: (fm && fm.name) || path.basename(dir),
      description: (fm && fm.description) || '',
      source: classify(dir),
      dir,
      enabled,
    });
  }
  skills.sort((a, b) => (a.source + a.id).localeCompare(b.source + b.id));
  return skills;
}

// 目录必须在某个技能根目录内
async function underRoot(dir) {
  for (const r of await allRoots()) {
    const base = r.replace(/[\\/]+$/, '');
    if (dir === base || dir.startsWith(base + path.sep)) return true;
  }
  return false;
}

export async function apply(ctx) {
  // 技能清单
  route(ctx, 'GET', '/skill-api/list', async (req, res) => json(res, 200, { ok: true, skills: await collectSkills() }));

  // 热拔插开关：重命名 SKILL.md <-> SKILL.md.disabled
  route(ctx, 'POST', '/skill-api/toggle', async (req, res) => {
    const body = await readJson(req);
    const dir = typeof body.dir === 'string' ? body.dir : '';
    const enable = body.enabled === true;
    if (!dir) { json(res, 400, { ok: false, error: 'missing dir' }); return; }
    if (!(await underRoot(dir))) { json(res, 400, { ok: false, error: 'dir 不在技能根目录内，拒绝操作' }); return; }
    const md = path.join(dir, SKILL_MD);
    const dis = path.join(dir, DISABLED_MD);
    const from = enable ? dis : md;
    const to = enable ? md : dis;
    try {
      await fsp.access(from);
      await fsp.rename(from, to);
      json(res, 200, { ok: true, skills: await collectSkills() });
    } catch (e) {
      json(res, 500, { ok: false, error: String((e && e.message) || e), hint: '技能文件不存在或改名失败' });
    }
  });

  ctx.effect(() => () => {});
}

export { collectSkills };

export default { name, inject, apply };
