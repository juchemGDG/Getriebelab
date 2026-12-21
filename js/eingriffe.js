/* GetriebeLab – Eingriffe der Stirnräder prüfen, anzeigen und beim Ziehen einrasten.
   Zwei Räder greifen nur ineinander, wenn sie in derselben Ebene liegen, gleiche Moduln haben
   und der Achsabstand (d1 + d2) / 2 beträgt. Probleme stehen in der Statuszeile und als rote
   Markierung auf der Fläche. Die Lösung (Soll-Abstand) wird nicht angezeigt. */
'use strict';

(function () {
  const G = GL.geometrie, M = GL.modell;
  const ed = GL.editor;
  const F = () => GL.flaeche;

  const TEXT = {
    'greift': (a, b) => `${a} und ${b} greifen ineinander.`,
    'zu-eng': (a, b) => `${a} und ${b} klemmen – die Achsen stehen zu nah beieinander.`,
    'zu-weit': (a, b) => `${a} und ${b} greifen kaum – die Achsen stehen zu weit auseinander.`,
    'modul': (a, b) => `${a} und ${b} passen nicht zusammen – die Zähne sind verschieden groß (Modul).`,
    'achse': (a, b) => `${a} stößt an die Welle von Achse ${b}.`,
  };
  const KURZ = { 'greift': 'greift', 'zu-eng': 'klemmt', 'zu-weit': 'greift kaum', 'modul': 'Modul passt nicht', 'versetzt': 'nicht einbaubar' };
  const REIB = { 'greift': (a, b) => `${a} und ${b} berühren sich.`, 'zu-eng': (a, b) => `${a} und ${b} sind zu fest aneinandergedrückt – sie klemmen.` };
  // Hohlrad: das Rad läuft innen – zu weit außen klemmt es, zu weit innen greift es kaum
  const INNEN = { 'zu-eng': (a, b) => `${a} und ${b} klemmen – ${b} sitzt zu weit außen im Hohlrad.`,
    'zu-weit': (a, b) => `${a} und ${b} greifen kaum – ${b} sitzt zu weit innen im Hohlrad.`,
    // Planetenrad an einer Stelle, an der es nicht einbaubar ist (Prüfung in js/kern/kinematik.js)
    'versetzt': (a, b) => `${b} lässt sich hier nicht einbauen – greift es in die Sonne, treffen seine Zähne `
      + `nicht in die Lücken von ${a}. Verschiebe ${b} ein Stück entlang des Hohlrads.` };
  const text = e => (e.paar === 'reibrad' ? REIB : (e.paar === 'hohlrad' && INNEN[e.art]) ? INNEN : TEXT)[e.art] || TEXT[e.art];

  /* Alle Berührungen (Rechnung im Kern, js/kern/kinematik.js) */
  ed.eingriffe = (m = ed.modell) => GL.kinematik.eingriffe(m);

  /* Drehlage: ineinandergreifende Räder so drehen, dass Zahn in Lücke steht */
  function richteAus() {
    const m = ed.modell;
    const nachbarn = new Map();
    for (const e of ed.eingriffe(m)) {
      if (e.art !== 'greift' || e.paar) continue;   // nur Stirnrad–Stirnrad
      for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) {
        if (!nachbarn.has(x)) nachbarn.set(x, []);
        nachbarn.get(x).push(y);
      }
    }
    const fertig = new Set();
    for (const t of m.teile) {
      if (t.typ !== 'stirnrad' || fertig.has(t.id)) continue;
      if (!ed.phasen.has(t.id)) ed.phasen.set(t.id, 0);
      fertig.add(t.id);
      const warteschlange = [t.id];
      while (warteschlange.length) {
        const id = warteschlange.shift(), t1 = M.finde(m, id), a1 = M.achseVon(m, t1);
        for (const n of nachbarn.get(id) || []) {
          if (fertig.has(n)) continue;
          const t2 = M.finde(m, n), a2 = M.achseVon(m, t2);
          // mit den tatsächlichen Winkeln rechnen (Grundlage + bisherige Drehung)
          const ist1 = ed.phasen.get(id) + ed.winkelVon(t1);
          const soll = G.phaseImEingriff(ist1, t1.z, ed.ort(a1), ed.ort(a2), t2.z);
          const ist2 = (ed.phasen.get(n) || 0) + ed.winkelVon(t2);
          ed.phasen.set(n, G.naechstePhase(soll, ist2, t2.z) - ed.winkelVon(t2));
          fertig.add(n);
          warteschlange.push(n);
        }
      }
    }
    if (ed.richteHohlraederAus && m.teile.some(t => t.typ === 'hohlrad')) ed.richteHohlraederAus();
  }

  /* Markierungen: grüner Ring = greift, roter Punkt mit „!“ = Problem */
  let letzterStand = new Map();
  function zeigeAn() {
    const f = F(), liste = ed.eingriffe();
    for (const e of liste) {
      const p = ed.ortEingriff ? ed.ortEingriff(e) : e.punkt;
      const g = f.el('g', { class: 'eingriff eingriff-' + e.art, transform: `translate(${p.x} ${p.y})` }, f.oben);
      if (e.art === 'greift') {
        f.el('circle', { r: f.px(4), fill: 'none', stroke: '#16a34a', 'stroke-width': f.px(2) }, g);
      } else {
        f.el('circle', { r: f.px(8), fill: '#dc2626', stroke: '#fff', 'stroke-width': f.px(1.5) }, g);
        f.el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: '#fff',
          'font-size': f.px(11), 'font-weight': 'bold', 'font-family': 'Helvetica, Arial, sans-serif' }, g).textContent = '!';
        f.el('title', {}, g).textContent = text(e)(e.a, e.b);
      }
    }
    // Statuszeile nur bei Änderungen (nicht bei jedem Zoomen)
    const stand = new Map(liste.map(e => [e.a + '|' + e.b, e.art]));
    const neu = liste.filter(e => letzterStand.get(e.a + '|' + e.b) !== e.art);
    letzterStand = stand;
    if (neu.length) {
      const wichtig = neu.find(e => e.art !== 'greift') || neu[0];
      ed.status(text(wichtig)(wichtig.a, wichtig.b), wichtig.art === 'greift' ? 4000 : 8000);
    }
  }

  /* Schnecke und Schneckenrad: Stellen, an denen die gezogene Achse einrastet
     (Rad mittig neben der Schnecke, Abstand (d_Schnecke + d_Rad) / 2, auf beiden Seiten) */
  function schneckenFang(m, achse) {
    const punkte = [];
    const paare = (schnecken, raeder) => {
      for (const s of schnecken) for (const r of raeder) {
        if (s.ebene !== r.ebene || s.modul !== r.modul) continue;
        const la = M.achseVon(m, s), ra = M.achseVon(m, r);
        if (!G.istLinie(la) || G.istLinie(ra)) continue;
        const a = G.achsabstand(G.schnecke.teilkreis(s.modul), G.teilkreis(r.modul, r.z));
        const l = G.linie(la);
        for (const seite of [-1, 1]) {
          if (la.id === achse.id) {
            // Linienachse wird gezogen: ihre Mitte so legen, dass das Rad passt
            punkte.push({ x: ra.x - l.u.x * (s.pos || 0) - seite * a * l.n.x, y: ra.y - l.u.y * (s.pos || 0) - seite * a * l.n.y });
          } else punkte.push(l.punkt(s.pos || 0, seite * a));
        }
      }
    };
    const eigene = M.teileAuf(m, achse.id);
    paare(eigene.filter(t => t.typ === 'schnecke'), m.teile.filter(t => t.typ === 'stirnrad' && t.achse !== achse.id));
    paare(m.teile.filter(t => t.typ === 'schnecke' && t.achse !== achse.id), eigene.filter(t => t.typ === 'stirnrad'));
    return punkte.concat(kegelFang(m, achse));
  }

  /* Kegelräder: Linienachse durch die Mitte des anderen Rades, Rad im Abstand r davon */
  function kegelFang(m, achse) {
    const punkte = [];
    for (const b of m.teile) {
      if (b.typ !== 'kegelrad') continue;
      const lb = M.achseVon(m, b);
      if (!G.istLinie(lb)) continue;
      for (const a of m.teile) {
        if (a.typ !== 'kegelrad' || a.ebene !== b.ebene || a.modul !== b.modul) continue;
        const pa = M.achseVon(m, a);
        if (G.istLinie(pa) || (lb.id !== achse.id && pa.id !== achse.id)) continue;
        const l = G.linie(lb), stelle = (b.pos || 0) + (b.seite || 1) * G.teilkreis(a.modul, a.z) / 2;
        if (lb.id === achse.id) punkte.push({ x: pa.x - l.u.x * stelle, y: pa.y - l.u.y * stelle });
        else punkte.push(l.punkt(stelle, 0));
      }
    }
    return punkte;
  }

  /* Zahnstange und Ritzel: Abstand Ritzelmitte – Teilgerade = r, auf der Zahnseite.
     Entlang der Stange bleibt die Lage frei (Ziel = gezogener Punkt, nur quer verschoben). */
  function zahnstangenFang(m, achse, x, y) {
    const punkte = [];
    for (const z of m.teile) {
      if (z.typ !== 'zahnstange') continue;
      const fa = M.achseVon(m, z), l = G.linie(fa), s = z.seite || -1;
      for (const r of m.teile) {
        if (r.typ !== 'stirnrad' || r.ebene !== z.ebene || r.modul !== z.modul) continue;
        const ra = M.achseVon(m, r);
        if (G.istLinie(ra) || (fa.id !== achse.id && ra.id !== achse.id)) continue;
        const soll = G.teilkreis(r.modul, r.z) / 2;
        const T = fa.id === achse.id ? { x, y } : fa, C = ra.id === achse.id ? { x, y } : ra;
        const dx = C.x - T.x, dy = C.y - T.y;
        const entlang = dx * l.u.x + dy * l.u.y - (z.pos || 0), quer = dx * l.n.x + dy * l.n.y;
        if (Math.abs(entlang) > z.laenge / 2) continue;
        const k = quer - s * soll;   // so weit liegt das Ritzel quer daneben
        punkte.push(fa.id === achse.id ? { x: x + k * l.n.x, y: y + k * l.n.y } : { x: x - k * l.n.x, y: y - k * l.n.y });
      }
    }
    return punkte;
  }

  /* Planetengetriebe: Sonne in die Mitte von Hohlrad oder Steg (und umgekehrt) */
  function mittenFang(m, achse) {
    if (G.istLinie(achse) || achse.steg) return [];
    const traeger = a => ed.istTraeger && ed.istTraeger(m, a);
    const eigenRad = M.teileAuf(m, achse.id).some(t => t.typ === 'stirnrad');
    const punkte = [];
    for (const a of m.achsen) {
      if (a.id === achse.id || G.istLinie(a) || a.steg) continue;
      if ((eigenRad && traeger(a)) || (traeger(achse) && (traeger(a) || M.teileAuf(m, a.id).some(t => t.typ === 'stirnrad')))) {
        punkte.push({ x: a.x, y: a.y });
      }
    }
    return punkte;
  }

  /* Rad auf eine andere Achse stecken: Mitte rastet auf der Achse ein */
  function achsenFang(m, achse) {
    if (!M.teileAuf(m, achse.id).length) return [];
    return m.achsen.filter(a => ed.gemeinsameWelle(m, achse, a)).map(a => ({ x: a.x, y: a.y }));
  }

  /* Einrasten beim Ziehen: Achse auf den Abstand (d1 + d2) / 2 zu passenden Rädern ziehen */
  ed.fang = function (achse, x, y) {
    const m = ed.modell, f = F();
    const weite = Math.max(1, f.px(10));
    const nah = schneckenFang(m, achse).concat(zahnstangenFang(m, achse, x, y), mittenFang(m, achse))
      .map(q => ({ q, d: Math.hypot(q.x - x, q.y - y) }))
      .filter(e => e.d <= 1.5 * weite)
      .concat(achsenFang(m, achse).map(q => ({ q, d: Math.hypot(q.x - x, q.y - y) })).filter(e => e.d <= Math.min(4, weite)))
      .sort((a, b) => a.d - b.d);
    if (nah.length) return nah[0].q;
    // Stirnräder auf (d1 + d2) / 2, Reibräder auf Berührung r1 + r2
    const eigene = M.teileAuf(m, achse.id).filter(t => t.typ === 'stirnrad' || t.typ === 'reibrad');
    const kreise = [];
    for (const t of eigene) {
      for (const o of m.teile) {
        if (o.typ !== t.typ || o.achse === achse.id || o.ebene !== t.ebene || (t.typ === 'stirnrad' && o.modul !== t.modul)) continue;
        const a = M.achseVon(m, o);
        if (G.istLinie(a)) continue;
        const r = t.typ === 'reibrad' ? (t.d + o.d) / 2 : G.achsabstand(G.teilkreis(t.modul, t.z), G.teilkreis(o.modul, o.z));
        kreise.push({ x: a.x, y: a.y, r });
      }
      // Planetenrad im Hohlrad: Abstand (d_Hohlrad − d_Rad) / 2
      if (t.typ !== 'stirnrad') continue;
      for (const h of m.teile) {
        if (h.typ !== 'hohlrad' || h.achse === achse.id || h.ebene !== t.ebene || h.modul !== t.modul) continue;
        const a = M.achseVon(m, h), r = (G.teilkreis(h.modul, h.z) - G.teilkreis(t.modul, t.z)) / 2;
        if (r > 0) kreise.push({ x: a.x, y: a.y, r });
      }
    }
    const q = G.fangeAufKreise({ x, y }, kreise, Math.max(1, f.px(10)));
    return planetenFang(m, achse, q || { x, y }, weite) || q;
  };

  /* Planetenrad: auf dem Kreis um die Steg-Mitte zur nächsten Stelle rücken, an der es einbaubar ist
     (nur, wenn diese näher als die Fangweite liegt) */
  function planetenFang(m, achse, p, weite) {
    const r = GL.kinematik.planetenRaster(m, achse);
    if (!r) return null;
    const dx = p.x - r.mitte.x, dy = p.y - r.mitte.y, abstand = Math.hypot(dx, dy);
    if (abstand < 1) return null;
    const w = Math.atan2(dy, dx), k = Math.round((w - r.bezug) / r.schritt), ziel = r.bezug + k * r.schritt;
    const q = { x: r.mitte.x + abstand * Math.cos(ziel), y: r.mitte.y + abstand * Math.sin(ziel) };
    return Math.hypot(q.x - p.x, q.y - p.y) <= weite ? { x: Math.round(q.x * 1000) / 1000, y: Math.round(q.y * 1000) / 1000 } : null;
  }

  /* Liste für die Werte-Leiste: mit welchen Rädern berührt sich dieses Rad? */
  ed.eingriffeVon = function (id) {
    return ed.eingriffe().filter(e => e.art !== 'achse' && (e.a === id || e.b === id))
      .map(e => `${e.a === id ? e.b : e.a} ${e.paar === 'reibrad' && e.art === 'greift' ? 'berührt' : KURZ[e.art]}`);
  };

  ed.vorZeichnen.push(richteAus);
  ed.nachZeichnen.push(zeigeAn);
})();
