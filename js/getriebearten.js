/* GetriebeLab – Fenster „Getriebearten“: je Getriebeart eine Seite mit Skizze, Funktion,
   Übersetzungsverhältnis und einem Hinweis, wie man es im Lab selbst nachprüft.
   Erklärt wird das Prinzip – die Lösungen der Arbeitsblätter stehen hier nicht. */
'use strict';

(function () {
  const G = GL.geometrie;
  const $ = id => document.getElementById(id);

  /* ─── Bausteine für die Skizzen (SVG-Text, Maße in mm) ─── */
  const FARBE = { an: '#3b82f6', ab: '#f59e0b', drei: '#10b981', rand: '#1e293b' };

  const rad = (x, y, m, z, farbe, winkel = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${winkel})"><path d="${G.zahnradPfad(m, z)}" fill="${farbe}" fill-opacity="0.85" stroke="${FARBE.rand}" stroke-width="0.4"/>` +
    `<circle r="1.6" fill="#fff" stroke="${FARBE.rand}" stroke-width="0.4"/></g>`;
  const kreis = (x, y, r, farbe, extra = '') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${farbe}" fill-opacity="0.85" stroke="${FARBE.rand}" stroke-width="0.4" ${extra}/>` +
    `<circle cx="${x}" cy="${y}" r="1.6" fill="#fff" stroke="${FARBE.rand}" stroke-width="0.4"/>`;
  const text = (x, y, t, anker = 'middle', farbe = '#0f172a') =>
    `<text x="${x}" y="${y}" text-anchor="${anker}" font-size="4.2" fill="${farbe}" stroke="#fff" stroke-width="1.2" paint-order="stroke" font-family="Helvetica, Arial, sans-serif">${t}</text>`;
  /* Drehpfeil auf einem Kreisbogen um (x, y): s = 1 im Uhrzeigersinn, −1 dagegen */
  function drehpfeil(x, y, r, s, start = -150) {
    const w1 = start * Math.PI / 180, w2 = (start + s * 70) * Math.PI / 180;
    const p1 = [x + r * Math.cos(w1), y + r * Math.sin(w1)], p2 = [x + r * Math.cos(w2), y + r * Math.sin(w2)];
    const t = [-Math.sin(w2) * s, Math.cos(w2) * s], n = [Math.cos(w2), Math.sin(w2)], l = 2.6, b = 1.5;
    const spitze = `${p2[0] + t[0] * l} ${p2[1] + t[1] * l} ${p2[0] + n[0] * b} ${p2[1] + n[1] * b} ${p2[0] - n[0] * b} ${p2[1] - n[1] * b}`;
    return `<path d="M ${p1[0]} ${p1[1]} A ${r} ${r} 0 0 ${s > 0 ? 1 : 0} ${p2[0]} ${p2[1]}" fill="none" stroke="#dc2626" stroke-width="0.8"/>` +
      `<polygon points="${spitze}" fill="#dc2626"/>`;
  }
  const gerader = (x1, y1, x2, y2) => {
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    return `<line x1="${x1}" y1="${y1}" x2="${x2 - ux * 2}" y2="${y2 - uy * 2}" stroke="#dc2626" stroke-width="0.8"/>` +
      `<polygon points="${x2} ${y2} ${x2 - ux * 2.8 - uy * 1.5} ${y2 - uy * 2.8 + ux * 1.5} ${x2 - ux * 2.8 + uy * 1.5} ${y2 - uy * 2.8 - ux * 1.5}" fill="#dc2626"/>`;
  };
  /* äußere Tangenten zweier Kreise (offener Riemen) */
  function riemen(x1, r1, x2, r2, y, stil) {
    const d = x2 - x1, a = Math.asin((r2 - r1) / d);   // Neigung der Tangenten (Normalen nach oben/unten links)
    const o1 = [x1 - r1 * Math.sin(a), y - r1 * Math.cos(a)], o2 = [x2 - r2 * Math.sin(a), y - r2 * Math.cos(a)];
    const u1 = [x1 - r1 * Math.sin(a), y + r1 * Math.cos(a)], u2 = [x2 - r2 * Math.sin(a), y + r2 * Math.cos(a)];
    return `<path d="M ${o1} L ${o2} A ${r2} ${r2} 0 1 1 ${u2} L ${u1} A ${r1} ${r1} 0 0 1 ${o1} Z" fill="none" stroke="#1e293b" stroke-width="${stil === 'kette' ? 1.6 : 1.2}" ${stil === 'kette' ? 'stroke-dasharray="1.2 0.8"' : ''}/>`;
  }
  const svg = (breite, hoehe, inhalt) => `<svg class="arten-skizze" viewBox="0 0 ${breite} ${hoehe}" role="img">${inhalt}</svg>`;
  const bruch = (oben, unten) => `<span class="bruch"><span>${oben}</span><span>${unten}</span></span>`;
  const formel = inhalt => `<div class="arten-formel">${inhalt}</div>`;

  /* ─── Seiten ─── */
  const SEITEN = [
    {
      id: 'stirnrad', titel: 'Stirnradgetriebe',
      skizze: () => svg(110, 60, rad(32, 32, 1, 20, FARBE.an, 9) + rad(62, 32, 1, 40, FARBE.ab) + drehpfeil(32, 32, 14, 1)
        + drehpfeil(62, 32, 24, -1, -40) + text(32, 52, 'Antrieb z₁') + text(80, 58, 'Abtrieb z₂')),
      html: () => `
        <p>Zwei außenverzahnte Räder greifen ineinander. Die Achsen liegen <b>parallel</b>.
          Das Abtriebsrad dreht sich <b>andersherum</b> als das Antriebsrad.</p>
        <h4>Übersetzungsverhältnis</h4>
        ${formel(`i = ${bruch('n<sub>an</sub>', 'n<sub>ab</sub>')} = ${bruch('z<sub>ab</sub>', 'z<sub>an</sub>')} = ${bruch('d<sub>ab</sub>', 'd<sub>an</sub>')}`)}
        <p>Treibt ein kleines Rad ein großes an, wird die Drehzahl kleiner (i &gt; 1, <b>Übersetzung ins Langsame</b>) –
          dafür wird das Drehmoment größer. Andersherum geht es ins Schnelle (i &lt; 1).</p>
        <p><b>Mehrere Stufen</b> hintereinander: Die einzelnen Übersetzungen werden multipliziert,
          i<sub>ges</sub> = i<sub>1</sub> · i<sub>2</sub> · … Ein <b>Zwischenrad</b> ändert nur den Drehsinn, nicht die Übersetzung.</p>
        <h4>Im Lab ausprobieren</h4>
        <p>Drehzahlmesser auf Antrieb und Abtrieb setzen und die beiden Anzeigen vergleichen.
          Zähne zählen geht auch: Ansicht ▾ → Zähnezahl.</p>`,
    },
    {
      id: 'schnecke', titel: 'Schneckengetriebe',
      skizze: () => {
        let gang = '';
        for (let x = 22; x <= 82; x += 3.14) gang += `<line x1="${x}" y1="45" x2="${x + 2}" y2="55" stroke="#1e293b" stroke-width="0.5"/>`;
        return svg(110, 64, rad(52, 30, 1, 30, FARBE.ab, 6) + `<rect x="8" y="49" width="94" height="2" fill="#cbd5e1" stroke="#334155" stroke-width="0.3"/>`
          + `<rect x="20" y="45" width="64" height="10" rx="2" fill="${FARBE.an}" fill-opacity="0.85" stroke="${FARBE.rand}" stroke-width="0.4"/>` + gang
          + drehpfeil(52, 30, 7, -1)
          + text(10, 60, 'Schnecke (Antrieb)', 'start') + text(71, 10, 'Schneckenrad z', 'start'));
      },
      html: () => `
        <p>Die <b>Schnecke</b> ist eine Welle mit einem schraubenförmigen Gewinde. Sie treibt das <b>Schneckenrad</b> an.
          Die Achsen <b>kreuzen sich</b> im rechten Winkel, liegen aber nicht in derselben Ebene.</p>
        <h4>Übersetzungsverhältnis</h4>
        ${formel(`i = ${bruch('n<sub>Schnecke</sub>', 'n<sub>Rad</sub>')} = ${bruch('z<sub>Rad</sub>', 'g')}`)}
        <p>g ist die Zahl der <b>Gänge</b> der Schnecke (meist 1). Bei einer eingängigen Schnecke rückt das Rad
          bei jeder Umdrehung der Schnecke nur um <b>einen</b> Zahn weiter – so entstehen in einer einzigen Stufe
          sehr große Übersetzungen ins Langsame.</p>
        <p><b>Selbsthemmung:</b> Das Rad kann die Schnecke meist nicht antreiben. Eine Last bleibt deshalb stehen,
          auch wenn der Motor aus ist. Der Preis dafür ist viel Reibung – der Wirkungsgrad ist klein.</p>
        <h4>Im Lab ausprobieren</h4>
        <p>Umdrehungszähler auf Schnecke und Rad. Danach die Kurbel auf das Rad umsetzen – was passiert?</p>`,
    },
    {
      id: 'kegelrad', titel: 'Kegelradgetriebe',
      skizze: () => svg(110, 64, rad(40, 32, 1, 30, FARBE.an)
        + `<rect x="58" y="30.5" width="46" height="3" fill="#cbd5e1" stroke="#334155" stroke-width="0.3"/>`
        + `<path d="M 55 20 L 61 23 L 61 41 L 55 44 Z" fill="${FARBE.ab}" fill-opacity="0.85" stroke="${FARBE.rand}" stroke-width="0.4"/>`
        + drehpfeil(40, 32, 20, 1) + text(40, 60, 'von vorne: z₁') + text(82, 26, 'von der Seite: z₂')),
      html: () => `
        <p>Die Räder sind kegelförmig. Damit lässt sich eine Drehung <b>um die Ecke</b> leiten:
          Die Achsen <b>schneiden sich</b>, meist im rechten Winkel. Im Lab sieht man ein Rad von vorne
          und das andere von der Seite – seine Achse liegt in der Bildebene.</p>
        <h4>Übersetzungsverhältnis</h4>
        ${formel(`i = ${bruch('n<sub>an</sub>', 'n<sub>ab</sub>')} = ${bruch('z<sub>ab</sub>', 'z<sub>an</sub>')}`)}
        <p>Greifen zwei Kegelräder von gegenüberliegenden Seiten in ein drittes, drehen sie sich gleich schnell,
          aber <b>gegenläufig</b> (so ist es z.B. im Ausgleichsgetriebe eines Autos).</p>
        <h4>Im Lab ausprobieren</h4>
        <p>Ein Kegelrad auf eine normale Achse, das zweite auf eine „Achse in der Bildebene“ durch die Radmitte.
          Drehzahlmesser auf beide Achsen.</p>`,
    },
    {
      id: 'zahnstange', titel: 'Zahnstangengetriebe',
      skizze: () => {
        let z = '';
        for (let x = 8.12; x < 104; x += Math.PI * 2) z += `<path d="M ${x} 46 L ${x + 1.2} 42 L ${x + 2.6} 42 L ${x + 3.8} 46" fill="none" stroke="${FARBE.rand}" stroke-width="0.4"/>`;
        return svg(110, 64, rad(54, 29, 2, 15, FARBE.an, 6) + `<rect x="4" y="46" width="102" height="7" fill="${FARBE.ab}" fill-opacity="0.85" stroke="${FARBE.rand}" stroke-width="0.4"/>`
          + z + drehpfeil(54, 29, 11, 1) + gerader(70, 59, 90, 59) + text(54, 8, 'Ritzel d') + text(20, 60, 'Zahnstange', 'middle'));
      },
      html: () => `
        <p>Ein Zahnrad (das <b>Ritzel</b>) greift in eine gerade verzahnte Stange. Aus einer <b>Drehung</b> wird
          eine <b>Längsbewegung</b> – und umgekehrt (z.B. Lenkung, Bohrmaschinenständer).</p>
        <h4>Weg je Umdrehung</h4>
        ${formel(`s = π · d = π · m · z`)}
        <p>Bei einer Umdrehung des Ritzels rollt sein Teilkreis einmal auf der Stange ab. Die Stange bewegt sich
          also um den Umfang des Teilkreises. Für die Geschwindigkeit gilt entsprechend v = π · d · n.</p>
        <h4>Im Lab ausprobieren</h4>
        <p>Umdrehungszähler auf die Ritzelachse, den Weg der Stange liest du unter „Messwerte“ ab.
          Die rote Marke zeigt die Startlage.</p>`,
    },
    {
      id: 'riemen', titel: 'Riemengetriebe',
      skizze: () => svg(110, 60, riemen(26, 9, 78, 18, 30) + kreis(26, 30, 9, FARBE.an) + kreis(78, 30, 18, FARBE.ab)
        + drehpfeil(26, 30, 5, 1, 150) + drehpfeil(78, 30, 12, 1, 150) + text(26, 52, 'd₁') + text(78, 56, 'd₂')),
      html: () => `
        <p>Ein Riemen läuft über zwei <b>Riemenscheiben</b>. So lassen sich auch <b>große Achsabstände</b> überbrücken.
          Beim offenen Riemen drehen beide Scheiben <b>in dieselbe Richtung</b>, beim gekreuzten Riemen gegeneinander.</p>
        <h4>Übersetzungsverhältnis</h4>
        ${formel(`i = ${bruch('n<sub>an</sub>', 'n<sub>ab</sub>')} = ${bruch('d<sub>ab</sub>', 'd<sub>an</sub>')}`)}
        <p>Der Riemen überträgt die Kraft durch <b>Reibung</b>. Ist die Kraft zu groß, rutscht er durch – das heißt
          <b>Schlupf</b>. Je straffer der Riemen gespannt ist, desto mehr Kraft kann er übertragen.
          Schlupf schützt das Getriebe aber auch vor Überlastung.</p>
        <h4>Im Lab ausprobieren</h4>
        <p>Zwei Riemenscheiben setzen, Karte „Riemen“ antippen und beide Scheiben anklicken. Dann den Abtrieb
          mit einem Gewicht immer stärker belasten.</p>`,
    },
    {
      id: 'kette', titel: 'Kettengetriebe',
      skizze: () => svg(110, 60, riemen(26, 9, 78, 18, 30, 'kette') + rad(26, 30, 0.9, 20, FARBE.an) + rad(78, 30, 0.9, 40, FARBE.ab)
        + drehpfeil(26, 30, 5, 1, 150) + drehpfeil(78, 30, 12, 1, 150) + text(26, 52, 'z₁') + text(78, 56, 'z₂')),
      html: () => `
        <p>Eine Kette läuft über zwei <b>Kettenräder</b> – wie beim Fahrrad. Beide Räder drehen sich in dieselbe Richtung.
          Die Kettenglieder greifen in die Zähne, deshalb gibt es <b>keinen Schlupf</b>.</p>
        <h4>Übersetzungsverhältnis</h4>
        ${formel(`i = ${bruch('n<sub>an</sub>', 'n<sub>ab</sub>')} = ${bruch('z<sub>ab</sub>', 'z<sub>an</sub>')}`)}
        <h4>Im Lab ausprobieren</h4>
        <p>Zwei Kettenräder setzen, Karte „Kette“ antippen und beide Räder anklicken. Vergleiche mit einem Riemen
          unter derselben Last.</p>`,
    },
    {
      id: 'reibrad', titel: 'Reibradgetriebe',
      skizze: () => svg(110, 60, `<circle cx="38" cy="30" r="12" fill="#1f2937"/>` + kreis(38, 30, 10.5, FARBE.an)
        + `<circle cx="72" cy="30" r="22" fill="#1f2937"/>` + kreis(72, 30, 20.5, FARBE.ab)
        + drehpfeil(38, 30, 6, 1) + drehpfeil(72, 30, 14, -1, -40) + text(38, 50, 'd₁') + text(72, 58, 'd₂')),
      html: () => `
        <p>Zwei Räder mit Gummireifen werden aneinandergedrückt. Die Drehung wird durch <b>Reibung</b> übertragen.
          Wie beim Stirnrad drehen sich die Räder <b>gegeneinander</b>.</p>
        <h4>Übersetzungsverhältnis</h4>
        ${formel(`i = ${bruch('n<sub>an</sub>', 'n<sub>ab</sub>')} = ${bruch('d<sub>ab</sub>', 'd<sub>an</sub>')}`)}
        <p>Bei zu großer Kraft rutschen die Räder durch (<b>Schlupf</b>). Reibradgetriebe sind einfach und leise,
          übertragen aber nur kleine Kräfte.</p>
        <h4>Im Lab ausprobieren</h4>
        <p>Zwei Reibräder nebeneinanderziehen – sie rasten ein, sobald sie sich berühren.</p>`,
    },
    {
      id: 'planet', titel: 'Planetengetriebe',
      skizze: () => {
        let pl = '', arme = '';
        for (let k = 0; k < 3; k++) {
          const w = (k * 120 - 90) * Math.PI / 180, x = 55 + 15 * Math.cos(w), y = 32 + 15 * Math.sin(w);
          pl += rad(x, y, 1, 10, FARBE.drei, 18);
          arme += `<line x1="55" y1="32" x2="${x}" y2="${y}" stroke="#334155" stroke-width="3.2" stroke-linecap="round"/><line x1="55" y1="32" x2="${x}" y2="${y}" stroke="#cbd5e1" stroke-width="2.2" stroke-linecap="round"/>`;
        }
        return svg(110, 64, `<g transform="translate(55 32)"><path d="${G.hohlradPfad(1, 40)}" fill-rule="evenodd" fill="${FARBE.ab}" fill-opacity="0.85" stroke="${FARBE.rand}" stroke-width="0.4"/></g>`
          + rad(55, 32, 1, 20, FARBE.an, 9) + pl + arme + `<circle cx="55" cy="32" r="2.6" fill="#cbd5e1" stroke="#334155" stroke-width="0.5"/>`
          + text(55, 63, 'Hohlrad (orange)') + text(6, 8, 'Sonne (blau)', 'start') + text(104, 8, 'Planeten (grün) auf dem Steg', 'end'));
      },
      html: () => `
        <p>In der Mitte sitzt das <b>Sonnenrad</b>, außen das innenverzahnte <b>Hohlrad</b>. Dazwischen laufen
          die <b>Planetenräder</b>. Sie sitzen auf dem <b>Steg</b> (Planetenträger) und wandern mit ihm um die Sonne.
          Sonne, Steg und Hohlrad drehen sich um <b>dieselbe Achse</b> – das macht das Getriebe sehr kompakt.</p>
        <p>Das Getriebe hat drei Glieder: Eines wird <b>festgehalten</b>, eines <b>angetrieben</b>, am dritten wird
          <b>abgenommen</b>. Ohne festes Glied läuft es nicht eindeutig.</p>
        <h4>Grundgleichung (Willis-Gleichung)</h4>
        ${formel(`z<sub>S</sub> · n<sub>S</sub> + z<sub>H</sub> · n<sub>H</sub> = (z<sub>S</sub> + z<sub>H</sub>) · n<sub>Steg</sub>`)}
        <p>Drehzahlen mit Vorzeichen: Gleicher Drehsinn = gleiches Vorzeichen.</p>
        <h4>Häufigster Fall: Hohlrad fest</h4>
        ${formel(`n<sub>H</sub> = 0 &nbsp;⇒&nbsp; i = ${bruch('n<sub>S</sub>', 'n<sub>Steg</sub>')} = 1 + ${bruch('z<sub>H</sub>', 'z<sub>S</sub>')}`)}
        <p>Die Sonne treibt, der Steg läuft langsamer <b>in derselben Richtung</b>. Hält man stattdessen den Steg fest,
          arbeitet das Getriebe wie ein einfaches Stirnradgetriebe mit Zwischenrad.</p>
        <h4>Im Lab ausprobieren</h4>
        <p>Hohlrad setzen, Sonne und Steg in die Mitte ziehen, dann Stirnräder als Planeten auf den Steg.
          Ein Glied mit dem Feststeller festhalten und Drehzahlmesser auf die beiden anderen.</p>`,
    },
    {
      id: 'seil', titel: 'Seiltrommel und Schnur',
      skizze: () => svg(110, 64, kreis(40, 20, 12, FARBE.an) + `<line x1="52" y1="20" x2="52" y2="46" stroke="#1e293b" stroke-width="0.6"/>`
        + `<rect x="46" y="46" width="12" height="12" rx="1" fill="#64748b" stroke="#1e293b" stroke-width="0.4"/>`
        + `<line x1="40" y1="20" x2="52" y2="20" stroke="#0f172a" stroke-width="0.5"/>` + text(46, 25, 'r')
        + drehpfeil(40, 20, 7, -1, -30) + gerader(66, 54, 66, 40) + text(70, 48, 'F, s', 'start') + text(52, 63, 'Gewicht')),
      html: () => `
        <p>Auf einer Trommel (oder direkt auf der Welle) wird ein Seil aufgewickelt. Aus der Drehung wird ein
          <b>Heben</b> – wie bei einer Seilwinde. Umgekehrt kann man mit einem Faden auf der Welle und einem
          Kraftmesser das <b>Drehmoment</b> einer Welle messen (<b>Schnurmethode</b>).</p>
        <h4>Weg und Kraft</h4>
        ${formel(`s = 2 · π · r · (Zahl der Umdrehungen) &nbsp;&nbsp;&nbsp; M = F · r`)}
        <p>Je kleiner der Radius r, desto größer die Kraft F, die das gleiche Drehmoment am Seil erzeugt –
          aber desto langsamer hebt sich das Gewicht.</p>
        <h4>Im Lab ausprobieren</h4>
        <p>„Schnur auf der Welle“ auf die Abtriebsachse ziehen und die Kraft am Kraftmesser ablesen.
          Den Radius des Fadens findest du unter „Werte“.</p>`,
    },
  ];

  /* ─── Fenster ─── */
  let aktuell = SEITEN[0].id;
  function zeige(id) {
    const s = SEITEN.find(x => x.id === id) || SEITEN[0];
    aktuell = s.id;
    for (const b of document.querySelectorAll('#arten-nav button')) b.classList.toggle('aktiv', b.dataset.seite === s.id);
    const inhalt = $('arten-inhalt');
    inhalt.innerHTML = `<h3>${s.titel}</h3>${s.skizze()}${s.html()}`;
    inhalt.scrollTop = 0;
  }

  function baue() {
    const nav = $('arten-nav');
    for (const s of SEITEN) {
      const b = document.createElement('button');
      b.textContent = s.titel;
      b.dataset.seite = s.id;
      b.addEventListener('click', () => zeige(s.id));
      nav.appendChild(b);
    }
    const modal = $('arten-modal');
    const zu = () => { modal.style.display = 'none'; };
    $('btn-arten').disabled = false;
    $('btn-arten').title = 'Getriebearten mit Erklärung und Übersetzungsverhältnis';
    $('btn-arten').addEventListener('click', () => {
      $('menubar').classList.remove('open');
      zeige(aktuell);
      modal.style.display = 'flex';
    });
    $('arten-close').addEventListener('click', zu);
    modal.addEventListener('click', e => { if (e.target === modal) zu(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') zu(); });
  }

  document.addEventListener('DOMContentLoaded', baue);
  GL.getriebearten = { SEITEN, zeige };
})();
