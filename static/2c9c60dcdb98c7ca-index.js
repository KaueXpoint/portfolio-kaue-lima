

const returningThroughHistory = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
const shouldSkipLongIntro = returningThroughHistory || !!sessionStorage.getItem('index-return-fade');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const directHero = document.documentElement.classList.contains('direct-hero');
const mustSkip = directHero || shouldSkipLongIntro || prefersReducedMotion;

if (history.scrollRestoration) {
  history.scrollRestoration = mustSkip ? 'auto' : 'manual';
}

const isMobile = navigator.maxTouchPoints > 1;
const isSlowHardware = isMobile || (navigator.hardwareConcurrency || 8) <= 4;

let _isForcingScroll = false;
function _forceScrollTop() {
  if (_isForcingScroll) return;
  _isForcingScroll = true;
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  _isForcingScroll = false;
}

function _preventTouchScroll(e) { e.preventDefault(); }

function _lockMobileScroll() {
  document.addEventListener('touchmove', _preventTouchScroll, { passive: false });
  window.addEventListener('scroll', _forceScrollTop);
}

function _unlockMobileScroll() {
  document.removeEventListener('touchmove', _preventTouchScroll);
  window.removeEventListener('scroll', _forceScrollTop);
}

if (!mustSkip) {
  _forceScrollTop();
  window.addEventListener('scroll', _forceScrollTop);
  
  if (isMobile) {
    document.addEventListener('touchmove', _preventTouchScroll, { passive: false });
  } else {
    document.documentElement.style.overflow = 'hidden';
  }

  requestAnimationFrame(() => _forceScrollTop());
  window.addEventListener('load', () => {
    _forceScrollTop();
  }, { once: true });
}

let _shaderStarted = false;
function startShader() {
  if (_shaderStarted || prefersReducedMotion) return;
  _shaderStarted = true;

  import(new URL('static/4f93efa77750159f-shader.mjs', document.baseURI).href).then(({ startScene }) => startScene('hero-canvas'))
    .catch(err => console.warn('Live Ink indisponível, usando imagem estática.', err));
}

gsap.registerPlugin(ScrollTrigger);

const introBg = document.getElementById('intro-bg');
const pContent = document.getElementById('preloader-content');
const pLogo = document.getElementById('preloader-logo');
const pLuke = document.getElementById('preloader-luke');
const pBaffait = document.getElementById('preloader-baffait');
const pDot = document.getElementById('preloader-dot');
const tPanelRed = document.getElementById('t-panel-red');
const tPanelDark = document.getElementById('t-panel-dark');
const hero = document.getElementById('hero');
const nameLayer = document.getElementById('name-layer');

function splitIntoChars(el) {
  const raw = el.textContent;
  el.innerHTML = '';
  const inners = [];
  raw.split('').forEach(ch => {
    const outer = document.createElement('span');
    outer.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:top;padding:0.15em 0.3em;margin:-0.15em -0.3em;';
    const inner = document.createElement('span');
    inner.className = 'char';
    inner.style.display = 'inline-block';
    inner.textContent = ch === ' ' ? ' ' : ch;
    outer.appendChild(inner);
    el.appendChild(outer);
    inners.push(inner);
  });
  return inners;
}

const logoChar = directHero ? [] : splitIntoChars(pLogo);
const lukeChars = directHero ? [] : splitIntoChars(pLuke);
const baffaitChars = directHero ? [] : splitIntoChars(pBaffait);
const allRevealEls = [...logoChar, ...lukeChars, ...baffaitChars];


function getCharGap() {
  return parseFloat(getComputedStyle(pBaffait).fontSize) * 0.55;
}

function layoutNames() {
  const fs = parseFloat(getComputedStyle(pBaffait).fontSize);
  if (!fs) return;
  const baselineOffset = -0.06; 

  const lukeLeft = pLuke.offsetLeft;
  const lukeWidth = pLuke.offsetWidth;
  const gapPx = fs * 0.55;

  const baffaitLeftPx = lukeLeft + lukeWidth + gapPx;
  pBaffait.style.left = (baffaitLeftPx / fs) + 'em';
  pBaffait.style.top = baselineOffset + 'em';

  const dotLeftPx = baffaitLeftPx + pBaffait.offsetWidth;
  pDot.style.left = (dotLeftPx / fs) + 'em';
  pDot.style.top = baselineOffset + 'em';
}
if (!directHero) layoutNames();

gsap.set(pLogo, { opacity: 1 });
gsap.set(pLuke, { opacity: 1 });
gsap.set(pBaffait, { opacity: 1 });
if (!directHero) gsap.set(allRevealEls, { yPercent: 110 });
gsap.set(pDot, { opacity: directHero ? 1 : 0 });

gsap.set([pContent, tPanelRed, tPanelDark], { willChange: 'transform' });

function getTotalWidth() {
  return pLogo.offsetWidth + pLuke.offsetWidth + getCharGap() + pBaffait.offsetWidth + pDot.offsetWidth;
}


function getViewportSize() {

  const root = document.documentElement;
  return {
    width: root.clientWidth || window.innerWidth,
    height: window.innerHeight,
  };
}

function isMobileViewport() {
  return getViewportSize().width <= 768;
}

// Keep the same inset after rotating the phone or returning to the top.
function measureIntroName() {
  const { width, height } = getViewportSize();
  const inset = isMobileViewport() ? 20 : 48;
  const fontSize = parseFloat(getComputedStyle(pLogo).fontSize) * (width - inset * 2) / getTotalWidth();
  for (const el of [pLogo, pLuke, pBaffait, pDot]) el.style.fontSize = fontSize + 'px';
  layoutNames();
  const bottomPad = isMobileViewport() ? Math.max(height * 0.12, 80) : 80;
  return {
    x: (pLogo.offsetWidth - getTotalWidth()) / 2,
    y: (height - pContent.offsetHeight) / 2 - bottomPad
  };
}

const master = gsap.timeline({ delay: 0.2, paused: mustSkip });

if (!directHero) master
  
  .add(() => {
    layoutNames();
    gsap.set(pContent, { x: -(getTotalWidth() / 2 - pLogo.offsetWidth / 2) });
    gsap.set(pLuke, { x: 0 });
  })
  .to(allRevealEls, {
    yPercent: 0,
    duration: 0.4,
    ease: 'power3.out',
    // A duração total da abertura acompanha a referência para qualquer nome.
    stagger: { amount: 0.275, from: 'center' },
  })

  .add(() => layoutNames())
  .to(pDot, {
    opacity: 1,
    duration: 0.25,
    ease: 'power2.out',
  })

  .add(() => {
    startShader();
    
    document.getElementById('hero-tagline')?.style.setProperty('will-change', 'opacity, clip-path');
    document.getElementById('hero-bar')?.style.setProperty('will-change', 'opacity, clip-path');
    document.getElementById('hero-line')?.style.setProperty('will-change', 'transform');
    
    
  })
  .to({}, { duration: 0.3 })

  
  .add(() => {
    const mobile = isMobileViewport();
    const pad = mobile ? 20 : 48;
    const currentW = getTotalWidth();
    const viewportSize = getViewportSize();
    const targetW = viewportSize.width - pad * 2;
    const scale = targetW / currentW;

    const visualCenterX = getTotalWidth() / 2;
    const visualCenterY = pContent.offsetHeight / 2;
    gsap.set(pContent, { transformOrigin: `${visualCenterX}px ${visualCenterY}px` });

    const vh = viewportSize.height;
    const bottomPad = mobile ? Math.max(vh * 0.18, 110) : 80;
    const targetBottom = vh - bottomPad;
    const contentRect = pContent.getBoundingClientRect();
    const curVisualCenterY = contentRect.top + visualCenterY;
    const targetVisualCenterY = targetBottom - (pContent.offsetHeight * scale / 2);
    const deltaY = targetVisualCenterY - curVisualCenterY;

    const applyFinalState = () => {
      pContent.style.visibility = 'hidden';
      gsap.set(pContent, { ...measureIntroName(), scale: 1, transformOrigin: '50% 50%' });
      pContent.style.visibility = 'visible';
    };

    if (shouldSkipLongIntro || prefersReducedMotion) {
      applyFinalState();
      return;
    }

    gsap.to(pContent, {
      scale: scale,
      y: `+=${deltaY}`,
      duration: 0.75,
      ease: 'power3.inOut',
      onComplete: () => {
        requestAnimationFrame(applyFinalState);
      },
    });
  })
  .to(tPanelDark, {
    y: '0%',
    duration: 0.45,
    ease: 'power3.inOut',
  }, '<+=0.05')
  .to(tPanelRed, {
    y: '0%',
    duration: 0.45,
    ease: 'power3.inOut',
  }, '-=0.3')
  .set(introBg, { display: 'none' })
  .set(hero, { opacity: 1 })

  

  
  .to(tPanelRed, {
    y: '-100%',
    duration: 0.55,
    ease: 'power3.inOut',
  }, '+=0.05')
  .to(tPanelDark, {
    y: '-100%',
    duration: 0.55,
    ease: 'power3.inOut',
  }, '-=0.4')

  
  .to('#hero-tagline', {
    opacity: 1,
    clipPath: 'inset(0 0 0% 0)',
    duration: 1.1,
    ease: 'power3.inOut',
  }, '-=0.2')
  .to('#hero-bar', {
    opacity: 1,
    clipPath: 'inset(0 0 0% 0)',
    duration: 1.0,
    ease: 'power3.inOut',
  }, '-=0.8')
  .fromTo('#hero-line',
    { opacity: 1, scaleX: 0 },
    { scaleX: 1, duration: 1.0, ease: 'power3.inOut' },
    '<')
  .add(() => {
    
    document.querySelectorAll('.ch-top').forEach(el => { el.style.willChange = 'clip-path'; });
    chrHoverTl.play();
  }, '-=0.8');

document.querySelectorAll('.chr-hover[data-chr]').forEach(el => {
  const text = el.dataset.chr;
  el.replaceChildren();
  [...text].forEach((ch, i) => {
    const wrap = document.createElement('span');
    wrap.className = 'ch-wrap';
    wrap.style.setProperty('--i', i);
    const top = document.createElement('span');
    top.className = 'ch-top';
    top.innerHTML = window.getCharHTML(ch);
    const bot = document.createElement('span');
    bot.className = 'ch-bot';
    bot.innerHTML = window.getCharHTML(ch);
    wrap.appendChild(top);
    wrap.appendChild(bot);
    el.appendChild(wrap);
  });
});

