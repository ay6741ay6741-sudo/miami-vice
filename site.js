// NEON KEY landing page: motion and interaction. Every word and picture is in index.html; this file only moves things.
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
html.classList.add(MOTION ? 'motion' : 'plain');
let lenis = null;
const topGap = () => parseFloat(getComputedStyle(html).scrollPaddingTop) || 96;

// ---------- always on: anchors, menu, lightbox, keycaps, the glued cash ----------
const menu = $('.menu');
document.addEventListener('click', (e) => {
  if (menu?.open && !e.target.closest('.menu')) menu.open = false;
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  if (menu) menu.open = false;
  const id = a.getAttribute('href'), el = id.length > 1 && document.getElementById(id.slice(1));
  if (!el || !lenis) return;   // without smooth scroll the browser's own jump (with scroll-padding) is used
  e.preventDefault();
  // Lenis already subtracts the page's scroll-padding-top; a pinned scene lands exactly on its pin start instead
  lenis.scrollTo(id === '#top' ? 0 : el, { offset: id === '#top' ? 0 : el.classList.contains('is-pinned') ? topGap() : 0, duration: 1.5 });
  history.replaceState(null, '', id);
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
});

// lightbox: the camera roll, and the posters of the flex catalogue
const lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
let lbList = [], lbAt = 0;
const full = (src) => src.replace(/-s\.webp$/, '.webp');
function lbShow(i) {
  lbAt = (i + lbList.length) % lbList.length;
  const it = lbList[lbAt];
  lbImg.src = it.src; lbImg.alt = it.alt; lbImg.width = it.w; lbImg.height = it.h; lbCap.textContent = it.cap;
  $('#lbPrev').hidden = $('#lbNext').hidden = lbList.length < 2;
  if (MOTION) gsap.fromTo(lbImg, { scale: .92, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, ease: 'expo.out', overwrite: true });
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
const rollList = $$('#roll li').map((li) => { const img = $('img', li); return { src: full(img.getAttribute('src')), alt: img.alt, cap: $('.cap', li).textContent, w: img.width, h: img.height }; });
$$('#roll .shot').forEach((b, i) => b.addEventListener('click', () => lbOpen(rollList, i)));

// keycaps light up when the same key is pressed on the visitor's keyboard
const keyMap = new Map();
$$('.key[data-code]').forEach((k) => k.dataset.code.split(' ').forEach((c) => { if (!keyMap.has(c)) keyMap.set(c, []); keyMap.get(c).push(k); }));
const press = (code, on) => keyMap.get(code)?.forEach((k) => k.classList.toggle('down', on));
addEventListener('keydown', (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && !lb.open) press(e.code, true); });
addEventListener('keyup', (e) => press(e.code, false));
addEventListener('mousedown', (e) => { if (e.button === 2) press('Mouse2', true); });
addEventListener('mouseup', (e) => { if (e.button === 2) press('Mouse2', false); });
addEventListener('blur', () => $$('.key.down').forEach((k) => k.classList.remove('down')));

// the cash is glued: it wobbles, it never falls
let tries = 0, cloutBonus = 0;
$('#rain').addEventListener('click', () => {
  $('#rainNote').textContent = ['Still glued.', 'Nope. Glued.', 'Fake rich, actually broke.'][Math.min(tries++, 2)];
  cloutBonus += 1200;
  if (!MOTION) return;
  gsap.timeline()
    .to('#cash i', { y: -18, rotation: (i) => (i - 2) * 7, duration: .18, stagger: .03, ease: 'power2.out', overwrite: true })
    .to('#cash i', { y: 0, rotation: (i) => [0, -4, 3, -2, 0][i], duration: .9, ease: 'elastic.out(1, .3)', stagger: .03 });
});

let cursorOn = false;
if (MOTION) motion();

