// L'avion en 3D du moment « C'est décidé » : un avion de ligne dessiné par programme, sans image.
// Repère de l'avion, en mètres : x vers le nez, y vers le haut, z vers l'aile droite.
const Avion = (() => {
  const PASSE = 2.7, DUREE = 5.4; // au plus près à 2,7 s (le son suit les mêmes temps)
  const mixe = (a, b, t) => a + (b - a) * t, borne = x => Math.max(0, Math.min(1, x));
  const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const scal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unite = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const tour = v => v * Math.PI * 2;

  /* ---------- Les formes ----------
     Matières : 0 fuselage, 1 ailes, 2 dérive, 3 nacelle, 4 entrée d'air et soufflante, 5 tuyère, 6 bout d'aile. */
  const REELS = 8; // position 3, normale 3, matière 1, creux 1
  const points = [], indices = [];
  function nappe(f, nu, nv, matiere, sens = 1) {
    const e = 1e-3, base = points.length / REELS, tas = []; let signe = 0;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, rang = [], c = [0, 0, 0];
      for (let j = 0; j <= nv; j++) {
        const v = j / nv, p = f(u, v), n = unite(croix(plus(f(Math.min(1, u + e), v), f(Math.max(0, u - e), v), -1), plus(f(u, v + e), f(u, v - e), -1)));
        rang.push([p, n]); if (j < nv) p.forEach((x, k) => c[k] += x / nv);
      }
      for (const [p, n] of rang) signe += scal(n, plus(p, c, -1));
      tas.push(...rang);
    }
    const s = Math.sign(signe) * sens;
    for (const [p, n] of tas) points.push(...p, ...n.map(v => v * s), matiere, 1);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + nv + 1; indices.push(a, b, b + 1, a, b + 1, a + 1); }
  }
  // Une courbe lisse qui passe par une table de valeurs, sans dépasser.
  function lisse(xs, ys) {
    const n = xs.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    return x => {
      let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = borne((x - xs[i]) / h);
      return (1 + 2 * t) * (1 - t) ** 2 * ys[i] + t * (1 - t) ** 2 * h * m[i] + t * t * (3 - 2 * t) * ys[i + 1] + t * t * (t - 1) * h * m[i + 1];
    };
  }
  const S = [0, .06, .2, .5, 1, 1.6, 2.4, 3.2, 4.2, 5.4, 6.5, 25, 28, 31, 34, 36.5, 37.4, 37.5];
  const dessus = lisse(S, [-.55, -.36, -.17, .08, .36, .62, 1.17, 1.6, 1.87, 2, 2.06, 2.06, 2.06, 2.02, 1.9, 1.66, 1.5, 1.28]);
  const dessous = lisse(S, [-.55, -.74, -.92, -1.18, -1.45, -1.66, -1.84, -1.95, -2.02, -2.06, -2.07, -2.07, -1.72, -1, -.1, .72, 1.02, 1.27]);
  const largeur = lisse(S, [0, .2, .41, .72, 1.04, 1.32, 1.58, 1.77, 1.9, 1.97, 1.98, 1.98, 1.88, 1.52, 1, .48, .26, .01]);
  function fuselage(u, v) {
    const s = u < .4 ? 6.5 * (u / .4) ** 2 : u < .6 ? 6.5 + (u - .4) / .2 * 18.5 : 25 + 12.5 * (1 - (1 - (u - .6) / .4) ** 1.3), a = dessus(s), b = dessous(s);
    return [17.5 - s, (a + b) / 2 + (a - b) / 2 * Math.cos(tour(v)), largeur(s) * Math.sin(tour(v))];
  }
  // Une aile tendue entre des stations [x du bord d'attaque, y, z, corde, épaisseur relative, sens de l'épaisseur].
  const aile = (st, matiere, nu = 10, nv = 40) => nappe((u, v) => {
    const q = u * (st.length - 1), i = Math.min(st.length - 2, Math.floor(q)), t = q - i, A = st[i], B = st[i + 1], m = k => mixe(A[k], B[k], t);
    const c = m(3), k = (1 + Math.cos(tour(v))) / 2, e = [0, 1, 2].map(j => mixe(A[5][j], B[5][j], t));
    const y = 5 * m(4) * c * (.2969 * Math.sqrt(k) - .126 * k - .3516 * k * k + .2843 * k ** 3 - .1036 * k ** 4) * (Math.sin(tour(v)) < 0 ? -1 : 1) * (u > .9995 ? .02 : 1);
    return plus([m(0) - k * c, m(1), m(2)], e, y);
  }, (st.length - 1) * nu, nv, matiere);
  const revolution = (profil, y, z, matiere, sens = 1, pas = 4) => nappe((u, v) => {
    const p = u * (profil.length - 1), i = Math.min(profil.length - 2, Math.floor(p)), P = k => profil[Math.max(0, Math.min(profil.length - 1, k))], t = p - i;
    const cr = j => { const [a, b, c, d] = [P(i - 1)[j], P(i)[j], P(i + 1)[j], P(i + 2)[j]]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); };
    const r = Math.max(.001, cr(1)); return [cr(0), y + r * Math.cos(tour(v)), z + r * Math.sin(tour(v))];
  }, (profil.length - 1) * pas, 48, matiere, sens);
  function construire() {
    nappe(fuselage, 130, 72, 0);
    // Le carénage du ventre, entre les ailes.
    nappe((u, v) => { const k = Math.sin(Math.PI * borne(u)) ** .55; return [8.6 - 16 * u, -1.3 + 1.12 * k * Math.cos(tour(v)), 2.12 * k * Math.sin(tour(v))]; }, 40, 40, 0);
    const H = [0, 1, 0];
    for (const s of [1, -1]) {
      const Z = z => z * s;
      aile([[6.8, -1.28, Z(.4), 7.9, .13, H], [6, -1.2, Z(1.7), 6.95, .14, H], [3.6, -.8, Z(6.4), 4.45, .12, H], [.9, -.2, Z(11.6), 2.95, .11, H], [-1.65, .5, Z(16.5), 1.55, .1, H]], 1, 12);
      aile([[-1.65, .5, Z(16.5), 1.55, .1, H], [-1.95, .68, Z(17), 1.4, .09, [0, .8, -.6 * s]], [-2.3, 1.15, Z(17.35), 1.18, .08, [0, .4, -.92 * s]], [-2.85, 2, Z(17.55), .85, .08, [0, .15, -s]], [-3.6, 3, Z(17.72), .42, .08, [0, .15, -s]]], 6, 6, 28);
      aile([[-14.4, .95, Z(.3), 4, .1, H], [-18.2, 1.55, Z(6.2), 1.45, .09, H]], 1, 14);
      const y = -2.22, z = Z(5.75);
      revolution([[6.72, .87], [6.9, .885], [7, .94], [6.93, 1.01], [6.6, 1.09], [5.7, 1.17], [4.6, 1.14], [3.5, .98], [2.75, .83], [2.74, .8], [3.2, .78]], y, z, 3, 1, 5);
      revolution([[6.74, .87], [6.3, .86], [6, .855], [5.98, .8], [5.98, .5], [6, .29], [6.2, .2], [6.42, .06], [6.45, .001]], y, z, 4, -1);
      revolution([[3.6, .62], [2.8, .56], [2, .42], [1.98, .38], [2.2, .3], [1.9, .22], [1.45, .1], [1.3, .001]], y, z, 5);
      aile([[5.9, -1.35, z, 4.6, .085, [0, 0, 1]], [5, -1.02, z, 4.6, .085, [0, 0, 1]], [4.2, -.75, z, 3.5, .07, [0, 0, 1]]], 1, 5, 24);
      // Les petits carénages des volets, sous l'aile.
      for (const [zz, yy, bord, l] of [[3.4, -1.22, -.95, 3.4], [8.2, -.8, -1.3, 3.3], [11.2, -.42, -1.95, 2.9], [14, -.02, -2.55, 2.3]])
        revolution([0, .12, .35, .6, .82, 1].map((k, i) => [bord + l * .72 - l * k, [.001, .13, .2, .19, .1, .001][i] * (.6 + l / 8)]), yy - .16, Z(zz), 1, 1, 3);
    }
    aile([[-8.7, 1.9, 0, 9, .03, [0, 0, 1]], [-11.1, 2.35, 0, 6.6, .09, [0, 0, 1]], [-16.75, 7.95, 0, 2, .09, [0, 0, 1]]], 2, 14);
    for (const [x, y, h] of [[9, 2.03, .34], [-3, 2.03, .3]]) aile([[x, y, 0, .5, .1, [0, 0, 1]], [x - .25, y + h, 0, .25, .1, [0, 0, 1]]], 1, 2, 12);
  }

  /* ---------- Le vol ----------
     Un vrai vol vu du sol : vitesse constante, léger virage à gauche, l'avion penché comme il faut pour ce virage.
     C'est la perspective seule qui le fait paraître petit et lent au loin, puis énorme et rapide devant nous. */
  const TAN = .364, VOL = { vitesse: 66, pres: 18.5, vers: 54, monte: 7, virage: 1.6, levee: 6, cote: -2.5, haut: .2, cabre: 2.5 }, RAD = Math.PI / 180;
  function pose(t) {
    const s = t - PASSE, a = (VOL.vers - VOL.virage * s) * RAD, m = VOL.monte * RAD, w = VOL.virage * RAD, a0 = VOL.vers * RAD, v = VOL.vitesse;
    // Dans le monde : x à droite, y en haut, z vers nous. Intégrale exacte de la vitesse pendant le virage.
    const dx = (Math.sin(a0) - Math.sin(a)) / w * v * Math.cos(m), dz = (Math.cos(a) - Math.cos(a0)) / w * v * Math.cos(m);
    const L = VOL.levee * RAD, vue = p => [p[0], p[1] * Math.cos(L) + p[2] * Math.sin(L), -p[1] * Math.sin(L) + p[2] * Math.cos(L)];
    const O = plus(vue([dx, v * Math.sin(m) * s, dz]), [VOL.cote, VOL.haut, -VOL.pres]);
    const c = m + VOL.cabre * RAD, F = [Math.cos(a) * Math.cos(c), Math.sin(c), Math.sin(a) * Math.cos(c)], R0 = unite(croix(F, [0, 1, 0])), U0 = croix(R0, F);
    const g = Math.atan(v * w / 9.81) + .012 * Math.sin(t * 2.1), U = plus(U0.map(k => k * Math.cos(g)), R0, -Math.sin(g)), R = croix(F, U);
    return { O, F: vue(F), U: vue(U), R: vue(R), L };
  }

  /* ---------- La lumière ---------- */
  const CIEL = `
  vec3 ciel(vec3 d,float r){
    float face=smoothstep(-.35,1.,d.z),e=max(d.y,0.);
    vec3 hor=mix(vec3(.30,.33,.50),vec3(2.1,.80,.30),face*face),haut=vec3(.085,.13,.29);
    vec3 c=mix(hor,haut,pow(e,mix(.42,.6,face)));
    vec3 sol=mix(vec3(.085,.075,.085),vec3(.42,.19,.10),face*face*.8);
    return mix(sol,c,smoothstep(-.03-r*.9,.03+r*.9,d.y));
  }`;
  const FORME = `#version 300 es
  layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float m;layout(location=3) in float c;
  uniform vec3 F,U,R,O;uniform vec2 proj,trem;uniform mat4 ombreM;out vec3 P,N,NP,W;out float C;out vec4 Q;flat out int M;
  void main(){P=p;NP=n;C=c;M=int(m+.5);N=n.x*F+n.y*U+n.z*R;W=O+p.x*F+p.y*U+p.z*R;Q=ombreM*vec4(p+n*.09,1.);
  gl_Position=vec4(W.x*proj.x-trem.x*W.z,W.y*proj.y-trem.y*W.z,-W.z*1.0004-1.,-W.z);}`;
  const LUMIERE = `#version 300 es
  precision highp float;precision highp sampler2DShadow;
  in vec3 P,N,NP,W;in float C;in vec4 Q;flat in int M;out vec4 S;
  uniform vec3 F,U,R,H,D,soleil,soleilC;uniform sampler2DShadow ombre;uniform sampler2D livree;uniform float tourne;uniform vec2 grain;
  ${CIEL}
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  // Un trait fin qui garde sa douceur de loin.
  float trait(float d,float l){float w=fwidth(d)+1e-4;return (1.-smoothstep(l*.5,l*.5+w,abs(d)))*min(1.,l/w);}
  float dans(float d){float w=fwidth(d)+1e-4;return 1.-smoothstep(-w*.5,w*.5,d);}
  float boite(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
  void main(){
    vec3 np=normalize(NP),v=normalize(-W);
    vec3 c=vec3(.80,.81,.83);float ru=.22,metal=0.,brille=1.;vec3 em=vec3(0.);
    float s=17.5-P.x;
    if(M==0){
      float cote=step(0.,P.z),ang=atan(P.z,P.y);
      // Sous le ventre, un gris clair.
      c=mix(vec3(.50,.52,.55),c,smoothstep(-.02,.02,P.y+1.12+max(0.,s-25.)*-.11));
      // L'arrière est peint, dans la continuité de la dérive.
      float rouge=dans((29.4-s)-(P.y-.3)*1.5);c=mix(c,vec3(.36,.016,.028),rouge);
      vec4 enc=texture(livree,vec2(cote>.5?1.-s/37.5:s/37.5,(P.y+2.)/4.));if(abs(np.z)>.25)c=mix(c,enc.rgb/max(enc.a,.01),enc.a);
      // Les tôles : joints, rivets, légères ondulations, traces de vol.
      float j=trait(mod(s+1.4,4.05)-2.,.022)*step(4.,s)+trait(abs(ang)-1.05,.010)*step(5.,s)*step(s,33.)+trait(abs(ang)-2.2,.010)*step(5.,s)*step(s,33.);
      c*=1.-.32*min(j,1.);
      float sale=bruit(vec2(s*.35,ang*9.))*.6+bruit(vec2(s*1.6,ang*30.))*.4;c*=mix(1.,.86+.16*sale,smoothstep(1.1,2.6,abs(ang))*.9+.12);
      ru+=.10*sale*smoothstep(.9,2.4,abs(ang));
      np=normalize(np+(vec3(bruit(P.xy*1.9+3.),bruit(P.zx*2.1),bruit(P.yz*2.3+7.))-.5)*.022);
      // Les portes.
      for(int i=0;i<4;i++){float dx=i==0?5.1:(i==1?31.2:(i==2?15.6:16.5));vec2 t=i<2?vec2(.42,.94):vec2(.27,.5);float b=boite(vec2(s-dx,P.y-(i<2?.12:.22)),t,.12);if(abs(np.z)>.2)c*=1.-.55*trait(b,.03);}
      // Les hublots.
      if(s>6.4&&s<30.2&&abs(np.z)>.5){
        float k=(s-6.4)/.533,id=floor(k);vec2 q=vec2((fract(k)-.5)*.533,P.y-.36);float cadre=boite(q,vec2(.155,.21),.12),b=boite(q,vec2(.115,.17),.1);
        float al=h21(vec2(id,cote+3.)),w=dans(b);
        c*=1.-.22*dans(cadre)*(1.-w);c=mix(c,vec3(.012,.014,.02),w);ru=mix(ru,.06,w);brille=1.-.65*w;
        float store=step(.86,al)*dans(-(q.y-.17+.34*fract(al*17.)));c=mix(c,vec3(.45,.44,.42),w*store);
        em+=vec3(1.,.70,.40)*w*(1.-store)*(.01+.16*step(.7,fract(al*7.)));
      }
      // Le pare-brise du poste de pilotage.
      if(s<4.&&s>1.4){
        float az=abs(P.z),hautv=mix(1.27,1.10,smoothstep(1.9,3.7,s)),vit=dans(max(max(.60+.05*smoothstep(2.4,3.6,s)-P.y,P.y-hautv),s-3.62-(P.y-.6)*-.35));
        float mont=max(trait(P.z,.07),max(trait(az-.80-(P.y-.6)*-.12,.075),trait(s-2.92+(P.y-.6)*.12,.075)*step(.85,az)));
        vit*=1.-min(mont,1.);c=mix(c,vec3(.010,.012,.016),vit);ru=mix(ru,.05,vit);brille=1.-.5*vit;em+=vec3(.5,.42,.3)*vit*.03;
      }
      c*=1.-.35*trait(s-.95,.02);
    }else if(M==1||M==6){
      c=M==6?vec3(.36,.016,.028):vec3(.47,.49,.52);ru=.34;float az=abs(P.z);
      if(M==1&&P.x>-8.&&az>1.9&&P.y>-1.5+az*.02){
        float ba=az<6.4?6.-(az-1.7)*.511:3.6-(az-6.4)*.5198,co=az<6.4?mix(6.95,4.45,(az-1.7)/4.7):mix(4.45,1.55,(az-6.4)/10.1),k=(ba-P.x)/co;
        // Bord d'attaque en métal nu, volets, ailerons, panneaux de réservoir.
        float ml=dans(k-.045);c=mix(c,vec3(.74,.75,.77),ml);metal=ml;ru=mix(ru,.2,ml);
        float g=trait((k-.16)*co,.03)+trait((k-.70)*co,.045)*step(az,13.2)+trait((k-.76)*co,.035)*step(13.2,az)+trait(az-13.2,.04)*step(.68,k)+trait(az-6.5,.04)*step(.68,k)+trait(mod(az,2.6)-1.3,.018)*step(.16,k)*step(k,.7)*.7+trait((k-.42)*co,.018)*.6;
        c*=1.-.5*min(g,1.);c*=.90+.14*bruit(vec2(az*1.3,k*2.5))-.10*bruit(vec2(az*9.,k*1.2));
      }else c*=.93+.1*bruit(P.xz*1.7);
      np=normalize(np+(vec3(bruit(P.xz*1.6),bruit(P.zx*1.9+5.),0.)-.5)*.018);
    }else if(M==2){
      float o=P.x*.62+P.y*.78;c=mix(vec3(.36,.016,.028),vec3(.60,.07,.03),smoothstep(-.02,.02,sin(o*.62+1.1)-.55)*.9);
      float k=(P.x+11.1+(P.y-2.35)*1.009)/-mix(6.6,2.,(P.y-2.35)/5.6);float ml=dans(k-.035)*step(2.4,P.y);c=mix(c,vec3(.72,.73,.75),ml);metal=ml;
      c*=1.-.45*trait((k-.68)*4.,.035);
    }else if(M==3){
      float lev=dans(6.74-P.x);c=mix(vec3(.80,.81,.83),vec3(.86,.86,.87),lev);metal=lev;ru=mix(.2,.12,lev);
      c*=1.-.4*min(trait(P.x-5.35,.025)+trait(P.x-3.95,.025),1.);
      float a=atan(P.y+2.22,abs(P.z)-5.75);c*=1.-.35*trait(a+1.57,.02);c*=mix(1.,.78+.2*bruit(vec2(a*14.,P.x)),smoothstep(3.6,2.75,P.x));
      if(length(vec2(P.y+2.22,abs(P.z)-5.75))<.815&&P.x<4.){c=vec3(.03);ru=.6;}
    }else if(M==4){
      float a=atan(P.y+2.22,abs(P.z)-5.75),r=length(vec2(P.y+2.22,abs(P.z)-5.75));
      if(r>.84)c=vec3(.42,.43,.45),ru=.4;
      else if(r>.285)c=vec3(.10,.105,.115)*(.45+1.1*smoothstep(-.4,1.,sin(a*24.+r*4.+tourne))),ru=.3,metal=.6;
      else{c=vec3(.05);c=mix(c,vec3(.8),dans(abs(r-.11-.03*sin(a+tourne))-.014));}
    }else{c=vec3(.33,.29,.26)*(.7+.4*bruit(P.xy*4.));metal=.9;ru=.38;}

    vec3 n=normalize(np.x*F+np.y*U+np.z*R);float nv=max(dot(n,v),.02);
    // Les creux et l'ombre portée.
    float creux=mix(.12,1.,C*C),vu=0.;vec3 q=Q.xyz*.5+.5;
    for(int i=0;i<4;i++){float a=float(i)*1.5708+grain.x*6.283,rr=(.6+grain.y)*.0011*(1.+float(i)*.5);vu+=texture(ombre,vec3(q.xy+rr*vec2(cos(a),sin(a)),q.z-.0009));}vu*=.25;
    vec3 nw=vec3(n.x,dot(n,H),dot(n,D)),rf=reflect(-v,n),rw=vec3(rf.x,dot(rf,H),dot(rf,D));
    vec3 f0=mix(vec3(.042),c,metal);float fr=pow(1.-nv,5.);vec3 fres=f0+(max(vec3(1.-ru),f0)-f0)*fr;
    vec3 dif=c*(1.-metal);
    vec3 r=dif*(ciel(nw,1.)*.95+.03)*creux;
    float nl=max(dot(n,soleil),0.);vec3 hh=normalize(soleil+v);float nh=max(dot(n,hh),0.),al=max(ru*ru,.006),a2=al*al,dd=nh*nh*(a2-1.)+1.;
    float gg=a2/(3.1416*dd*dd)*.25/mix(nl*nv,1.,al*.5+.06);
    r+=soleilC*vu*nl*(dif*.318*3.+f0*min(gg,60.)*1.6*step(1e-4,nl));
    float cs=min(1.,creux*1.15);r+=ciel(rw,ru)*fres*cs*brille*mix(1.,1.15,metal);
    r+=em;
    // L'air entre lui et nous.
    float br=1.-exp(W.z*.0016);r=mix(r,vec3(.20,.17,.26),br);
    S=vec4(r,1.);
  }`;
  const NOIR_V = `#version 300 es
  layout(location=0) in vec3 p;uniform mat4 ombreM;out float z;void main(){gl_Position=ombreM*vec4(p,1.);z=gl_Position.z;}`;
  const NOIR_F = `#version 300 es
  precision highp float;in float z;out vec4 S;void main(){S=vec4(z,0.,0.,1.);}`;
  const PLEIN = `#version 300 es
  void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0.,1.);}`;
  const SOMME = `#version 300 es
  precision highp float;uniform sampler2D img;uniform float poids;out vec4 S;void main(){S=texelFetch(img,ivec2(gl_FragCoord.xy),0)*poids;}`;
  const TIRAGE = `#version 300 es
  precision highp float;uniform sampler2D img;uniform float voile;out vec4 S;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec4 s=texelFetch(img,ivec2(gl_FragCoord.xy),0);float a=clamp(s.a,0.,1.);if(a<.002)discard;
    vec3 c=s.rgb/a*.95;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h(gl_FragCoord.xy)-.5)*.012;S=vec4(c*a,a)*voile;}`;
  const FEU_V = `#version 300 es
  layout(location=0) in vec3 p;layout(location=1) in vec4 c;uniform vec3 F,U,R,O;uniform vec2 proj;uniform float px;out vec4 K;
  void main(){vec3 W=O+p.x*F+p.y*U+p.z*R;K=c;gl_Position=vec4(W.x*proj.x,W.y*proj.y,-W.z*1.0004-1.6,-W.z);gl_PointSize=min(c.a*px*(.4+18./-W.z),900.);}`;
  const FEU_F = `#version 300 es
  precision highp float;in vec4 K;uniform float voile;out vec4 S;
  void main(){vec2 q=(gl_PointCoord-.5)*2.;float d=length(q),b=max(0.,1.-d);float a=pow(b,4.)*.55+exp(-d*d*260.)*1.6+exp(-d*d*40.)*.35;
    a+=b*b*b*(exp(-abs(q.y)*70.)+exp(-abs(q.x*.5+q.y*.866)*90.)*.5+exp(-abs(q.x*.5-q.y*.866)*90.)*.5)*.22;S=vec4(K.rgb*a*voile,0.);}`;

  let gl, prog = {}, vao, vaoFeux, tamponFeux, nombre, toile3d, texLivree, ombre, passe, somme, taille = "", boucle = 0, finesse = 1;
  function programme(vs, fs) {
    const g = gl.createProgram();
    for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(g, h); }
    gl.linkProgram(g); const lieux = {};
    g.met = (nom, v) => { const l = nom in lieux ? lieux[nom] : lieux[nom] = gl.getUniformLocation(g, nom); if (l === null) return; v.length === 16 ? gl.uniformMatrix4fv(l, false, v) : v.length === 3 ? gl.uniform3fv(l, v) : v.length === 2 ? gl.uniform2fv(l, v) : gl.uniform1f(l, v); };
    g.image = (nom, i) => gl.uniform1i(gl.getUniformLocation(g, nom), i);
    return g;
  }
  function cible(l, h, format, type, prof) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, l, h);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let r = null; if (prof) { r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, l, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
    return { t, f, libere() { gl.deleteTexture(t); gl.deleteFramebuffer(f); if (r) gl.deleteRenderbuffer(r); } };
  }
  // Une vue plate de l'avion depuis la direction d (repère de l'avion), pour les ombres.
  function plat(d) {
    const x = unite(croix(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), y = croix(d, x), k = 1 / 24, c = [-1.2, 1.6, 0];
    return new Float32Array([x[0] * k, y[0] * k, -d[0] * k, 0, x[1] * k, y[1] * k, -d[1] * k, 0, x[2] * k, y[2] * k, -d[2] * k, 0, -scal(x, c) * k, -scal(y, c) * k, scal(d, c) * k, 1]);
  }
  // Les creux : pour chaque point, la part du ciel qui n'est pas cachée par le reste de l'avion.
  function creuser(pts) {
    const T = 384, N = 72, c = cible(T, T, gl.RGBA32F, gl.FLOAT, true), lu = new Float32Array(T * T * 4), n = pts.length / REELS, vu = new Float32Array(n), tot = new Float32Array(n);
    gl.viewport(0, 0, T, T); gl.useProgram(prog.noir); gl.disable(gl.BLEND);
    for (let i = 0; i < N; i++) {
      const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = [r * Math.cos(a), y, r * Math.sin(a)], m = plat(d);
      gl.clearColor(9, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); prog.noir.met("ombreM", m);
      gl.drawElements(gl.TRIANGLES, nombre, gl.UNSIGNED_INT, 0); gl.readPixels(0, 0, T, T, gl.RGBA, gl.FLOAT, lu);
      for (let k = 0, o = 0; k < n; k++, o += REELS) {
        const w = pts[o + 3] * d[0] + pts[o + 4] * d[1] + pts[o + 5] * d[2]; if (w <= 0) continue;
        const X = pts[o] + pts[o + 3] * .12, Y = pts[o + 1] + pts[o + 4] * .12, Z = pts[o + 2] + pts[o + 5] * .12;
        const sx = m[0] * X + m[4] * Y + m[8] * Z + m[12], sy = m[1] * X + m[5] * Y + m[9] * Z + m[13], sz = m[2] * X + m[6] * Y + m[10] * Z + m[14];
        tot[k] += w; if (lu[(((sy * .5 + .5) * T | 0) * T + ((sx * .5 + .5) * T | 0)) * 4] > sz - .006) vu[k] += w;
      }
    }
    for (let k = 0; k < n; k++) pts[k * REELS + 7] = tot[k] ? vu[k] / tot[k] : 1;
    c.libere();
  }
  // Ce qui est écrit sur le fuselage.
  function peindre() {
    const c = document.createElement("canvas"); c.width = 4096; c.height = 437; const x = c.getContext("2d"), m = 4096 / 37.5;
    const ecrit = (texte, s, y, h, couleur, police) => { x.fillStyle = couleur; x.font = `${police} ${h * m}px "Avenir Next", "Helvetica Neue", sans-serif`; x.textBaseline = "alphabetic"; x.fillText(texte, 4096 - s * m, (2 - y) * m); };
    x.letterSpacing = "6px"; ecrit("bon voyage", 13.9, .92, 1.05, "#0e1c3f", "600");
    x.letterSpacing = "3px"; ecrit("OO-NOE", 28.6, -.62, .42, "#0e1c3f", "600");
    texLivree = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texLivree); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ani = gl.getExtension("EXT_texture_filter_anisotropic"); if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  function preparer() {
    if (gl !== undefined) return !!gl;
    toile3d = document.querySelector("#avion3d");
    gl = toile3d.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" }) || null;
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) { gl = null; return false; }
    prog = { corps: programme(FORME, LUMIERE), noir: programme(NOIR_V, NOIR_F), somme: programme(PLEIN, SOMME), tirage: programme(PLEIN, TIRAGE), feux: programme(FEU_V, FEU_F) };
    construire(); const pts = new Float32Array(points); nombre = indices.length;
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
    [[3, 0], [3, 3], [1, 6], [1, 7]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, REELS * 4, o * 4); });
    gl.enable(gl.DEPTH_TEST); creuser(pts); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    vaoFeux = gl.createVertexArray(); gl.bindVertexArray(vaoFeux); tamponFeux = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tamponFeux);
    [[3, 0], [4, 3]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o * 4); });
    peindre();
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT32F, 2048, 2048);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); ombre = { t, f };
    image(PASSE, 1); arreter(); // une première image à blanc, pour que tout soit chaud
    return true;
  }
  const SOLEIL = { d: [-.62, .20, .30], c: [1.75, .98, .52] }; // bas sur l'horizon, à gauche
  function image(t, sous = Math.round(5 + 9 * Math.exp(-(((t - PASSE) / .45) ** 2)))) {
    const px = Math.min(devicePixelRatio || 1, 2) * Math.min(1, Math.sqrt(1.7e6 / (innerWidth * innerHeight * Math.min(devicePixelRatio || 1, 2) ** 2))) * finesse;
    const l = Math.round(innerWidth * px), h = Math.round(innerHeight * px), aspect = l / h, proj = [1 / (TAN * aspect), 1 / TAN];
    if (taille !== l + "x" + h) { toile3d.width = l; toile3d.height = h; passe?.libere(); somme?.libere(); passe = cible(l, h, gl.RGBA16F, gl.HALF_FLOAT, true); somme = cible(l, h, gl.RGBA16F, gl.HALF_FLOAT); taille = l + "x" + h; }
    const M = pose(t), cl = Math.cos(M.L), sl = Math.sin(M.L), H = [0, cl, -sl], D = [0, -sl, -cl];
    const sw = unite(SOLEIL.d), so = plus(plus([sw[0], 0, 0], H, sw[1]), D, -sw[2]), sp = [scal(so, M.F), scal(so, M.U), scal(so, M.R)], om = plat(sp);
    // L'ombre de l'avion sur lui-même.
    gl.bindVertexArray(vao); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, ombre.f); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(prog.noir); prog.noir.met("ombreM", om); gl.drawElements(gl.TRIANGLES, nombre, gl.UNSIGNED_INT, 0);
    gl.viewport(0, 0, l, h); gl.clearColor(0, 0, 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, somme.f); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ombre.t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texLivree); gl.activeTexture(gl.TEXTURE0);
    const g = prog.corps;
    // Le flou de vitesse : plusieurs poses dans la même image, comme l'obturateur d'une caméra.
    for (let i = 0; i < sous; i++) {
      const k = (i + .5) / sous, m = pose(t + (k - .5) * .0055);
      gl.bindFramebuffer(gl.FRAMEBUFFER, passe.f); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(g);
      for (const n of ["F", "U", "R", "O"]) g.met(n, m[n]);
      g.met("H", H); g.met("D", D); g.met("soleil", so); g.met("soleilC", SOLEIL.c); g.met("proj", proj); g.met("ombreM", om); g.met("tourne", t * 40 + k * 5.2); g.met("grain", [k, (i * .618) % 1]);
      g.met("trem", [((i * .7549 + .5) % 1 - .5) * 2 / l, ((i * .5698 + .5) % 1 - .5) * 2 / h]); g.image("ombre", 1); g.image("livree", 2);
      gl.drawElements(gl.TRIANGLES, nombre, gl.UNSIGNED_INT, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, somme.f); gl.bindTexture(gl.TEXTURE_2D, passe.t); gl.useProgram(prog.somme); prog.somme.met("poids", 1 / sous);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    }
    const voile = borne(t / .5);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, somme.t); gl.useProgram(prog.tirage); prog.tirage.met("voile", voile); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Les feux : phares quand il vient vers nous, rouge à gauche, vert à droite, éclats blancs.
    const { O, F, U, R } = M, face = Math.max(0, -scal(F, O)) / Math.hypot(...O), phare = 230 * face ** 7, f = [];
    const devant = (p, n) => { const W = plus(plus(plus(O, F, p[0]), U, p[1]), R, p[2]); return W[2] < -2 && -scal(plus(plus(F.map(v => v * n[0]), U, n[1]), R, n[2]), W) > 0; };
    const feu = (p, n, c, a) => { if (a > 2 && devant(p, n)) f.push(...p, ...c, a); };
    for (const s of [1, -1]) feu([6.3, -1.15, 1.9 * s], [1, 0, 0], [1, .93, .8], phare);
    feu([14, -2.1, 0], [1, -.2, 0], [1, .93, .8], phare * .7);
    feu([-1.8, .55, 16.9], [.5, 0, 1], [.1, 1, .45], 26); feu([-1.8, .55, -16.9], [.5, 0, -1], [1, .1, .07], 26);
    const e = t % 1; if (e < .05 || (e > .13 && e < .18)) for (const s of [1, -1]) feu([-3, .55, 17 * s], [0, 0, s], [1, 1, 1], 110);
    if ((t + .4) % 1.1 < .09) feu([1, -2.5, 0], [0, -1, 0], [1, .1, .05], 80);
    if (f.length) { gl.bindVertexArray(vaoFeux); gl.useProgram(prog.feux); for (const [n, v] of [["F", F], ["U", U], ["R", R], ["O", O], ["proj", proj], ["px", px], ["voile", voile]]) prog.feux.met(n, v);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindBuffer(gl.ARRAY_BUFFER, tamponFeux); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, f.length / 7); gl.disable(gl.BLEND); }
    gl.enable(gl.DEPTH_TEST);
  }
  function arreter() { cancelAnimationFrame(boucle); if (gl) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }
  function passer() {
    if (!preparer()) return false;
    arreter(); const debut = performance.now(); let avant = debut, lents = 0;
    (function suite() {
      const n = performance.now(), t = (n - debut) / 1000; if (t >= DUREE) return arreter();
      if (n - avant > 24 && t > .2 && ++lents > 3 && finesse > .5) { finesse *= .8; lents = 0; } avant = n; // un Mac moins rapide : image un peu moins fine, mais fluide
      image(t); boucle = requestAnimationFrame(suite);
    })();
    return true;
  }
  return { PASSE, DUREE, VOL, SOLEIL, preparer, image, passer, arreter };
})();
