# oikoslab.de

Öffentliche Website von „Oikos Jarvis“ (GitHub Pages aus `main`): Startseite `/`, Datenschutzerklärung `/datenschutz/` und die Urlaubsübersicht `/urlaub/`.

- Statisches HTML und CSS, ohne Cookies, Tracker, Fremd-Skripte oder Fremd-Schriften. Skript der Startseite: `netz.js` zeichnet den Hintergrund; es liest, speichert und sendet nichts.
- Dieses Repository ist öffentlich: keine Geheimnisse, Adressen aus dem Heimnetz oder privaten Angaben.
- Die Adressen stehen im Google-Cloud-Projekt, in der Play Console und im Partner Center: nicht umbenennen.
- Ändert sich, was Apps oder Jarvis mit Daten tun, wird die Datenschutzerklärung samt „Stand“ angepasst.
- `/urlaub/` ist eine private Übersicht für die Familiengruppe (gebuchtes Haus auf Korfu, Oktober 2027). Sie ist nicht verlinkt, hat `noindex` und ein eigenes Skript `urlaub/seite.js` (Flug- und Mietwagensuche mit Links zu Google Flüge, Skyscanner, Kayak, billiger-mietwagen.de und Check24; es speichert nichts). Ausnahme von der Regel oben, auf Wunsch des Nutzers (2026-12-26): Erst nach Klick auf „Live-Preise laden“ fragt der Browser Preise direkt bei `www.ryanair.com` ab (in der CSP nur dafür freigegeben, inoffizielle Schnittstelle, kann ausfallen); das steht auch in der Datenschutzerklärung. Ausnahme von der Regel oben: Reisedaten und Gruppengröße stehen darin, auf Wunsch des Nutzers (2026-12-16), ohne Namen. `urlaub/index.html` bindet `stil.css` und `seite.js` mit `?v=JJJJMMTTnn` ein: Bei jeder Änderung an CSS oder JS beide Nummern gleich hochzählen, sonst zeigen Browser bis zu 10 Minuten die neue Seite mit der alten Datei (GitHub Pages speichert 10 Minuten zwischen).
