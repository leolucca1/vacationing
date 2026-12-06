// Funções puras do planejador: validade das fontes de preço e exportação .ics.
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** Aviso se a data da fonte (AAAA-MM-DD ou AAAA-MM) tem mais de 6 meses em relação a `now`; senão null. */
export function priceStaleness(checkedOn, now = new Date()) {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(checkedOn ?? ''));
  if (!match) return null;
  const [year, month] = [Number(match[1]), Number(match[2])];
  if (month < 1 || month > 12) return null;
  const limit = match[3] ? new Date(year, month - 1 + 6, Number(match[3])) : new Date(year, month + 6, 0); // só mês: vale até o fim do mês
  if (new Date(now.getFullYear(), now.getMonth(), now.getDate()) <= limit) return null;
  return `preço de ${MONTHS[month - 1]}/${year}, pode ter mudado`;
}

const icsEscape = text => String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsDay = iso => iso.replace(/-/g, '');

/** Texto .ics (CRLF) de um evento de dia inteiro, da ida até a volta (DTEND exclusivo). null sem datas exatas. */
export function tripIcs({ id, title, startDate, endDate }, now = new Date()) {
  if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(startDate ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(endDate ?? '') || endDate < startDate) return null;
  const [y, m, d] = endDate.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vacationing//Planejador//PT-BR', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:${icsEscape(id)}@vacationing`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${icsDay(startDate)}`, `DTEND;VALUE=DATE:${icsDay(next)}`,
    `SUMMARY:${icsEscape(title)}`, 'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n') + '\r\n';
}
