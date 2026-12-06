// Confere as páginas de país (paises/) e o sitemap: em dia com os dados (o
// gerador produz exatamente o que está no disco), uma por país, com prévia de
// compartilhamento completa e link para o globo.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { buildAll, SITE_URL } from './build-country-pages.js';
import { COUNTRIES } from '../js/countries.dataset.js';
import { countrySlug } from '../js/country.slug.js';

const root = new URL('../', import.meta.url);
const files = await buildAll();
for (const [path, content] of Object.entries(files)) {
  let disk = null;
  try { disk = await readFile(new URL(path, root), 'utf8'); } catch { /* falta */ }
  assert.equal(disk, content, `${path} desatualizado: rode npm run build:pages`);
}
const dirs = (await readdir(new URL('paises/', root), { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name);
const countries = Object.values(COUNTRIES);
assert.equal(dirs.length, countries.length, 'uma página por país, sem sobras');
for (const country of countries) {
  const html = files[`paises/${countrySlug(country.namePt)}/index.html`];
  assert.ok(html, `${country.namePt}: sem página`);
  for (const tag of ['og:title', 'og:description', 'og:image', 'og:url']) assert.match(html, new RegExp(`property="${tag}" content="[^"]+"`), `${country.namePt}: ${tag}`);
  // Resultado do Google: título até ~65 caracteres, descrição inteira (sem corte) até 158.
  const shownTitle = /<title>([^<]*)<\/title>/.exec(html)?.[1].replaceAll('&#39;', "'") ?? '';
  const shownDescription = /name="description" content="([^"]*)"/.exec(html)?.[1] ?? '';
  assert.ok(shownTitle.length > 20 && shownTitle.length <= 65, `${country.namePt}: título com ${shownTitle.length} caracteres`);
  assert.ok(shownDescription.length <= 158 && !shownDescription.endsWith('…'), `${country.namePt}: descrição cortada`);
  assert.match(shownDescription, /brasileiro|nacional/, `${country.namePt}: descrição responde a regra de entrada`);
  assert.match(html, /property="og:image" content="https:\/\//, `${country.namePt}: imagem https`);
  assert.ok(html.includes(`href="../../#/${country.alpha2}"`), `${country.namePt}: link para o globo`);
  assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}paises/${countrySlug(country.namePt)}/">`), `${country.namePt}: canonical`);
  // Scripts externos permitidos: estatísticas sem cookies da Cloudflare e o Travelpayouts Drive.
  const scripts = html.match(/<script[^>]*src="[^"]*"/g) ?? [];
  assert.ok(scripts.every(tag => (tag.includes('src="https://static.cloudflareinsights.com/beacon.min.js"') || tag.includes('src="https://tpembars.com/NjA4ODkw.js?t=608890"'))), `${country.namePt}: script externo fora da lista`);
}
// Páginas das capitais: link para a cidade no globo, canonical e volta para o país.
const capitalPages = Object.keys(files).filter(path => path.startsWith('cidades/'));
const cityDirs = (await readdir(new URL('cidades/', root), { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name);
assert.equal(cityDirs.length, capitalPages.length, 'páginas de capitais sem sobras');
assert.ok(capitalPages.length >= 40, 'páginas de capitais: menos do que o esperado');
for (const path of capitalPages) {
  const html = files[path];
  assert.match(html, /href="\.\.\/\.\.\/#\/[A-Z]{2}\/i\d+"/, `${path}: link para a cidade no globo`);
  assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}${path.replace(/index\.html$/, '')}">`), `${path}: canonical`);
  assert.match(html, /href="\.\.\/\.\.\/paises\/[a-z0-9-]+\/"/, `${path}: volta para o país`);
  assert.match(html, /property="og:image" content="https:\/\//, `${path}: imagem https`);
  const scripts = html.match(/<script[^>]*src="[^"]*"/g) ?? [];
  assert.ok(scripts.every(tag => (tag.includes('src="https://static.cloudflareinsights.com/beacon.min.js"') || tag.includes('src="https://tpembars.com/NjA4ODkw.js?t=608890"'))), `${path}: script externo fora da lista`);
}
const sitemap = files['sitemap.xml'];
assert.equal((sitemap.match(/<loc>/g) ?? []).length, countries.length + capitalPages.length + 5, 'sitemap: início, índice, países, capitais, cupons, parceiros e privacidade');
console.log(`Páginas de país: ${countries.length} páginas, ${capitalPages.length} de capitais, índice e sitemap em dia com os dados.`);
