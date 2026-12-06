// Complementos editoriais para destinos americanos. Regras de fronteira
// foram consultadas em fontes oficiais em 2026-09 e exigem reconfirmação pré-viagem.
const entry = (visaPolicyBR, maxStay, passportValidity, documents, health, officialSource, status = 'verified') => ({
  visaPolicyBR, maxStay, passportValidity, documents, health,
  officialSource, verifiedAt: '2026-09', status
});
const item = (icon, label) => ({ icon, label });
const group = (name, items) => ({ group: name, items });

export const AMERICAS_PRIORITY_ENRICHMENT = Object.freeze({
  Canada: {
    currency: 'Dólar canadense (CAD)', symbol: 'CA$', lang: 'inglês e francês',
    timezoneLabel: 'UTC−8 a UTC−2h30, conforme província e horário de verão', voltage: '120V · tipos A/B',
    bestTime: 'Junho a setembro favorece cidades e parques; setembro e outubro oferecem cores de outono em parte do leste. Dezembro a março é a época de atividades de inverno, com condições muito diferentes entre regiões.',
    months: [1, 1, 1, 2, 2, 3, 3, 3, 3, 2, 1, 1],
    airport: 'YYZ', airportCity: 'Toronto', majorAirports: ['YYZ', 'YVR'],
    flightNote: 'YYZ atende Toronto e o leste; YVR é porta de entrada para Vancouver e a costa do Pacífico. Escalas e duração variam conforme a rota; não presuma voo direto.',
    borderStatus: 'open', borderNote: 'Brasileiros em geral precisam de visto; alguns podem solicitar eTA para viagem aérea, sob condições específicas.',
    visa: 'req', visaText: 'Visto de visitante é a regra. Para chegada ou trânsito aéreo, brasileiro com visto canadense de visitante emitido nos últimos 10 anos ou visto americano de não imigrante válido ao solicitar pode ser elegível à eTA. Por terra ou mar, exige-se visto canadense.',
    passport: 'Passaporte válido durante a viagem; para solicitar visto, o governo canadense recomenda pelo menos 6 meses de validade na data prevista da viagem.',
    vaccines: 'Confira exigências sanitárias da rota e de conexões antes de embarcar; seguro médico de viagem é recomendado.',
    visaPolicyBR: {
      eligibility: 'visa-required',
      detail: 'Visto de visitante é a regra. O governo do Canadá lista o Brasil entre os países elegíveis à eTA apenas para viagem aérea (chegada ou trânsito), estadia temporária e quem tenha tido visto canadense de visitante nos últimos 10 anos ou tenha visto americano de não imigrante válido ao solicitar. Por terra, ônibus, trem ou navio (inclusive cruzeiro), é preciso visto.',
      source: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/eta/eligibility/eta-x.html',
      verifiedOn: '2026-12-06'
    },
    entryRequirements: { ...entry(
      'Visto de visitante para brasileiros, salvo elegibilidade à eTA em viagem aérea: visto canadense de visitante nos últimos 10 anos ou visto americano de não imigrante válido na solicitação. Chegada por terra ou mar exige visto; visto canadense válido dispensa eTA.',
      'Normalmente até 6 meses, conforme decisão do agente de fronteira; o prazo pode ser diferente.',
      'Passaporte válido. Para pedir visto, a orientação oficial recomenda pelo menos 6 meses desde a data prevista da viagem.',
      'Leve visto válido ou eTA aprovada vinculada ao mesmo passaporte, conforme o caso; passagem de saída, hospedagem e recursos podem ser solicitados.',
      'Verifique exigências sanitárias de origem e trânsito; seguro médico é recomendado.',
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/eta/eligibility/eta-x.html'
    ), modality: 'visa' },
    foods: [
      { e: '🍟', name: 'Poutine', desc: 'Batatas fritas com queijo em grãos e molho quente, associadas ao Québec.' },
      { e: '🥧', name: 'Tourtière', desc: 'Torta salgada de carne, tradicional em partes do Québec.' },
      { e: '🍁', name: 'Produtos de maple', desc: 'Xarope de bordo aparece em doces e pratos regionais; prove versões locais.' }
    ],
    etiquette: [
      { e: '🗣️', t: 'Inglês e francês são línguas oficiais; no Québec o francês predomina. Uma saudação no idioma local é bem-vinda.' },
      { e: '💵', t: 'Em restaurantes com serviço à mesa, gorjeta é usual; confira se já há taxa de serviço na conta.' },
      { e: '🚇', t: 'Respeite filas e espaço pessoal; em cidades, siga orientações de transporte público e descarte de resíduos.' },
      { e: '🏞️', t: 'Em parques, permaneça nas trilhas e mantenha distância da fauna; regras de reserva e acesso variam por local e estação.' }
    ],
    checklist: [
      group('Documentos', [item('📘', 'Passaporte válido e visto canadense ou eTA aprovada, se elegível para viagem aérea'), item('🛂', 'Conferir exigências de trânsito nas conexões e levar reservas, passagem de saída e meios de pagamento'), item('🛡️', 'Seguro viagem com cobertura médica adequada')]),
      group('Clima e deslocamento', [item('🧥', 'Planejar roupas por província e estação; no inverno, camadas térmicas e botas apropriadas'), item('🏞️', 'Reservar parques e atividades sazonais; conferir estradas, fumaça de incêndios e alertas locais'), item('✈️', 'Escolher YYZ ou YVR conforme a região e calcular tempo de conexão interna')]),
      group('Dinheiro e aparelhos', [item('💳', 'Dólares canadenses e cartão habilitado para uso internacional'), item('🔌', 'Adaptador tipos A/B e aparelhos compatíveis com 120V'), item('📱', 'Mapas e comprovantes salvos offline para longos deslocamentos')])
    ], dataLevel: 'curated'
  },
  Mexico: {
    capital: 'Cidade do México', currency: 'Peso mexicano (MXN)', symbol: 'MX$', lang: 'espanhol; dezenas de línguas indígenas reconhecidas',
    timezoneLabel: 'UTC−8 a UTC−5, conforme região e horário local', voltage: '127V · tipos A/B',
    bestTime: 'Novembro a abril é mais seco no centro; praias e sul variam por região e temporada de furacões.',
    airport: 'MEX', airportCity: 'Cidade do México', majorAirports: ['MEX', 'CUN', 'GDL'],
    flightNote: 'MEX serve a capital; CUN é a porta para Cancún/Riviera Maya e GDL para Guadalajara. Verifique visto também em conexões pelo México.',
    borderStatus: 'open', borderNote: 'Entrada sujeita à decisão da imigração; visto eletrônico é opção para brasileiros que chegam por via aérea.',
    visa: 'req', visaText: 'Brasileiros precisam de visto; e-visa disponível para entrada aérea desde 5/2/2026. Entrada terrestre ou marítima exige visto consular, salvo isenção aplicável.',
    passport: 'Passaporte válido durante toda a viagem; confirme condições da companhia e do trânsito.',
    vaccines: 'A embaixada mexicana informa que não há certificado de vacina exigido de forma geral; reavalie seu itinerário.',
    entryRequirements: { ...entry('Visto obrigatório para passaporte brasileiro comum, com e-visa para chegada aérea e entrada única; isenções documentais podem existir.', 'Até 180 dias, conforme decisão migratória e modalidade autorizada.', 'Passaporte válido, cobrindo a estadia.', 'Leve passagem de saída, hospedagem e roteiro; a imigração pode pedir comprovações.', 'Sem vacina geral exigida segundo a embaixada; seguro viagem recomendado.', 'https://embamex.sre.gob.mx/brasil/index.php/servicios-consulares/visas'), modality: 'evisa' },
    foods: [
      { e: '🌮', name: 'Tacos', desc: 'Tortilhas com recheios regionais; observe salsas e pimenta antes de adicionar.' },
      { e: '🫔', name: 'Tamales', desc: 'Massa de milho cozida em folha, com variações doces e salgadas.' },
      { e: '🍫', name: 'Mole poblano', desc: 'Molho complexo, muitas vezes servido com aves; pergunte sobre ingredientes e alergias.' }
    ],
    etiquette: [
      { e: '🤝', t: 'Cumprimente antes de pedir ajuda; o espanhol cortês abre portas, e idiomas indígenas variam por região.' },
      { e: '💵', t: 'Gorjeta em restaurantes é comum quando o serviço não está incluído; confira a conta antes de pagar.' },
      { e: '🏛️', t: 'Em sítios arqueológicos, respeite áreas fechadas e regras para fotografia ou uso de drone.' }
    ],
    checklist: [
      group('Documentos', [item('📘', 'Passaporte válido e e-visa aprovada ou isenção/visto consular aplicável'), item('🎫', 'Passagem de saída, reserva de hospedagem e roteiro')]),
      group('Dinheiro e conexão', [item('💱', 'Pesos mexicanos e cartão habilitado; verifique tarifas de saque'), item('📱', 'Mapa offline e dados móveis antes dos deslocamentos')]),
      group('Transporte e mala', [item('🚕', 'Planejar traslado de MEX, CUN ou GDL até o destino'), item('🔌', 'Adaptador tipos A/B e checagem de aparelhos em 127V')])
    ], dataLevel: 'curated'
  },
  Cuba: {
    currencyCode: 'CUP', currency: 'Peso cubano (CUP)', symbol: 'CUP', timezoneLabel: 'UTC−5/−4', voltage: '110V/220V · tipos A/B/C/L, conforme hospedagem',
    bestTime: 'Novembro a abril costuma ser mais seco; junho a novembro coincide com a temporada de furacões no Caribe.',
    airport: 'HAV', airportCity: 'Havana', majorAirports: ['HAV', 'VRA', 'SNU'],
    flightNote: 'HAV é a chegada para Havana; VRA atende Varadero e SNU o centro da ilha. Confirme vistos e conexões antes de emitir.',
    borderStatus: 'open', borderNote: 'Visto de turismo, formulário DViajeros e documentação sanitária são exigidos.',
    visa: 'req', visaText: 'Visto de turismo obrigatório para brasileiros; solicitação eletrônica disponível em evisacuba.cu.',
    passport: 'Válido por ao menos 6 meses desde a entrada.',
    vaccines: 'Viajantes procedentes do Brasil devem apresentar comprovante de vacinação contra febre amarela.',
    entryDeclaration: 'Preencher DViajeros antes do embarque e apresentar o QR code.',
    visaPolicyBR: {
      eligibility: 'evisa',
      detail: 'Visto de turista obrigatório (entrada única), emitido online pelo eVisaCuba, em consulado ou por agência; permanência de até 90 dias, prorrogável por mais 90; passaporte válido por 6 meses desde a entrada. A página oficial de turismo de Cuba não cita o Brasil nominalmente.',
      source: 'https://www.cuba.travel/en/useful-information/regulations-and-formalities',
      verifiedOn: '2026-12-06'
    },
    entryRequirements: { ...entry('Visto turístico obrigatório; pode ser solicitado eletronicamente.', 'Até 90 dias, com possibilidade de prorrogação por mais 90 mediante autorização local.', 'Mínimo de 6 meses desde a data de entrada.', 'Passagem de ida e volta, QR code do DViajeros e seguro com cobertura médica.', 'Comprovante de vacina contra febre amarela para quem vem do Brasil; seguro médico obrigatório.', 'https://www.cuba.travel/en/useful-information/regulations-and-formalities'), modality: 'evisa' },
    healthSource: 'https://www.gov.br/mre/pt-br/embaixada-havana/consular-1/recomendacoes-a-turistas-e-visitantes-brasileiros',
    foods: [
      { e: '🍚', name: 'Moros y cristianos', desc: 'Arroz com feijão preto, acompanhamento frequente.' },
      { e: '🍖', name: 'Ropa vieja', desc: 'Carne desfiada com molho de tomate e pimentões.' },
      { e: '🍌', name: 'Tostones', desc: 'Banana-da-terra frita, servida como acompanhamento.' }
    ],
    etiquette: [
      { e: '💵', t: 'Leve dinheiro em espécie; cartões podem falhar ou não ser aceitos, especialmente os vinculados a bancos dos EUA.' },
      { e: '📱', t: 'Internet e energia podem ser intermitentes; salve reservas, endereço e mapa offline.' },
      { e: '📷', t: 'Peça permissão antes de fotografar pessoas e respeite restrições em instalações oficiais.' }
    ],
    checklist: [
      group('Documentos e saúde', [item('📘', 'Passaporte com 6 meses, e-visa e passagem de volta'), item('📲', 'QR code DViajeros salvo offline'), item('💉', 'Certificado internacional de vacina contra febre amarela'), item('🛡️', 'Seguro de viagem com cobertura médica')]),
      group('Dinheiro e comunicação', [item('💶', 'Dinheiro em espécie e confirmação prévia do uso do cartão'), item('🗺️', 'Mapas, reservas e contatos offline')]),
      group('Transporte e mala', [item('🚕', 'Traslado do aeroporto HAV reservado ou combinado'), item('🔌', 'Conferir tensão e tipo de tomada da hospedagem')])
    ], dataLevel: 'curated'
  },
  Haiti: {
    capital: 'Porto Príncipe', currency: 'Gourde haitiano (HTG)', symbol: 'G', lang: 'crioulo haitiano e francês',
    timezoneLabel: 'UTC−5/−4', voltage: '110V · tipos A/B',
    bestTime: 'Dezembro a março tende a ser mais seco, mas a situação de segurança deve determinar qualquer planejamento.',
    airport: 'PAP', airportCity: 'Porto Príncipe', majorAirports: ['PAP', 'CAP'],
    flightNote: 'PAP e CAP são as principais entradas aéreas; voos, acesso terrestre e segurança podem mudar rapidamente.',
    borderStatus: 'warn', borderNote: 'Alerta elevado de segurança: autoridades estrangeiras desaconselham toda viagem; confirme condições locais e voos antes de qualquer plano.',
    visa: 'free', visaText: 'Embaixada haitiana lista brasileiros fora dos países que exigem visto turístico; admissão e prazo são decididos na chegada.',
    passport: 'Mínimo de 6 meses de validade.', vaccines: 'Confira recomendações sanitárias e exigências de trânsito antes de viajar.',
    entryRequirements: entry('Turismo sem visto prévio para brasileiro, segundo lista da embaixada; confirmar antes do embarque.', 'Prazo concedido pela imigração na chegada; fonte consultada não fixa um máximo para brasileiros.', 'Pelo menos 6 meses de validade.', 'Tenha passagem de saída, endereço de hospedagem e meios de subsistência; confirme taxa de chegada.', 'Seguro médico e de evacuação fortemente recomendado; riscos sanitários exigem orientação individual.', 'https://www.haiti.org/tourist-visa/', 'needs-review'),
    foods: [
      { e: '🍚', name: 'Diri ak djon djon', desc: 'Arroz com cogumelos negros, típico da culinária haitiana.' },
      { e: '🥘', name: 'Griot', desc: 'Porco marinado e frito, frequentemente com pikliz.' },
      { e: '🥬', name: 'Pikliz', desc: 'Conserva apimentada de legumes; prove aos poucos.' }
    ],
    etiquette: [
      { e: '🗣️', t: 'O crioulo haitiano é a língua cotidiana; o francês também é oficial. Pergunte antes de fotografar pessoas.' },
      { e: '⚠️', t: 'Não improvise trajetos nem deslocamentos noturnos; a segurança deve ser avaliada com fontes atuais e apoio local confiável.' },
      { e: '💵', t: 'Dinheiro vivo pode ser necessário; organize pequenos valores e evite exposição pública de objetos de valor.' }
    ],
    checklist: [
      group('Segurança e documentos', [item('⚠️', 'Reavaliar a necessidade da viagem diante do alerta de segurança'), item('📘', 'Passaporte com 6 meses e confirmação consular de entrada'), item('🛡️', 'Seguro médico/evacuação com cobertura efetiva')]),
      group('Logística', [item('✈️', 'Confirmar operação do aeroporto e itinerário sem conexões inseguras'), item('🚗', 'Planejar deslocamentos apenas com apoio local confiável'), item('📱', 'Compartilhar itinerário e contatos de emergência')])
    ], dataLevel: 'curated'
  },
  'Dominican Rep.': {
    capital: 'Santo Domingo', currency: 'Peso dominicano (DOP)', symbol: 'RD$', timezoneLabel: 'UTC−4', voltage: '110V · tipos A/B',
    bestTime: 'Dezembro a abril costuma ser mais seco; monitore a temporada de furacões de junho a novembro.',
    airport: 'PUJ', airportCity: 'Punta Cana', majorAirports: ['PUJ', 'SDQ', 'STI'],
    flightNote: 'PUJ é prático para Punta Cana; SDQ serve Santo Domingo e STI o norte interior. Compare tempo de transfer.',
    borderStatus: 'open', borderNote: 'Turismo de curta duração sem visto para brasileiros; e-ticket obrigatório nas viagens comerciais.',
    visa: 'free', visaText: 'Brasileiros dispensados de visto turístico de curta duração; estadias acima do período inicial exigem atenção às taxas e à prorrogação.',
    passport: 'Exceção até 31/12/2026: válido durante toda a estadia e na saída para brasileiros em turismo.',
    vaccines: 'Verifique orientações sanitárias conforme origem e conexões; seguro viagem recomendado.',
    entryDeclaration: 'E-ticket gratuito de entrada e de saída no portal oficial.',
    entryRequirements: entry('Turismo sem visto para brasileiros; autorização final cabe à imigração.', 'Período turístico inicial de 30 dias; extensão e taxas dependem da duração.', 'Válido durante a estadia e a saída para brasileiros turistas, por exceção vigente até 31/12/2026.', 'Bilhete de ida e volta, endereço local, recursos e e-ticket gratuito.', 'Confira exigências sanitárias de seu itinerário; seguro recomendado.', 'https://www.godominicanrepublic.com/travel/entry-requirements'),
    foods: [
      { e: '🍲', name: 'Sancocho', desc: 'Ensopado farto de carnes e tubérculos.' },
      { e: '🍚', name: 'La bandera', desc: 'Arroz, feijão e carne, refeição cotidiana.' },
      { e: '🍌', name: 'Mangú', desc: 'Purê de banana-da-terra verde, comum no café da manhã.' }
    ],
    etiquette: [
      { e: '🤝', t: 'Saudações calorosas e conversa breve antes de negociar serviços são comuns.' },
      { e: '💵', t: 'Confira se serviço já está incluído na conta; gorjeta extra é discricionária.' },
      { e: '🌦️', t: 'Fora dos resorts, planeje deslocamento e dinheiro local; acompanhe alertas climáticos na temporada de furacões.' }
    ],
    checklist: [
      group('Documentos', [item('📘', 'Passaporte válido para toda a viagem e passagem de volta'), item('📲', 'E-ticket gratuito para entrada e saída'), item('🏨', 'Endereço da hospedagem e comprovantes')]),
      group('Dinheiro e transporte', [item('💱', 'Pesos dominicanos e cartão habilitado'), item('🚕', 'Confirmar traslado do aeroporto PUJ, SDQ ou STI')]),
      group('Mala', [item('🌀', 'Acompanhar avisos de tempestade na temporada de furacões'), item('🔌', 'Adaptador A/B e aparelhos compatíveis com 110V')])
    ], dataLevel: 'curated'
  },
  Bahamas: {
    currency: 'Dólar bahamense (BSD)', symbol: 'B$', timezoneLabel: 'UTC−5/−4', voltage: '120V · tipos A/B',
    bestTime: 'Dezembro a abril tende a ser mais seco; junho a novembro é a temporada de furacões.',
    airport: 'NAS', airportCity: 'Nassau', majorAirports: ['NAS', 'FPO', 'GGT'],
    flightNote: 'NAS é o principal portão de entrada; FPO e GGT servem outras ilhas. Reserve margem em conexões interilhas.',
    borderStatus: 'open', borderNote: 'Brasileiros podem visitar sem visto por menos de três meses; imigração confirma a duração da estada.',
    visa: 'free', visaText: 'Sem visto para brasileiro em visita inferior a três meses, segundo turismo oficial das Bahamas.',
    passport: 'Planeje 6 meses de validade na entrada; a página oficial em português diverge da versão inglesa, confirme com imigração/companhia.',
    vaccines: 'Certificado de febre amarela exigido de viajantes vindos do Brasil segundo turismo oficial.',
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'Visto não exigido para estadia inferior a três meses, segundo a página oficial de turismo das Bahamas (seção para latino-americanos; o texto não cita o Brasil nominalmente). Exige passaporte válido por ao menos 6 meses, passagem de saída, hospedagem e comprovação de recursos, se solicitada.',
      source: 'https://www.bahamas.com/plan-your-trip/island-faq/visa-immigration',
      verifiedOn: '2026-12-06'
    },
    entryRequirements: entry('Isenção de visto para visita inferior a três meses.', 'Menos de 3 meses sem visto; duração autorizada pela imigração.', 'Planeje pelo menos 6 meses de validade; páginas oficiais em idiomas diferentes divergem.', 'Passagem de saída, endereço da hospedagem e prova de recursos se solicitada.', 'Certificado de febre amarela para quem chega do Brasil, conforme turismo oficial.', 'https://www.bahamas.com/plan-your-trip/island-faq/visa-immigration', 'needs-review'),
    healthSource: 'https://www.bahamas.com/pt/plan-your-trip/island-faq/visa-immigration',
    foods: [
      { e: '🐚', name: 'Conch salad', desc: 'Salada cítrica de molusco conch; confirme alergias a frutos do mar.' },
      { e: '🍘', name: 'Conch fritters', desc: 'Bolinhos fritos populares em bares e mercados.' },
      { e: '🍚', name: 'Peas and rice', desc: 'Arroz com feijão-de-corda, acompanhamento frequente.' }
    ],
    etiquette: [
      { e: '🌊', t: 'Respeite áreas marinhas protegidas; não toque corais nem alimente a fauna.' },
      { e: '💵', t: 'Veja se a taxa de serviço está na conta antes de acrescentar gorjeta.' },
      { e: '🚤', t: 'Ferries e voos entre ilhas têm horários próprios; reserve folga entre conexões.' }
    ],
    checklist: [
      group('Documentos e saúde', [item('📘', 'Passaporte: confirmar validade com a imigração/companhia; planejar 6 meses'), item('🎫', 'Bilhete de saída e reserva de hospedagem'), item('💉', 'Certificado de febre amarela para chegada do Brasil')]),
      group('Ilhas e dinheiro', [item('💳', 'Cartão habilitado e dinheiro para despesas em ilhas menores'), item('⛴️', 'Reservar transfers/ferries entre ilhas com margem para conexões')]),
      group('Mala', [item('🌀', 'Monitorar tempestades na temporada de furacões'), item('🔌', 'Adaptador A/B e proteção solar')])
    ], dataLevel: 'curated'
  },
  Jamaica: {
    currency: 'Dólar jamaicano (JMD)', symbol: 'J$', timezoneLabel: 'UTC−5 o ano todo', voltage: '110V · tipos A/B',
    bestTime: 'Dezembro a abril é mais seco; junho a novembro exige monitorar alertas de furacão.',
    airport: 'MBJ', airportCity: 'Montego Bay', majorAirports: ['MBJ', 'KIN'],
    flightNote: 'MBJ atende Montego Bay e costa norte; KIN é mais útil para Kingston e sudeste.',
    borderStatus: 'open', borderNote: 'Brasileiros dispensados de visto para visita de até 90 dias; formulário C5 de imigração/alfândega.',
    visa: 'free', visaText: 'Sem visto para brasileiros por até 90 dias, conforme agência jamaicana de imigração.',
    passport: 'Passaporte válido; confirme margem de validade exigida pela companhia ou conexão.',
    vaccines: 'Confira exigências sanitárias para origem e trânsito antes da viagem.',
    entryDeclaration: 'Preencher o formulário de imigração e alfândega C5 online ou em papel.',
    entryRequirements: entry('Sem visto para brasileiros por até 90 dias.', 'Até 90 dias.', 'Passaporte válido; confirmar validade adicional com a companhia conforme trânsito.', 'Bilhete de saída e formulário C5 de imigração/alfândega.', 'Verifique orientações de saúde e eventuais requisitos da rota; seguro recomendado.', 'https://www.pica.gov.jm/node/101'),
    foods: [
      { e: '🍗', name: 'Jerk chicken', desc: 'Frango com marinada picante assado ou defumado.' },
      { e: '🐟', name: 'Ackee and saltfish', desc: 'Prato nacional com fruta ackee e bacalhau salgado.' },
      { e: '🥟', name: 'Jamaican patty', desc: 'Pastel assado de massa amarela, com recheios variados.' }
    ],
    etiquette: [
      { e: '🗣️', t: 'Inglês é oficial e o patois é amplamente falado; escute com respeito e evite imitar sotaques.' },
      { e: '💵', t: 'Confirme taxa de serviço no restaurante e preço do transporte antes de iniciar o trajeto.' },
      { e: '🎶', t: 'Peça permissão para fotografar artistas ou moradores; em eventos, respeite o espaço local.' }
    ],
    checklist: [
      group('Documentos', [item('📘', 'Passaporte válido e bilhete de saída'), item('📲', 'Formulário C5 preenchido e comprovante salvo')]),
      group('Dinheiro e transporte', [item('💱', 'Dólares jamaicanos e cartão habilitado'), item('🚕', 'Definir traslado de MBJ ou KIN antes da chegada')]),
      group('Mala e conexão', [item('🌀', 'Monitorar alertas de furacão na estação'), item('📱', 'Mapa offline e contatos da hospedagem'), item('🔌', 'Adaptador A/B')])
    ], dataLevel: 'curated'
  }
});

