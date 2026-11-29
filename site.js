// MIAMI VICE landing page: motion and interaction. Every word and picture is in index.html; this file only moves things.
// Without it, without GSAP, with reduced motion or with ?plain in the address, the page is calm and fully readable:
// no smooth scroll, no pinning, no liquid cursor, and the flex catalogue is a plain swipeable row.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const gsap = window.gsap, ST = window.ScrollTrigger;
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('plain');
const MOTION = !!(gsap && ST) && !CALM;
const MOUSE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const html = document.documentElement;
html.classList.add('js', MOTION ? 'motion' : 'plain');
if (!MOTION) html.classList.remove('intro');
let lenis = null, cursorOn = false;
const topGap = () => parseFloat(getComputedStyle(html).scrollPaddingTop) || 72;

// ---------- always on: nav frost, anchors, menu, picture viewer, keys ----------
const bar = $('#nav');
const frost = () => bar.classList.toggle('is-solid', scrollY > 80);
addEventListener('scroll', frost, { passive: true });
frost();

const menu = $('#menu');
const closeMenu = () => { if (menu.open) menu.open = false; };
menu.addEventListener('toggle', () => {
  html.classList.toggle('menu-open', menu.open);
  if (menu.open) {
    lenis?.stop();
    if (MOTION) gsap.fromTo('.menu-sheet a span, .menu-note', { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .9, stagger: .05, ease: 'expo.out' });
  } else lenis?.start();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
document.addEventListener('click', (e) => {
  if (menu.open && !e.target.closest('.menu')) closeMenu();
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  closeMenu();
  const id = a.getAttribute('href'), el = id.length > 1 && document.getElementById(id.slice(1));
  if (!el || !lenis) return;   // without smooth scroll the browser's own jump (with scroll-padding) is used
  e.preventDefault();
  lenis.start();
  // Lenis already subtracts the page's scroll-padding-top; a pinned scene lands exactly on its pin start instead
  lenis.scrollTo(id === '#top' ? 0 : el, { offset: id === '#top' ? 0 : el.classList.contains('is-pinned') ? topGap() : 0, duration: 1.6 });
  history.replaceState(null, '', id);
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
});

// picture viewer: the picture lists, and the posters of the flex catalogue
const lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
let lbList = [], lbAt = 0;
const full = (src) => src.replace(/-s\.webp$/, '.webp');
function lbShow(i) {
  lbAt = (i + lbList.length) % lbList.length;
  const it = lbList[lbAt];
  lbImg.src = it.src; lbImg.alt = it.alt; lbImg.width = it.w; lbImg.height = it.h; lbCap.textContent = it.cap;
  $('.lb-nav').hidden = lbList.length < 2;
  if (MOTION) gsap.fromTo(lbImg, { scale: 1.04, opacity: 0 }, { scale: 1, opacity: 1, duration: .9, ease: 'expo.out', overwrite: true });
}
function lbOpen(list, i) {
  lbList = list; lbShow(i);
  if (!lb.open) { lb.showModal(); lenis?.stop(); html.classList.remove('has-goo'); }
}
// restore scroll and cursor right away on every way out (button, backdrop, Escape), not only on the async 'close' event
const lbDone = () => { lenis?.start(); if (cursorOn) html.classList.add('has-goo'); };
const lbClose = () => { lb.close(); lbDone(); };
lb.addEventListener('close', lbDone);
lb.addEventListener('cancel', lbDone);
lb.addEventListener('click', (e) => {
  if (e.target === lb || e.target.closest('#lbClose')) lbClose();
  else if (e.target.closest('#lbPrev')) lbShow(lbAt - 1);
  else if (e.target.closest('#lbNext')) lbShow(lbAt + 1);
});
lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') lbShow(lbAt - 1); if (e.key === 'ArrowRight') lbShow(lbAt + 1); });
// every list marked data-gallery (gallery, city, car) opens as its own set
$$('[data-gallery]').forEach((ul) => {
  const lis = $$(':scope > li', ul);
  const list = lis.map((li) => { const img = $('img', li); return { src: full(img.getAttribute('src')), alt: img.alt, cap: $('.cap', li).textContent, w: img.width, h: img.height }; });
  lis.forEach((li, i) => $('.shot', li).addEventListener('click', () => lbOpen(list, i)));
});

// keys answer when the same key is pressed on the visitor's keyboard
const keyMap = new Map();
$$('.key[data-code]').forEach((k) => k.dataset.code.split(' ').forEach((c) => { if (!keyMap.has(c)) keyMap.set(c, []); keyMap.get(c).push(k); }));
const press = (code, on) => keyMap.get(code)?.forEach((k) => k.classList.toggle('down', on));
addEventListener('keydown', (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && !lb.open) press(e.code, true); });
addEventListener('keyup', (e) => press(e.code, false));
addEventListener('mousedown', (e) => { if (e.button === 2) press('Mouse2', true); });
addEventListener('mouseup', (e) => { if (e.button === 2) press('Mouse2', false); });
addEventListener('blur', () => $$('.key.down').forEach((k) => k.classList.remove('down')));

if (MOTION) motion();

// ---------- motion: slow and heavy, expo/power3 eases, reveals from masks ----------
function motion() {
  const Split = window.SplitText;
  gsap.registerPlugin(...[ST, Split].filter(Boolean));
  gsap.config({ nullTargetWarn: false });
  ST.config({ ignoreMobileResize: true });
  if (window.Lenis) {
    lenis = new Lenis({ autoRaf: false, lerp: .085 });
    window.__lenis = lenis;   // for screenshots and debugging only
    lenis.on('scroll', ST.update);
    ST.addEventListener('refresh', () => lenis.resize());   // pin spacers change the page height; keep Lenis's limit in step
    gsap.ticker.add((t) => lenis.raf(t * 1000));
  }
  gsap.ticker.lagSmoothing(0);
  const mm = gsap.matchMedia();

  hero(Split);

  // nav: the current section is marked
  const navMap = [['#about', '#about'], ['#game', '#about'], ['#systems', '#systems'], ['#gallery', '#gallery'], ['#world', '#world'], ['#vehicles', '#vehicles'], ['#party', '#vehicles'], ['#catalogue', '#vehicles'], ['#city', '#world'], ['#devlog', '#facts'], ['#facts', '#facts'], ['.specs', '#facts'], ['#play', '#play'], ['#faq', '#play']];
  const links = $$('.nav-links a');
  navMap.forEach(([sel, href]) => ST.create({ trigger: sel, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => { if (s.isActive) links.forEach((a) => (a.getAttribute('href') === href ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); } }));
  ST.create({ trigger: '#about', start: 'top 50%', onLeaveBack: () => links.forEach((a) => a.removeAttribute('aria-current')) });

  // ---- the loop: pinned, each of the five steps in turn ----
  loopScene();

  // ---- the flex catalogue slider ----
  catalogue();

  // ---- the picture chapter: pinned, each capture wipes up over the last ----
  cinema();

  // ---- the city: a picture floats near the pointer; the brand names run with the scroll ----
  city();

  // ---- confirmed / not announced / planned: lines one by one ----
  $$('.lines').forEach((list) => gsap.fromTo($$('li', list), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .06, ease: 'power3.out', scrollTrigger: { trigger: list, start: 'top 86%', once: true } }));

  // ---- where to play: the picture settles ----
  gsap.fromTo('.play-media img', { scale: 1.08 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#play', start: 'top bottom', end: 'top top', scrub: true } });

  // questions open with a small drop
  $$('.faq details').forEach((d) => d.addEventListener('toggle', () => { if (d.open) gsap.from($('p', d), { y: -8, opacity: 0, duration: .7, ease: 'power3.out' }); }));

  // footer wordmark rises letter by letter with the last bit of scroll
  if (Split) gsap.from(Split.create('.foot-mark', { type: 'chars', charsClass: 'ch' }).chars, { yPercent: 40, opacity: 0, stagger: .05, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top 90%', end: 'bottom bottom', scrub: .8 } });

  // ---- shared reveals: headings by line out of a mask, blocks up, pictures by wipe, slow parallax ----
  if (Split) $$('.split').forEach((h) => Split.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
    onSplit: (s) => gsap.from(s.lines, { yPercent: 105, duration: 1.3, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } }) }));
  gsap.set('.up', { y: 36, opacity: 0 });
  ST.batch('.up', { start: 'top 92%', once: true, onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 1.1, stagger: .07, ease: 'power3.out' }) });
  $$('.pic').forEach((ph) => reveal(ph, $('img', ph), ph));
  $$('.par').forEach((fig) => gsap.fromTo($('img', fig), { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: fig.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }));

  magnets();
  if (MOUSE) liquidCursor();

  ST.sort?.();
  addEventListener('load', () => ST.refresh());
}

