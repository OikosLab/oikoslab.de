{
  // Flug- und Mietwagensuche: baut aus der Auswahl Links; Live-Preise holt sie erst nach einem Klick bei Ryanair
  const $ = id => document.getElementById('fl-' + id);
  const felder = ['ab', 'hin', 'rueck'].map($);
  const ZIEL = 'CFU';
  const [ab, hin, rueck] = felder;
  let lauf = 0;
  const tag = s => s.split('-').reverse().join('.');
  const zeigen = () => {
    const h = hin.value, r = rueck.value, naechte = Math.round((Date.parse(r) - Date.parse(h)) / 864e5);
    const ok = naechte > 0;
    lauf++; // Auswahl geändert: geladene Preise gelten nicht mehr
    $('tabelle').hidden = true; $('stand').textContent = ''; $('laden').disabled = !ok;
    $('links').hidden = $('auto').hidden = $('autotext').hidden = !ok;
    if (!ok) { $('text').textContent = 'Bitte beide Tage wählen, der Rückflug muss nach dem Hinflug liegen.'; return; }
    $('text').textContent = `${ab.options[ab.selectedIndex].text} nach Korfu, ${tag(h)} bis ${tag(r)}, ${naechte} ${naechte === 1 ? 'Nacht' : 'Nächte'}`;
    const kurz = s => s.slice(2).replaceAll('-', '');
    $('google').href = 'https://www.google.com/travel/flights?hl=de&curr=EUR&q=' + encodeURIComponent(`Flights from ${ab.value} to ${ZIEL} on ${h} through ${r}`);
    $('sky').href = `https://www.skyscanner.de/transport/fluge/${ab.value.toLowerCase()}/${ZIEL.toLowerCase()}/${kurz(h)}/${kurz(r)}/`;
    $('kayak').href = `https://www.kayak.de/flights/${ab.value}-${ZIEL}/${h}/${r}?sort=price_a`;
    $('autotext').textContent = `Flughafen Korfu, ${tag(h)} bis ${tag(r)}`;
    $('auto').href = `https://www.kayak.de/cars/${ZIEL}/${h}/${r}?sort=price_a`;
  };
  const RYANAIR = { NRN: 'Weeze', CGN: 'Köln/Bonn', FMO: 'Münster/Osnabrück', NUE: 'Nürnberg', BER: 'Berlin' };
  const euro = n => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  // Günstigster Flug einer Strecke am gewählten Tag, null wenn an dem Tag keiner geht
  const flugAm = async (von, nach, tag) => {
    const r = await fetch(`https://www.ryanair.com/api/farfnd/v4/oneWayFares/${von}/${nach}/cheapestPerDay?outboundMonthOfDate=${tag.slice(0, 7)}-01&currency=EUR`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const f = (await r.json()).outbound.fares.find(f => f.day === tag && f.price && !f.soldOut && !f.unavailable && f.price.currencyCode === 'EUR');
    return f ? { tag, ab: f.departureDate.slice(11, 16), an: f.arrivalDate.slice(11, 16), preis: Number(f.price.value) } : null;
  };
  const laden = async () => {
    const meiner = ++lauf, z = ZIEL, h = hin.value, r = rueck.value;
    const wunsch = Math.round((Date.parse(r) - Date.parse(h)) / 864e5);
    $('laden').disabled = true; $('tabelle').hidden = true; $('stand').textContent = 'Preise werden geladen …';
    const funde = await Promise.allSettled(Object.keys(RYANAIR).map(async c => {
      const [x, y] = await Promise.all([flugAm(c, z, h), flugAm(z, c, r)]);
      // Fehlt eine Richtung, den einzelnen Flug zeigen: Er lässt sich mit einer anderen Airline kombinieren
      return x || y ? [{ c, x, y, n: x && y ? wunsch : 0, summe: (x?.preis || 0) + (y?.preis || 0) }] : [];
    }));
    if (meiner !== lauf) return;
    $('laden').disabled = false;
    const fehlt = Object.values(RYANAIR).filter((_, i) => funde[i].status === 'rejected');
    const beste = funde.flatMap(f => f.value || []).sort((p, q) => !p.n - !q.n || p.summe - q.summe);
    const uhr = new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
    const luecke = fehlt.length ? ` Nicht abrufbar: ${fehlt.join(', ')}.` : '';
    if (!beste.length) {
      $('stand').textContent = fehlt.length === funde.length ? 'Ryanair antwortet gerade nicht. Bitte später noch einmal versuchen oder die Links oben nutzen.' : 'An diesen Tagen fliegt Ryanair ab keinem der fünf Flughäfen direkt.' + luecke;
      return;
    }
    const el = (name, text, klasse) => { const e = document.createElement(name); e.textContent = text; if (klasse) e.className = klasse; return e; };
    const zelle = (oben, unten) => { const td = document.createElement('td'); td.append(oben, el('small', unten)); return td; };
    const datum = s => new Date(s + 'T00:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
    $('tabelle').tBodies[0].replaceChildren(...beste.map(k => {
      const tr = document.createElement('tr'), a = el('a', euro(k.summe));
      a.href = 'https://www.ryanair.com/de/de/trip/flights/select?' + new URLSearchParams({ adults: 1, teens: 0, children: 0, infants: 0, dateOut: (k.x || k.y).tag, dateIn: k.n ? k.y.tag : '', isConnectedFlight: false, isReturn: !!k.n, discount: 0, originIata: k.x ? k.c : z, destinationIata: k.x ? z : k.c });
      a.rel = 'noopener noreferrer';
      const flug = f => f ? zelle(datum(f.tag), `${f.ab}–${f.an}`) : zelle('–', 'kein Flug');
      tr.append(zelle(RYANAIR[k.c], k.n ? `${k.n} ${k.n === 1 ? 'Nacht' : 'Nächte'}` : ''), flug(k.x), flug(k.y), zelle(a, k.n ? `${euro(k.x.preis)} + ${euro(k.y.preis)}` : k.x ? 'nur Hinflug' : 'nur Rückflug'));
      return tr;
    }));
    $('tabelle').hidden = false;
    $('stand').textContent = `Stand ${uhr}, günstigster Preis für eine Person ohne Aufgabegepäck.${beste.some(k => k.y) ? '' : ` Am ${tag(r)} fliegt Ryanair nicht zurück, andere Airlines findest du über die Links oben.`}${luecke}`;
  };
  $('laden').addEventListener('click', laden);
  $('live').hidden = false; // ohne Skript bleibt der Bereich weg
  for (const f of felder) f.addEventListener('input', zeigen);
  zeigen(); // Browser stellen beim Neuladen frühere Eingaben wieder her
}
