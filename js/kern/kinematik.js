/* GetriebeLab – Rechenkern: Kinematik.

   Alle Teile einer Achse drehen gemeinsam; unbekannt ist die Winkelgeschwindigkeit ω jeder Achse.
   Ausnahme: Ein loses Stirnrad (lose: true) dreht frei auf seiner Achse und hat ein eigenes ω
   unter seiner Teil-id (M.drehkoerper).
   Jede Kopplung ist eine lineare Gleichung Σ k·ω = 0, z.B. zwei Stirnräder außen:
       r1·ω1 + r2·ω2 = 0      (gegensinnig, gleiche Umfangsgeschwindigkeit)
   Feststeller und klemmende Räder setzen ω = 0.
   Die Führung einer Zahnstange (Achse mit schub: true) verschiebt sich statt zu drehen:
   ihre Unbekannte ist die Geschwindigkeit in mm/s, ihr „Drehwinkel“ der Weg in mm.
   Mit der Antriebsachse ω = 1 wird das System gelöst. Ergebnis je Achse: Faktor c = ω / ω_Antrieb.

   zustand: 'ok'         – eindeutig lösbar
            'blockiert'  – widersprüchlich (Feststeller, Klemmen oder Zahnradring mit ungerader Anzahl)
            'unbestimmt' – Teile im Kraftfluss können sich frei drehen (z.B. Planetengetriebe ohne Festhalten)
            'kein-antrieb' */
'use strict';