const chrHoverTl = gsap.timeline({ paused: true });
if (!directHero) document.querySelectorAll('.chr-hover').forEach((el, elIdx) => {
  el.querySelectorAll('.ch-top').forEach((ch, i) => {
    const pos = elIdx * 0.08 + i * 0.03;
    chrHoverTl.fromTo(ch,
      { clipPath: 'inset(100% 0 0 0)', immediateRender: false },
      { clipPath: 'inset(0 0 0 0)', duration: 0.7, ease: 'power3.out' },
      pos
    );
  });
});

const lenis = new Lenis({ lerp: 0.06 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

if (!directHero) {
  lenis.stop();
  lenis.scrollTo(0, { immediate: true });
}
let revealSetupStarted = false;

function finishIntro() {
  if (!directHero) {
    window.removeEventListener('scroll', _forceScrollTop);
    if (isMobile) document.removeEventListener('touchmove', _preventTouchScroll);
    else document.documentElement.style.overflow = '';
    _forceScrollTop();
    requestAnimationFrame(_forceScrollTop);
    lenis.start();
    lenis.scrollTo(0, { immediate: true });
  }

  allRevealEls.forEach(ch => { ch.style.willChange = 'auto'; });
  gsap.set([pContent, tPanelRed, tPanelDark], { willChange: 'auto' });
  document.getElementById('hero-tagline')?.style.setProperty('will-change', 'auto');
  document.getElementById('hero-bar')?.style.setProperty('will-change', 'auto');
  document.getElementById('hero-line')?.style.setProperty('will-change', 'auto');
  document.querySelectorAll('.ch-top').forEach(el => { el.style.willChange = 'auto'; });

  
  const tPanel = document.getElementById('transition-panel');
  if (tPanel) tPanel.remove();
  const iBg = document.getElementById('intro-bg');
  if (iBg) iBg.remove();

  
  requestAnimationFrame(() => {
    if (revealSetupStarted) return;
    revealSetupStarted = true;
    setupScrollReveal().then(() => {
      if (returningThroughHistory && Number.isFinite(history.state?.homeScroll)) {
        ScrollTrigger.refresh();
        lenis.scrollTo(history.state.homeScroll, { immediate: true });
      }
    }).catch(err => {
      console.error('setupScrollReveal failed:', err);
    });
  });
}

if (directHero) {
  // The first mobile frame and its links are already visible before JS loads.
  gsap.set([hero, '#hero-tagline', '#hero-bar', '#hero-line'], { opacity: 1 });
  gsap.set(['#hero-tagline', '#hero-bar'], { clipPath: 'none' });
  Promise.allSettled([document.fonts.load('1em Breton'), document.fonts.load('1em other')]).then(() => {
    document.documentElement.classList.remove('direct-hero');
    gsap.set(pContent, measureIntroName());
    finishIntro();
    requestAnimationFrame(startShader);
  });
} else {
  master.add(finishIntro);
}

if (mustSkip && !directHero) {
  document.fonts.ready.then(() => {
    master.progress(1);
    if (!shouldSkipLongIntro) {
      lenis.scrollTo(0, { immediate: true });
      _forceScrollTop();
      requestAnimationFrame(() => {
        _forceScrollTop();
        ScrollTrigger.refresh();
      });
    }
  });
}

async function setupScrollReveal() {
  [pContent, pLogo, pLuke, pBaffait, pDot].forEach(el => gsap.killTweensOf(el));

  const revealWrap = document.getElementById('reveal-image-wrap');
  const revealSeq = document.querySelectorAll('.reveal-seq');
  const canvas = document.getElementById('reveal-canvas');
  const ctx = canvas.getContext('2d');

  
  const phraseEl = document.getElementById('reveal-phrase');
  phraseEl.innerHTML = [...phraseEl.textContent].map(ch =>
    `<span class="rp-char" style="display:inline-block;">${ch === ' ' ? ' ' : ch}</span>`
  ).join('');
  const phraseChars = phraseEl.querySelectorAll('.rp-char');
  gsap.set(phraseChars, isMobile ? { opacity: 0 } : { opacity: 0, filter: 'blur(10px)' });

  
  // Frames 106–341 are one continuous shot. Play it backwards to assemble
  // the statue, then forward to break it apart without a cut to the close-up.
  const firstFrame = 106;
  const lastFrame = 341;
  const revealStart = 0.30;
  const fullWidth = 0.57;
  const assembled = 0.67;
  const breakup = 0.76;
  const sequencePath = 'assets/images/hero%20sequence/';
  const preview = new Image();
  const columns = 6;
  const rows = 8;
  let targetFrame = prefersReducedMotion ? 130 : lastFrame;
  let fullImage;
  let pendingImage;
  let settleTimer;
  let lastTile = -1;
  // The first 30% of the hero scroll is the lead-in for loading the sprite.
  function loadSequence() {
    if (prefersReducedMotion) return loadDetail();
    if (!preview.src) {
      preview.decoding = 'async';
      preview.src = canvas.width <= canvas.height ? 'assets/optimized/sequence.webp' : sequencePath + 'motion.webp';
    }
  }

  function paint(image, x, y, width, height) {
    const scale = Math.max(canvas.width / width, canvas.height / height);
    const cropWidth = canvas.width / scale;
    const cropHeight = canvas.height / scale;
    const focus = canvas.width < canvas.height ? 0.63 : 0.5;
    ctx.drawImage(image, x + (width - cropWidth) * focus, y + (height - cropHeight) / 2,
      cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
  }

  function paintPreview() {
    if (fullImage?.frame === targetFrame) {
      paint(fullImage, 0, 0, fullImage.naturalWidth, fullImage.naturalHeight);
      lastTile = -1;
      return;
    }
    if (!preview.naturalWidth) return;
    const tile = Math.round((targetFrame - firstFrame) / 5);
    if (tile === lastTile) return;
    const width = preview.naturalWidth / columns;
    const height = preview.naturalHeight / rows;
    paint(preview, (tile % columns) * width, Math.floor(tile / columns) * height, width, height);
    lastTile = tile;
  }

  function loadDetail() {
    if (pendingImage || fullImage?.frame === targetFrame) return;
    const image = new Image();
    pendingImage = image;
    image.frame = targetFrame;
    image.decoding = 'async';
    image.onload = () => {
      pendingImage = null;
      if (image.frame !== targetFrame) {
        scheduleDetail();
        return;
      }
      fullImage = image;
      paintPreview();
    };
    image.onerror = () => {
      pendingImage = null;
      if (image.frame !== targetFrame) scheduleDetail();
      else if (!preview.src) preview.src = sequencePath + 'motion.webp';
    };
    image.src = sequencePath + String(targetFrame).padStart(4, '0') + '.jpg?v=20260416-r2';
  }

  function scheduleDetail() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(loadDetail, 110);
  }

  function selectFrame(frame) {
    if (prefersReducedMotion || targetFrame === frame) return;
    targetFrame = frame;
    paintPreview();
    scheduleDetail();
  }

  function resizeCanvas() {
    const dpr = isSlowHardware ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(revealWrap.clientWidth * dpr);
    canvas.height = Math.round(revealWrap.clientHeight * dpr);
    if (canvas.width > canvas.height && preview.src.endsWith('/optimized/sequence.webp')) {
      preview.src = sequencePath + 'motion.webp';
    }
    lastTile = -1;
    paintPreview();
  }

  preview.onload = paintPreview;
  preview.onerror = loadDetail;
  resizeCanvas();
  if (scrollY > 0) loadSequence();
  else {
    for (const event of ['touchstart', 'wheel', 'scroll']) {
      window.addEventListener(event, loadSequence, {once: true, passive: true});
    }
  }
  new ResizeObserver(resizeCanvas).observe(revealWrap);

  let namePosition = measureIntroName();
  const scrollTl = gsap.timeline({ paused: true });
  scrollTl.fromTo(pContent, { x: () => namePosition.x, y: () => namePosition.y },
    { x: () => namePosition.x, y: 0, duration: 0.3, ease: 'none' }, 0);
  scrollTl.fromTo('#hero-tagline', { opacity: 1 }, { opacity: 0, duration: 0.15, ease: 'none' }, 0);
  scrollTl.fromTo('#hero-bar', { opacity: 1 }, { opacity: 0, duration: 0.15, ease: 'none' }, 0);
  scrollTl.fromTo('#hero-line', { opacity: 1 }, { opacity: 0, duration: 0.15, ease: 'none' }, 0);

  
  scrollTl.fromTo(revealWrap, { opacity: 0 }, { opacity: 1, duration: 0.01 }, revealStart);
  scrollTl.fromTo(revealSeq, { scale: 0 }, {
    scale: 1,
    duration: fullWidth - revealStart,
    ease: 'none',
  }, revealStart);

  
  const exitLeft = () => isMobileViewport() ? '-35vw' : '-55vw';
  const exitRight = () => isMobileViewport() ? '35vw' : '55vw';
  scrollTl.fromTo(pLogo, { x: '0vw', opacity: 1 }, { x: exitLeft, opacity: 0, duration: fullWidth - revealStart, ease: 'none' }, revealStart);
  scrollTl.fromTo(pLuke, { x: '0vw', opacity: 1 }, { x: exitLeft, opacity: 0, duration: fullWidth - revealStart, ease: 'none' }, revealStart);
  scrollTl.fromTo(pBaffait, { x: '0vw', opacity: 1 }, { x: exitRight, opacity: 0, duration: fullWidth - revealStart, ease: 'none' }, revealStart);
  scrollTl.fromTo(pDot, { x: '0vw', opacity: 1 }, { x: exitRight, opacity: 0, duration: fullWidth - revealStart, ease: 'none' }, revealStart);

  scrollTl.set(nameLayer, { autoAlpha: 0 }, fullWidth);

  
  scrollTl.to(phraseChars, {
    opacity: 1,
    ...(isMobile ? {} : { filter: 'blur(0px)' }),
    duration: 0.06,
    ease: 'none',
    stagger: { each: 0.007, from: 'start' },
  }, 0.62);

  // Use the same scrubbed clock for the canvas and its scale. The intact
  // sculpture fills the viewport for a section of scroll in either direction.
  const playhead = { frame: lastFrame };
  const backdrop = document.getElementById('hero-canvas');
  const paintFrame = () => {
    // The fully expanded statue covers the shader. Resume it on reverse scroll.
    const covered = scrollTl.time() >= fullWidth;
    if (backdrop.hidden !== covered) backdrop.hidden = covered;
    selectFrame(Math.round(playhead.frame));
  };
  scrollTl.fromTo(playhead, { frame: lastFrame }, { frame: 155, duration: fullWidth - revealStart, ease: 'none' }, revealStart);
  scrollTl.to(playhead, { frame: firstFrame, duration: assembled - fullWidth, ease: 'power1.out' }, fullWidth);
  scrollTl.to(playhead, { frame: 155, duration: breakup - assembled, ease: 'power1.in' }, assembled);
  scrollTl.to(playhead, { frame: lastFrame, duration: 1 - breakup, ease: 'none' }, breakup);
  scrollTl.eventCallback('onUpdate', paintFrame);

  ScrollTrigger.create({
    trigger: '#scroll-wrap',
    start: 'top top',
    end: 'bottom bottom',
    scrub: prefersReducedMotion ? true : 0.5,
    animation: scrollTl,
    invalidateOnRefresh: true,
    onRefreshInit: () => { namePosition = measureIntroName(); },
    onLeave: self => self.getTween()?.progress?.(1),
  });

  const revealOverlay = document.getElementById('reveal-overlay');

  const exitTl = gsap.timeline({ paused: true });
  exitTl.to(revealWrap, { y: '-50vh', ease: 'none', duration: 1 }, 0);
  exitTl.to(revealOverlay, { opacity: 0.7, ease: 'none', duration: 0.66 }, 0);
  
  
  
  if (!isMobile && (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'))) {
    gsap.set(revealOverlay, { backdropFilter: 'blur(0px)' });
    exitTl.to(revealOverlay, { backdropFilter: 'blur(16px)', ease: 'none', duration: 1 }, 0);
  }
  const phraseExitTl = gsap.timeline({ paused: true });
  phraseExitTl.to(phraseChars, {
    opacity: 0,
    duration: 0.2,
    ease: 'none',
    immediateRender: false,
    stagger: { each: 0.01, from: 'end' },
  });
  ScrollTrigger.create({
    trigger: '#section-after',
    start: 'top bottom',
    end: 'top top',
    scrub: true,
    animation: phraseExitTl,
  });

  ScrollTrigger.create({
    trigger: '#section-after',
    start: 'top bottom',
    end: 'top top',
    scrub: true,
    animation: exitTl,
  });

  
  // Yield after the hero. Avoid initializing every animation in a single frame.
  if (!location.hash && !returningThroughHistory) await new Promise(requestAnimationFrame);
  setupAboutSection();
}

function setupAboutSection() {
  const aboutText = document.getElementById('about-text');
  const photoWrap = document.getElementById('about-photo-wrap');

  
  function wrapWords(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    textNodes.forEach(node => {
      const words = node.textContent.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      words.forEach(w => {
        if (/^\s+$/.test(w)) {
          frag.appendChild(document.createTextNode(w));
        } else if (w) {
          const span = document.createElement('span');
          span.className = 'word';
          span.textContent = w;
          frag.appendChild(span);
        }
      });
      node.parentNode.replaceChild(frag, node);
    });
  }
  const aboutSub = document.getElementById('about-sub');
  wrapWords(aboutText);
  aboutText.querySelectorAll('.word').forEach(word => {
    if (isMobile) word.style.filter = 'none';
    gsap.to(word, {
      opacity: 1,
      ...(isMobile ? {} : { filter: 'blur(0px)' }),
      ease: 'none',
      scrollTrigger: {
        trigger: word,
        start: 'top 75%',
        end: 'top 60%',
        scrub: true,
      },
    });
  });

  gsap.set(aboutSub, isMobile ? { opacity: 0 } : { opacity: 0, filter: 'blur(12px)' });
  gsap.to(aboutSub, {
    opacity: 1,
    ...(isMobile ? {} : { filter: 'blur(0px)' }),
    ease: 'none',
    scrollTrigger: {
      trigger: aboutSub,
      start: 'top 80%',
      end: 'top 60%',
      scrub: true,
    },
  });

  
  const photo = photoWrap.querySelector('.about-photo');
  function initPhotoScroll() {
    
    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: photoWrap,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
      },
    });
    
    tl.fromTo(photo, { y: '-50%' }, { y: '50%', ease: 'none' }, 0);
    
    tl.fromTo(photo, { opacity: 0, ...(isMobile ? {} : { filter: 'blur(20px)' }) }, { opacity: 1, ...(isMobile ? {} : { filter: 'blur(0px)' }), ease: 'none', duration: 0.3 }, 0);
  }
  // The portrait has a reserved aspect ratio. Register its motion before
  // the first scroll even if the image is still downloading.
  initPhotoScroll();

  setupProjectsSection();
}

