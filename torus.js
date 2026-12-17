// Silver torus. Load AFTER script.js. It swaps in a fresh canvas, so any older
// drawing code in script.js no longer shows.
(() => {
  const old = document.getElementById('torus-field');
  if (!old) return;
  const c = old.cloneNode();
  old.replaceWith(c);
  Object.assign(c.style, {position:'fixed', inset:'0', width:'100%', height:'100%',
    opacity:'1', filter:'none', transform:'none', maskImage:'none', pointerEvents:'none'});
  // The line takes the place of the project drawings
  document.querySelectorAll('.project-logo').forEach(el => el.style.visibility = 'hidden');

  const g = c.getContext('2d'), N = 1800, TAU = Math.PI * 2;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const shapes = {
    torus(t) { const u=t*TAU, v=u*60, r=.72+.3*Math.cos(v); return [r*Math.cos(u), r*Math.sin(u), .3*Math.sin(v)]; },
    netra(t) { const u=t*TAU*14, s=.55+.45*Math.floor(t*14)/14; return [s*Math.cos(u), s*Math.sin(u), .35*Math.sin(s*9)]; },
    aegis(t) { const x=t*2-1; return [x*1.2, Math.sin(t*TAU*70)*.75*(1-x*x)*(.6+.4*Math.sin(t*23)), .25*Math.cos(t*TAU*70)]; },
    noor(t) { const u=t*TAU*14, s=.55+.45*Math.floor(t*14)/14, x=Math.sin(u), y=Math.cos(u);
      return [s*x*.85, s*(y>0 ? y*1.05*(1-.35*x**4)+.1*(1-Math.abs(x)) : y*.7), .1*s]; },
    airtint(t) { const row=Math.min(8,Math.floor(t*9)), k=t*9-row, x=(row%2 ? 1-k : k)*2-1;
      return [x*1.15, (row-4)*.19+.14*Math.sin(x*4+row*.5), .25*Math.cos(x*3+row)]; },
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
      if (i) { const path = z2 > 0 ? front : back; path.moveTo(lx,ly); path.lineTo(px,py); }
      lx = px; ly = py;
    }
    g.clearRect(0,0,W,H);
    g.globalAlpha = cur.o*.45; g.strokeStyle = '#777'; g.lineWidth = 1; g.stroke(back);
    g.globalAlpha = cur.o*.9; g.strokeStyle = '#ededed'; g.lineWidth = 1.3; g.stroke(front);
    requestAnimationFrame(frame);
  }
  if (sections.length > 1) frame();
})();
