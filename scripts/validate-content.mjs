// Lightweight validator for the generated content pack. Reports structural
// issues without failing the build. Run: npm run data:validate
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const file = join(__dirname, '..', 'src', 'data', 'content', 'generated.json');

const LEVELS = new Set(['filament', 'supercluster', 'galaxy', 'star', 'system']);
const FILAMENTS = new Set(['lit-cinema', 'science-tech', 'philosophy', 'mathematics', 'arts-music', 'history-society']);
// Context anchor prefixes that generated content may legitimately reference.
const EXTERNAL_PREFIX = /^(phil|math|art|hist)\./;

const data = JSON.parse(readFileSync(file, 'utf8'));
const nodes = data.nodes ?? [];
const edges = data.edges ?? [];
const ids = new Set(nodes.map((n) => n.id));
const known = (id) => ids.has(id) || FILAMENTS.has(id) || EXTERNAL_PREFIX.test(id);

const problems = [];
const byLevel = {};
const byFilament = {};

for (const n of nodes) {
  byLevel[n.level] = (byLevel[n.level] || 0) + 1;
  byFilament[n.filamentId] = (byFilament[n.filamentId] || 0) + 1;
  if (!LEVELS.has(n.level)) problems.push(`node ${n.id}: bad level "${n.level}"`);
  if (n.level !== 'filament' && !known(n.parentId)) problems.push(`node ${n.id}: missing parent "${n.parentId}"`);
}
let dangling = 0;
let crossFilament = 0;
const filOf = new Map(nodes.map((n) => [n.id, n.filamentId]));
for (const e of edges) {
  if (!known(e.source) || !known(e.target)) dangling++;
  else if ((filOf.get(e.source) ?? e.source) !== (filOf.get(e.target) ?? e.target)) crossFilament++;
}

console.log('\nQTR Atlas — generated content report');
console.log('─'.repeat(40));
console.log(`nodes: ${nodes.length}`);
console.log('by level:', byLevel);
console.log('by filament:', byFilament);
console.log(`edges: ${edges.length}  (cross-filament: ${crossFilament}, dangling: ${dangling})`);
if (problems.length) {
  console.log(`\n⚠ ${problems.length} structural issue(s):`);
  for (const p of problems.slice(0, 30)) console.log('  •', p);
} else {
  console.log('\n✓ no structural issues');
}
console.log('');