(function (fabrik) {
  if (typeof module === 'object' && module.exports) {
    module.exports = fabrik(require('./geometrie.js'), require('./modell.js'));
  } else {
    (globalThis.GL = globalThis.GL || {}).kinematik = fabrik(GL.geometrie, GL.modell);
  }
})(function (G, M) {

  const EPS = 1e-9;
  const WIRKUNGSGRAD = { stirnrad: 0.85, schnecke: 0.6, kegelrad: 0.85, zahnstange: 0.85, riemen: 0.8, kette: 0.9, reibrad: 0.8 };
  /* Wirkungsgrad beim Laufen; modell.reibung === 'ideal' rechnet ohne Verluste (η = 1, Idealfall).
     Die Selbsthemmung der Schnecke und der Schlupf von Riemen und Reibrad bleiben auch dann erhalten. */
  /* Lager einer Achse (achse.lager): ohne Angabe verlustfrei, sonst Gleitlager oder in Holz gebohrt */
  const LAGER = { gleit: 0.9, holz: 0.8 };
  const lagerWirkungsgrad = (m, achse) => (m && m.reibung === 'ideal' ? 1 : LAGER[achse && achse.lager] || 1);
  const wirkungsgrad = (m, art) => (m && m.reibung === 'ideal' ? 1 : WIRKUNGSGRAD[art === 'hohlrad' ? 'stirnrad' : art]);
  /* Riemen rutscht durch, wenn die zu übertragende Kraft größer ist als die Reibung (je nach Spannung) */
  const RIEMEN_KRAFT = { locker: 2, mittel: 5, straff: 15 };   // N
  const REIBRAD_KRAFT = 5;   // N, größte Umfangskraft zwischen zwei Reibrädern   // LernBaustein Getriebe 2, Tabelle (Kegelrad wie Stirnrad)

  const rad = (m, t) => { const a = M.achseVon(m, t); return { x: a.x, y: a.y, m: t.modul, z: t.z }; };

  /* Planetengetriebe: Achsen, die auf einem Steg sitzen (achse.steg = Steg-Id), laufen mit ihm um.
     stegAchse(m, achse) → Achse des Stegs (in der Mitte) oder null */
  function stegAchse(m, achse) {
    if (!achse || !achse.steg) return null;
    const st = M.finde(m, achse.steg);
    return st ? M.achseVon(m, st) : null;
  }
  const gleicherOrt = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-6;
  /* Zwei Achsen können dauerhaft ineinandergreifen, wenn sie auf demselben Steg sitzen oder eine davon
     auf einem Steg umläuft und die andere genau in dessen Mitte steht (Sonne, Hohlrad). */
  function vertraeglich(m, a1, a2) {
    const s1 = stegAchse(m, a1), s2 = stegAchse(m, a2);
    if (!s1 && !s2) return true;
    if (s1 && s2) return s1.id === s2.id;
    return gleicherOrt(s1 || s2, s1 ? a2 : a1);
  }

  /* Alle Berührungen: Rad–Rad (gleiche Ebene, verschiedene Achsen) und Rad–fremde Welle */
  function eingriffe(m) {
    const raeder = m.teile.filter(t => t.typ === 'stirnrad');
    const liste = [];
    for (let i = 0; i < raeder.length; i++) {
      for (let j = i + 1; j < raeder.length; j++) {
        const t1 = raeder[i], t2 = raeder[j];
        if (t1.achse === t2.achse || t1.ebene !== t2.ebene) continue;
        if (!vertraeglich(m, M.achseVon(m, t1), M.achseVon(m, t2))) continue;
        const e = G.eingriff(rad(m, t1), rad(m, t2));
        if (e.art !== 'keiner') liste.push(Object.assign(e, { a: t1.id, b: t2.id }));
      }
      // Hohlräder (Innenverzahnung, gleiche Ebene)
      for (const h of m.teile) {
        if (h.typ !== 'hohlrad' || h.ebene !== raeder[i].ebene || h.achse === raeder[i].achse) continue;
        if (!vertraeglich(m, M.achseVon(m, h), M.achseVon(m, raeder[i]))) continue;
        const e = G.innenEingriff(rad(m, h), rad(m, raeder[i]));
        if (e.art !== 'keiner') liste.push(Object.assign(e, { a: h.id, b: raeder[i].id, paar: 'hohlrad' }));
      }
      // Schnecken auf Linienachsen (gleiche Ebene wie das Rad)
      for (const s of m.teile) {
        if (s.typ !== 'schnecke' || s.ebene !== raeder[i].ebene) continue;
        const achse = M.achseVon(m, s);
        if (!G.istLinie(achse)) continue;
        const e = G.schneckenEingriff({ achse, pos: s.pos || 0, m: s.modul }, rad(m, raeder[i]));
        if (e.art !== 'keiner') liste.push(Object.assign(e, { a: s.id, b: raeder[i].id, paar: 'schnecke' }));
      }
      // Zahnstangen (gleiche Ebene wie das Ritzel)
      for (const z of m.teile) {
        if (z.typ !== 'zahnstange' || z.ebene !== raeder[i].ebene) continue;
        const achse = M.achseVon(m, z);
        if (!G.istLinie(achse)) continue;
        const e = G.zahnstangenEingriff({ achse, pos: z.pos || 0, m: z.modul, laenge: z.laenge, seite: z.seite || -1 }, rad(m, raeder[i]));
        if (e.art !== 'keiner') liste.push(Object.assign(e, { a: z.id, b: raeder[i].id, paar: 'zahnstange' }));
      }
      const r = rad(m, raeder[i]);
      for (const achse of m.achsen) {
        // Linienachsen liegen vor oder hinter den Rädern – sie stoßen nicht an; gleichachsige auch nicht
        if (achse.id !== raeder[i].achse && !G.istLinie(achse) && !gleicherOrt(achse, r) && G.stoesstAnAchse(r, achse)) {
          liste.push({ art: 'achse', a: raeder[i].id, b: achse.id, punkt: { x: achse.x, y: achse.y } });
        }
      }
    }
    // Reibräder untereinander (gleiche Ebene)
    const reib = m.teile.filter(t => t.typ === 'reibrad');
    for (let i = 0; i < reib.length; i++) {
      for (let j = i + 1; j < reib.length; j++) {
        const t1 = reib[i], t2 = reib[j];
        if (t1.achse === t2.achse || t1.ebene !== t2.ebene) continue;
        const a1 = M.achseVon(m, t1), a2 = M.achseVon(m, t2);
        const e = G.reibEingriff({ x: a1.x, y: a1.y, r: t1.d / 2 }, { x: a2.x, y: a2.y, r: t2.d / 2 });
        if (e.art !== 'keiner') liste.push(Object.assign(e, { a: t1.id, b: t2.id, paar: 'reibrad' }));
      }
    }
    // Kegelräder: eines auf einer Achse aus dem Bild, eines auf einer Linienachse (gleiche Ebene)
    const kegel = m.teile.filter(t => t.typ === 'kegelrad');
    for (const ka of kegel) {
      const aa = M.achseVon(m, ka);
      if (G.istLinie(aa)) continue;
      for (const kb of kegel) {
        const ab = M.achseVon(m, kb);
        if (!G.istLinie(ab) || ka.ebene !== kb.ebene) continue;
        const e = G.kegelEingriff(rad(m, ka), { achse: ab, pos: kb.pos || 0, m: kb.modul, z: kb.z, seite: kb.seite || 1 });
        if (e.art !== 'keiner') liste.push(Object.assign(e, { a: ka.id, b: kb.id, paar: 'kegelrad' }));
      }
    }
    pruefeEinbau(m, liste);
    return liste;
  }

  /* Planetengetriebe: Lassen sich die Planetenräder einbauen?
     Greift ein Planetenrad zugleich in Sonne und Hohlrad, legt es die Zahnstellung von beiden fest.
     Ein weiteres Planetenrad passt nur dort hinein, wo Sonne und Hohlrad zusammen eine ganze Zahl von
     Zahnteilungen weitergerückt sind: Winkel zum ersten Planetenrad · (z_Sonne + z_Hohlrad) / 360° ganzzahlig.
     Sonst wird sein Eingriff mit dem Hohlrad 'versetzt' (die Zähne treffen nicht in die Lücken – klemmt). */
  const EINBAU_TOLERANZ = 0.1;   // Bruchteil einer Zahnteilung

  /* Sonne und Hohlrad in der Mitte eines Stegs, passend zu einem Planetenrad (gleiche Ebene und Modul) */
  function sonneUndRing(m, sa, rad_) {
    const mitte = t => { const a = M.achseVon(m, t); return a && !a.steg && !G.istLinie(a) && gleicherOrt(a, sa); };
    const passt = t => t.ebene === rad_.ebene && t.modul === rad_.modul && mitte(t);
    const sonne = m.teile.find(t => t.typ === 'stirnrad' && passt(t));
    const ring = m.teile.find(t => t.typ === 'hohlrad' && passt(t));
    return sonne && ring ? { sonne, ring } : null;
  }

  function pruefeEinbau(m, liste) {
    const greift = new Set(liste.filter(e => e.art === 'greift').map(e => e.a + '|' + e.b));
    const gruppen = new Map();   // Sonne|Hohlrad → [{ rad, achse, eingriff }]
    for (const rad_ of m.teile) {
      if (rad_.typ !== 'stirnrad') continue;
      const achse = M.achseVon(m, rad_), sa = stegAchse(m, achse);
      if (!sa) continue;
      const sr = sonneUndRing(m, sa, rad_);
      if (!sr || !(greift.has(sr.sonne.id + '|' + rad_.id) || greift.has(rad_.id + '|' + sr.sonne.id))) continue;
      const eingriff = liste.find(e => e.paar === 'hohlrad' && e.a === sr.ring.id && e.b === rad_.id && e.art === 'greift');
      if (!eingriff) continue;
      const k = sr.sonne.id + '|' + sr.ring.id;
      if (!gruppen.has(k)) gruppen.set(k, { sa, n: sr.sonne.z + sr.ring.z, planeten: [] });
      gruppen.get(k).planeten.push({ rad: rad_, achse, eingriff });
    }
    for (const { sa, n, planeten } of gruppen.values()) {
      const winkel = a => Math.atan2(a.y - sa.y, a.x - sa.x);
      const bezug = winkel(planeten[0].achse);
      for (const p of planeten.slice(1)) {
        const k = (winkel(p.achse) - bezug) * n / (2 * Math.PI);
        if (Math.abs(k - Math.round(k)) > EINBAU_TOLERANZ) p.eingriff.art = 'versetzt';
      }
    }
  }

  /* Für das Einrasten beim Ziehen: Winkelraster, auf dem ein Planetenrad dieser Achse einbaubar ist.
     → { mitte, bezug (rad), schritt (rad) } oder null (kein weiteres Planetenrad, keine Sonne/kein Hohlrad) */
  function planetenRaster(m, achse) {
    const sa = stegAchse(m, achse);
    if (!sa) return null;
    for (const rad_ of M.teileAuf(m, achse.id)) {
      if (rad_.typ !== 'stirnrad') continue;
      const sr = sonneUndRing(m, sa, rad_);
      if (!sr) continue;
      const andere = m.teile.find(t => t.typ === 'stirnrad' && t.achse !== achse.id && t.ebene === rad_.ebene
        && t.modul === rad_.modul && M.achseVon(m, t).steg === achse.steg);
      if (!andere) continue;
      const b = M.achseVon(m, andere);
      return { mitte: { x: sa.x, y: sa.y }, bezug: Math.atan2(b.y - sa.y, b.x - sa.x), schritt: 2 * Math.PI / (sr.sonne.z + sr.ring.z) };
    }
    return null;
  }

  /* Riemen und Ketten prüfen: Scheiben in derselben Ebene, auf verschiedenen Achsen, ohne sich zu berühren.
     Ergebnis je Zugmittel: { z, art: 'ok' | 'ebene' | 'achse' | 'zu-eng' | 'fehlt', a, b, r1, r2 } */
  function zugmittelPruefen(m) {
    return (m.zugmittel || []).map(z => {
      const a = M.finde(m, z.von), b = M.finde(m, z.bis);
      if (!a || !b) return { z, art: 'fehlt' };
      const A = M.achseVon(m, a), B = M.achseVon(m, b);
      const r1 = scheibenRadius(a), r2 = scheibenRadius(b);
      const erg = { z, a, b, A, B, r1, r2, art: 'ok' };
      if (a.achse === b.achse) erg.art = 'achse';
      else if (a.ebene !== b.ebene) erg.art = 'ebene';
      else if (Math.hypot(B.x - A.x, B.y - A.y) < r1 + r2 + 2) erg.art = 'zu-eng';
      return erg;
    });
  }
  /* Laufradius: Riemenscheibe d/2, Kettenrad Teilkreis (Teilung 5 mm wie bei Modul ≈ 1,6) */
  const scheibenRadius = t => (t.typ === 'kettenrad' ? t.z * 5 / Math.PI / 2 : t.d / 2);

  /* Gleichungen aus dem Modell.
     achseId: Achse oder loses Rad (M.drehkoerper)
     kopplungen: [{ terme: [[achseId, k], …], eta, teile: [id, id] }]
     sperren:    [{ achse, grund, teile }]  – ω = 0 */
  function gleichungen(m, ohne = new Set()) {
    const kopplungen = [], sperren = [];
    // Riemen und Ketten: offen gleichsinnig (r1·ω1 − r2·ω2 = 0), gekreuzt gegensinnig
    for (const p of zugmittelPruefen(m)) {
      if (p.art !== 'ok' || ohne.has(p.z.id)) continue;
      const art = p.z.typ === 'kette' ? 'kette' : 'riemen';
      kopplungen.push({
        terme: [[p.A.id, p.r1], [p.B.id, p.z.gekreuzt ? p.r2 : -p.r2]], eta: wirkungsgrad(m, art), teile: [p.a.id, p.b.id],
        art, zug: p.z.id, radien: { [p.A.id]: p.r1, [p.B.id]: p.r2 },
        fmax: art === 'riemen' ? RIEMEN_KRAFT[p.z.spannung || 'mittel'] : Infinity,
      });
    }
    for (const e of eingriffe(m)) {
      const t1 = M.finde(m, e.a);
      if ((e.paar === 'schnecke' || e.paar === 'zahnstange') && e.art === 'greift') {
        // Umfangsgeschwindigkeit des Rades am Berührpunkt in Richtung u: kRad · ω
        const rad_ = M.finde(m, e.b), achse = M.achseVon(m, t1), l = G.linie(achse);
        const rR = G.teilkreis(rad_.modul, rad_.z) / 2;
        const rx = -e.seite * l.n.x * rR, ry = -e.seite * l.n.y * rR;   // Radmitte → Berührpunkt
        const kRad = -ry * l.u.x + rx * l.u.y;
        if (e.paar === 'zahnstange') {
          // die Zahnstange läuft mit dieser Geschwindigkeit mit: kRad · ω − v = 0
          kopplungen.push({ terme: [[M.drehkoerper(rad_), kRad], [t1.achse, -1]], eta: wirkungsgrad(m, 'zahnstange'), teile: [e.a, e.b], art: 'zahnstange' });
          continue;
        }
        // Die Schnecke (Rechtsgewinde) schiebt die Zähne bei positiver Drehung um ihre Achse u
        // um g·m/2 · ω in Richtung −u; die Umfangsgeschwindigkeit des Rades dort muss passen.
        kopplungen.push({
          terme: [[M.drehkoerper(rad_), kRad], [t1.achse, (t1.gaenge || 1) * t1.modul / 2]],
          eta: wirkungsgrad(m, 'schnecke'), teile: [e.a, e.b], art: 'schnecke', schnecke: t1.achse, rad: M.drehkoerper(rad_),
        });
      } else if (e.paar === 'reibrad' && e.art === 'greift') {
        // wie Stirnräder außen: gegensinnig; rutscht bei zu großer Umfangskraft
        const t2 = M.finde(m, e.b), schluessel = e.a + '|' + e.b;
        if (ohne.has(schluessel)) continue;
        kopplungen.push({
          terme: [[t1.achse, t1.d / 2], [t2.achse, t2.d / 2]], eta: wirkungsgrad(m, 'reibrad'), teile: [e.a, e.b], art: 'reibrad',
          zug: schluessel, radien: { [t1.achse]: t1.d / 2, [t2.achse]: t2.d / 2 }, fmax: REIBRAD_KRAFT,
        });
      } else if (e.paar === 'kegelrad' && e.art === 'greift') {
        // Teilkreise berühren sich hinter der Linienachse: lage·r_a·ω_a + r_b·ω_b = 0
        const t2 = M.finde(m, e.b);
        kopplungen.push({
          terme: [[t1.achse, e.lage * G.teilkreis(t1.modul, t1.z) / 2], [t2.achse, G.teilkreis(t2.modul, t2.z) / 2]],
          eta: wirkungsgrad(m, 'kegelrad'), teile: [e.a, e.b], art: 'kegelrad',
        });
      } else if (e.art === 'greift') {
        // Stirnräder außen: r1·ω1 + r2·ω2 = 0; Hohlrad innen: R·ωH − r·ωP = 0.
        // Läuft eine Achse auf einem Steg um, gilt das relativ zum Steg (Willis):
        // k1·(ω1 − ωS) + k2·(ω2 − ωS) = 0  →  zusätzlicher Term −(k1 + k2)·ωS
        const t2 = M.finde(m, e.b);
        const k1 = G.teilkreis(t1.modul, t1.z) / 2, k2 = (e.paar === 'hohlrad' ? -1 : 1) * G.teilkreis(t2.modul, t2.z) / 2;
        const terme = [[M.drehkoerper(t1), k1], [M.drehkoerper(t2), k2]];
        const s = stegAchse(m, M.achseVon(m, t1)) || stegAchse(m, M.achseVon(m, t2));
        if (s) terme.push([s.id, -(k1 + k2)]);
        kopplungen.push({ terme, eta: wirkungsgrad(m, 'stirnrad'), teile: [e.a, e.b], art: e.paar === 'hohlrad' ? 'hohlrad' : 'stirnrad' });
      } else if (e.art === 'zu-eng' || e.art === 'modul' || e.art === 'versetzt') {
        const t2 = M.finde(m, e.b);
        sperren.push({ achse: M.drehkoerper(t1), grund: 'klemmt', teile: [e.a, e.b] });
        sperren.push({ achse: M.drehkoerper(t2), grund: 'klemmt', teile: [e.a, e.b] });
      } else if (e.art === 'achse') {
        sperren.push({ achse: M.drehkoerper(t1), grund: 'welle', teile: [e.a, e.b] });
        sperren.push({ achse: e.b, grund: 'welle', teile: [e.a, e.b] });
      }
      // 'zu-weit': Zähne greifen kaum → rutscht durch, keine Kopplung
    }
    for (const t of m.teile) {
      if (t.typ === 'feststeller') sperren.push({ achse: t.achse, grund: 'feststeller', teile: [t.id] });
    }
    return { kopplungen, sperren };
  }

  /* Zusammenhängende Achsen über Kopplungen (ohne Sperren) */
  function verbunden(kopplungen, start) {
    const nachbarn = new Map();
    for (const k of kopplungen) {
      const ids = k.terme.map(([a]) => a);
      for (const a of ids) {
        if (!nachbarn.has(a)) nachbarn.set(a, new Set());
        for (const b of ids) if (b !== a) nachbarn.get(a).add(b);
      }
    }
    const gesehen = new Set([start]), offen = [start];
    while (offen.length) {
      for (const b of nachbarn.get(offen.pop()) || []) if (!gesehen.has(b)) { gesehen.add(b); offen.push(b); }
    }
    return gesehen;
  }

  /* Lineares Gleichungssystem A·x = b (Gauß-Jordan). Liefert x (freie Variablen = 0),
     ob es widerspruchsfrei ist, und die freien Spalten. */
  function loeseLGS(A, b, n) {
    const zeilen = A.map((z, i) => [...z, b[i]]);
    const pivot = [];
    let r = 0;
    for (let c = 0; c < n && r < zeilen.length; c++) {
      let best = r;
      for (let i = r + 1; i < zeilen.length; i++) if (Math.abs(zeilen[i][c]) > Math.abs(zeilen[best][c])) best = i;
      if (Math.abs(zeilen[best][c]) < EPS) continue;
      [zeilen[r], zeilen[best]] = [zeilen[best], zeilen[r]];
      const p = zeilen[r][c];
      for (let j = c; j <= n; j++) zeilen[r][j] /= p;
      for (let i = 0; i < zeilen.length; i++) {
        if (i === r || Math.abs(zeilen[i][c]) < EPS) continue;
        const f = zeilen[i][c];
        for (let j = c; j <= n; j++) zeilen[i][j] -= f * zeilen[r][j];
      }
      pivot.push(c);
      r++;
    }
    const widerspruch = zeilen.slice(r).some(z => Math.abs(z[n]) > 1e-7);
    const x = new Array(n).fill(0);
    pivot.forEach((c, i) => { x[c] = zeilen[i][n]; });
    const frei = [];
    for (let c = 0; c < n; c++) if (!pivot.includes(c)) frei.push(c);
    return { x, widerspruch, frei };
  }

  /* Drehfaktoren aller Achsen bezogen auf die Antriebsachse */
  function loese(m, antriebAchse, opts = {}) {
    const { kopplungen, sperren } = gleichungen(m, opts.ohne);
    const lose = m.teile.filter(M.istLose);
    const ids = [...m.achsen, ...lose].map(a => a.id);
    const index = new Map(ids.map((id, i) => [id, i]));
    const c = Object.fromEntries(ids.map(id => [id, 0]));
    if (!antriebAchse || !index.has(antriebAchse)) return { zustand: 'kein-antrieb', c, kopplungen, sperren, unbestimmt: [], grund: null };

    const n = ids.length, A = [], b = [];
    for (const k of kopplungen) {
      const z = new Array(n).fill(0);
      for (const [a, f] of k.terme) z[index.get(a)] += f;
      A.push(z); b.push(0);
    }
    for (const s of sperren) {
      const z = new Array(n).fill(0); z[index.get(s.achse)] = 1;
      A.push(z); b.push(0);
    }
    const antrieb = new Array(n).fill(0); antrieb[index.get(antriebAchse)] = 1;
    A.push(antrieb); b.push(1);

    const kette = verbunden(kopplungen, antriebAchse);
    const { x, widerspruch, frei } = loeseLGS(A, b, n);
    if (widerspruch) {
      const sperre = sperren.find(s => kette.has(s.achse));
      return { zustand: 'blockiert', c, kopplungen, sperren, unbestimmt: [], kette,
        grund: sperre ? sperre : { grund: 'ring', teile: [] } };
    }
    ids.forEach((id, i) => { c[id] = Math.abs(x[i]) < EPS ? 0 : x[i]; });
    const unbestimmt = frei.map(i => ids[i]).filter(id => kette.has(id));
    const lager = Object.fromEntries(m.achsen.map(a => [a.id, lagerWirkungsgrad(m, a)]));
    // ein loses Rad läuft auf seiner Achse: dort reibt es wie in deren Lager
    for (const t of lose) lager[t.id] = lagerWirkungsgrad(m, M.achseVon(m, t));
    return { zustand: unbestimmt.length ? 'unbestimmt' : 'ok', c, kopplungen, sperren, unbestimmt, kette, lager, grund: null };
  }

  return { WIRKUNGSGRAD, wirkungsgrad, LAGER, lagerWirkungsgrad, RIEMEN_KRAFT, REIBRAD_KRAFT, stegAchse, eingriffe, planetenRaster, EINBAU_TOLERANZ, zugmittelPruefen, scheibenRadius, gleichungen, verbunden, loeseLGS, loese };
});
