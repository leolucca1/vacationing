// Pontos turísticos extras (americas), no mesmo formato de LANDMARK_MEDIA: { CountryKey: [ { name, city, countryCode, wikidataId, coordinates, media } ] }.
// Somados aos de landmarks.media.js (não substituem). Cada foto conferida no Commons (autor e licença via API imageinfo/extmetadata, 2026-12).
const commonsFile = (file, author, license, verifiedAt = '2026-12') => ({
  url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replaceAll(' ', '_')).replaceAll("'", '%27')}?width=960`,
  source: 'Wikimedia Commons',
  sourcePage: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(' ', '_')).replaceAll("'", '%27')}`,
  author, license, verified: true, verifiedAt
});

export const EXTRA_LANDMARKS_AMERICAS = Object.freeze({
  "Argentina": [
    { name: "Cemitério da Recoleta", city: "Buenos Aires", countryCode: 'AR', wikidataId: 'Q831322', coordinates: [-34.588056, -58.393056], media: commonsFile("Cementerio de la Recoleta.jpg", "Sking", "CC BY-SA 3.0", '2026-12') },
    { name: "Catedral Metropolitana de Buenos Aires", city: "Buenos Aires", countryCode: 'AR', wikidataId: 'Q967929', coordinates: [-34.607408, -58.373278], media: commonsFile("Argentina-02271 - Metropolitan Cathedral (49024465657).jpg", "Dennis G. Jarvis", "CC BY-SA 2.0", '2026-12') },
    { name: "Ponte da Mulher", city: "Buenos Aires", countryCode: 'AR', wikidataId: 'Q2336867', coordinates: [-34.607939, -58.364911], media: commonsFile("Puente de la mujer, Buenos Aires (32008).jpg", "Carlos Adampol Galindo", "CC BY-SA 2.0", '2026-12') },
    { name: "Hotel Llao Llao", city: "Bariloche", countryCode: 'AR', wikidataId: 'Q9287193', coordinates: [-41.0577, -71.531117], media: commonsFile("Hotel Llao Llao, Bariloche.jpg", "davidw", "CC BY 2.0", '2026-12') },
    { name: "Parque Nacional Nahuel Huapi", city: "Bariloche", countryCode: 'AR', wikidataId: 'Q827817', coordinates: [-41.003691, -71.501457], media: commonsFile("Lago Nahuel Huapi, Argentina, 2005.jpeg", "Klaus 15", "CC BY-SA 2.5", '2026-12') },
    { name: "Aconcágua", city: "Mendoza", countryCode: 'AR', wikidataId: 'Q39739', coordinates: [-32.653056, -70.011667], media: commonsFile("Aconcagua2016.jpg", "Bjørn Christian Tørrissen", "CC BY-SA 4.0", '2026-12') }
  ],
  "Chile": [
    { name: "Palácio de La Moneda", city: "Santiago", countryCode: 'CL', wikidataId: 'Q1146881', coordinates: [-33.443018, -70.65387], media: commonsFile("Palacio de La Moneda - miguelreflex.jpg", "Miguel hernandez", "CC BY-SA 2.0", '2026-12') },
    { name: "Cerro Santa Lucía", city: "Santiago", countryCode: 'CL', wikidataId: 'Q1055993', coordinates: [-33.440278, -70.644167], media: commonsFile("Vista lateral Cerro Santa Lucia.jpg", "Rjcastillo", "CC BY-SA 4.0", '2026-12') },
    { name: "Gran Torre Costanera", city: "Santiago", countryCode: 'CL', wikidataId: 'Q1542408', coordinates: [-33.416944, -70.606667], media: commonsFile("CostaneraCenterTorre2016.jpg", "Bjørn Christian Tørrissen", "CC BY-SA 4.0", '2026-12') },
    { name: "Gêiseres de El Tatio", city: "San Pedro de Atacama", countryCode: 'CL', wikidataId: 'Q519756', coordinates: [-22.331389, -68.010278], media: commonsFile("ElTatio-CerroSoquete-2004.jpg", "Albert Backer", "CC BY-SA 3.0", '2026-12') },
    { name: "Rano Raraku", city: "Ilha de Páscoa", countryCode: 'CL', wikidataId: 'Q937167', coordinates: [-27.121944, -109.288889], media: commonsFile("Rano-Raraku-from-South.jpg", "Bjørn Christian Tørrissen", "CC BY-SA 3.0", '2026-12') },
    { name: "Lago Pehoé", city: "Parque Nacional Torres del Paine", countryCode: 'CL', wikidataId: 'Q6477342', coordinates: [-51.1, -73.066667], media: commonsFile("Lake Pehoe (5501703508).jpg", "Liam Quinn from Canada", "CC BY-SA 2.0", '2026-12') }
  ],
  "Uruguay": [
    { name: "Palácio Salvo", city: "Montevidéu", countryCode: 'UY', wikidataId: 'Q1519373', coordinates: [-34.906725, -56.198308], media: commonsFile("Palaciosalvouruguay.jpg", "Coolcaesar", "CC BY-SA 3.0", '2026-12') },
    { name: "Praça da Independência", city: "Montevidéu", countryCode: 'UY', wikidataId: 'Q2099121', coordinates: [-34.9065, -56.19975], media: commonsFile("PlazaIndependencia2.jpg", "Fulviusbsas", "Domínio público", '2026-12') },
    { name: "Bairro Histórico de Colonia del Sacramento", city: "Colonia del Sacramento", countryCode: 'UY', wikidataId: 'Q9643691', coordinates: [-34.471543, -57.851234], media: commonsFile("ColoniaSacramento.JPG", "Fsolda", "CC BY-SA 3.0", '2026-12') },
    { name: "Farol de Colonia del Sacramento", city: "Colonia del Sacramento", countryCode: 'UY', wikidataId: 'Q3378208', coordinates: [-34.4728, -57.8517], media: commonsFile("Colonia de Sacramento.jpg", "es:Usuario:Eligna", "CC BY-SA 3.0", '2026-12') },
    { name: "Cabo Polonio", city: "Cabo Polonio", countryCode: 'UY', wikidataId: 'Q1024895', coordinates: [-34.3975, -53.789167], media: commonsFile("Ranchos del Cabo.jpg", "libertinus from (optional)", "CC BY-SA 2.0", '2026-12') }
  ],
  "United States of America": [
    { name: "Empire State Building", city: "Nova York", countryCode: 'US', wikidataId: 'Q9188', coordinates: [40.748333, -73.985556], media: commonsFile("Empire State Building (aerial view).jpg", "Sam Valadi", "Domínio público", '2026-12') },
    { name: "Times Square", city: "Nova York", countryCode: 'US', wikidataId: 'Q11259', coordinates: [40.7575, -73.985833], media: commonsFile("New york times square-terabass.jpg", "Terabass", "CC BY-SA 3.0", '2026-12') },
    { name: "Central Park", city: "Nova York", countryCode: 'US', wikidataId: 'Q160409', coordinates: [40.7825, -73.966111], media: commonsFile("Southwest corner of Central Park, looking east, NYC.jpg", "Ed Yourdon from New York City, USA", "CC BY-SA 2.0", '2026-12') },
    { name: "Islands of Adventure", city: "Orlando", countryCode: 'US', wikidataId: 'Q2583112', coordinates: [28.471667, -81.471389], media: commonsFile("IoA Tower.jpg", "David Bjorgen", "CC BY-SA 2.5", '2026-12') },
    { name: "Universal Studios Florida", city: "Orlando", countryCode: 'US', wikidataId: 'Q1880820', coordinates: [28.475, -81.47], media: commonsFile("USF Entrance.jpg", "NBCUniversal", "CC BY-SA 3.0", '2026-12') },
    { name: "Vizcaya Museum and Gardens", city: "Miami", countryCode: 'US', wikidataId: 'Q2095464', coordinates: [25.743611, -80.210278], media: commonsFile("Coco Grove FL Vizcaya mansion01.jpg", "Ebyabe", "CC BY-SA 3.0", '2026-12') },
    { name: "Pérez Art Museum Miami", city: "Miami", countryCode: 'US', wikidataId: 'Q3026874', coordinates: [25.7743, -80.1963], media: commonsFile("PAMM MRD 23.jpg", "Phillip Pessar", "CC BY 2.0", '2026-12') }
  ],
  "Peru": [
    { name: "Sacsayhuamán", city: "Cusco", countryCode: 'PE', wikidataId: 'Q828336', coordinates: [-13.507778, -71.982222], media: commonsFile("Sacsayhuaman Inca.jpg", "Leon Petrosyan", "CC BY-SA 3.0", '2026-12') },
    { name: "Qorikancha", city: "Cusco", countryCode: 'PE', wikidataId: 'Q817594', coordinates: [-13.520111, -71.975722], media: commonsFile("Cuzco, Coricancha, 2023 (01).jpg", "Draceane", "CC BY-SA 4.0", '2026-12') },
    { name: "Catedral de Cusco", city: "Cusco", countryCode: 'PE', wikidataId: 'Q2942242', coordinates: [-13.5163, -71.9781], media: commonsFile("Cathédrale de Cusco Décembre 2007e.jpg", "Martin St-Amant (S23678)", "CC BY 3.0", '2026-12') },
    { name: "Huaca Pucllana", city: "Lima", countryCode: 'PE', wikidataId: 'Q677387', coordinates: [-12.111111, -77.033889], media: commonsFile("Huaca Pucllana Miraflores.jpg", "McKay Savage", "CC BY 2.0", '2026-12') },
    { name: "Catedral de Lima", city: "Lima", countryCode: 'PE', wikidataId: 'Q2446793', coordinates: [-12.046472, -77.030036], media: commonsFile("Fachada principal de la Catedral de Lima.jpg", "Wasiwatana", "CC BY-SA 4.0", '2026-12') },
    { name: "Oásis de Huacachina", city: "Huacachina", countryCode: 'PE', wikidataId: 'Q1632715', coordinates: [-14.0875, -75.763333], media: commonsFile("Huacachina Dunes.jpg", "Ingo Mehling", "CC BY-SA 3.0", '2026-12') }
  ],
  "Colombia": [
    { name: "Palácio da Inquisição de Cartagena", city: "Cartagena", countryCode: 'CO', wikidataId: 'Q9054598', coordinates: [10.423167, -75.551583], media: commonsFile("Casa Inquisicion CTG 11 2019 1674.jpg", "Mariordo (Mario Roberto Durán Ortiz)", "CC BY-SA 4.0", '2026-12') },
    { name: "Museu do Ouro", city: "Bogotá", countryCode: 'CO', wikidataId: 'Q1109031', coordinates: [4.601919, -74.072], media: commonsFile("BOG Museo del Oro.JPG", "Felipe Restrepo Acosta", "CC BY-SA 3.0", '2026-12') },
    { name: "Plaza de Bolívar", city: "Bogotá", countryCode: 'CO', wikidataId: 'Q3090480', coordinates: [4.59806, -74.0758], media: commonsFile("Plaza de Bolívar en Bogotá (Colombia).jpg", "Javierleiva", "CC BY-SA 4.0", '2026-12') },
    { name: "Casa de Nariño", city: "Bogotá", countryCode: 'CO', wikidataId: 'Q2940775', coordinates: [4.595556, -74.0775], media: commonsFile("Casa-narino-1-fachada.jpg", "Juanjo70000", "CC BY-SA 4.0", '2026-12') },
    { name: "Catedral de Sal de Zipaquirá", city: "Zipaquirá", countryCode: 'CO', wikidataId: 'Q2565876', coordinates: [5.01876, -74.0093], media: commonsFile("Catedral de Sal 02.jpg", "Bernard Gagnon", "CC BY-SA 4.0", '2026-12') }
  ],
  "Mexico": [
    { name: "Chichén Itzá", city: "Chichén Itzá", countryCode: 'MX', wikidataId: 'Q5859', coordinates: [20.683056, -88.568611], media: commonsFile("Chichen Itza 3.jpg", "Daniel Schwen", "CC BY-SA 4.0", '2026-12') },
    { name: "Teotihuacán", city: "Teotihuacán", countryCode: 'MX', wikidataId: 'Q172613', coordinates: [19.6925, -98.843889], media: commonsFile("ZA77 Teotihuacán edo de mex Herberto de la rosa.jpg", "Hdlrosa", "CC BY-SA 4.0", '2026-12') },
    { name: "Catedral Metropolitana da Cidade do México", city: "Cidade do México", countryCode: 'MX', wikidataId: 'Q610961', coordinates: [19.434167, -99.133056], media: commonsFile("Catedral Metropolitana de la Ciudad de México 1.jpg", "ProtoplasmaKid", "CC BY-SA 4.0", '2026-12') },
    { name: "Museu Nacional de Antropologia", city: "Cidade do México", countryCode: 'MX', wikidataId: 'Q524249', coordinates: [19.426111, -99.186111], media: commonsFile("Musee National Anthropologie-Entree.jpg", "kornemuz", "CC BY-SA 3.0", '2026-12') },
    { name: "Zócalo", city: "Cidade do México", countryCode: 'MX', wikidataId: 'Q1348507', coordinates: [19.432778, -99.133333], media: commonsFile("Panorámicas CDMX IMG 4013 (25660958945).jpg", "Gobierno CDMX", "CC0", '2026-12') },
    { name: "Museu Subaquático de Arte (MUSA)", city: "Cancún", countryCode: 'MX', wikidataId: 'Q5031539', coordinates: [21.0763, -86.8463], media: commonsFile("Musa 2 (13752167685).jpg", "Andy Blackledge from Scottsdale, AZ, USA", "CC BY 2.0", '2026-12') },
    { name: "Farol de Punta Cancún", city: "Cancún", countryCode: 'MX', wikidataId: 'Q28806956', coordinates: [21.138, -86.7407], media: commonsFile("Punta Cancun - panoramio.jpg", "Juan Ortega", "CC BY 3.0", '2026-12') }
  ],
  "Paraguay": [
    { name: "Panteão Nacional dos Heróis", city: "Assunção", countryCode: 'PY', wikidataId: 'Q3500546', coordinates: [-25.282227, -57.635179], media: commonsFile("ASUNCION PANTEON NACIONAL DE LOS HÉROES.jpg", "Felipe Antonio", "CC BY-SA 3.0", '2026-12') },
    { name: "Catedral Metropolitana de Assunção", city: "Assunção", countryCode: 'PY', wikidataId: 'Q23890126', coordinates: [-25.2816, -57.6324], media: commonsFile("Catedral de Asunción Paraguay.jpg", "FF MM", "CC BY-SA 4.0", '2026-12') }
  ],
  "Canada": [
    { name: "Cataratas do Niágara", city: "Niagara Falls", countryCode: 'CA', wikidataId: 'Q34221', coordinates: [43.08, -79.071], media: commonsFile("Niagara Falls USA Canada from Skylon Tower on 2002-05-28, full size.jpg", "Robert F. Tobler", "CC BY-SA 4.0", '2026-12') },
    { name: "Skylon Tower", city: "Niagara Falls", countryCode: 'CA', wikidataId: 'Q1208032', coordinates: [43.085278, -79.079722], media: commonsFile("Ilievaart-falls0805 7584smaller.jpg", "Ingelbert Lievaart II", "CC BY-SA 3.0", '2026-12') },
    { name: "Château Frontenac", city: "Québec", countryCode: 'CA', wikidataId: 'Q745964', coordinates: [46.81182, -71.20538], media: commonsFile("Château Frontenac01.jpg", "Bernard Gagnon", "CC BY-SA 3.0", '2026-12') },
    { name: "Cidade Velha de Québec", city: "Québec", countryCode: 'CA', wikidataId: 'Q2114279', coordinates: [46.809444, -71.210556], media: commonsFile("Panorama of Quebec City.jpg", "Bernard Gagnon", "CC BY-SA 4.0", '2026-12') },
    { name: "Stanley Park", city: "Vancouver", countryCode: 'CA', wikidataId: 'Q1126258', coordinates: [49.3, -123.14], media: commonsFile("Stanley Park SqueakyMarmot December 17, 2006.jpg", "squeakymarmot", "CC BY 2.0", '2026-12') },
    { name: "Ponte Suspensa Capilano", city: "Vancouver", countryCode: 'CA', wikidataId: 'Q862283', coordinates: [49.3428, -123.112], media: commonsFile("Capilano Suspension Bridge, Vancouver, Canada (July 2016) 1.jpg", "Markus Säynevirta", "CC BY-SA 4.0", '2026-12') },
    { name: "Parque Nacional de Banff", city: "Banff", countryCode: 'CA', wikidataId: 'Q41858', coordinates: [51.166667, -115.55], media: commonsFile("Moraine Lake 17092005.jpg", "Gorgo", "Domínio público", '2026-12') }
  ],
  "Bolivia": [
    { name: "Basílica de Nossa Senhora de Copacabana", city: "Copacabana", countryCode: 'BO', wikidataId: 'Q4867361', coordinates: [-16.166361, -69.085433], media: commonsFile("Basílica Menor de Copacabana, vista exterior.jpg", "Camil Mendoza", "CC BY-SA 4.0", '2026-12') }
  ],
  "Brazil": [
    { name: "Escadaria Selarón", city: "Rio de Janeiro", countryCode: 'BR', wikidataId: 'Q2200939', coordinates: [-22.915406, -43.179414], media: commonsFile("Colorful Selaron Stairs 3.jpg", "Donatas Dabravolskas", "CC BY-SA 4.0", '2026-12') },
    { name: "Estádio do Maracanã", city: "Rio de Janeiro", countryCode: 'BR', wikidataId: 'Q155174', coordinates: [-22.912222, -43.230278], media: commonsFile("Maracana 2022.jpg", "Arne Müseler", "CC BY-SA 3.0 DE", '2026-12') },
    { name: "Museu do Amanhã", city: "Rio de Janeiro", countryCode: 'BR', wikidataId: 'Q10333874', coordinates: [-22.89413, -43.1794], media: commonsFile("Museu do Amanhã rio.jpg", "Arne Müseler", "CC BY-SA 3.0 DE", '2026-12') },
    { name: "Floresta da Tijuca", city: "Rio de Janeiro", countryCode: 'BR', wikidataId: 'Q14942956', coordinates: [-22.963, -43.245], media: commonsFile("Floresta da Tijuca 60.jpg", "Halley Pacheco de Oliveira", "CC BY-SA 3.0", '2026-12') },
    { name: "Parque Ibirapuera", city: "São Paulo", countryCode: 'BR', wikidataId: 'Q212248', coordinates: [-23.588333, -46.658889], media: commonsFile("Parque do ibirapuera visto do céu.jpg", "Fernando Stankuns", "CC BY-SA 4.0", '2026-12') },
    { name: "Mercado Municipal de São Paulo", city: "São Paulo", countryCode: 'BR', wikidataId: 'Q4120323', coordinates: [-23.541667, -46.629167], media: commonsFile("Mercado Municipal, fachada rua da Cantareira 2.JPG", "Dornicke", "Domínio público", '2026-12') },
    { name: "Catedral da Sé", city: "São Paulo", countryCode: 'BR', wikidataId: 'Q1050668', coordinates: [-23.551247, -46.634374], media: commonsFile("Catedral Metropolitana de Sao Paulo 1 Brasil.jpg", "Morio", "CC BY-SA 3.0", '2026-12') },
    { name: "Edifício Copan", city: "São Paulo", countryCode: 'BR', wikidataId: 'Q632566', coordinates: [-23.546611, -46.644361], media: commonsFile("Edifício Copan, SP.jpg", "Dornicke (Lucas B. Salles)", "Domínio público", '2026-12') },
    { name: "Pinacoteca de São Paulo", city: "São Paulo", countryCode: 'BR', wikidataId: 'Q2095209', coordinates: [-23.534444, -46.633889], media: commonsFile("Pinacoteca de São Paulo, Brazil.jpg", "Wilfredo Rodríguez (Wilfredor)", "CC BY-SA 4.0", '2026-12') },
    { name: "Beco do Batman", city: "São Paulo", countryCode: 'BR', wikidataId: 'Q18932366', coordinates: [-23.5565, -46.6866], media: commonsFile("Beco do Batman - Vila-Madalena, São Paulo - SP 07.jpg", "Diego Bravo (Somente Coisas Legais)", "CC BY-SA 4.0", '2026-12') },
    { name: "Pelourinho", city: "Salvador", countryCode: 'BR', wikidataId: 'Q1928594', coordinates: [-12.971494, -38.508374], media: commonsFile("Pelourinho.png", "Miquel Girones", "Domínio público", '2026-12') },
    { name: "Elevador Lacerda", city: "Salvador", countryCode: 'BR', wikidataId: 'Q1328348', coordinates: [-12.974217, -38.513144], media: commonsFile("LacerdaLift-CCBY.jpg", "fernando_dallacqua [2]", "CC BY 2.0", '2026-12') },
    { name: "Igreja do Senhor do Bonfim", city: "Salvador", countryCode: 'BR', wikidataId: 'Q583900', coordinates: [-12.9237, -38.5081], media: commonsFile("Senhordobonfim.jpg", "Andrevruas", "CC BY 3.0", '2026-12') },
    { name: "Farol da Barra", city: "Salvador", countryCode: 'BR', wikidataId: 'Q922423', coordinates: [-13.010306, -38.532889], media: commonsFile("Фарол да барра.jpg", "Leon petrosyan", "CC BY-SA 4.0", '2026-12') },
    { name: "Ponte Hercílio Luz", city: "Florianópolis", countryCode: 'BR', wikidataId: 'Q1500721', coordinates: [-27.593889, -48.566111], media: commonsFile("Ponte Hercílio Luz Florianopolis-edit.jpg", "Rodrigo Soldon from Rio de Janeiro, Brazil", "CC BY 2.0", '2026-12') },
    { name: "Fortaleza de Santa Cruz de Anhatomirim", city: "Florianópolis", countryCode: 'BR', wikidataId: 'Q3078437', coordinates: [-27.427222, -48.564444], media: commonsFile("Fortaleza de Anhatomirim.jpg", "Rodbats", "CC BY-SA 4.0", '2026-12') },
    { name: "Praia Mole", city: "Florianópolis", countryCode: 'BR', wikidataId: 'Q720267', coordinates: [-27.60251, -48.4328], media: commonsFile("Praia Mole - Florianopolis - Brasil.JPG", "Leandro Kibisz", "CC BY-SA 3.0", '2026-12') },
    { name: "Itaipu Binacional", city: "Foz do Iguaçu", countryCode: 'BR', wikidataId: 'Q244169', coordinates: [-25.407778, -54.59], media: commonsFile("ItaipuAerea2AAL.jpg", "Angelo Leithold", "CC BY-SA 3.0", '2026-12') },
    { name: "Parque das Aves", city: "Foz do Iguaçu", countryCode: 'BR', wikidataId: 'Q1894779', coordinates: [-25.614, -54.4826], media: commonsFile("Parque das Aves, Foz do Iguacu, Brazil-12Feb2011.jpg", "Jorge Andrade from Rio de Janeiro, Brazil", "CC BY 2.0", '2026-12') },
    { name: "Catedral de Brasília", city: "Brasília", countryCode: 'BR', wikidataId: 'Q201720', coordinates: [-15.798333, -47.875556], media: commonsFile("Brasilia Catedral 08 2005 03.jpg", "Mariordo (Mario Roberto Durán Ortiz)", "CC BY-SA 4.0", '2026-12') },
    { name: "Palácio da Alvorada", city: "Brasília", countryCode: 'BR', wikidataId: 'Q2330391', coordinates: [-15.792772, -47.822175], media: commonsFile("Palácio da Alvorada brasilia.jpg", "Arne Müseler", "CC BY-SA 3.0 DE", '2026-12') },
    { name: "Congresso Nacional", city: "Brasília", countryCode: 'BR', wikidataId: 'Q949699', coordinates: [-15.799733, -47.864174], media: commonsFile("Congresso Nacional.jpg", "Gribiche (Rob Sinclair)", "CC BY-SA 2.0", '2026-12') },
    { name: "Torre de TV de Brasília", city: "Brasília", countryCode: 'BR', wikidataId: 'Q1270936', coordinates: [-15.790536, -47.892975], media: commonsFile("Torre de TV de Brasília - DSC00092.JPG", "Daderot", "CC0", '2026-12') },
    { name: "Teatro Amazonas", city: "Manaus", countryCode: 'BR', wikidataId: 'Q1434444', coordinates: [-3.130278, -60.023333], media: commonsFile("Teatro Amazonas Atualmente 01.jpg", "Karine Hermes", "CC BY-SA 4.0", '2026-12') },
    { name: "Mercado Ver-o-Peso", city: "Belém", countryCode: 'BR', wikidataId: 'Q10389750', coordinates: [-1.452435, -48.503778], media: commonsFile("Ver-oPeso-Belem.jpg", "Mauricio Mercer [2]", "CC BY-SA 2.0", '2026-12') },
    { name: "Parque Nacional dos Lençóis Maranhenses", city: "Barreirinhas", countryCode: 'BR', wikidataId: 'Q647777', coordinates: [-2.483333, -43.133333], media: commonsFile("Lençóis Maranhenses 2018.jpg", "Julius Dadalti", "CC BY-SA 4.0", '2026-12') },
    { name: "Baía do Sancho", city: "Fernando de Noronha", countryCode: 'BR', wikidataId: 'Q9652178', coordinates: [-3.854444, -32.443611], media: commonsFile("Sancho Bay - Fernando de Noronha, Pernambuco, Brazil.jpg", "Andrei", "CC BY 2.0", '2026-12') },
    { name: "Gruta do Lago Azul", city: "Bonito", countryCode: 'BR', wikidataId: 'Q22687920', coordinates: [-21.1447, -56.5915], media: commonsFile("Gruta da Lagoa Azul.jpg", "Luiz Felipe Sahd", "CC BY-SA 3.0", '2026-12') },
    { name: "Cachoeira da Fumaça", city: "Palmeiras", countryCode: 'BR', wikidataId: 'Q8144149', coordinates: [-12.60062, -41.4551], media: commonsFile("Cachoeira da fumaça 2.jpg", "r m", "CC BY 2.0", '2026-12') },
    { name: "Parque Nacional de Jericoacoara", city: "Jijoca de Jericoacoara", countryCode: 'BR', wikidataId: 'Q10345241', coordinates: [-2.816667, -40.5], media: commonsFile("Pedra furada.jpg", "Sombriks", "CC BY-SA 3.0", '2026-12') }
  ]
});
