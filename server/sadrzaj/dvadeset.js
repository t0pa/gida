// Opšte znanje za „20 u 2“: za igrača koji nije upisao temu, i kad Claude ne može napisati pitanja.
const opsta = [
  ['Koji je glavni grad Francuske?', 'Pariz'], ['Koliko nogu ima pauk?', 'Osam'], ['Koja je planeta najbliža Suncu?', 'Merkur'], ['Koji je najveći okean na svijetu?', 'Tihi okean'],
  ['Koliko minuta ima jedan sat?', '60'], ['Koji je hemijski simbol za vodu?', 'H2O'], ['Ko je naslikao Mona Lizu?', 'Leonardo da Vinči'], ['U kojem gradu je Koloseum?', 'Rim'],
  ['Koja je najveća životinja na svijetu?', 'Plavi kit'], ['Koliko igrača jednog fudbalskog tima počinje utakmicu?', '11'], ['Koji je glavni grad Njemačke?', 'Berlin'], ['Koje godine je počeo Prvi svjetski rat?', '1914.'],
  ['Kako se zove mladunče krave?', 'Tele'], ['Koliko boja obično brojimo u dugi?', 'Sedam'], ['Koji je glavni grad Japana?', 'Tokio'], ['Koja rijeka teče ispod Starog mosta u Mostaru?', 'Neretva'],
  ['Ko je napisao „Romea i Juliju“?', 'Vilijam Šekspir'], ['Koji organ pumpa krv kroz tijelo?', 'Srce'], ['Koliko polja ima šahovska tabla?', '64'], ['Koje godine su održane Zimske olimpijske igre u Sarajevu?', '1984.'],
  ['Koji je hemijski simbol za zlato?', 'Au'], ['U kojoj državi su piramide u Gizi?', 'Egipat'], ['Koja je planeta poznata po velikim prstenovima?', 'Saturn'], ['Koji je glavni grad Mađarske?', 'Budimpešta'],
  ['Koji je glavni grad Italije?', 'Rim'], ['Ko je napisao roman „Na Drini ćuprija“?', 'Ivo Andrić'], ['Koja životinja je poznata kao kralj životinja?', 'Lav'], ['Koliko dana ima prestupna godina?', '366'],
  ['Koji je glavni grad Španije?', 'Madrid'], ['Koji gas biljke uzimaju iz zraka za fotosintezu?', 'Ugljen-dioksid'], ['Kako se zove prirodni satelit Zemlje?', 'Mjesec'], ['Koji je najviši vrh svijeta iznad mora?', 'Mont Everest'],
  ['Koliko žica ima obična violina?', 'Četiri'], ['Od kojeg voća se pravi šljivovica?', 'Od šljive'], ['Koji je glavni grad Turske?', 'Ankara'], ['Koliko strana ima trougao?', 'Tri'],
  ['Ko je prvi čovjek koji je kročio na Mjesec?', 'Nil Armstrong'], ['Koji brod je potonuo 1912. nakon udara u ledeni brijeg?', 'Titanik'], ['U kojem gradu je Ajfelov toranj?', 'Pariz'], ['Koje godine je pao Berlinski zid?', '1989.'],
  ['Koja je najduža kost u ljudskom tijelu?', 'Butna kost'], ['Koji je glavni grad Austrije?', 'Beč'], ['Koliko stepeni ima pun krug?', '360'], ['Kako se zove strah od pauka?', 'Arahnofobija'],
  ['Koliko karata ima standardni špil bez džokera?', '52'], ['Koja ptica je najveća na svijetu?', 'Noj'], ['Koji je glavni grad Rusije?', 'Moskva'], ['Koji metal je tečan na sobnoj temperaturi i bio je u starim toplomjerima?', 'Živa'],
  ['U kojem gradu je 1914. ubijen Franc Ferdinand?', 'Sarajevo'], ['Koliko je sedam puta osam?', '56'], ['Kako se zove Betmenov pomoćnik u crveno-zelenom kostimu?', 'Robin'], ['Koja zemlja ima oblik čizme?', 'Italija'],
  ['Koji je glavni grad Kanade?', 'Otava'], ['Ko je razvio teoriju relativnosti?', 'Albert Ajnštajn'], ['Koliko srca ima hobotnica?', 'Tri'], ['Koja je najveća planeta Sunčevog sistema?', 'Jupiter'],
  ['Kako se zove Aladinov čarobni predmet iz kojeg izlazi duh?', 'Lampa'], ['Koliko igrača jednog košarkaškog tima je na terenu?', 'Pet'], ['Koji je glavni grad Australije?', 'Kanbera'], ['Koliko zuba obično ima odrasla osoba, sa umnjacima?', '32'],
].map(([pitanje, odgovor]) => ({ pitanje, odgovor }));
export const pitanja = { porodicno: opsta, odrasli: opsta };