// a picture opens with an upward wipe while it settles from 1.08 to 1
function reveal(box, img, trigger) {
  const st = { trigger, start: 'top 86%', once: true };
  gsap.fromTo(box, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.out', scrollTrigger: st });
  gsap.fromTo(img, { scale: 1.08 }, { scale: 1, duration: 1.6, ease: 'expo.out', scrollTrigger: { ...st } });
}

// Hero: on the first visit of a session the wordmark rises out of its mask while the picture settles (under 1.6 s).
// Then: slow parallax on scroll and a very slight drift of the picture with the pointer.
function hero(Split) {
  if (html.classList.contains('intro')) {
    try { sessionStorage.setItem('mv-intro', '1'); } catch { /* private mode: the intro may play again, that is fine */ }
    const sp = Split ? Split.create('#title', { type: 'lines,chars', mask: 'lines', linesClass: 'ln', charsClass: 'wc' }) : null;
    const tl = gsap.timeline({ onComplete: () => sp?.revert() });
    if (sp) gsap.set(sp.chars, { yPercent: 118 });
    html.classList.remove('intro');
    tl.fromTo('#heroDrift', { scale: 1.12 }, { scale: 1, duration: 1.55, ease: 'expo.out' }, 0)
      .from('#nav', { opacity: 0, duration: 1.2, ease: 'power2.out', clearProps: 'opacity' }, .2)
      .from('.pitch, .hero-facts, .cta, .hero-cap', { y: 18, opacity: 0, duration: .95, stagger: .05, ease: 'power3.out', clearProps: 'transform,opacity' }, .45);
    if (sp) tl.to(sp.chars, { yPercent: 0, duration: 1.05, stagger: .05, ease: 'expo.out' }, .08);
  }
  slides();
  gsap.to('#heroMedia', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('#heroCopy', { y: -60, opacity: .25, ease: 'none', scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true } });
  if (!MOUSE) return;
  let on = true;
  ST.create({ trigger: '#top', start: 'top bottom', end: 'bottom top', onToggle: (s) => { on = s.isActive; } });
  const x = gsap.quickTo('#heroDrift', 'x', { duration: 2, ease: 'power3' }), y = gsap.quickTo('#heroDrift', 'y', { duration: 2, ease: 'power3' });
  addEventListener('pointermove', (e) => { if (on && e.pointerType === 'mouse') { x((e.clientX / innerWidth - .5) * -16); y((e.clientY / innerHeight - .5) * -10); } }, { passive: true });
}

// The loop. Pinned only when the whole scene fits the screen; otherwise each step simply reveals as it passes.
function loopScene() {
  const loop = $('#game'), pin = $('.loop-pin', loop), stage = $('#loopStage'), lis = $$('#steps li'), figs = lis.map((li) => $('.step-fig', li));
  loop.classList.add('is-pinned');
  stage.prepend(...figs);
  if (pin.scrollHeight > pin.clientHeight + 1) {
    loop.classList.remove('is-pinned');
    lis.forEach((li, i) => li.append(figs[i]));
    lis.forEach((li) => {
      gsap.fromTo($$(':scope > b, :scope > div', li), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .06, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 88%', once: true } });
      reveal($('.ph', li), $('.ph > *', li), li);
    });
    return;
  }
  const setBar = gsap.quickSetter('#stageBar', 'scaleX');
  let cur = -1, z = 1;
  gsap.set(figs, { autoAlpha: 0 });
  gsap.set(lis, { opacity: .3 });
  const setStep = (i) => {
    if (i === cur) return;
    const prev = cur; cur = i;
    lis.forEach((li, k) => gsap.to(li, { opacity: k === i ? 1 : .3, duration: .7, ease: 'power3.out', overwrite: true }));
    if (prev >= 0) {
      gsap.to($('figcaption', figs[prev]), { opacity: 0, duration: .3, overwrite: true });
      gsap.to(figs[prev], { autoAlpha: 0, duration: .6, delay: .55, ease: 'power2.inOut', overwrite: true });
    }
    gsap.set(figs[i], { autoAlpha: 1, zIndex: ++z, overwrite: true });
    gsap.fromTo($('.ph', figs[i]), { clipPath: i > prev ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.out', overwrite: true });
    gsap.fromTo($('.ph > *', figs[i]), { scale: 1.08 }, { scale: 1, duration: 1.4, ease: 'expo.out', overwrite: true });
    gsap.fromTo($('figcaption', figs[i]), { opacity: 0 }, { opacity: 1, duration: .8, delay: .25, overwrite: true });
  };
  setStep(0);
  ST.create({ trigger: loop, pin, start: 'top top', end: () => '+=' + innerHeight * 3.4, invalidateOnRefresh: true,
    onUpdate: (s) => { setStep(Math.min(4, Math.floor(s.progress * 5))); setBar(s.progress); } });
}

// The flex catalogue: one made-up brand per slide. The giant brand word sits behind the poster; the stage takes a very
// dark tint from the poster.
function catalogue() {
  const sec = $('#catalogue'), stage = $('#catStage'), word = $('#catWord'), hero = $('#catHero'), tilt = $('#catTilt'), img = $('#catImg'), thumbs = $('#catThumbs');
  const items = $$('#catRow li').map((li) => { const im = $('img', li); return { name: $('h3', li).textContent, line: $('p', li).textContent, src: im.getAttribute('src'), alt: im.alt, w: im.width, h: im.height, wide: im.width > im.height, tone: li.dataset.tone }; });
  sec.classList.add('is-slider'); stage.hidden = false; $('#catCtrl').hidden = false; $('#catFoot').hidden = false; stage.dataset.cur = 'Drag';
  const posters = items.map((it) => ({ src: full(it.src), alt: it.alt, cap: `${it.name}. Concept art.`, w: it.w, h: it.h }));
  const W = () => stage.clientWidth;

  const setWord = (name) => {
    word.style.setProperty('--len', name.length);
    const mask = document.createElement('span'); mask.className = 'wmask';
    for (const c of name) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c === ' ' ? ' ' : c; mask.append(s); }
    word.replaceChildren(mask);
    return $$('.ch', mask);
  };
  thumbs.replaceChildren(...items.map((it, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.setAttribute('aria-label', 'Show ' + it.name);
    const t = document.createElement('img'); t.src = it.src; t.alt = ''; t.width = it.w; t.height = it.h; t.loading = 'lazy'; b.append(t); return b;
  }));
  const mark = (n) => $$('button', thumbs).forEach((b) => (+b.dataset.i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  const setHero = (it) => { img.src = it.src; img.alt = it.alt; hero.classList.toggle('wide', it.wide); };

  let cur = 0, busy = false;
  gsap.set(stage, { backgroundColor: items[0].tone });
  stage.classList.toggle('is-wide', items[0].wide); setWord(items[0].name); setHero(items[0]); mark(0);
  ST.create({ trigger: sec, start: 'top 180%', once: true, onEnter: () => items.forEach((it) => { new Image().src = it.src; }) });

  function go(n, dir = 1) {
    n = (n + items.length) % items.length;
    if (n === cur || busy) return;
    busy = true; cur = n; auto.restart(true); mark(n);
    const it = items[n], w = W(), oldCh = $$('.ch', word);
    gsap.timeline({ onComplete: () => { busy = false; } })
      .to(stage, { backgroundColor: it.tone, duration: 1.4, ease: 'power2.inOut' }, 0)
      // the poster leaves along an arc and the next one swings in from the other side
      .to(hero, { x: -dir * w * .45, duration: .6, ease: 'power2.in' }, 0)
      .to(hero, { y: w * .1, rotation: -dir * 14, opacity: 0, duration: .6, ease: 'power3.in' }, 0)
      .add(() => setHero(it), .6)
      .fromTo(hero, { x: dir * w * .45 }, { x: 0, duration: 1.1, ease: 'expo.out', immediateRender: false }, .62)
      .fromTo(hero, { y: w * .1, rotation: dir * 14, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.1, ease: 'power3.out', immediateRender: false }, .62)
      // the giant word rolls out letter by letter, the new one rolls in
      .to(oldCh, { yPercent: -110, opacity: 0, duration: .5, stagger: { each: .03, from: dir > 0 ? 'start' : 'end' }, ease: 'power3.in' }, 0)
      .add(() => stage.classList.toggle('is-wide', it.wide), .5)
      .add(() => gsap.fromTo(setWord(it.name), { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: { each: .045, from: dir > 0 ? 'start' : 'end' }, ease: 'expo.out' }), .5)
      .to('#catCopy > *', { y: 14, opacity: 0, duration: .35, stagger: .04, ease: 'power2.in' }, 0)
      .add(() => { $('#catName').textContent = it.name; $('#catLine').textContent = it.line; $('#catNum').textContent = String(n + 1).padStart(2, '0'); }, .42)
      .to('#catCopy > *', { y: 0, opacity: 1, duration: .9, stagger: .06, ease: 'power3.out' }, .7);
  }

  // first arrival: the poster rises, the word comes in once
  ST.create({ trigger: stage, start: 'top 70%', once: true, onEnter: () => {
    gsap.from(hero, { y: 120, opacity: 0, duration: 1.4, ease: 'expo.out' });
    gsap.from($$('.ch', word), { yPercent: 110, duration: 1.2, stagger: .05, ease: 'expo.out' });
  } });

  // controls: buttons, thumbnails, drag or swipe, arrow keys, a slow auto-advance
  $('#catPrev').addEventListener('click', () => go(cur - 1, -1));
  $('#catNext').addEventListener('click', () => go(cur + 1, 1));
  thumbs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.i, +b.dataset.i < cur ? -1 : 1); });
  const openPoster = () => lbOpen(posters, cur);
  $('#catOpen').addEventListener('click', openPoster);
  let down = null, dragged = false;
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; down = { x: e.clientX, y: e.clientY }; dragged = false; });
  stage.addEventListener('pointermove', (e) => { if (!down || busy) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 8) { dragged = true; gsap.set(hero, { x: dx * .35, rotation: dx * .015 }); } });
  const release = (e) => {
    if (!down) return;
    const dx = e.clientX - down.x; down = null;
    if (Math.abs(dx) > 60 && !busy) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    else if (dragged) gsap.to(hero, { x: 0, rotation: 0, duration: 1, ease: 'expo.out' });
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', () => { down = null; gsap.to(hero, { x: 0, rotation: 0, duration: .6 }); });
  hero.addEventListener('click', () => { if (!dragged) openPoster(); });

  let inView = false, hover = false, focus = false;
  const auto = gsap.delayedCall(7, () => { if (inView && !hover && !focus && !lb.open && !document.hidden) go(cur + 1, 1); auto.restart(true); }).pause();
  ST.create({ trigger: stage, start: 'top 75%', end: 'bottom 25%', onToggle: (s) => { inView = s.isActive; if (inView) auto.restart(true); else auto.pause(); } });
  stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  stage.addEventListener('pointerleave', () => { hover = false; });
  sec.addEventListener('focusin', () => { focus = true; });
  sec.addEventListener('focusout', (e) => { if (!sec.contains(e.relatedTarget)) focus = false; });
  addEventListener('keydown', (e) => {
    if (!inView || lb.open || menu.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') go(cur + 1, 1);
    if (e.key === 'ArrowLeft') go(cur - 1, -1);
  });
  // depth: the poster tilts a little and the word drifts the other way as the mouse moves over the stage
  if (MOUSE) {
    gsap.set(tilt, { transformPerspective: 1000 });
    const rx = gsap.quickTo(tilt, 'rotationX', { duration: 1.2, ease: 'power3' }), ry = gsap.quickTo(tilt, 'rotationY', { duration: 1.2, ease: 'power3' });
    const wx = gsap.quickTo(word, 'x', { duration: 1.4, ease: 'power3' }), wy = gsap.quickTo(word, 'y', { duration: 1.4, ease: 'power3' });
    stage.addEventListener('pointermove', (e) => { if (down) return; const r = stage.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5; ry(nx * 10); rx(ny * -8); wx(nx * -28); wy(ny * -12); });
    stage.addEventListener('pointerleave', () => { rx(0); ry(0); wx(0); wy(0); });
  }
}

// The city: on a desktop pointer the picture of the hovered spot floats near the cursor with a soft lag; the brand
// marquee runs faster with the scroll and stops off-screen.
function city() {
  const tape = gsap.to('#marquee', { xPercent: -50, duration: 46, ease: 'none', repeat: -1 });
  ST.create({ trigger: '.marquee', start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? tape.resume() : tape.pause()),
    onUpdate: (s) => { const v = clamp(s.getVelocity() / 300, -6, 6); gsap.to(tape, { timeScale: Math.abs(v) < 1 ? (v < 0 ? -1 : 1) : v, duration: .4, overwrite: true }); } });
  gsap.fromTo('#spots li', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: '#spots', start: 'top 84%', once: true } });
  if (!MOUSE) return;
  const fl = $('#spotFloat'), fimg = $('img', fl), spots = $('#spots');
  const x = gsap.quickTo(fl, 'x', { duration: .9, ease: 'power3' }), y = gsap.quickTo(fl, 'y', { duration: .9, ease: 'power3' });
  gsap.set(fl, { xPercent: -50, yPercent: -50, scale: .92 });
  let first = true;
  spots.addEventListener('pointermove', (e) => {
    const tx = e.clientX + 200, ty = e.clientY;
    if (first) { gsap.set(fl, { x: tx, y: ty }); first = false; }
    x(tx); y(ty);
  });
  $$('li', spots).forEach((li) => li.addEventListener('pointerenter', () => {
    const src = $('.spot-pic img', li).getAttribute('src');
    if (fimg.getAttribute('src') !== src) { fimg.src = src; gsap.fromTo(fimg, { scale: 1.08 }, { scale: 1, duration: 1.2, ease: 'expo.out' }); }
    gsap.to(fl, { autoAlpha: 1, scale: 1, duration: .7, ease: 'power3.out', overwrite: 'auto' });
  }));
  spots.addEventListener('pointerleave', () => { first = true; gsap.to(fl, { autoAlpha: 0, scale: .92, duration: .5, ease: 'power2.out', overwrite: 'auto' }); });
}

