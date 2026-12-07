// Data de observação de uma passagem (foundOn, AAAA-MM-DD) no formato DD/MM/AAAA.
// #65: o preço "visto recentemente" sempre aparece com a data ao lado.

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})/;

/** "2026-11-13" → "13/11/2026"; null quando não é uma data válida. */
export function fareDate(foundOn) {
  const match = ISO_DAY.exec(String(foundOn ?? ''));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : null;
}

/** Data de hoje (fuso local) como DD/MM/AAAA, usada quando a resposta não traz foundOn. */
export function todayDate(now = new Date()) {
  const pad = value => String(value).padStart(2, '0');
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
}

/** Data a mostrar: a observada pelo fornecedor ou, sem ela, a da consulta (hoje). { date, observed } */
export function fareSeen(foundOn, now = new Date()) {
  const observed = fareDate(foundOn);
  return observed ? { date: observed, observed: true } : { date: todayDate(now), observed: false };
}
