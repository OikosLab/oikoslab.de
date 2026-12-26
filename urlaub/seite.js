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
  // Flugsuche: baut aus der Auswahl nur Links, die Seite selbst ruft nichts ab
  const $ = id => document.getElementById('fl-' + id);
  const felder = ['ziel', 'ab', 'hin', 'rueck'].map($);
  const [ziel, ab, hin, rueck] = felder;
  const tag = s => s.split('-').reverse().join('.');
  const zeigen = () => {
    const h = hin.value, r = rueck.value, naechte = Math.round((Date.parse(r) - Date.parse(h)) / 864e5);
    const ok = naechte > 0;
    $('links').hidden = !ok;
    if (!ok) { $('text').textContent = 'Bitte beide Tage wählen, der Rückflug muss nach dem Hinflug liegen.'; return; }
    const name = s => s.options[s.selectedIndex].text;
    $('text').textContent = `${name(ab)} nach ${name(ziel)}, ${tag(h)} bis ${tag(r)}, ${naechte} ${naechte === 1 ? 'Nacht' : 'Nächte'}`;
    const kurz = s => s.slice(2).replaceAll('-', '');
    $('google').href = 'https://www.google.com/travel/flights?hl=de&curr=EUR&q=' + encodeURIComponent(`Flights from ${ab.value} to ${ziel.value} on ${h} through ${r}`);
    $('sky').href = `https://www.skyscanner.de/transport/fluge/${ab.value.toLowerCase()}/${ziel.value.toLowerCase()}/${kurz(h)}/${kurz(r)}/`;
    $('kayak').href = `https://www.kayak.de/flights/${ab.value}-${ziel.value}/${h}/${r}?sort=price_a`;
  };
  for (const f of felder) f.addEventListener('input', zeigen);
  zeigen(); // Browser stellen beim Neuladen frühere Eingaben wieder her
}