function magnets() {
  if (!MOUSE) return;
  $$('.magnet').forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: .8, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: .8, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .2); y((e.clientY - r.top - r.height / 2) * .25); });
    b.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}

// The liquid cursor: one ivory drop on a spring that stretches with speed, plus one small trailing droplet, merged by the
// SVG goo filter inside a small box that travels with the drop. Over pictures and the slider it becomes an 84 px disc
// with a one-word label. It sleeps once the pointer rests.
function liquidCursor() {
  const goo = $('#goo'), head = $('.g-head', goo), drop = $('.g-drop', goo), label = $('#curLabel');
  const P = { x: innerWidth / 2, y: innerHeight / 2 }, H = { x: P.x, y: P.y, vx: 0, vy: 0 }, D = { x: P.x, y: P.y };
  let size = .2, sizeT = .2, idle = 999, shown = false, labelOn = false;
  cursorOn = true; html.classList.add('has-goo');
  gsap.set([goo, label], { opacity: 0 });
  gsap.set(label, { xPercent: -50, yPercent: -50 });
  const labX = gsap.quickSetter(label, 'x', 'px'), labY = gsap.quickSetter(label, 'y', 'px');
  const show = (on) => { if (on === shown) return; shown = on; gsap.to(goo, { opacity: on ? 1 : 0, duration: .3, overwrite: true }); gsap.to(label, { opacity: on && labelOn ? 1 : 0, duration: .2, overwrite: true }); };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; P.x = e.clientX; P.y = e.clientY; idle = 0; show(true); }, { passive: true });
  html.addEventListener('pointerleave', () => show(false));
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest?.('[data-cur], a, button, summary');
    const text = t?.dataset.cur || '';
    labelOn = !!text;
    sizeT = text ? 1 : t ? .42 : .2;
    goo.classList.toggle('is-label', labelOn);
    if (text) label.textContent = text;
    gsap.to(label, { opacity: labelOn && shown ? 1 : 0, duration: .3, overwrite: true });
    idle = 0;
  }, { passive: true });
  gsap.ticker.add(() => {
    if (!shown || idle > 90 || document.hidden) return;   // asleep once everything has settled
    idle++;
    H.vx = (H.vx + (P.x - H.x) * .16) * .66; H.vy = (H.vy + (P.y - H.y) * .16) * .66;
    H.x += H.vx; H.y += H.vy;
    D.x += (H.x - D.x) * .3; D.y += (H.y - D.y) * .3;
    size += (sizeT - size) * .14;
    const speed = Math.hypot(H.vx, H.vy), st = labelOn ? 0 : Math.min(speed / 40, .5), ang = Math.atan2(H.vy, H.vx) * 57.2958;
    goo.style.transform = `translate3d(${H.x}px,${H.y}px,0)`;
    head.style.transform = `rotate(${ang}deg) scale(${size * (1 + st)},${size * (1 - st * .4)})`;
    drop.style.transform = `translate3d(${clamp(D.x - H.x, -100, 100)}px,${clamp(D.y - H.y, -100, 100)}px,0) scale(${labelOn ? 0 : 1})`;
    labX(H.x); labY(H.y);
  });
}

