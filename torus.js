// Silver torus. Load AFTER script.js. It swaps in a fresh canvas, so any older
// drawing code in script.js no longer shows.
(() => {
  const old = document.getElementById('torus-field');
  if (!old) return;
  const c = old.cloneNode();
  old.replaceWith(c);
  Object.assign(c.style, {position:'fixed', inset:'0', width:'100%', height:'100%',
    opacity:'1', filter:'none', transform:'none', maskImage:'none', pointerEvents:'none'});
  document.querySelectorAll('.project-logo').forEach(el => el.style.visibility = 'hidden');
  const g = c.getContext('2d'), N = 1800, TAU = Math.PI * 2;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const shapes = {
    torus(t) { const u=t*TAU, v=u*60, r=.72+.3*Math.cos(v); return [r*Math.cos(u), r*Math.sin(u), .3*Math.sin(v)]; },
    netra(t) {
      const loops = 7, q = t * loops, loop = Math.floor(q), u = (q - loop) * 3;
      const s = .48 + .075 * loop, x = u < 1 ? -.48 : u < 2 ? -.48 + .96*(u-1) : .48;
      const y = u < 1 ? .72 - 1.44*u : u < 2 ? -.72 + 1.44*(u-1) : .72 - 1.44*(u-2);
      return [s*x, s*y, .12*Math.sin(u*Math.PI), (q % 1) < .004 ? 1 : 0];
    },
    aegis(t) { const x=t*2-1; return [x*1.2, Math.sin(t*TAU*70)*.75*(1-x*x)*(.6+.4*Math.sin(t*23)), .25*Math.cos(t*TAU*70)]; },
    noor(t) {
      const loops = 7, q = t * loops, loop = Math.floor(q), p = (q - loop) * 8;
      if (loop >= 5) {
        const u = (q - loop) * 2, pts = [[-.42,.02],[-.12,.32],[.47,-.35]];
        const i = Math.min(1, Math.floor(u)), f = u-i, a = pts[i], b = pts[i+1], s = .8+(loop-5)*.16;
        return [s*(a[0]+(b[0]-a[0])*f), s*(a[1]+(b[1]-a[1])*f), .04, (q % 1) < .004 ? 1 : 0];
      }
      const points = [[0,-1],[.72,-.7],[.72,.12],[.58,.48],[0,1],[-.58,.48],[-.72,.12],[-.72,-.7],[0,-1]];
      const i = Math.min(7, Math.floor(p)), f = p - i, a = points[i], b = points[i+1], s = .57 + .09*loop;
      return [s*(a[0]+(b[0]-a[0])*f), s*(a[1]+(b[1]-a[1])*f), .08*Math.sin(p*Math.PI/4), (q % 1) < .004 ? 1 : 0];
    },
    airtint(t) {
      const loops = 6, q = t * loops, loop = Math.floor(q), u = (q - loop) * TAU;
      if (loop < 2) {
        const r = .66 + loop*.2;
        return [r*Math.cos(u), r*Math.sin(u), .07*Math.sin(u*3), (q % 1) < .004 ? 1 : 0];
      }
      const row = loop - 2, k = (q - loop), direction = row % 2 ? 1-k : k;
      const x = (direction*2-1)*.78, y = (row-1.5)*.2 + .12*Math.sin(direction*TAU*1.35 + row*.55);
      return [x,y,.06*Math.cos(direction*TAU), (q % 1) < .004 ? 1 : 0];
    },
    contact(t) { const u=t*TAU, r=.42*(1+.12*Math.cos(u*90));
      return [(Math.sin(u)+2*Math.sin(2*u))*r*.7, (Math.cos(u)-2*Math.cos(2*u))*r*.7, -.4*Math.sin(3*u)+.05*Math.sin(u*90)]; }
  };
  for (const k in shapes) { const f = shapes[k]; shapes[k] = Array.from({length:N}, (_, i) => f(i/N)); }

  let W, H, mx=0, my=0, T=0, spin=0, tilt=0, vx=0, drag=null, cur=null;
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; c.width = W*d; c.height = H*d; g.setTransform(d,0,0,d,0,0);
  }
  addEventListener('resize', size); size();

  addEventListener('pointerdown', e => {
    if (e.target.closest('#home,#about') && !e.target.closest('a,button')) drag = [e.clientX, e.clientY];
  });
  addEventListener('pointermove', e => {
    mx = e.clientX/W-.5; my = e.clientY/H-.5;
    if (!drag) return;
    vx = (e.clientX-drag[0])*.008; spin += vx; tilt += (e.clientY-drag[1])*.006;
    drag = [e.clientX, e.clientY];
  });
  ['pointerup','pointercancel'].forEach(n => addEventListener(n, () => drag = null));

  const sections = [...document.querySelectorAll('[data-scene]')];

  // Where the line should sit for a given section
  function place(el) {
    const id = el.dataset.scene, phone = W < 700;
    const R = Math.min(Math.min(W,H)*.36, W*.24);
    if (id === 'home' || id === 'about')
      return {shape:'torus', x: phone ? W*.5 : W*.74, y:H*.5, R: phone ? W*.36 : R,
              o: phone ? .3 : (id === 'home' ? 1 : .25)};
    const visual = el.querySelector('.project-visual');
    if (visual) {
      const b = visual.getBoundingClientRect();
      return {shape:id, x:b.left+b.width/2, y:H*.5, R:Math.min(b.width,b.height,H)*.38, o: phone ? .25 : 1};
    }
    if (id === 'contact') return {shape:'contact', x:W*.5, y:H*.5, R, o:.25};
    return {shape:'torus', x:W*.74, y:H*.5, R, o:0};
  }

  const born = performance.now();
  function frame() {
    // Blend between the two sections nearest the middle of the screen
    const mids = sections.map(el => { const b = el.getBoundingClientRect(); return b.top+b.height/2; });
    let k = 0; while (k < sections.length-2 && H/2 > mids[k+1]) k++;
    let p = Math.min(1, Math.max(0, (H/2-mids[k])/(mids[k+1]-mids[k]))); p = p*p*(3-2*p);
    const a = place(sections[k]), b = place(sections[k+1]), mix = (u,v) => u+(v-u)*p;
    const to = {x:mix(a.x,b.x), y:mix(a.y,b.y), R:mix(a.R,b.R), o:mix(a.o,b.o)};
    cur = cur || {...to};
    for (const key in to) cur[key] += (to[key]-cur[key])*.12;

    if (!still) T += .004;
    if (!drag) { spin += vx; vx *= .95; }
    const ry = spin+mx*.6+Math.sin(T)*.4, rx = tilt+my*.5+.45*Math.cos(T*.7);
    const cy=Math.cos(ry), sy=Math.sin(ry), cx=Math.cos(rx), sx=Math.sin(rx);
    const A = shapes[a.shape], B = shapes[b.shape], back = new Path2D(), front = new Path2D();
    const drawn = still ? N : N*Math.min(1, (performance.now()-born)/2000);
    let lx, ly;
    for (let i = 0; i <= drawn; i++) {
      const j = i % N, X = mix(A[j][0],B[j][0]), Y = mix(A[j][1],B[j][1]), Z = mix(A[j][2],B[j][2]);
      const x1 = X*cy+Z*sy, z1 = -X*sy+Z*cy, y1 = Y*cx-z1*sx, z2 = Y*sx+z1*cx;
      const q = 1+z2*.18, px = cur.x+x1*cur.R*q, py = cur.y+y1*cur.R*q;
      if (i) {
        const path = z2 > 0 ? front : back;
        if (A[j][3] || B[j][3]) path.moveTo(px,py);
        else { path.moveTo(lx,ly); path.lineTo(px,py); }
      }
      lx = px; ly = py;
    }
    g.clearRect(0,0,W,H);
    g.globalAlpha = cur.o*.45; g.strokeStyle = '#777'; g.lineWidth = 1; g.stroke(back);
    g.globalAlpha = cur.o*.9; g.strokeStyle = '#ededed'; g.lineWidth = 1.3; g.stroke(front);
    requestAnimationFrame(frame);
  }
  if (sections.length > 1) frame();
})();
