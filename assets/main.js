(() => {
  'use strict';
  const WA = '5533998511570';
  const MSG = {
    nav: 'Olá, Dra. Araccelly! Vim pelo seu site e gostaria de agendar uma conversa.',
    hero: 'Olá, Dra. Araccelly! Vim pelo seu site e gostaria de agendar uma conversa sobre direito de família.',
    'hero-fim': 'Olá, Dra. Araccelly! Vim pelo seu site e gostaria de agendar uma conversa sobre direito de família.',
    duvida: 'Olá, Dra. Araccelly! Vim pelo seu site e tenho uma dúvida sobre a minha situação como madrasta.',
    rodape: 'Olá, Dra. Araccelly! Vim pelo seu site e gostaria de mais informações.',
    flutuante: 'Olá, Dra. Araccelly! Vim pelo seu site e gostaria de conversar.'
  };
  const waLink = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  document.querySelectorAll('[data-wa]').forEach(a => { a.href = waLink(MSG[a.dataset.wa] || MSG.nav); });

  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smooth = (p, e0, e1) => { const t = clamp((p - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- mosaico (peças geradas com semente fixa) ---------- */
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const NS = 'http://www.w3.org/2000/svg';
  function buildMosaic(svg) {
    const n = +svg.dataset.cells || 6, R = rng(+svg.dataset.seed || 1), S = 300, c = S / n;
    const dark = svg.closest('.hold, .contact');
    const pal = dark ? ['#3A2F2B', '#4A3D38', '#5A4A43', '#6B5A51', '#D9CCBC', '#B8925A'] : ['#D9CCBC', '#CFC0AE', '#E3D9CC', '#3A2F2B', '#231B19', '#B8925A'];
    const pts = [];
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
      const edge = x === 0 || y === 0 || x === n || y === n;
      pts.push([x * c + (edge ? 0 : (R() - .5) * c * .55), y * c + (edge ? 0 : (R() - .5) * c * .55)]);
    }
    const P = (x, y) => pts[y * (n + 1) + x];
    const pieces = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const a = P(x, y), b = P(x + 1, y), d = P(x, y + 1), e = P(x + 1, y + 1);
      const tri = R() > .5 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]];
      tri.forEach(t => pieces.push(t));
    }
    const accIdx = new Set([Math.floor(R() * pieces.length), Math.floor(R() * pieces.length), Math.floor(R() * pieces.length)]);
    return pieces.map((t, i) => {
      const el = document.createElementNS(NS, 'polygon');
      el.setAttribute('points', t.map(p => p.map(v => v.toFixed(1)).join(',')).join(' '));
      const r = R();
      el.setAttribute('fill', accIdx.has(i) ? '#A3192A' : pal[Math.floor(r * r * pal.length * 1.0) % pal.length]);
      svg.appendChild(el);
      const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
      const ang = Math.atan2(cy - S / 2, cx - S / 2) + (R() - .5) * 1.2;
      const dist = 40 + R() * 120;
      return { el, cx, cy, dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist, rot: (R() - .5) * 90, last: -1 };
    });
  }
  function setMosaic(pieces, k) {
    const q = Math.round(k * 400) / 400;
    for (const p of pieces) {
      if (p.last === q) continue; p.last = q;
      const u = 1 - q, e = u * u * (3 - 2 * u);
      p.el.setAttribute('transform', `translate(${(p.dx * e).toFixed(1)} ${(p.dy * e).toFixed(1)}) rotate(${(p.rot * e).toFixed(1)} ${p.cx.toFixed(1)} ${p.cy.toFixed(1)})`);
      p.el.style.opacity = (0.5 + 0.5 * q).toFixed(3);
    }
  }
  const mosaics = {};
  document.querySelectorAll('svg.mosaic').forEach(s => { mosaics[s.classList.contains('mosaic-hero') ? 'hero' : s.id || 'cta'] = buildMosaic(s); });

  /* ---------- hero guiado por scroll (modo imagem) ---------- */
  const hero = document.querySelector('.hero');
  const img = document.getElementById('heroImg');
  const bands = [...document.querySelectorAll('.band')].map((el, i, arr) => ({ el, a: +el.dataset.a, b: +el.dataset.b, first: i === 0, last: i === arr.length - 1, op: -1, k: -1 }));
  const GATES = [
    '(max-width: 720px)',
    '(orientation: portrait) and (max-width: 1024px)',
    '(orientation: portrait) and (pointer: coarse)',
    '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',
    '(prefers-reduced-motion: reduce)'
  ];
  let scrubOn = false, target = 0, shown = 0, rafId = null, loadK = 0, loadStart = performance.now(), lastImg = '';
  const heroProgress = () => { const r = hero.getBoundingClientRect(); const span = r.height - innerHeight; return span > 0 ? clamp(-r.top / span, 0, 1) : 0; };

  function paint(p) {
    const t = `translate3d(${(-1.5 * p).toFixed(2)}%, ${(-3 * p).toFixed(2)}%, 0) scale(${(1 + 0.14 * p).toFixed(4)})`;
    if (t !== lastImg) { img.style.transform = t; lastImg = t; }
    for (const b of bands) {
      const f = Math.min(0.03, (b.b - b.a) / 3);
      let op = (b.first ? 1 : smooth(p, b.a, b.a + f)) * (b.last ? 1 : 1 - smooth(p, b.b - f, b.b));
      if (b.last && p < b.a) op = 0;
      let k = clamp((p - b.a) / Math.min(0.06, (b.b - b.a) * .35), 0, 1);
      if (b.first) k = Math.max(k, loadK);
      op = Math.round(op * 1000) / 1000;
      if (Math.abs(op - b.op) > 0.004 || (op === 0) !== (b.op === 0)) {
        b.el.style.opacity = op; b.op = op;
        const vis = op > 0.5;
        b.el.setAttribute('aria-hidden', vis ? 'false' : 'true');
        b.el.style.visibility = op <= 0.001 ? 'hidden' : 'visible';
        b.el.querySelectorAll('a').forEach(a => a.tabIndex = vis ? 0 : -1);
      }
      if (Math.abs(k - b.k) > 0.008 || (k === 1 && b.k !== 1)) { b.el.style.setProperty('--k', k.toFixed(3)); b.k = k; }
    }
    if (mosaics.hero) setMosaic(mosaics.hero, clamp((p - 0.66) / 0.26, 0, 1));
  }
  function loop() {
    const now = performance.now();
    loadK = clamp((now - loadStart) / 900, 0, 1);
    shown += (target - shown) * 0.14;
    if (Math.abs(target - shown) < 0.0005) shown = target;
    paint(shown);
    rafId = (shown !== target || loadK < 1) ? requestAnimationFrame(loop) : null;
  }
  const onScroll = () => { target = heroProgress(); if (rafId === null) rafId = requestAnimationFrame(loop); };
  function enableScrub() {
    if (scrubOn) return; scrubOn = true;
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll, { passive: true });
    bands.forEach(b => { b.op = -1; b.k = -1; b.el.style.visibility = ''; });
    target = shown = heroProgress();
    onScroll();
  }
  function disableScrub() {
    if (!scrubOn) return; scrubOn = false;
    removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll);
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    img.style.transform = ''; lastImg = '';
    bands.forEach(b => { b.el.style.opacity = ''; b.el.style.visibility = ''; b.el.style.removeProperty('--k'); b.el.querySelectorAll('a').forEach(a => a.tabIndex = 0); });
    if (mosaics.hero) setMosaic(mosaics.hero, 1);
  }
  function applyHeroMode() { if (GATES.some(q => matchMedia(q).matches)) disableScrub(); else enableScrub(); }
  const MQLS = GATES.map(q => matchMedia(q));
  MQLS.forEach(m => m.addEventListener('change', applyHeroMode));
  applyHeroMode();

  /* ---------- nav sólida + WhatsApp flutuante ---------- */
  const nav = document.getElementById('nav'), wa = document.getElementById('waFloat'), contact = document.getElementById('contato');
  let contactVisible = false;
  new IntersectionObserver(es => es.forEach(e => { contactVisible = e.isIntersecting; uiScroll(); }), { threshold: 0.15 }).observe(contact);
  function uiScroll() {
    const y = scrollY;
    nav.classList.toggle('solid', y > 40);
    const past = y > innerHeight * 0.9;
    wa.classList.toggle('show', past && !contactVisible);
  }
  addEventListener('scroll', uiScroll, { passive: true }); uiScroll();

  /* ---------- entradas ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add('in'); io.unobserve(el);
    setTimeout(() => el.classList.add('settled'), 1300);
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* linha das etapas desenhada pelo scroll */
  const track = document.getElementById('steps');
  const drawSteps = () => {
    const r = track.getBoundingClientRect();
    const d = reduceMQ.matches ? 1 : clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.2), 0, 1);
    track.style.setProperty('--draw', d.toFixed(3));
  };
  addEventListener('scroll', drawSteps, { passive: true }); drawSteps();

  /* mosaico do CTA: monta quando aparece */
  if (mosaics.cta) {
    setMosaic(mosaics.cta, reduceMQ.matches ? 1 : 0);
    const ctaSvg = document.querySelector('.mosaic-cta');
    new IntersectionObserver((es, o) => es.forEach(e => {
      if (!e.isIntersecting) return; o.disconnect();
      if (reduceMQ.matches) return setMosaic(mosaics.cta, 1);
      const t0 = performance.now();
      const step = now => { const k = clamp((now - t0) / 1400, 0, 1); setMosaic(mosaics.cta, k); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), { threshold: 0.4 }).observe(ctaSvg);
  }

  /* ---------- momento interativo: segurar para montar ---------- */
  const holdSec = document.querySelector('.hold'), holdBtn = document.getElementById('holdBtn'), ring = document.getElementById('holdRing');
  const hp = mosaics.holdMosaic; let hk = 0, holding = false, done = false, hRaf = null, hLast = 0;
  const renderHold = () => { setMosaic(hp, hk); ring.style.strokeDashoffset = (132 * (1 - hk)).toFixed(1); };
  function finishHold() { done = true; hk = 1; renderHold(); holdSec.classList.add('done'); holdBtn.querySelector('.hold-label').textContent = 'Montado'; holdBtn.classList.remove('on'); }
  function tick(now) {
    const dt = Math.min(64, now - hLast) / 1000; hLast = now;
    if (holding) hk = Math.min(1, hk + dt / 1.6); else hk = Math.max(0, hk - dt / 1.1);
    renderHold();
    if (hk >= 1) { hRaf = null; return finishHold(); }
    hRaf = (holding || hk > 0) ? requestAnimationFrame(tick) : null;
  }
  const start = e => { if (done) return; if (e && e.cancelable) e.preventDefault(); holding = true; holdBtn.classList.add('on'); if (!hRaf) { hLast = performance.now(); hRaf = requestAnimationFrame(tick); } };
  const stop = () => { holding = false; holdBtn.classList.remove('on'); if (!hRaf && !done && hk > 0) { hLast = performance.now(); hRaf = requestAnimationFrame(tick); } };
  holdBtn.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(ev => holdBtn.addEventListener(ev, stop));
  holdBtn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); });
  holdBtn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') stop(); });
  holdBtn.addEventListener('contextmenu', e => e.preventDefault());
  renderHold();

  /* ---------- movimento reduzido ao vivo ---------- */
  function pinToFinalStates() {
    if (!done) finishHold();
    if (mosaics.cta) setMosaic(mosaics.cta, 1);
    drawSteps();
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('in', 'settled'));
  }
  if (reduceMQ.matches) pinToFinalStates();
  reduceMQ.addEventListener('change', e => { if (e.matches) pinToFinalStates(); else { applyHeroMode(); drawSteps(); } });

  /* abas escondidas pausam animações */
  document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));

  /* ---------- formulário → WhatsApp ---------- */
  const form = document.getElementById('form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const nome = form.nome.value.trim(), assunto = form.assunto.value, local = form.local.value.trim(), msg = form.msg.value.trim();
    let ok = true;
    const flag = (el, id, txt) => { document.getElementById(id).textContent = txt; el.classList.toggle('bad', !!txt); el.setAttribute('aria-invalid', txt ? 'true' : 'false'); if (txt) ok = false; };
    flag(form.nome, 'e-nome', nome.length < 2 ? 'Escreva seu nome.' : '');
    flag(form.assunto, 'e-assunto', !assunto ? 'Escolha o assunto.' : '');
    if (!ok) { form.querySelector('.bad').focus(); return; }
    let t = `Olá, Dra. Araccelly! Meu nome é ${nome}. Vim pelo site e quero conversar sobre: ${assunto}.`;
    if (local) t += ` Moro em ${local}.`;
    if (msg) t += `\n\n${msg}`;
    window.open(waLink(t), '_blank', 'noopener');
    const okEl = document.getElementById('formOk'); okEl.hidden = false;
  });
})();
