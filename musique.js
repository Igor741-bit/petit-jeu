// Une musique par ville, composée pour le jeu et jouée par des cordes pincées calculées sur place : ni fichier, ni droits.
const Musique = (() => {
  const DEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => DEMI[s[0]] + (s[1] === "#" ? 1 : s[1] === "b" ? -1 : 0) + 12 * (+s.at(-1) + 1);
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  // "E5 - D5 ." : une case par temps, « - » prolonge la note.
  const lire = s => { const r = []; s.trim().split(/\s+/).forEach((x, i) => { if (x === "-") r.at(-1) && r.at(-1).d++; else if (x !== ".") r.push({ i, m: midi(x), d: 1 }); }); return r; };

  function atelier(sr, duree) {
    const N = Math.ceil(sr * duree), G = new Float32Array(N), Dr = new Float32Array(N);
    let graine = 7; const hasard = () => (graine = (graine * 16807) % 2147483647) / 1073741823.5 - 1;
    // Une corde pincée : un souffle bref qui tourne en rond dans une boucle et s'adoucit.
    function corde(t, m, d, v, { eclat = .6, tenue = 2.5, pan = 0, vibre = 0 } = {}) {
      const f = hz(m), P = sr / f - .5, n = Math.floor(P), fr = P - n, L = n + 6, b = new Float32Array(L), perte = 10 ** (-3 / (f * tenue));
      let lp = 0; const ex = new Float32Array(L); for (let i = 0; i < n; i++) { lp += eclat * (hasard() - lp); ex[i] = lp; }
      const k = Math.max(1, Math.round(n * .17)); let e = 0; for (let i = 0; i < n; i++) { b[i] = ex[i] - ex[(i - k + n) % n]; e += b[i] * b[i]; }
      const norme = v / Math.sqrt(e / n + 1e-9), a0 = Math.round(t * sr), fin = Math.min(N - a0, Math.round((d + .12) * sr)), lache = d * sr, gg = Math.cos((pan + 1) * Math.PI / 4), gd = Math.sin((pan + 1) * Math.PI / 4);
      let w = n, y1 = 0, env = 1;
      for (let i = 0; i < fin; i++) {
        const dec = vibre && i > sr * .12 ? vibre * (1 + Math.sin(i / sr * 36)) * .5 : 0, q = fr + dec, qi = Math.floor(q), qf = q - qi;
        const r = w - n - qi + 2 * L, x = b[r % L] * (1 - qf) + b[(r - 1) % L] * qf, y = perte * .5 * (x + y1); y1 = x;
        const s = i < n ? b[i] : y; b[w++ % L] = y;
        if (i > lache) env *= .9985; const z = s * norme * env; G[a0 + i] += z * gg; Dr[a0 + i] += z * gd;
      }
    }
    // Un bruit frappé (mains, tambourin) ou une peau (cajón).
    function coup(t, v, f, q, chute, pan = 0) {
      const a0 = Math.round(t * sr), n = Math.min(N - a0, Math.round(chute * 6 * sr)), w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), A = 1 + al; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < n; i++) { const x = hasard() * Math.exp(-i / sr / chute), y = (al * x - al * x2 + 2 * Math.cos(w) * y1 - (1 - al) * y2) / A; x2 = x1; x1 = x; y2 = y1; y1 = y; G[a0 + i] += y * v * (1 - pan * .6); Dr[a0 + i] += y * v * (1 + pan * .6); }
    }
    function peau(t, v, f) { const a0 = Math.round(t * sr), n = Math.min(N - a0, Math.round(.3 * sr)); let ph = 0; for (let i = 0; i < n; i++) { const s = i / sr; ph += 2 * Math.PI * f * (1 + 1.2 * Math.exp(-s * 45)) / sr; const z = Math.sin(ph) * Math.exp(-s * 17) * v; G[a0 + i] += z; Dr[a0 + i] += z; } }
    // La salle : un peu d'écho, puis tout au même volume.
    function finir(echo) {
      for (const [c, dec] of [[G, 0], [Dr, 23]]) {
        const sec = c.slice(), h = new Float32Array(N);
        for (const [ms, g] of [[29.7, .78], [37.1, .76], [41.1, .74], [43.7, .72]]) { const l = Math.round(ms * sr / 1000) + dec, z = new Float32Array(N); let p = 0; for (let i = 0; i < N; i++) { const r = i >= l ? z[i - l] : 0; p += .55 * (r - p); z[i] = sec[i] + g * p; h[i] += (z[i] - sec[i]) * .25; } }
        for (let i = 0; i < N; i++) c[i] = sec[i] + echo * h[i];
      }
      let e = 0, p = 0; for (let i = 0; i < N; i++) e += G[i] * G[i] + Dr[i] * Dr[i]; const k = .15 / Math.sqrt(e / N / 2);
      for (const c of [G, Dr]) for (let i = 0; i < N; i++) { c[i] = Math.tanh(c[i] * k * 1.1) * .9 * Math.min(1, (N - i) / sr / 1.5); p = Math.max(p, Math.abs(c[i])); }
      return [G, Dr];
    }
    return { corde, coup, peau, finir, hasard };
  }

  /* Rome : une tarentelle, mandoline en trémolo, guitare et tambourin. */
  function rome(sr) {
    const A = ["E5 - E5 E5 F5 E5", "A5 - E5 C5 - A4", "B4 - B4 B4 C5 D5", "E5 - D5 B4 - G#4", "D5 - D5 D5 E5 F5", "E5 - D5 C5 - B4", "C5 B4 A4 E5 D5 C5", "A4 - - A4 - -"], a = "Am Am E E E E Am Am";
    const B = ["F5 - F5 F5 E5 D5", "E5 - E5 E5 D5 C5", "D5 - D5 D5 C5 B4", "C5 - E5 A5 - -", "A5 - A5 A5 G5 F5", "G5 F5 E5 E5 D5 C5", "B4 C5 D5 G#4 A4 B4", "A4 - - A5 - -"], b = "Dm Am E Am Dm Am E Am";
    const ACC = { Am: ["A2", "E3", "A3 C4 E4"], E: ["E2", "B2", "G#3 B3 D4"], Dm: ["D3", "A2", "A3 D4 F4"] };
    const c = .142, mes = [...A, ...B, ...A], acc = (a + " " + b + " " + a).split(" "), o = atelier(sr, mes.length * 6 * c + 3.5);
    const mandoline = (t, m, d, v) => { const n = d > .2 ? Math.round(d / .071) : 1; for (let i = 0; i < n; i++) for (const s of [-1, 1]) o.corde(t + i * d / n + s * .002 + .002, m + s * .04, n > 1 ? d / n + .05 : d + .1, v * (i ? .72 : 1), { eclat: .85, tenue: 1.3, pan: .22 + s * .12 }); };
    mes.forEach((s, k) => {
      const t0 = k * 6 * c, [b1, b2, ch] = ACC[acc[k]];
      for (const n of lire(s)) { mandoline(t0 + n.i * c, n.m, n.d * c, .5 * (n.i % 3 ? .8 : 1)); if (k > 7) mandoline(t0 + n.i * c, n.m - (k > 15 ? 12 : { Am: 12, E: 12, Dm: 12 }[acc[k]]), n.d * c, .22); }
      [0, 3].forEach((i, j) => { o.corde(t0 + i * c, midi(j ? b2 : b1), c * 2.4, .55, { eclat: .3, tenue: 2, pan: -.15 }); ch.split(" ").forEach((x, q) => { for (const r of [1, 2]) o.corde(t0 + (i + r) * c + q * .006, midi(x), c * .8, r > 1 ? .13 : .2, { eclat: .45, tenue: 1, pan: -.35 }); }); });
      if (k > 3) for (let i = 0; i < 6; i++) o.coup(t0 + i * c, i % 3 ? .35 : .9, 7800, 1.2, i % 3 ? .02 : .045, .35);
    });
    const f = mes.length * 6 * c; ["A2", "E3", "A3", "C4", "E4", "A4"].forEach((x, i) => o.corde(f + i * .012, midi(x), 2.6, .4, { eclat: .5, tenue: 3 })); mandoline(f, midi("A5"), 1.4, .45); o.coup(f, 1, 7800, 1.2, .1, .3);
    return o.finir(.22);
  }

  /* Porto : un fado, guitare portugaise aux cordes doublées ; il commence en mineur et s'éclaire en majeur. */
  function porto(sr) {
    const M = ["A5 - - F5 E5 - D5 -", "E5 - C#5 E5 G5 - - -", "G5 - - E5 C#5 - A4 -", "F5 E5 D5 - A4 - - -", "Bb5 - - G5 D5 - G5 -", "A5 - F5 D5 F5 - - -", "E5 F5 G5 E5 C#5 - E5 -", "D5 - - - D6 - - -", "F#5 - - A5 D6 - A5 -", "G5 - E5 C#5 E5 - - -", "A5 G5 F#5 E5 C#5 - E5 -", "D5 F#5 A5 - D6 - - -"];
    const acc = "Dm A A Dm Gm Dm A Dm D A A D".split(" "), ACC = { Dm: ["D3", "A2", "A3 D4 F4"], A: ["A2", "E3", "G3 C#4 E4"], Gm: ["G2", "D3", "G3 Bb3 D4"], D: ["D3", "A2", "A3 D4 F#4"] };
    const c = .285, o = atelier(sr, M.length * 8 * c + 4);
    const guitarra = (t, m, d, v) => { for (const s of [-1, 1]) o.corde(t + .004 * (s + 1), m + s * .05, d, v, { eclat: .95, tenue: 3.2, pan: .2 + s * .15, vibre: d > .5 ? 1.1 * 440 / hz(m) : 0 }); o.corde(t, m - 12, d, v * .25, { eclat: .7, tenue: 2.5, pan: .2 }); };
    M.forEach((s, k) => {
      const t0 = k * 8 * c, [b1, b2, ch] = ACC[acc[k]], hauts = ch.split(" ").map(x => midi(x) + 12);
      for (const n of lire(s)) { const t = t0 + n.i * c + o.hasard() * .008 + .008; if (n.d > 1) guitarra(t - .001, n.m + 1, .05, .16); guitarra(t + (n.d > 1 ? .055 : 0), n.m, n.d * c + .25, .5); if (n.d > 3) for (let i = 2; i < n.d * 2; i++) guitarra(t0 + (n.i + i / 2) * c, hauts[[0, 1, 2, 1][i % 4]], .5, .17); }
      for (let i = 0; i < 8; i += 2) i % 4 ? ch.split(" ").forEach((x, q) => o.corde(t0 + i * c + q * .012, midi(x), c * 1.7, .2, { eclat: .35, tenue: 1.8, pan: -.35 })) : o.corde(t0 + i * c, midi(i ? b2 : b1), c * 3, .5, { eclat: .25, tenue: 2.6, pan: -.15 });
    });
    const f = M.length * 8 * c; ["D2", "A2", "D3", "A3", "D4", "F#4", "A4", "D5", "F#5"].forEach((x, i) => (i > 5 ? guitarra : (t, m, d, v) => o.corde(t, m, d, v, { eclat: .4, tenue: 3.5, pan: -.2 }))(f + i * .05, midi(x), 3, .38));
    return o.finir(.38);
  }

  /* Séville : une bulería en douze temps, guitare flamenca, palmas et cajón. */
  function seville(sr) {
    const AC = { A: "E2 A2 E3 A3 C#4 E4", Bb: "F2 Bb2 F3 Bb3 D4 E4", C: "G2 C3 E3 G3 C4 E4", Dm: "A2 D3 A3 D4 F4 A4" };
    const R1 = { 0: "A", 3: "Bb", 6: "Bb", 8: "Bb", 10: "A" }, R2 = { 0: "Dm", 3: "C", 6: "Bb", 8: "Bb", 10: "A" };
    const F1 = "A4 Bb4 C#5 D5 E5 F5 G5 F5 E5 D5 C#5 D5 E5 D5 C#5 Bb4 C#5 - Bb4 - A4 - - -", F2 = "A5 - G5 F5 E5 F5 G5 - F5 E5 D5 E5 F5 - E5 D5 C#5 Bb4 C#5 D5 A4 - - -";
    const FORT = [0, 3, 6, 8, 10], c = .27, plan = [["r", R1], ["r", R2], ["f", F1], ["f", F2], ["r", R2], ["f", F1], ["r", R2]], o = atelier(sr, (plan.length * 12 + 1) * c + 3);
    const accord = (t, nom, v, d, haut) => { const x = AC[nom].split(" "); (haut ? x.slice().reverse().slice(0, 4) : x).forEach((n, i) => o.corde(t + i * .007, midi(n), d, v, { eclat: .8, tenue: 1.6, pan: -.1 + i * .04 })); };
    plan.forEach(([sorte, quoi], k) => {
      const t0 = k * 12 * c; let nom = "A";
      for (let i = 0; i < 12; i++) {
        const t = t0 + i * c, fort = FORT.includes(i);
        for (const p of [-.6, .1, .6]) { const j = .006 * (o.hasard() + 1); if (fort) o.coup(t + j, 2.6, 1500 + p * 350, 1.3, .016, p); else o.coup(t + j, .9, 1250 + p * 250, 1.2, .012, p); }
        if (k > 0 && !fort) o.coup(t + c / 2 + .004, 1.2, 1750, 1.4, .012, .7);
        if (k > 0) { if (i === 0 || i === 6) o.peau(t, .9, 68); if (fort) o.coup(t, 1, 900, .8, .025); }
        if (sorte === "r") {
          if (quoi[i]) { nom = quoi[i]; if (i === 3 || i === 10) [0, 1, 2].forEach(r => accord(t - (3 - r) * .045 + (k + i ? 0 : .2), nom, .13, .05, r % 2)); accord(t, nom, .42, c * 1.5); }
          else accord(t, nom, .15, c * .45, true);
          if (i !== 11) accord(t + c / 2, nom, .1, c * .3, true);
        }
      }
      if (sorte === "f") { for (const n of lire(quoi)) o.corde(t0 + n.i * c / 2, n.m, n.d * c / 2 + .08, n.i % 2 ? .62 : .78, { eclat: .85, tenue: 1.8, pan: .1, vibre: n.d > 3 ? .8 : 0 }); for (const [i, b] of [[0, "A2"], [3, "Bb2"], [6, "Bb2"], [8, "G2"], [10, "A2"]]) o.corde(t0 + i * c, midi(b), c * 1.8, .5, { eclat: .4, tenue: 2, pan: -.1 }); }
    });
    const f = plan.length * 12 * c; [0, 1, 2, 3].forEach(r => accord(f - (4 - r) * .05, "A", .16, .05, r % 2)); accord(f, "A", .55, 2.6); o.peau(f, 1, 68); for (const p of [-.6, 0, .6]) o.coup(f + .004, 3, 1500, 1.3, .02, p);
    return o.finir(.24);
  }

  const pieces = { rome, porto, seville }, pretes = {};
  let jeu = null;
  function preparer(ville, audio) {
    if (pretes[ville]) return pretes[ville];
    const [g, d] = pieces[ville](audio.sampleRate), b = audio.createBuffer(2, g.length, audio.sampleRate); b.copyToChannel(g, 0); b.copyToChannel(d, 1);
    return pretes[ville] = b;
  }
  function jouer(ville, audio, vers, muette) { taire(); const s = audio.createBufferSource(), v = audio.createGain(); s.buffer = preparer(ville, audio); v.gain.value = muette ? 0 : 1; s.connect(v).connect(vers); s.start(); jeu = { s, v, audio }; }
  const volume = x => jeu && jeu.v.gain.setTargetAtTime(x, jeu.audio.currentTime, .05);
  function taire() { if (!jeu) return; const { s, v, audio } = jeu; jeu = null; v.gain.setTargetAtTime(0, audio.currentTime, .2); s.stop(audio.currentTime + 1.2); }
  return { atelier, pieces, preparer, jouer, volume, taire };
})();
