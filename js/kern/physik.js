/* GetriebeLab – Rechenkern: Betrieb des Getriebes.
   betrieb(m) → { zustand, omega: { achseId (oder id eines losen Rads): rad/s }, antrieb, kin, meldung }
     zustand: 'laeuft' | 'gehalten' | 'sinkt' | 'steht' | 'blockiert' | 'unbestimmt' | 'zu-schwach' | 'kein-antrieb'
     kraefte: { kraftmesserId: N }
   Winkelgeschwindigkeit positiv = im Uhrzeigersinn (Bildschirm, y nach unten). */
'use strict';

(function (fabrik) {
  if (typeof module === 'object' && module.exports) {
    module.exports = fabrik(require('./kinematik.js'), require('./modell.js'));
  } else {
    (globalThis.GL = globalThis.GL || {}).physik = fabrik(GL.kinematik, GL.modell);
  }
})(function (K, M) {

  const ANTRIEBE = ['kurbel', 'motor', 'zahnstange'];

  /* Motoren bei 3 V: Anhaltemoment M0 (Nm) und Leerlaufdrehzahl n0 (U/min) an der Abtriebswelle.
     Getriebemotoren: Kleinmotor mit eingebautem Getriebe (i, η). Beide Werte ∝ Spannung.
     Die Werte werden in der Oberfläche nicht angezeigt – die Schüler messen sie. */
  const KLEINMOTOR = { M0: 0.008, n0: 6000 };
  const MOTOREN = {
    motor: { name: 'Kleinmotor', M0: KLEINMOTOR.M0, n0: KLEINMOTOR.n0 },
    gm12: { name: 'Getriebemotor 11,6:1', M0: KLEINMOTOR.M0 * 11.6 * 0.6, n0: KLEINMOTOR.n0 / 11.6 },
    gm84: { name: 'Getriebemotor 84:1', M0: KLEINMOTOR.M0 * 84 * 0.5, n0: KLEINMOTOR.n0 / 84 },
  };
  function motorKennwerte(t) {
    const k = MOTOREN[t.art] || MOTOREN.motor, f = (t.spannung ?? 3) / 3;
    return { M0: k.M0 * f, n0: k.n0 * f };
  }
  /* Drehsinn eines Teils: „im Uhrzeigersinn“ heißt bei Achsen aus dem Bild: so, wie man draufschaut.
     Bei Linienachsen schaut man von außen auf das nähere Achsende; vom Ende bei −u aus gesehen ist
     die positive Drehung (Rechtsschraube um u) im Uhrzeigersinn, vom anderen Ende aus dagegen. */
  function drehsinn(m, t) {
    if (t.typ === 'zahnstange') return 1;   // Schieberichtung +1 = in Richtung u (nach rechts bzw. unten)
    const a = m.achsen.find(x => x.id === t.achse);
    if (!a || (a.lage !== 'h' && a.lage !== 'v')) return 1;
    return (t.pos || 0) <= 0 ? 1 : -1;
  }
  const aktiv = t => t.typ === 'kurbel' || (t.typ === 'motor' && t.an !== false) || (t.typ === 'zahnstange' && t.ende === 'hand');
  /* Größtes Moment, das der Antrieb aufbringt (Kurbel: F · r, Motor: Anhaltemoment).
     Zahnstange: Geschwindigkeit in mm/s, daher Kraft in N je 1000 (N·m pro mm) */
  const antriebsmoment = t => (t.typ === 'motor' ? motorKennwerte(t).M0
    : t.typ === 'zahnstange' ? (t.kraft ?? 10) / 1000 : (t.kraft ?? 10) * t.hebel / 100);
  const SINKGESCHWINDIGKEIT = 20;   // mm/s, mit der ein ungehaltenes Gewicht herunterläuft (gebremst)
  const UPM = 2 * Math.PI / 60;   // 1 U/min in rad/s
  const ORTSFAKTOR = 9.81;        // N/kg (Arbeitsblatt rundet: 100 g ≈ 1 N)

  /* Kraftfluss vom Antrieb aus (Breitensuche entlang der Kopplungen):
     eta    – Wirkungsgrad bis zu jeder Achse (Produkt der Eingriffe und der Lager aller Achsen auf dem Weg)
     hinter – Achsen hinter einer Schnecke (dort kann eine Last nichts zurückgeben)
     rueck  – Schneckenstufen, bei denen das Rad die Schnecke drehen müsste (Selbsthemmung) */
  function kraftfluss(kin, start) {
    const lager = id => (kin.lager && kin.lager[id]) || 1;
    const eta = { [start]: lager(start) }, hinter = new Set(), rueck = [], vor = {};
    const offen = [start];
    while (offen.length) {
      const a = offen.shift();
      for (const k of kin.kopplungen) {
        const ids = k.terme.map(([x]) => x);
        if (!ids.includes(a)) continue;
        for (const b of ids) {
          if (b in eta) continue;
          eta[b] = eta[a] * k.eta * lager(b);
          vor[b] = k;   // über diese Kopplung kommt die Kraft an
          offen.push(b);
          if (hinter.has(a) || (k.art === 'schnecke' && a === k.schnecke)) hinter.add(b);
          if (k.art === 'schnecke' && a === k.rad && b === k.schnecke) rueck.push(k);
        }
      }
    }
    return { eta, hinter, rueck, vor };
  }

  /* Schlupf: Welcher Riemen müsste mehr Kraft übertragen, als seine Reibung hergibt?
     q = Achse hinter dem Riemen, D = alle Achsen dahinter. Kraft im Riemen = Moment an q / Radius an q. */
  function rutschenderRiemen(m, kin, fluss, an, last, kraftmesser, s) {
    for (const k of kin.kopplungen) {
      if (!(k.fmax < Infinity)) continue;
      const [p, q] = fluss.vor[k.terme[1][0]] === k ? [k.terme[0][0], k.terme[1][0]]
        : fluss.vor[k.terme[0][0]] === k ? [k.terme[1][0], k.terme[0][0]] : [null, null];
      if (!q || !kin.c[q]) continue;
      const D = K.verbunden(kin.kopplungen.filter(x => x !== k), q);
      if (D.has(p)) continue;   // Riemen in einem geschlossenen Ring: dort nicht prüfen
      const km = kraftmesser.find(x => D.has(x.achse) && (kin.c[x.achse] || 0) !== 0);
      // hält ein Kraftmesser dahinter fest, steht alles still: ohne Reibungsverluste (η = 1)
      const Mq = km
        ? (antriebsmoment(an) - momentBedarf(kin, STATISCH, last.filter(l => !D.has(l.achse)), s, fluss.hinter)) / Math.abs(kin.c[q])
        : momentBedarf(kin, fluss.eta, last.filter(l => D.has(l.achse)), s, fluss.hinter) * fluss.eta[q] / Math.abs(kin.c[q]);
      const rq = k.radien[q] / 1000;
      if (Mq / rq > k.fmax) return { k, p, q, D, rp: k.radien[p] / 1000, rq };
    }
    return null;
  }

  /* Hinter einem rutschenden Riemen: Kraftmesser messen die Reibung, schwere Gewichte sinken */
  function hinterSchlupf(m, r, ohne, last, kraftmesser, omega, kraefte) {
    const kin2 = K.loese(m, r.q, { ohne }), MqMax = r.k.fmax * r.rq;
    const km = kraftmesser.find(x => r.D.has(x.achse) && (kin2.c[x.achse] || 0) !== 0);
    if (km) {
      kraefte[km.id] = kraftAus(km, MqMax / Math.abs(kin2.c[km.achse]));   // dahinter steht alles still
      return '';
    }
    const hier = last.filter(l => r.D.has(l.achse) && (kin2.c[l.achse] || 0) !== 0);
    const Tq = hier.reduce((sum, l) => sum + l.T * kin2.c[l.achse], 0);
    if (!hier.length || Math.abs(Tq) <= MqMax) return '';
    const schwer = hier.reduce((x, y) => (Math.abs(y.T) > Math.abs(x.T) ? y : x));
    const w = Math.sign(schwer.T) * SINKGESCHWINDIGKEIT / schwer.hebel;
    for (const id of kin2.kette) omega[id] = kin2.c[id] / kin2.c[schwer.achse] * w;
    return ` Das Gewicht an ${schwer.teil} sinkt.`;
  }
  /* Im Stillstand (ein Kraftmesser hält fest) gibt es keine Reibungsverluste: Der Wirkungsgrad beschreibt
     Leistungsverluste und wirkt nur, wenn sich das Getriebe dreht. Leeres eta-Objekt = überall η = 1. */
  const STATISCH = Object.freeze({});
  const wirkungsgrade = (kin, start) => kraftfluss(kin, start).eta;

  /* Drehmoment, das der Antrieb in seiner Drehrichtung s (±1) aufbringen muss.
     lasten: [{ achse, T }] – T in Nm, positiv = wirkt im Uhrzeigersinn.
     Leistung zur Last p = −T·c·s: nimmt die Last Leistung auf (p > 0), wird durch η geteilt,
     gibt sie Leistung ab (Gewicht sinkt), wird mit η multipliziert. */
  function momentBedarf(kin, eta, lasten, s, gehemmt = new Set()) {
    let bedarf = 0;
    for (const l of lasten) {
      const c = kin.c[l.achse] || 0;
      if (c === 0) continue;
      const p = -l.T * c * s, e = eta[l.achse] || 1;
      // hinter einer Schnecke kann ein sinkendes Gewicht den Antrieb nicht schieben (Selbsthemmung)
      if (p < 0 && gehemmt.has(l.achse)) continue;
      bedarf += p > 0 ? p / e : p * e;
    }
    return bedarf;
  }

  /* Drehmoment an einer festgehaltenen Achse, wenn der Antrieb mit M_an drückt */
  function haltemoment(kin, eta, achse, mAn) {
    const c = kin.c[achse] || 0;
    return c === 0 ? 0 : mAn * (eta[achse] || 1) / Math.abs(c);
  }

  /* Seiltrommel: Seil hängt rechts. Dreht die Achse im Uhrzeigersinn (Winkel wächst), wird das
     Seil länger und das Gewicht sinkt. Länge in mm ab Trommelmitte. */
  const SEIL_START = 80, SEIL_BODEN = 140;
  const seillaenge = (t, drehwinkel) => SEIL_START + t.radius * (drehwinkel[t.achse] || 0);
  const seilOben = t => t.radius + 6;
  const amBoden = (t, drehwinkel) => seillaenge(t, drehwinkel) >= SEIL_BODEN;

  /* Lasten: Gewichte an Seiltrommeln (am Boden liegend: keine Last). T > 0 = im Uhrzeigersinn.
     Gewicht an einer senkrechten Zahnstange: zieht nach unten (+u), Kraft in N je 1000 (Weg in mm).
     hebel: Weg des Gewichts in mm je Einheit der Achse (Trommelradius bzw. 1 bei der Zahnstange) */
  function lasten(m, drehwinkel = {}) {
    const liste = [];
    for (const t of m.teile) {
      if (t.typ === 'seiltrommel' && t.ende !== 'kraftmesser' && !amBoden(t, drehwinkel)) {
        liste.push({ achse: t.achse, T: (t.masse / 1000) * ORTSFAKTOR * (t.radius / 1000), teil: t.id, hebel: t.radius });
      } else if (t.typ === 'zahnstange' && t.ende === 'gewicht') {
        const a = m.achsen.find(x => x.id === t.achse);
        if (a && a.lage === 'v') liste.push({ achse: t.achse, T: (t.masse / 1000) * ORTSFAKTOR / 1000, teil: t.id, hebel: 1 });
      }
    }
    return liste;
  }

  /* Zahnstange am Ende: aus der Führung gelaufen oder kein Ritzel mehr im Eingriff */
  function zahnstangeAmEnde(m, t, drehwinkel = {}) {
    const a = m.achsen.find(x => x.id === t.achse);
    if (!a) return false;
    const weg = drehwinkel[t.achse] || 0, mitte = (t.pos || 0) + weg;
    if (Math.abs(mitte) > a.laenge / 2) return true;
    const u = a.lage === 'v' ? { x: 0, y: 1 } : { x: 1, y: 0 };
    for (const e of K.eingriffe(m)) {
      if (e.paar !== 'zahnstange' || e.a !== t.id || e.art !== 'greift') continue;
      const r = m.teile.find(x => x.id === e.b), ra = m.achsen.find(x => x.id === r.achse);
      const entlang = (ra.x - a.x) * u.x + (ra.y - a.y) * u.y;
      if (Math.abs(entlang - mitte) > t.laenge / 2) return true;
    }
    return false;
  }

  const liste = ids => ids.length > 1 ? ids.slice(0, -1).join(', ') + ' und ' + ids[ids.length - 1] : ids[0];

  function blockadeText(grund) {
    if (grund.grund === 'feststeller') return `Das Getriebe ist blockiert: Feststeller ${grund.teile[0]} hält eine Achse im Kraftfluss fest.`;
    if (grund.grund === 'klemmt') return `Das Getriebe ist blockiert: ${grund.teile[0]} und ${grund.teile[1]} klemmen.`;
    if (grund.grund === 'welle') return `Das Getriebe ist blockiert: ${grund.teile[0]} stößt an die Welle von Achse ${grund.teile[1]}.`;
    return 'Das Getriebe ist blockiert: Die Räder bilden einen geschlossenen Ring und halten sich gegenseitig fest.';
  }

  /* Kraft am Kraftmesser aus dem Moment an seiner Achse: Hebelstange (cm), Schnur auf Trommel oder
     Welle (Radius in mm, Schnurmethode), Zahnstange (N je 1000) */
  const kraftAus = (km, moment) => (km.typ === 'zahnstange' ? Math.abs(moment) * 1000
    : km.typ === 'seiltrommel' ? Math.abs(moment) / (km.radius / 1000)
    : Math.abs(moment) / (km.hebel / 100));

  /* Ein angetriebenes Getriebe (alle Achsen, die mit dem Antrieb gekoppelt sind) */
  function teilBetrieb(m, an, last, kraftmesser, omega, kraefte) {
    const s = an.richtung * drehsinn(m, an);
    // Riemen, die durchrutschen, nacheinander aus dem Kraftfluss nehmen
    const ohne = new Set(), schlupf = [];
    let kin, fluss;
    for (let runde = 0; runde < 10; runde++) {
      kin = K.loese(m, an.achse, { ohne });
      if (kin.zustand === 'blockiert') break;
      fluss = kraftfluss(kin, an.achse);
      if (fluss.rueck.length) break;
      const r = rutschenderRiemen(m, kin, fluss, an, last, kraftmesser, s);
      if (!r) break;
      ohne.add(r.k.zug);
      schlupf.push(r);
    }
    const e = { zustand: 'laeuft', antrieb: an, kin, meldung: '', gehalten: new Set() };
    if (kin.zustand === 'blockiert') {
      e.zustand = 'blockiert';
      e.meldung = blockadeText(kin.grund);
      return e;
    }
    const eta = fluss.eta;
    if (fluss.rueck.length) {
      const [sn, rad] = fluss.rueck[0].teile;
      e.zustand = 'blockiert';
      e.meldung = `Selbsthemmung: Das Schneckenrad ${rad} kann die Schnecke ${sn} nicht drehen – das Getriebe bleibt stehen.`;
      return e;
    }
    let bedarf = momentBedarf(kin, eta, last, s, fluss.hinter);
    // ein rutschender Riemen bremst mit seiner Reibung die antreibende Scheibe
    for (const r of schlupf) bedarf += r.k.fmax * r.rp * Math.abs(kin.c[r.p] || 0) / (eta[r.p] || 1);
    Object.assign(e, { eta, momentBedarf: bedarf, momentAntrieb: antriebsmoment(an) });
    // Ein Kraftmesser im Kraftfluss hält das Getriebe fest: statische Messung
    const halter = kraftmesser.filter(k => (kin.c[k.achse] || 0) !== 0);
    if (halter.length) {
      const km = halter[0];
      // statisch: Lasten und Reibung des rutschenden Riemens ohne Wirkungsgrad
      let statisch = momentBedarf(kin, STATISCH, last, s, fluss.hinter);
      for (const r of schlupf) statisch += r.k.fmax * r.rp * Math.abs(kin.c[r.p] || 0);
      kraefte[km.id] = kraftAus(km, haltemoment(kin, STATISCH, km.achse, e.momentAntrieb - statisch));
      e.zustand = 'gehalten';
      e.meldung = `Kraftmesser ${km.id} hält das Getriebe fest.`;
      if (halter.length > 1) e.meldung += ` Es misst nur ${km.id} – mehrere Kraftmesser halten gleichzeitig fest.`;
      return e;
    }
    if (bedarf >= e.momentAntrieb - 1e-12 && bedarf > 0) {
      e.zustand = 'zu-schwach';
      e.meldung = an.typ === 'motor'
        ? `Der Motor ${an.id} schafft die Last nicht – er bleibt stehen.`
        : an.typ === 'zahnstange' ? `Die Kraft an der Zahnstange ${an.id} reicht nicht – das Getriebe bleibt stehen.`
        : `Die Kraft an der Kurbel ${an.id} reicht nicht – das Getriebe bleibt stehen.`;
      return e;
    }
    // Kurbel: eingestellte Drehzahl. Motor: Kennlinie n = n0 · (1 − M / M0)
    let n = an.n;
    if (an.typ === 'motor') {
      const k = motorKennwerte(an);
      n = Math.min(2 * k.n0, k.n0 * (1 - bedarf / k.M0));
    }
    e.drehzahlAntrieb = n;
    if (an.typ === 'zahnstange') n = an.v ?? 10;   // mm/s
    const omegaAn = s * n * (an.typ === 'zahnstange' ? 1 : UPM);
    for (const id of kin.kette) omega[id] = kin.c[id] * omegaAn;
    for (const r of schlupf) {
      const was = r.k.art === 'reibrad' ? `Die Reibräder ${r.k.teile.join(' und ')} rutschen` : `Der Riemen ${r.k.zug} rutscht`;
      e.meldung += `${was} durch (Schlupf).` + hinterSchlupf(m, r, ohne, last, kraftmesser, omega, kraefte) + ' ';
      for (const a of r.D) e.gehalten.add(a);
    }
    e.meldung = e.meldung.trim();
    e.schlupf = schlupf.map(r => r.k.zug);
    if (kin.zustand === 'unbestimmt') {
      e.zustand = 'unbestimmt';
      e.meldung = `${M.istAchse(m, kin.unbestimmt[0]) ? 'Achse' : 'Rad'} ${liste(kin.unbestimmt)} kann sich frei mitdrehen – das Getriebe ist nicht eindeutig. Halte ein Teil fest.`;
    }
    return e;
  }

  /* Gewichte an Getrieben ohne Antrieb: hält ein Kraftmesser sie, oder sinken sie? */
  function ohneAntrieb(m, last, kraftmesser, omega, kraefte) {
    const ergebnisse = [];
    let rest = [...last];
    while (rest.length) {
      const schwer = rest.reduce((x, y) => (Math.abs(y.T) > Math.abs(x.T) ? y : x));
      const kin = K.loese(m, schwer.achse);
      const hier = rest.filter(l => (kin.c[l.achse] || 0) !== 0 || l.achse === schwer.achse);
      rest = rest.filter(l => !hier.includes(l));
      const e = { zustand: 'sinkt', antrieb: null, kin, meldung: '' };
      ergebnisse.push(e);
      if (kin.zustand === 'blockiert') {
        e.zustand = 'steht';
        e.meldung = `Das Gewicht an ${schwer.teil} hängt, das Getriebe ist blockiert.`;
        continue;
      }
      const rueck = kraftfluss(kin, schwer.achse).rueck;
      if (rueck.length) {
        e.zustand = 'steht';
        e.meldung = `Die Schnecke ${rueck[0].teile[0]} hält das Gewicht an ${schwer.teil} fest (Selbsthemmung).`;
        continue;
      }
      // Kraftmesser im selben Getriebe hält das Gewicht (z.B. Schnurmethode)
      const km = kraftmesser.find(k => (kin.c[k.achse] || 0) !== 0);
      if (km) {
        const k2 = K.loese(m, km.achse);   // statisch: ohne Wirkungsgrad
        const moment = hier.reduce((s, l) => s + l.T * (k2.c[l.achse] || 0), 0);
        kraefte[km.id] = kraftAus(km, moment);
        e.zustand = 'gehalten';
        e.meldung = `Kraftmesser ${km.id} hält das Gewicht.`;
        continue;
      }
      // Nichts hält das Gewicht: es sinkt und dreht das Getriebe rückwärts
      const w = Math.sign(schwer.T) * SINKGESCHWINDIGKEIT / schwer.hebel;
      for (const id of kin.kette) omega[id] = kin.c[id] * w;
      e.meldung = `Das Gewicht an ${schwer.teil} sinkt – nichts hält es fest.`;
    }
    return ergebnisse;
  }

  /* Betrieb aller Getriebe auf der Fläche. Jeder Antrieb treibt das Getriebe, mit dem er
     gekoppelt ist; getrennte Aufbauten laufen unabhängig voneinander.
     opts.drehwinkel: { achseId: Winkel } (für die Seillänge) */
  function betrieb(m, opts = {}) {
    const drehwinkel = opts.drehwinkel || {};
    const omega = Object.fromEntries([...m.achsen, ...m.teile.filter(M.istLose)].map(a => [a.id, 0]));
    const kraftmesser = m.teile.filter(t => t.typ === 'kraftmesser' || (t.typ === 'zahnstange' && t.ende === 'kraftmesser')
      || (t.typ === 'seiltrommel' && t.ende === 'kraftmesser'));
    const kraefte = Object.fromEntries(kraftmesser.map(k => [k.id, 0]));
    const last = lasten(m, drehwinkel);
    const antriebe = m.teile.filter(t => ANTRIEBE.includes(t.typ) && aktiv(t));

    const teile = [], belegt = new Set(), hinweise = [];
    for (const an of antriebe) {
      if (belegt.has(an.achse)) {
        hinweise.push(`${an.id} treibt dasselbe Getriebe wie ein anderer Antrieb und zählt nicht.`);
        continue;
      }
      const e = teilBetrieb(m, an, last, kraftmesser, omega, kraefte);
      for (const a of e.kin.kette) belegt.add(a);
      for (const a of e.gehalten || []) belegt.add(a);   // hinter einem rutschenden Riemen
      teile.push(e);
    }
    teile.push(...ohneAntrieb(m, last.filter(l => !belegt.has(l.achse)),
      kraftmesser.filter(k => !belegt.has(k.achse)), omega, kraefte));

    if (!teile.length) {
      return { zustand: 'kein-antrieb', omega, kraefte, antrieb: null, kin: null, teile,
        meldung: m.teile.some(t => t.typ === 'motor') ? 'Der Motor ist aus.' : 'Kein Antrieb – setze eine Handkurbel oder einen Motor auf eine Achse.' };
    }
    const meldung = [...hinweise, ...teile.map(e => e.meldung)].filter(Boolean).join(' ');
    return Object.assign({}, teile[0], { omega, kraefte, teile, meldung });
  }

  return { UPM, ORTSFAKTOR, MOTOREN, motorKennwerte, drehsinn, SINKGESCHWINDIGKEIT, kraftfluss, zahnstangeAmEnde, SEIL_START, SEIL_BODEN, wirkungsgrade, momentBedarf, haltemoment, lasten, seillaenge, seilOben, amBoden, betrieb };
});
