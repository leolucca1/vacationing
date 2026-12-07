// Preposição + artigo corretos para os 196 países, pelo nome em português (namePt):
// "no Chile", "na Argentina", "em Portugal", "nos Estados Unidos", "nas Bahamas".
// O dataset não traz gênero/artigo, então ele fica neste mapa explícito.
// Artigo: 'o' | 'a' | 'os' | 'as' | '' (sem artigo: "em Cuba", "de Cuba").
// Nomes que não são países (cidades, regiões) recebem "em X" / "de X" / "para X".

const ARTICLE = {
  o: [
    'Afeganistão', 'Azerbaijão', 'Barein', 'Benin', 'Butão', 'Brasil', 'Burundi', 'Camboja', 'Canadá', 'Chade', 'Chile',
    'Congo - Kinshasa', 'Djibuti', 'Equador', 'Egito', 'Gabão', 'Haiti', 'Irã', 'Iraque', 'Japão', 'Cazaquistão', 'Kosovo',
    'Quênia', 'Kuwait', 'Quirguistão', 'Laos', 'Líbano', 'Lesoto', 'Malaui', 'Mali', 'México', 'Montenegro', 'Nepal', 'Níger',
    'Paquistão', 'Panamá', 'Paraguai', 'Peru', 'Catar', 'Senegal', 'Sudão do Sul', 'Sri Lanka', 'Sudão', 'Suriname',
    'Tadjiquistão', 'Timor-Leste', 'Togo', 'Turcomenistão', 'Reino Unido', 'Uruguai', 'Uzbequistão', 'Vietnã', 'Iêmen',
    'Zimbábue', 'Belize'
  ],
  a: [
    'Albânia', 'Argélia', 'Argentina', 'Armênia', 'Austrália', 'Áustria', 'Bielorrússia', 'Bélgica', 'Bolívia', 'Bósnia e Herzegovina', 'Bulgária',
    'República Centro-Africana', 'China', 'Colômbia', 'República do Congo', 'Costa Rica', 'Costa do Marfim', 'Croácia',
    'Tchéquia', 'Dinamarca', 'Dominica', 'República Dominicana', 'Guiné Equatorial', 'Eritreia', 'Estônia', 'Etiópia',
    'Finlândia', 'França', 'Gâmbia', 'Geórgia', 'Alemanha', 'Grécia', 'Guatemala', 'Guiné', 'Guiné-Bissau', 'Guiana',
    'Hungria', 'Islândia', 'Índia', 'Indonésia', 'Irlanda', 'Itália', 'Jamaica', 'Jordânia', 'Coreia do Norte', 'Coreia do Sul',
    'Letônia', 'Libéria', 'Líbia', 'Lituânia', 'Malásia', 'Mauritânia', 'Micronésia', 'Moldávia', 'Mongólia', 'Namíbia',
    'Nova Zelândia', 'Nicarágua', 'Nigéria', 'Macedônia do Norte', 'Noruega', 'Papua-Nova Guiné', 'Polônia', 'Romênia',
    'Rússia', 'Arábia Saudita', 'Sérvia', 'Eslováquia', 'Eslovênia', 'Somália', 'África do Sul', 'Espanha', 'Suécia', 'Suíça',
    'Síria', 'Tanzânia', 'Tailândia', 'Tunísia', 'Turquia', 'Ucrânia', 'Venezuela', 'Zâmbia', 'Guiana Francesa'
  ],
  os: ['Camarões', 'Países Baixos', 'Emirados Árabes Unidos', 'Estados Unidos'],
  as: ['Bahamas', 'Comores', 'Maldivas', 'Ilhas Marshall', 'Seicheles', 'Ilhas Salomão', 'Filipinas'],
  // Sem artigo ("em Portugal", "de Cuba"): nome próprio, ilhas e países usados assim em português.
  none: [
    'Andorra', 'Angola', 'Antígua e Barbuda', 'Bangladesh', 'Barbados', 'Botsuana', 'Brunei', 'Burquina Faso', 'Cabo Verde',
    'Cuba', 'Chipre', 'El Salvador', 'Essuatíni', 'Fiji', 'Gana', 'Granada', 'Honduras', 'Israel', 'Quiribati', 'Liechtenstein',
    'Luxemburgo', 'Madagascar', 'Malta', 'Maurício', 'Mônaco', 'Marrocos', 'Moçambique', 'Mianmar (Birmânia)', 'Nauru',
    'Omã', 'Palau', 'Portugal', 'Ruanda', 'São Cristóvão e Névis', 'Santa Lúcia', 'São Vicente e Granadinas', 'Samoa',
    'San Marino', 'São Tomé e Príncipe', 'Serra Leoa', 'Singapura', 'Taiwan', 'Tonga', 'Trinidad e Tobago', 'Tuvalu', 'Uganda',
    'Vanuatu'
  ]
};

export const COUNTRY_ARTICLES = Object.freeze(Object.fromEntries(
  Object.entries(ARTICLE).flatMap(([article, names]) => names.map(name => [name, article === 'none' ? '' : article]))
));

const IN = { o: 'no', a: 'na', os: 'nos', as: 'nas', '': 'em' };
const OF = { o: 'do', a: 'da', os: 'dos', as: 'das', '': 'de' };
const TO = { o: 'para o', a: 'para a', os: 'para os', as: 'para as', '': 'para' };

const isCountry = namePt => Object.hasOwn(COUNTRY_ARTICLES, namePt);

/** "no Chile", "na Argentina", "em Portugal". Nome que não é país: "em X". */
export const inCountry = namePt => `${isCountry(namePt) ? IN[COUNTRY_ARTICLES[namePt]] : 'em'} ${namePt}`;
/** "do Chile", "da Argentina", "de Portugal". */
export const ofCountry = namePt => `${isCountry(namePt) ? OF[COUNTRY_ARTICLES[namePt]] : 'de'} ${namePt}`;
/** "para o Chile", "para a Argentina", "para Portugal". */
export const toCountry = namePt => `${isCountry(namePt) ? TO[COUNTRY_ARTICLES[namePt]] : 'para'} ${namePt}`;

/** { in, of, to } para usar nos textos da interface ({in}, {of}, {to}). */
export const placeGrammar = name => ({ in: inCountry(name), of: ofCountry(name), to: toCountry(name) });
