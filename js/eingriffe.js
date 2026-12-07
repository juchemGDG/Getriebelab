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
  const KURZ = { 'greift': 'greift', 'zu-eng': 'klemmt', 'zu-weit': 'greift kaum', 'modul': 'Modul passt nicht' };

  const rad = (m, t) => { const a = M.achseVon(m, t); return { x: a.x, y: a.y, m: t.modul, z: t.z }; };

  /* Alle Berührungen: Rad–Rad (gleiche Ebene, verschiedene Achsen) und Rad–fremde Welle */
  ed.eingriffe = function (m = ed.modell) {
    const raeder = m.teile.filter(t => t.typ === 'stirnrad');
    const liste = [];
    for (let i = 0; i < raeder.length; i++) {
      for (let j = i + 1; j < raeder.length; j++) {
        const t1 = raeder[i], t2 = raeder[j];
        if (t1.achse === t2.achse || t1.ebene !== t2.ebene) continue;
        const e = G.eingriff(rad(m, t1), rad(m, t2));
        if (e.art !== 'keiner') liste.push(Object.assign(e, { a: t1.id, b: t2.id }));
      }
      const r = rad(m, raeder[i]);
      for (const achse of m.achsen) {
        if (achse.id !== raeder[i].achse && G.stoesstAnAchse(r, achse)) {
          liste.push({ art: 'achse', a: raeder[i].id, b: achse.id, punkt: { x: achse.x, y: achse.y } });
        }
      }
    }
    return liste;
  };

  /* Drehlage: ineinandergreifende Räder so drehen, dass Zahn in Lücke steht */
  function richteAus() {
    const m = ed.modell;
    const nachbarn = new Map();
    for (const e of ed.eingriffe(m)) {
      if (e.art !== 'greift') continue;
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
          ed.phasen.set(n, G.phaseImEingriff(ed.phasen.get(id), t1.z, a1, a2, t2.z));
          fertig.add(n);
          warteschlange.push(n);
        }
      }
    }
  }

  /* Markierungen: grüner Ring = greift, roter Punkt mit „!“ = Problem */
  let letzterStand = new Map();
  function zeigeAn() {
    const f = F(), liste = ed.eingriffe();
    for (const e of liste) {
      const g = f.el('g', { class: 'eingriff eingriff-' + e.art, transform: `translate(${e.punkt.x} ${e.punkt.y})` }, f.oben);
      if (e.art === 'greift') {
        f.el('circle', { r: f.px(4), fill: 'none', stroke: '#16a34a', 'stroke-width': f.px(2) }, g);
      } else {
        f.el('circle', { r: f.px(8), fill: '#dc2626', stroke: '#fff', 'stroke-width': f.px(1.5) }, g);
        f.el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: '#fff',
          'font-size': f.px(11), 'font-weight': 'bold', 'font-family': 'Helvetica, Arial, sans-serif' }, g).textContent = '!';
        f.el('title', {}, g).textContent = TEXT[e.art](e.a, e.b);
      }
    }
    // Statuszeile nur bei Änderungen (nicht bei jedem Zoomen)
    const stand = new Map(liste.map(e => [e.a + '|' + e.b, e.art]));
    const neu = liste.filter(e => letzterStand.get(e.a + '|' + e.b) !== e.art);
    letzterStand = stand;
    if (neu.length) {
      const wichtig = neu.find(e => e.art !== 'greift') || neu[0];
      ed.status(TEXT[wichtig.art](wichtig.a, wichtig.b), wichtig.art === 'greift' ? 4000 : 8000);
    }
  }

  /* Einrasten beim Ziehen: Achse auf den Abstand (d1 + d2) / 2 zu passenden Rädern ziehen */
  ed.fang = function (achse, x, y) {
    const m = ed.modell, f = F();
    const eigene = M.teileAuf(m, achse.id).filter(t => t.typ === 'stirnrad');
    const kreise = [];
    for (const t of eigene) {
      for (const o of m.teile) {
        if (o.typ !== 'stirnrad' || o.achse === achse.id || o.ebene !== t.ebene || o.modul !== t.modul) continue;
        const a = M.achseVon(m, o);
        kreise.push({ x: a.x, y: a.y, r: G.achsabstand(G.teilkreis(t.modul, t.z), G.teilkreis(o.modul, o.z)) });
      }
    }
    return G.fangeAufKreise({ x, y }, kreise, Math.max(1, f.px(10)));
  };

  /* Liste für die Werte-Leiste: mit welchen Rädern berührt sich dieses Rad? */
  ed.eingriffeVon = function (id) {
    return ed.eingriffe().filter(e => e.art !== 'achse' && (e.a === id || e.b === id))
      .map(e => `${e.a === id ? e.b : e.a} ${KURZ[e.art]}`);
  };

  ed.vorZeichnen.push(richteAus);
  ed.nachZeichnen.push(zeigeAn);
})();
