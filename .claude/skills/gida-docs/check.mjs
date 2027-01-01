// Checks the tree of docs against itself and against the code. Usage: node .claude/skills/gida-docs/check.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../../..', import.meta.url)));
const read = (p) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n');
const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);

// The map in AGENTS.md
const map = read('AGENTS.md').split('## Map\n')[1]?.split('\n## ')[0] ?? '';
const entries = [];
for (const line of map.split('\n').filter((l) => /^\s*- /.test(l))) {
  const m = line.match(/^( *)- \[([a-z_]+)\]\((docs\/[\w/]+\.md)\): (.+)$/);
  if (m) entries.push({ depth: m[1].length / 2, name: m[2], path: m[3], description: m[4] });
  else fail('AGENTS.md', `cannot read this line of the map: ${line.trim()}`);
}
if (!entries.length) fail('AGENTS.md', 'the map is missing');

// Every page is in the map once, and the other way round
const pages = readdirSync('docs', { recursive: true }).map((f) => `docs/${f.replaceAll('\\', '/')}`).filter((f) => f.endsWith('.md'));
for (const p of pages) if (entries.filter((e) => e.path === p).length !== 1) fail(p, 'has to be in the map exactly once');
const field = (text, name) => text.match(new RegExp(`^- ${name}: (.+)$`, 'm'))?.[1];

entries.forEach((e, i) => {
  if (!existsSync(e.path)) return fail('AGENTS.md', `the map names ${e.path}, which does not exist`);
  const text = read(e.path);
  if (!text.startsWith(`# ${e.name}\n`)) fail(e.path, `the heading has to be "# ${e.name}"`);
  if (field(text, 'description') !== e.description) fail(e.path, 'the description differs from the map');
  if ((entries[i + 1]?.depth ?? 0) > e.depth && !field(text, 'split')) fail(e.path, 'has children and no split question');
});

// Games in the code against pages of games
const ids = (path) => {
  const body = read(path).match(/export const MODOVI = \{([\s\S]*?)\n?\};/)?.[1] ?? '';
  return path.startsWith('server') ? body.split(',').map((x) => x.trim()).filter(Boolean) : [...body.matchAll(/^ {2}(\w+): \{/gm)].map((m) => m[1]);
};
const files = readdirSync('server/modovi').map((f) => f.replace(/\.js$/, ''));
const lists = { 'server/modovi/': files, 'server/soba.js': ids('server/soba.js'), 'public/zajednicko/modovi.js': ids('public/zajednicko/modovi.js') };
const games = new Set(Object.values(lists).flat());
for (const id of games) {
  for (const [where, list] of Object.entries(lists)) if (!list.includes(id)) fail(where, `the game ${id} is missing`);
  for (const css of ['public/zajednicko/stil.css', 'public/ekran/ekran.css']) {
    if (!read(css).includes(css.includes('stil') ? `body[data-mod=${id}]` : `.mod.${id} `)) fail(css, `the game ${id} has no colour`);
  }
  if (!pages.includes(`docs/games/${id}.md`)) fail(`docs/games/${id}.md`, 'the game has no page');
}
for (const p of pages.filter((x) => x.startsWith('docs/games/'))) {
  const id = p.slice('docs/games/'.length, -3);
  const text = read(p);
  if (field(text, 'status') === 'planned') {
    if (games.has(id)) fail(p, 'is planned, but the game is in the code');
    continue;
  }
  if (!games.has(id)) fail(p, 'there is no such game in the code, and it is not marked "status: planned"');
  if (field(text, 'code') !== `\`server/modovi/${id}.js\``) fail(p, 'the line "code:" does not name its file');
  for (const h of ['Steps', 'Points', 'Secret', 'Gotchas']) if (!text.includes(`\n## ${h}\n`)) fail(p, `the heading "## ${h}" is missing`);
}

// Paths and names in the text
const skills = readdirSync('.claude/skills').map((s) => `.claude/skills/${s}/SKILL.md`);
for (const s of skills) if (!read('AGENTS.md').includes(s)) fail('AGENTS.md', `does not name ${s}`);
for (const p of ['AGENTS.md', ...pages, ...skills]) {
  for (const [, ref] of read(p).matchAll(/`([^`\n]+)`/g)) {
    const m = ref.match(/^((?:server|public|docs|test|\.claude)\/[\w./-]*|[A-Z]+\.md)(?:#(\w+))?$/);
    if (!m) continue;
    if (!existsSync(m[1])) fail(p, `${m[1]} does not exist`);
    else if (m[2] && !new RegExp(`(?:const|let|function|class|,) (?:\\[[^\\]]*)?${m[2]}\\b`).test(read(m[1]))) fail(p, `${m[1]} has no ${m[2]}`);
  }
}

console.log(problems.length ? `FAIL\n${problems.map((x) => `- ${x}`).join('\n')}` : 'OK');
process.exitCode = problems.length ? 1 : 0;
