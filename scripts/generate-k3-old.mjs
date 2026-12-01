import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const items = [
  ['kabp','platine'],['kabp','säulen'],['kabp','regenwald'],['kabp','bademaxx'],['kabp','bildungsspirale']
];
for (const [dir, base] of items) {
  const raw = execFileSync('git', ['show', `9f2bde2:src/content/works/${dir}/${base}.md`], { encoding: 'utf8' });
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(base);
  let fm = m[1].replace(/\r\n/g, '\n').split('\n').filter((line) => !/^(canonical|variant_of|layout_mode|dim_layout|stack_|copy_stacked|sortOrder):/.test(line));
  const tags = fm.findIndex((line) => line.trim() === 'tags:');
  fm.splice(tags >= 0 ? tags : fm.length, 0, 'canonical: K3', `variant_of: '${base}'`);
  writeFileSync(`src/content/works/${dir}/${base}-c.md`, `---\n${fm.join('\n')}\n---\n${m[2]}`, 'utf8');
}
