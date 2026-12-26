{
  // Flugsuche: baut aus der Auswahl Links; Live-Preise holt sie erst nach einem Klick bei Ryanair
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
    $('links').hidden = !ok;
    if (!ok) { $('text').textContent = 'Bitte beide Tage wählen, der Rückflug muss nach dem Hinflug liegen.'; return; }
    $('text').textContent = `${ab.options[ab.selectedIndex].text} nach Korfu, ${tag(h)} bis ${tag(r)}, ${naechte} ${naechte === 1 ? 'Nacht' : 'Nächte'}`;
    const kurz = s => s.slice(2).replaceAll('-', '');
    $('google').href = 'https://www.google.com/travel/flights?hl=de&curr=EUR&q=' + encodeURIComponent(`Flights from ${ab.value} to ${ZIEL} on ${h} through ${r}`);
    $('sky').href = `https://www.skyscanner.de/transport/fluge/${ab.value.toLowerCase()}/${ZIEL.toLowerCase()}/${kurz(h)}/${kurz(r)}/`;
    $('kayak').href = `https://www.kayak.de/flights/${ab.value}-${ZIEL}/${h}/${r}?sort=price_a`;
  };
  const RYANAIR = { NRN: 'Weeze', CGN: 'Köln/Bonn', FMO: 'Münster/Osnabrück', NUE: 'Nürnberg', BER: 'Berlin' };
  const plus = (s, n) => new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10); // rechnet durchgehend in UTC
  const euro = n => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  // Günstigster Flug je Tag für eine Strecke: nur Samstag und Sonntag, 4 Tage vor bis 4 Tage nach dem Wunschtag
  const tage = async (von, nach, wunsch) => {
    const erlaubt = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(n => plus(wunsch, n)).filter(s => [0, 6].includes(new Date(s).getUTCDay()));
    const monate = [...new Set(erlaubt.map(s => s.slice(0, 7)))];
    const teile = await Promise.all(monate.map(async m => {
      const r = await fetch(`https://www.ryanair.com/api/farfnd/v4/oneWayFares/${von}/${nach}/cheapestPerDay?outboundMonthOfDate=${m}-01&currency=EUR`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return (await r.json()).outbound.fares;
    }));
    return teile.flat().filter(f => f.price && !f.soldOut && !f.unavailable && f.price.currencyCode === 'EUR' && erlaubt.includes(f.day))
      .map(f => ({ tag: f.day, ab: f.departureDate.slice(11, 16), an: f.arrivalDate.slice(11, 16), preis: Number(f.price.value) }));
  };
  const laden = async () => {
    const meiner = ++lauf, z = ZIEL, h = hin.value, r = rueck.value;
    const wunsch = Math.round((Date.parse(r) - Date.parse(h)) / 864e5);
    $('laden').disabled = true; $('tabelle').hidden = true; $('stand').textContent = 'Preise werden geladen …';
    const funde = await Promise.allSettled(Object.keys(RYANAIR).map(async c => {
      const [hi, zu] = await Promise.all([tage(c, z, h), tage(z, c, r)]);
      const paare = hi.flatMap(x => zu.map(y => ({ c, x, y, n: Math.round((Date.parse(y.tag) - Date.parse(x.tag)) / 864e5), summe: x.preis + y.preis })))
        .filter(k => k.n > 0 && Math.abs(k.n - wunsch) <= 2);
      // Kein passendes Paar: einzelne Flüge zeigen, die sich mit einer anderen Airline kombinieren lassen
      return paare.length ? paare : [...hi.map(x => ({ c, x, summe: x.preis })), ...zu.map(y => ({ c, y, summe: y.preis }))];
    }));
    if (meiner !== lauf) return;
    $('laden').disabled = false;
    const fehlt = Object.values(RYANAIR).filter((_, i) => funde[i].status === 'rejected');
    const beste = funde.flatMap(f => f.value || []).sort((p, q) => !p.n - !q.n || p.summe - q.summe).slice(0, 12);
    const uhr = new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
    const luecke = fehlt.length ? ` Nicht abrufbar: ${fehlt.join(', ')}.` : '';
    if (!beste.length) {
      $('stand').textContent = fehlt.length === funde.length ? 'Ryanair antwortet gerade nicht. Bitte später noch einmal versuchen oder die Links oben nutzen.' : 'Keine Ryanair-Direktflüge samstags oder sonntags um diese Tage.' + luecke;
      return;
    }
    const el = (name, text, klasse) => { const e = document.createElement(name); e.textContent = text; if (klasse) e.className = klasse; return e; };
    const zelle = (oben, unten) => { const td = document.createElement('td'); td.append(oben, el('small', unten)); return td; };
    const datum = s => new Date(s + 'T00:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
    $('tabelle').tBodies[0].replaceChildren(...beste.map(k => {
      const tr = document.createElement('tr'), a = el('a', euro(k.summe));
      a.href = 'https://www.ryanair.com/de/de/trip/flights/select?' + new URLSearchParams({ adults: 1, teens: 0, children: 0, infants: 0, dateOut: (k.x || k.y).tag, dateIn: k.n ? k.y.tag : '', isConnectedFlight: false, isReturn: !!k.n, discount: 0, originIata: k.x ? k.c : z, destinationIata: k.x ? z : k.c });
      a.rel = 'noopener noreferrer';
      const flug = f => f ? zelle(datum(f.tag), `${f.ab}–${f.an}`) : zelle('–', 'kein Flug Sa/So');
      tr.append(zelle(RYANAIR[k.c], k.n ? `${k.n} ${k.n === 1 ? 'Nacht' : 'Nächte'}` : ''), flug(k.x), flug(k.y), zelle(a, k.n ? `${euro(k.x.preis)} + ${euro(k.y.preis)}` : k.x ? 'nur Hinflug' : 'nur Rückflug'));
      return tr;
    }));
    $('tabelle').hidden = false;
    $('stand').textContent = `Stand ${uhr}, günstigster Preis für eine Person ohne Aufgabegepäck.${luecke}`;
  };
  $('laden').addEventListener('click', laden);
  $('live').hidden = false; // ohne Skript bleibt der Bereich weg
  for (const f of felder) f.addEventListener('input', zeigen);
  zeigen(); // Browser stellen beim Neuladen frühere Eingaben wieder her
}
