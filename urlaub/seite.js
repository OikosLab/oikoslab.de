{
  // Vergleichsbalken: Werte aus den Inseraten (Stand 16.12.2026)
  const werte = [
    { name: 'Gesamtpreis', k: 4934, m: 6191, f: v => v.toLocaleString('de-DE') + ' €' },
    { name: 'Pro Kopf', k: 380, m: 476, f: v => 'ca. ' + v + ' €' },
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

  const knopf = document.getElementById('kopieren');
  const meldung = document.getElementById('meldung');
  knopf.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById('text').textContent);
      meldung.textContent = 'Kopiert';
    } catch {
      meldung.textContent = 'Bitte den Text oben markieren und kopieren';
    }
  });
}