function setupSpecialties() {
  const list = document.getElementById('skills-right');
  const headers = Array.from(list.querySelectorAll('.skill-header'));
  const track = document.getElementById('skills-arrow');
  const arrow = track.querySelector('svg');
  if (!headers.length) return;

  let current = -1;
  function showPanel(index) {
    if (index === current) return;
    current = index;
    headers.forEach((button, i) => {
      const open = i === index;
      button.setAttribute('aria-expanded', String(open));
      button.nextElementSibling.inert = !open;
    });
  }

  // Measure only the closed headings. Opening a panel must not move the
  // scroll thresholds or shift the sections that follow this one.
  let stops = [];
  function measureStack() {
    const heights = headers.map(button => button.getBoundingClientRect().height);
    const room = Math.max(...headers.map(button => button.nextElementSibling.firstElementChild.scrollHeight));
    let height = 0;
    stops = heights.map(h => {
      height += h;
      return height - h / 2 - heights[0] / 2;
    });
    list.style.setProperty('--stack-height', Math.ceil(height + room) + 'px');
  }
  measureStack();
  ScrollTrigger.addEventListener('refreshInit', measureStack);

  let followScroll;
  headers.forEach((button, index) => {
    button.addEventListener('click', () => {
      // Manual choices, including closing everything, take precedence.
      followScroll?.kill();
      followScroll = null;
      showPanel(current === index ? -1 : index);
    });
  });

  if (prefersReducedMotion) return;
  followScroll = ScrollTrigger.create({
    trigger: headers[0],
    start: 'center 42%',
    end: () => '+=' + Math.max(1, stops[stops.length - 1]),
    onUpdate(self) {
      const distance = self.progress * stops[stops.length - 1];
      let index = -1;
      if (self.progress > 0) {
        while (index + 1 < stops.length && stops[index + 1] <= distance) index++;
      }
      showPanel(index);
    }
  });

  // Only the SVG travels. Its container stays fixed to the text margins.
  gsap.matchMedia().add({
    sticky: '(min-width: 769px) and (min-height: 721px)',
    all: 'all'
  }, context => {
    const sticky = context.conditions.sticky;
    gsap.fromTo(arrow, { x: 0 }, {
      x: () => Math.max(0, track.clientWidth - arrow.getBoundingClientRect().width),
      ease: 'sine.inOut',
      scrollTrigger: {
        trigger: sticky ? '.skills-inner' : track,
        start: sticky
          ? () => 'top ' + Math.min(innerHeight * 0.25, innerHeight - track.offsetTop - track.offsetHeight - 12) + 'px'
          : 'center 85%',
        end: sticky
          ? () => 'bottom ' + Math.max(innerHeight * 0.75, innerHeight - track.offsetTop + 12) + 'px'
          : 'center 18%',
        invalidateOnRefresh: true,
        scrub: true
      }
    });
  });
}

