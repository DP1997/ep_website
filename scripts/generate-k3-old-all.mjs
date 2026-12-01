import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const bases = {
  kabs: ['atem','ecce_homo','ernte','glied','himmelsband','himmelspforten','lot','maria','nimm','quell','schichtungen','weite','zeichen'],
  kabp: ['arche','bademaxx','bildungsspirale','christophorus','gleiten','glut','marathon','paragraph','platine','regenwald','säulen','scribere'],
};
function split(raw) {
  const lines = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n');
  if (lines[0] !== '---') throw new Error('frontmatter');
  const end = lines.indexOf('---', 1);
  return { fm: lines.slice(1, end), body: lines.slice(end + 1).join('\n') };
}
const skip = new Set(['dim','dim_layout','layout_mode','stack_swap_columns','stack_copy_stacked','copy_stacked','copy_align','variant_of','canonical','sortOrder']);
for (const [dir, slugs] of Object.entries(bases)) for (const base of slugs) {
  const raw = execFileSync('git', ['show', `989f285:src/content/works/${dir}/${base}.md`], { encoding: 'utf8' });
  const { fm, body } = split(raw);
  let out = fm.filter((line) => !skip.has(line.split(':')[0].trim()));
  const tags = out.findIndex((line) => line.trim() === 'tags:');
  const at = tags >= 0 ? tags : out.length;
  out.splice(at, 0, `canonical: K3`, `variant_of: '${base}'`, `layout_mode: 'k3'`, `copy_align: bottom`);
  writeFileSync(`src/content/works/${dir}/${base}-c.md`, `---\n${out.join('\n')}\n---\n${body}`, 'utf8');
}
console.log('created K3 pages from 989f285');
