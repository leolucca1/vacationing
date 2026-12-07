export const MILES_TABS = Object.freeze([
  { key: 'convert', label: 'Conversor' },
  { key: 'cards', label: 'Cartões' },
  { key: 'lounges', label: 'Salas VIP' }
]);

export const LEARNING_PATHS = Object.freeze([
  {
    id: 'earn', title: 'Acumular',
    summary: 'Como cartões, compras e transferências viram pontos e milhas.',
    lessons: [
      'Pontos nascem em bancos, cartões ou compras; milhas ficam em programas de fidelidade de companhias aéreas. O nome varia conforme o programa.',
      'Pontos transferíveis podem ser enviados a diferentes parceiros. Manter opções abertas ajuda a esperar por um resgate que faça sentido.',
      'A taxa de acúmulo diz quantos pontos você recebe por valor gasto. Compare também anuidade, categorias que pontuam e validade dos pontos.',
      'Um cartão de companhia aérea pode oferecer vantagens nessa empresa, mas concentra seu saldo e sua escolha de viagens.',
      'Bônus de transferência aumenta o saldo enviado sob regras e prazos específicos. Transferir sem viagem definida traz risco de expiração, mudança de tabela e falta de assentos.'
    ]
  },
  {
    id: 'redeem', title: 'Usar melhor',
    summary: 'Como avaliar um resgate, bônus de transferência e valor por ponto.',
    lessons: [
      'Resgate é a emissão de uma viagem com pontos ou milhas. Compare com a passagem em dinheiro que você realmente compraria.',
      'Valor por ponto (CPP, em centavos) = (preço em dinheiro evitado − taxas do resgate) × 100 ÷ pontos usados. Use a mesma moeda nas duas parcelas.',
      'Taxas, impostos e eventuais cobranças do programa podem mudar a comparação. Veja o custo total antes de transferir.',
      'Assentos para resgate são limitados e podem não existir em certas datas ou voos; um assento à venda não garante um assento por milhas.',
      'O preço em milhas pode ser dinâmico: o mesmo trajeto pode custar valores diferentes conforme data, procura e disponibilidade.'
    ]
  },
  {
    id: 'travel', title: 'Viajar melhor',
    summary: 'Salas VIP, upgrades, Fast Track e benefícios nos aeroportos.',
    lessons: [
      'Uma sala VIP depende do seu benefício, da rede aceita e do terminal do seu voo. Confira visitas e convidados antes de ir.',
      'Upgrade pode ser pago, oferecido no check-in, solicitado com milhas ou ligado a status. Regras e disponibilidade variam por companhia.',
      'Fast Track e outros serviços de aeroporto dependem de local, companhia e benefício contratado. Confirme a regra para seu itinerário.'
    ]
  }
]);

export const CARD_PROFILES = Object.freeze([
  { id: 'lounges', label: 'Para salas VIP', guidance: 'Compare rede aceita, visitas incluídas, convidados, terminais e condições de uso.' },
  { id: 'earn', label: 'Para acumular pontos', guidance: 'Compare taxa de acúmulo, parceiros de transferência, validade e custo anual.' },
  { id: 'airline', label: 'Para companhias aéreas', guidance: 'Avalie se você realmente voa com a companhia e usará os benefícios específicos.' },
  { id: 'travel', label: 'Para benefícios de viagem', guidance: 'Considere seguro, bagagem, serviços de aeroporto e condições de elegibilidade.' }
]);

// Dados reconferidos em 2026-12 nas páginas oficiais dos emissores. Os sites dos bancos bloqueiam
// leitura automatizada (HTTP 403); a conferência foi feita pelos resultados de busca restritos ao
// domínio oficial (verification: 'indirect'). Campo sem confirmação fica null e a tela mostra
// "não confirmado". Campos que as páginas oficiais informam com valores divergentes usam divergent():
// { divergent: true, values: [...], sources: [...] } e a tela mostra todos os valores com todas as fontes.
// fieldSources: fonte oficial diferente de officialSource para um campo específico.
const divergent = (values, sources) => Object.freeze({ divergent: true, values: Object.freeze(values), sources: Object.freeze(sources) });
const SANTANDER_UNLIMITED_SOURCES = ['https://www.santander.com.br/cartao-credito-santander/unlimited', 'https://www.santander.com.br/cc-unlimited-black'];
const LATAM_VISA_SOURCES = ['https://www.itau.com.br/cartoes/escolha/g/latam-pass-visa-infinite/', 'https://www.itau.com.br/personnalite/cartoes/cartao-de-credito-latam-pass-visa-infinite'];
export const CARD_FIELDS = Object.freeze(['network', 'earning', 'loyaltyProgram', 'loungeAccess', 'annualFee', 'feeWaiver']);

