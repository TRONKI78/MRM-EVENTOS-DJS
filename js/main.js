/* =========================================================
   MRM Eventos DJs — interacciones
   ========================================================= */

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Menú: botón móvil y sección activa ---------- */
(() => {
  const menu = document.getElementById('menu');
  const burger = document.querySelector('.burger');
  const links = [...menu.querySelectorAll('a')];

  const setOpen = open => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  burger.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  links.forEach(a => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  document.addEventListener('click', e => {
    if (menu.classList.contains('open') && !menu.contains(e.target) && !burger.contains(e.target)) setOpen(false);
  });

  // Marca en el menú la sección que se está viendo
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + entry.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => io.observe(s));
})();

/* ---------- Título "Nuestros DJs": dibuja el contorno y luego rellena ---------- */
(() => {
  const svg = document.getElementById('djTitle');
  if (!svg) return;

  const CFG = {
    strokeColor: '#A78BFA', strokeWidth: 1.4, drawDuration: 1600, fillDelay: 200, stagger: 50,
    ease: 'cubic-bezier(.33,1,.68,1)', fontSize: 128, lineHeight: .92, dash: 900
  };
  const LINES = [{ text: 'NUESTROS', fill: '#ffffff' }, { text: 'DJS', fill: '#ff2fa8' }];
  const NS = 'http://www.w3.org/2000/svg';
  const HIDDEN = 'inset(-20% 100% -20% 0)';
  const strokes = [];
  const fills = [];
  let anims = [];

  const make = (attrs, text) => {
    const el = document.createElementNS(NS, 'text');
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    el.textContent = text;
    svg.appendChild(el);
    return el;
  };

  const build = () => {
    LINES.forEach((line, li) => {
      const y = CFG.fontSize * (0.88 + li * CFG.lineHeight);
      const fill = make({ x: 0, y, fill: line.fill }, line.text);
      fills.push(fill);
      [...line.text].forEach((ch, i) => {
        strokes.push(make({
          x: fill.getStartPositionOfChar(i).x, y, fill: 'none',
          stroke: CFG.strokeColor, 'stroke-width': CFG.strokeWidth, 'stroke-linejoin': 'round',
          'stroke-dasharray': CFG.dash, 'stroke-dashoffset': CFG.dash
        }, ch));
      });
    });
    const b = svg.getBBox();
    svg.setAttribute('viewBox', `${b.x - 4} ${b.y - 4} ${b.width + 8} ${b.height + 8}`);
  };

  const play = () => {
    anims.forEach(a => a.cancel());
    anims = strokes.map((s, i) => s.animate(
      [{ strokeDashoffset: CFG.dash }, { strokeDashoffset: 0 }],
      { duration: CFG.drawDuration, delay: i * CFG.stagger, easing: CFG.ease, fill: 'both' }
    ));
    const fillStart = CFG.drawDuration + (strokes.length - 1) * CFG.stagger * .5 + CFG.fillDelay;
    fills.forEach((f, i) => anims.push(f.animate(
      [{ clipPath: HIDDEN }, { clipPath: 'inset(-20% 0% -20% 0)' }],
      { duration: 700, delay: fillStart + i * 120, easing: CFG.ease, fill: 'both' }
    )));
  };

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    build();
    if (reducedMotion) {
      strokes.forEach(s => s.setAttribute('stroke-dashoffset', 0));
      return;
    }
    fills.forEach(f => { f.style.clipPath = HIDDEN; });
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { play(); io.disconnect(); }
    }, { threshold: .5 });
    io.observe(svg);

    let last = 0;
    svg.addEventListener('mouseenter', () => {
      const now = performance.now();
      if (now - last > CFG.drawDuration) { last = now; play(); }
    });
  });
})();

