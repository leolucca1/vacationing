// Preços de referência por cidade, cada um com fonte, data e moeda de origem.
// Substituem as faixas editoriais por semana (destination.profiles.js) só nas
// categorias e opções que a fonte cobre; o resto continua estimativa editorial.
// A conversão para reais é feita uma vez, a partir da moeda de origem, com a
// cotação do BCB que a interface passa (currency.rateTable).
//
// Tipos de preço (kind):
//   'listing'  anúncios vistos numa data, não cotação das datas da viagem;
//   'survey'   levantamento de preços (ex.: Numbeo), com o mês da coleta;
//   'official' tarifa oficial publicada, com a data de vigência;
//   'estimate' estimativa de fontes não oficiais (só no item airport), sempre rotulada.
import { convertToBRL } from './currency.js';
import { STYLE_FACTORS } from './planner.estimates.js';

const plain = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export const CITY_PRICES = Object.freeze({
  'Chile:santiago': Object.freeze({
    city: 'Santiago',
    items: Object.freeze({
      // Traslado: Centropuerto, Aeroporto SCL → Metro República/Pajaritos/Terminal Sur; por pessoa e trecho.
      airport: { low: 2500, high: 2500, currency: 'CLP', kind: 'official', checkedOn: '2026-12-07', covers: 'ida e volta Aeroporto SCL ↔ cidade de ônibus Centropuerto (2 trechos por pessoa, CLP 2.500 por trecho, até Metro República, Metro Pajaritos ou Terminal Sur); não inclui o metrô até o hotel, táxi nem aplicativo', label: 'Centropuerto (site oficial), tarifa do trecho aeroporto ↔ cidade', url: 'https://www.centropuerto.cl/' },
      // Quarto privativo simples, cobrado por quarto e noite, conforme a ocupação:
      // 1 adulto = quarto individual; 2 adultos = quarto duplo (casal ou twin).
      // Piso: tarifa publicada no site oficial do Hostal Forestal ("por noche
      // desde"; o rodapé diz "los precios son por persona", o que no quarto
      // individual dá o mesmo valor). Teto: diária média do quarto padrão do The
      // Bellavista Hostel (Tripadvisor), por quarto, ocupação não informada.
      // Referências de preço, não cotação para as datas da viagem.
      roomNight: {
        kind: 'listing',
        covers: 'quarto privativo em hostel ou pousada simples, banheiro compartilhado no piso; 1 adulto = quarto individual, 2 adultos = 1 quarto duplo; referência de preço, não cotação das suas datas',
        rooms: {
          single: {
            low: { amount: 18000, currency: 'CLP', occupancy: '1 adulto', unit: 'por quarto e noite', checkedOn: '2026-12-06', label: 'Hostal Forestal (site oficial), "Habitación individual con baño compartido", "por noche desde" CLP 18.000', url: 'https://www.hostalforestal.com/habitaciones/' },
            high: { amount: 72, currency: 'USD', occupancy: 'não informada', unit: 'por quarto e noite', checkedOn: '2026-12-06', label: 'The Bellavista Hostel, quarto padrão, diária média US$ 64–72 (Tripadvisor); usado como teto', url: 'https://www.tripadvisor.com/Hotel_Review-g294305-d304894-Reviews-or20-The_Bellavista_Hostel-Santiago_Santiago_Metropolitan_Region.html' }
          },
          double: {
            low: { amount: 25000, currency: 'CLP', occupancy: '2 adultos', unit: 'por quarto e noite', checkedOn: '2026-12-06', label: 'Hostal Forestal (site oficial), "Habitación matrimonial/twin con baño compartido", "por noche desde" CLP 25.000', url: 'https://www.hostalforestal.com/habitaciones/' },
            high: { amount: 72, currency: 'USD', occupancy: 'não informada', unit: 'por quarto e noite', checkedOn: '2026-12-06', label: 'The Bellavista Hostel, quarto padrão, diária média US$ 64–72 (Tripadvisor); usado como teto', url: 'https://www.tripadvisor.com/Hotel_Review-g294305-d304894-Reviews-or20-The_Bellavista_Hostel-Santiago_Santiago_Metropolitan_Region.html' }
          }
        }
      },
      // Refeição em restaurante simples, por pessoa.
      meal: { low: 5000, mid: 10000, high: 16000, currency: 'CLP', kind: 'survey', checkedOn: '2026-11', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Santiago' },
      // Uma viagem de metrô, tarifa adulta (horário baixo a pico).
      ride: { low: 735, high: 895, currency: 'CLP', kind: 'official', checkedOn: '2026-02-22', covers: '4 viagens por dia de metrô ou ônibus Red na cidade (horário baixo a pico); não inclui traslado do aeroporto, táxi, aplicativo nem bate-volta (Valparaíso, Cajón del Maipo, vinícolas)', label: 'Metrô de Santiago, tarifa adulta vigente desde 22/02/2026 (Diário Oficial)', url: 'https://www.diariooficial.interior.gob.cl/publicaciones/2026/02/21/44382/01/2774190.pdf' },
      // Um passeio pago por dia: funicular ida e volta até o combo do Parquemet.
      attraction: { low: 4000, high: 8000, currency: 'CLP', kind: 'listing', checkedOn: '2026-05-16', covers: '1 atração paga por dia no Cerro San Cristóbal: funicular ida e volta até o combo funicular + teleférico; caminhadas, praças e museus gratuitos sem custo; não inclui tours de vinícola, neve ou Valparaíso', label: 'Parquemet: funicular ida e volta (chile.travel) a "Combo Vive el Parque" (En Cancha, 16/05/2026)', url: 'https://www.encancha.cl/enlahora/panoramas/2026/05/16/teleferico-de-santiago-precios-horarios-y-entretenidos-panoramas-para-realizar-en-el-cerro-san-cristobal/' }
    }),
    // Quanto de cada item uma pessoa usa por dia (premissas visíveis na interface).
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  }),
  // Levantamento de 06/12/2026 (sem hospedagem: nenhuma tarifa por quarto e noite com fonte).
  'Argentina:buenos aires': Object.freeze({
    city: 'Buenos Aires',
    items: Object.freeze({
      // Traslado: Tienda León, Aeroporto de Ezeiza → Terminal Pellegrini (centro); promo web x preço de lista, por pessoa e trecho.
      airport: { low: 16500, high: 20000, currency: 'ARS', kind: 'official', checkedOn: '2026-12-06', covers: 'ida e volta Ezeiza ↔ centro (Terminal Pellegrini) de ônibus (2 trechos por pessoa; promo web ARS 16.500, preço de lista ARS 20.000 por trecho); não inclui táxi nem aplicativo', label: 'Tienda León (site oficial), traslado Ezeiza → Terminal Pellegrini', url: 'https://tiendaleon.com/' },
      meal: { low: 16211, mid: 28590, high: 55000, currency: 'ARS', kind: 'survey', checkedOn: '2026-12', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Buenos-Aires' },
      ride: { low: 1966, high: 2541, currency: 'ARS', kind: 'official', checkedOn: '2026-12-01', covers: '4 viagens por dia de metrô (Subte); menor valor com cartão SUBE registrado, maior sem registro; não inclui traslado do aeroporto, táxi nem bate-volta', label: 'Subte, tarifa desde 01/12/2026 (Resolução SBASE 265/2026, conforme El Cronista)', url: 'https://www.cronista.com/informacion-gral/cuanto-costara-el-boleto-en-subte-en-diciembre-2026-tras-el-nuevo-aumento/' },
      attraction: { low: 37000, high: 37000, currency: 'ARS', kind: 'listing', checkedOn: '2026-12-06', covers: '1 atração paga por dia: visita guiada ao Teatro Colón, tarifa geral (turista); não inclui traslado', label: 'Teatro Colón (site oficial), visita guiada, tarifa General ARS 37.000', url: 'https://www.teatrocolon.org.ar/es/visitas-guiadas' }
    }),
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  }),
  // Levantamento de 06/12/2026 (sem hospedagem: nenhuma tarifa por quarto e noite com fonte).
  'Argentina:san carlos de bariloche': Object.freeze({
    city: 'Bariloche',
    items: Object.freeze({
      // Traslado: linha 72 (Mi Bus / Transporte Amancay), centro ↔ Aeroporto BRC; tarifa municipal em vigor desde 08/07/2026.
      airport: { low: 7144.09, high: 7144.09, currency: 'ARS', kind: 'official', checkedOn: '2026-12-07', covers: 'ida e volta centro ↔ Aeroporto Internacional de Bariloche de ônibus urbano, linha 72 (2 trechos por pessoa, ARS 7.144,09 por trecho, vigente desde 08/07/2026); não inclui táxi, aplicativo nem traslado privado', label: 'Município de San Carlos de Bariloche, Resolução 2283-I-2026 (art. 4), linha 72 ao aeroporto', url: 'https://www.bariloche.gov.ar/resoluciones/content/2026/RESOLUCION%20NRO%2000002283-I-2026.pdf' },
      meal: { low: 9724, mid: 32414, high: 70000, currency: 'ARS', kind: 'survey', checkedOn: '2026-12', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Bariloche-Argentina' }
    }),
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  }),
  // Levantamento de 06/12/2026 (sem hospedagem: nenhuma tarifa por quarto e noite com fonte).
  'Uruguay:montevideu': Object.freeze({
    city: 'Montevidéu',
    items: Object.freeze({
      // Traslado: ônibus convencional (CUTCSA/COPSA/COT) do Aeroporto de Carrasco; sem tarifa oficial específica encontrada, por isso estimativa.
      airport: { low: 52, high: 150, currency: 'UYU', kind: 'estimate', checkedOn: '2026-12-07', covers: 'ida e volta Aeroporto de Carrasco ↔ centro de ônibus convencional (2 trechos por pessoa); piso = bilhete urbano de 1 hora com cartão STM (UYU 52, oficial da Intendência), teto = cerca de UYU 150 por trecho citado em guia de maio/2026; estimativa, sem tarifa oficial publicada para a linha do aeroporto; não inclui táxi nem aplicativo', label: 'Pontos pra Voar, como ir do aeroporto de Montevidéu ao centro (24/05/2026; fonte não oficial)', url: 'https://pontospravoar.com/como-ir-do-aeroporto-de-montevideu-ao-centro-da-cidade/' },
      meal: { low: 400, mid: 750, high: 1000, currency: 'UYU', kind: 'survey', checkedOn: '2026-12', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Montevideo' },
      ride: { low: 52, high: 64, currency: 'UYU', kind: 'official', checkedOn: '2026-01-05', covers: '4 viagens por dia de ônibus urbano (bilhete de 1 hora; menor valor com cartão STM, maior em dinheiro); não inclui traslado do aeroporto, táxi nem bate-volta', label: 'Intendencia de Montevideo, tarifas do transporte urbano desde 05/01/2026', url: 'https://montevideo.gub.uy/tipo/area-tematica/sistema-de-transporte-metropolitano/tarifas-del-transporte-colectivo-urbano' }
    }),
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  }),
  // Levantamento de 06/12/2026 (sem hospedagem: nenhuma tarifa por quarto e noite com fonte).
  'Portugal:lisboa': Object.freeze({
    city: 'Lisboa',
    items: Object.freeze({
      // Traslado aeroporto → centro: metrô (linha vermelha, estação Aeroporto), mesma tarifa do bilhete simples; ida e volta = 2 trechos por pessoa.
      airport: { low: 1.72, high: 1.92, currency: 'EUR', kind: 'official', checkedOn: '2026-12-06', covers: 'ida e volta aeroporto ↔ centro de metrô (2 trechos por pessoa, bilhete simples); não inclui táxi nem aplicativo', label: 'Metro de Lisboa (site oficial), bilhetes', url: 'https://www.metrolisboa.pt/en/buy/' },
      meal: { low: 12, mid: 15, high: 20, currency: 'EUR', kind: 'survey', checkedOn: '2026-12', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Lisbon' },
      ride: { low: 1.72, high: 1.92, currency: 'EUR', kind: 'official', checkedOn: '2026-12-06', covers: '4 viagens por dia de metrô ou ônibus (bilhete simples do Metro a pagamento com cartão bancário); não inclui traslado do aeroporto, táxi nem bate-volta', label: 'Metro de Lisboa (site oficial), bilhetes', url: 'https://www.metrolisboa.pt/en/buy/' },
      attraction: { low: 25.5, high: 29.9, currency: 'EUR', kind: 'listing', checkedOn: '2026-12-06', covers: '1 atração paga por dia: Oceanário de Lisboa, adulto (preço varia pelo horário de entrada); não inclui combos', label: 'Oceanário de Lisboa (site oficial), bilhete adulto', url: 'https://www.oceanario.pt/en/visit/tickets' }
    }),
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  }),
  // Levantamento de 06/12/2026 (sem hospedagem: nenhuma tarifa por quarto e noite com fonte).
  'Spain:madri': Object.freeze({
    city: 'Madri',
    items: Object.freeze({
      // Traslado: metrô linha 8 até o aeroporto = bilhete simples Zona A + suplemento do aeroporto de EUR 3,00 por trecho.
      airport: { low: 4.5, high: 5, currency: 'EUR', kind: 'official', checkedOn: '2026-12-06', covers: 'ida e volta aeroporto ↔ centro de metrô (2 trechos por pessoa): bilhete simples Zona A EUR 1,50–2,00 + suplemento do aeroporto EUR 3,00 por trecho; não inclui táxi nem aplicativo', label: 'Metro de Madrid, tarifas e suplemento do aeroporto (vigentes desde 01/01/2026, BOCM 31/12/2025)', url: 'https://www.metromadrid.es/en/viaja-en-metro/titulos-y-tarifas/aeropuerto' },
      meal: { low: 12, mid: 16, high: 25, currency: 'EUR', kind: 'survey', checkedOn: '2026-12', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Madrid' },
      ride: { low: 1.5, high: 2, currency: 'EUR', kind: 'official', checkedOn: '2026-12-06', covers: '4 viagens por dia de metrô (bilhete simples Zona A); não inclui o suplemento do aeroporto, táxi nem bate-volta', label: 'Metro de Madrid, tarifas do bilhete simples', url: 'https://www.metromadrid.es/es/viaja-en-metro/titulos-y-tarifas/tarifas' },
      attraction: { low: 15, high: 15, currency: 'EUR', kind: 'listing', checkedOn: '2026-12-06', covers: '1 atração paga por dia: Museu do Prado, entrada geral; não inclui audioguia', label: 'Turismo oficial de Madri, Museo del Prado, entrada geral EUR 15', url: 'https://www.madridcitytourism.com/puntos-de-interes/museo-del-prado' }
    }),
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  }),
  // Levantamento de 06/12/2026 (sem hospedagem: nenhuma tarifa por quarto e noite com fonte).
  'France:paris': Object.freeze({
    city: 'Paris',
    items: Object.freeze({
      // Traslado: RER B até Roissy-CDG, bilhete Paris Região ↔ Aeroportos.
      airport: { low: 14, high: 14, currency: 'EUR', kind: 'official', checkedOn: '2026-12-06', covers: 'ida e volta CDG ↔ Paris de RER B (2 trechos por pessoa, bilhete Paris Região ↔ Aeroportos EUR 14 por trecho); não inclui táxi nem aplicativo', label: 'Île-de-France Mobilités, bilhete Paris Région Aéroports, tarifa 2026', url: 'https://www.iledefrance-mobilites.fr/es/tickets-fares/detail/paris-region-airports-ticket' },
      meal: { low: 12, mid: 18, high: 25, currency: 'EUR', kind: 'survey', checkedOn: '2026-12', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Paris' },
      ride: { low: 2.05, high: 2.55, currency: 'EUR', kind: 'official', checkedOn: '2026-01-01', covers: '4 viagens por dia (ônibus/bonde 2,05; metrô/RER 2,55); não inclui traslado do aeroporto, táxi nem bate-volta', label: 'RATP, tarifas 2026', url: 'https://www.bonjour-ratp.fr/en/actualites/articles/tarifs-forfaits-navigo-2026/' },
      attraction: { low: 32, high: 32, currency: 'EUR', kind: 'listing', checkedOn: '2026-12-06', covers: '1 atração paga por dia: Museu do Louvre, ingresso geral para quem não é do Espaço Econômico Europeu; não inclui audioguia', label: 'Museu do Louvre (site oficial), ingresso geral EUR 32', url: 'https://www.louvre.fr/en/visit/hours-admission' }
    }),
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  }),
  // Levantamento de 06/12/2026 (sem hospedagem: nenhuma tarifa por quarto e noite com fonte).
  'Italy:roma': Object.freeze({
    city: 'Roma',
    items: Object.freeze({
      // Traslado: Leonardo Express, Fiumicino ↔ Roma Termini.
      airport: { low: 14, high: 14, currency: 'EUR', kind: 'official', checkedOn: '2026-12-06', covers: 'ida e volta Fiumicino ↔ Roma Termini de Leonardo Express (2 trechos por pessoa, EUR 14 por trecho); não inclui táxi nem aplicativo', label: 'Trenitalia, Leonardo Express, bilhete EUR 14', url: 'https://www.trenitalia.com/it/regionale/collegamenti-regionale/leonardo-express.html' },
      meal: { low: 12, mid: 18, high: 25, currency: 'EUR', kind: 'survey', checkedOn: '2026-12', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Rome' },
      ride: { low: 1.5, high: 1.5, currency: 'EUR', kind: 'official', checkedOn: '2026-12-06', covers: '4 viagens por dia de metrô ou ônibus (bilhete BIT, 100 minutos); não inclui traslado do aeroporto, táxi nem bate-volta', label: 'ATAC, bilhete BIT EUR 1,50', url: 'https://atac.roma.it/en/tickets-and-passes/bit' },
      attraction: { low: 18, high: 18, currency: 'EUR', kind: 'listing', checkedOn: '2026-12-06', covers: '1 atração paga por dia: Coliseu, Fórum Romano e Palatino, ingresso inteiro; não inclui guia nem áreas especiais', label: 'Parco archeologico del Colosseo (site oficial), ingresso inteiro EUR 18', url: 'https://colosseo.it/biglietti/colosseo-foro-romano-palatino/' }
    }),
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  }),
  // Levantamento de 06/12/2026 (sem hospedagem: nenhuma tarifa por quarto e noite com fonte).
  'United States of America:new york city': Object.freeze({
    city: 'Nova York',
    items: Object.freeze({
      // Traslado: AirTrain JFK até Jamaica/Howard Beach (US$ 8,75) + metrô (US$ 3,00) até Manhattan.
      airport: { low: 11.75, high: 11.75, currency: 'USD', kind: 'official', checkedOn: '2026-12-06', covers: 'ida e volta JFK ↔ Manhattan (2 trechos por pessoa): AirTrain US$ 8,75 + metrô US$ 3,00 por trecho; não inclui LaGuardia, Newark, táxi nem aplicativo', label: 'JFK (site oficial), AirTrain US$ 8,75, e MTA, tarifa de US$ 3,00', url: 'https://www.jfkairport.com/transportation/airtrain' },
      meal: { low: 20, mid: 30, high: 50, currency: 'USD', kind: 'survey', checkedOn: '2026-12', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/New-York' },
      ride: { low: 3, high: 3, currency: 'USD', kind: 'official', checkedOn: '2026-01-04', covers: '4 viagens por dia de metrô ou ônibus local (há teto semanal de US$ 35); não inclui traslado do aeroporto, táxi nem bate-volta', label: 'MTA, tarifa de US$ 3,00 desde 04/01/2026', url: 'https://www.mta.info/press-release/mta-board-adopts-fare-and-toll-increases-take-effect-january-2026' }
    }),
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  }),
  // Levantamento de 06/12/2026 (sem hospedagem: nenhuma tarifa por quarto e noite com fonte).
  'United States of America:orlando': Object.freeze({
    city: 'Orlando',
    items: Object.freeze({
      // Traslado: LYNX Link 11 (S. Orange Ave), Aeroporto MCO ↔ centro de Orlando; tarifa de uma viagem.
      airport: { low: 2, high: 2, currency: 'USD', kind: 'official', checkedOn: '2026-12-07', covers: 'ida e volta Aeroporto MCO ↔ centro de Orlando de ônibus LYNX Link 11 (2 trechos por pessoa, US$ 2,00 por viagem, valor exato em dinheiro ou app); não inclui parques, táxi nem aplicativo', label: 'LYNX (site oficial), tarifa de uma viagem US$ 2,00', url: 'https://golynx.com/plan-trip/riding-lynx/guidelines.stml' },
      meal: { low: 14, mid: 23.5, high: 35, currency: 'USD', kind: 'survey', checkedOn: '2026-12', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Orlando' },
      ride: { low: 2, high: 2, currency: 'USD', kind: 'official', checkedOn: '2026-12-06', covers: '4 viagens por dia de ônibus LYNX; não inclui traslado do aeroporto, táxi, aplicativo nem parques', label: 'LYNX, tarifa única US$ 2,00', url: 'https://golynx.com/plan-trip/riding-lynx/guidelines.stml' }
    }),
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  }),
  // Levantamento de 06/12/2026 (sem hospedagem: nenhuma tarifa por quarto e noite com fonte).
  'Mexico:cancun': Object.freeze({
    city: 'Cancún',
    items: Object.freeze({
      // Traslado: ônibus ADO do aeroporto até a rodoviária do centro; fontes não oficiais.
      airport: { low: 110, high: 140, currency: 'MXN', kind: 'estimate', checkedOn: '2026-12-07', covers: 'ida e volta Aeroporto CUN ↔ rodoviária ADO do centro de Cancún (2 trechos por pessoa, MXN 110 a 140 por trecho conforme a fonte); estimativa, sem tarifa oficial da ADO conferida; não deixa na porta do hotel nem inclui táxi ou aplicativo', label: 'The Better Vacation, traslados do aeroporto de Cancún (2026; fonte não oficial, MXN 110 a 140)', url: 'https://thebettervacation.com/es/cancun/traslados-aeropuerto-cancun/' },
      meal: { low: 130, mid: 175, high: 494, currency: 'MXN', kind: 'survey', checkedOn: '2026-12', covers: '2 refeições em restaurante simples + café da manhã (meia refeição) por pessoa e dia', label: 'Numbeo, refeição em restaurante simples', url: 'https://www.numbeo.com/cost-of-living/in/Cancun' }
    }),
    perDay: Object.freeze({ meals: 2.5, rides: 4, attractions: 1 })
  })
});

/** Preços da cidade da viagem, ou null (sem cidade ou cidade sem levantamento). */
export function cityPricesFor(trip) {
  if (!trip?.city?.name) return null;
  return CITY_PRICES[`${trip.countryKey}:${plain(trip.city.name)}`] ?? null;
}

const toBRL = (item, value, rates) => convertToBRL(value, item.currency, rates);

/** Fonte resumida de um item (ou de cada amostra dele), para mostrar junto do valor. */
export function priceSources(item, rates) {
  return (item.samples ?? [item]).map(sample => {
    const fx = sample.currency === 'BRL' ? null : convertToBRL(1, sample.currency, rates);
    return { label: sample.label, url: sample.url, kind: item.kind, checkedOn: sample.checkedOn, currency: sample.currency, low: sample.low, high: sample.high, ...(fx ? { fxRate: fx.rate, fxDate: fx.date } : {}) };
  });
}
const amountRange = item => `${item.currency} ${item.low === item.high ? item.low.toLocaleString('pt-BR') : `${item.low.toLocaleString('pt-BR')}–${item.high.toLocaleString('pt-BR')}`}`;
const money = (currency, value) => `${currency} ${value.toLocaleString('pt-BR')}`;

/** Quartos para o grupo: duplos para cada par de adultos e um individual para quem sobra. */
export const roomPlan = travelers => ({ double: Math.floor(Math.max(1, travelers) / 2), single: Math.max(1, travelers) % 2 });

function roomRange(roomNight, plan, nights, rates) {
  let low = 0;
  let high = 0;
  for (const [type, count] of Object.entries(plan)) {
    if (!count) continue;
    const room = roomNight.rooms[type];
    const lowBRL = convertToBRL(room.low.amount * count * nights, room.low.currency, rates);
    const highBRL = convertToBRL(room.high.amount * count * nights, room.high.currency, rates);
    if (!lowBRL || !highBRL) return null;
    low += lowBRL.amountBRL;
    high += highBRL.amountBRL;
  }
  return { low, high };
}

function roomSources(roomNight, plan, rates) {
  const used = Object.entries(plan).filter(([, count]) => count).flatMap(([type]) => [roomNight.rooms[type].low, roomNight.rooms[type].high]);
  return [...new Map(used.map(sample => [sample.label, sample])).values()].map(sample => {
    const fx = convertToBRL(1, sample.currency, rates);
    return { label: `${sample.label} · ${sample.unit}, ocupação: ${sample.occupancy}`, url: sample.url, kind: roomNight.kind, checkedOn: sample.checkedOn, currency: sample.currency, amount: sample.amount, occupancy: sample.occupancy, unit: sample.unit, ...(fx ? { fxRate: fx.rate, fxDate: fx.date } : {}) };
  });
}

const ROOM_NAMES = { single: ['quarto individual', 'quartos individuais'], double: ['quarto duplo', 'quartos duplos'] };
function roomFormula(roomNight, plan, nights) {
  return Object.entries(plan).filter(([, count]) => count).map(([type, count]) => {
    const room = roomNight.rooms[type];
    return `${nights} noites × ${count} ${ROOM_NAMES[type][count === 1 ? 0 : 1]} × ${money(room.low.currency, room.low.amount)} a ${money(room.high.currency, room.high.amount)}`;
  }).join(' + ');
}

/**
 * Custo por categoria a partir dos preços da cidade. Cada categoria só aparece
 * quando a fonte cobre a escolha da viagem; as outras ficam para a estimativa
 * editorial. Valores em reais, faixa baixa e alta.
 * @returns {{ city: string, parts: Record<string, { low: number, high: number, sources: object[], formula: string }> } | null}
 */
export function cityCostParts(entry, { days, nights, travelers = 1, lodging = 'simple', stay = null, style = null, transport = null, oneWay = false }, rates) {
  if (!entry || !rates || days > 28) return null;
  const count = Math.max(1, travelers);
  const { items, perDay } = entry;
  const parts = {};
  // Faixa em reais: o menor piso e o maior teto entre as amostras, cada uma convertida da sua moeda.
  const range = (item, factor) => {
    const values = (item.samples ?? [item]).map(sample => [toBRL(sample, sample.low * factor, rates), toBRL(sample, sample.high * factor, rates)]);
    if (values.some(([low, high]) => !low || !high)) return null;
    return { low: Math.min(...values.map(([low]) => low.amountBRL)), high: Math.max(...values.map(([, high]) => high.amountBRL)) };
  };

  // Hospedagem: só quarto privativo simples em hotel ou pousada. O preço é do
  // quarto inteiro: nunca dividido nem multiplicado pelos ocupantes.
  if ((stay === null || stay === 'hotel') && (lodging ?? 'simple') === 'simple' && items.roomNight) {
    const plan = roomPlan(count);
    const value = roomRange(items.roomNight, plan, nights, rates);
    if (value) parts.lodging = { ...value, rooms: plan, sources: roomSources(items.roomNight, plan, rates), covers: items.roomNight.covers, formula: roomFormula(items.roomNight, plan, nights) };
  }
  const styled = STYLE_FACTORS[style] ?? STYLE_FACTORS.balanced;
  const styleNote = factor => (factor === 1 ? '' : ` × ${String(factor).replace('.', ',')} (estilo)`);
  if (items.meal && (stay === null || stay === 'hotel')) {
    const value = range(items.meal, perDay.meals * days * count * styled.food);
    if (value) parts.food = { ...value, sources: priceSources(items.meal, rates), covers: items.meal.covers, formula: `${days} dias × ${count} × ${String(perDay.meals).replace('.', ',')} refeições × ${amountRange(items.meal)}${styleNote(styled.food)}` };
  }
  if (items.ride && (transport === null || transport === 'public' || transport === 'mixed')) {
    const value = range(items.ride, perDay.rides * days * count);
    if (value) parts.transport = { ...value, sources: priceSources(items.ride, rates), covers: items.ride.covers, formula: `${days} dias × ${count} × ${perDay.rides} viagens × ${amountRange(items.ride)}` };
  }
  // Traslado do aeroporto: tarifa oficial do transporte público, ida e volta (2 trechos) por pessoa, uma vez na viagem.
  if (items.airport) {
    const legs = oneWay ? 1 : 2;
    const value = range(items.airport, legs * count);
    if (value) parts.transfer = { ...value, sources: priceSources(items.airport, rates), covers: oneWay ? 'traslado só na chegada' : items.airport.covers, formula: `${count} × ${oneWay ? '1 trecho (só ida)' : '2 trechos (ida e volta)'} × ${amountRange(items.airport)}` };
  }
  if (items.attraction) {
    const value = range(items.attraction, perDay.attractions * days * count * styled.activities);
    if (value) parts.activities = { ...value, sources: priceSources(items.attraction, rates), covers: items.attraction.covers, formula: `${days} dias × ${count} × 1 passeio pago × ${amountRange(items.attraction)}${styleNote(styled.activities)}` };
  }
  return Object.keys(parts).length ? { city: entry.city, parts } : null;
}