export const CARD_OFFERS = Object.freeze([
  { id: 'santander-unlimited', name: 'Santander Unlimited', issuer: 'Santander', network: null, profile: 'lounges', tags: ['Foco em lounges', 'Alta exigência'], earning: 'Até 2,6 pontos Esfera/US$ em compras nacionais; até 3 no exterior', loyaltyProgram: 'Esfera (pontos sem expiração, segundo o banco)', loungeAccess: 'Salas LoungeKey e Visa Airport Companion; 8 acessos gratuitos por ano para convidados; desde jan/2026 a gratuidade depende de gastos nas 3 últimas faturas (R$ 3 mil, segundo o banco)', guests: '8 acessos anuais para convidados do titular', annualFee: divergent(['12 × R$ 183,33', '12 × R$ 107,50'], SANTANDER_UNLIMITED_SOURCES), feeWaiver: divergent(['Isenção com R$ 30 mil/fatura', 'Isenção com R$ 20 mil/fatura'], SANTANDER_UNLIMITED_SOURCES), travelBenefits: null, idealFor: 'Viajantes frequentes que usam salas', officialSource: 'https://www.santander.com.br/cartao-credito-santander/unlimited', verifiedAt: '2026-12', verification: 'indirect', status: 'verified' },
  { id: 'itau-the-one', name: 'The One', issuer: 'Itaú Personnalité', network: null, profile: 'lounges', tags: ['Foco em lounges', 'Benefícios premium', 'Anuidade elevada'], earning: null, loyaltyProgram: null, loungeAccess: 'LoungeKey: acessos gratuitos e ilimitados para titular e adicionais (mais de 1.100 salas)', guests: null, annualFee: '12 × R$ 333,34 (R$ 4.000/ano)', feeWaiver: '100% com R$ 5 milhões investidos, R$ 60 mil/fatura ou nível 5 no Minhas Vantagens', travelBenefits: null, idealFor: 'Cliente Personnalité com viagens internacionais frequentes', officialSource: 'https://www.itau.com.br/personnalite/cartoes/theone', verifiedAt: '2026-12', verification: 'indirect', status: 'verified' },
  { id: 'itau-personnalite-black', name: 'Personnalité Mastercard Black Pontos', issuer: 'Itaú', network: 'Mastercard Black', profile: 'earn', tags: ['Bom para acúmulo geral', 'Custo/anuidade'], earning: '2 pontos/US$ no Brasil; 3 no exterior', loyaltyProgram: 'Programa de pontos Itaú (pontos não expiram, segundo o banco)', loungeAccess: '2 acessos gratuitos LoungeKey por ano', annualFee: 'R$ 1.056/ano (12 × R$ 88)', feeWaiver: 'R$ 50 mil investidos, R$ 10 mil/fatura ou nível 2+ no Minhas Vantagens', travelBenefits: null, idealFor: 'Quem quer pontos flexíveis e consegue isenção', officialSource: 'https://www.itau.com.br/personnalite/cartoes/personnalite-mastercard-black', verifiedAt: '2026-12', verification: 'indirect', status: 'verified' },
  { id: 'santander-unique', name: 'Santander Unique Pontos', issuer: 'Santander', network: null, profile: 'earn', tags: ['Acúmulo geral', 'Salas VIP'], earning: '2,2 pontos Esfera/US$ no Brasil; 3 no exterior', loyaltyProgram: 'Esfera', loungeAccess: '2 acessos gratuitos por ano em salas VIP; desde jan/2026 a gratuidade depende de gastos nas últimas faturas (o valor varia entre páginas do banco)', annualFee: 'Após 3 meses gratuitos, 12 × R$ 96,25', feeWaiver: 'Até 100% cumprindo 2 critérios: conta com pacote ativo, R$ 8 mil/fatura ou R$ 50 mil investidos', travelBenefits: null, idealFor: 'Quem concentra gastos no Santander e prefere flexibilidade', officialSource: 'https://www.santander.com.br/banco/unique', verifiedAt: '2026-12', verification: 'indirect', status: 'verified' },
  { id: 'latam-visa-infinite', name: 'LATAM Pass Visa Infinite', issuer: 'Itaú', network: 'Visa Infinite', profile: 'airline', tags: ['Bom para LATAM', 'Benefícios internacionais'], earning: '2,5 milhas/US$ no Brasil; 3,5 no exterior', loyaltyProgram: 'LATAM Pass', loungeAccess: divergent(['2 acessos gratuitos por ano em salas Visa Airport Companion (titular e adicional); salas VIP LATAM ao voar LATAM Airlines', '2 acessos gratuitos por ano em salas DragonPass (titular e adicional); salas VIP LATAM ao voar LATAM Airlines'], LATAM_VISA_SOURCES), annualFee: divergent(['R$ 113/mês', 'R$ 1.200/ano (em até 12x)'], LATAM_VISA_SOURCES), feeWaiver: '100% com R$ 20 mil/fatura e 50% com R$ 10 mil/fatura, após 90 dias do desbloqueio', travelBenefits: null, idealFor: 'Quem voa regularmente LATAM', officialSource: 'https://www.itau.com.br/cartoes/escolha/g/latam-pass-visa-infinite/', verifiedAt: '2026-12', verification: 'indirect', status: 'verified' },
  { id: 'azul-visa-infinite', name: 'Azul Visa Infinite', issuer: 'Itaú', network: 'Visa Infinite', profile: 'airline', tags: ['Bom para Azul', 'Bagagem'], earning: '3 pontos Azul/US$ no Brasil; 3,5 no exterior', loyaltyProgram: 'Programa de fidelidade Azul', loungeAccess: '2 acessos gratuitos por ano em salas Visa Airport Companion (titular e adicional)', annualFee: null, feeWaiver: '100% com R$ 20 mil/fatura; 50% com R$ 10 mil/fatura', travelBenefits: null, idealFor: 'Quem voa Azul e aproveita benefícios da companhia', officialSource: 'https://www.itau.com.br/cartoes/escolha/g/azul-visa-infinite/', fieldSources: { loungeAccess: 'https://tudoazul.voeazul.com.br/web/azul/cartao-beneficios', feeWaiver: 'https://tudoazul.voeazul.com.br/web/azul/cartao-beneficios' }, verifiedAt: '2026-12', verification: 'indirect', status: 'verified' },
  { id: 'santander-aadvantage-black', name: 'AAdvantage Black', issuer: 'Santander', network: null, profile: 'airline', tags: ['Bom para American', 'Salas VIP'], earning: '2 milhas AAdvantage/US$, podendo chegar a 5 em compras American Airlines', loyaltyProgram: 'American Airlines AAdvantage', loungeAccess: '4 acessos gratuitos LoungeKey por ano; não inclui Admirals Club', annualFee: '12 × R$ 136', feeWaiver: '50% para correntistas com mais de R$ 150 mil investidos', travelBenefits: null, idealFor: 'Quem usa AAdvantage e aceita milhas concentradas', officialSource: 'https://www.santander.com.br/cartao-de-credito/aadvantage/black/', verifiedAt: '2026-12', verification: 'indirect', status: 'verified' },
  { id: 'itau-private-visa', name: 'Itaú Private Visa Infinite', issuer: 'Itaú Private Bank', network: 'Visa Infinite', profile: 'travel', tags: ['Benefícios premium', 'Alta exigência'], earning: '2,5 pontos/US$ no Brasil; 3 no exterior', loyaltyProgram: null, loungeAccess: '10 acessos gratuitos por ano em salas VIP DragonPass', annualFee: 'Sem anuidade', feeWaiver: null, travelBenefits: 'Aplicativo Visa Airport Companion com conveniências e descontos em aeroportos', idealFor: 'Cliente Private que deseja acessos e pontos flexíveis', officialSource: 'https://www.itau.com.br/private-bank/produtos-servicos/banking/cartao-visa-infinite', verifiedAt: '2026-12', verification: 'indirect', status: 'verified' }
]);