// Correções pontuais de regras antigas, sem alterar as outras abas.
export const AMERICAS_ENTRY_CORRECTIONS = Object.freeze({
  Bolivia: {
    visa: 'free',
    visaText: 'Turismo sem visto para brasileiros; RG válido com cartão migratório ou passaporte são aceitos no acordo bilateral.',
    borderNote: 'Turismo sem visto para brasileiros, com RG válido e cartão migratório ou passaporte.',
    passport: 'RG válido e em bom estado com cartão migratório ou passaporte; confirme documentos para conexões.',
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'Acordo bilateral (Decreto 5.541/2005): turismo, negócios ou fins oficiais sem visto, com documento de identidade nacional válido (RG de validade nacional) e cartão migratório; passaporte é facultativo. Permanência de até 90 dias, prorrogável por mais 90 em um ano.',
      source: 'https://planalto.gov.br/ccivil_03/_ato2004-2006/2005/decreto/d5541.htm',
      verifiedOn: '2026-12-06'
    },
    entryRequirements: { ...entry(
      'Brasileiros podem entrar para turismo sem visto com RG válido e cartão migratório; passaporte também é aceito.',
      'Até 90 dias, prorrogáveis por mais 90 no período de um ano.',
      'RG válido e em bom estado com cartão migratório, ou passaporte; para trânsito a outro país, confira a exigência de passaporte.',
      'Leve comprovantes do roteiro e observe as exigências sanitárias da região visitada.',
      'As normas sanitárias locais continuam aplicáveis; confira febre amarela conforme a rota.',
      'https://planalto.gov.br/ccivil_03/_ato2004-2006/2005/decreto/d5541.htm'
    ), modality: 'free' }
  },
  Argentina: {
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'Cidadãos do Brasil (Estado parte do Mercosul) entram como turistas sem visto por até 90 dias, segundo o portal oficial do governo argentino. O documento aceito depende do país emissor; confira se o RG é aceito na sua rota.',
      source: 'https://www.argentina.gob.ar/tema/extranjeros',
      verifiedOn: '2026-12-06'
    }
  },
  Chile: {
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'Permanência Transitória (turismo) de até 90 dias, em regra sem visto nem autorização prévia; o Serviço Nacional de Migrações ressalva que alguns países podem ter visto exigido. A página não cita o Brasil nem o uso de RG: confirme o documento aceito antes de viajar.',
      source: 'https://serviciomigraciones.cl/en/permanencia-transitoria-permit/subcategories/tourists/',
      verifiedOn: '2026-12-06'
    }
  },
  Ecuador: {
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'A lista oficial da Chancelaria do Equador de países cujos cidadãos devem apresentar visto para entrar não inclui o Brasil. A página não informa o prazo de permanência para brasileiros (a Lei Orgânica de Mobilidade Humana prevê regra própria para sul-americanos): confirme o prazo carimbado na entrada.',
      source: 'https://www.cancilleria.gob.ec/2020/06/30/lista-de-paises-que-deben-presentar-visa-al-ingresar-al-ecuador/',
      verifiedOn: '2026-12-06'
    }
  },
  Venezuela: {
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'O Brasil consta (item 12) na lista oficial de países cujos cidadãos não precisam de visto de turista para entrar na Venezuela, publicada pelo consulado venezuelano de Barcelona. A página não informa prazo de permanência nem a data da lista: confirme com o consulado antes de viajar.',
      source: 'https://consuladobarcelona.gob.ve/webalterna/paises-cuyos-ciudadanos-no-requieren-visado-de-turista-para-ingresar-en-venezuela/',
      verifiedOn: '2026-12-06'
    }
  },
  Guyana: {
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'O Brasil consta (item 14) na lista oficial de países cujos nacionais não precisam de visto para entrar na Guiana, publicada pelo Alto Comissariado da Guiana em Londres (2024). A lista não informa o prazo de permanência para brasileiros: confirme o prazo concedido na chegada.',
      source: 'https://londonhc.mission.gov.gy/sites/default/files/2024-02/Schedule-%20COUNTRIES%20WHOSE%20NATIONALS%20DO%20NOT%20REQUIRE%20VISAS%20TO%20ENTER%20GUYANA.pdf',
      verifiedOn: '2026-12-06'
    }
  },
  Haiti: {
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'A embaixada do Haiti informa que turistas em geral não precisam de visto e lista apenas nove nacionalidades que exigem (República Dominicana, Panamá, Colômbia, Cuba, Síria, Líbia, Irã, Vietnã e Iêmen); o Brasil não está entre elas, mas também não é citado nominalmente. Taxa de US$ 10 na chegada. A página não fixa prazo de permanência.',
      source: 'https://www.haiti.org/tourist-visa/',
      verifiedOn: '2026-12-06'
    }
  },
  Dominica: {
    visaPolicyBR: {
      eligibility: 'unknown',
      detail: 'O decreto oficial de isenção de visto de 2015 (Aliens (Visa Exemption) Regulations, S.R.O. 7) isenta cidadãos do Brasil em visitas de até 3 meses, mas a página atual do governo sobre visto (que lista Venezuela e Argentina, entre outros) não cita o Brasil. Como as fontes oficiais divergem, confirme com a imigração de Dominica antes de comprar passagem.',
      source: 'https://www.dominica.gov.dm/laws/2015/Aliens%20(Visa%20Exemption)%20Regulations,%202015.pdf',
      verifiedOn: '2026-12-06'
    }
  },
  'St. Vincent & Grenadines': {
    visaPolicyBR: {
      eligibility: 'unknown',
      detail: 'A página do governo de São Vicente e Granadinas informa que não há exigência de visto para viajar ao país (passaporte válido, passagem de volta e recursos suficientes) e a lista de nacionalidades que exigem visto não cita o Brasil, mas as páginas oficiais constam como expiradas e não nomeiam o Brasil. Confirme com a imigração antes de viajar.',
      source: 'https://foreign.gov.vc/foreign/index.php?view=article&id=8%3Avisas-for-visitors&catid=3',
      verifiedOn: '2026-12-06'
    }
  },
  Uruguay: {
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'A tabela oficial de regime de visas do Ministério do Interior do Uruguai indica Brasil como "No necesita visa" (passaporte comum, diplomático e de serviço). A tabela não informa prazo de permanência nem aceitação de RG.',
      source: 'https://www.gub.uy/ministerio-interior/comunicacion/publicaciones/regimen-visas-admision',
      verifiedOn: '2026-12-06'
    }
  },
  Paraguay: {
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'A Migração do Paraguai aceita, para brasileiros, RG com validade nacional, Registro de Identidade Civil, cédula de estrangeiro ou passaporte (acordo do Mercosul), salvo se a nacionalidade exigir visto. A página não declara expressamente a isenção de visto nem o prazo para turistas do Brasil.',
      source: 'https://migraciones.gov.py/documentos-de-viaje-validos-del-mercosur/',
      verifiedOn: '2026-12-06'
    }
  },
  Colombia: {
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'O portal oficial de turismo da Colômbia lista o Brasil entre os países cujos cidadãos não precisam de visto em estadias temporárias; o prazo costuma ser de até 90 dias, concedido pela autoridade migratória.',
      source: 'https://colombia.travel/en/practical-information/visas-and-embassies',
      verifiedOn: '2026-12-06'
    }
  },
  Peru: {
    visaPolicyBR: {
      eligibility: 'visa-free',
      detail: 'O portal oficial de turismo do Peru (PromPerú) informa que cidadãos do Brasil podem entrar com documento nacional de identidade válido; o prazo máximo geral é de 183 dias, sem prorrogação. A página não cita visto para o Brasil nem prazo específico.',
      source: 'https://www.peru.travel/yourperfectperu/about-peru/entering-leaving-peru',
      verifiedOn: '2026-12-06'
    }
  },
  Suriname: {
    visa: 'free',
    visaText: 'Turismo sem visto para brasileiros, com Entry Fee paga antes da viagem.',
    borderNote: 'Turismo sem visto; comprovante da Entry Fee é necessário.',
    entryRequirements: { ...entry(
      'Brasileiros viajam sem visto para turismo ou visita familiar, mas devem pagar a Entry Fee antes de partir.',
      'Até 90 dias para turismo ou visita familiar.',
      'Passaporte válido; confirme a margem de validade exigida na rota antes de embarcar.',
      'Obtenha e salve o comprovante da Entry Fee; leve passagem de saída e endereço de hospedagem.',
      'Confira o certificado de febre amarela exigido para sua rota.',
      'https://gov.sr/ministeries/ministerie-van-buitenlandse-zaken-internationale-handel-samenwerking/reizen-naar-suriname/'
    ), modality: 'free' }
  },
  // Ilhas do Caribe: só entram aqui com lista oficial do próprio país citando o Brasil.
  'Antigua & Barbuda': {
    visa: 'free',
    visaText: 'Turismo sem visto para brasileiros: o Brasil está na lista oficial de países isentos de visto.',
    borderNote: 'Turismo sem visto para brasileiros; leve passaporte válido e passagem de saída.',
    passport: 'Passaporte válido para toda a estadia; confirme a margem exigida pela companhia aérea.',
    visaPolicyBR: {
      detail: 'Turismo sem visto para brasileiros: o Brasil está na lista oficial de países isentos de visto. O prazo de permanência é definido pela imigração na chegada.',
      source: 'https://www.visitantiguabarbuda.com/visa-requirements',
      verifiedOn: '2026-11-15'
    },
    entryRequirements: { ...entry(
      'Brasileiros não precisam de visto para visitar Antígua e Barbuda (lista oficial de países isentos).',
      'Definido pela imigração na chegada; confirme o prazo carimbado no passaporte.',
      'Passaporte válido para toda a estadia.',
      'Leve passagem de saída e endereço de hospedagem.',
      'Confira o certificado de febre amarela exigido para quem chega do Brasil.',
      'https://www.visitantiguabarbuda.com/visa-requirements',
      'verified'
    ), verifiedAt: '2026-11', modality: 'free' }
  },
  Barbados: {
    visa: 'free',
    visaText: 'Turismo sem visto para brasileiros, com permanência de até 6 meses (lista oficial do Ministério das Relações Exteriores de Barbados).',
    borderNote: 'Turismo sem visto para brasileiros, até 6 meses.',
    passport: 'Passaporte válido para toda a estadia; confirme a margem exigida pela companhia aérea.',
    visaPolicyBR: {
      detail: 'Turismo sem visto para brasileiros, com permanência de até 6 meses, segundo a lista oficial do Ministério das Relações Exteriores de Barbados.',
      source: 'https://www.foreign.gov.bb/wp-content/uploads/2022/08/Updated-visa-list-August-2022.pdf',
      verifiedOn: '2026-11-15'
    },
    entryRequirements: { ...entry(
      'Brasileiros não precisam de visto para visitar Barbados.',
      'Até 6 meses.',
      'Passaporte válido para toda a estadia.',
      'Leve passagem de saída e endereço de hospedagem.',
      'Confira o certificado de febre amarela exigido para quem chega do Brasil.',
      'https://www.foreign.gov.bb/wp-content/uploads/2022/08/Updated-visa-list-August-2022.pdf',
      'verified'
    ), verifiedAt: '2026-11', modality: 'free' }
  },
  Grenada: {
    visa: 'free',
    visaText: 'Turismo sem visto para brasileiros, com permanência de até 90 dias como visitante (lista oficial de requisitos de visto de Granada).',
    borderNote: 'Turismo sem visto para brasileiros, até 90 dias como visitante.',
    passport: 'Passaporte válido para toda a estadia; confirme a margem exigida pela companhia aérea.',
    visaPolicyBR: {
      detail: 'Turismo sem visto para brasileiros, com permanência de até 90 dias como visitante, segundo a lista oficial de requisitos de visto de Granada (atualizada em fevereiro de 2021; reconfirme antes de viajar).',
      source: 'https://gndembassyprc.mofa.gov.gd/wp-content/uploads/2023/08/Visa-Requirements-for-Grenada-final-UPDATED-February-2021-Approved1.pdf',
      verifiedOn: '2026-12-06'
    },
    entryRequirements: { ...entry(
      'Brasileiros não precisam de visto para visitar Granada como turistas (lista oficial de requisitos de visto).',
      'Até 90 dias como visitante.',
      'Passaporte válido para toda a estadia.',
      'Leve passagem de saída e endereço de hospedagem.',
      'Confira exigências sanitárias em fonte oficial antes de embarcar.',
      'https://gndembassyprc.mofa.gov.gd/wp-content/uploads/2023/08/Visa-Requirements-for-Grenada-final-UPDATED-February-2021-Approved1.pdf',
      'verified'
    ), verifiedAt: '2026-12', modality: 'free' }
  },
  'St. Kitts & Nevis': {
    visa: 'free',
    visaText: 'Turismo sem visto para brasileiros: o Brasil não consta na lista oficial de países que exigem visto para entrar em São Cristóvão e Névis.',
    borderNote: 'Sem visto para brasileiros; o prazo de permanência não é informado na lista oficial.',
    passport: 'Passaporte válido para toda a estadia; confirme a margem exigida pela companhia aérea.',
    visaPolicyBR: {
      detail: 'O Brasil não consta na lista oficial de países e territórios cujos nacionais exigem visto para entrar em São Cristóvão e Névis (67 itens). O prazo de permanência não é informado na lista e é definido pela imigração na chegada.',
      source: 'https://www.mofa.gov.kn/visa-required-countries-for-entry-2/',
      verifiedOn: '2026-12-06'
    },
    entryRequirements: { ...entry(
      'Brasileiros não precisam de visto para visitar São Cristóvão e Névis: o Brasil não consta na lista oficial de países que exigem visto.',
      'Não informado na lista oficial; definido pela imigração na chegada. Confirme o prazo carimbado no passaporte.',
      'Passaporte válido para toda a estadia.',
      'Leve passagem de saída e endereço de hospedagem.',
      'Confira exigências sanitárias em fonte oficial antes de embarcar.',
      'https://www.mofa.gov.kn/visa-required-countries-for-entry-2/',
      'verified'
    ), verifiedAt: '2026-12', modality: 'free' }
  },
  'St. Lucia': {
    visa: 'free',
    visaText: 'Turismo sem visto para brasileiros com passaporte comum, por até 90 dias (Lei nº 20 de 2025 de Santa Lúcia, acordo de dispensa de visto de curta duração com o Brasil).',
    borderNote: 'Sem visto para brasileiros, até 90 dias, prorrogáveis por mais 90 (máximo de 180 dias no ano).',
    passport: 'Passaporte válido para toda a estadia; confirme a margem exigida pela companhia aérea.',
    visaPolicyBR: {
      detail: 'Brasileiros com passaporte comum podem entrar sem visto por até 90 dias, prorrogáveis por mais até 90 dias, sem exceder 180 dias no ano, conforme a Lei nº 20 de 2025 de Santa Lúcia (acordo Brasil–Santa Lúcia). O acordo entra em vigor 90 dias após a troca das notas diplomáticas; reconfirme a vigência antes de viajar.',
      source: 'https://npc.govt.lc/laws/acts/2025',
      verifiedOn: '2026-12-06'
    },
    entryRequirements: { ...entry(
      'Brasileiros com passaporte comum entram sem visto por até 90 dias (Lei nº 20 de 2025 de Santa Lúcia). Reconfirme a vigência do acordo.',
      'Até 90 dias, prorrogáveis por mais até 90 dias, sem exceder 180 dias no ano.',
      'Passaporte válido e atualizado durante a estadia.',
      'Leve passagem de saída e endereço de hospedagem; o formulário eletrônico de imigração pode ser exigido.',
      'Confira exigências sanitárias em fonte oficial antes de embarcar.',
      'https://npc.govt.lc/laws/acts/2025',
      'verified'
    ), verifiedAt: '2026-12', modality: 'free' }
  },
  'Trinidad & Tobago': {
    visa: 'free',
    visaText: 'Turismo sem visto para brasileiros, por até 90 dias (Ministério das Relações Exteriores e CARICOM de Trinidad e Tobago).',
    borderNote: 'Sem visto para brasileiros, até 90 dias; trabalho ou estudo exigem permissão específica.',
    passport: 'Passaporte válido para toda a estadia; confirme a margem exigida pela companhia aérea.',
    visaPolicyBR: {
      detail: 'Brasileiros não precisam de visto para visitas de até 90 dias, segundo o Ministério das Relações Exteriores e CARICOM de Trinidad e Tobago. Trabalho ou estudo exigem permissão específica.',
      source: 'https://foreign.gov.tt/missions-consuls/tt-missions-abroad/diplomatic-missions/embassy-brasilia-brazil/faq-embassy-brasila-brazil/',
      verifiedOn: '2026-12-06'
    },
    entryRequirements: { ...entry(
      'Brasileiros não precisam de visto para visitar Trinidad e Tobago por até 90 dias.',
      'Até 90 dias.',
      'Passaporte válido para toda a estadia.',
      'Leve passagem de saída e endereço de hospedagem.',
      'Confira exigências sanitárias em fonte oficial antes de embarcar.',
      'https://foreign.gov.tt/missions-consuls/tt-missions-abroad/diplomatic-missions/embassy-brasilia-brazil/faq-embassy-brasila-brazil/',
      'verified'
    ), verifiedAt: '2026-12', modality: 'free' }
  },
  'Fr. Guiana': {
    visa: 'req',
    visaText: 'Brasileiros com passaporte comum precisam de visto específico para a Guiana Francesa; visto Schengen não equivale a essa autorização.',
    borderNote: 'Visto específico para a Guiana Francesa exigido; o território está fora do espaço Schengen.',
    passport: 'Passaporte válido para o visto e a viagem; confirme a validade exigida no pedido consular.',
    entryRequirements: { ...entry(
      'Brasileiros com passaporte comum precisam de visto de curta duração específico para a Guiana Francesa. O território não faz parte do espaço Schengen.',
      'Conforme o visto concedido; confirme a duração no consulado francês.',
      'Passaporte válido; confirme a margem exigida para o visto solicitado.',
      'Solicite o visto correto antes da viagem e leve os comprovantes exigidos pelo consulado; há exceções específicas para alguns trânsitos e pacotes.',
      'Vacinação contra febre amarela obrigatória para a Guiana Francesa.',
      'https://france-visas.gouv.fr/en/bresil'
    ), modality: 'visa' }
  },
  'United States of America': {
    visaText: 'Brasileiros com passaporte comum precisam de visto de visitante B-2 ou B1/B2 para turismo; confira procedimento e taxas oficiais.',
    entryRequirements: { ...entry(
      'Brasileiros com passaporte comum precisam obter visto de visitante B-2 ou B1/B2 antes da viagem; o Brasil não integra o programa de isenção de visto.',
      'Prazo decidido pela autoridade de fronteira na chegada; a validade do visto não é o período de permanência.',
      'Passaporte válido; confira a exigência aplicável ao seu visto e itinerário.',
      'Solicite o visto de visitante e leve informações sobre motivo da viagem, hospedagem e retorno.',
      'Confira exigências sanitárias vigentes e considere seguro de viagem.',
      'https://travel.state.gov/content/travel/en/us-visas/tourism-visit.html'
    ), modality: 'visa' }
  }
});
