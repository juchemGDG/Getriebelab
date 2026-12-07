/* GetriebeLab – Elektromotor und Getriebemotor als Antrieb.
   Teil: { typ: 'motor', achse, ebene: 4 (hinter allen Rädern), art: 'motor'|'gm12'|'gm84',
           spannung (V), richtung (±1), an (true/false) }
   Anhaltemoment und Leerlaufdrehzahl stehen im Kern (js/kern/physik.js) und werden absichtlich
   nicht angezeigt: Die Schüler sollen sie messen (LernBaustein Getriebe 2). */
'use strict';

(function () {
  const P = GL.physik;
  const ed = GL.editor;
  const F = () => GL.flaeche;

  const ARTEN = Object.entries(P.MOTOREN).map(([k, v]) => [k, v.name]);
  const SPANNUNGEN = [1.5, 3, 4.5, 6].map(u => [u, `${String(u).replace('.', ',')} V`]);
  const RICHTUNG = [[1, 'im Uhrzeigersinn'], [-1, 'gegen den Uhrzeigersinn']];

  ed.typen.motor = {
    name: 'Motor',
    radius: () => 16,
    setze: (m, p) => ed.setzeZubehoer(m, p, 'motor', 'Motor', { ebene: 4, art: 'motor', spannung: 3, richtung: 1, an: true }),
    aufLinie: true,

    /* Seitenansicht: Motor sitzt am Achsende, das Gehäuse ragt nach außen */
    zeichneLinie(t, g, info) {
      const f = F(), o = info.aussen, lok = info.lokal;
      const rand = info.markiert ? '#2563eb' : '#475569', sw = f.px(info.markiert ? 2.5 : 1.2);
      const kasten = (von, bis, quer, fill) => f.el('rect', { x: Math.min(o * von, o * bis), y: -quer, width: Math.abs(bis - von),
        height: 2 * quer, rx: 2, fill, stroke: rand, 'stroke-width': sw }, lok);
      if (t.art === 'motor') {
        kasten(2, 32, 12, '#e2e8f0');
        kasten(32, 35, 4, '#d97706');
      } else {
        kasten(2, 22, 10, '#93c5fd');
        kasten(22, 46, 9, '#e2e8f0');
      }
      const mitte = info.p(o * 14, 0);
      const oben = f.el('g', { transform: `translate(${info.achse.x + mitte.x} ${info.achse.y + mitte.y})`, 'pointer-events': 'none', class: 'motor-abzeichen' }, f.oben);
      f.el('circle', { r: f.px(10), fill: t.an !== false ? '#0f172a' : '#94a3b8', stroke: '#fff', 'stroke-width': f.px(1.5) }, oben);
      ed.text(oben, 0, 0, 'M', { farbe: '#fff', groesse: 12, fett: true }).setAttribute('stroke', 'none');
    },

    zeichne(t, g, info) {
      const f = F(), rand = info.markiert ? '#2563eb' : '#475569', sw = f.px(info.markiert ? 2.5 : 1.2);
      if (t.art === 'motor') {
        // Motorbecher (Ø 24 mm) mit Anschlussfahnen
        for (const x of [-7, 4]) f.el('rect', { x, y: -15.5, width: 3, height: 4, fill: '#d97706', stroke: rand, 'stroke-width': f.px(0.8) }, g);
        f.el('circle', { r: 12, fill: '#e2e8f0', stroke: rand, 'stroke-width': sw }, g);
        f.el('circle', { r: 4, fill: '#cbd5e1', stroke: rand, 'stroke-width': f.px(0.8) }, g);
      } else {
        // Getriebemotor: Getriebegehäuse mit Motorbecher dahinter
        f.el('circle', { cx: -14, cy: 6, r: 10, fill: '#e2e8f0', stroke: rand, 'stroke-width': sw }, g);
        f.el('rect', { x: -12, y: -10, width: 24, height: 20, rx: 2, fill: '#93c5fd', stroke: rand, 'stroke-width': sw }, g);
      }
      // Abzeichen „M“ obenauf, damit der Motor auch hinter Rädern erkennbar bleibt
      const oben = f.el('g', { transform: `translate(${info.achse.x - 13} ${info.achse.y - 13})`, 'pointer-events': 'none', class: 'motor-abzeichen' }, f.oben);
      f.el('circle', { r: f.px(10), fill: t.an !== false ? '#0f172a' : '#94a3b8', stroke: '#fff', 'stroke-width': f.px(1.5) }, oben);
      ed.text(oben, 0, 0, 'M', { farbe: '#fff', groesse: 12, fett: true }).setAttribute('stroke', 'none');
    },

    eigenschaften(t, box, felder) {
      felder.zeile(box, 'Achse', t.achse);
      felder.auswahl(box, 'Typ', ARTEN, t.art, v => ed.aendere(() => { t.art = v; }, `${t.id}: ${P.MOTOREN[v].name}.`));
      felder.auswahl(box, 'Spannung', SPANNUNGEN, t.spannung, v => ed.aendere(() => { t.spannung = v; }));
      felder.auswahl(box, 'Drehrichtung', RICHTUNG, t.richtung, v => ed.aendere(() => { t.richtung = v; }));
      if (t.pos !== undefined) felder.zeile(box, 'gesehen', 'von außen aufs Achsende');
      felder.auswahl(box, 'Schalter', [[true, 'ein'], [false, 'aus']], t.an !== false,
        v => ed.aendere(() => { t.an = v; }, `Motor ${t.id} ${v ? 'eingeschaltet' : 'ausgeschaltet'}.`));
      const hinweis = felder.zeile(box, 'Kennwerte', 'selbst messen!');
      hinweis.title = 'Anhaltemoment und Drehzahl verrät das Programm nicht – miss sie mit Kraftmesser und Drehzahlmesser.';
    },
  };
})();
