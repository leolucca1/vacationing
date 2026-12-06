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
// RFC 5545 3.1: linhas com mais de 75 octetos são dobradas (CRLF + espaço), sem cortar caracteres UTF-8.
function icsFold(line) {
  const encoder = new TextEncoder();
  const parts = [];
  let current = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > (parts.length ? 74 : 75)) { parts.push(current); current = ''; size = 0; }
    current += char;
    size += bytes;
  }
  parts.push(current);
  return parts.join('\r\n ');
}
const icsAlarm = (days, text) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(text)}`, `TRIGGER:-P${days}D`, 'END:VALARM'];
const icsDay = iso => iso.replace(/-/g, '');

/** Texto .ics (CRLF) de um evento de dia inteiro, da ida até a volta (DTEND exclusivo). null sem datas exatas. */
export function tripIcs({ id, title, startDate, endDate }, now = new Date()) {
  if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(startDate ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(endDate ?? '') || endDate < startDate) return null;
  const [y, m, d] = endDate.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const place = String(title).replace(/^Viagem para /, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vacationing//Planejador//PT-BR', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:${icsEscape(id)}@vacationing`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${icsDay(startDate)}`, `DTEND;VALUE=DATE:${icsDay(next)}`,
    `SUMMARY:${icsEscape(title)}`,
    ...icsAlarm(30, `Conferir passaporte, visto e seguro da viagem para ${place}`),
    ...icsAlarm(3, `Check-in e documentos da viagem para ${place}`),
    'END:VEVENT', 'END:VCALENDAR'
  ].map(icsFold).join('\r\n') + '\r\n';
}
