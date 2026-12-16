{
  // Vergleichsbalken: Werte aus den Inseraten (Stand 16.12.2026)
  const werte = [
    { name: 'Gesamt', k: 13174, m: 12154, f: v => v.toLocaleString('de-DE') + ' €' },
    { name: 'Pro Kopf', k: 1013, m: 935, f: v => 'ca. ' + v.toLocaleString('de-DE') + ' €' },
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