function setupProjectsSection() {
  const items = document.querySelectorAll('.proj-item');
  const card = document.getElementById('proj-card');
  const cover = document.getElementById('proj-cover');
  const creditEl = document.getElementById('proj-date');
  const preview = document.getElementById('proj-preview');
  let currentIdx = -1;
  let _projectsVisible = false;
  gsap.set(card, { opacity: 0 });

  
  const projectsEl = document.getElementById('projects');
  ScrollTrigger.create({
    trigger: projectsEl,
    start: 'top 80%',
    end: 'bottom 20%',
    onEnter: () => { preview.classList.add('visible'); _projectsVisible = true; },
    onLeave: () => { preview.classList.remove('visible'); _projectsVisible = false; },
    onEnterBack: () => { preview.classList.add('visible'); _projectsVisible = true; },
    onLeaveBack: () => { preview.classList.remove('visible'); _projectsVisible = false; },
  });

  
  const itemQuickX = [...items].map(item =>
    gsap.quickTo(item, 'x', { duration: 0.6, ease: 'power2.out' })
  );
  items.forEach((item, i) => {
    item.addEventListener('click', () => {
      if (item.classList.contains('active')) {
        openProject(item.dataset.id, item);
      } else {
        activateProject(i);
        
        let docTop = 0, el = item;
        while (el) { docTop += el.offsetTop; el = el.offsetParent; }
        lenis.scrollTo(docTop - window.innerHeight / 2 + item.offsetHeight / 2, { duration: 1.2 });
      }
    });
  });
  cover.addEventListener('click', () => {
    if (currentIdx >= 0) openProject(items[currentIdx].dataset.id, items[currentIdx]);
  });

  function onProjectsScroll() {
    if (!_projectsVisible) {
      if (currentIdx >= 0) deactivateAll();
      return;
    }
    const cy = window.innerHeight / 2;
    const halfH = window.innerHeight / 2;
    let closestIdx = -1, closestDist = Infinity;
    items.forEach((item, i) => {
      const rect = item.getBoundingClientRect();
      const itemCy = rect.top + rect.height / 2;
      const dist = Math.abs(itemCy - cy);
      
      itemQuickX[i](Math.min(dist / halfH, 1) * 80);
      
      if (dist < closestDist) { closestDist = dist; closestIdx = i; }
    });
    if (closestIdx >= 0 && closestDist < window.innerHeight * 0.45) {
      activateProject(closestIdx);
    } else {
      deactivateAll();
    }
  }
  lenis.on('scroll', onProjectsScroll);
  onProjectsScroll();

  function deactivateAll() {
    if (currentIdx === -1) return;
    gsap.killTweensOf(card, 'opacity');
    items[currentIdx].classList.remove('active');
    currentIdx = -1;
    gsap.to(card, { opacity: 0, duration: 0.25, ease: 'power2.in' });
  }

  function activateProject(i) {
    if (i === currentIdx) return;
    gsap.killTweensOf(card, 'opacity');
    if (currentIdx >= 0) items[currentIdx].classList.remove('active');
    items[i].classList.add('active');

    if (currentIdx === -1) {
      
      cover.src = items[i].dataset.img;
      creditEl.textContent = items[i].dataset.credit;
      gsap.to(card, { opacity: 1, duration: 0.4, ease: 'power2.out' });
    } else {
      
      gsap.to(card, {
        opacity: 0,
        duration: 0.18,
        ease: 'power2.in',
        onComplete: () => {
          cover.src = items[i].dataset.img;
          creditEl.textContent = items[i].dataset.credit;
          gsap.to(card, { opacity: 1, duration: 0.3, ease: 'power2.out' });
        },
      });
    }
    currentIdx = i;
  }

  const projCursor = document.getElementById('proj-cursor');
  const qCursorX = gsap.quickTo(projCursor, 'left', { duration: 0.35, ease: 'power3.out' });
  const qCursorY = gsap.quickTo(projCursor, 'top', { duration: 0.35, ease: 'power3.out' });
  let _tiltTargetRY = 0, _tiltTargetRX = 0, _tiltRY = 0, _tiltRX = 0;
  
  let _detTiltTargetRY = 0, _detTiltTargetRX = 0, _detTiltRY = 0, _detTiltRX = 0;

  cover.addEventListener('mouseenter', () => {
    projCursor.classList.add('active');
  });

  cover.addEventListener('mouseleave', () => {
    projCursor.classList.remove('active');
  });

  
  let _cachedSelImg = null;

  
  document.addEventListener('mousemove', (e) => {
    
    if (_projectsVisible) {
      qCursorX(e.clientX);
      qCursorY(e.clientY);
    }
    
    if (_projectsVisible) {
      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      
      
      const ry = Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width / 2)));
      const rx = Math.max(-1, Math.min(1, (e.clientY - cy) / (rect.height / 2)));
      _tiltTargetRY = ry * 6;
      _tiltTargetRX = -rx * 5;
    }

    if (projectOpen && _cachedSelImg) {
      var sr = _cachedSelImg.getBoundingClientRect();
      var scx = sr.left + sr.width / 2;
      var scy = sr.top + sr.height / 2;
      const dry = Math.max(-1, Math.min(1, (e.clientX - scx) / (sr.width / 2)));
      const drx = Math.max(-1, Math.min(1, (e.clientY - scy) / (sr.height / 2)));
      _detTiltTargetRY = dry * 8;
      _detTiltTargetRX = -drx * 6;
    }
  });

  
  gsap.ticker.add(() => {
    if (_projectsVisible) {
      _tiltRY += (_tiltTargetRY - _tiltRY) * 0.12;
      _tiltRX += (_tiltTargetRX - _tiltRX) * 0.12;
      card.style.transform = 'rotateY(' + _tiltRY.toFixed(2) + 'deg) rotateX(' + _tiltRX.toFixed(2) + 'deg)';
    }
    if (projectOpen && _cachedSelImg) {
      _detTiltRY += (_detTiltTargetRY - _detTiltRY) * 0.1;
      _detTiltRX += (_detTiltTargetRX - _detTiltRX) * 0.1;
      _cachedSelImg.style.transform = 'rotateY(' + _detTiltRY.toFixed(2) + 'deg) rotateX(' + _detTiltRX.toFixed(2) + 'deg)';
    }
  });

  
  items.forEach(item => {
    ScrollTrigger.create({
      trigger: item,
      start: 'top 52%',
      end: 'bottom 48%',
      onEnter: () => lenis && lenis.options && (lenis.options.lerp = 0.04),
      onLeave: () => lenis && lenis.options && (lenis.options.lerp = 0.06),
      onEnterBack: () => lenis && lenis.options && (lenis.options.lerp = 0.04),
      onLeaveBack: () => lenis && lenis.options && (lenis.options.lerp = 0.06),
    });
  });

  
  const linePath = document.getElementById('fluid-line');
  const lineLen = linePath.getTotalLength();

  
  gsap.set(linePath, { strokeDasharray: lineLen, strokeDashoffset: lineLen });

  
  gsap.to(linePath, {
    strokeDashoffset: 0,
    ease: 'none',
    scrollTrigger: {
      trigger: '#projects',
      start: 'top 70%',
      end: 'bottom 20%',
      scrub: 1,
    },
  });

  
  gsap.matchMedia().add('(min-width: 769px)', () => {
    const pin = document.getElementById('circle-gallery-pin');
    const original = Array.from(pin.children);
    const cgPhrase = document.getElementById('cg-phrase');
    const cleanPhrase = cgPhrase.cloneNode(true);
    const sources = original.filter(el => el.matches('img.cg-img'));
    const cgImgs = sources.map(img => {
      const wrapper = document.createElement('div');
      wrapper.className = 'cg-img';
      wrapper.setAttribute('role', 'img');
      wrapper.setAttribute('aria-label', img.alt);
      img.replaceWith(wrapper);
      return wrapper;
    });
    let vw, rx, offX;
    function buildSlices() {
      if (vw === innerWidth) return;
      vw = innerWidth;
      rx = vw * 0.34;
      offX = vw * 0.85;
      var SLICES = 10;
      var imgW = Math.min(Math.max(120, vw * 0.14), 210);
      var imgH = imgW * 2 / 3;
      
      var orbitR = (vw * 0.34 + 500) / 2; 
      var bendRad = imgW / orbitR;
      var cylR = orbitR;
      var sliceW = imgW / SLICES;
      var totalBendDeg = bendRad * 180 / Math.PI;
      var stepDeg = totalBendDeg / SLICES;

      cgImgs.forEach(function (wrapper, index) {
        const src = sources[index].getAttribute('src');
        wrapper.replaceChildren();
        for (var s = 0; s < SLICES; s++) {
          var sl = document.createElement('div');
          sl.className = 'cg-slice';
          var displayW = sliceW + 1.5; 
          sl.style.width = displayW.toFixed(1) + 'px';
          sl.style.left = '50%';
          sl.style.marginLeft = (-displayW / 2).toFixed(1) + 'px';
          sl.style.backgroundImage = 'url(' + src + ')';
          sl.style.backgroundSize = imgW.toFixed(1) + 'px ' + imgH.toFixed(1) + 'px';
          sl.style.backgroundPosition = (-s * sliceW).toFixed(1) + 'px 0';
          sl.style.transformOrigin = '50% 50% ' + (-cylR).toFixed(1) + 'px';
          var angle = (s - (SLICES - 1) / 2) * stepDeg;
          sl.style.transform = 'rotateY(' + angle.toFixed(2) + 'deg)';
          wrapper.appendChild(sl);
        }
      });
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        buildSlices();
      }
    }, { rootMargin: '100% 0px' });
    observer.observe(pin);
    const count = cgImgs.length;

    
    (function wrapPhraseWords(el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var textNodes = [];
      while (walker.nextNode()) textNodes.push(walker.currentNode);
      textNodes.forEach(function (node) {
        var words = node.textContent.split(/(\s+)/);
        var frag = document.createDocumentFragment();
        words.forEach(function (w) {
          if (/^\s+$/.test(w)) {
            frag.appendChild(document.createTextNode(w));
          } else if (w) {
            var span = document.createElement('span');
            span.className = 'word';
            span.textContent = w;
            frag.appendChild(span);
          }
        });
        node.parentNode.replaceChild(frag, node);
      });
    })(cgPhrase);
    var cgPhraseWords = gsap.utils.toArray('#cg-phrase .word');

    
    const rz = 500;
    const tiltY = 180;

    
    var entryAngle = Math.PI / 2;

    function getPos(t) {
      if (t <= 0.12) {
        
        var p = t / 0.12;
        return {
          x: -offX * (1 - p),    
          y: tiltY,
          z: rz * p,             
          rotY: 0                
        };
      }
      if (t <= 0.88) {
        
        var p = (t - 0.12) / 0.76;
        var angle = entryAngle - p * Math.PI * 2;
        var x = Math.cos(angle) * rx;
        var z = Math.sin(angle) * rz;

        
        var ry = p * Math.PI * 2;

        return {
          x: x,
          y: (z / rz) * tiltY,
          z: z,
          rotY: ry
        };
      }
      
      var p = (t - 0.88) / 0.12;
      return {
        x: offX * p,             
        y: tiltY,
        z: rz * (1 - p),         
        rotY: Math.PI * 2        
      };
    }

    var stagger = 0.09;
    var totalRange = 1 + stagger * (count - 1);

    cgImgs.forEach(function (img) { img.style.opacity = '0'; });

    ScrollTrigger.create({
      trigger: '#circle-gallery',
      start: 'top top',
      end: 'bottom bottom',
      pin: '#circle-gallery-pin',
      onRefreshInit: () => { if (vw) buildSlices(); },
      onRefresh: renderGallery,
      onUpdate: renderGallery
    });
    function renderGallery(self) {
      var progress = self.progress;
      if (progress && !vw) buildSlices();

      cgImgs.forEach(function (img, i) {
        var imgT = progress * totalRange - i * stagger;

        if (imgT <= 0 || imgT >= 1) {
          img.style.opacity = '0';
          return;
        }

        var alpha = 1;
        if (imgT < 0.06) alpha = imgT / 0.06;
        else if (imgT > 0.94) alpha = (1 - imgT) / 0.06;

        var pos = getPos(imgT);
        var rotDeg = (pos.rotY * 180 / Math.PI).toFixed(1);

        img.style.transform =
          'translate3d(' + pos.x.toFixed(1) + 'px,' + pos.y.toFixed(1) + 'px,' + pos.z.toFixed(1) + 'px)' +
          ' rotateY(' + rotDeg + 'deg)';
        img.style.opacity = alpha;
        img.style.zIndex = Math.round(pos.z + 600);
      });


      var phraseStart = 0.25;
      var phraseEnd = 0.75;
      var travelY = 200;

      if (progress < phraseStart || progress > phraseEnd) {
        cgPhrase.style.opacity = '0';
      } else {
        var globalP = (progress - phraseStart) / (phraseEnd - phraseStart);

        var yOffset = travelY * (0.5 - globalP);
        cgPhrase.style.transform = 'translateY(' + yOffset.toFixed(1) + 'px)';


        var revealEnd = 0.4;
        cgPhraseWords.forEach(function (w, wi) {
          if (globalP < revealEnd) {
            var revealP = globalP / revealEnd;
            var wordT = revealP * (cgPhraseWords.length + 4) - wi;
            var wP = Math.max(0, Math.min(1, wordT / 3));
            w.style.opacity = wP;
            w.style.filter = 'blur(' + (8 * (1 - wP)).toFixed(1) + 'px)';
          } else {
            w.style.opacity = '1';
            w.style.filter = 'blur(0px)';
          }
        });


        var alpha = 1;
        if (globalP < 0.1) alpha = globalP / 0.1;
        else if (globalP > 0.75) alpha = (1 - globalP) / 0.25;
        cgPhrase.style.opacity = alpha;
      }
    }

    return () => {
      observer.disconnect();
      pin.replaceChildren(...original);
      cgPhrase.replaceWith(cleanPhrase);
    };
  });

  ; (function () {
    var timeline = document.getElementById('scroll-timeline');
    var bar = document.getElementById('st-bar');
    var label = document.getElementById('st-label');
    var pctEl = document.getElementById('scroll-pct');

    var sections = [
      { id: 'about', name: 'Sobre' },
      { id: 'projects', name: 'Projetos' },
      { id: 'circle-gallery', name: 'Galeria' },
      { id: 'skills', name: 'Áreas' },
      { id: 'contact', name: 'Contato' },
    ];

    // Measure after pinning and after each orientation or accordion change.
    const segEls = [];
    function measureSections() {
      const heights = sections.map(sec => document.getElementById(sec.id).offsetHeight);
      const total = heights.reduce((sum, height) => sum + height, 0) || 1;
      sections.forEach((sec, i) => {
        sec.ratio = heights[i] / total;
        segEls[i].seg.hidden = !heights[i];
        segEls[i].seg.style.flex = sec.ratio.toFixed(4);
      });
    }
    sections.forEach(function (sec) {
      var seg = document.createElement('div');
      seg.className = 'st-seg';
      seg.title = sec.name;
      var fill = document.createElement('div');
      fill.className = 'st-seg-fill';
      seg.appendChild(fill);
      bar.appendChild(seg);
      seg.addEventListener('click', (function (targetId) {
        return function () {
          var target = document.getElementById(targetId);
          if (!target) return;
          if (typeof lenis !== 'undefined' && lenis && lenis.scrollTo) {
            lenis.scrollTo(target, { offset: 0, duration: 1.2 });
          } else {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        };
      })(sec.id));
      segEls.push({ seg: seg, fill: fill });
    });

    measureSections();
    ScrollTrigger.create({
      onRefresh: measureSections,
      trigger: '#' + sections[0].id,
      start: 'top bottom',
      endTrigger: '#' + sections[sections.length - 1].id,
      end: 'bottom bottom',
      onUpdate: function (self) {
        var progress = self.progress;

        
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        var pageP = docH > 0 ? Math.round((window.scrollY / docH) * 100) : 0;
        pctEl.textContent = '(' + pageP + ')';

        if (progress <= 0 || progress >= 0.90) {
          timeline.classList.remove('visible');
          pctEl.classList.remove('visible');
          timeline.style.opacity = '';
          pctEl.style.opacity = '';
          return;
        }
        timeline.classList.add('visible');
        pctEl.classList.add('visible');

        var activeIdx = 0;
        var cumul = 0;
        for (var i = 0; i < sections.length; i++) {
          var segStart = cumul;
          var segEnd = cumul + sections[i].ratio;

          if (progress < segEnd) {
            
            var inner = (progress - segStart) / sections[i].ratio;
            segEls[i].fill.style.height = (Math.min(1, Math.max(0, inner)) * 100).toFixed(1) + '%';
            activeIdx = i;
            
            for (var j = i + 1; j < sections.length; j++) {
              segEls[j].fill.style.height = '0%';
            }
            break;
          } else {
            
            segEls[i].fill.style.height = '100%';
          }
          cumul = segEnd;
        }

        label.textContent = sections[activeIdx].name;
        label.style.top = (progress * 100).toFixed(1) + '%';
      }
    });
  })();

  
  setupSpecialties();

  // Fixed overlays intersect the viewport even when hidden. Observe their
  // in-flow sections instead, leaving time to prepare the scroll effects.
  function prepareNear(id, prepare) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      prepare();
      ScrollTrigger.refresh();
    }, { rootMargin: '200% 0px' });
    observer.observe(document.getElementById(id));
  }

  prepareNear('contact', function () {
    var blobWrap = document.getElementById('contact-blob-wrap');
    var blob = document.getElementById('contact-blob');
    var title = document.getElementById('contact-title');
    var socials = document.getElementById('contact-socials');
    var mailEl = document.getElementById('contact-mail');
    var dispo = document.getElementById('contact-dispo');
    var frame = document.getElementById('contact-frame');
    var frameImg = document.getElementById('contact-frame-img');
    var dispo2 = document.getElementById('contact-dispo-2');
    var frame2 = document.getElementById('contact-frame-2');
    var frameImg2 = document.getElementById('contact-frame-img-2');
    var stTimeline = document.getElementById('scroll-timeline');
    var pctEl = document.getElementById('scroll-pct');
    if (!blob) return;

    
    document.querySelectorAll('[data-chr-contact]').forEach(function (el) {
      var text = el.getAttribute('data-chr-contact');
      el.removeAttribute('data-chr-contact');
      Array.from(text).forEach(function (ch, i) {
        if (ch === ' ') {
          el.insertAdjacentHTML('beforeend', '<span style="width:0.35em;display:inline-block">&nbsp;</span>');
          return;
        }
        var wrap = document.createElement('span');
        wrap.className = 'ch-wrap';
        wrap.style.setProperty('--i', i);
        const chHTML = window.getCharHTML ? window.getCharHTML(ch) : ch;
        wrap.innerHTML = '<span class="ch-top">' + chHTML + '</span><span class="ch-bot">' + chHTML + '</span>';
        el.appendChild(wrap);
      });
    });

    var contactBg = document.getElementById('contact-bg');

    ScrollTrigger.create({
      trigger: '#contact',
      start: 'top bottom',
      endTrigger: '#footer-transition',
      end: 'bottom bottom',
      onEnter: function () { blobWrap.style.visibility = 'visible'; contactBg.style.display = 'block'; },
      onLeave: function () { blobWrap.style.visibility = 'hidden'; contactBg.style.display = 'none'; },
      onLeaveBack: function () { blobWrap.style.visibility = 'hidden'; contactBg.style.display = 'none'; },
      onEnterBack: function () { blobWrap.style.visibility = 'visible'; contactBg.style.display = 'block'; },
    });
    blobWrap.style.visibility = 'hidden';

    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#contact',
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: true,
      }
    });

    
    tl.fromTo(blob,
      { scale: 0 },
      { scale: 1, duration: 0.6, ease: 'none' },
      0
    );

    
    tl.to([stTimeline, pctEl], { opacity: 0, duration: 0.08 }, 0.1);

    
    gsap.set(title, { yPercent: 0, x: function () { return window.innerWidth * 1.1; } });
    tl.to(title, {
      x: 0,
      duration: 0.3,
      ease: 'power3.out'
    }, 0.18);

    
    tl.fromTo(socials,
      { clipPath: 'inset(0 0 100% 0)' },
      { clipPath: 'inset(0 0 0% 0)', duration: 0.2, ease: 'none' },
      0.28
    );

    tl.fromTo(mailEl,
      { clipPath: 'inset(0 0 100% 0)' },
      { clipPath: 'inset(0 0 0% 0)', duration: 0.2, ease: 'none' },
      0.36
    );

    var pairStart = 0.22;
    var frameDur = 0.65;
    var frameY = function () { return window.innerHeight * 1.1; };
    var frameYEnd = function () { return -window.innerHeight * 1.4; };
    var dispoY = function () { return window.innerHeight * 1.1; };
    var dispoYEnd = function () { return -window.innerHeight * 1.65; };

    
    gsap.set(frame, { yPercent: -50, y: frameY });
    gsap.set(frameImg, { yPercent: -30 });

    tl.to(frame, { y: frameYEnd, duration: frameDur, ease: 'none' }, pairStart);
    tl.to(frameImg, { yPercent: 30, duration: frameDur, ease: 'none' }, pairStart);

    gsap.set(dispo, { yPercent: -50, y: dispoY, opacity: 1, clipPath: 'inset(0% 0 0% 0)' });
    tl.to(dispo, { y: dispoYEnd, duration: frameDur, ease: 'none' }, pairStart);
    tl.to(dispo, { opacity: 0, clipPath: 'inset(100% 0 0% 0)', duration: 0.15, ease: 'power2.in' }, pairStart + 0.45);

    
    gsap.set(frame2, { yPercent: -50, y: function () { return window.innerHeight * 1.3; } });
    gsap.set(frameImg2, { yPercent: -30 });

    tl.to(frame2, { y: frameYEnd, duration: frameDur, ease: 'none' }, pairStart + 0.07);
    tl.to(frameImg2, { yPercent: 30, duration: frameDur, ease: 'none' }, pairStart + 0.07);

    gsap.set(dispo2, { yPercent: -50, y: frameY, opacity: 1, clipPath: 'inset(0% 0 0% 0)' });
    tl.to(dispo2, { y: frameYEnd, duration: frameDur, ease: 'none' }, pairStart);
    tl.to(dispo2, { opacity: 0, clipPath: 'inset(100% 0 0% 0)', duration: 0.15, ease: 'power2.in' }, pairStart + 0.45);
  });

  prepareNear('footer-transition', function () {
    var POOL_EMPTY = ' ';
    var POOLS = [
      ' ',
      '·.,',
      ':;`-~^',
      '=+<>?!:;',
      '|/\\()[]{}«»',
      '÷×±≈≠≤≥∞∑∏√∫',
      '¤†‡§¶©®™°¬',
      '%&#$@¥€£¢'
    ];
    
    var seed = 42;
    function rand() { seed = (seed * 16807 + 0) % 2147483647; return seed / 2147483647; }

    function imageToAscii(img, cols) {
      seed = 42;
      var c = document.createElement('canvas');
      var ctx = c.getContext('2d');
      var aspect = img.height / img.width;
      var charAspect = 1.0;
      var rows = Math.round(cols * aspect * charAspect);
      c.width = cols; c.height = rows;
      ctx.drawImage(img, 0, 0, cols, rows);
      var data = ctx.getImageData(0, 0, cols, rows).data;
      var lines = [];
      var poolGrid = [];
      for (var y = 0; y < rows; y++) {
        var line = '';
        var poolRow = [];
        for (var x = 0; x < cols; x++) {
          var i = (y * cols + x) * 4;
          var r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 15) { line += ' '; poolRow.push(-1); continue; }
          var brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          brightness *= (a / 255);
          var pi = Math.floor(brightness * (POOLS.length - 1) * 0.8);
          pi = Math.min(pi, POOLS.length - 1);
          var pool = POOLS[pi];
          line += pool[Math.floor(rand() * pool.length)];
          poolRow.push(pi);
        }
        lines.push(line);
        poolGrid.push(poolRow);
      }
      return { text: lines.join('\n'), poolGrid: poolGrid };
    }

    function setupHover(preEl, poolGrid) {
      var origLines = null;
      var origGrid = null;
      var mxC = -1000, myC = -1000;
      var radius = 2.5;
      var cols = poolGrid[0] ? poolGrid[0].length : 1;
      var rows = poolGrid.length;
      var noise = [];
      var hitTime = [];
      var cellDuration = [];
      for (var ny = 0; ny < rows; ny++) {
        var nr = [], ht = [], cd = [];
        for (var nx = 0; nx < cols; nx++) {
          var h = (Math.sin(nx * 12.9898 + ny * 78.233) * 43758.5453 % 1 + 1) % 1;
          nr.push(h * 5 - 2.5);
          ht.push(0);
          cd.push(h > 0.5 ? 200 : 100);
        }
        noise.push(nr);
        hitTime.push(ht);
        cellDuration.push(cd);
      }
      var animating = false;

      function init() {
        origLines = preEl.textContent.split('\n');
        origGrid = origLines.map(function (l) { return l.split(''); });
      }

      preEl.addEventListener('mousemove', function (e) {
        if (!origGrid) init();
        var rect = preEl.getBoundingClientRect();
        var charW = rect.width / cols;
        var charH = rect.height / rows;
        mxC = (e.clientX - rect.left) / charW;
        myC = (e.clientY - rect.top) / charH;
        
        var now = performance.now();
        var maxR = radius + 3;
        var yMin = Math.max(0, Math.floor(myC - maxR));
        var yMax = Math.min(rows - 1, Math.ceil(myC + maxR));
        var xMin = Math.max(0, Math.floor(mxC - maxR));
        var xMax = Math.min(cols - 1, Math.ceil(mxC + maxR));
        for (var y = yMin; y <= yMax; y++) {
          for (var x = xMin; x <= xMax; x++) {
            var dx = x - mxC, dy = y - myC;
            if (dx * dx + dy * dy < (radius + noise[y][x]) * (radius + noise[y][x])) {
              hitTime[y][x] = now;
            }
          }
        }
        if (!animating) { animating = true; tick(); }
      });

      preEl.addEventListener('mouseleave', function () {
        mxC = -1000; myC = -1000;
      });

      function esc(ch) {
        if (ch === '<') return '&lt;';
        if (ch === '>') return '&gt;';
        if (ch === '&') return '&amp;';
        return ch;
      }

      function tick() {
        var now = performance.now();
        var anyActive = false;
        var html = '';
        for (var y = 0; y < rows; y++) {
          for (var x = 0; x < cols; x++) {
            var pi = poolGrid[y][x];
            if (pi < 0) { html += ' '; continue; }
            if (pi === 0) { html += ' '; continue; }
            var elapsed = now - hitTime[y][x];
            if (hitTime[y][x] > 0 && elapsed < cellDuration[y][x]) {
              anyActive = true;
              var idx = (POOLS.length - 1) - pi;
              var pool = POOLS[idx];
              var ch = pool[Math.floor(Math.random() * pool.length)];
              html += '<span style="color:#0a0a0a;background:#628aff">' + esc(ch) + '</span>';
            } else {
              html += esc(origGrid[y][x]);
            }
          }
          html += '\n';
        }
        preEl.innerHTML = html;
        if (anyActive) {
          requestAnimationFrame(tick);
        } else {
          animating = false;
          if (origLines) preEl.textContent = origLines.join('\n');
        }
      }
    }

    function loadAndRender(src, targetId, cols) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        var el = document.getElementById(targetId);
        if (el) {
          var result = imageToAscii(img, cols);
          el.textContent = result.text;
          setupHover(el, result.poolGrid);
        }
      };
      img.src = src;
    }

    loadAndRender('assets/optimized/left.webp', 'ascii-left', 80);
    loadAndRender('assets/optimized/right.webp', 'ascii-right', 80);

    var asciiLeftWrap = document.querySelector('.footer-ascii.left');
    var asciiRightWrap = document.querySelector('.footer-ascii.right');
    if (asciiLeftWrap && asciiRightWrap) {
      gsap.fromTo(asciiLeftWrap,
        { xPercent: -100 },
        {
          xPercent: 0, ease: 'none',
          scrollTrigger: {
            trigger: '#footer-transition',
            start: 'top bottom+=500',
            end: 'bottom bottom',
            scrub: true,
          }
        }
      );
      gsap.fromTo(asciiRightWrap,
        { xPercent: 100 },
        {
          xPercent: 0, ease: 'none',
          scrollTrigger: {
            trigger: '#footer-transition',
            start: 'top bottom+=500',
            end: 'bottom bottom',
            scrub: true,
          }
        }
      );
    }

    
    var asciiLeftPre = document.getElementById('ascii-left');
    var asciiRightPre = document.getElementById('ascii-right');
    var mx = 0, my = 0, sx = 0, sy = 0;
    var footerVisible = false;
    document.addEventListener('mousemove', function (e) {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    });
    function parallaxLoop() {
      if (isMobile || !footerVisible || prefersReducedMotion) return;
      sx += (mx - sx) * 0.05;
      sy += (my - sy) * 0.05;
      var lx = Math.min(0, sx * -15 - 15);
      var rx = Math.max(0, sx * 15 + 15);
      var py = sy * -10;
      if (asciiLeftPre) asciiLeftPre.style.transform = 'translate(' + lx + 'px, ' + py + 'px)';
      if (asciiRightPre) asciiRightPre.style.transform = 'translate(' + rx + 'px, ' + py + 'px)';
      requestAnimationFrame(parallaxLoop);
    }

    
    document.querySelectorAll('[data-chr-footer]').forEach(function (el) {
      var text = el.getAttribute('data-chr-footer');
      el.removeAttribute('data-chr-footer');
      el.replaceChildren();
      Array.from(text).forEach(function (ch, i) {
        if (ch === ' ') {
          el.insertAdjacentHTML('beforeend', '<span style="width:0.35em;display:inline-block">&nbsp;</span>');
          return;
        }
        var wrap = document.createElement('span');
        wrap.className = 'ch-wrap';
        wrap.style.setProperty('--i', i);
        const chHTML = window.getCharHTML ? window.getCharHTML(ch) : ch;
        wrap.innerHTML = '<span class="ch-top">' + chHTML + '</span><span class="ch-bot">' + chHTML + '</span>';
        el.appendChild(wrap);
      });
    });

    
    var footerTopChars = document.querySelectorAll('#footer .footer-top .chr-hover .ch-top');
    if (footerTopChars.length) {
      gsap.set(footerTopChars, { clipPath: 'inset(100% 0 0 0)' });
      gsap.to(footerTopChars, {
        clipPath: 'inset(0 0 0 0)',
        ease: 'power3.out',
        stagger: { each: 0.015, from: 'start' },
        scrollTrigger: {
          trigger: '#footer-transition',
          start: 'center bottom+=500',
          end: 'bottom bottom',
          scrub: true,
        }
      });
    }

    
    (function () {
      function rebuildChars(el, keepFirstLetter) {
        var text = el.textContent;
        el.textContent = '';
        var inners = [];
        for (var i = 0; i < text.length; i++) {
          var outer = document.createElement('span');
          outer.style.display = 'inline-block';
          outer.style.overflow = 'hidden';
          outer.style.verticalAlign = 'top';
          outer.style.padding = '0.1em 0.3em';
          outer.style.margin = '-0.1em -0.3em';
          if (keepFirstLetter && i === 0) outer.className = 'first-letter';
          var inner = document.createElement('span');
          inner.style.display = 'inline-block';
          inner.style.willChange = 'transform';
          inner.textContent = text[i];
          outer.appendChild(inner);
          el.appendChild(outer);
          inners.push(inner);
        }
        return inners;
      }
      var lukeEl = document.querySelector('.footer-name-luke');
      var baffaitEl = document.querySelector('.footer-name-baffait');
      var dotEl = document.querySelector('.footer-name-dot');
      if (!lukeEl || !baffaitEl) return;

      var lukeChars = rebuildChars(lukeEl, true);
      var baffaitChars = rebuildChars(baffaitEl, false);
      var dotChars = dotEl ? rebuildChars(dotEl, false) : [];

      
      var ordered = [];
      var lukeRev = lukeChars.slice().reverse();
      var rightSide = baffaitChars.concat(dotChars);
      var maxLen = Math.max(lukeRev.length, rightSide.length);
      for (var i = 0; i < maxLen; i++) {
        if (rightSide[i]) ordered.push(rightSide[i]);
        if (lukeRev[i]) ordered.push(lukeRev[i]);
      }

      gsap.set(ordered, { yPercent: 110 });
      gsap.to(ordered, {
        yPercent: 0,
        ease: 'power3.out',
        stagger: { each: 0.04, from: 'start' },
        scrollTrigger: {
          trigger: '#footer-transition',
          start: 'center bottom+=500',
          end: 'bottom bottom',
          scrub: true,
        }
      });
    })();

    
    var footerEl = document.getElementById('footer');
    ScrollTrigger.create({
      trigger: '#footer-transition',
      start: 'top bottom+=500',
      end: 'bottom bottom',
      onEnter: function () { footerEl.style.visibility = 'visible'; footerVisible = true; parallaxLoop(); },
      onLeave: function () { },
      onEnterBack: function () { footerVisible = true; parallaxLoop(); },
      onLeaveBack: function () { footerEl.style.visibility = 'hidden'; footerVisible = false; },
    });

    
    var contactPin = document.getElementById('contact-pin');
    var contactBlobWrap = document.getElementById('contact-blob-wrap');
    var contactBgEl = document.getElementById('contact-bg');
    var contactSection = document.getElementById('contact');
    var ctTitle = document.getElementById('contact-title');
    var ctSocials = document.getElementById('contact-socials');
    var ctMail = document.getElementById('contact-mail');

    var ftl = gsap.timeline({
      scrollTrigger: {
        trigger: '#footer-transition',
        start: 'top bottom+=550',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: function (self) {
          var p = self.progress;
          if (p > 0.2) {
            contactBgEl.style.display = 'none';
            contactSection.style.pointerEvents = 'none';
          } else {
            contactBgEl.style.display = 'block';
            contactSection.style.pointerEvents = '';
          }
        }
      }
    });

    ftl.set(contactBlobWrap, {
      height: '110vh', overflow: 'hidden',
      borderRadius: '0 0 0px 0px'
    }, 0);

    ftl.to(contactBlobWrap, {
      borderRadius: '0 0 50px 50px',
      duration: 0.15, ease: 'power2.out'
    }, 0);

    ftl.to(contactBlobWrap, {
      y: function () { return -(window.innerHeight * 1.8 + 400); },
      immediateRender: false,
      duration: 1.0, ease: 'none'
    }, 0);

    ftl.to(contactPin, {
      y: '-40vh', pointerEvents: 'none', immediateRender: false,
      duration: 1.0, ease: 'none'
    }, 0);

    ftl.fromTo([ctSocials, ctMail],
      { clipPath: 'inset(0 0 0% 0)' },
      { clipPath: 'inset(0 0 100% 0)', duration: 0.1, ease: 'none' },
      0
    );
    ftl.fromTo(ctTitle,
      { clipPath: 'inset(0 0 0% 0)' },
      { clipPath: 'inset(0 0 100% 0)', duration: 0.25, ease: 'power2.in' },
      0
    );
  });

  const PROJECTS = Object.fromEntries(window.PORTFOLIO.projetos.map(project => [project.id, project]));

  const detailEl = document.getElementById('project-detail');
  const detailTitle = document.getElementById('detail-title');
  const detailTitleWrap = document.getElementById('detail-title-wrap');
  const detailYear = document.getElementById('detail-year');
  const detailDesc = document.getElementById('detail-desc');
  const detailTags = document.getElementById('detail-tags');
  const detailVisit = document.getElementById('detail-visit');
  const detailThumbs = document.getElementById('detail-thumbs');
  const detailThumbsInner = document.getElementById('detail-thumbs-inner');
  const detailSelected = document.getElementById('detail-selected');
  const detailGalleryWrap = document.getElementById('detail-gallery-wrap');
  const flyingTitle = document.getElementById('flying-title');
  const pageFade = document.getElementById('page-fade');
  const detailBack = document.getElementById('detail-back');

  let projectOpen = false;
  let projectClosing = false;
  let openingTimeline;
  detailEl.inert = true;
  detailEl.setAttribute('data-lenis-prevent', '');
  detailEl.setAttribute('aria-modal', 'true');
  window._projectOpen = false;
  let _flyingSourceItem = null;
  let _galleryRAF = null;
  let _galleryY = 0, _galleryMaxScroll = 0;
  let _qGalleryY = null;

  let _activeThumbIdx = -1;
  let _thumbImgs = []; 

  
  function updateActiveThumb() {
    if (!projectOpen) return;
    if (!_thumbImgs.length) { _galleryRAF = requestAnimationFrame(updateActiveThumb); return; }
    var thumbsRect = detailThumbs.getBoundingClientRect();
    var cy = thumbsRect.top + thumbsRect.height / 2;
    var closestIdx = 0, closestDist = Infinity;
    for (var i = 0; i < _thumbImgs.length; i++) {
      var rect = _thumbImgs[i].getBoundingClientRect();
      var imgCy = rect.top + rect.height / 2;
      var dist = Math.abs(imgCy - cy);
      if (dist < closestDist) { closestDist = dist; closestIdx = i; }
      var distNorm = dist / (thumbsRect.height * 0.45);
      var t = Math.max(0, 1 - distNorm);
      t = t * t * t;
      _thumbImgs[i].style.width = (100 + t * 40) + '%';
    }
    if (closestIdx !== _activeThumbIdx) {
      if (_activeThumbIdx >= 0 && _thumbImgs[_activeThumbIdx]) _thumbImgs[_activeThumbIdx].classList.remove('active');
      _thumbImgs[closestIdx].classList.add('active');
      _activeThumbIdx = closestIdx;
      if (_cachedSelImg) {
        _cachedSelImg.src = _thumbImgs[closestIdx].src;
      }
    }
    _galleryRAF = requestAnimationFrame(updateActiveThumb);
  }

  function openProject(id, clickedItem, addHistory = true) {
    const proj = PROJECTS[id];
    if (!proj || projectOpen || projectClosing) return;
    projectOpen = true; window._projectOpen = true;
    _flyingSourceItem = clickedItem;

    if (addHistory) history.pushState({ project: id }, '', '#' + encodeURIComponent(id));
    detailEl.inert = false;
    detailEl.scrollTop = 0;
    lenis.stop();

    const stTimeline = document.getElementById('scroll-timeline');
    const pctEl = document.getElementById('scroll-pct');
    if (stTimeline) stTimeline.style.setProperty('display', 'none', 'important');
    if (pctEl) pctEl.style.setProperty('display', 'none', 'important');

    const rect = clickedItem.getBoundingClientRect();
    const cs = getComputedStyle(clickedItem);
    const startFontSize = parseFloat(cs.fontSize);
    flyingTitle.textContent = clickedItem.textContent;
    flyingTitle.style.fontSize = startFontSize + 'px';
    flyingTitle.style.lineHeight = cs.lineHeight;
    flyingTitle.style.letterSpacing = cs.letterSpacing;
    flyingTitle.style.paddingTop = cs.paddingTop;
    flyingTitle.style.paddingBottom = cs.paddingBottom;

    
    gsap.set(flyingTitle, { left: rect.left, top: rect.top, width: rect.width, opacity: 1, scale: 1, x: 0, y: 0, transformOrigin: 'left top' });

    
    clickedItem.style.visibility = 'hidden';

    
    detailTitle.textContent = clickedItem.textContent;
    detailYear.textContent = proj.year;
    detailDesc.textContent = [proj.desc, proj.autor && 'Responsável: ' + proj.autor + '.'].filter(Boolean).join(' ');
    detailTags.replaceChildren(...proj.tags.map(function (text) {
      const tag = document.createElement('span');
      tag.className = 'detail-tag';
      tag.textContent = text;
      return tag;
    }));
    if (proj.link) {
      detailVisit.href = proj.link;
      detailVisit.classList.add('has-link');
    } else {
      detailVisit.removeAttribute('href');
      detailVisit.classList.remove('has-link');
    }
    
    var allImages = [clickedItem.dataset.img].concat(proj.images || []);
    detailThumbs.hidden = allImages.length === 1;
    detailThumbsInner.innerHTML = allImages.map(function (src) { return '<img src="' + src + '" alt="" decoding="async">'; }).join('');
    detailSelected.innerHTML = '<img src="' + allImages[0] + '" alt="" decoding="async">';
    detailThumbsInner.querySelectorAll('img').forEach(function (img, i) {
      if (img.decode) img.decode().catch(function () { });
      
      img.addEventListener('click', function () {
        if (_activeThumbIdx >= 0 && _thumbImgs[_activeThumbIdx]) _thumbImgs[_activeThumbIdx].classList.remove('active');
        img.classList.add('active');
        _activeThumbIdx = i;
        if (_cachedSelImg) _cachedSelImg.src = img.src;
      });
    });
    _activeThumbIdx = 0;
    _thumbImgs = [].slice.call(detailThumbsInner.querySelectorAll('img'));
    _thumbImgs[0].classList.add('active');
    _cachedSelImg = detailSelected.querySelector('img');
    _cachedSelImg.alt = 'Página do projeto ' + proj.title;
    _galleryY = 0;
    gsap.set(detailThumbsInner, { y: 0 });

    
    const targetRect = detailTitle.getBoundingClientRect();
    const targetStyle = getComputedStyle(detailTitle);

    var tl = openingTimeline = gsap.timeline();

    
    tl.to(pageFade, { opacity: 1, duration: 0.8, ease: 'power2.inOut' }, 0);

    
    tl.to(flyingTitle, { top: targetRect.top, left: targetRect.left, width: targetRect.width,
      fontSize: targetStyle.fontSize, lineHeight: targetStyle.lineHeight, letterSpacing: targetStyle.letterSpacing,
      paddingTop: 0, paddingBottom: 0, duration: 1, ease: 'power3.inOut' }, 0.3);

    
    tl.to(detailEl, { opacity: 1, duration: 0.4, ease: 'power2.out', onStart: function () {
      detailEl.classList.add('active');
      detailBack.focus({ preventScroll: true });
    } }, 1.0);

    
    tl.set(flyingTitle, { opacity: 0 }, 1.1);
    tl.set(detailTitleWrap, { opacity: 1 }, 1.1);

    
    tl.to(detailDesc, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 1.2);
    tl.to(detailTags, { opacity: 1, duration: 0.5, ease: 'power2.out' }, 1.3);
    tl.to(detailVisit, { opacity: 1, duration: 0.5, ease: 'power2.out' }, 1.4);
    tl.to(detailBack, { opacity: 1, duration: 0.5, ease: 'power2.out' }, 1.3);

    
    tl.fromTo(detailGalleryWrap, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power3.out' }, 1.2);

    
    tl.add(function () {
      if (detailThumbs.hidden) return;
      _galleryMaxScroll = Math.max(0, detailThumbsInner.scrollHeight - detailThumbs.clientHeight);
      _qGalleryY = gsap.quickTo(detailThumbsInner, 'y', { duration: 0.8, ease: 'power2.out' });
      _galleryRAF = requestAnimationFrame(updateActiveThumb);
    });
  }

  function closeProject() {
    if (!projectOpen) return;
    projectOpen = false;
    projectClosing = true;
    openingTimeline?.kill();
    detailEl.inert = true;
    if (_galleryRAF) { cancelAnimationFrame(_galleryRAF); _galleryRAF = null; }
    _qGalleryY = null;


    const stTimeline = document.getElementById('scroll-timeline');
    const pctEl = document.getElementById('scroll-pct');
    if (stTimeline) stTimeline.style.removeProperty('display');
    if (pctEl) pctEl.style.removeProperty('display');

    var tl = gsap.timeline();

    
    tl.to([detailDesc, detailTags, detailVisit, detailBack], { opacity: 0, duration: 0.3, ease: 'power2.in' }, 0);
    tl.to(detailGalleryWrap, { opacity: 0, duration: 0.4, ease: 'power2.in' }, 0);

    
    var dtRect = detailTitle.getBoundingClientRect();
    var dtCs = getComputedStyle(detailTitle);
    flyingTitle.textContent = detailTitle.textContent;
    flyingTitle.style.fontSize = dtCs.fontSize;
    flyingTitle.style.lineHeight = dtCs.lineHeight;
    flyingTitle.style.letterSpacing = dtCs.letterSpacing;
    flyingTitle.style.paddingTop = '0';
    flyingTitle.style.paddingBottom = '0';
    gsap.set(flyingTitle, { left: dtRect.left, top: dtRect.top, width: dtRect.width, opacity: 1, x: 0, y: 0 });
    gsap.set(detailTitleWrap, { opacity: 0 });

    
    tl.to(detailEl, { opacity: 0, duration: 0.4, ease: 'power2.in' }, 0.2);

    
    if (_flyingSourceItem) {
      var itemRect = _flyingSourceItem.getBoundingClientRect();
      var itemCs = getComputedStyle(_flyingSourceItem);
      tl.to(flyingTitle, {
        left: itemRect.left,
        top: itemRect.top,
        width: itemRect.width,
        lineHeight: itemCs.lineHeight,
        letterSpacing: itemCs.letterSpacing,
        fontSize: parseFloat(itemCs.fontSize),
        paddingTop: itemCs.paddingTop,
        paddingBottom: itemCs.paddingBottom,
        duration: 0.9,
        ease: 'power3.inOut',
      }, 0.3);
    }

    
    tl.to(pageFade, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 0.5);

    
    tl.add(function () {
      detailEl.classList.remove('active');
      gsap.set([detailTitleWrap, detailDesc, detailTags, detailVisit, detailBack, detailGalleryWrap], { opacity: 0 });
      gsap.set(flyingTitle, { opacity: 0 });
      _activeThumbIdx = -1;
      _thumbImgs = [];
      _cachedSelImg = null;
      if (_flyingSourceItem) {
        _flyingSourceItem.style.visibility = '';
        _flyingSourceItem.focus({ preventScroll: true });
        _flyingSourceItem = null;
      }
      projectClosing = false;
      window._projectOpen = false;
      lenis.start();
      ScrollTrigger.refresh();
      syncProjectFromLocation();
    });
  }


  detailEl.addEventListener('wheel', function (e) {
    if (!projectOpen || isMobileViewport() || detailThumbs.hidden || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    var delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    _galleryY = Math.max(-_galleryMaxScroll, Math.min(0, _galleryY - delta));
    if (_qGalleryY) _qGalleryY(_galleryY);
  }, { passive: false });


  var _detailTouchStartY = 0;
  detailEl.addEventListener('touchstart', function (e) {
    if (!projectOpen || isMobileViewport() || detailThumbs.hidden || e.touches.length !== 1) return;
    _detailTouchStartY = e.touches[0].clientY;
  }, { passive: true });
  detailEl.addEventListener('touchmove', function (e) {
    if (!projectOpen || isMobileViewport() || detailThumbs.hidden || e.touches.length !== 1) return;
    e.preventDefault();
    var y = e.touches[0].clientY;
    var delta = _detailTouchStartY - y;
    _detailTouchStartY = y;
    _galleryY = Math.max(-_galleryMaxScroll, Math.min(0, _galleryY - delta));
    if (_qGalleryY) _qGalleryY(_galleryY);
  }, { passive: false });

  
  function syncProjectFromLocation() {
    if (projectClosing) return;
    const item = Array.from(items).find(el => '#' + encodeURIComponent(el.dataset.id) === location.hash);
    if (projectOpen) {
      if (item !== _flyingSourceItem) closeProject();
      return;
    }
    if (item) {
      lenis.scrollTo(item, { offset: (item.offsetHeight - innerHeight) / 2, immediate: true, force: true });
      openProject(item.dataset.id, item, false);
    }
  }

  function dismissProject() {
    if (!projectOpen) return;
    if (history.state?.project === _flyingSourceItem.dataset.id) {
      history.back();
    } else {
      history.replaceState(history.state, '', location.pathname + location.search);
      closeProject();
    }
  }

  detailBack.addEventListener('click', dismissProject);
  window.addEventListener('popstate', syncProjectFromLocation);
  window.addEventListener('hashchange', syncProjectFromLocation);
  document.addEventListener('keydown', event => {
    if (!projectOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dismissProject();
    } else if (event.key === 'Tab') {
      const last = detailVisit.hasAttribute('href') ? detailVisit : detailBack;
      const first = detailBack;
      const target = event.shiftKey ? last : first;
      const boundary = event.shiftKey ? first : last;
      if (!detailEl.contains(document.activeElement) || document.activeElement === boundary) {
        event.preventDefault();
        target.focus({ preventScroll: true });
      }
    }
  });
  syncProjectFromLocation();

  

}

ScrollTrigger.refresh();

function resetCrossPageTransitionState() {
  var workOverlay = document.getElementById('work-transition-overlay');
  var workFlyText = document.getElementById('work-flying-text');
  var pageFadeEl = document.getElementById('page-fade');
  var flyingTitleEl = document.getElementById('flying-title');

  if (workOverlay) {
    gsap.killTweensOf(workOverlay);
    gsap.set(workOverlay, { opacity: 0 });
    workOverlay.style.pointerEvents = 'none';
  }

  if (workFlyText) {
    gsap.killTweensOf(workFlyText);
    gsap.set(workFlyText, { opacity: 0, x: 0, y: 0, xPercent: 0, yPercent: 0 });
    workFlyText.textContent = 'Projetos';
  }

  if (pageFadeEl) {
    gsap.killTweensOf(pageFadeEl);
    gsap.set(pageFadeEl, { opacity: 0 });
  }

  if (flyingTitleEl) {
    gsap.killTweensOf(flyingTitleEl);
    gsap.set(flyingTitleEl, { opacity: 0, x: 0, y: 0 });
  }
}

function playIndexReturnFadeIn() {
  var pageFadeEl = document.getElementById('page-fade');
  if (!pageFadeEl) return;
  gsap.killTweensOf(pageFadeEl);
  pageFadeEl.style.pointerEvents = 'none';
  pageFadeEl.style.opacity = '1';
  requestAnimationFrame(function () {
    gsap.to(pageFadeEl, { opacity: 0, duration: 0.65, ease: 'power2.out' });
  });
}

function handleIndexPageShow(e) {
  var hasReturnFlag = !!sessionStorage.getItem('index-return-fade');
  if (hasReturnFlag) sessionStorage.removeItem('index-return-fade');

  var isBfcacheRestore = !!(e && e.persisted);

  resetCrossPageTransitionState();

  _isPageTransitioning = false;
  document.querySelectorAll('a[data-page-link]').forEach(function (el) {
    el.style.visibility = '';
  });

  if (isBfcacheRestore) {
    
    
    ScrollTrigger.refresh();
    if (Number.isFinite(history.state?.homeScroll)) {
      lenis.scrollTo(history.state.homeScroll, { immediate: true });
    }
  }

  if (hasReturnFlag || isBfcacheRestore) {
    playIndexReturnFadeIn();
  }
}

window.addEventListener('pageshow', handleIndexPageShow);

document.addEventListener('visibilitychange', function () {
  if (document.hidden) return;
  if (!directHero && master.progress() < 1) master.progress(1);
});

let _isPageTransitioning = false;

function runPageTransition(linkEl, label, sessionKey, href) {
  if (!linkEl || _isPageTransitioning) return;
  if (window._projectOpen) return;

  const overlay = document.getElementById('work-transition-overlay');
  const flyText = document.getElementById('work-flying-text');
  if (!overlay || !flyText) return;

  _isPageTransitioning = true;
  history.replaceState({ ...history.state, homeScroll: window.scrollY }, '');

  if (prefersReducedMotion) {
    sessionStorage.setItem(sessionKey, '1');
    window.location.assign(linkEl.href);
    return;
  }

  // Fetch the next document while the original 1.3 s title transition plays.
  const prefetch = document.createElement('link');
  prefetch.rel = 'prefetch';
  prefetch.href = linkEl.href;
  document.head.append(prefetch);

  
  linkEl.style.visibility = 'hidden';

  const rect = linkEl.getBoundingClientRect();
  flyText.textContent = label;

  gsap.killTweensOf([overlay, flyText]);
  gsap.set(overlay, { opacity: 0 });
  gsap.set(flyText, {
    left: rect.left,
    top: rect.top,
    fontSize: getComputedStyle(linkEl).fontSize,
    opacity: 1,
    xPercent: 0,
    yPercent: 0,
    x: 0,
    y: 0,
  });

  const destination = document.querySelector('.title-destination');
  const landing = destination.getBoundingClientRect();
  const tl = gsap.timeline();

  tl.to(overlay, { opacity: 1, duration: 0.7, ease: 'power2.inOut' }, 0);

  tl.to(flyText, {
    left: landing.left,
    top: landing.top,
    lineHeight: 1,
    xPercent: 0,
    yPercent: 0,
    fontSize: getComputedStyle(destination).fontSize,
    duration: 1,
    ease: 'power3.inOut',
  }, 0.2);

  tl.add(() => {
    sessionStorage.setItem(sessionKey, '1');
    window.location.href = href;
  }, 1.3);
}

const PAGE_LINK_ROUTES = {
  work: { label: 'Projetos', sessionKey: 'work-transition', href: 'works/' },
  info: { label: 'Sobre', sessionKey: 'info-transition', href: 'info/' },
  contact: { label: 'Contato', sessionKey: 'contact-transition', href: 'contact/' },
};

function resolvePageRoute(linkEl) {
  if (!linkEl) return null;
  const routeKey = linkEl.getAttribute('data-page-link');
  return PAGE_LINK_ROUTES[routeKey] || null;
}

document.querySelectorAll('a[data-page-link]').forEach(function (linkEl) {
  const route = resolvePageRoute(linkEl);
  if (!route) return;

  const rawHref = (linkEl.getAttribute('href') || '').trim();
  if (!rawHref || rawHref === '#') {
    linkEl.setAttribute('href', route.href);
  }
});

document.addEventListener('click', function (e) {
  if (e.defaultPrevented) return;
  if (e.button !== 0) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

  const target = e.target;
  if (!(target instanceof Element)) return;

  const linkEl = target.closest('a[data-page-link]');
  if (!linkEl) return;

  const route = resolvePageRoute(linkEl);
  if (!route) return;

  e.preventDefault();
  runPageTransition(linkEl, route.label, route.sessionKey, route.href);
}, true);

// --- AWARDS LOGIC ---
document.addEventListener("DOMContentLoaded", () => {
  const awardItems = gsap.utils.toArray('.award-item');
  if (awardItems.length > 0) {
    // ScrollTrigger to highlight the line closest to the center
    awardItems.forEach(item => {
      ScrollTrigger.create({
        trigger: item,
        start: "top center+=15%", // adjust triggers so they catch the line better
        end: "bottom center-=15%",
        toggleClass: { targets: item, className: "active-award" }
      });
    });

    // Custom cursor logic: Show project cover when hovering on award items
    const awardCursor = document.createElement('img');
    awardCursor.alt = ''; // Decorative pointer, the résumé is already in the text.
    awardCursor.style.position = 'fixed';
    awardCursor.style.top = '0';
    awardCursor.style.left = '0';
    awardCursor.style.width = '250px';
    awardCursor.style.height = 'auto';
    awardCursor.style.borderRadius = '5px';
    awardCursor.style.pointerEvents = 'none';
    awardCursor.style.zIndex = '99999';
    document.body.appendChild(awardCursor);
    
    // Set initial bounds via GSAP directly
    gsap.set(awardCursor, { xPercent: -50, yPercent: -50, scale: 0.8, opacity: 0 });

    let isAwardHovered = false;

    window.addEventListener('mousemove', (e) => {
      if (isAwardHovered) {
        gsap.set(awardCursor, { x: e.clientX, y: e.clientY });
      }
    });

    awardItems.forEach(item => {
      item.addEventListener('mouseenter', (e) => {
        isAwardHovered = true;
        const imgSrc = item.getAttribute('data-cursor-img');
        if (imgSrc) {
          awardCursor.src = imgSrc;
        }
        gsap.set(awardCursor, { x: e.clientX, y: e.clientY });
        gsap.to(awardCursor, { opacity: 1, scale: 1, duration: 0.3, overwrite: "auto" });
      });
      item.addEventListener('mouseleave', () => {
        isAwardHovered = false;
        gsap.to(awardCursor, { opacity: 0, scale: 0.8, duration: 0.3, overwrite: "auto" });
      });
    });
  }
});