/* ---------- Tarjetas de DJ: de espaldas a de frente ---------- */
(() => {
  const io = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    setTimeout(() => entry.target.classList.add('turned'), 250);
    io.unobserve(entry.target);
  }), { threshold: .35 });

  document.querySelectorAll('.dj').forEach(card => {
    io.observe(card);
    card.querySelector('.dj-photo').addEventListener('mouseenter', () => {
      if (!card.classList.contains('turned')) return;
      card.classList.remove('turned');
      setTimeout(() => card.classList.add('turned'), 700);
    });
  });
})();

/* ---------- Carrusel circular de fotos ---------- */
function circularCarousel(root, items, opts = {}) {
  const O = {
    cardWidth: 220, aspectRatio: 1, gap: 25, tilt: -5, perspective: 2500, speed: 14,
    momentum: .6, parallax: .3, stretch: .5, depthFade: .55, direction: -1, ...opts
  };
  const n = items.length;
  const step = 360 / n;
  const W = O.cardWidth;
  const H = W / O.aspectRatio;
  const R = Math.max((W + O.gap) / (2 * Math.sin(Math.PI / Math.max(n, 3))), W * .6);
  const SPRING = 118;
  const TAU = .18 + O.momentum * 1.5;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
  const easeOut = t => 1 - Math.pow(1 - t, 5);
  const nearest = a => Math.round(a / step) * step;

  root.innerHTML = '<div class="cc-stage"><div class="cc-camera"><div class="cc-ring"></div></div></div>';
  const stage = root.querySelector('.cc-stage');
  const camera = root.querySelector('.cc-camera');
  const ring = root.querySelector('.cc-ring');

  const face = (src, back) =>
    `<div class="cc-face" style="left:${-W / 2}px;top:${-H / 2}px;width:${W}px;height:${H}px${back ? ';transform:rotateY(180deg)' : ''}">` +
    `<img src="${src}" alt="" draggable="false" decoding="async">${back ? '<div class="cc-inner"></div>' : ''}<div class="cc-shade"></div></div>`;

  const cards = items.map((item, i) => {
    const card = document.createElement('div');
    card.className = 'cc-card';
    card.dataset.i = i;
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', `${item.alt}, ${i + 1} de ${n}`);
    card.innerHTML = face(item.src, false) + face(item.src, true);
    ring.appendChild(card);
    return card;
  });

  const st = {
    angle: 0, vel: 0, target: null, dir: O.direction, hover: false, drag: false, press: null,
    yaw: 0, pitch: 0, px: 0, py: 0, inside: false, hold: 0, intro: null, started: false,
    fit: 1, drop: 400, last: 0, suppressClick: false
  };

  const measure = () => {
    const r = root.getBoundingClientRect();
    if (!r.width) return;
    st.fit = Math.min(1, (r.width * .96) / (1.3 * R + W), (r.height * .92) / (H * 1.25));
    st.drop = r.height / st.fit * .55 + H;
    stage.style.perspective = O.perspective + 'px';
    stage.style.transform = `scale(${st.fit})`;
  };

  const render = now => {
    const elapsed = st.intro ? now - st.intro : Infinity;
    const r = R * (1 + O.stretch * .12 * Math.min(1, Math.abs(st.vel) / 420));
    camera.style.transform = `translate3d(0,0,${-r}px) rotateX(${O.tilt + st.pitch}deg) rotateY(${st.yaw}deg)`;
    ring.style.transform = `rotateY(${st.angle}deg)`;
    cards.forEach((card, i) => {
      const base = i * step;
      const world = wrap(base + st.angle);
      let lift = 0;
      if (st.intro) {
        const delay = Math.abs(world) / 180 * 480;
        lift = (1 - easeOut(clamp((elapsed - delay) / 900, 0, 1))) * st.drop;
      }
      card.style.transform = `rotateY(${base}deg) translateZ(${r}px)` + (lift ? ` translateY(${lift}px)` : '');
      const facing = Math.cos(world * Math.PI / 180);
      card.style.setProperty('--cc-depth', (O.depthFade * Math.pow((1 - facing) / 2, 1.25)).toFixed(3));
    });
  };

  const advance = (dt, now) => {
    if (st.intro && now - st.intro > 1400) st.intro = null;
    const paused = st.hover || st.drag || now < st.hold;
    const cruise = !reducedMotion && !paused && !st.intro ? O.speed * st.dir : 0;

    if (st.drag || st.intro) {
      if (!st.drag) st.vel = 0;
    } else if (st.target !== null) {
      const damping = 2 * Math.sqrt(SPRING);
      for (let left = dt; left > 0; left -= 1 / 240) {
        const h = Math.min(left, 1 / 240);
        st.vel += (SPRING * (st.target - st.angle) - damping * st.vel) * h;
        st.angle += st.vel * h;
      }
      if (Math.abs(st.target - st.angle) < .004 && Math.abs(st.vel) < .03) {
        st.angle = st.target; st.vel = 0; st.target = null;
      }
    } else {
      st.vel += (cruise - st.vel) * (1 - Math.exp(-dt / TAU));
      st.angle += st.vel * dt;
      if (cruise === 0 && Math.abs(st.vel) < 9) st.target = nearest(st.angle);
    }

    const ease = 1 - Math.exp(-dt / .35);
    const par = reducedMotion ? 0 : O.parallax;
    st.yaw += ((st.inside ? st.px * par * 9 : 0) - st.yaw) * ease;
    st.pitch += ((st.inside ? -st.py * par * 6 : 0) - st.pitch) * ease;
  };

  let raf = 0;
  let visible = false;
  const frame = now => {
    const dt = st.last ? Math.min((now - st.last) / 1000, .05) : 1 / 60;
    st.last = now;
    advance(dt, now);
    render(now);
    raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
    if (!raf) st.last = 0;
  };
  const wake = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };

  // Entrada: las fotos suben una a una cuando el carrusel aparece en pantalla
  const loaded = Promise.race([
    Promise.all(items.map(item => new Promise(res => { const im = new Image(); im.onload = im.onerror = res; im.src = item.src; }))),
    new Promise(res => setTimeout(res, 2400))
  ]);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) return;
    if (st.started) { wake(); return; }
    st.started = true;
    loaded.then(() => {
      measure();
      root.classList.add('ready');
      st.intro = reducedMotion ? null : performance.now();
      wake();
    });
  }).observe(root);
  new ResizeObserver(() => { measure(); wake(); }).observe(root);
  document.addEventListener('visibilitychange', wake);

  // Arrastrar y lanzar
  root.addEventListener('pointerdown', e => {
    st.suppressClick = false;
    if (e.button !== 0) return;
    st.press = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: st.angle, moved: false, origin: 0, samples: [{ t: performance.now(), a: st.angle }] };
  });
  root.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
      const r = root.getBoundingClientRect();
      st.inside = true;
      st.px = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1);
      st.py = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
    }
    const p = st.press;
    if (!p || p.id !== e.pointerId) { wake(); return; }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!p.moved) {
      if (Math.abs(dx) < 5) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.2 && e.pointerType !== 'mouse') { st.press = null; return; }
      p.moved = true; p.origin = dx;
      st.drag = true; st.target = null; st.vel = 0;
      root.classList.add('dragging');
      try { root.setPointerCapture(e.pointerId); } catch (_) { /* sin captura */ }
    }
    st.angle = p.angle + (dx - p.origin) * 180 / (Math.PI * R * st.fit);
    const now = performance.now();
    p.samples.push({ t: now, a: st.angle });
    while (p.samples.length > 2 && now - p.samples[0].t > 110) p.samples.shift();
    wake();
  });
  const release = e => {
    const p = st.press;
    if (!p || p.id !== e.pointerId) return;
    st.press = null;
    if (!p.moved) return;
    st.drag = false;
    root.classList.remove('dragging');
    st.suppressClick = true;
    const first = p.samples[0];
    const last = p.samples[p.samples.length - 1];
    const span = (last.t - first.t) / 1000;
    const v = span > .008 ? clamp((last.a - first.a) / span, -1400, 1400) : 0;
    st.vel = v;
    if (Math.abs(v) > 60) st.dir = Math.sign(v);
    if (st.hover && e.pointerType === 'mouse') st.target = nearest(st.angle + v * TAU * .55);
    wake();
  };
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);
  root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { st.hover = true; wake(); } });
  root.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') { st.hover = false; st.inside = false; }
    wake();
  });

  // Clic en una foto: la trae al frente. Flechas del teclado: foto anterior / siguiente
  const focusCard = i => {
    let t = -i * step;
    t += 360 * Math.round((st.angle - t) / 360);
    st.target = t; st.hold = performance.now() + 2800;
    wake();
  };
  root.addEventListener('click', e => {
    if (st.suppressClick) { st.suppressClick = false; return; }
    const card = e.target.closest('.cc-card');
    if (card) focusCard(+card.dataset.i);
  });
  root.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const base = st.target ?? nearest(st.angle);
    st.target = base - (e.key === 'ArrowRight' ? 1 : -1) * step;
    st.hold = performance.now() + 2800;
    wake();
    e.preventDefault();
  });
  root.addEventListener('wheel', e => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
    if (!d) return;
    e.preventDefault();
    const perPixel = 180 / (Math.PI * R * st.fit);
    st.target = null;
    st.angle -= d * perPixel;
    st.vel = -d * perPixel * 30;
    st.hold = performance.now() + 1600;
    wake();
  }, { passive: false });

  measure();
  render(performance.now());
}

