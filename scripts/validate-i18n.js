// Auditoria das traduções da interface (js/i18n): en e es têm exatamente as chaves
// do português, com os mesmos {parâmetros}, e o padrão continua sendo pt-BR.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DICTIONARIES, LANGUAGES, applyLang, loadAllLangs, normalizeLang, t } from '../js/i18n/index.js';

await loadAllLangs();
const { pt, en, es } = DICTIONARIES;
// {in}/{of}/{to} (pt, #67) são derivados de {name}/{place}/{city}: contam como esse mesmo parâmetro.
const GRAMMAR = new Set(['in', 'of', 'to', 'name', 'place', 'city']);
const params = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => (GRAMMAR.has(match[1]) ? 'base' : match[1])).sort().join(',');

for (const [name, dictionary] of [['en', en], ['es', es]]) {
  for (const key of Object.keys(pt)) assert.ok(Object.hasOwn(dictionary, key), `${name}: falta a chave "${key}"`);
  for (const key of Object.keys(dictionary)) assert.ok(Object.hasOwn(pt, key), `${name}: chave "${key}" não existe em pt`);
  for (const [key, text] of Object.entries(dictionary)) {
    assert.ok(typeof text === 'string' && text.trim(), `${name}.${key} vazio`);
    assert.equal(params(text), params(pt[key]), `${name}.${key}: parâmetros diferentes do português`);
  }
}
for (const [key, text] of Object.entries(pt)) assert.ok(typeof text === 'string' && text.trim(), `pt.${key} vazio`);

// Padrão pt-BR; valor desconhecido (inclusive "constructor") vira português.
assert.deepEqual(Object.keys(LANGUAGES), ['pt', 'en', 'es']);
for (const bad of [undefined, null, '', 'fr', 'constructor', '__proto__', 'EN', 42]) assert.equal(normalizeLang(bad), 'pt');
const root = { lang: '' };
assert.equal(applyLang('en', root), 'en');
assert.equal(root.lang, 'en');
assert.equal(applyLang('es', root), 'es');
assert.equal(root.lang, 'es');
assert.equal(applyLang('lixo', root), 'pt');
assert.equal(root.lang, 'pt-BR');

// t(): idioma atual, parâmetros e queda para o português.
assert.equal(t('tour.next', null, 'en'), 'Next');
assert.equal(t('header.trips.many', { n: 3 }, 'es'), 'Viajes: 3 guardados');
assert.equal(t('chave.inexistente', null, 'en'), 'chave.inexistente');
assert.equal(t('tour.next', null, 'fr'), pt['tour.next']);
assert.match(en['notice.text'], /Brazilian/);
assert.match(es['notice.text'], /brasileño/);

// O idioma não vem do navegador: nada no código lê navigator.language(s).
for (const file of ['js/i18n/index.js', 'src/state/store.js', 'src/state/actions.js', 'src/main.jsx']) {
  assert.ok(!/navigator\.languages?\b/.test(await readFile(new URL(`../${file}`, import.meta.url), 'utf8')), `${file} detecta o idioma do navegador`);
}

console.log(`Traduções OK: ${Object.keys(pt).length} textos em pt, en e es; padrão pt-BR, sem detecção automática.`);