export const LOUNGE_TYPES = Object.freeze([
  { id: 'priority-pass', name: 'Priority Pass', explanation: 'A entrada exige um meio de acesso válido (cartão físico ou digital) e o cartão de embarque; a equipe da sala lê o cartão ou registra a visita. A cobrança é por pessoa e por visita, conforme seu plano, e as visitas de convidados são debitadas no cartão de pagamento do titular; convidados fazem o check-in junto com o titular. Nem todas as salas aceitam cartão de pagamento: confira no site ou no aplicativo.', officialSource: 'https://www.prioritypass.com/en-GB/conditions-of-use', verifiedAt: '2026-12', verification: 'direct', status: 'verified' },
  { id: 'loungekey', name: 'Mastercard Airport Experiences / LoungeKey', explanation: 'As visitas cortesia vêm do banco emissor, não da Mastercard. Veja na sua conta online a seção “Complimentary Visit” (ela só aparece se o emissor oferece visitas). O saldo vale por ano-calendário e visitas não usadas não são transferíveis nem acumulam. Sem visita cortesia disponível, cobra-se a tarifa da visita; visitas de convidados são cobradas por pessoa.', officialSource: 'https://airport.mastercard.com/en/faq', verifiedAt: '2026-12', verification: 'indirect', status: 'verified' },
  { id: 'visa', name: 'Visa Airport Companion', explanation: 'Programa de benefícios em aeroportos (salas VIP, descontos em restaurantes e lojas, transporte) para titulares Visa Platinum, Signature e Infinite; o acesso às salas VIP é limitado a Visa Infinite. Baixe o aplicativo, cadastre-se e veja os benefícios disponíveis para o seu cartão. A Visa Infinite Lounge no GRU T3 atende o titular e até 3 acompanhantes, por até 3 horas cada.', officialSource: 'https://www.visa.com.br/sobre-a-visa/vac.html', verifiedAt: '2026-12', verification: 'direct', status: 'verified' },
  { id: 'airline', name: 'Salas de companhias aéreas', explanation: 'Exemplo: a LATAM VIP Lounge no GRU T3 recebe membros LATAM Pass Black Signature, Black e Platinum ao voar LATAM, e titulares de cartões como LATAM Pass Itaucard Mastercard Black e Itaú Personnalité LATAM Pass Visa Infinite, com um acompanhante; em companhia parceira o benefício se limita ao passageiro e um acompanhante. A página também cita DragonPass. As regras de acompanhante variam: confirme com a sala.', officialSource: 'https://www.gru.com.br/pt/passageiro/descubra-gru/conforto/salas-vip', verifiedAt: '2026-12', verification: 'direct', status: 'verified' },
  { id: 'independent', name: 'Salas independentes', explanation: 'Exemplo: a Plaza Premium no GIG T2 vende acesso avulso (no balcão ou com reserva online) e, segundo a página do aeroporto, aceita Priority Pass e LoungeKey. Os preços divulgados em páginas diferentes do aeroporto não coincidem, então confirme o valor, a unidade e o terminal antes do embarque; não presuma que toda unidade participa da mesma rede.', officialSource: 'https://www.riogaleao.com/passageiros/explore-riogaleao/salas-vip/plaza-premium-lounge/', verifiedAt: '2026-12', verification: 'indirect', status: 'verified' }
]);

