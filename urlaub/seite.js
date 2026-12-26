{
  // Vergleichsbalken: Werte aus den Inseraten (Stand 16.12.2026)
  const werte = [
    { name: 'Gesamt', k: 12815, m: 11810, f: v => v.toLocaleString('de-DE') + ' €' },
    { name: 'Pro Kopf', k: 986, m: 908, f: v => 'ca. ' + v.toLocaleString('de-DE') + ' €' },
    { name: 'Anreise', k: 255, m: 230, f: (v, o) => o === 'k' ? 'ca. 4 Std. 15 Min.' : 'ca. 3 Std. 50 Min.' },
    { name: 'Schlafzimmer', k: 10, m: 8, f: v => v },
    { name: 'Bäder', k: 8, m: 7, f: v => v },
    { name: 'Bewertung', k: 93, m: 97, f: (v, o) => o === 'k' ? '4,65 / 5' : '9,7 / 10' }
  ];
  const box = document.getElementById('balken');
  box.innerHTML = werte.map(w => {
    const max = Math.max(w.k, w.m);
    const b = (o, ort) => `<div class="bar ${o}"><i data-w="${(w[o] / max * 55).toFixed(1)}"></i>${ort} ${w.f(w[o], o)}</div>`;
    return `<div class="zeile"><span class="name">${w.name}</span>${b('k', 'Korfu')}${b('m', 'Mallorca')}</div>`;
  }).join('');
  // Breite per CSSOM setzen, weil die CSP keine Inline-Styles erlaubt
  for (const i of box.querySelectorAll('i[data-w]')) i.style.width = i.dataset.w + '%';
}

{
  // Flugsuche: baut aus der Auswahl Links; Live-Preise holt sie erst nach einem Klick bei Ryanair
  const $ = id => document.getElementById('fl-' + id);
  const felder = ['ziel', 'ab', 'hin', 'rueck'].map($);
  const [ziel, ab, hin, rueck] = felder;
  let lauf = 0;
  const tag = s => s.split('-').reverse().join('.');
  const zeigen = () => {
    const h = hin.value, r = rueck.value, naechte = Math.round((Date.parse(r) - Date.parse(h)) / 864e5);
    const ok = naechte > 0;
    lauf++; // Auswahl geändert: geladene Preise gelten nicht mehr
    $('tabelle').hidden = true; $('stand').textContent = ''; $('laden').disabled = !ok;
    $('links').hidden = !ok;
    if (!ok) { $('text').textContent = 'Bitte beide Tage wählen, der Rückflug muss nach dem Hinflug liegen.'; return; }
    const name = s => s.options[s.selectedIndex].text;
    $('text').textContent = `${name(ab)} nach ${name(ziel)}, ${tag(h)} bis ${tag(r)}, ${naechte} ${naechte === 1 ? 'Nacht' : 'Nächte'}`;
    const kurz = s => s.slice(2).replaceAll('-', '');
    $('google').href = 'https://www.google.com/travel/flights?hl=de&curr=EUR&q=' + encodeURIComponent(`Flights from ${ab.value} to ${ziel.value} on ${h} through ${r}`);
    $('sky').href = `https://www.skyscanner.de/transport/fluge/${ab.value.toLowerCase()}/${ziel.value.toLowerCase()}/${kurz(h)}/${kurz(r)}/`;
    $('kayak').href = `https://www.kayak.de/flights/${ab.value}-${ziel.value}/${h}/${r}?sort=price_a`;
  };
  const RYANAIR = { NRN: 'Weeze', CGN: 'Köln/Bonn', FMO: 'Münster/Osnabrück' };
  const plus = (s, n) => new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10); // rechnet durchgehend in UTC
  const euro = n => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  // Günstigster Flug je Tag für eine Strecke, 4 Tage vor bis 4 Tage nach dem Wunschtag
  const tage = async (von, nach, wunsch) => {
    const a = plus(wunsch, -4), b = plus(wunsch, 4);
    const monate = [...new Set([a, b].map(s => s.slice(0, 7)))];
    const teile = await Promise.all(monate.map(async m => {
      const r = await fetch(`https://www.ryanair.com/api/farfnd/v4/oneWayFares/${von}/${nach}/cheapestPerDay?outboundMonthOfDate=${m}-01&currency=EUR`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return (await r.json()).outbound.fares;
    }));
    return teile.flat().filter(f => f.price && !f.soldOut && !f.unavailable && f.price.currencyCode === 'EUR' && f.day >= a && f.day <= b)
      .map(f => ({ tag: f.day, ab: f.departureDate.slice(11, 16), an: f.arrivalDate.slice(11, 16), preis: Number(f.price.value) }));
  };
  const laden = async () => {
    const meiner = ++lauf, z = ziel.value, h = hin.value, r = rueck.value;
    const wunsch = Math.round((Date.parse(r) - Date.parse(h)) / 864e5);
    $('laden').disabled = true; $('tabelle').hidden = true; $('stand').textContent = 'Preise werden geladen …';
    const funde = await Promise.allSettled(Object.keys(RYANAIR).map(async c => {
      const [hi, zu] = await Promise.all([tage(c, z, h), tage(z, c, r)]);
      return hi.flatMap(x => zu.map(y => ({ c, x, y, n: Math.round((Date.parse(y.tag) - Date.parse(x.tag)) / 864e5), summe: x.preis + y.preis })))
        .filter(k => k.n > 0 && Math.abs(k.n - wunsch) <= 2);
    }));
    if (meiner !== lauf) return;
    $('laden').disabled = false;
    const fehlt = Object.values(RYANAIR).filter((_, i) => funde[i].status === 'rejected');
    const beste = funde.flatMap(f => f.value || []).sort((p, q) => p.summe - q.summe).slice(0, 8);
    const uhr = new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
    const luecke = fehlt.length ? ` Nicht abrufbar: ${fehlt.join(', ')}.` : '';
    if (!beste.length) {
      $('stand').textContent = fehlt.length === 3 ? 'Ryanair antwortet gerade nicht. Bitte später noch einmal versuchen oder die Links oben nutzen.' : 'Keine passenden Ryanair-Flüge an diesen Tagen.' + luecke;
      return;
    }
    const el = (name, text, klasse) => { const e = document.createElement(name); e.textContent = text; if (klasse) e.className = klasse; return e; };
    const zelle = (oben, unten) => { const td = document.createElement('td'); td.append(oben, el('small', unten)); return td; };
    const datum = s => new Date(s + 'T00:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
    $('tabelle').tBodies[0].replaceChildren(...beste.map(k => {
      const tr = document.createElement('tr'), a = el('a', euro(k.summe));
      a.href = 'https://www.ryanair.com/de/de/trip/flights/select?' + new URLSearchParams({ adults: 1, teens: 0, children: 0, infants: 0, dateOut: k.x.tag, dateIn: k.y.tag, isConnectedFlight: false, isReturn: true, discount: 0, originIata: k.c, destinationIata: z });
      a.rel = 'noopener noreferrer';
      tr.append(zelle(RYANAIR[k.c], `${k.n} ${k.n === 1 ? 'Nacht' : 'Nächte'}`), zelle(datum(k.x.tag), `${k.x.ab}–${k.x.an}`), zelle(datum(k.y.tag), `${k.y.ab}–${k.y.an}`), zelle(a, `${euro(k.x.preis)} + ${euro(k.y.preis)}`));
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
