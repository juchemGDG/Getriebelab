/* GetriebeLab – Editor: Modell zeichnen, Teile setzen, markieren, verschieben, löschen.
   Jeder Bauteiltyp meldet sich über ed.typen[typ] = { zeichne, eigenschaften, setze } an. */
'use strict';

(function () {
  const M = GL.modell, Z = GL.zahlen, G = GL.geometrie;
  const F = () => GL.flaeche;
  const $ = id => document.getElementById(id);
  const ZIEH_SCHWELLE_PX = 4;

  const ed = {
    modell: M.neuesModell(),
    verlauf: new M.Verlauf(),
    auswahl: new Set(),
    typen: {},          // typ → { name, zeichne(teil, g, info), eigenschaften(teil, box, felder), setze(m, punkt, daten) → id, radius(teil) }
    vorZeichnen: [],    // Rückrufe vor jedem Zeichnen (z.B. Drehlage der Räder)
    nachZeichnen: [],   // Rückrufe nach jedem Zeichnen (z.B. Eingriffe anzeigen)
    nachTeilen: [],     // Rückrufe nach den Teilen, vor den Achsen (z.B. Riemen)
    nachNeu: [],        // Rückrufe nach „Neu“ (z.B. Dateiname zurücksetzen)
    fang: null,         // optional: (achse, x, y) → {x, y}; Fangen beim Ziehen (Eingriff)
    werkzeug: null,     // optional: { klick(id), ende() } – z.B. Abstand messen
    umsetzen: null,     // { id, x, y }: Zubehör, das gerade auf eine andere Achse gezogen wird
    // Was auf der Fläche beschriftet wird (Menü „Ansicht“, js/anzeige.js)
    drehwinkel: new Map(),   // achseId → bisher gedrehter Winkel (Simulation, js/simulation.js)
    anzeige: { namen: true, teilkreis: true, masse: true, kopfFuss: false, zaehne: false, modul: false },
  };

  /* Beschriftung mit weißem Rand (bleibt auf Rädern und Raster lesbar); Größe in Bildschirm-Pixeln */
  ed.text = function (eltern, x, y, inhalt, { groesse = 11, anker = 'middle', farbe = '#0f172a', fett = false } = {}) {
    const f = F();
    const t = f.el('text', {
      x, y, 'text-anchor': anker, 'dominant-baseline': 'central', fill: farbe,
      'font-size': f.px(groesse), 'font-weight': fett ? 'bold' : 'normal',
      'font-family': 'Helvetica, Arial, sans-serif', stroke: '#fff', 'stroke-width': f.px(3),
      'paint-order': 'stroke', 'stroke-linejoin': 'round', class: 'beschriftung',
    }, eltern);
    t.textContent = inhalt;
    return t;
  };

  const runde = v => Math.round(v * 2) / 2;   // Raster-Fang 0,5 mm
  const status = (text, ms) => typeof setzeStatus === 'function' && setzeStatus(text, ms);
  ed.status = status;

  /* Jede Änderung am Modell läuft hierüber: merken (Rückgängig), ändern, neu zeichnen */
  ed.aendere = function (fn, text) {
    ed.verlauf.merke(ed.modell);
    fn(ed.modell);
    ed.aktualisiere();
    if (text) status(text);
  };

  ed.aktualisiere = function () {
    for (const id of [...ed.auswahl]) if (!M.finde(ed.modell, id)) ed.auswahl.delete(id);
    zeichne();
    zeigeEigenschaften();
    $('btn-delete').disabled = ed.auswahl.size === 0;
    $('btn-undo').disabled = !ed.verlauf.kannZurueck;
    $('btn-redo').disabled = !ed.verlauf.kannVor;
    $('reibung-hinweis').hidden = ed.modell.reibung !== 'ideal';
  };

  /* ─── Zeichnen ─────────────────────────────────────────── */

  /* Zeichnen auf Linienachsen: Gruppe mit Koordinaten (entlang, quer) statt (x, y).
     Bei senkrechten Achsen wird gespiegelt (x ↔ y); Texte deshalb in der ungedrehten Gruppe mit p(). */
  function linienInfo(achse, g, pos) {
    const l = G.linie(achse);
    const lokal = F().el('g', { transform: achse.lage === 'v' ? 'matrix(0 1 1 0 0 0)' : '' }, g);
    return { linie: l, lage: achse.lage, lokal, pos,
      aussen: pos <= 0 ? -1 : 1,   // Richtung zum näheren Achsende
      p: (entlang, quer) => ({ x: l.u.x * entlang + l.n.x * quer, y: l.u.y * entlang + l.n.y * quer }) };
  }
  ed.linienInfo = linienInfo;

  /* Ort eines Teils auf der Fläche (auf Linienachsen an seiner Stelle pos) */
  ed.teilOrt = function (m, t) {
    const a = M.achseVon(m, t);
    if (!a) return null;
    return G.istLinie(a) ? G.linie(a).punkt(t.pos || 0) : ort(a);
  };
  // Planetenachsen laufen mit dem Steg um (js/teile/planet.js)
  const ort = a => (ed.ort ? ed.ort(a) : { x: a.x, y: a.y });

  /* Lagerart einer Achse: Farbe des Lagers (Holz braun, Gleitlager messingfarben) */
  const LAGER_FARBE = { holz: '#c08a4a', gleit: '#e0b54a' };
  const LAGER_WAHL = [['', 'ohne Verluste'], ['gleit', 'Gleitlager'], ['holz', 'in Holz gebohrt']];

  /* Führung einer Zahnstange: Schiene mit Endanschlägen und Startmarke */
  function zeichneFuehrung(a, g, lok, h) {
    const f = F();
    f.el('line', { x1: -h, y1: 0, x2: h, y2: 0, stroke: '#94a3b8', 'stroke-width': f.px(1.2),
      'stroke-dasharray': [6, 4].map(f.px).join(' ') }, lok);
    for (const s of [-1, 1]) {
      f.el('rect', { x: s * h - (s > 0 ? 2 : 0), y: -9, width: 2, height: 18, fill: '#64748b', stroke: '#334155', 'stroke-width': f.px(1) }, lok);
    }
    // Startmarke: hier stand die Mitte der Zahnstange beim Zurücksetzen
    const t = M.teileAuf(ed.modell, a.id).find(x => x.typ === 'zahnstange');
    if (t) {
      const x = t.pos || 0, s = -(t.seite || -1), y = s * (5.25 * t.modul + 1.5);
      f.el('path', { d: `M ${x} ${y} l -1.8 ${s * 3} h 3.6 Z`, fill: '#dc2626', 'pointer-events': 'none' }, lok);
    }
  }

  function zeichneLinienachse(a, eltern) {
    const f = F(), l = G.linie(a), h = l.h;
    const g = f.el('g', { 'data-id': a.id, class: 'achse linienachse' + (a.schub ? ' fuehrung' : ''), transform: `translate(${a.x} ${a.y})` }, eltern);
    const info = linienInfo(a, g, 0), lok = info.lokal;
    if (a.schub) {
      if (ed.auswahl.has(a.id)) {
        f.el('rect', { x: -h - f.px(5), y: -9 - f.px(5), width: 2 * h + f.px(10), height: 18 + f.px(10), rx: f.px(4),
          fill: 'none', stroke: '#2563eb', 'stroke-width': f.px(2) }, lok);
      }
      zeichneFuehrung(a, g, lok, h);
      const b = Math.max(3, f.px(12));
      f.el('rect', { x: -h, y: -b, width: 2 * h, height: 2 * b, fill: 'transparent' }, lok);
      return;
    }
    if (ed.auswahl.has(a.id)) {
      f.el('rect', { x: -h - f.px(5), y: -2 - f.px(5), width: 2 * h + f.px(10), height: 4 + f.px(10), rx: f.px(4),
        fill: 'none', stroke: '#2563eb', 'stroke-width': f.px(2) }, lok);
    }
    f.el('rect', { x: -h, y: -2, width: 2 * h, height: 4, rx: 0.8, fill: '#cbd5e1', stroke: '#334155', 'stroke-width': f.px(1.2) }, lok);
    // abgeflachte Stelle der Welle: wandert beim Drehen quer über die Welle
    const w = ed.drehwinkel.get(a.id) || 0, q = 1.5 * Math.cos(w);
    if (Math.sin(w) < 0.2) {
      f.el('line', { x1: -h + 1, y1: q, x2: h - 1, y2: q, stroke: '#64748b', 'stroke-width': f.px(1.2), 'pointer-events': 'none' }, lok);
    }
    // Lager an beiden Enden
    for (const s of [-1, 1]) {
      f.el('rect', { x: s * h - (s > 0 ? 3 : 0), y: -3.5, width: 3, height: 7, rx: 0.5, fill: LAGER_FARBE[a.lager] || '#94a3b8',
        stroke: '#334155', 'stroke-width': f.px(1) }, lok);
    }
    if (ed.anzeige.namen) {
      const q2 = info.p(-h, 0);
      ed.text(g, q2.x - (a.lage === 'h' ? f.px(6) : 0), q2.y - (a.lage === 'v' ? f.px(10) : 0), a.id,
        { anker: a.lage === 'h' ? 'end' : 'middle', groesse: 11, farbe: '#334155' });
    }
    // unsichtbare, breitere Trefferfläche (Finger!)
    const b = Math.max(3, f.px(12));
    f.el('rect', { x: -h, y: -b, width: 2 * h, height: 2 * b, fill: 'transparent' }, lok);
  }

  function zeichneAchse(a, eltern) {
    if (G.istLinie(a)) return zeichneLinienachse(a, eltern);
    const f = F();
    const o = ort(a);
    const g = f.el('g', { 'data-id': a.id, class: 'achse', transform: `translate(${o.x} ${o.y})` }, eltern);
    if (ed.auswahl.has(a.id)) {
      f.el('circle', { r: 2 + f.px(5), fill: 'none', stroke: '#2563eb', 'stroke-width': f.px(2) }, g);
    }
    f.el('circle', { r: 2, fill: LAGER_FARBE[a.lager] || '#cbd5e1', stroke: '#334155', 'stroke-width': f.px(1.2) }, g);
    f.el('circle', { r: 0.6, fill: '#334155' }, g);
    if (ed.anzeige.namen && M.teileAuf(ed.modell, a.id).length === 0) {
      ed.text(g, f.px(8), -f.px(10), a.id, { anker: 'start', groesse: 11, farbe: '#334155' });
    }
    // unsichtbare, größere Trefferfläche (Finger!)
    f.el('circle', { r: Math.max(3, f.px(12)), fill: 'transparent' }, g);
  }

  ed.zeichne = () => zeichne();

  /* Bisher gedrehter Winkel eines Teils (loses Rad: eigener Winkel, sonst der seiner Achse) */
  ed.winkelVon = t => ed.drehwinkel.get(M.drehkoerper(t)) || 0;

  function zeichne() {
    const f = F(), m = ed.modell;
    f.szene.replaceChildren();
    f.oben.replaceChildren();
    for (const cb of ed.vorZeichnen) cb();
    // Linienachsen liegen unter ihren Teilen (sonst verdeckt ihre Trefferfläche Kurbel und Messgeräte)
    for (const a of m.achsen) if (G.istLinie(a)) zeichneAchse(a, f.szene);
    // hintere Ebenen zuerst, damit Ebene 1 vorne liegt
    // innerhalb einer Ebene liegen Teile auf Linienachsen vorne (die Achse liegt vor den Rädern)
    const aufLinie = t => (G.istLinie(M.achseVon(m, t)) ? 1 : 0);
    const teile = [...m.teile].sort((a, b) => (b.ebene || 1) - (a.ebene || 1) || aufLinie(a) - aufLinie(b));
    for (const t of teile) {
      const typ = ed.typen[t.typ];
      // Zubehör, das gerade umgesetzt wird, folgt dem Zeiger
      const achse = M.achseVon(m, t);
      if (!achse || !typ) continue;
      const a = ed.umsetzen && ed.umsetzen.id === t.id ? ed.umsetzen : ed.teilOrt(m, t);
      const g = f.el('g', { 'data-id': t.id, class: 'teil', transform: `translate(${a.x} ${a.y})` }, f.szene);
      const info = { markiert: ed.auswahl.has(t.id), achse: a };
      if (G.istLinie(achse)) {
        if (typ.zeichneLinie) typ.zeichneLinie(t, g, Object.assign(info, linienInfo(achse, g, t.pos || 0)));
      } else typ.zeichne(t, g, info);
    }
    for (const cb of ed.nachTeilen) cb();
    for (const a of m.achsen) if (!G.istLinie(a)) zeichneAchse(a, f.szene);
    for (const cb of ed.nachZeichnen) cb();
  }

  /* Rahmen um alles (für „Alles zeigen“) */
  function inhaltsRahmen() {
    const m = ed.modell;
    if (!m.achsen.length) return null;
    const b = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
    for (const a of m.achsen) {
      if (G.istLinie(a)) {
        const l = G.linie(a), r = 30;
        b.x1 = Math.min(b.x1, l.a.x - r); b.y1 = Math.min(b.y1, l.a.y - r);
        b.x2 = Math.max(b.x2, l.b.x + r); b.y2 = Math.max(b.y2, l.b.y + r);
        continue;
      }
      const r = Math.max(5, ...M.teileAuf(m, a.id).map(t => (ed.typen[t.typ]?.radius?.(t)) || 0));
      b.x1 = Math.min(b.x1, a.x - r); b.y1 = Math.min(b.y1, a.y - r);
      b.x2 = Math.max(b.x2, a.x + r); b.y2 = Math.max(b.y2, a.y + r);
    }
    return b;
  }

  /* ─── Eigenschaften (Werte-Leiste) ─────────────────────── */

  const felder = {
    ueberschrift(box, text) {
      const h = document.createElement('div');
      h.className = 'eig-titel';
      h.textContent = text;
      box.appendChild(h);
    },
    zeile(box, beschriftung, text) {
      const z = document.createElement('div');
      z.className = 'eig-zeile';
      z.innerHTML = '<span></span><span class="eig-wert"></span>';
      z.children[0].textContent = beschriftung;
      z.children[1].textContent = text;
      box.appendChild(z);
      return z;
    },
    zahl(box, beschriftung, wert, einheit, beiAenderung) {
      const z = felder.zeile(box, beschriftung, '');
      const eingabe = document.createElement('input');
      eingabe.type = 'text';
      eingabe.inputMode = 'decimal';
      eingabe.value = Z.formatZahl(wert, 2);
      eingabe.dataset.feld = beschriftung;
      z.children[1].append(eingabe, ' ' + einheit);
      eingabe.addEventListener('change', () => {
        const v = Z.leseZahl(eingabe.value);
        if (Number.isNaN(v)) { status('Bitte eine Zahl eingeben.'); eingabe.value = Z.formatZahl(wert, 2); return; }
        beiAenderung(v);
      });
      return eingabe;
    },
    auswahl(box, beschriftung, optionen, wert, beiAenderung) {
      const z = felder.zeile(box, beschriftung, '');
      const sel = document.createElement('select');
      sel.dataset.feld = beschriftung;
      for (const [w, text] of optionen) {
        const o = document.createElement('option');
        o.value = String(w); o.textContent = text;
        if (w === wert) o.selected = true;
        sel.appendChild(o);
      }
      z.children[1].appendChild(sel);
      sel.addEventListener('change', () => {
        const o = optionen.find(([w]) => String(w) === sel.value);
        beiAenderung(o[0]);
      });
      return sel;
    },
  };
  ed.felder = felder;

  function zeigeEigenschaften() {
    const box = $('eigenschaften'), m = ed.modell;
    box.replaceChildren();
    const ids = [...ed.auswahl];
    const leer = text => { const p = document.createElement('p'); p.className = 'panel-leer'; p.textContent = text; box.appendChild(p); };
    if (ids.length === 0) { leer('Kein Teil markiert.'); return zeigeGetriebe(box); }
    if (ids.length > 1) return leer(`${ids.length} Teile markiert.`);
    const obj = M.finde(m, ids[0]);
    if (M.istAchse(m, obj.id)) {
      felder.ueberschrift(box, `Achse ${obj.id}`);
      if (G.istLinie(obj)) {
        felder.zeile(box, 'Lage', obj.schub ? 'Führung einer Zahnstange' : 'in der Bildebene');
        felder.auswahl(box, 'Richtung', [['h', 'waagrecht'], ['v', 'senkrecht']], obj.lage, v => {
          const falsch = M.teileAuf(m, obj.id).find(t => !ed.passtAufLinie(t.typ, v));
          if (falsch) { status(`${ed.typen[falsch.typ].name} ${falsch.id} passt nicht auf eine senkrechte Achse.`); ed.aktualisiere(); return; }
          ed.aendere(() => { obj.lage = v; }, `Achse ${obj.id} liegt jetzt ${v === 'h' ? 'waagrecht' : 'senkrecht'}.`);
        });
        felder.zahl(box, 'Länge', obj.laenge, 'mm', v => {
          if (v < 20 || v > 400) { status('Die Achse muss zwischen 20 und 400 mm lang sein.'); ed.aktualisiere(); return; }
          ed.aendere(() => {
            obj.laenge = v;
            for (const t of M.teileAuf(m, obj.id)) t.pos = Math.max(-v / 2, Math.min(v / 2, t.pos || 0));
          });
        });
      }
      // Planetenachse: sitzt auf einem Steg (läuft mit um) oder fest im Gestell
      const stege = m.teile.filter(t => t.typ === 'steg' && t.achse !== obj.id
        && Math.hypot(M.achseVon(m, t).x - obj.x, M.achseVon(m, t).y - obj.y) > 1e-6);
      if (!G.istLinie(obj) && stege.length) {
        felder.auswahl(box, 'Sitzt auf', [['', 'festem Gestell'], ...stege.map(t => [t.id, `Steg ${t.id}`])], obj.steg || '', v => {
          ed.aendere(() => { if (v) obj.steg = v; else delete obj.steg; },
            v ? `Achse ${obj.id} sitzt jetzt auf Steg ${v} und läuft mit ihm um.` : `Achse ${obj.id} sitzt jetzt fest im Gestell.`);
        });
      }
      if (!obj.schub) {
        felder.auswahl(box, 'Lager', LAGER_WAHL, obj.lager || '', v => ed.aendere(() => { if (v) obj.lager = v; else delete obj.lager; },
          `Achse ${obj.id}: ${LAGER_WAHL.find(x => x[0] === v)[1]}.`));
        felder.zeile(box, 'Wirkungsgrad η', m.reibung === 'ideal' ? '1 (ohne Verluste)'
          : `${Z.formatZahl(GL.kinematik.lagerWirkungsgrad(m, obj), 2)} (beim Laufen)`);
      }
      for (const k of ['x', 'y']) {
        felder.zahl(box, k, obj[k], 'mm', v => {
          let text = '';
          ed.aendere(() => { obj[k] = v; text = steckeZusammen(obj); });
          if (text) status(text, 6000);
        });
      }
      const teile = M.teileAuf(m, obj.id);
      felder.zeile(box, 'Teile', teile.length ? teile.map(t => t.id).join(', ') : '–');
      if (!obj.schub && ed.zeigeLagerung) ed.zeigeLagerung(box, obj);
      return;
    }
    const typ = ed.typen[obj.typ];
    felder.ueberschrift(box, `${typ ? typ.name : obj.typ} ${obj.id}`);
    if (typ && typ.eigenschaften) typ.eigenschaften(obj, box, felder);
  }

  /* Wirkungsgrade (Rechenkern) für die Anzeige: beim Laufen, je Eingriff bzw. Zugmittel */
  const ETA_LISTE = [['stirnrad', 'Stirnräder, Hohlrad'], ['kegelrad', 'Kegelräder'], ['zahnstange', 'Zahnstange'],
    ['schnecke', 'Schnecke'], ['riemen', 'Riemen'], ['kette', 'Kette'], ['reibrad', 'Reibräder']];
  const etaText = art => {
    const eta = GL.kinematik.wirkungsgrad(ed.modell, art);
    return ed.modell.reibung === 'ideal' ? '1 (ohne Verluste)' : `${Z.formatZahl(eta, 2)} (beim Laufen)`;
  };
  ed.zeileWirkungsgrad = (box, art) => felder.zeile(box, 'Wirkungsgrad η', etaText(art));

  /* Nichts markiert: Einstellungen des ganzen Getriebes */
  function zeigeGetriebe(box) {
    const m = ed.modell;
    felder.ueberschrift(box, 'Getriebe');
    felder.auswahl(box, 'Reibung', [['real', 'mit Verlusten'], ['ideal', 'ideal (η = 1)']], m.reibung === 'ideal' ? 'ideal' : 'real',
      v => ed.aendere(mm => { mm.reibung = v; }, v === 'ideal'
        ? 'Ohne Verluste: Das Getriebe läuft jetzt ideal, alle Wirkungsgrade sind 1.'
        : 'Mit Verlusten: Beim Laufen gelten wieder die Wirkungsgrade.'));
    if (m.reibung !== 'ideal') {
      for (const [art, text] of ETA_LISTE) felder.zeile(box, `η ${text}`, Z.formatZahl(GL.kinematik.WIRKUNGSGRAD[art], 2));
      felder.zeile(box, 'η Gleitlager', Z.formatZahl(GL.kinematik.LAGER.gleit, 2));
      felder.zeile(box, 'η Lager in Holz', Z.formatZahl(GL.kinematik.LAGER.holz, 2));
    }
    // alle Lager auf einmal setzen (Führungen von Zahnstangen haben keins)
    const wellen = m.achsen.filter(a => !a.schub);
    if (wellen.length) {
      const arten = new Set(wellen.map(a => a.lager || ''));
      const wahl = arten.size === 1 ? [...arten][0] : 'gemischt';
      felder.auswahl(box, 'Alle Lager', [...(wahl === 'gemischt' ? [['gemischt', 'verschieden']] : []), ...LAGER_WAHL], wahl, v => {
        if (v === 'gemischt') return;
        ed.aendere(mm => { for (const a of mm.achsen) if (!a.schub) { if (v) a.lager = v; else delete a.lager; } },
          `Alle Lager: ${LAGER_WAHL.find(x => x[0] === v)[1]}.`);
      });
    }
    const hinweis = document.createElement('p');
    hinweis.className = 'eig-hinweis';
    hinweis.textContent = m.reibung === 'ideal'
      ? 'Theoretischer Fall: Es geht keine Leistung verloren. Selbsthemmung und Schlupf gibt es trotzdem.'
      : 'Die Wirkungsgrade gelten je Eingriff bzw. Riemen und je gelagerter Achse, solange sich das Getriebe dreht. Hält ein Kraftmesser fest, steht alles still – dann gibt es keine Verluste.';
    box.appendChild(hinweis);
  }

  /* Liegt die Achse genau auf einer anderen, werden ihre Teile auf diese gesteckt (eine gemeinsame Welle).
     Ausnahme Planetengetriebe: Sonne, Hohlrad und Steg behalten eigene Achsen. Liefert die Meldung oder ''. */
  function steckeZusammen(achse) {
    const m = ed.modell, teile = M.teileAuf(m, achse.id);
    const ziel = teile.length ? m.achsen.find(b => ed.gemeinsameWelle(m, achse, b) && Math.hypot(b.x - achse.x, b.y - achse.y) < 1e-6) : null;
    if (!ziel) return '';
    if (!M.steckeAuf(m, achse.id, ziel.id)) {
      return `Auf Achse ${ziel.id} ist kein Platz für die Teile von ${achse.id} – die beiden Achsen bleiben getrennt.`;
    }
    const namen = teile.map(t => t.id + ([1, 2, 3].includes(t.ebene) ? ` (Ebene ${t.ebene})` : ''));
    return `Auf Achse ${ziel.id} gesteckt: ${namen.join(', ')}.`;
  }
  ed.gemeinsameWelle = (m, a, b) => a.id !== b.id && !G.istLinie(a) && !G.istLinie(b) && a.steg === b.steg
    && !(ed.istTraeger && (ed.istTraeger(m, a) || ed.istTraeger(m, b)));

  /* ─── Markieren und Ziehen ─────────────────────────────── */

  // Achsen, die beim Ziehen mitwandern
  function gezogeneAchsen() {
    const m = ed.modell, ids = new Set();
    for (const id of ed.auswahl) {
      if (M.istAchse(m, id)) ids.add(id);
      else { const t = M.finde(m, id); if (t && t.achse) ids.add(t.achse); }
    }
    // Planetengetriebe: gleichachsige Achsen (Sonne, Hohlrad, Steg) und die Planetenachsen wandern mit
    const traeger = a => ed.istTraeger && ed.istTraeger(m, a);
    for (let neu = true; neu;) {
      neu = false;
      for (const a of m.achsen) {
        if (ids.has(a.id) || G.istLinie(a)) continue;
        const s = a.steg && GL.kinematik.stegAchse(m, a);
        const mit = (s && ids.has(s.id)) || m.achsen.some(b => ids.has(b.id) && !G.istLinie(b)
          && Math.hypot(a.x - b.x, a.y - b.y) < 1e-6 && (traeger(a) || traeger(b)));
        if (mit) { ids.add(a.id); neu = true; }
      }
    }
    return m.achsen.filter(a => ids.has(a.id));
  }

  function aufTeilRunter(e) {
    const g = e.target.closest('[data-id]');
    if (!g) return;
    e.stopPropagation();
    e.preventDefault();
    const id = g.dataset.id;
    if (ed.werkzeug) { ed.werkzeug.klick(id); return; }
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      if (ed.auswahl.has(id)) ed.auswahl.delete(id); else ed.auswahl.add(id);
    } else if (!ed.auswahl.has(id)) {
      ed.auswahl = new Set([id]);
    }
    ed.aktualisiere();
    starteZiehen(e);
  }

  /* Zubehör (Kurbel, Motor, Messgeräte …) auf eine andere Achse umsetzen – die Räder bleiben stehen */
  function setzeZubehoerUm(e, teil) {
    const f = F(), svg = f.svg, m = ed.modell;
    const start = f.welt(e.clientX, e.clientY), startPx = { x: e.clientX, y: e.clientY };
    const von = ed.teilOrt(m, teil);
    let bewegt = false;
    svg.setPointerCapture(e.pointerId);
    const bewege = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!bewegt && Math.hypot(ev.clientX - startPx.x, ev.clientY - startPx.y) < ZIEH_SCHWELLE_PX) return;
      bewegt = true;
      const p = f.welt(ev.clientX, ev.clientY);
      ed.umsetzen = { id: teil.id, x: von.x + p.x - start.x, y: von.y + p.y - start.y };
      zeichne();
    };
    const fertig = ev => {
      if (ev.pointerId !== e.pointerId) return;
      svg.removeEventListener('pointermove', bewege);
      svg.removeEventListener('pointerup', fertig);
      svg.removeEventListener('pointercancel', fertig);
      const ort = ed.umsetzen;
      const ziel = ort && ed.achseUnter ? ed.achseUnter(m, ort) : null;
      ed.umsetzen = null;
      if (!bewegt) return;
      const name = ed.typen[teil.typ].name;
      const pos = ziel && G.istLinie(ziel) ? runde(G.aufLinie(ziel, ort).pos) : undefined;
      if (ziel && ziel.id === teil.achse && pos !== undefined && pos !== teil.pos) {
        ed.aendere(mm => { M.finde(mm, teil.id).pos = pos; }, `${name} ${teil.id} verschoben.`);
        return;
      }
      if (!ziel || ziel.id === teil.achse) {
        if (!ziel) status(`${name} ${teil.id} bitte auf eine Achse oder ein Rad ziehen.`);
        ed.aktualisiere();
        return;
      }
      if (G.istLinie(ziel) && !ed.passtAufLinie(teil.typ, ziel.lage)) { status(ed.textNichtAufLinie(teil.typ, ziel)); ed.aktualisiere(); return; }
      const schon = M.teileAuf(m, ziel.id).find(t => t.typ === teil.typ);
      if (schon) { status(`Auf Achse ${ziel.id} sitzt schon ${name} ${schon.id}.`); ed.aktualisiere(); return; }
      const alteAchse = teil.achse;
      ed.aendere(mm => {
        const t = M.finde(mm, teil.id);
        t.achse = ziel.id;
        if (pos === undefined) delete t.pos; else t.pos = pos;
        // eine leere Träger-Achse bleibt nicht zurück
        const alt = M.finde(mm, alteAchse);
        if (alt && !alt.eigenstaendig && M.teileAuf(mm, alteAchse).length === 0) M.entferne(mm, [alteAchse]);
      }, `${name} ${teil.id} sitzt jetzt auf Achse ${ziel.id}.`);
    };
    svg.addEventListener('pointermove', bewege);
    svg.addEventListener('pointerup', fertig);
    svg.addEventListener('pointercancel', fertig);
  }

  function starteZiehen(e) {
    const f = F(), svg = f.svg;
    if (ed.auswahl.size === 1) {
      const t = M.finde(ed.modell, [...ed.auswahl][0]);
      if (t && t.achse && t.typ !== 'stirnrad' && ed.typen[t.typ] && !ed.typen[t.typ].getriebeteil) return setzeZubehoerUm(e, t);
    }
    const achsen = gezogeneAchsen();
    if (!achsen.length) return;
    const start = f.welt(e.clientX, e.clientY);
    const startPx = { x: e.clientX, y: e.clientY };
    // Planetenachsen werden um den Steg gedreht gezeichnet (ed.ort). Zieht man sie ohne ihren Steg,
    // muss die Mausbewegung in die ungedrehte Lage zurückgedreht werden, sonst springt die Achse.
    const gezogen = new Set(achsen.map(a => a.id));
    const zurueck = a => {
      const s = a.steg && GL.kinematik.stegAchse(ed.modell, a);
      const w = s && !gezogen.has(s.id) ? -(ed.drehwinkel.get(s.id) || 0) : 0;
      return { c: Math.cos(w), s: Math.sin(w) };
    };
    const ursprung = achsen.map(a => ({ a, x: a.x, y: a.y, dreh: zurueck(a) }));
    let bewegt = false;
    svg.setPointerCapture(e.pointerId);

    const bewege = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!bewegt && Math.hypot(ev.clientX - startPx.x, ev.clientY - startPx.y) < ZIEH_SCHWELLE_PX) return;
      if (!bewegt) { ed.verlauf.merke(ed.modell); bewegt = true; }
      const p = f.welt(ev.clientX, ev.clientY);
      const dx = p.x - start.x, dy = p.y - start.y;
      const zug = u => ({ x: dx * u.dreh.c - dy * u.dreh.s, y: dx * u.dreh.s + dy * u.dreh.c });
      for (const u of ursprung) { const d = zug(u); u.a.x = runde(u.x + d.x); u.a.y = runde(u.y + d.y); }
      // Fangen (z.B. Eingriff) nur, wenn genau eine Achse gezogen wird; Alt schaltet es ab
      if (ursprung.length === 1 && ed.fang && !ev.altKey) {
        const u = ursprung[0], d = zug(u), q = ed.fang(u.a, u.x + d.x, u.y + d.y);
        if (q) { u.a.x = q.x; u.a.y = q.y; }
      }
      zeichne();
    };
    const fertig = ev => {
      if (ev.pointerId !== e.pointerId) return;
      svg.removeEventListener('pointermove', bewege);
      svg.removeEventListener('pointerup', fertig);
      svg.removeEventListener('pointercancel', fertig);
      if (!bewegt) return;
      const text = ursprung.length === 1 ? steckeZusammen(ursprung[0].a) : '';
      ed.aktualisiere();
      if (text) status(text, 6000);
    };
    svg.addEventListener('pointermove', bewege);
    svg.addEventListener('pointerup', fertig);
    svg.addEventListener('pointercancel', fertig);
  }

  /* ─── Setzen aus der Palette ───────────────────────────── */

  // freie Stelle nahe der Mitte (damit neue Teile nicht genau übereinander liegen)
  function freieMitte() {
    const f = F();
    const r = f.svg.getBoundingClientRect();
    const p = f.welt(r.left + r.width / 2, r.top + r.height / 2);
    p.x = runde(p.x); p.y = runde(p.y);
    while (ed.modell.achsen.some(a => Math.hypot(a.x - p.x, a.y - p.y) < 3)) p.x += 10;
    return p;
  }

  /* Teil setzen. t.setze liefert die id oder {id, meldung}; null = nicht möglich (Meldung selbst) */
  ed.setze = function (typ, punkt, daten = {}) {
    const t = ed.typen[typ];
    if (!t) return null;
    // erst an einer Kopie versuchen, damit ein abgelehntes Setzen keinen Rückgängig-Schritt erzeugt
    const m = JSON.parse(JSON.stringify(ed.modell));
    const erg = t.setze(m, punkt || freieMitte(), daten);
    if (!erg) return null;
    const id = typeof erg === 'string' ? erg : erg.id;
    ed.aendere(mod => Object.assign(mod, m));
    ed.auswahl = new Set([id]);
    ed.aktualisiere();
    status(typeof erg === 'string' ? `${t.name} ${id} eingesetzt.` : erg.meldung);
    return id;
  };

  /* Achse (aus dem Bild heraus) in der Nähe eines Punktes (zum Aufstecken) */
  ed.achseBei = function (m, p, weite = 4) {
    let beste = null, bd = weite;
    for (const a of m.achsen) {
      if (G.istLinie(a)) continue;
      const o = ort(a);
      // gleichachsig mit Hohlrad oder Steg: die Achse der Sonne hat Vorrang
      const d = Math.hypot(o.x - p.x, o.y - p.y) + (ed.istTraeger && ed.istTraeger(m, a) ? 0.01 : 0);
      if (d <= bd) { beste = a; bd = d; }
    }
    return beste;
  };

  /* Ziehen einer Palettenkarte: kurzer Tipp setzt in die Mitte, Ziehen setzt an die Stelle */
  ed.ziehAusPalette = function (typ, name, e, daten) {
    const karte = e.currentTarget;
    karte.setPointerCapture(e.pointerId);
    const start = { x: e.clientX, y: e.clientY };
    let geist = null;
    const sidebar = $('sidebar');

    const bewege = ev => {
      if (!geist && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 6) {
        geist = document.createElement('div');
        geist.className = 'zieh-geist';
        geist.textContent = name;
        document.body.appendChild(geist);
        sidebar.classList.remove('open');   // schmale Bildschirme: Fläche freigeben
      }
      if (geist) { geist.style.left = ev.clientX + 'px'; geist.style.top = ev.clientY + 'px'; }
    };
    const fertig = ev => {
      karte.removeEventListener('pointermove', bewege);
      karte.removeEventListener('pointerup', fertig);
      karte.removeEventListener('pointercancel', fertig);
      if (ev.type === 'pointercancel') { geist && geist.remove(); return; }
      if (geist) {
        geist.remove();
        const ziel = document.elementFromPoint(ev.clientX, ev.clientY);
        if (ziel && ziel.closest('#zeichenflaeche')) {
          const p = F().welt(ev.clientX, ev.clientY);
          ed.setze(typ, { x: runde(p.x), y: runde(p.y) }, daten);
        }
      } else {
        sidebar.classList.remove('open');
        ed.setze(typ, null, daten);
      }
    };
    karte.addEventListener('pointermove', bewege);
    karte.addEventListener('pointerup', fertig);
    karte.addEventListener('pointercancel', fertig);
  };

  /* ─── Löschen, Rückgängig, Neu ─────────────────────────── */

  ed.loesche = function () {
    if (!ed.auswahl.size) return;
    const n = ed.auswahl.size;
    ed.aendere(m => M.entferne(m, [...ed.auswahl]), n === 1 ? '1 Teil gelöscht.' : `${n} Teile gelöscht.`);
    ed.auswahl.clear();
    ed.aktualisiere();
  };

  ed.rueckgaengig = function () {
    const m = ed.verlauf.rueckgaengig(ed.modell);
    if (m) { ed.modell = m; ed.aktualisiere(); status('Rückgängig gemacht.'); }
  };

  ed.wiederholen = function () {
    const m = ed.verlauf.wiederholen(ed.modell);
    if (m) { ed.modell = m; ed.aktualisiere(); status('Wiederholt.'); }
  };

  ed.neu = async function () {
    if (ed.modell.achsen.length && !(await frageBestaetigung('Alles löschen und neu anfangen?', 'Neu anfangen'))) return;
    ed.aendere(m => Object.assign(m, M.neuesModell()), 'Neues Getriebe. (Rückgängig holt das alte zurück.)');
    for (const cb of ed.nachNeu) cb();
    ed.auswahl.clear();
    ed.aktualisiere();
  };

  /* ─── Typ „Achse“ (selbst gesetzt, bleibt ohne Teile stehen) ─ */
  ed.typen.achse = {
    name: 'Achse',
    setze: (m, p) => M.neueAchse(m, p.x, p.y, true).id,
  };

  /* Linienachse in der Bildebene (zunächst waagrecht, 80 mm) */
  ed.linieBei = function (m, p, weite = 4) {
    let beste = null, bd = weite;
    for (const a of m.achsen) {
      if (!G.istLinie(a) || a.schub) continue;   // Führungen von Zahnstangen tragen nichts
      const d = G.aufLinie(a, p).abstand;
      if (d <= bd) { beste = a; bd = d; }
    }
    return beste;
  };
  ed.typen.linienachse = {
    name: 'Achse in der Bildebene',
    setze: (m, p) => {
      const a = M.neueAchse(m, p.x, p.y, true, 'h', 80);
      return { id: a.id, meldung: `Achse ${a.id} liegt waagrecht in der Bildebene. Richtung und Länge stehen unter „Werte“.` };
    },
  };

  /* Welche Teile auf Linienachsen sitzen dürfen: typ.aufLinie = true (beide Lagen) oder 'h' (nur waagrecht) */
  ed.passtAufLinie = (typ, lage) => {
    const erlaubt = ed.typen[typ] && ed.typen[typ].aufLinie;
    return erlaubt === true || erlaubt === lage;
  };
  ed.textNichtAufLinie = (typ, achse) => {
    const t = ed.typen[typ], name = t ? t.name : typ;
    return t && t.aufLinie === 'h'
      ? `${name} braucht eine waagrechte Achse – Achse ${achse.id} steht senkrecht.`
      : `${name} passt nicht auf Achse ${achse.id} – nur auf Achsen, die aus dem Bild herauszeigen.`;
  };

  function tasten(e) {
    if (e.target.closest('input, select, textarea') || document.querySelector('#modal[style*="flex"], #prompt-modal[style*="flex"]')) return;
    const strg = e.ctrlKey || e.metaKey;
    if ((e.key === 'Delete' || e.key === 'Backspace') && ed.auswahl.size) { e.preventDefault(); ed.loesche(); }
    else if (strg && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); ed.rueckgaengig(); }
    else if (strg && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); ed.wiederholen(); }
    else if (e.key === 'Escape' && (ed.auswahl.size || ed.werkzeug)) {
      if (ed.werkzeug) ed.werkzeug.ende(); else { ed.auswahl.clear(); ed.aktualisiere(); }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const f = F();
    f.szene.addEventListener('pointerdown', aufTeilRunter);
    f.oben.addEventListener('pointerdown', aufTeilRunter);   // Maße liegen über den Rädern
    f.beiKlickLeer.push(() => {
      if (ed.werkzeug) return;
      if (ed.auswahl.size) { ed.auswahl.clear(); ed.aktualisiere(); }
    });
    f.beiAnsicht.push(zeichne);   // Linienstärken hängen vom Zoom ab
    f.inhaltsRahmen = inhaltsRahmen;
    $('btn-delete').addEventListener('click', ed.loesche);
    $('btn-undo').addEventListener('click', ed.rueckgaengig);
    $('btn-redo').addEventListener('click', ed.wiederholen);
    $('btn-new').addEventListener('click', ed.neu);
    document.addEventListener('keydown', tasten);
    ed.aktualisiere();
  });

  GL.editor = ed;
})();