// Hero captures: each holds a few seconds with a slow push-in, then dissolves into the next. Pauses off screen.
function slides() {
  const imgs = $$('.hero-slide');
  if (imgs.length < 2) return;
  const n = imgs.length, step = 6.5;
  gsap.set(imgs, { opacity: (i) => (i ? 0 : 1), zIndex: (i) => i });
  const tl = gsap.timeline({ repeat: -1 });
  imgs.forEach((img, i) => {
    const t = i * step, next = imgs[(i + 1) % n];
    tl.fromTo(img, { scale: 1.08 }, { scale: 1, duration: step + 1.8, ease: 'none', immediateRender: false }, t);
    // the next capture dissolves in on top; the first one is lifted above the last so the loop closes cleanly
    if (i === n - 1) tl.set(next, { zIndex: n, scale: 1.08 }, t + step - 1.8);
    tl.to(next, { opacity: 1, duration: 1.8, ease: 'power2.inOut' }, t + step - 1.8);
    if (i < n - 1) tl.set(img, { opacity: 0 }, t + step);
  });
  tl.set(imgs, { opacity: (i) => (i ? 0 : 1), zIndex: (i) => i }, n * step);
  ST.create({ trigger: '#top', start: 'top bottom', end: 'bottom top', onToggle: (st) => (st.isActive ? tl.play() : tl.pause()) });
}

