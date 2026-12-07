/* GetriebeLab – Rechenkern: Betrieb des Getriebes.
   betrieb(m) → { zustand, omega: { achseId: rad/s }, antrieb, kin, meldung }
     zustand: 'laeuft' | 'gehalten' | 'blockiert' | 'unbestimmt' | 'zu-schwach' | 'kein-antrieb'
     kraefte: { kraftmesserId: N }
   Winkelgeschwindigkeit positiv = im Uhrzeigersinn (Bildschirm, y nach unten). */
'use strict';

(function (fabrik) {
  if (typeof module === 'object' && module.exports) {
    module.exports = fabrik(require('./kinematik.js'));
  } else {
    (globalThis.GL = globalThis.GL || {}).physik = fabrik(GL.kinematik);
  }
})(function (K) {

  const ANTRIEBE = ['kurbel'];
  const UPM = 2 * Math.PI / 60;   // 1 U/min in rad/s
  const ORTSFAKTOR = 9.81;        // N/kg (Arbeitsblatt rundet: 100 g ≈ 1 N)

  /* Wirkungsgrad vom Antrieb bis zu jeder Achse: Produkt entlang der Kopplungen (Breitensuche) */
  function wirkungsgrade(kin, antriebAchse) {
    const eta = { [antriebAchse]: 1 };
    const offen = [antriebAchse];
    while (offen.length) {
      const a = offen.shift();
      for (const k of kin.kopplungen) {
        const ids = k.terme.map(([x]) => x);
        if (!ids.includes(a)) continue;
        for (const b of ids) if (!(b in eta)) { eta[b] = eta[a] * k.eta; offen.push(b); }
      }
    }
    return eta;
  }

  /* Drehmoment, das der Antrieb in seiner Drehrichtung s (±1) aufbringen muss.
     lasten: [{ achse, T }] – T in Nm, positiv = wirkt im Uhrzeigersinn.
     Leistung zur Last p = −T·c·s: nimmt die Last Leistung auf (p > 0), wird durch η geteilt,
     gibt sie Leistung ab (Gewicht sinkt), wird mit η multipliziert. */
  function momentBedarf(kin, eta, lasten, s) {
    let bedarf = 0;
    for (const l of lasten) {
      const c = kin.c[l.achse] || 0;
      if (c === 0) continue;
      const p = -l.T * c * s, e = eta[l.achse] || 1;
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

  /* Lasten: Gewichte an Seiltrommeln (am Boden liegend: keine Last). T > 0 = im Uhrzeigersinn. */
  function lasten(m, drehwinkel = {}) {
    return m.teile
      .filter(t => t.typ === 'seiltrommel' && !amBoden(t, drehwinkel))
      .map(t => ({ achse: t.achse, T: (t.masse / 1000) * ORTSFAKTOR * (t.radius / 1000), teil: t.id }));
  }

  const liste = ids => ids.length > 1 ? ids.slice(0, -1).join(', ') + ' und ' + ids[ids.length - 1] : ids[0];

  function blockadeText(grund) {
    if (grund.grund === 'feststeller') return `Das Getriebe ist blockiert: Feststeller ${grund.teile[0]} hält eine Achse im Kraftfluss fest.`;
    if (grund.grund === 'klemmt') return `Das Getriebe ist blockiert: ${grund.teile[0]} und ${grund.teile[1]} klemmen.`;
    if (grund.grund === 'welle') return `Das Getriebe ist blockiert: ${grund.teile[0]} stößt an die Welle von Achse ${grund.teile[1]}.`;
    return 'Das Getriebe ist blockiert: Die Räder bilden einen geschlossenen Ring und halten sich gegenseitig fest.';
  }

  /* Kraft am Kraftmesser aus dem Moment an seiner Achse (Hebel in cm) */
  const kraftAus = (km, moment) => Math.abs(moment) / (km.hebel / 100);

  /* Betrieb. opts.drehwinkel: { achseId: Winkel } (für die Seillänge) */
  function betrieb(m, opts = {}) {
    const drehwinkel = opts.drehwinkel || {};
    const omega = Object.fromEntries(m.achsen.map(a => [a.id, 0]));
    const kraftmesser = m.teile.filter(t => t.typ === 'kraftmesser');
    const kraefte = Object.fromEntries(kraftmesser.map(k => [k.id, 0]));
    const last = lasten(m, drehwinkel);
    const antriebe = m.teile.filter(t => ANTRIEBE.includes(t.typ));
    if (!antriebe.length) {
      const ergebnis = { zustand: 'kein-antrieb', omega, kraefte, antrieb: null, kin: null,
        meldung: 'Kein Antrieb – setze eine Handkurbel auf eine Achse.' };
      // Hält ein Kraftmesser ein Gewicht? (z.B. Schnurmethode)
      for (const km of kraftmesser) {
        const kin = K.loese(m, km.achse);
        if (kin.zustand === 'blockiert') continue;
        const eta = wirkungsgrade(kin, km.achse);
        const moment = last.reduce((s, l) => s + l.T * (kin.c[l.achse] || 0) * (eta[l.achse] || 1), 0);
        if (Math.abs(moment) > 0) {
          kraefte[km.id] = kraftAus(km, moment);
          ergebnis.zustand = 'gehalten';
          ergebnis.meldung = `Kraftmesser ${km.id} hält das Gewicht.`;
          break;
        }
      }
      return ergebnis;
    }
    const an = antriebe[0];
    const kin = K.loese(m, an.achse);
    const ergebnis = { zustand: 'laeuft', omega, kraefte, antrieb: an, kin, meldung: '' };
    if (antriebe.length > 1) ergebnis.meldung = `Mehrere Antriebe – es zählt nur ${an.id}. `;
    if (kin.zustand === 'blockiert') {
      ergebnis.zustand = 'blockiert';
      ergebnis.meldung += blockadeText(kin.grund);
      return ergebnis;
    }
    // Reicht die Kraft an der Kurbel für die Lasten?
    const eta = wirkungsgrade(kin, an.achse);
    const bedarf = momentBedarf(kin, eta, lasten(m), an.richtung);
    ergebnis.eta = eta;
    ergebnis.momentBedarf = bedarf;
    ergebnis.momentAntrieb = (an.kraft ?? 10) * an.hebel / 100;   // F · r, Hebel in cm
    // Ein Kraftmesser im Kraftfluss hält das Getriebe fest: statische Messung
    const halter = kraftmesser.filter(k => (kin.c[k.achse] || 0) !== 0);
    if (halter.length) {
      const km = halter[0];
      kraefte[km.id] = kraftAus(km, haltemoment(kin, eta, km.achse, ergebnis.momentAntrieb - bedarf));
      ergebnis.zustand = 'gehalten';
      ergebnis.meldung += `Kraftmesser ${km.id} hält das Getriebe fest.`;
      if (halter.length > 1) ergebnis.meldung += ` Es misst nur ${km.id} – mehrere Kraftmesser halten gleichzeitig fest.`;
      return ergebnis;
    }
    if (bedarf > ergebnis.momentAntrieb + 1e-12) {
      ergebnis.zustand = 'zu-schwach';
      ergebnis.meldung += `Die Kraft an der Kurbel ${an.id} reicht nicht – das Getriebe bleibt stehen.`;
      return ergebnis;
    }
    const omegaAn = an.richtung * an.n * UPM;
    for (const id in kin.c) omega[id] = kin.c[id] * omegaAn;
    if (kin.zustand === 'unbestimmt') {
      ergebnis.zustand = 'unbestimmt';
      ergebnis.meldung += `Achse ${liste(kin.unbestimmt)} kann sich frei mitdrehen – das Getriebe ist nicht eindeutig. Halte ein Teil fest.`;
    }
    return ergebnis;
  }

  return { UPM, ORTSFAKTOR, SEIL_START, SEIL_BODEN, wirkungsgrade, momentBedarf, haltemoment, lasten, seillaenge, seilOben, amBoden, betrieb };
});
