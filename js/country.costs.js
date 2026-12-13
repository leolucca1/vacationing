// Gastos no destino dos países sem perfil regional na Descoberta: faixa por
// pessoa e por semana, em reais, na mesma base de TRIP_REFERENCE (1 pessoa,
// 7 noites em quarto privativo simples, refeições, transporte local e passeios
// básicos; sem passagem). Faixas editoriais arredondadas a R$ 500, comparadas
// com os perfis revisados de custo parecido (ex.: Tailândia 3.500–6.000,
// Marrocos 3.500–6.000, Caribe de ilhas caras 7.000+). Não são cotações.
// Onde o turismo exige guia ou passeio organizado (Coreia do Norte,
// Turcomenistão) ou a oferta de hospedagem é pequena e cara (Djibuti, Guiné
// Equatorial, Pacífico), a faixa já inclui isso. Só o planejador de custos usa
// estes números: a Descoberta continua só com os perfis revisados.
export const COUNTRY_COSTS_REVIEWED_ON = '2026-12-13';

export const COUNTRY_COSTS = Object.freeze({
  // África
  Benin: [3000, 5500], 'Burkina Faso': [3000, 5000], Burundi: [2500, 4500], Cameroon: [3500, 6000],
  'Central African Rep.': [5000, 9000], Chad: [5000, 9000], Comoros: [4000, 7000], Congo: [4500, 8000],
  'D.R. Congo': [5000, 9000], 'Ivory Coast': [4000, 7000], Djibouti: [5500, 9500], 'Eq. Guinea': [6000, 10000],
  Eritrea: [3500, 6000], Swaziland: [3500, 6000], Gabon: [5500, 9500], Gambia: [3000, 5000],
  Guinea: [3500, 6500], 'Guinea-Bissau': [3500, 6000], Lesotho: [3000, 5500], Liberia: [4500, 8000],
  Libya: [4500, 8000], Malawi: [3000, 5500], Mali: [3500, 6000], Mauritania: [3500, 6500],
  Niger: [3500, 6500], Nigeria: [4500, 8000], 'Sierra Leone': [4000, 7000], Somalia: [5000, 9500],
  'S. Sudan': [6000, 11000], Sudan: [4000, 7500], Togo: [3000, 5000],
  // Ásia
  Afghanistan: [3500, 6500], Bahrain: [5000, 8500], Bangladesh: [2500, 4500], Brunei: [4500, 7500],
  Cambodia: [2500, 4500], Iran: [2500, 4500], Iraq: [3500, 6500], Israel: [7000, 11500],
  Jordan: [4500, 7500], 'N. Korea': [9000, 15000], Kuwait: [5500, 9000], Kyrgyzstan: [2500, 4500],
  Laos: [2500, 4500], Lebanon: [4000, 7000], 'Myanmar (Burma)': [3000, 5000], Pakistan: [2500, 4500],
  Qatar: [6000, 10000], 'Sri Lanka': [2500, 4500], Syria: [3000, 5500], Taiwan: [4500, 7500],
  Tajikistan: [2500, 4500], 'Timor-Leste': [4000, 7000], Turkmenistan: [4500, 8000], Yemen: [4500, 8500],
  // Europa
  Belarus: [3000, 5000], Kosovo: [2500, 4500], Russia: [3500, 6500], Ukraine: [3000, 5000],
  // Caribe
  'Antigua & Barbuda': [7000, 11500], Bahamas: [8000, 13000], Barbados: [7500, 12000], Dominica: [5500, 9000],
  Grenada: [6000, 10000], Haiti: [4500, 8000], 'St. Kitts & Nevis': [7000, 11500], 'St. Lucia': [7000, 11500],
  'St. Vincent & Grenadines': [6000, 10000], 'Trinidad & Tobago': [5000, 8500],
  // América do Sul
  Guyana: [4500, 7500], Suriname: [4000, 6500], Venezuela: [3500, 6500], 'Fr. Guiana': [6000, 10000],
  // Oceania
  Kiribati: [5000, 8500], 'Marshall Islands': [6000, 10000], Micronesia: [5500, 9000], Nauru: [6000, 10000],
  Palau: [7000, 11500], 'Papua New Guinea': [6000, 10500], 'Solomon Islands': [5500, 9500], Tuvalu: [5000, 8500]
});
