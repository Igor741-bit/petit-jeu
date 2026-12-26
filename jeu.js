const $ = s => document.querySelector(s), scene = $("#scene"), racine = document.documentElement;
const pause = ms => new Promise(r => setTimeout(r, ms));
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
let reponses = [], occupe = false;

/* ---------- Le son, fabriqué sur place ---------- */
let audio, sortie, coupe = false;
const reveilleSon = () => { try { if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); brancher(); } audio.resume(); } catch {} };
// Tous les sons passent par un limiteur : fort sur des enceintes, jamais saturé.
function brancher() { sortie = audio.createDynamicsCompressor(); sortie.threshold.value = -10; sortie.ratio.value = 12; sortie.attack.value = .002; sortie.connect(audio.destination); }
function note(freq, duree = .5, volume = .12, dans = 0, forme = "sine") {
  if (!audio || coupe) return;
  const t = audio.currentTime + dans, o = audio.createOscillator(), g = audio.createGain();
  o.type = forme; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + duree);
  o.connect(g).connect(sortie); o.start(t); o.stop(t + duree);
}
// Du souffle (bruit blanc), la matière première des cliquetis et du réacteur.
function souffle(duree) {
  const b = audio.createBuffer(1, audio.sampleRate * duree, audio.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = audio.createBufferSource(); s.buffer = b; return s;
}
// Un volet qui claque : un coup sec et un petit choc de plastique.
function clac(force = 1, cote = 0) {
  if (!audio || coupe) return;
  const t = audio.currentTime + Math.random() * .06, s = souffle(.05), f = audio.createBiquadFilter(), g = audio.createGain(), p = audio.createStereoPanner();
  f.type = "bandpass"; f.frequency.value = 1700 + Math.random() * 1500; f.Q.value = 1.1; p.pan.value = cote;
  g.gain.setValueAtTime(3.2 * force * (.6 + Math.random() * .4), t); g.gain.exponentialRampToValueAtTime(.001, t + .045);
  s.connect(f).connect(g).connect(p).connect(sortie); s.start(t);
  note(190 + Math.random() * 60, .05, .45 * force, t - audio.currentTime, "triangle");
}
// L'avion qui passe au-dessus de la salle : il arrive de gauche, gronde, puis s'éloigne en baissant de ton.
let vol = null;
function passageAvion() {
  if (!audio || coupe) return;
  const t = audio.currentTime, D = Avion.DUREE, P = Avion.PASSE, tout = audio.createGain(), pan = audio.createStereoPanner();
  pan.pan.setValueAtTime(-.9, t); pan.pan.linearRampToValueAtTime(0, t + P); pan.pan.linearRampToValueAtTime(.9, t + D);
  tout.connect(pan).connect(sortie);
  const couche = (source, type, avant, sommet, apres, volume, q = .7) => {
    const f = audio.createBiquadFilter(), g = audio.createGain(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(avant, t); f.frequency.exponentialRampToValueAtTime(sommet, t + P); f.frequency.exponentialRampToValueAtTime(apres, t + D);
    g.gain.setValueAtTime(.0005, t); g.gain.exponentialRampToValueAtTime(volume * .25, t + P * .6); g.gain.exponentialRampToValueAtTime(volume, t + P); g.gain.exponentialRampToValueAtTime(volume * .3, t + P + 1.8); g.gain.exponentialRampToValueAtTime(.0005, t + D);
    source.connect(f).connect(g).connect(tout); source.start(t); source.stop(t + D);
  };
  couche(souffle(D), "lowpass", 160, 420, 90, 1.5);
  couche(souffle(D), "bandpass", 500, 1700, 260, .75);
  for (const h of [1, 1.52]) { const o = audio.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(1500 * h, t); o.frequency.setValueAtTime(1500 * h, t + P - .7); o.frequency.exponentialRampToValueAtTime(820 * h, t + P + 1); couche(o, "bandpass", 1500 * h, 1500 * h, 800 * h, .05, 3); }
  vol = tout;
}
function faireTaireAvion() { if (vol) { vol.gain.setTargetAtTime(0, audio.currentTime, .25); vol = null; } }
// La musique de la ville ; les trois sont préparées pendant les questions, pour partir sans attendre.
const preparerMusique = n => setTimeout(() => { const v = Object.keys(VILLES)[n]; if (audio && v) Musique.preparer(v, audio); }, 900);
const musique = v => { if (audio) Musique.jouer(v, audio, sortie, coupe); };
$("#son").onclick = e => { coupe = !coupe; if (coupe) faireTaireAvion(); Musique.volume(coupe ? 0 : 1); const b = e.currentTarget; b.setAttribute("aria-pressed", coupe); b.setAttribute("aria-label", coupe ? "Remettre le son" : "Couper le son"); };

/* ---------- Les écrans ---------- */
function ecran(classe, html) {
  const vieux = scene.querySelector(".ecran:not(.sort)");
  if (vieux) { vieux.classList.remove("entre"); vieux.classList.add("sort"); vieux.inert = true; setTimeout(() => vieux.remove(), 360); }
  const e = document.createElement("section");
  e.className = "ecran entre " + classe; e.innerHTML = html;
  if (vieux) e.style.visibility = "hidden";
  scene.append(e);
  if (vieux) setTimeout(() => { e.classList.remove("entre"); void e.offsetWidth; e.style.visibility = ""; e.classList.add("entre"); scrollTo(0, 0); e.querySelector("h1")?.focus({ preventScroll: true }); }, 340);
  return e;
}
// Le décor monte avec les questions : noir complet au début, ciel d'aurore à la fin.
const decor = n => racine.style.setProperty("--p", n < 2 ? 0 : ((n - 1) / (QUESTIONS.length - 1)) ** 1.25);

function accueil() {
  Musique.taire(); Avion.arreter(); reponses = []; occupe = false; decor(0); racine.style.removeProperty("--accent"); $("#avion").classList.remove("passe");
  document.title = "Un petit jeu";
  ecran("accueil", `<h1 tabindex="-1">Un petit jeu.</h1><p>${["Zéro", "Une", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix", "Onze", "Douze"][QUESTIONS.length]} questions pour savoir qui tu es. Réponds sans réfléchir.</p><button class="bouton">Commencer</button>`)
    .querySelector("button").onclick = () => { if (occupe) return; reveilleSon(); note(392, .5); poser(0); };
}

function poser(n) {
  const q = QUESTIONS[n]; decor(n); occupe = false; preparerMusique(n - 2);
  // L'ordre des réponses est tiré au sort à chaque partie.
  const choix = q.reponses.map(r => [Math.random(), r]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const corps = r => q.type === "couleurs" ? `<span class="rond" style="--c:${r.couleur}"></span>${r.texte}`
    : q.type === "images" ? D.petits[r.dessin]() + (r.muet ? "" : `<span>${r.texte}</span>`) : r.texte;
  const e = ecran("question", `<div class="trace" role="img" aria-label="Question ${n + 1} sur ${QUESTIONS.length}">${QUESTIONS.map((_, i) => `<i class="${i <= n ? "fait" : ""}"></i>`).join("")}</div><h1 tabindex="-1">${q.titre}</h1><div class="choix ${q.type}">${choix.map(r => `<button${r.muet ? ` aria-label="${r.texte}"` : ""}>${corps(r)}</button>`).join("")}</div>`);
  e.querySelectorAll(".choix button").forEach((b, i) => b.onclick = async () => {
    if (occupe) return; occupe = true;
    const r = choix[i]; reponses.push(r.ville);
    b.classList.add("pris"); b.parentNode.classList.add("a-choisi");
    note([392, 440, 494, 523, 587, 659, 698, 784, 880, 988, 1047, 1175][n % 12], .7);
    if (r.couleur) { racine.style.setProperty("--accent", r.couleur); await inonder(b.firstElementChild, r.couleur, () => poser(1)); return; }
    await pause(480);
    n + 1 < QUESTIONS.length ? poser(n + 1) : suspense();
  });
}

// La couleur choisie envahit l'écran, puis se retire.
async function inonder(rond, couleur, ensuite) {
  const f = $("#flot"), b = rond.getBoundingClientRect(), c = `at ${b.x + b.width / 2}px ${b.y + b.height / 2}px`, r = Math.hypot(innerWidth, innerHeight);
  if (calme) return ensuite();
  f.style.background = couleur; f.style.visibility = "visible";
  f.animate({ clipPath: [`circle(${b.width / 2}px ${c})`, `circle(${r}px ${c})`] }, { duration: 750, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" });
  await pause(800); ensuite(); await pause(380);
  f.animate({ clipPath: [`circle(${r}px at 50% 50%)`, "circle(0px at 50% 50%)"] }, { duration: 800, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" });
  await pause(820); f.style.visibility = "hidden"; f.getAnimations().forEach(a => a.cancel());
}

/* ---------- Le tableau à volets, comme dans les aéroports ---------- */
const LETTRES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
class Volet {
  constructor() { this.el = document.createElement("div"); this.el.className = "volet"; this.car = " ";
    this.el.innerHTML = `<div class="demi haut"><b></b></div><div class="demi bas"><b></b></div><div class="demi haut feuille"><b></b></div><div class="demi bas feuille"><b></b></div>`;
    this.d = [...this.el.children]; }
  async tourne(car, ms) {
    clac(ms > 100 ? 1.3 : .7, this.cote || 0);
    const [h, b, fh, fb] = this.d, met = (x, c) => x.firstChild.textContent = c;
    met(h, car); met(b, this.car); met(fh, this.car); met(fb, car);
    fh.animate({ transform: ["rotateX(0)", "rotateX(-90deg)"] }, { duration: ms / 2, easing: "ease-in", fill: "forwards" });
    fb.animate({ transform: ["rotateX(90deg)", "rotateX(0)"] }, { duration: ms / 2, delay: ms / 2, easing: "ease-out", fill: "both" });
    await pause(ms + 10); met(b, car); this.car = car;
    [fh, fb].forEach(x => x.getAnimations().forEach(a => a.cancel())); met(fh, car);
  }
  async cherche(but, duree) {
    const fin = performance.now() + duree;
    while (performance.now() < fin) await this.tourne(LETTRES[Math.random() * 26 | 0], 85);
    for (const ms of [130, 190]) await this.tourne(LETTRES[Math.random() * 26 | 0], ms);
    await this.tourne(but, 300); if (but !== " ") note(196, .35, .16);
  }
}

function suspense() {
  decor(QUESTIONS.length); passageAvion();
  const a = $("#avion"); a.classList.remove("passe");
  if (!calme && !Avion.passer()) { void a.offsetWidth; a.classList.add("passe"); }
  const b = ecran("", `<h1 tabindex="-1">On sait qui tu es.<br>Et tu pars en voyage.</h1><button class="bouton">Découvrir où</button>`).querySelector("button");
  // Le bouton attend que l'avion soit passé, pour qu'on l'entende en entier.
  if (!calme) { b.style.visibility = "hidden"; setTimeout(() => { b.style.visibility = ""; b.animate({ opacity: [0, 1] }, 600); }, 4300); }
  b.onclick = () => { if (scene.querySelector(".final")) return; reveilleSon(); faireTaireAvion(); Avion.arreter(); $("#avion").classList.remove("passe"); reveler(...classer(reponses)); };
  occupe = false;
}

async function reveler(cle, seconde) {
  const v = VILLES[cle]; decor(0);
  const e = ecran("final " + cle, `<div class="fond"></div><div class="paysage">${D.villes[cle]()}</div><h1 class="phrase" tabindex="-1">La ville qui te ressemble, c'est…</h1><div class="tableau" aria-hidden="true"></div><div class="billet apres"><p class="portrait"><b>${v.portrait}${seconde ? ", " + VILLES[seconde].brin : ""}.</b> ${v.lien}</p><strong>28 → 31 janvier 2027</strong>À deux, ${v.ou}<ul>${v.idees.map(i => `<li>${i}</li>`).join("")}</ul></div><p role="status" style="position:absolute;clip-path:inset(50%)"></p><button class="encore apres">Rejouer</button>`);
  const t = e.querySelector(".tableau"), mot = v.nom, n = mot.length; // une case par lettre, toujours centré
  t.style.setProperty("--n", n);
  const volets = [...mot].map((_, i) => { const x = new Volet(); x.cote = (i / (n - 1) - .5) * 1.2; t.append(x.el); return x; });
  await pause(1100);
  await Promise.all(volets.map((x, i) => calme ? x.tourne(mot[i], 10) : x.cherche(mot[i], 1700 + i * 3200 / (n - 1))));
  await pause(250);
  // Arrivée : le tableau remonte, la ville se lève, les confettis partent.
  const avant = t.getBoundingClientRect().top;
  e.classList.remove("entre");
  e.classList.add("arrive");
  const phrase = e.querySelector(".phrase"), ecart = avant - t.getBoundingClientRect().top;
  if (!calme) [phrase, t].forEach(x => x.animate({ transform: [`translateY(${ecart}px)`, "none"] }, { duration: 1100, easing: "cubic-bezier(.2,.8,.2,1)" }));
  e.querySelector("[role=status]").textContent = `${v.nom}, ${v.pays}`; document.title = v.nom[0] + v.nom.slice(1).toLowerCase() + " !";
  musique(cle); fete(t); setTimeout(() => e.isConnected && fete(t), 1300);
  e.querySelector(".encore").onclick = accueil;
}

/* ---------- Étoiles et confettis ---------- */
const toile = c => { const k = Math.min(devicePixelRatio, 2); c.width = innerWidth * k; c.height = innerHeight * k; const x = c.getContext("2d"); x.scale(k, k); return x; };
function etoiles() { const x = toile($("#etoiles")); for (let i = 0; i < 170; i++) { x.globalAlpha = .2 + Math.random() * .8; x.fillStyle = "#fff"; x.beginPath(); x.arc(Math.random() * innerWidth, Math.random() ** 1.6 * innerHeight * .8, Math.random() * 1.3 + .3, 0, 7); x.fill(); } }
etoiles(); addEventListener("resize", etoiles);
let bouts = [], tourne = false;
function fete(cible) {
  if (calme) return;
  const b = cible.getBoundingClientRect(), couleurs = [getComputedStyle(racine).getPropertyValue("--accent").trim(), "#ffd76a", "#f7f0e1", "#ff8a5c"];
  for (let i = 0; i < 130; i++) { const a = -Math.PI * Math.random(), f = 5 + Math.random() * 13; bouts.push({ x: b.x + Math.random() * b.width, y: b.y + b.height / 2, vx: Math.cos(a) * f * .8, vy: Math.sin(a) * f, r: Math.random() * 6, vr: (Math.random() - .5) * .3, t: 5 + Math.random() * 7, c: couleurs[i % 4] }); }
  if (tourne) return; tourne = true;
  const c = $("#confettis"); let x = toile(c), l = innerWidth, h = innerHeight, avant = performance.now();
  requestAnimationFrame(function image(m) {
    const k = Math.min((m - avant) / 16.7, 3); avant = m; if (l !== innerWidth || h !== innerHeight) { l = innerWidth; h = innerHeight; x = toile(c); } x.clearRect(0, 0, l, h);
    bouts = bouts.filter(p => p.y < innerHeight + 20);
    for (const p of bouts) { p.vy += .2 * k; p.vx *= .985 ** k; p.vy = Math.min(p.vy, 4.5); p.x += p.vx * k; p.y += p.vy * k; p.r += p.vr * k; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.cos(p.r * 2)); x.fillStyle = p.c; x.fillRect(-p.t / 2, -p.t / 3, p.t, p.t * .66); x.restore(); }
    bouts.length ? requestAnimationFrame(image) : (tourne = false);
  });
}
accueil();
if (!calme) Avion.preparer(); // l'avion est prêt avant qu'on en ait besoin