// ---------- motion ----------
function motion() {
  gsap.registerPlugin(...[ST, window.SplitText, window.DrawSVGPlugin, window.Flip].filter(Boolean));
  gsap.config({ nullTargetWarn: false });
  ST.config({ ignoreMobileResize: true });
  const Split = window.SplitText, Draw = !!window.DrawSVGPlugin;
  if (window.Lenis) {
    lenis = new Lenis({ autoRaf: false });
    lenis.on('scroll', ST.update);
    ST.addEventListener('refresh', () => lenis.resize());   // pin spacers change the page height; keep Lenis's limit in step
    gsap.ticker.add((t) => lenis.raf(t * 1000));
  }
  gsap.ticker.lagSmoothing(0);
  const mm = gsap.matchMedia();

  // ---- hero: the viewfinder opens, the frame draws, the title switches on like neon ----
  const title = Split ? Split.create('#title', { type: 'chars', charsClass: 'tch' }) : null;
  const intro = gsap.timeline({ delay: .1 })
    .from('#nav', { y: -30, opacity: 0, duration: .9, ease: 'expo.out', clearProps: 'transform,opacity' }, 0)
    .fromTo('#heroVf', { clipPath: 'inset(12% 10% 12% 10% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.4, ease: 'expo.inOut' }, 0)
    .from('#heroBg', { scale: 1.3, duration: 1.8, ease: 'expo.out' }, .1)
    .from('#heroVf .reticle', { scale: 1.8, opacity: 0, duration: .9, ease: 'back.out(2)' }, .7)
    .from('#heroVf .osd-top > *, .hero-shot figcaption', { y: 12, opacity: 0, duration: .6, stagger: .08, ease: 'power3.out' }, .9)
    .from('.edition, .pitch, .cta > *, .status', { y: 26, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out', clearProps: 'opacity' }, .7);
  if (Draw) intro.from('#heroVf .vf-frame path', { drawSVG: '50% 50%', duration: 1.2, ease: 'power3.inOut' }, .5);
  if (title) {
    intro.from(title.chars, { yPercent: 70, rotationX: -90, transformPerspective: 600, opacity: 0, transformOrigin: '50% 100%', duration: 1, stagger: .05, ease: 'expo.out' }, .35)
      .to(title.chars, { keyframes: { opacity: [1, .25, 1, .5, 1] }, duration: .5, stagger: { each: .07, from: 'random' }, ease: 'none' }, 1.9);
  }
  // reticle keeps hunting for focus, like a cheap phone camera
  gsap.to('#heroVf .reticle', { scale: .9, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2 });

  let heroOn = true;
  ST.create({ trigger: '#top', start: 'top bottom', end: 'bottom top', onToggle: (s) => { heroOn = s.isActive; } });
  gsap.timeline({ scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: .5 } })
    .to('#heroBg', { yPercent: 9, ease: 'none' }, 0)
    .to('#heroCopy', { yPercent: -14, ease: 'none' }, 0)
    .to('.hero-shot', { yPercent: 6, scale: .96, ease: 'none' }, 0);
  if (!MOUSE) {
    // touch: two soft colour blobs drift slowly inside the viewfinder so the hero still breathes
    const drift = $$('.vf-blobs i').map((b, i) => gsap.fromTo(b, { opacity: .8, xPercent: i ? 20 : -20, yPercent: i ? -10 : 10 },
      { xPercent: i ? -40 : 50, yPercent: i ? 30 : -35, scale: 1.3, duration: 7 + i * 2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    ST.create({ trigger: '#top', start: 'top bottom', end: 'bottom top', onToggle: (s) => drift.forEach((t) => (s.isActive ? t.resume() : t.pause())) });
  }

  // ---- OSD: the timecode runs (and scrubs with the scroll), the Clout counter only ever counts up ----
  const tcs = $$('[data-tc]'), clouts = $$('[data-clout]'), t0 = performance.now(), progSet = gsap.quickSetter('#prog', 'scaleX');
  let maxP = 0, shown = 0, lastTc = '', lastCl = '', frozen = false;
  ST.create({ start: 0, end: 'max', onUpdate: (s) => { progSet(s.progress); maxP = Math.max(maxP, s.progress); } });
  const two = (n) => String(n).padStart(2, '0');
  gsap.ticker.add(() => {
    if (!frozen) {
      const sec = (performance.now() - t0) / 1000 + scrollY / 140, f = Math.floor(sec * 30) % 30, s = Math.floor(sec);
      const tc = `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}:${two(f)}`;
      if (tc !== lastTc) { lastTc = tc; tcs.forEach((el) => { el.textContent = tc; }); }
    }
    const target = Math.round(maxP * 248000) + cloutBonus;
    shown += (target - shown) * .07;
    const cl = String(Math.round(shown)).padStart(6, '0');
    if (cl !== lastCl) { lastCl = cl; clouts.forEach((el) => { el.textContent = cl; }); }
  });

  // nav: the current section is marked; the background light leans pink or cyan per section
  const navMap = [['#about', '#about'], ['#game', '#about'], ['#features', '#features'], ['#catalogue', '#features'], ['#peeks', '#peeks'], ['#city', '#city'], ['#facts', '#city'], ['.specs', '#compat'], ['#play', '#play'], ['#faq', '#play']];
  const links = $$('.nav-links a');
  navMap.forEach(([sel, href]) => ST.create({ trigger: sel, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => { if (s.isActive) links.forEach((a) => (a.getAttribute('href') === href ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); } }));
  ST.create({ trigger: '#about', start: 'top 50%', onLeaveBack: () => links.forEach((a) => a.removeAttribute('aria-current')) });
  $$('[data-tint]').forEach((el) => ST.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => {
    if (!s.isActive) return;
    const pink = el.dataset.tint === 'pink';
    gsap.to('.a-pink', { opacity: pink ? 1 : .35, duration: 1.4, overwrite: true });
    gsap.to('.a-cyan', { opacity: pink ? .45 : 1, duration: 1.4, overwrite: true });
  } }));

  // paper feed bands open out of a rounded card to full width as they arrive
  $$('.paper').forEach((sec) => gsap.fromTo($('.paper-glow', sec), { clipPath: 'inset(0% 4% 0% 4% round 48px)' },
    { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 35%', scrub: .4 } }));

  // the rental tag swings with the scroll speed
  const hang = $('#hang');
  ST.create({ trigger: '#about', start: 'top bottom', end: 'bottom top', onUpdate: (s) => {
    gsap.to(hang, { rotation: clamp(-s.getVelocity() / 110, -28, 28), duration: .25, overwrite: true, onComplete: () => gsap.to(hang, { rotation: 0, duration: 1.8, ease: 'elastic.out(1, .25)' }) });
  } });
  if (Split) {
    const bl = Split.create('.about .big-line', { type: 'words,chars', charsClass: 'bch' });
    gsap.from(bl.chars, { yPercent: 80, rotation: (i) => (i % 2 ? 12 : -12), opacity: 0, duration: .9, stagger: .025, ease: 'back.out(2)', scrollTrigger: { trigger: '.about', start: 'top 65%' } });
  }
  gsap.from('.tell', { x: 60, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.tells', start: 'top 82%' } });

  // ---- the loop: pinned, each of the five steps lights up in turn ----
  loopScene();

  // ---- the flex catalogue slider ----
  catalogue();

  // ---- sneak peeks: pinned sideways camera roll on wide screens, swipe on phones ----
  mm.add('(min-width: 901px)', () => {
    const sec = $('#peeks'), roll = $('#roll');
    sec.classList.add('is-pinned');
    const dist = () => Math.max(0, roll.offsetWidth - innerWidth);
    const tw = gsap.to(roll, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: sec, pin: '.peeks-pin', start: 'top top', end: () => '+=' + dist(), scrub: .6, invalidateOnRefresh: true } });
    $$('.shot', roll).forEach((s) => {
      gsap.fromTo(s, { clipPath: 'inset(14% 10% 14% 10% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', ease: 'none', scrollTrigger: { trigger: s, containerAnimation: tw, start: 'left 100%', end: 'left 60%', scrub: true } });
      gsap.fromTo($('img', s), { xPercent: -6, scale: 1.16 }, { xPercent: 6, scale: 1.16, ease: 'none', scrollTrigger: { trigger: s, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
    });
    return () => sec.classList.remove('is-pinned');
  });
  mm.add('(max-width: 900px)', () => {
    gsap.fromTo('#roll .shot', { clipPath: 'inset(10% 10% 10% 10% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', duration: 1.1, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '#roll', start: 'top 85%' } });
  });

  // ---- the city: each spot fills with light as it scrolls past; the brand names run faster with the scroll ----
  $$('.sp-f').forEach((f) => gsap.fromTo(f, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: f.parentNode, start: 'top 88%', end: 'top 45%', scrub: .4 } }));
  const tape = gsap.to('#marquee', { xPercent: -50, duration: 30, ease: 'none', repeat: -1 });
  ST.create({ trigger: '.marquee', start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? tape.resume() : tape.pause()),
    onUpdate: (s) => { const v = clamp(s.getVelocity() / 240, -8, 8); gsap.to(tape, { timeScale: Math.abs(v) < 1 ? (v < 0 ? -1 : 1) : v, duration: .3, overwrite: true }); } });

  // ---- confirmed / not announced / planned: a camera checklist ----
  $$('.checks').forEach((list) => {
    const lis = $$('li', list), marks = lis.map((li) => $('.mk', li));
    const tl = gsap.timeline({ scrollTrigger: { trigger: list, start: 'top 82%' } })
      .from(lis, { x: -18, opacity: 0, duration: .5, stagger: .09, ease: 'power3.out' }, 0);
    if (list.classList.contains('q')) tl.from(marks, { rotation: -140, scale: .3, duration: .6, stagger: .09, ease: 'back.out(2.4)' }, .1);
    else if (list.classList.contains('p')) tl.from(marks, { scale: 0, duration: .5, stagger: .09, ease: 'back.out(3)' }, .1);
    else if (Draw) tl.from(marks.map((m) => $('path', m)), { drawSVG: '0%', duration: .45, stagger: .09, ease: 'power2.out' }, .15);
  });
  if (Draw) gsap.from('.stars path', { drawSVG: '0%', duration: .8, stagger: .12, ease: 'power2.inOut', scrollTrigger: { trigger: '.stars', start: 'top 85%' } });

  // ---- controls: the keys drop in like a keyboard wave ----
  gsap.from('.ctrl .key', { y: -16, opacity: 0, duration: .5, stagger: .025, ease: 'back.out(2.2)', scrollTrigger: { trigger: '.ctrl-grid', start: 'top 80%' } });

  // ---- where to play: the frame opens, and the recording stops here ----
  gsap.fromTo('#endVf', { clipPath: 'inset(8% 6% 8% 6% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: '#play', start: 'top bottom', end: 'top 20%', scrub: .4 } });
  if (Draw) gsap.from('#endVf .vf-frame path', { drawSVG: '50% 50%', duration: 1.2, ease: 'power3.inOut', scrollTrigger: { trigger: '#play', start: 'top 55%' } });
  const endState = $('#endState'), endDot = $('#endDot');
  ST.create({ trigger: '#play', start: 'top 35%', end: 'bottom top',
    onEnter: () => { frozen = true; endState.textContent = 'STOP'; endDot.className = 'stop'; gsap.fromTo('#endVf', { scale: .985 }, { scale: 1, duration: .7, ease: 'back.out(3)' }); },
    onLeaveBack: () => { frozen = false; endState.textContent = 'REC'; endDot.className = 'rec'; } });
  gsap.from('.play-copy > *', { y: 30, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.play-copy', start: 'top 85%' } });

  // questions open with a small drop
  $$('.faq details').forEach((d) => d.addEventListener('toggle', () => { if (d.open) gsap.from($('p', d), { y: -10, opacity: 0, duration: .45, ease: 'power3.out' }); }));

  // footer word rises letter by letter with the last bit of scroll
  if (Split) gsap.from(Split.create('.foot-mark', { type: 'chars' }).chars, { yPercent: 60, opacity: 0, stagger: .06, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top 95%', end: 'bottom bottom', scrub: .6 } });

  // ---- shared reveals: headings out of their line, blocks up, pictures drift inside their frames ----
  if (Split) $$('.split').forEach((h) => Split.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
    onSplit: (s) => gsap.from(s.lines, { yPercent: 110, duration: 1.1, stagger: .09, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } }) }));
  gsap.set('.up', { y: 44, opacity: 0 });
  ST.batch('.up', { start: 'top 92%', once: true, onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: .9, stagger: .07, ease: 'power3.out' }) });
  $$('.par').forEach((fig) => gsap.fromTo($('img', fig), { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: fig.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }));

  // ---- pointer and finger ----
  pointer();
  magnets();
  if (MOUSE) liquidCursor();

  ST.sort?.();
  addEventListener('load', () => ST.refresh());
}

// The loop. Pinned only when the whole scene fits the screen; otherwise each step simply lights up as it passes.
function loopScene() {
  const loop = $('#game'), pin = $('.loop-pin', loop), stage = $('#loopStage'), lis = $$('#steps li'), figs = lis.map((li) => $('.step-fig', li));
  loop.classList.add('is-pinned');
  stage.prepend(...figs);
  if (pin.scrollHeight > pin.clientHeight + 1) {
    loop.classList.remove('is-pinned');
    lis.forEach((li, i) => li.append(figs[i]));
    lis.forEach((li) => {
      gsap.from(li, { y: 40, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 88%' } });
      gsap.fromTo($('.step-fig', li), { clipPath: 'inset(0% 0% 100% 0% round 18px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 80%' } });
    });
    return;
  }
  const names = lis.map((li) => $('h3', li).textContent), stepName = $('#stepName'), bar = gsap.quickSetter('#stageBar', 'scaleX');
  let cur = -1;
  gsap.set(figs, { autoAlpha: 0 });
  gsap.set(lis, { opacity: .32 });
  const setStep = (i) => {
    if (i === cur) return;
    const prev = cur; cur = i;
    lis.forEach((li, k) => gsap.to(li, { opacity: k === i ? 1 : .32, x: k === i ? 12 : 0, duration: .45, ease: 'power3.out', overwrite: true }));
    if (prev >= 0) gsap.to(figs[prev], { autoAlpha: 0, scale: 1.05, duration: .6, ease: 'power2.in', overwrite: true });
    gsap.fromTo(figs[i], { autoAlpha: 1, scale: 1.14, clipPath: `inset(${i > prev ? '100% 0% 0% 0%' : '0% 0% 100% 0%'})` },
      { autoAlpha: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: .9, ease: 'expo.out', overwrite: true });
    stepName.textContent = `${i + 1} / 5 · ${names[i]}`;
  };
  setStep(0);
  ST.create({ trigger: loop, pin, start: 'top top', end: () => '+=' + innerHeight * 3.4, invalidateOnRefresh: true,
    onUpdate: (s) => { setStep(Math.min(4, Math.floor(s.progress * 5))); bar(s.progress); } });
}

// The flex catalogue: one made-up brand per slide. Giant word behind, poster in front, small shapes floating around.
function catalogue() {
  const sec = $('#catalogue'), stage = $('#catStage'), word = $('#catWord'), hero = $('#catHero'), img = $('#catImg'), layer = $('#catPieces'), thumbs = $('#catThumbs');
  const items = $$('#catRow li').map((li) => { const im = $('img', li); return { name: $('h3', li).textContent, line: $('p', li).textContent, src: im.getAttribute('src'), alt: im.alt, w: im.width, h: im.height, wide: im.width > im.height, bg: li.dataset.bg, ac: li.dataset.ac, pieces: li.dataset.pieces.split(' ') }; });
  sec.classList.add('is-slider'); stage.hidden = false; $('#catCtrl').hidden = false; stage.dataset.cur = 'Drag';
  const posters = items.map((it) => ({ src: full(it.src), alt: it.alt, cap: it.name, w: it.w, h: it.h }));
  const W = () => stage.clientWidth;

  const setWord = (name) => {
    word.style.setProperty('--len', name.length);
    const mask = document.createElement('span'); mask.className = 'wmask';
    for (const c of name) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c === ' ' ? ' ' : c; mask.append(s); }
    word.replaceChildren(mask);
    return $$('.ch', mask);
  };
  // shapes on an ellipse around the poster; size, blur and float speed come from a made-up depth
  const spawn = (it, dir) => {
    const made = it.pieces.map((kind, k) => {
      const a = (k / it.pieces.length) * Math.PI * 2 + .4, depth = [1.2, .6, 1, .5, .9, .7][k % 6];
      const rx = W() < 700 ? 40 : 34, ry = 34, x = 50 + Math.cos(a) * rx, y = 50 + Math.sin(a) * ry, size = Math.round(28 + depth * 46);
      const el = document.createElement('span');
      el.className = 'pc' + (k % 3 === 1 ? ' light' : '');
      el.style.cssText = `left:${x}%;top:${y}%;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;${depth < .7 ? 'filter:blur(1.5px);opacity:.6;' : ''}`;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#p-' + kind); svg.append(use); el.append(svg); layer.append(el);
      el.dataset.ox = Math.cos(a); el.dataset.oy = Math.sin(a);
      gsap.fromTo(el, { x: Math.cos(a) * 260 + dir * 120, y: Math.sin(a) * 220, scale: 0, rotation: dir * -160 },
        { x: 0, y: 0, scale: 1, rotation: (k % 2 ? 1 : -1) * 14, duration: 1, delay: .05 * k, ease: 'expo.out',
          onComplete: () => gsap.to(el, { y: -10 - depth * 12, rotation: `+=${k % 2 ? 10 : -10}`, duration: 2.4 + depth, ease: 'sine.inOut', yoyo: true, repeat: -1 }) });
      return el;
    });
    return made;
  };
  const order = (n) => {
    const tb = $$('button', thumbs), st = window.Flip ? Flip.getState(tb) : null;
    for (let k = 1; k <= items.length; k++) thumbs.append(tb.find((b) => +b.dataset.i === (n + k) % items.length));
    if (st) Flip.from(st, { duration: .75, ease: 'power3.inOut', absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .5, delay: .25 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: .6, duration: .3 }) });
  };

  thumbs.replaceChildren(...items.map((it, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.dataset.cur = 'Show'; b.setAttribute('aria-label', 'Show ' + it.name);
    const t = document.createElement('img'); t.src = it.src; t.alt = ''; t.width = it.w; t.height = it.h; t.loading = 'lazy'; b.append(t); return b;
  }));
  let cur = 0, busy = false;
  gsap.set(stage, { backgroundColor: items[0].bg, '--ac': items[0].ac });
  const setHero = (it) => { img.src = it.src; img.alt = it.alt; hero.classList.toggle('wide', it.wide); };
  stage.classList.toggle('is-wide', items[0].wide); setWord(items[0].name); setHero(items[0]); order(0);
  let preloaded = false;
  ST.create({ trigger: sec, start: 'top 180%', once: true, onEnter: () => { if (!preloaded) { preloaded = true; items.forEach((it) => { new Image().src = it.src; }); } } });
  let first = true;

  function go(n, dir = 1) {
    n = (n + items.length) % items.length;
    if (n === cur || busy) return;
    busy = true; cur = n; auto.restart(true);
    const it = items[n], w = W(), old = $$('.pc', layer), oldCh = $$('.ch', word);
    gsap.killTweensOf(old);
    const tl = gsap.timeline({ onComplete: () => { busy = false; } });
    tl.to(stage, { backgroundColor: it.bg, '--ac': it.ac, duration: 1.1, ease: 'power2.inOut' }, 0)
      // the poster leaves along an arc and the next one swings in from the other side
      .to(hero, { x: -dir * w * .5, duration: .55, ease: 'power1.in' }, 0)
      .to(hero, { y: w * .14, rotation: -dir * 26, opacity: 0, duration: .55, ease: 'power3.in' }, 0)
      .add(() => setHero(it), .55)
      .fromTo(hero, { x: dir * w * .5 }, { x: 0, duration: .85, ease: 'power3.out', immediateRender: false }, .58)
      .fromTo(hero, { y: w * .14, rotation: dir * 26, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: .85, ease: 'power2.out', immediateRender: false }, .58)
      // the giant word rolls out letter by letter, the new one rolls in
      .to(oldCh, { yPercent: -110, rotationX: 80, opacity: 0, duration: .4, stagger: { each: .025, from: dir > 0 ? 'start' : 'end' }, ease: 'power2.in' }, 0)
      .add(() => stage.classList.toggle('is-wide', it.wide), .45)
      .add(() => gsap.fromTo(setWord(it.name), { yPercent: 110, rotationX: -80, opacity: 0 }, { yPercent: 0, rotationX: 0, opacity: 1, duration: .8, stagger: { each: .035, from: dir > 0 ? 'start' : 'end' }, ease: 'expo.out' }), .45)
      // the floating shapes fly out, new ones fly in
      .to(old, { x: (i, el) => el.dataset.ox * 320 - dir * 120, y: (i, el) => el.dataset.oy * 260, scale: 0, rotation: dir * 180, opacity: 0, duration: .55, ease: 'power2.in', onComplete: () => old.forEach((el) => el.remove()) }, 0)
      .add(() => spawn(it, dir), .5)
      .to('#catCopy > *', { y: 18, opacity: 0, duration: .3, stagger: .04, ease: 'power2.in' }, 0)
      .add(() => { $('#catName').textContent = it.name; $('#catLine').textContent = it.line; $('#catNum').textContent = String(n + 1).padStart(2, '0'); }, .36)
      .to('#catCopy > *', { y: 0, opacity: 1, duration: .6, stagger: .06, ease: 'power3.out' }, .62)
      .add(() => order(n), .1);
  }

  // first arrival: the poster rises, the word and shapes come in once
  ST.create({ trigger: stage, start: 'top 70%', once: true, onEnter: () => {
    if (!first) return; first = false;
    gsap.from(hero, { y: 140, rotation: -10, opacity: 0, duration: 1.2, ease: 'expo.out' });
    gsap.from($$('.ch', word), { yPercent: 110, opacity: 0, duration: 1, stagger: .04, ease: 'expo.out' });
    spawn(items[0], 1);
  } });

  // controls: buttons, thumbnails, drag or swipe, arrow keys, a slow auto-advance
  $('#catPrev').addEventListener('click', () => go(cur - 1, -1));
  $('#catNext').addEventListener('click', () => go(cur + 1, 1));
  thumbs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.i, 1); });
  const openPoster = () => lbOpen(posters, cur);
  $('#catOpen').addEventListener('click', openPoster);
  let down = null, dragged = false;
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; down = { x: e.clientX, y: e.clientY }; dragged = false; });
  stage.addEventListener('pointermove', (e) => { if (!down || busy) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 8) { dragged = true; gsap.set(hero, { x: dx * .35, rotation: dx * .02 }); } });
  const release = (e) => {
    if (!down) return;
    const dx = e.clientX - down.x; down = null;
    if (Math.abs(dx) > 60 && !busy) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    else if (dragged) gsap.to(hero, { x: 0, rotation: 0, duration: .8, ease: 'elastic.out(1, .4)' });
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', () => { down = null; gsap.to(hero, { x: 0, rotation: 0, duration: .5 }); });
  hero.addEventListener('click', () => { if (!dragged) openPoster(); });

  let inView = false, hover = false, focus = false;
  const auto = gsap.delayedCall(6.5, () => { if (inView && !hover && !focus && !lb.open && !document.hidden) go(cur + 1, 1); auto.restart(true); }).pause();
  ST.create({ trigger: stage, start: 'top 75%', end: 'bottom 25%', onToggle: (s) => { inView = s.isActive; if (inView) auto.restart(true); else auto.pause(); } });
  stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  stage.addEventListener('pointerleave', () => { hover = false; });
  sec.addEventListener('focusin', () => { focus = true; });
  sec.addEventListener('focusout', (e) => { if (!sec.contains(e.relatedTarget)) focus = false; });
  addEventListener('keydown', (e) => {
    if (!inView || lb.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') go(cur + 1, 1);
    if (e.key === 'ArrowLeft') go(cur - 1, -1);
  });
  // depth: the word drifts one way, the shapes the other, as the mouse moves over the stage
  if (MOUSE) {
    const wx = gsap.quickTo(word, 'x', { duration: 1, ease: 'power3' }), wy = gsap.quickTo(word, 'y', { duration: 1, ease: 'power3' });
    const px = gsap.quickTo(layer, 'x', { duration: .8, ease: 'power3' }), py = gsap.quickTo(layer, 'y', { duration: .8, ease: 'power3' });
    stage.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5; wx(nx * -36); wy(ny * -18); px(nx * 40); py(ny * 30); });
    stage.addEventListener('pointerleave', () => { wx(0); wy(0); px(0); py(0); });
  }
}

