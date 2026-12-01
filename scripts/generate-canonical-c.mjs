import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const bases = {
  kabs: ['atem','ecce_homo','ernte','glied','himmelsband','himmelspforten','lot','maria','nimm','quell','schichtungen','weite','zeichen'],
  kabp: ['arche','bademaxx','bildungsspirale','christophorus','gleiten','glut','marathon','paragraph','platine','regenwald','säulen','scribere'],
};

function split(raw) {
  const lines = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n');
  if (lines[0] !== '---') throw new Error('missing opening frontmatter');
  const end = lines.indexOf('---', 1);
  if (end < 0) throw new Error('missing closing frontmatter');
  return { fm: lines.slice(1, end), body: lines.slice(end + 1).join('\n') };
}
function without(fm, keys) {
  const set = new Set(keys);
  return fm.filter((line) => !set.has(line.split(':')[0].trim()));
}
function withValue(fm, key, value) {
  const next = without(fm, [key]);
  const tags = next.findIndex((line) => line.trim() === 'tags:');
  const at = tags >= 0 ? tags : next.length;
  next.splice(at, 0, `${key}: ${value}`);
  return next;
}
function write(path, fm, body) {
  writeFileSync(path, `---\n${fm.join('\n')}\n---\n${body}`, 'utf8');
}

for (const [dir, slugs] of Object.entries(bases)) {
  for (const base of slugs) {
    const aPath = `src/content/works/${dir}/${base}.md`;
    const bPath = `src/content/works/${dir}/${base}-dim.md`;
    const cPath = `src/content/works/${dir}/${base}-c.md`;
    if (!existsSync(aPath) || !existsSync(bPath)) throw new Error(`missing ${base}`);
    console.log('processing', aPath);
    const a = split(readFileSync(aPath, 'utf8'));
    const b = split(readFileSync(bPath, 'utf8'));

    let afm = without(a.fm, ['layout_mode', 'dim_layout', 'canonical']);
    afm = withValue(afm, 'canonical', 'K1');
    afm = withValue(afm, 'layout_mode', "'brow'");
    write(aPath, afm, a.body);

    let bfm = without(b.fm, ['layout_mode', 'dim_layout', 'stack_swap_columns', 'stack_copy_swapped', 'canonical']);
    bfm = withValue(bfm, 'canonical', 'K2');
    bfm = withValue(bfm, 'dim_layout', 'stack');
    bfm = withValue(bfm, 'stack_copy_stacked', 'true');
    write(bPath, bfm, a.body);

    let cfm = without(a.fm, ['dim','dim_layout','layout_mode','stack_swap_columns','stack_copy_stacked','stack_copy_swapped','copy_stacked','variant_of','canonical','sortOrder']);
    cfm = withValue(cfm, 'canonical', 'K3');
    cfm = withValue(cfm, 'variant_of', `'${base}'`);
    cfm = withValue(cfm, 'layout_mode', "'heroleft'");
    write(cPath, cfm, a.body);
  }
}
console.log('created canonical K1/K2/K3 pages');
