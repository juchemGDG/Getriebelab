/* GetriebeLab – Rechenkern: Geometrie der Stirnräder.

   Bezeichnungen wie im LernBaustein Getriebe 1:
     Modul m, Zähnezahl z
     Teilkreisdurchmesser d  = m · z
     Kopfkreisdurchmesser da = m · (z + 2)
     Fußkreisdurchmesser  df = m · (z − 2,5)
   Zwei Stirnräder laufen, wenn die Moduln gleich sind und sich die Teilkreise berühren:
     Achsabstand a = (d1 + d2) / 2
   Winkel im Bildschirm-Koordinatensystem (y nach unten), Bogenmaß. */
'use strict';

(function (fabrik) {
  const modul = fabrik();
  if (typeof module === 'object' && module.exports) module.exports = modul;
  else (globalThis.GL = globalThis.GL || {}).geometrie = modul;
})(function () {

  const MODULE = [1, 2];
  const ZAHNZAHLEN = [10, 15, 20, 25, 30, 40, 50, 60];
  const TOLERANZ = 0.15;   // erlaubte Abweichung vom Soll-Achsabstand in Vielfachen des Moduls
  const ACHSRADIUS = 2;    // Wellen mit 4 mm Durchmesser

  const teilkreis = (m, z) => m * z;
  const kopfkreis = (m, z) => m * (z + 2);
  const fusskreis = (m, z) => m * (z - 2.5);
  const achsabstand = (d1, d2) => (d1 + d2) / 2;

  /* Eingriff zweier Stirnräder r = { x, y, m, z }:
     art = 'keiner'  – berühren sich nicht
           'greift'  – laufen sauber ineinander
           'zu-eng'  – Achsen zu nah: klemmt
           'zu-weit' – Zähne greifen kaum: rattert/rutscht durch
           'modul'   – Zähne berühren sich, aber Moduln verschieden: passen nicht
     punkt = Berührpunkt auf der Verbindungslinie (für Markierungen) */
  function eingriff(r1, r2) {
    const dx = r2.x - r1.x, dy = r2.y - r1.y;
    const abstand = Math.hypot(dx, dy);
    const ra1 = kopfkreis(r1.m, r1.z) / 2, ra2 = kopfkreis(r2.m, r2.z) / 2;
    const d1 = teilkreis(r1.m, r1.z), d2 = teilkreis(r2.m, r2.z);
    const soll = achsabstand(d1, d2);
    const ergebnis = { art: 'keiner', abstand, soll, punkt: null };
    if (abstand < 1e-9 || abstand >= ra1 + ra2 - 1e-9) return ergebnis;
    // Berührpunkt: dort, wo sich die Teilkreise (anteilig) treffen
    const t = (d1 / (d1 + d2));
    ergebnis.punkt = { x: r1.x + dx * t, y: r1.y + dy * t };
    if (r1.m !== r2.m) ergebnis.art = 'modul';
    else if (Math.abs(abstand - soll) <= TOLERANZ * r1.m) ergebnis.art = 'greift';
    else ergebnis.art = abstand < soll ? 'zu-eng' : 'zu-weit';
    return ergebnis;
  }

  /* Ragt ein Rad r = { x, y, m, z } über eine fremde Achse {x, y}? Dann stößt es an die Welle. */
  function stoesstAnAchse(r, achse) {
    return Math.hypot(achse.x - r.x, achse.y - r.y) < kopfkreis(r.m, r.z) / 2 + ACHSRADIUS;
  }

  /* Umriss eines Stirnrads als SVG-Pfad um (0, 0); Zahn 0 zeigt in Richtung +x.
     Vereinfachte trapezförmige Zähne – zum Zählen und für den Eindruck genügt das. */
  function zahnradPfad(m, z) {
    const ra = kopfkreis(m, z) / 2, r = teilkreis(m, z) / 2, rf = fusskreis(m, z) / 2;
    const tau = 2 * Math.PI / z;
    const punkt = (rad, w) => `${(rad * Math.cos(w)).toFixed(3)} ${(rad * Math.sin(w)).toFixed(3)}`;
    const teile = [];
    for (let i = 0; i < z; i++) {
      const w = i * tau;
      teile.push(punkt(rf, w - 0.36 * tau), punkt(r, w - 0.25 * tau), punkt(ra, w - 0.13 * tau),
        punkt(ra, w + 0.13 * tau), punkt(r, w + 0.25 * tau), punkt(rf, w + 0.36 * tau));
    }
    return 'M ' + teile.join(' L ') + ' Z';
  }

  /* Drehlage (Phase) von Rad 2, damit seine Lücke dort liegt, wo Rad 1 einen Zahn hat.
     phi = Winkel von Zahn 0. c1, c2 = Mittelpunkte. */
  function phaseImEingriff(phi1, z1, c1, c2, z2) {
    const theta = Math.atan2(c2.y - c1.y, c2.x - c1.x);
    const tau1 = 2 * Math.PI / z1, tau2 = 2 * Math.PI / z2;
    let u1 = ((theta - phi1) / tau1) % 1;
    if (u1 < 0) u1 += 1;
    return theta + Math.PI - (0.5 - u1) * tau2;
  }

  /* Einrasten: Punkt p auf den nächsten Kreis {x, y, r} ziehen, wenn er näher als `weite` liegt.
     Liegt p nahe an zwei Kreisen, wird ein naher Schnittpunkt bevorzugt (z.B. Rad zwischen zwei Rädern). */
  function fangeAufKreise(p, kreise, weite) {
    const nah = kreise
      .map(k => ({ k, fehler: Math.abs(Math.hypot(p.x - k.x, p.y - k.y) - k.r) }))
      .filter(e => e.fehler <= weite)
      .sort((a, b) => a.fehler - b.fehler);
    if (!nah.length) return null;
    for (let i = 0; i < nah.length; i++) {
      for (let j = i + 1; j < nah.length; j++) {
        const s = schnittpunkte(nah[i].k, nah[j].k)
          .filter(q => Math.hypot(q.x - p.x, q.y - p.y) <= 2 * weite)
          .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
        if (s.length) return s[0];
      }
    }
    const k = nah[0].k, d = Math.hypot(p.x - k.x, p.y - k.y);
    if (d < 1e-9) return { x: k.x + k.r, y: k.y };
    return { x: k.x + (p.x - k.x) * k.r / d, y: k.y + (p.y - k.y) * k.r / d };
  }

  function schnittpunkte(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < 1e-9 || d > a.r + b.r || d < Math.abs(a.r - b.r)) return [];
    const l = (a.r * a.r - b.r * b.r + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, a.r * a.r - l * l));
    const mx = a.x + dx * l / d, my = a.y + dy * l / d;
    return [{ x: mx - dy * h / d, y: my + dx * h / d }, { x: mx + dy * h / d, y: my - dx * h / d }];
  }

  /* Achsen in der Bildebene („Linienachsen“): lage 'h' = waagrecht, 'v' = senkrecht, sonst zeigt
     die Achse aus dem Bild heraus. (x, y) ist die Mitte, laenge in mm.
     u = Richtung der Achse, n = quer dazu; positive Drehung = Rechtsschraube um u. */
  const LAGEN = { h: { u: { x: 1, y: 0 }, n: { x: 0, y: 1 } }, v: { u: { x: 0, y: 1 }, n: { x: 1, y: 0 } } };
  const istLinie = achse => !!(achse && LAGEN[achse.lage]);
  function linie(achse) {
    const { u, n } = LAGEN[achse.lage], h = (achse.laenge || 80) / 2;
    return { u, n, h,
      a: { x: achse.x - u.x * h, y: achse.y - u.y * h },
      b: { x: achse.x + u.x * h, y: achse.y + u.y * h },
      punkt: (pos, quer = 0) => ({ x: achse.x + u.x * pos + n.x * quer, y: achse.y + u.y * pos + n.y * quer }) };
  }
  /* Lage eines Punktes zu einer Linienachse: pos = Stelle auf der Achse (begrenzt), abstand = quer dazu */
  function aufLinie(achse, p) {
    const l = linie(achse);
    const dx = p.x - achse.x, dy = p.y - achse.y;
    const roh = dx * l.u.x + dy * l.u.y, pos = Math.max(-l.h, Math.min(l.h, roh));
    const q = l.punkt(pos);
    return { pos, quer: dx * l.n.x + dy * l.n.y, abstand: Math.hypot(p.x - q.x, p.y - q.y) };
  }

  /* Schnecke (auf einer Linienachse): Teilkreis wie bei den NwT-Schnecken 10 mm je Modul,
     Länge 20 mm je Modul. Eine Umdrehung schiebt die Zähne um gangzahl · π · m weiter. */
  const schnecke = { teilkreis: m => 10 * m, kopfkreis: m => 10 * m + 2 * m, laenge: m => 20 * m };

  /* Eingriff Schnecke – Schneckenrad.
     s = { achse (Linienachse), pos, m }, r = { x, y, m, z } (Rad auf einer Achse aus dem Bild).
     Das Rad greift, wenn seine Mitte neben der Schnecke liegt und der Abstand zur Schneckenachse
     (d_Schnecke + d_Rad) / 2 beträgt. seite = +1/−1: Rad liegt auf der +n- bzw. −n-Seite. */
  function schneckenEingriff(s, r) {
    const l = linie(s.achse);
    const dx = r.x - s.achse.x, dy = r.y - s.achse.y;
    const entlang = dx * l.u.x + dy * l.u.y - s.pos, quer = dx * l.n.x + dy * l.n.y;
    const abstand = Math.abs(quer), seite = quer >= 0 ? 1 : -1;
    const ds = schnecke.teilkreis(s.m), dr = teilkreis(r.m, r.z);
    const soll = achsabstand(ds, dr);
    const ergebnis = { art: 'keiner', abstand, soll, punkt: null, seite };
    if (Math.abs(entlang) > schnecke.laenge(s.m) / 2 || abstand >= (schnecke.kopfkreis(s.m) + kopfkreis(r.m, r.z)) / 2 - 1e-9) return ergebnis;
    ergebnis.punkt = { x: r.x - seite * l.n.x * dr / 2, y: r.y - seite * l.n.y * dr / 2 };
    if (s.m !== r.m) ergebnis.art = 'modul';
    else if (Math.abs(abstand - soll) <= TOLERANZ * r.m) ergebnis.art = 'greift';
    else ergebnis.art = abstand < soll ? 'zu-eng' : 'zu-weit';
    return ergebnis;
  }

  /* Eingriff zweier Kegelräder mit senkrecht stehenden Achsen (90°).
     a = { x, y, m, z }             Kegelrad auf einer Achse aus dem Bild (von vorne gesehen)
     b = { achse, pos, m, z, seite } Kegelrad auf einer Linienachse; seite = ±1: dorthin zeigen seine Zähne
     Die Linienachse muss durch die Mitte von a laufen, und b muss im Abstand r_a von dieser Mitte sitzen
     (dort berühren sich die Teilkreise). Ergebnis zusätzlich: lage = +1/−1, wo b von a aus liegt. */
  function kegelEingriff(a, b) {
    const l = linie(b.achse);
    const dx = a.x - b.achse.x, dy = a.y - b.achse.y;
    const entlang = dx * l.u.x + dy * l.u.y, quer = dx * l.n.x + dy * l.n.y;
    const rel = entlang - b.pos, d = Math.abs(rel), ra = teilkreis(a.m, a.z) / 2;
    const ergebnis = { art: 'keiner', abstand: d, soll: ra, punkt: null, lage: rel > 0 ? -1 : 1, versatz: Math.abs(quer) };
    if (Math.abs(quer) > 1.5 * Math.max(a.m, b.m) || Math.sign(rel) !== b.seite || d >= ra + 2 * Math.max(a.m, b.m)) return ergebnis;
    ergebnis.punkt = l.punkt(entlang - b.seite * ra, quer);
    if (a.m !== b.m) ergebnis.art = 'modul';
    else if (Math.abs(d - ra) <= TOLERANZ * a.m && Math.abs(quer) <= TOLERANZ * a.m) ergebnis.art = 'greift';
    else ergebnis.art = d < ra - TOLERANZ * a.m ? 'zu-eng' : 'zu-weit';
    return ergebnis;
  }

  /* Eingriff Zahnstange – Ritzel (Stirnrad auf einer Achse aus dem Bild).
     z = { achse (Führung), pos, m, laenge, seite }: Die Teilgerade der Zahnstange ist die Führungslinie,
     ihre Zähne zeigen zur Seite seite (±n). Das Ritzel greift, wenn seine Mitte auf dieser Seite im
     Abstand r (Teilkreisradius) über der Zahnstange liegt. */
  function zahnstangenEingriff(z, r) {
    const l = linie(z.achse);
    const dx = r.x - z.achse.x, dy = r.y - z.achse.y;
    const entlang = dx * l.u.x + dy * l.u.y - z.pos, quer = dx * l.n.x + dy * l.n.y;
    const abstand = Math.abs(quer), seite = quer >= 0 ? 1 : -1;
    const soll = teilkreis(r.m, r.z) / 2;
    const ergebnis = { art: 'keiner', abstand, soll, punkt: null, seite };
    if (seite !== z.seite || Math.abs(entlang) > z.laenge / 2 || abstand >= kopfkreis(r.m, r.z) / 2 + z.m - 1e-9) return ergebnis;
    ergebnis.punkt = { x: r.x - seite * l.n.x * soll, y: r.y - seite * l.n.y * soll };
    if (z.m !== r.m) ergebnis.art = 'modul';
    else if (Math.abs(abstand - soll) <= TOLERANZ * r.m) ergebnis.art = 'greift';
    else ergebnis.art = abstand < soll ? 'zu-eng' : 'zu-weit';
    return ergebnis;
  }

  /* Reibräder (Gummireifen): greifen, wenn sich die Umfänge berühren (leicht angedrückt).
     ueber = r1 + r2 − Abstand: < −0,3 mm kein Kontakt, bis 0,8 mm greift, darüber klemmt es */
  function reibEingriff(r1, r2) {
    const dx = r2.x - r1.x, dy = r2.y - r1.y, abstand = Math.hypot(dx, dy), soll = r1.r + r2.r;
    const ueber = soll - abstand;
    const ergebnis = { art: 'keiner', abstand, soll, punkt: null };
    if (abstand < 1e-9 || ueber < -0.3) return ergebnis;
    ergebnis.punkt = { x: r1.x + dx * r1.r / abstand, y: r1.y + dy * r1.r / abstand };
    ergebnis.art = ueber <= 0.8 ? 'greift' : 'zu-eng';
    return ergebnis;
  }

  /* Hohlrad (Innenverzahnung): Teilkreis d = m · z, Zahnköpfe zeigen nach innen.
     Ein Stirnrad greift innen, wenn der Achsabstand (d_Hohlrad − d_Rad) / 2 beträgt. */
  const HOHLRAD_ZAEHNE = [40, 50, 60, 70, 80, 90, 100];
  const hohlradAussen = (m, z) => m * z / 2 + 3 * m;   // Außenrand des Kranzes (Radius)
  function innenEingriff(h, r) {
    const dx = r.x - h.x, dy = r.y - h.y, abstand = Math.hypot(dx, dy);
    const R = teilkreis(h.m, h.z) / 2, rr = teilkreis(r.m, r.z) / 2;
    const soll = R - rr;
    const ergebnis = { art: 'keiner', abstand, soll, punkt: null };
    // Kontakt, wenn der Kopfkreis des Rades die Zahnköpfe des Hohlrads (R − m) erreicht
    if (abstand < 1e-9 || abstand + kopfkreis(r.m, r.z) / 2 < R - h.m + 1e-9 || soll <= 0) return ergebnis;
    ergebnis.punkt = { x: h.x + dx / abstand * R, y: h.y + dy / abstand * R };
    if (h.m !== r.m) ergebnis.art = 'modul';
    else if (Math.abs(abstand - soll) <= TOLERANZ * h.m) ergebnis.art = 'greift';
    else ergebnis.art = abstand > soll ? 'zu-eng' : 'zu-weit';
    return ergebnis;
  }
  /* Umriss des Hohlrads: Außenkreis und Innenverzahnung (für fill-rule evenodd) */
  function hohlradPfad(m, z) {
    const R = teilkreis(m, z) / 2, kopf = R - m, fuss = R + 1.25 * m, aussen = hohlradAussen(m, z);
    const tau = 2 * Math.PI / z;
    const punkt = (rad, w) => `${(rad * Math.cos(w)).toFixed(3)} ${(rad * Math.sin(w)).toFixed(3)}`;
    const teile = [];
    for (let i = 0; i < z; i++) {
      const w = i * tau;   // Zahn i zeigt bei Winkel w nach innen
      teile.push(punkt(fuss, w - 0.36 * tau), punkt(R, w - 0.25 * tau), punkt(kopf, w - 0.13 * tau),
        punkt(kopf, w + 0.13 * tau), punkt(R, w + 0.25 * tau), punkt(fuss, w + 0.36 * tau));
    }
    return `M ${aussen} 0 A ${aussen} ${aussen} 0 1 0 ${-aussen} 0 A ${aussen} ${aussen} 0 1 0 ${aussen} 0 Z M ` + teile.join(' L ') + ' Z';
  }
  /* Drehlage des Hohlrads, damit an der Berührstelle eine Lücke liegt, wo das Rad (phi_r, z_r) einen Zahn hat */
  function phaseInnen(phiR, zR, cH, cR, zH) {
    const theta = Math.atan2(cR.y - cH.y, cR.x - cH.x);
    let u = ((theta - phiR) / (2 * Math.PI / zR)) % 1;
    if (u < 0) u += 1;
    return theta - (u + 0.5) * 2 * Math.PI / zH;
  }

  /* Passende Drehlage, die am nächsten an der bisherigen liegt: Ein Rad passt in jeder Lage
     soll + k · Zahnteilung. Ohne diese Wahl spränge das Rad bei jedem Bild um ganze Zähne
     zurück – die Zähne sähen gleich aus, Löcher und Speichen blieben aber stehen. */
  function naechstePhase(soll, ist, z) {
    const tau = 2 * Math.PI / z;
    return soll + Math.round((ist - soll) / tau) * tau;
  }

  return { MODULE, ZAHNZAHLEN, TOLERANZ, ACHSRADIUS, reibEingriff, HOHLRAD_ZAEHNE, hohlradAussen, innenEingriff, hohlradPfad, phaseInnen, naechstePhase, teilkreis, kopfkreis, fusskreis, achsabstand,
    eingriff, stoesstAnAchse, zahnradPfad, phaseImEingriff, fangeAufKreise, schnittpunkte,
    LAGEN, istLinie, linie, aufLinie, schnecke, schneckenEingriff, kegelEingriff, zahnstangenEingriff };
});