export const UPGRADE_METHODS = Object.freeze([
  { id: 'advance', title: 'Upgrade pago antes do voo', summary: 'A companhia pode oferecer uma cabine superior após a compra.', detail: 'Compare o preço total com uma passagem já vendida nessa cabine e confirme quais benefícios entram na nova tarifa.' },
  { id: 'checkin', title: 'Oferta no check-in', summary: 'Uma oferta pode aparecer perto da partida.', detail: 'Preço e disponibilidade dependem do voo. Confirme bagagem, sala VIP e regras da tarifa antes de aceitar.' },
  { id: 'miles', title: 'Upgrade com milhas ou pontos', summary: 'Alguns programas permitem usar saldo para mudar de cabine.', detail: 'A tarifa comprada pode precisar ser elegível e o assento para upgrade é separado do assento à venda. Compare com um resgate direto na cabine desejada.' },
  { id: 'status', title: 'Upgrade por status ou benefício', summary: 'Algumas condições de programa podem dar acesso a solicitações ou prioridade.', detail: 'A elegibilidade, a ordem de prioridade e a confirmação dependem das regras da companhia. Não conte com o upgrade como parte garantida da viagem.' }
]);

export const AIRLINE_UPGRADE_EXAMPLES = Object.freeze([
  { airline: 'LATAM', method: 'Trechos de cortesia', eligibleRouteCabin: 'Premium Economy ou Premium Business em voos LATAM elegíveis', timing: 'Solicitação em Minhas viagens ou no app LATAM; confira na página oficial a janela de pedido vigente', milesRequired: 'Trechos de cortesia (clientes Elite e cartões co-branded elegíveis), não milhas; um trecho por voo', restrictions: 'Tarifa mínima: Light em voos regionais e Caribe; Standard em voos nacionais no Brasil e internacionais de longa distância. Concedido só com disponibilidade na cabine superior', officialSource: 'https://www.latamairlines.com/br/pt/central-ajuda/perguntas/latam-pass/beneficios/upgrade-cabine', verifiedAt: '2026-12', status: 'verified' },
  { airline: 'TAP Air Portugal', method: 'Com milhas Miles&Go', eligibleRouteCabin: 'Economy ou Economy Prime para Business em voos elegíveis', timing: 'Antecipado (no momento da reserva, pelo Contact Center), nos dias antes do voo ou Last Minute na porta de embarque para membros Silver, Gold e Navigator', milesRequired: 'Tabela de milhas por zona, origem e trecho, em PDF na página da TAP; consulte o valor da sua rota', restrictions: 'Exclui tarifas de grupo; Star Alliance exige reserva no operador do voo; voos em codeshare excluídos; disponibilidade limitada', officialSource: 'https://points-storefront.flytap.com/pt-ve/miles-and-go/utilizar-milhas/upgrade-com-milhas', verifiedAt: '2026-12', status: 'verified' },
  { airline: 'TAP Air Portugal', method: 'Preço fixo ou leilão', eligibleRouteCabin: 'Business ou Economy Prime conforme oferta', timing: 'Valor fixo em flytap.com ou no check-in online; leilão na plataforma de licitação', milesRequired: 'Dinheiro ou milhas, conforme a oferta; no leilão só é cobrado o valor licitado se aceito', restrictions: 'Elegibilidade e valores variam por bilhete e voo; confirme na oferta', officialSource: 'https://points-storefront.flytap.com/pt-ve/ajuda/perguntas-frequentes', verifiedAt: '2026-12', status: 'verified' },
  { airline: 'TAP Air Portugal', method: 'Benefício Navigator', eligibleRouteCabin: 'Economy para Business em voos TAP e TAP Express elegíveis', timing: 'Solicitar até 72 h antes do voo, em Gerenciar reserva; resposta até 24 h antes', milesRequired: '2 upgrades gratuitos por período anual de acumulação de Milhas Status; sem milhas', restrictions: 'Apenas o titular Navigator; reserva em Economy, exceto tarifa Discount; não vale para reservas com milhas, grupo, codeshare ou lista de espera; depende de disponibilidade em Business', officialSource: 'https://www.flytap.com/pt-br/gerenciar-reserva/extras/upgrades/gratuito', verifiedAt: '2026-12', status: 'verified' },
  { airline: 'Delta Air Lines', method: 'SkyMiles', eligibleRouteCabin: 'Delta One, Delta First, Delta Premium Select e Delta Comfort em voos elegíveis', timing: 'Durante a compra (Resumo da viagem) ou depois em My Trips no delta.com ou no app; Mileage Upgrade Award por telefone, até 24 h antes da partida', milesRequired: 'Preço em milhas exibido para o voo; varia por mercado e pode mudar sem aviso', restrictions: 'Delta Basic excluída; exige assentos disponíveis para todos os passageiros da reserva; estoque limitado', officialSource: 'https://www.delta.com/us/en/skymiles/how-to-use-miles/upgrades-and-more', verifiedAt: '2026-12', status: 'verified' },
  { airline: 'American Airlines', method: 'Upgrade por status', eligibleRouteCabin: 'Cabine superior em voos dentro dos EUA e para Canadá, México, Bahamas, Caribe, Bermudas e América Central', timing: 'Confirmação a partir de 24 h (Gold), 48 h (Platinum) ou 72 h (Platinum Pro) antes da partida', milesRequired: 'Benefício de status, sem milhas e sem garantia de confirmação', restrictions: 'Depende de disponibilidade; Basic Economy excluída; regras mudam, confira a página oficial', officialSource: 'https://www.aa.com/web/i18n/aadvantage-program/answers-support/upgrades-for-status-members.html', verifiedAt: '2026-12', status: 'verified' }
]);


