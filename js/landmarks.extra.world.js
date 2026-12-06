// Pontos turísticos extras (world), no mesmo formato de LANDMARK_MEDIA: { CountryKey: [ { name, city, countryCode, wikidataId, coordinates, media } ] }.
// Somados aos de landmarks.media.js (não substituem). Cada foto conferida no Commons (autor e licença via API, 2026-12).
const commonsFile = (file, author, license, verifiedAt = '2026-12') => ({
  url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replaceAll(' ', '_')).replaceAll("'", '%27')}?width=960`,
  source: 'Wikimedia Commons',
  sourcePage: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(' ', '_')).replaceAll("'", '%27')}`,
  author, license, verified: true, verifiedAt
});

export const EXTRA_LANDMARKS_WORLD = Object.freeze({
  Portugal: [
    { name: 'Mosteiro dos Jerónimos', city: 'Lisboa', countryCode: 'PT', wikidataId: 'Q272781', coordinates: [38.697846, -9.205601], media: commonsFile('1502 legte König Manuel I. den Grundstein für das Hieronymus Kloster in Lissabon. 06.jpg', 'Holger Uwe Schmitt', 'CC BY-SA 4.0') },
    { name: 'Elevador de Santa Justa', city: 'Lisboa', countryCode: 'PT', wikidataId: 'Q168001', coordinates: [38.71194, -9.13917], media: commonsFile('Elevador de Santa Justa, Lisboa, Portugal, 2022-07-24, DD 07.jpg', 'Diego Delso', 'CC BY-SA 4.0') },
    { name: 'Torre dos Clérigos', city: 'Porto', countryCode: 'PT', wikidataId: 'Q18642', coordinates: [41.145871, -8.61401], media: commonsFile('Vitoria-Igreja e Torre dos Clérigos (1) (cropped).jpg', 'António Amen', 'CC BY-SA 3.0') },
    { name: 'Livraria Lello', city: 'Porto', countryCode: 'PT', wikidataId: 'Q3408689', coordinates: [41.146807, -8.614827], media: commonsFile('Livraria Lello, Porto.jpg', 'Bene Riobó', 'CC BY-SA 4.0') },
    { name: 'Ponte Dom Luís I', city: 'Porto', countryCode: 'PT', wikidataId: 'Q1322447', coordinates: [41.139722, -8.609444], media: commonsFile('Puente Don Luis I, Oporto, Portugal, 2012-05-09, DD 02.JPG', 'Diego Delso', 'CC BY-SA 3.0') },
    { name: 'Palácio da Pena', city: 'Sintra', countryCode: 'PT', wikidataId: 'Q69513', coordinates: [38.787778, -9.390556], media: commonsFile('Sintra - Palacio da Pena (20332995770).jpg', 'Singa Hitam', 'CC BY 2.0') }
  ],
  France: [
    { name: 'Museu do Louvre', city: 'Paris', countryCode: 'FR', wikidataId: 'Q19675', coordinates: [48.861111, 2.335833], media: commonsFile('Cour Napoléon at night - Louvre.jpg', 'Benh LIEU SONG', 'CC BY 2.5') },
    { name: 'Arco do Triunfo', city: 'Paris', countryCode: 'FR', wikidataId: 'Q64436', coordinates: [48.87378, 2.29504], media: commonsFile('Arc de Triomphe - Août 2026.jpg', 'ZeusUpsistos', 'CC BY-SA 4.0') },
    { name: 'Catedral de Notre-Dame', city: 'Paris', countryCode: 'FR', wikidataId: 'Q2981', coordinates: [48.853, 2.3498], media: commonsFile('Notre-Dame de Paris 2013-07-24.jpg', 'P e z i', 'CC BY-SA 3.0') },
    { name: 'Basílica do Sacré-Cœur', city: 'Paris', countryCode: 'FR', wikidataId: 'Q28785', coordinates: [48.88665, 2.34295], media: commonsFile('Le sacre coeur.jpg', 'Tonchino', 'CC BY-SA 3.0') },
    { name: 'Promenade des Anglais', city: 'Nice', countryCode: 'FR', wikidataId: 'Q1849491', coordinates: [43.691111, 7.2475], media: commonsFile('Nice abc 1.jpg', 'Patafisik', 'CC BY-SA 4.0') },
    { name: 'Catedral Ortodoxa Russa de Nice', city: 'Nice', countryCode: 'FR', wikidataId: 'Q2205594', coordinates: [43.703889, 7.253889], media: commonsFile('Cathédrale ortodoxe russe.jpg', 'Montgomery06', 'CC BY-SA 3.0') },
    { name: 'Palácio de Versalhes', city: 'Versalhes', countryCode: 'FR', wikidataId: 'Q2946', coordinates: [48.804722, 2.120278], media: commonsFile('Vue aérienne du domaine de Versailles par ToucanWings - Creative Commons By Sa 3.0 - 083.jpg', 'ToucanWings', 'CC BY-SA 3.0') }
  ],
  Italy: [
    { name: 'Fontana di Trevi', city: 'Roma', countryCode: 'IT', wikidataId: 'Q185382', coordinates: [41.900932, 12.483313], media: commonsFile('Trevi Fountain - Roma.jpg', 'NikonZ7II', 'CC BY-SA 4.0') },
    { name: 'Panteão', city: 'Roma', countryCode: 'IT', wikidataId: 'Q99309', coordinates: [41.898611, 12.476944], media: commonsFile('Pantheon (Rome) - Right side and front.jpg', 'NikonZ7II', 'CC BY-SA 4.0') },
    { name: 'Catedral de Florença (Duomo)', city: 'Florença', countryCode: 'IT', wikidataId: 'Q191739', coordinates: [43.773056, 11.256944], media: commonsFile('Florence Duomo from Michelangelo hill.jpg', 'Petar Milošević', 'CC BY-SA 4.0') },
    { name: 'Ponte Vecchio', city: 'Florença', countryCode: 'IT', wikidataId: 'Q208633', coordinates: [43.767989, 11.253192], media: commonsFile('Ponte Vecchio sobre el río Arno, Florencia, Italia, 2022-09-19, DD 02.jpg', 'Diego Delso', 'CC BY-SA 4.0') },
    { name: 'Basílica de São Marcos', city: 'Veneza', countryCode: 'IT', wikidataId: 'Q172988', coordinates: [45.434444, 12.339722], media: commonsFile('Venice - St. Marc\'s Basilica 01.jpg', 'Nino Barbieri', 'CC BY-SA 2.5') },
    { name: 'Ponte de Rialto', city: 'Veneza', countryCode: 'IT', wikidataId: 'Q52505', coordinates: [45.438008, 12.335639], media: commonsFile('Rialto 2025 4.jpg', 'kallerna', 'CC BY-SA 4.0') },
    { name: 'Duomo de Milão', city: 'Milão', countryCode: 'IT', wikidataId: 'Q18068', coordinates: [45.463968, 9.190578], media: commonsFile('20110724 Milan Cathedral 5260.jpg', 'Jakub Hałun', 'CC BY-SA 4.0') },
    { name: 'Galleria Vittorio Emanuele II', city: 'Milão', countryCode: 'IT', wikidataId: 'Q51112', coordinates: [45.465639, 9.19], media: commonsFile('Veduta della Galleria Vittorio Emanuele II da piazza del Duomo, Milano.jpg', 'Paolobon140', 'CC BY-SA 4.0') }
  ],
  Spain: [
    { name: 'Parque Güell', city: 'Barcelona', countryCode: 'ES', wikidataId: 'Q212867', coordinates: [41.413611, 2.152778], media: commonsFile('Reptil Parc Guell Barcelona.jpg', 'Baikonur', 'CC BY-SA 3.0') },
    { name: 'Casa Batlló', city: 'Barcelona', countryCode: 'ES', wikidataId: 'Q461371', coordinates: [41.39158, 2.16492], media: commonsFile('Casa Batllo Overview Barcelona Spain cut.jpg', 'ChristianSchd', 'CC BY-SA 3.0') },
    { name: 'Palácio Real de Madri', city: 'Madri', countryCode: 'ES', wikidataId: 'Q171517', coordinates: [40.417955, -3.714312], media: commonsFile('Palacio Real de Madrid Julio 2016 (cropped).jpg', 'Tim Adams', 'CC BY-SA 4.0') },
    { name: 'Museu do Prado', city: 'Madri', countryCode: 'ES', wikidataId: 'Q160112', coordinates: [40.413889, -3.692222], media: commonsFile('Museo del Prado 2016 (25185969599).jpg', 'Emilio J. Rodríguez Posada', 'CC BY-SA 2.0') },
    { name: 'Real Alcázar de Sevilha', city: 'Sevilha', countryCode: 'ES', wikidataId: 'Q498261', coordinates: [37.384426, -5.991187], media: commonsFile('Patio de las doncellas001.JPG', 'لا روسا', 'CC BY-SA 3.0') },
    { name: 'Plaza de España', city: 'Sevilha', countryCode: 'ES', wikidataId: 'Q956018', coordinates: [37.37708, -5.986901], media: commonsFile('Plaza de España (Sevilla) - 01.jpg', 'Carlos Delgado', 'CC BY-SA 4.0') },
    { name: 'Alhambra', city: 'Granada', countryCode: 'ES', wikidataId: 'Q47476', coordinates: [37.17634, -3.58821], media: commonsFile('Alhambra detail.jpg', 'Jebulon', 'CC0') }
  ],
  'United Kingdom': [
    { name: 'Tower Bridge', city: 'Londres', countryCode: 'GB', wikidataId: 'Q83125', coordinates: [51.505556, -0.075278], media: commonsFile('London - London Tower Bridge - 140806 171049.jpg', 'Barcex', 'CC BY-SA 3.0') },
    { name: 'Torre de Londres', city: 'Londres', countryCode: 'GB', wikidataId: 'Q62378', coordinates: [51.5082, -0.076198], media: commonsFile('Tower of London viewed from the River Thames.jpg', 'Bob Collowan', 'CC BY-SA 3.0') },
    { name: 'Palácio de Buckingham', city: 'Londres', countryCode: 'GB', wikidataId: 'Q42182', coordinates: [51.501, -0.142], media: commonsFile('Buckingham Palace, London - April 2009.jpg', 'Diliff', 'CC BY-SA 3.0') },
    { name: 'London Eye', city: 'Londres', countryCode: 'GB', wikidataId: 'Q160659', coordinates: [51.503333, -0.119722], media: commonsFile('London Eye seen from the north bank of the Thames, London.jpg', 'Christian David', 'CC BY-SA 4.0') },
    { name: 'Castelo de Edimburgo', city: 'Edimburgo', countryCode: 'GB', wikidataId: 'Q212065', coordinates: [55.9487, -3.20073], media: commonsFile('Edinburgh Castle from the Grassmarket.jpg', 'Stephencdickson', 'CC BY-SA 4.0') },
    { name: 'Arthur’s Seat', city: 'Edimburgo', countryCode: 'GB', wikidataId: 'Q712311', coordinates: [55.944167, -3.161944], media: commonsFile('Edinburgh Arthur Seat dsc06165.jpg', 'David Monniaux', 'CC BY-SA 3.0') },
    { name: 'Stonehenge', city: 'Amesbury', countryCode: 'GB', wikidataId: 'Q39671', coordinates: [51.178889, -1.826111], media: commonsFile('Stonehenge Total.jpg', 'Stefan Kühn', 'CC BY-SA 3.0') }
  ],
  Germany: [
    { name: 'Reichstag', city: 'Berlim', countryCode: 'DE', wikidataId: 'Q151897', coordinates: [52.518611, 13.376111], media: commonsFile('Reichstagsgebäude von Westen.jpg', 'Jörg Braukmann', 'CC BY-SA 4.0') },
    { name: 'Catedral de Berlim', city: 'Berlim', countryCode: 'DE', wikidataId: 'Q154563', coordinates: [52.519167, 13.401111], media: commonsFile('Berliner Dom von Humboldt-Box.jpg', 'Thomas Wolf, www.foto-tw.de', 'CC BY-SA 3.0 de') },
    { name: 'East Side Gallery', city: 'Berlim', countryCode: 'DE', wikidataId: 'Q313746', coordinates: [52.503056, 13.444722], media: commonsFile('Berlin Wall6270.JPG', 'Freepenguin', 'CC BY-SA 3.0') },
    { name: 'Frauenkirche de Munique', city: 'Munique', countryCode: 'DE', wikidataId: 'Q167193', coordinates: [48.138579, 11.573616], media: commonsFile('Frauenkirche Munich - View from Peterskirche Tower.jpg', 'Diliff', 'CC BY 2.5') },
    { name: 'Palácio de Nymphenburg', city: 'Munique', countryCode: 'DE', wikidataId: 'Q131631', coordinates: [48.158056, 11.503611], media: commonsFile('Schloss Nymphenburg, Weitwinkelansicht.jpg', 'Burkhard Mücke', 'CC BY-SA 4.0') },
    { name: 'Castelo de Neuschwanstein', city: 'Schwangau', countryCode: 'DE', wikidataId: 'Q4152', coordinates: [47.557489, 10.749442], media: commonsFile('Neuschwanstein Castle 2024-02.jpg', 'Wilfredo Rodríguez (Wilfredor)', 'CC0') }
  ],
  Netherlands: [
    { name: 'Casa de Anne Frank', city: 'Amsterdã', countryCode: 'NL', wikidataId: 'Q165366', coordinates: [52.375147, 4.88404], media: commonsFile('Amsterdam (Paises Bajos) (15316045410).jpg', 'Jose A.', 'CC BY 2.0') },
    { name: 'Museu Van Gogh', city: 'Amsterdã', countryCode: 'NL', wikidataId: 'Q224124', coordinates: [52.358333, 4.881111], media: commonsFile('Van Gogh Museum.jpg', 'Warrox', 'CC BY 2.5') },
    { name: 'Palácio Real de Amsterdã', city: 'Amsterdã', countryCode: 'NL', wikidataId: 'Q1056152', coordinates: [52.373167, 4.891361], media: commonsFile('Palacio Real, Ámsterdam, Países Bajos, 2016-05-30, DD 07-09 HDR.jpg', 'Diego Delso', 'CC BY-SA 4.0') },
    { name: 'Estação Central de Amsterdã', city: 'Amsterdã', countryCode: 'NL', wikidataId: 'Q50719', coordinates: [52.37895, 4.90016], media: commonsFile('Estación Central, Ámsterdam, Países Bajos, 2016-05-30, DD 01-03 HDR.jpg', 'Diego Delso', 'CC BY-SA 4.0') },
    { name: 'Moinhos de Kinderdijk', city: 'Kinderdijk', countryCode: 'NL', wikidataId: 'Q740066', coordinates: [51.883333, 4.633333], media: commonsFile('KinderdijkMolens02.jpg', 'Lucas Hirschegger', 'CC BY-SA 3.0') },
    { name: 'Westerkerk', city: 'Amsterdã', countryCode: 'NL', wikidataId: 'Q1130722', coordinates: [52.3745, 4.8839], media: commonsFile('Amsterdam (NL), Westerkerk -- 2015 -- 7186.jpg', 'Dietmar Rabich', 'CC BY-SA 4.0') }
  ],
  Greece: [
    { name: 'Templo de Zeus Olímpico', city: 'Atenas', countryCode: 'GR', wikidataId: 'Q1123019', coordinates: [37.969372, 23.733078], media: commonsFile('Temple of Olympian Zeus Athens Greece 1.jpg', 'Ava Βabili', 'CC BY-SA 4.0') },
    { name: 'Museu da Acrópole', city: 'Atenas', countryCode: 'GR', wikidataId: 'Q421084', coordinates: [37.968417, 23.728472], media: commonsFile('View of the Acropolis Museum from the Acropolis in Athens.jpg', 'Yair-haklai', 'CC BY-SA 4.0') },
    { name: 'Estádio Panatenaico', city: 'Atenas', countryCode: 'GR', wikidataId: 'Q208811', coordinates: [37.968333, 23.741111], media: commonsFile('GR-athen-panathinaiko-stadion.jpg', 'Bgabel', 'CC BY-SA 3.0') },
    { name: 'Oia', city: 'Santorini', countryCode: 'GR', wikidataId: 'Q1655349', coordinates: [36.46234, 25.375694], media: commonsFile('Greece Santorini Oia Coast by day.JPG', 'Meersan', 'CC BY-SA 3.0') },
    { name: 'Fira', city: 'Santorini', countryCode: 'GR', wikidataId: 'Q617169', coordinates: [36.42, 25.431667], media: commonsFile('12063 - Santorin - Fira de nuit.jpeg', 'Manuco', 'CC BY-SA 3.0') },
    { name: 'Sítio arqueológico de Akrotiri', city: 'Santorini', countryCode: 'GR', wikidataId: 'Q421232', coordinates: [36.35136, 25.40356], media: commonsFile('Akrotiri minoan town.jpg', 'unknown minoan artist', 'Public domain') },
    { name: 'Mosteiros de Meteora', city: 'Meteora', countryCode: 'GR', wikidataId: 'Q3125051', coordinates: [39.7125, 21.626667], media: commonsFile('Mystic land METEORA.jpg', 'Ioannis Ioannidis', 'CC BY-SA 4.0') }
  ],
  Egypt: [
    { name: 'Grande Esfinge de Gizé', city: 'Gizé', countryCode: 'EG', wikidataId: 'Q130958', coordinates: [29.97527, 31.13768], media: commonsFile('Great Sphinx of Giza May 2015.JPG', 'MusikAnimal', 'CC BY-SA 3.0') },
    { name: 'Museu Egípcio', city: 'Cairo', countryCode: 'EG', wikidataId: 'Q201219', coordinates: [30.047778, 31.233333], media: commonsFile('1897 bis 1902 wurde das Ägyptische Museum in Kairo gebaut. 04.jpg', 'Holger Uwe Schmitt', 'CC BY-SA 4.0') },
    { name: 'Mesquita Al-Azhar', city: 'Cairo', countryCode: 'EG', wikidataId: 'Q312342', coordinates: [30.045726, 31.262696], media: commonsFile('Cairo - Islamic district - Al Azhar Mosque and University.JPG', 'Daniel Mayer', 'CC BY-SA 4.0') },
    { name: 'Templo de Karnak', city: 'Luxor', countryCode: 'EG', wikidataId: 'Q522862', coordinates: [25.718333, 32.658333], media: commonsFile('Luxor, Egypt, Karnak.jpg', 'Vyacheslav Argenberg', 'CC BY 4.0') },
    { name: 'Templo de Luxor', city: 'Luxor', countryCode: 'EG', wikidataId: 'Q319841', coordinates: [25.7, 32.639167], media: commonsFile('Pylons and obelisk Luxor temple.JPG', 'Ad Meskens', 'CC BY-SA 3.0') },
    { name: 'Vale dos Reis', city: 'Luxor', countryCode: 'EG', wikidataId: 'Q133423', coordinates: [25.74025, 32.602358], media: commonsFile('Luxor, Tal der Könige (1995, 860x605).jpg', 'Peter J. Bubenik', 'CC BY-SA 2.0') }
  ],
  'United Arab Emirates': [
    { name: 'Burj Al Arab', city: 'Dubai', countryCode: 'AE', wikidataId: 'Q62939', coordinates: [25.141389, 55.185278], media: commonsFile('Burj Al Arab and Jumeirah Beach (9601659067).jpg', 'Yacine Hary', 'CC BY 2.0') },
    { name: 'Dubai Frame', city: 'Dubai', countryCode: 'AE', wikidataId: 'Q20386392', coordinates: [25.23553, 55.30032], media: commonsFile('DONIS Dubai Frame Nighttime.jpg', 'Sachimo', 'CC BY-SA 4.0') },
    { name: 'Palm Jumeirah', city: 'Dubai', countryCode: 'AE', wikidataId: 'Q277294', coordinates: [25.117222, 55.134444], media: commonsFile('Artificial Archipelagos, Dubai, United Arab Emirates ISS022-E-024940 lrg (cropped).jpg', 'Member of the Expedition 22 crew.', 'Public domain') },
    { name: 'Museu do Futuro', city: 'Dubai', countryCode: 'AE', wikidataId: 'Q22948398', coordinates: [25.21912, 55.2821], media: commonsFile('Museum of the Future.jpg', 'Александр Сигачёв', 'CC BY-SA 4.0') },
    { name: 'Grande Mesquita Sheikh Zayed', city: 'Abu Dhabi', countryCode: 'AE', wikidataId: 'Q695604', coordinates: [24.412, 54.474], media: commonsFile('Sheikh Zayed Mosque Silhouette.jpg', 'PotatoWitch', 'CC BY-SA 4.0') },
    { name: 'Louvre Abu Dhabi', city: 'Abu Dhabi', countryCode: 'AE', wikidataId: 'Q3176133', coordinates: [24.533, 54.40001], media: commonsFile('LouvreAD tree.jpg', 'Boubloub', 'CC BY-SA 4.0') },
    { name: 'Qasr Al Watan', city: 'Abu Dhabi', countryCode: 'AE', wikidataId: 'Q61973220', coordinates: [24.462251, 54.305509], media: commonsFile('Qasr Al Watan 13.jpg', 'EditQ', 'CC0') }
  ],
  Japan: [
    { name: 'Templo Sensō-ji', city: 'Tóquio', countryCode: 'JP', wikidataId: 'Q615183', coordinates: [35.714556, 139.796639], media: commonsFile('Sensoji 2023.jpg', 'Akonnchiroll', 'CC0') },
    { name: 'Tokyo Skytree', city: 'Tóquio', countryCode: 'JP', wikidataId: 'Q57965', coordinates: [35.710056, 139.810722], media: commonsFile('Tokyo Skytree 2023.jpg', 'Akonnchiroll', 'CC0') },
    { name: 'Santuário Meiji', city: 'Tóquio', countryCode: 'JP', wikidataId: 'Q287165', coordinates: [35.676111, 139.699167], media: commonsFile('Courtyard of Meiji Shrine 20190717.jpg', 'Tokuzo in Edomura', 'CC BY-SA 4.0') },
    { name: 'Fushimi Inari-taisha', city: 'Kyoto', countryCode: 'JP', wikidataId: 'Q714828', coordinates: [34.967202, 135.773386], media: commonsFile('Fushimiinari-taisha, naihaiden-1.jpg', 'Saigen Jiro', 'CC0') },
    { name: 'Kinkaku-ji (Pavilhão Dourado)', city: 'Kyoto', countryCode: 'JP', wikidataId: 'Q270983', coordinates: [35.0395, 135.7285], media: commonsFile('Water reflection of Kinkaku-ji Temple a sunny day, Kyoto, Japan.jpg', 'Basile Morin', 'CC BY-SA 4.0') },
    { name: 'Kiyomizu-dera', city: 'Kyoto', countryCode: 'JP', wikidataId: 'Q221716', coordinates: [34.994831, 135.785003], media: commonsFile('Kiyomizu-dera, Kyoto, November 2016 -02.jpg', 'Martin Falbisoner', 'CC BY-SA 4.0') },
    { name: 'Castelo de Osaka', city: 'Osaka', countryCode: 'JP', wikidataId: 'Q321242', coordinates: [34.687222, 135.525833], media: commonsFile('Osaka Castle 02bs3200.jpg', '663highland', 'CC BY 2.5') },
    { name: 'Dōtonbori', city: 'Osaka', countryCode: 'JP', wikidataId: 'Q964876', coordinates: [34.668611, 135.501389], media: commonsFile('力を合わせよう日本 2014 大阪 (12206068196).jpg', 'Kang-min Liu', 'CC BY 2.0') }
  ]
});