// one pointer listener for: glass spotlight, tilt with glare, hero layers following the mouse; ripples on every press
function pointer() {
  $$('.tilt').forEach((t) => t.insertAdjacentHTML('beforeend', '<i class="glare" aria-hidden="true"></i>'));
  addEventListener('pointerdown', (e) => {
    const btn = e.target.closest?.('.btn');
    if (btn) { const r = btn.getBoundingClientRect(); btn.style.setProperty('--bx', `${e.clientX - r.left}px`); btn.style.setProperty('--by', `${e.clientY - r.top}px`); }
    if (!lb.open) ripple(e.clientX, e.clientY, e.pointerType !== 'mouse');
  }, { passive: true });
  if (!MOUSE) return;
  document.addEventListener('pointerover', (e) => { const btn = e.target.closest?.('.btn'); if (!btn || btn.contains(e.relatedTarget)) return; const r = btn.getBoundingClientRect(); btn.style.setProperty('--bx', `${e.clientX - r.left}px`); btn.style.setProperty('--by', `${e.clientY - r.top}px`); }, { passive: true });
  const tilts = new Map();
  let lastTilt = null, heroOn = true;
  ST.create({ trigger: '#top', start: 'top bottom', end: 'bottom top', onToggle: (s) => { heroOn = s.isActive; } });
  const bx = gsap.quickTo('#heroBg', 'x', { duration: 1.2, ease: 'power3' }), by = gsap.quickTo('#heroBg', 'y', { duration: 1.2, ease: 'power3' });
  const lx = gsap.quickTo('#heroLeak', 'x', { duration: .9, ease: 'power3' }), ly = gsap.quickTo('#heroLeak', 'y', { duration: .9, ease: 'power3' });
  const cx = gsap.quickTo('#heroCopy', 'x', { duration: 1, ease: 'power3' }), rx = gsap.quickTo('#heroVf .reticle', 'x', { duration: .7, ease: 'power3' }), ry = gsap.quickTo('#heroVf .reticle', 'y', { duration: .7, ease: 'power3' });
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target;
    const g = t.closest?.('.glass');
    if (g) { const r = g.getBoundingClientRect(); g.style.setProperty('--mx', `${e.clientX - r.left}px`); g.style.setProperty('--my', `${e.clientY - r.top}px`); }
    const tl = t.closest?.('.tilt');
    if (lastTilt && lastTilt !== tl) { const q = tilts.get(lastTilt); q.x(0); q.y(0); }
    lastTilt = tl;
    if (tl) {
      let q = tilts.get(tl);
      if (!q) { gsap.set(tl, { transformPerspective: 900 }); q = { x: gsap.quickTo(tl, 'rotationX', { duration: .6, ease: 'power3' }), y: gsap.quickTo(tl, 'rotationY', { duration: .6, ease: 'power3' }) }; tilts.set(tl, q); }
      const r = tl.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      q.y((px - .5) * 14); q.x((.5 - py) * 12);
      tl.style.setProperty('--gx', `${px * 100}%`); tl.style.setProperty('--gy', `${py * 100}%`);
    }
    if (heroOn) {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      bx(nx * -22); by(ny * -14); lx(nx * 60); ly(ny * 40); cx(nx * 10); rx(nx * 26); ry(ny * 18);
    }
  }, { passive: true });
}