const galleries = {
  ccCarlos: [
    { src: 'img/carlos/c1.jpg', alt: 'Logo dorado de Carlos Barberán' },
    { src: 'img/carlos/c2.jpg', alt: 'Cartel de MDT Radio, Remember 90s y 2000' },
    { src: 'img/carlos/c3.jpg', alt: 'Carlos mezclando en la controladora' },
    { src: 'img/carlos/c4.jpg', alt: 'Carlos pinchando con auriculares' },
    { src: 'img/carlos/c5.jpg', alt: 'Carlos de espaldas frente al público' },
    { src: 'img/carlos/c6.jpg', alt: 'Logo de 90 Music Dance' },
    { src: 'img/carlos/c7.jpg', alt: 'Retrato de Carlos con gafas de sol' },
    { src: 'img/carlos/c8.jpg', alt: 'Carlos pinchando frente a una multitud' }
  ],
  ccRad: [
    { src: 'img/rad/r1.jpg', alt: 'DJ Rad pinchando en un local con luces azules' },
    { src: 'img/rad/r2.jpg', alt: 'DJ Rad en la cabina de la Falla Bonavista i Voltants' },
    { src: 'img/rad/r3.jpg', alt: 'DJ Rad mezclando con auriculares' },
    { src: 'img/rad/r4.jpg', alt: 'DJ Rad en su estudio' },
    { src: 'img/rad/r5.jpg', alt: 'Manos de DJ Rad en la controladora' },
    { src: 'img/rad/r6.jpg', alt: 'DJ Rad pinchando al aire libre' },
    { src: 'img/rad/r7.jpg', alt: 'Logo de DJ Rad' }
  ],
  // Con solo 2 fotos se repiten para que el carrusel forme un círculo completo
  ccToni: [
    { src: 'img/toni/t1.jpg', alt: 'Toni Quintana con auriculares' },
    { src: 'img/toni/t2.jpg', alt: 'Logo de Toni Quintana' },
    { src: 'img/toni/t1.jpg', alt: 'Toni Quintana con auriculares' },
    { src: 'img/toni/t2.jpg', alt: 'Logo de Toni Quintana' }
  ]
};

Object.entries(galleries).forEach(([id, items]) => {
  const root = document.getElementById(id);
  if (root) circularCarousel(root, items);
});