// Salas VIP: cada sala cita a página oficial consultada (site do aeroporto ou listagem oficial da rede
// Priority Pass) e a data da consulta. Redes só são marcadas quando a própria fonte as lista.
// Itens que não puderam ser confirmados em fonte oficial foram removidos.
const LOUNGE_VERIFIED_AT = '2026-12-07';
const PP = 'https://www.prioritypass.com/en-GB/lounges/';
const PP_RULE = 'Priority Pass: confirme no app a sala, o horário e as regras de visitas e convidados do seu plano.';
const lounge = (name, terminal, networks, eligibility, officialSource) => ({ name, terminal, networks, eligibility, officialSource, verifiedAt: LOUNGE_VERIFIED_AT, status: 'verified' });
const pass = (source, name, terminal, extra = '') => lounge(name, terminal, ['Priority Pass'], extra ? `${PP_RULE} ${extra}` : PP_RULE, source);
const guide = (iata, terminals, lounges, officialSource, connectionNotes = null) => ({ iata, terminals, lounges, connectionNotes, officialSource, verifiedAt: LOUNGE_VERIFIED_AT, status: 'verified' });
const FEE = 'Cobrança adicional, conforme a listagem da rede.';

const GRU_SRC = 'https://www.gru.com.br/pt/passageiro/descubra-gru/conforto/salas-vip';
const gruLounge = (name, terminal, networks, eligibility) => lounge(name, terminal, networks, eligibility, GRU_SRC);
const GRU_WALKIN = 'Entrada avulsa paga ou programas aceitos; cada programa tem suas condições.';
const GIG_SRC = `${PP}brazil/rio-de-janeiro-galeao-international`;
const BSB_SRC = `${PP}brazil/brasilia-international-presidente-j-kubitschek-intl`;
const JFK_SRC = `${PP}united-states-of-america/john-f-kennedy-international`;
const MIA_SRC = `${PP}united-states-of-america/miami-international`;
const MCO_SRC = `${PP}united-states-of-america/orlando-international`;
const LHR_SRC = `${PP}united-kingdom/heathrow`;
const CDG_SRC = `${PP}france/paris-charles-de-gaulle`;
const MAD_SRC = `${PP}spain/adolfo-suarez-madrid-barajas`;
const FCO_SRC = `${PP}italy/leonardo-da-vinci-fiumicino`;
const DXB_SRC = `${PP}united-arab-emirates/dubai-international`;
const SCL_SRC = `${PP}chile/arturo-merino-benitez-international`;
const EZE_SRC = `${PP}argentina/ministro-pistarini-international`;
const AEP_SRC = `${PP}argentina/jorge-newbery-airpark`;
const MVD_SRC = `${PP}uruguay/carrasco-gral-cesareo-l-berisso-international`;
const LIM_SRC = `${PP}peru/jorge-chavez-international`;
const BOG_SRC = `${PP}colombia/el-dorado-international`;
const MEX_SRC = `${PP}mexico/mexico-city-international`;
const CUN_SRC = `${PP}mexico/cancun-international`;
const VCP_SRC = `${PP}brazil/viracopos-campinas-international`;
const CNF_SRC = `${PP}brazil/belo-horizonte-confins-intl`;
const REC_SRC = `${PP}brazil/recife-guararapes-gilberto-freyre-international`;
const SSA_SRC = `${PP}brazil/deputado-luis-eduardo-magalhaes-international`;
const FOR_SRC = `${PP}brazil/pinto-martins-fortaleza-international`;
const POA_SRC = `${PP}brazil/salgado-filho-international`;
const CWB_SRC = `${PP}brazil/curitiba-afonso-pena-intl`;
const FLN_SRC = `${PP}brazil/hercilio-luz-international`;
const BEL_SRC = `${PP}brazil/val-de-cans-international`;

