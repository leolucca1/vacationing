// Lista de <link rel="modulepreload"> do index.html, gerada pelo build: todos os
// módulos que a abertura importa de forma estática (app/main.js e o que ele puxa
// de app/ e js/). Sem ela, o navegador só descobre cada arquivo depois de baixar
// o anterior (7 níveis em sequência); com ela, baixa tudo em paralelo.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PRELOAD_START = '<!-- modulepreload:start (npm run build) -->';
export const PRELOAD_END = '<!-- modulepreload:end -->';
// import estático: `from "./x.js"` ou `import "./x.js"`; import() dinâmico fica de fora.
const STATIC = /(?:\bfrom|\bimport)\s*["']([^"']+)["']/g;

/** Caminhos (a partir da raiz do site) dos módulos estáticos da abertura, em ordem de descoberta. */
export async function startupModules(entry = 'app/main.js') {
  const seen = new Set();
  const order = [];
  async function walk(file) {
    if (seen.has(file)) return;
    seen.add(file);
    const source = await readFile(path.join(ROOT, file), 'utf8');
    const children = [...source.matchAll(STATIC)].map(match => match[1]).filter(spec => spec.startsWith('.'))
      .map(spec => path.posix.normalize(path.posix.join(path.posix.dirname(file), spec.split('?')[0])));
    if (file !== entry) order.push(file);
    for (const child of children) await walk(child);
  }
  await walk(entry);
  return order;
}

/** Bloco pronto para o index.html. */
export async function preloadBlock() {
  const links = (await startupModules()).map(file => `  <link rel="modulepreload" href="${file}">`);
  return [`  ${PRELOAD_START}`, ...links, `  ${PRELOAD_END}`].join('\n');
}

/** index.html com o bloco atualizado (inserido antes do script principal na primeira vez). */
export async function withPreloads(html) {
  const block = await preloadBlock();
  const start = html.indexOf(`  ${PRELOAD_START}`);
  if (start >= 0) {
    const end = html.indexOf(PRELOAD_END, start) + PRELOAD_END.length;
    return html.slice(0, start) + block + html.slice(end);
  }
  // Depois do import map ("three"), logo antes do script principal.
  const anchor = html.indexOf('  <script type="module" src="app/main.js');
  if (anchor < 0) throw new Error('index.html: script principal não encontrado');
  return `${html.slice(0, anchor)}${block}\n${html.slice(anchor)}`;
}
