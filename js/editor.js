/* GetriebeLab – Editor: Modell zeichnen, Teile setzen, markieren, verschieben, löschen.
   Jeder Bauteiltyp meldet sich über ed.typen[typ] = { zeichne, eigenschaften, setze } an. */
'use strict';

(function () {
  const M = GL.modell, Z = GL.zahlen;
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
  };

  /* ─── Zeichnen ─────────────────────────────────────────── */

  function zeichneAchse(a, eltern) {
    const f = F();
    const g = f.el('g', { 'data-id': a.id, class: 'achse', transform: `translate(${a.x} ${a.y})` }, eltern);
    if (ed.auswahl.has(a.id)) {
      f.el('circle', { r: 2 + f.px(5), fill: 'none', stroke: '#2563eb', 'stroke-width': f.px(2) }, g);
    }
    f.el('circle', { r: 2, fill: '#cbd5e1', stroke: '#334155', 'stroke-width': f.px(1.2) }, g);
    f.el('circle', { r: 0.6, fill: '#334155' }, g);
    if (ed.anzeige.namen && M.teileAuf(ed.modell, a.id).length === 0) {
      ed.text(g, f.px(8), -f.px(10), a.id, { anker: 'start', groesse: 11, farbe: '#334155' });
    }
    // unsichtbare, größere Trefferfläche (Finger!)
    f.el('circle', { r: Math.max(3, f.px(12)), fill: 'transparent' }, g);
  }

  ed.zeichne = () => zeichne();

  function zeichne() {
    const f = F(), m = ed.modell;
    f.szene.replaceChildren();
    f.oben.replaceChildren();
    for (const cb of ed.vorZeichnen) cb();
    // hintere Ebenen zuerst, damit Ebene 1 vorne liegt
    const teile = [...m.teile].sort((a, b) => (b.ebene || 1) - (a.ebene || 1));
    for (const t of teile) {
      const typ = ed.typen[t.typ];
      // Zubehör, das gerade umgesetzt wird, folgt dem Zeiger
      const a = ed.umsetzen && ed.umsetzen.id === t.id ? ed.umsetzen : M.achseVon(m, t);
      if (!a || !typ) continue;
      const g = f.el('g', { 'data-id': t.id, class: 'teil', transform: `translate(${a.x} ${a.y})` }, f.szene);
      typ.zeichne(t, g, { markiert: ed.auswahl.has(t.id), achse: a });
    }
    for (const a of m.achsen) zeichneAchse(a, f.szene);
    for (const cb of ed.nachZeichnen) cb();
  }

  /* Rahmen um alles (für „Alles zeigen“) */
  function inhaltsRahmen() {
    const m = ed.modell;
    if (!m.achsen.length) return null;
    const b = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
    for (const a of m.achsen) {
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
    if (ids.length === 0) return leer('Kein Teil markiert.');
    if (ids.length > 1) return leer(`${ids.length} Teile markiert.`);
    const obj = M.finde(m, ids[0]);
    if (M.istAchse(m, obj.id)) {
      felder.ueberschrift(box, `Achse ${obj.id}`);
      felder.zahl(box, 'x', obj.x, 'mm', v => ed.aendere(() => { obj.x = v; }));
      felder.zahl(box, 'y', obj.y, 'mm', v => ed.aendere(() => { obj.y = v; }));
      const teile = M.teileAuf(m, obj.id);
      felder.zeile(box, 'Teile', teile.length ? teile.map(t => t.id).join(', ') : '–');
      return;
    }
    const typ = ed.typen[obj.typ];
    felder.ueberschrift(box, `${typ ? typ.name : obj.typ} ${obj.id}`);
    if (typ && typ.eigenschaften) typ.eigenschaften(obj, box, felder);
  }

  /* ─── Markieren und Ziehen ─────────────────────────────── */

  // Achsen, die beim Ziehen mitwandern
  function gezogeneAchsen() {
    const m = ed.modell, ids = new Set();
    for (const id of ed.auswahl) {
      if (M.istAchse(m, id)) ids.add(id);
      else { const t = M.finde(m, id); if (t && t.achse) ids.add(t.achse); }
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
    const von = M.achseVon(m, teil);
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
      const ziel = ed.umsetzen && ed.achseUnter ? ed.achseUnter(m, ed.umsetzen) : null;
      ed.umsetzen = null;
      if (!bewegt) return;
      const name = ed.typen[teil.typ].name;
      if (!ziel || ziel.id === teil.achse) {
        if (!ziel) status(`${name} ${teil.id} bitte auf eine Achse oder ein Rad ziehen.`);
        ed.aktualisiere();
        return;
      }
      const schon = M.teileAuf(m, ziel.id).find(t => t.typ === teil.typ);
      if (schon) { status(`Auf Achse ${ziel.id} sitzt schon ${name} ${schon.id}.`); ed.aktualisiere(); return; }
      const alteAchse = teil.achse;
      ed.aendere(mm => {
        M.finde(mm, teil.id).achse = ziel.id;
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
      if (t && t.achse && t.typ !== 'stirnrad' && ed.typen[t.typ]) return setzeZubehoerUm(e, t);
    }
    const achsen = gezogeneAchsen();
    if (!achsen.length) return;
    const start = f.welt(e.clientX, e.clientY);
    const startPx = { x: e.clientX, y: e.clientY };
    const ursprung = achsen.map(a => ({ a, x: a.x, y: a.y }));
    let bewegt = false;
    svg.setPointerCapture(e.pointerId);

    const bewege = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!bewegt && Math.hypot(ev.clientX - startPx.x, ev.clientY - startPx.y) < ZIEH_SCHWELLE_PX) return;
      if (!bewegt) { ed.verlauf.merke(ed.modell); bewegt = true; }
      const p = f.welt(ev.clientX, ev.clientY);
      const dx = p.x - start.x, dy = p.y - start.y;
      for (const u of ursprung) { u.a.x = runde(u.x + dx); u.a.y = runde(u.y + dy); }
      // Fangen (z.B. Eingriff) nur, wenn genau eine Achse gezogen wird; Alt schaltet es ab
      if (ursprung.length === 1 && ed.fang && !ev.altKey) {
        const u = ursprung[0], q = ed.fang(u.a, u.x + dx, u.y + dy);
        if (q) { u.a.x = q.x; u.a.y = q.y; }
      }
      zeichne();
    };
    const fertig = ev => {
      if (ev.pointerId !== e.pointerId) return;
      svg.removeEventListener('pointermove', bewege);
      svg.removeEventListener('pointerup', fertig);
      svg.removeEventListener('pointercancel', fertig);
      if (bewegt) ed.aktualisiere();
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

  /* Achse in der Nähe eines Punktes (zum Aufstecken) */
  ed.achseBei = function (m, p, weite = 4) {
    let beste = null, bd = weite;
    for (const a of m.achsen) {
      const d = Math.hypot(a.x - p.x, a.y - p.y);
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
    ed.auswahl.clear();
    ed.aktualisiere();
  };

  /* ─── Typ „Achse“ (selbst gesetzt, bleibt ohne Teile stehen) ─ */
  ed.typen.achse = {
    name: 'Achse',
    setze: (m, p) => M.neueAchse(m, p.x, p.y, true).id,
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