// a press on a phone sends out liquid rings and a soft splash; a mouse click sends one small ring
function ripple(x, y, big) {
  const box = $('#ripples');
  const add = (cls, to, delay) => { const r = document.createElement('i'); r.className = cls; box.append(r); gsap.fromTo(r, { x, y, scale: .05, opacity: .9 }, { ...to, opacity: 0, delay, ease: 'power2.out', onComplete: () => r.remove() }); };
  if (!big) { add('rip', { scale: .45, duration: .6 }, 0); return; }
  add('rip fill', { scale: 1.2, duration: 1 }, 0);
  [0, 1, 2].forEach((i) => add('rip' + (i % 2 ? ' p' : ''), { scale: 1.5 - i * .3, duration: 1.1 }, i * .12));
}

function magnets() {
  if (!MOUSE) return;
  $$('.magnet').forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .3); y((e.clientY - r.top - r.height / 2) * .4); });
    b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1, .4)' }));
  });
}

// The liquid cursor: a head on a spring plus five drops that chase it, merged by the SVG goo filter (blur + alpha
// threshold) inside a small box that travels with the head, so the filter only ever works on 320 x 320 px.
function liquidCursor() {
  const goo = $('#goo'), dots = $$('i', goo), head = dots[0], drops = dots.slice(1), label = $('#curLabel');
  const P = { x: innerWidth / 2, y: innerHeight / 2 }, H = { x: P.x, y: P.y, vx: 0, vy: 0 }, D = drops.map(() => ({ x: P.x, y: P.y }));
  let size = .3, sizeT = .3, idle = 999, shown = false, labelOn = false;
  cursorOn = true; html.classList.add('has-goo');
  gsap.set([goo, label], { opacity: 0 });
  gsap.set(label, { xPercent: -50, yPercent: -50 });
  const labX = gsap.quickSetter(label, 'x', 'px'), labY = gsap.quickSetter(label, 'y', 'px');
  const show = (on) => { if (on === shown) return; shown = on; gsap.to(goo, { opacity: on ? 1 : 0, duration: .3, overwrite: true }); if (!on) gsap.to(label, { opacity: 0, duration: .2, overwrite: true }); else if (labelOn) gsap.to(label, { opacity: 1, duration: .2, overwrite: true }); };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; P.x = e.clientX; P.y = e.clientY; idle = 0; show(true); }, { passive: true });
  html.addEventListener('pointerleave', () => show(false));
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { size *= .62; idle = 0; } }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest?.('[data-cur], a, button, summary, .key');
    const text = t?.dataset.cur || '';
    labelOn = !!text;
    sizeT = text ? 1 : t ? .6 : .3;
    goo.classList.toggle('is-label', labelOn);
    if (text) label.textContent = text;
    gsap.to(label, { opacity: labelOn && shown ? 1 : 0, scale: labelOn ? 1 : .6, duration: .25, overwrite: true });
    idle = 0;
  }, { passive: true });
  gsap.ticker.add(() => {
    if (!shown || idle > 120) return;   // asleep once everything has settled
    idle++;
    H.vx = (H.vx + (P.x - H.x) * .19) * .64; H.vy = (H.vy + (P.y - H.y) * .19) * .64;
    H.x += H.vx; H.y += H.vy;
    D.forEach((d, i) => { const lead = i ? D[i - 1] : H, k = .44 - i * .05; d.x += (lead.x - d.x) * k; d.y += (lead.y - d.y) * k; });
    size += (sizeT - size) * .16;
    const speed = Math.hypot(H.vx, H.vy), st = Math.min(speed / 38, .55), ang = Math.atan2(H.vy, H.vx) * 57.2958;
    goo.style.transform = `translate3d(${H.x}px,${H.y}px,0)`;
    head.style.transform = `rotate(${ang}deg) scale(${size * (1 + st)},${size * (1 - st * .4)})`;
    const shrink = labelOn ? .35 : 1;
    D.forEach((d, i) => { drops[i].style.transform = `translate3d(${clamp(d.x - H.x, -140, 140)}px,${clamp(d.y - H.y, -140, 140)}px,0) scale(${(1 - i * .14) * shrink})`; });
    labX(H.x); labY(H.y);
  });
}
