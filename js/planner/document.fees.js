// Taxas OFICIAIS de documentos que o brasileiro paga, com fonte, data e moeda.
// Mostradas na etapa Documentos do Planejador. Só entra aqui valor publicado pelo
// órgão emissor; documento sem taxa publicada (ex.: autorização do México, que
// não cobra de brasileiros) fica de fora. Seguro viagem não tem preço aqui.
import { convertToBRL } from './currency.js';

export const DOCUMENT_FEES = Object.freeze([
  Object.freeze({
    id: 'passport',
    label: 'Passaporte comum brasileiro',
    when: 'se você ainda não tiver ou ele estiver vencido',
    amount: 257.25,
    currency: 'BRL',
    checkedOn: '2026-12-06',
    sourceLabel: 'Polícia Federal, taxa de emissão do passaporte comum (GRU)',
    url: 'https://www.gov.br/pf/pt-br/assuntos/passaporte/documentacao/formulario/pagar-taxa',
    note: 'Há acréscimo em urgência e em caso de perda do passaporte anterior.'
  }),
  Object.freeze({
    id: 'us-visa',
    label: 'Visto de turista dos EUA (B1/B2)',
    countryKey: 'United States of America',
    eligibility: ['visa-required'],
    amount: 185,
    currency: 'USD',
    checkedOn: '2026-12-06',
    sourceLabel: 'Departamento de Estado dos EUA, taxa de solicitação de visto (MRV)',
    url: 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/fees/fees-visa-services.html',
    note: 'Paga na solicitação, não é reembolsável. Pode haver taxa adicional na emissão (a "Visa Integrity Fee" de US$ 250, criada por lei em 2025, ainda sem cobrança confirmada na fonte oficial): confira antes de pagar.'
  }),
  Object.freeze({
    id: 'ca-eta',
    label: 'eTA do Canadá',
    countryKey: 'Canada',
    eligibility: ['visa-required', 'authorization'],
    when: 'só se você for elegível à eTA (viagem aérea e visto canadense de visitante nos últimos 10 anos ou visto americano válido); senão o Canadá exige visto de visitante, com outra taxa',
    amount: 7,
    currency: 'CAD',
    checkedOn: '2026-12-06',
    sourceLabel: 'Governo do Canadá (IRCC), como solicitar a eTA',
    url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/eta/apply.html',
    note: 'Por pessoa, paga no pedido; válida por até 5 anos.'
  }),
  Object.freeze({
    id: 'uk-eta',
    label: 'ETA do Reino Unido',
    countryKey: 'United Kingdom',
    eligibility: ['authorization'],
    amount: 20,
    currency: 'GBP',
    checkedOn: '2026-12-06',
    sourceLabel: 'GOV.UK, ETA (£ 20 desde 08/04/2026; antes £ 16)',
    url: 'https://www.gov.uk/eta',
    note: 'Por pessoa, não reembolsável. Sites de terceiros cobram mais que o valor oficial.'
  })
]);

/** Texto do seguro viagem: só recomendação, sem preço. */
export const TRAVEL_INSURANCE_NOTE = 'Seguro viagem: recomendado, e exigido por alguns destinos (como o espaço Schengen). Compare coberturas e cotações; o Vacationing não estima preço de seguro.';

/**
 * Taxas de documento para o país da viagem. O passaporte aparece em viagem
 * internacional; os demais só quando o país exige aquele documento
 * (visaPolicyBR.eligibility). Cada item traz o valor em reais quando há cotação.
 */
export function documentFeesFor(countryKey, country, rates = null) {
  const eligibility = country?.visaPolicyBR?.eligibility;
  if (!country || eligibility === 'domestic') return [];
  return DOCUMENT_FEES
    .filter(fee => (fee.id === 'passport' ? true : fee.countryKey === countryKey && fee.eligibility.includes(eligibility)))
    .map(fee => {
      const brl = fee.currency === 'BRL' ? { amountBRL: fee.amount } : convertToBRL(fee.amount, fee.currency, rates);
      return { ...fee, amountBRL: brl ? Math.round(brl.amountBRL * 100) / 100 : null, fxRate: brl?.rate ?? null, fxDate: brl?.date ?? null };
    });
}