// The picture chapter. Pinned: every capture wipes up from below over the last while its line rises in.
// Under reduced motion this never runs and the four figures simply stack (see .cine in site.css).
function cinema() {
  const sec = $('#miami'); if (!sec) return;
  const frames = $$('.cine-frame', sec);
  sec.classList.add('is-pinned');
  const tl = gsap.timeline({ scrollTrigger: { trigger: sec, pin: '.cine-pin', start: 'top top', end: () => '+=' + innerHeight * frames.length * .9, scrub: .6, invalidateOnRefresh: true,
    // a stop mid-wipe would hold two captures split by a hard seam, so the scroll settles on whole frames
    snap: { snapTo: 'labels', inertia: false, delay: .12, duration: { min: .25, max: .7 }, ease: 'power2.inOut' } } });
  tl.addLabel('start', 0);
  frames.forEach((f, i) => {
    const img = $('img', f), line = $$('figcaption > span', f);
    if (i) {
      tl.fromTo(f, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' }, i)
        .fromTo(img, { scale: 1.25, yPercent: 6 }, { scale: 1.04, yPercent: 0, duration: 1, ease: 'power2.out' }, i)
        .to($('img', frames[i - 1]), { scale: .94, opacity: .35, duration: 1, ease: 'power2.inOut' }, i);
    } else tl.fromTo(img, { scale: 1.12 }, { scale: 1.04, duration: 1, ease: 'none' }, 0);
    tl.fromTo(line, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, stagger: .06, ease: 'power3.out' }, i + .45);
    if (i < frames.length - 1) tl.to(line, { yPercent: -110, opacity: 0, duration: .35, ease: 'power2.in' }, i + 1.05);
    tl.addLabel('f' + i, i + .95);
  });
  tl.to({}, { duration: .5 }).addLabel('end');
}