export const AIRPORT_GUIDES = Object.freeze([
  guide('GRU', ['T1', 'T2', 'T3'], [
    gruLounge('W Lounge', 'T1, mezanino', ['Priority Pass', 'LoungeKey', 'Visa Airport Companion', 'DragonPass'], GRU_WALKIN),
    gruLounge('Plaza Premium Lounge', 'T2, embarque doméstico', ['Visa Airport Companion', 'DragonPass'], 'Entrada avulsa paga ou programas aceitos; alguns cartões e membros DragonPass têm cortesia, conforme a página do aeroporto.'),
    gruLounge('Plaza Premium Lounge Landside', 'T2, check-in D (antes da segurança)', ['Visa Airport Companion', 'DragonPass'], 'Entrada avulsa paga ou programas aceitos; mesmas condições de cortesia da unidade de embarque.'),
    gruLounge('Advantage VIP Lounge', 'T2, embarque doméstico', ['Priority Pass', 'LoungeKey'], 'Entrada avulsa paga ou programas aceitos; permanência máxima de 3 horas, conforme a página do aeroporto.'),
    gruLounge('W Premium Lounge — ala oeste', 'T2, ala oeste doméstica, próximo ao portão 201', ['Priority Pass', 'LoungeKey', 'Visa Airport Companion', 'DragonPass'], GRU_WALKIN),
    gruLounge('The Lounge São Paulo (doméstico)', 'T2, mezanino doméstico', ['Priority Pass', 'LoungeKey'], 'Entrada avulsa paga ou programas aceitos.'),
    gruLounge('The Lounge SkyTeam', 'T2, internacional, após o controle de passaportes', ['Priority Pass', 'LoungeKey'], 'Entrada avulsa paga, programas aceitos ou acesso por companhia SkyTeam elegível.'),
    gruLounge('Urban Cowork Airport', 'T2, mezanino de conexão T2–T3', ['Priority Pass', 'LoungeKey'], 'A página do aeroporto informa que aceita Priority Pass e LoungeKey; também há planos pagos.'),
    gruLounge('GOL Premium Lounge — doméstico', 'T2, mezanino doméstico', [], 'Cortesia para Smiles Diamante, Ouro e Mastercard Smiles Platinum em voos GOL, além de parceiros elegíveis, conforme a página do aeroporto.'),
    gruLounge('GOL Premium Lounge — internacional', 'T2, embarque internacional', [], 'Gratuita para membros elegíveis GOL, Delta e Air France/KLM em voos GOL ou parceiros, conforme a página do aeroporto.'),
    gruLounge('LATAM VIP Lounge', 'T3, mezanino internacional', ['DragonPass'], 'Cabine, status ou cartão LATAM Pass elegível; titulares Itaú Mastercard Black e Visa Infinite entram com um acompanhante ao voar LATAM, conforme a página do aeroporto.'),
    gruLounge('Sala VIP Mastercard Black', 'T3, mezanino internacional, após o controle de passaportes', [], 'Titular Mastercard Black com cartão e cartão de embarque; acompanhantes pagam; cartões emitidos no exterior acessam via LoungeKey, conforme a página do aeroporto.'),
    gruLounge('Visa Infinite Lounge', 'T3, embarque internacional', [], 'Para titulares Visa Infinite, conforme a página do aeroporto.'),
    gruLounge('W Premium Lounge — internacional', 'T3, embarque internacional, próximo aos portões 323/324', ['Priority Pass', 'LoungeKey', 'Visa Airport Companion', 'DragonPass'], GRU_WALKIN),
    gruLounge('American Airlines Admirals Club', 'T3, mezanino internacional', [], 'Regras de acesso publicadas no site da American Airlines, conforme a página do aeroporto.')
  ], GRU_SRC, 'Verifique se sua conexão exige troca de terminal e novo controle de segurança.'),
  guide('GIG', ['T2'], [
    pass(GIG_SRC, 'Plaza Premium Lounge — doméstico', 'T2, embarque doméstico'),
    pass(GIG_SRC, 'Plaza Premium Lounge — área pública', 'T2, antes da segurança e do controle de passaportes, piso 2'),
    pass(GIG_SRC, 'Lounge GOL Smiles — doméstico', 'T2, embarque doméstico', 'Sala de companhia aérea; regras da GOL também se aplicam.'),
    pass(GIG_SRC, 'Lounge GOL Smiles — internacional', 'T2, embarque internacional', 'Sala de companhia aérea; regras da GOL também se aplicam.'),
    pass(GIG_SRC, 'FlyBondi by Global Lounge Network', 'T2, embarque internacional')
  ], GIG_SRC),
  guide('BSB', ['T1'], [
    pass(BSB_SRC, 'VIP Express Club Pier Sul', 'T1, embarque doméstico'),
    pass(BSB_SRC, 'VIP Express Club Pier Norte', 'T1, embarque doméstico'),
    pass(BSB_SRC, 'Aeroportos VIP Club — doméstico', 'T1, embarque doméstico'),
    pass(BSB_SRC, 'Aeroportos VIP Club — internacional', 'T1, embarque internacional')
  ], BSB_SRC),
  guide('JFK', ['T1', 'T4'], [
    lounge('Delta Sky Club', 'T4, saguões A e B', [], 'A página do aeroporto lista a sala para viajantes elegíveis; confirme a regra no site da Delta. Não consta na listagem Priority Pass.', 'https://www.jfkairport.com/explore-jfk/terminals/terminal-4'),
    pass(JFK_SRC, 'Air India Lounge', 'T4'),
    pass(JFK_SRC, 'Virgin Atlantic Clubhouse', 'T4'),
    pass(JFK_SRC, 'Air France Lounge', 'T1'),
    pass(JFK_SRC, 'Lufthansa Business Lounge', 'T1'),
    pass(JFK_SRC, 'VIP ONE Lounge', 'T1'),
    pass(JFK_SRC, 'Turkish Airlines Lounge', 'T1'),
    pass(JFK_SRC, 'Primeclass Lounge', 'T1')
  ], JFK_SRC, 'AirTrain conecta terminais; confirme o terminal da companhia.'),
  guide('MIA', ['Terminal Norte', 'Terminal Sul'], [
    lounge('American Airlines Admirals Club D-15', 'Terminal Norte, saguão D', [], 'Membros Admirals Club, certos membros oneworld e passageiros de primeira/executiva em bilhete American ou oneworld do mesmo dia; day pass conforme capacidade. Não basta cartão AAdvantage brasileiro.', 'https://www.miami-airport.com/clubs-and-lounges.asp'),
    lounge('American Airlines Admirals Club D-30', 'Terminal Norte, saguão D', [], 'Mesmas regras do Admirals Club D-15, conforme a página do aeroporto.', 'https://www.miami-airport.com/clubs-and-lounges.asp'),
    pass(MIA_SRC, 'AV/TAP VIP Lounge', 'Terminal Sul, saguões H e J'),
    pass(MIA_SRC, 'Turkish Airlines Lounge', 'Terminal Sul, saguões H e J'),
    pass(MIA_SRC, 'Turkish Airlines Lounge', 'Terminal Norte, saguões D e E')
  ], 'https://www.miami-airport.com/clubs-and-lounges.asp'),
  guide('MCO', ['Terminal A', 'Terminal B', 'Terminal C'], [
    pass(MCO_SRC, 'The Club MCO (portões 1–29)', 'Terminal A, concourse 1'),
    pass(MCO_SRC, 'The Club MCO (portões 70–99)', 'Terminal B, concourse 4'),
    pass(MCO_SRC, 'Plaza Premium Lounge', 'Terminal C')
  ], MCO_SRC),
  guide('LHR', ['T2', 'T3', 'T4', 'T5'], [
    pass(LHR_SRC, 'No.1 Lounge', 'T2'),
    pass(LHR_SRC, 'Plaza Premium Lounge', 'T2'),
    pass(LHR_SRC, 'No1 Lounge Heathrow', 'T3'),
    pass(LHR_SRC, 'My Lounge', 'T3'),
    pass(LHR_SRC, 'Clubrooms Heathrow', 'T3', FEE),
    pass(LHR_SRC, 'Plaza Premium Lounge', 'T3'),
    pass(LHR_SRC, 'Blush Lounge by Plaza Premium Group', 'T4'),
    pass(LHR_SRC, 'Plaza Premium Lounge', 'T4'),
    pass(LHR_SRC, 'Plaza Premium Lounge', 'T5')
  ], LHR_SRC),
  guide('CDG', ['T2'], [
    pass(CDG_SRC, 'YotelAir Paris Charles de Gaulle', 'T2E')
  ], CDG_SRC),
  guide('MAD', ['T1', 'T2', 'T3', 'T4'], [
    lounge('Sala VIP Cibeles', 'T1, 2º andar, embarque não Schengen', ['Priority Pass'], 'Compra direta; só com cartão de embarque do T1, até 3 horas antes do voo (página da Aena). Priority Pass consta na listagem da rede.', 'https://www.aena.es/en/madrid-barajas-adolfo-suarez/vip-services/vip-lounge/cibeles-vip-lounge.html'),
    pass(MAD_SRC, 'Puerta de Alcalá', 'T2'),
    pass(MAD_SRC, 'Puerta del Sol', 'T3'),
    pass(MAD_SRC, 'Plaza Mayor', 'T4'),
    pass(MAD_SRC, 'Aerotel Madrid', 'T4'),
    pass(MAD_SRC, 'Neptuno Lounge', 'T4, satélite (T4S)')
  ], MAD_SRC),
  guide('LIS', ['T1'], [
    lounge('Lounge ANA', 'T1, área Schengen, zona comercial', ['Priority Pass'], 'Reserva pela loja da ANA; consulte disponibilidade e condições. Priority Pass consta na listagem da rede.', 'https://store.ana.pt/pt_PT/lisboa/lounge/ALS-2.html')
  ], 'https://store.ana.pt/pt_PT/lisboa/lounge/ALS-2.html'),
  guide('FCO', ['T1', 'T3'], [
    pass(FCO_SRC, 'Prima Vista Lounge', 'T1'),
    pass(FCO_SRC, 'TAV Primeclass FCO', 'T1'),
    pass(FCO_SRC, 'Plaza Premium Lounge', 'T1'),
    pass(FCO_SRC, 'Plaza Premium Lounge', 'T3'),
    pass(FCO_SRC, 'Prima Vista Lounge — Portus', 'T3')
  ], FCO_SRC),
  guide('DXB', ['T1', 'T2', 'T3'], [
    lounge('Emirates Lounges', 'T3, concourse A', [], 'A página do Dubai Airports não informa regras de acesso; consulte a Emirates.', 'https://dubaiairports.ae/experiences/shops/details/emirates-lounge'),
    pass(DXB_SRC, 'Ahlan Lounge', 'T3, concourse A'),
    pass(DXB_SRC, 'Marhaba Lounge', 'T3, concourse A'),
    pass(DXB_SRC, 'Plaza Premium Lounge', 'T3, concourse A'),
    pass(DXB_SRC, 'Ahlan Lounge at B', 'T3, concourse B'),
    pass(DXB_SRC, 'Marhaba Lounge', 'T3, concourse B'),
    pass(DXB_SRC, 'Ahlan Lounge @C13', 'T3, concourse C'),
    pass(DXB_SRC, 'Ahlan Lounge', 'T1, concourse D'),
    pass(DXB_SRC, 'Ahlan Business Class Lounge', 'T1, concourse D'),
    pass(DXB_SRC, 'SkyTeam Lounge', 'T1, concourse D'),
    pass(DXB_SRC, 'Marhaba Lounge', 'T1, concourse D'),
    pass(DXB_SRC, 'Marhaba Lounge', 'T2')
  ], DXB_SRC),
  guide('SCL', ['Doméstico', 'Internacional'], [
    pass(SCL_SRC, 'Salones VIP Pacific Club', 'Doméstico, entre os portões A08 e A17', 'Somente voos domésticos; permanência máxima de 6 horas.'),
    pass(SCL_SRC, 'SkyTeam Lounge', 'Internacional')
  ], SCL_SRC),
  guide('EZE', ['Terminal principal'], [
    pass(EZE_SRC, 'AMAE Lounge Doméstico — Ezeiza', 'Terminal principal'),
    pass(EZE_SRC, 'Ezeiza Lounge', 'Terminal principal'),
    pass(EZE_SRC, 'Star Alliance Lounge Buenos Aires', 'Terminal principal')
  ], EZE_SRC),
  guide('AEP', ['Terminal principal'], [
    pass(AEP_SRC, 'AMAE Lounge Aeroparque', 'Terminal principal')
  ], AEP_SRC),
  guide('MVD', ['Terminal principal'], [
    pass(MVD_SRC, 'Aeropuertos VIP Club Partidas', 'Terminal principal')
  ], MVD_SRC),
  guide('LIM', ['Píer internacional', 'Píer doméstico'], [
    pass(LIM_SRC, 'The Club LIM (internacional)', 'Píer internacional'),
    pass(LIM_SRC, 'The Club LIM — Gate D', 'Píer internacional'),
    pass(LIM_SRC, 'The Club at LIM (doméstico)', 'Píer doméstico')
  ], LIM_SRC),
  guide('BOG', ['T1', 'T2'], [
    pass(BOG_SRC, 'Zeppelin Lounge', 'T1, doméstico'),
    pass(BOG_SRC, 'The Lounge Bogotá — saída doméstica, concourse D', 'T1, doméstico'),
    pass(BOG_SRC, 'Harmony Lounge Bogotá', 'T2, doméstico'),
    pass(BOG_SRC, 'Copa Club — saídas internacionais', 'T1, internacional'),
    pass(BOG_SRC, 'El Dorado Lounge — saídas internacionais', 'T1, internacional')
  ], BOG_SRC),
  guide('MEX', ['T1', 'T2'], [
    pass(MEX_SRC, 'The Hidden Gate', 'T2', FEE),
    pass(MEX_SRC, 'The Harmony Lounge', 'T2'),
    pass(MEX_SRC, 'VIPort Lounge', 'T2'),
    pass(MEX_SRC, 'The Gate Priority Club', 'T1', FEE),
    pass(MEX_SRC, 'Celeste Lounge', 'T1'),
    pass(MEX_SRC, 'The Grand Lounge Elite', 'T1'),
    pass(MEX_SRC, 'Lounge 19', 'T1'),
    pass(MEX_SRC, 'VIPort Lounge', 'T1'),
    pass(MEX_SRC, 'The Lounge Mexico by Global Lounge Network', 'T1')
  ], MEX_SRC),
  guide('CUN', ['T2', 'T3', 'T4'], [
    pass(CUN_SRC, 'The Lounge by Global Lounge Network', 'T2'),
    pass(CUN_SRC, 'The Lounge', 'T3'),
    pass(CUN_SRC, 'The Lounge in Partnership with Air Transat', 'T4')
  ], CUN_SRC),
  guide('VCP', ['Terminal principal'], [
    pass(VCP_SRC, 'Ambaar Club', 'T1, doméstico'),
    pass(VCP_SRC, 'Advantage VIP Lounge — entrada regular', 'T1, doméstico'),
    pass(VCP_SRC, 'Advantage VIP Lounge + Fast Track', 'T1, doméstico'),
    pass(VCP_SRC, 'The Lounge Viracopos', 'T1, doméstico')
  ], VCP_SRC),
  guide('CNF', ['T1', 'T2'], [
    pass(CNF_SRC, 'Advantage VIP Lounge', 'T1'),
    pass(CNF_SRC, 'Advantage VIP Lounge + Fast Track', 'T1'),
    pass(CNF_SRC, 'Ambaar Lounge', 'T1'),
    pass(CNF_SRC, 'Ambaar Lounge', 'T2')
  ], CNF_SRC),
  guide('REC', ['Terminal principal'], [
    pass(REC_SRC, 'W Premium Lounge — Recife Frevo', 'Terminal principal'),
    pass(REC_SRC, 'W Premium Lounge — Recife São João', 'Terminal principal')
  ], REC_SRC),
  guide('SSA', ['Terminal principal'], [
    pass(SSA_SRC, 'Ambaar Club Airside', 'Terminal principal, área de embarque'),
    pass(SSA_SRC, 'Ambaar Club Landside', 'Terminal principal, antes da segurança')
  ], SSA_SRC),
  guide('FOR', ['Terminal principal'], [
    pass(FOR_SRC, 'Ambaar Club (listagem FOR1)', 'Terminal principal'),
    pass(FOR_SRC, 'Ambaar Club (listagem FOR2)', 'Terminal principal')
  ], FOR_SRC),
  guide('POA', ['Terminal principal'], [
    pass(POA_SRC, 'Ambaar Club — doméstico', 'Terminal principal'),
    pass(POA_SRC, 'Ambaar Club — internacional', 'Terminal principal')
  ], POA_SRC),
  guide('CWB', ['Terminal principal'], [
    pass(CWB_SRC, 'Advantage VIP Lounge — doméstico', 'Terminal principal'),
    pass(CWB_SRC, 'Advantage VIP Lounge — internacional', 'Terminal principal')
  ], CWB_SRC),
  guide('FLN', ['Terminal principal'], [
    pass(FLN_SRC, 'The Lounge Florianópolis', 'Terminal principal'),
    pass(FLN_SRC, 'The Lounge Florianópolis Internacional', 'Terminal principal')
  ], FLN_SRC),
  guide('BEL', ['Terminal principal'], [
    pass(BEL_SRC, 'W Lounge Belém (listagem BEL1)', 'Terminal principal'),
    pass(BEL_SRC, 'W Lounge Belém (listagem BEL3)', 'Terminal principal')
  ], BEL_SRC)
]);
