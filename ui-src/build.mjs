import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outHtmlPath = process.argv[2] || resolve(__dirname, '../ui/app.html');

const result = await build({
  entryPoints: [resolve(__dirname, './client.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2022'],
  minify: true,
  write: false,
});

const jsCode = result.outputFiles[0].text;
const tpl = readFileSync(resolve(__dirname, './template.html'), 'utf-8');
const safeJs = jsCode.replace(/<\/(script)/gi, '<\\/$1');
const slot = '<!-- __INLINE_SCRIPT_SLOT__ -->';
if (!tpl.includes(slot)) {
  throw new Error('Missing inline script slot in template.html');
}
const finalHtml = tpl.replace(slot, () => `<script>\n${safeJs}\n</script>`);

const sIdx = finalHtml.indexOf('<script>');
const eIdx = finalHtml.lastIndexOf('</script>');
new Function(finalHtml.slice(sIdx + '<script>'.length, eIdx));

mkdirSync(dirname(outHtmlPath), { recursive: true });
writeFileSync(outHtmlPath, finalHtml, 'utf-8');
console.log('Verified & bundled single-file MCP App HTML:', outHtmlPath, 'bytes:', Buffer.byteLength(finalHtml));
