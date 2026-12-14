    var PROJECTS = window.PORTFOLIO.projetos.slice();
    PROJECTS = [PROJECTS[0]].concat(PROJECTS.slice(1).reverse());

    var TOTAL = PROJECTS.length;
    var cube = document.getElementById('cube');
    var faces = document.querySelectorAll('.cube-face');


    
    var BASE_ANGLES = [0, -90, -180, 90];
    var halfH = 0;

    function frontFace(r) {
      return (4 - (((r % 4) + 4) % 4)) % 4;
    }
    function wrapProject(r) {
      return ((r % TOTAL) + TOTAL) % TOTAL;
    }

    var faceTurn = null;
    function measureCube() {
      var vp = document.getElementById('cube-viewport');
      halfH = vp.offsetHeight / 2;
      faceTurn = null;
      setCubeAngle(displayAngle);
      layoutRulers();
      requestRender();
    }

    function setCubeAngle(deg) {
      // Keep the parent away from 90° where browsers can miss taps on its children.
      const turn = Math.round(deg / 90);
      if (faceTurn !== turn) {
        faceTurn = turn;
        for (let i = 0; i < faces.length; i++) {
          const angle = BASE_ANGLES[frontFace(turn - i)];
          faces[i].style.transform = 'rotateX(' + angle + 'deg) translateZ(' + halfH + 'px)';
        }
      }
      cube.style.transform = 'translateZ(' + (-halfH) + 'px) rotateX(' + (deg - turn * 90) + 'deg)';
    }


    
    var faceOwner = [-1, -1, -1, -1];

    function populateFace(fIdx, pIdx) {
      if (faceOwner[fIdx] === pIdx) return;
      faceOwner[fIdx] = pIdx;
      var proj = PROJECTS[pIdx];
      if (!proj) return;
      var isLeft = pIdx % 2 === 0;
      var content = document.getElementById('project-face').content.cloneNode(true);
      var face = content.querySelector('.face-content');
      if (proj.link) {
        const link = document.createElement('a');
        link.className = face.className;
        link.href = proj.link;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.draggable = false;
        link.tabIndex = -1;
        link.setAttribute('aria-label', 'Visitar site · ' + proj.title);
        link.append(...face.childNodes);
        face.replaceWith(link);
        face = link;
      }
      face.classList.add(isLeft ? 'layout-left' : 'layout-right');
      face.querySelector('.face-name').textContent = proj.title;
      face.querySelectorAll('img').forEach(function (img) { img.src = proj.cover; });
      face.querySelector('.face-cover img').alt = proj.title;
      face.querySelector('.face-category').textContent = proj.category;
      face.querySelector('.face-year').textContent = [proj.year, proj.autor && 'Responsável: ' + proj.autor].filter(Boolean).join(' · ');
      face.querySelector('.face-desc').textContent = proj.desc;
      var tags = face.querySelector('.face-tags');
      proj.tags.forEach(function (text) {
        var tag = document.createElement('span');
        tag.className = 'face-tag';
        tag.textContent = text;
        tags.append(tag);
      });
      faces[fIdx].replaceChildren(content);
    }

    var projectVisit = document.getElementById('project-visit');
    function syncFaces(r) {
      var selected = PROJECTS[wrapProject(r)];
      projectVisit.hidden = !selected.link;
      if (selected.link) {
        projectVisit.href = selected.link;
        projectVisit.textContent = selected.linkLabel || 'Visitar site';
        projectVisit.setAttribute('aria-label', projectVisit.textContent + ' · ' + selected.title);
      } else {
        projectVisit.removeAttribute('href');
        projectVisit.removeAttribute('aria-label');
      }
      for (var offset = -1; offset <= 2; offset++) {
        populateFace(frontFace(r + offset), wrapProject(r + offset));
      }
    }


    
    var RULER_SEG = 100;
    var RULER_TICKS_PER_SEG = 10;
    var RULER_TICK_SPACING = RULER_SEG / RULER_TICKS_PER_SEG;
    var RULER_BOW = 48;
    var RULER_W = 80;
    var RULER_PAD = 4;

    var rulerLeftCanvas = document.getElementById('ruler-left');
    var rulerRightCanvas = document.getElementById('ruler-right');
    var rulerLeftCtx = null;
    var rulerRightCtx = null;
    var rulerDPR = window.devicePixelRatio || 1;
    var rulerH = 0;

    function curveX(vy, h, bow) {
      var t = vy / h;
      return bow * 4 * t * (1 - t);
    }

    function setupRulerCanvases() {
      var vp = document.getElementById('cube-viewport');
      var vpRect = vp.getBoundingClientRect();
      var gap = 16;
      rulerH = vpRect.height;

      [rulerLeftCanvas, rulerRightCanvas].forEach(function(c) {
        c.style.width = RULER_W + 'px';
        c.style.height = rulerH + 'px';
        c.style.marginTop = (-rulerH / 2) + 'px';
        c.width = RULER_W * rulerDPR;
        c.height = rulerH * rulerDPR;
      });

      rulerLeftCanvas.style.left = (vpRect.left - gap - RULER_W) + 'px';
      rulerRightCanvas.style.left = (vpRect.right + gap) + 'px';

      rulerLeftCtx = rulerLeftCanvas.getContext('2d');
      rulerRightCtx = rulerRightCanvas.getContext('2d');
      rulerLeftCtx.setTransform(rulerDPR, 0, 0, rulerDPR, 0, 0);
      rulerRightCtx.setTransform(rulerDPR, 0, 0, rulerDPR, 0, 0);

      var cw = document.getElementById('counter-wrap');
      cw.style.left = (vpRect.right + gap + RULER_W + 12) + 'px';
      cw.style.top = '50%';
      cw.style.marginTop = '-1.2rem';
    }

    function drawRuler(ctx, w, h, side, angle) {
      ctx.clearRect(0, 0, w, h);

      var scrollPos = (angle / 90) * RULER_SEG;
      var margin = 20;
      var minTick = Math.floor((scrollPos - h / 2 - margin) / RULER_TICK_SPACING);
      var maxTick = Math.ceil((scrollPos + h / 2 + margin) / RULER_TICK_SPACING);

      ctx.lineWidth = 1;

      for (var i = minTick; i <= maxTick; i++) {
        var tickInSeg = ((i % RULER_TICKS_PER_SEG) + RULER_TICKS_PER_SEG) % RULER_TICKS_PER_SEG;
        var vy = h / 2 + i * RULER_TICK_SPACING - scrollPos;

        if (vy < -margin || vy > h + margin) continue;

        var tickLen, alpha;
        if (tickInSeg === 0) { tickLen = 16; alpha = 0.55; }
        else if (tickInSeg === 5) { tickLen = 10; alpha = 0.3; }
        else { tickLen = 6; alpha = 0.12; }

        var bowDisp = curveX(Math.max(0, Math.min(h, vy)), h, RULER_BOW);

        var edgeFade = 1;
        if (vy < 50) edgeFade = vy / 50;
        else if (vy > h - 50) edgeFade = (h - vy) / 50;
        edgeFade = Math.max(0, Math.min(1, edgeFade));

        ctx.strokeStyle = 'rgba(255,255,255,' + (alpha * edgeFade) + ')';
        ctx.beginPath();
        if (side === 'left') {
          var sx = (w - RULER_PAD) - bowDisp;
          ctx.moveTo(sx, vy);
          ctx.lineTo(sx - tickLen, vy);
        } else {
          var sx = RULER_PAD + bowDisp;
          ctx.moveTo(sx, vy);
          ctx.lineTo(sx + tickLen, vy);
        }
        ctx.stroke();
      }

      
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var py = 0; py <= h; py += 2) {
        var bd = curveX(py, h, RULER_BOW);
        var x = (side === 'left') ? (w - RULER_PAD) - bd : RULER_PAD + bd;
        if (py === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }

    function layoutRulers() {
      setupRulerCanvases();
    }

    function updateRulers(angle) {
      if (!rulerLeftCtx || !rulerRightCtx) return;
      drawRuler(rulerLeftCtx, RULER_W, rulerH, 'left', angle);
      drawRuler(rulerRightCtx, RULER_W, rulerH, 'right', angle);
    }


    
    var NUM_H = 2.4 * parseFloat(getComputedStyle(document.documentElement).fontSize); 
    var counterStrip = document.getElementById('counter-strip');

    function buildCounter() {
      var html = '';
      for (var i = 0; i < TOTAL; i++) {
        var num = String(i + 1).padStart(2, '0');
        html += '<div class="counter-num"><span class="dim">/</span> ' + num + '</div>';
      }
      // Repeat the first number at the seam so the counter never rolls into empty space.
      counterStrip.innerHTML = html;
      const duplicate = counterStrip.firstElementChild.cloneNode(true);
      duplicate.setAttribute('aria-hidden', 'true');
      counterStrip.append(duplicate);
      
      var firstNum = counterStrip.querySelector('.counter-num');
      if (firstNum) NUM_H = firstNum.getBoundingClientRect().height;
    }

    function updateCounter(angle) {
      
      var frac = angle / 90;
      
      var wrapped = ((frac % TOTAL) + TOTAL) % TOTAL;
      counterStrip.style.transform = 'translateY(' + (-wrapped * NUM_H) + 'px)';
    }


    
    var rawAngle = 0;       
    var displayAngle = 0;   
    var rotStep = 0;        
    var snapTimer = null;
    var isSnapping = false;
    var snapTween = null;
    var snapProxy = { a: 0 };
    var introTl = null;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderFrame = 0;
    function requestRender() {
      if (!renderFrame) renderFrame = requestAnimationFrame(render);
    }

    function snapToNearest() {
      var nearest = Math.round(rawAngle / 90) * 90;
      if (reduceMotion || Math.abs(rawAngle - nearest) < 0.5) {
        rawAngle = nearest;
        requestRender();
        return;
      }
      isSnapping = true;
      snapProxy.a = rawAngle;
      snapTween = gsap.to(snapProxy, {
        a: nearest,
        duration: 0.5,
        ease: 'power3.out',
        onUpdate: function() { rawAngle = snapProxy.a; requestRender(); },
        onComplete: function() { rawAngle = nearest; isSnapping = false; }
      });
    }

    function cancelSnap() {
      if (isSnapping && snapTween) {
        snapTween.kill();
        isSnapping = false;
      }
      if (snapTimer) clearTimeout(snapTimer);
    }

    
    const projectDirectory = document.getElementById('project-directory');

    // Projects without public URLs can still be viewed from the directory.
    projectDirectory.querySelectorAll('[data-project-id]').forEach(entry => {
      const index = PROJECTS.findIndex(project => project.id === entry.dataset.projectId);
      if (index < 0) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = entry.textContent;
      button.setAttribute('aria-label', 'Ver na galeria · ' + entry.textContent);
      button.addEventListener('click', () => {
        cancelSnap();
        projectDirectory.hidePopover();
        displayAngle = rawAngle = -index * 90;
        requestRender();
      });
      entry.replaceWith(button);
    });

    function onCubeInput(type, handler, options) {
      document.addEventListener(type, event => {
        if (projectDirectory?.contains(event.target)) return;
        if (projectDirectory?.showPopover && projectDirectory.matches(':popover-open')) return;
        handler(event);
        if (rawAngle !== displayAngle) requestRender();
      }, options);
    }

    function onWheel(e) {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      cancelSnap();
      rawAngle += e.deltaY * 0.22;
      snapTimer = setTimeout(snapToNearest, 180);
    }
    onCubeInput('wheel', onWheel, { passive: false });

    
    var touchLastY = 0;
    onCubeInput('touchstart', function(e) {
      if (e.touches.length !== 1) {
        touchLastY = null;
        return;
      }
      dragged = false;
      touchLastY = e.touches[0].clientY;
      cancelSnap();
    }, { passive: true });
    onCubeInput('touchmove', function(e) {
      if (touchLastY === null || e.touches.length !== 1 || !e.cancelable) return;
      e.preventDefault();
      dragged = true;
      var y = e.touches[0].clientY;
      var delta = touchLastY - y;
      touchLastY = y;
      rawAngle += delta * 0.6;
    }, { passive: false });
    function finishTouch() {
      touchLastY = null;
      clearTimeout(snapTimer);
      snapTimer = setTimeout(snapToNearest, 120);
    }
    onCubeInput('touchend', finishTouch, { passive: true });
    onCubeInput('touchcancel', finishTouch, { passive: true });

    var isDragging = false;
    var dragLastY = 0;
    var dragStartY = 0;
    var dragged = false;
    // A swipe must never follow the link on the face beneath the pointer.
    cube.addEventListener('click', function(e) {
      if (dragged && e.detail > 0) e.preventDefault();
    });
    function stopDrag() {
      if (!isDragging) return;
      isDragging = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      snapTimer = setTimeout(snapToNearest, 120);
    }
    onCubeInput('mousedown', function(e) {
      if (e.button !== 0 || e.target.closest('a:not(.face-content), button')) return;
      dragged = false;
      dragStartY = e.clientY;
      isDragging = true;
      dragLastY = e.clientY;
      cancelSnap();
      document.body.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';
    });
    onCubeInput('mousemove', function(e) {
      if (!isDragging) return;
      if (!(e.buttons & 1)) { stopDrag(); return; }
      if (Math.abs(dragStartY - e.clientY) > 5) dragged = true;
      var delta = dragLastY - e.clientY;
      dragLastY = e.clientY;
      rawAngle += delta * 0.5;
    });
    document.addEventListener('mouseup', stopDrag);
    document.addEventListener('mouseleave', stopDrag);
    window.addEventListener('blur', stopDrag);

    
    onCubeInput('keydown', function(e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault(); cancelSnap();
        rawAngle = (Math.round(rawAngle / 90) + 1) * 90;
        snapToNearest();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault(); cancelSnap();
        rawAngle = (Math.round(rawAngle / 90) - 1) * 90;
        snapToNearest();
      }
    });


    
    function render() {
      renderFrame = 0;
      var lerp = reduceMotion ? 1 : isSnapping ? 0.07 : 0.035;
      displayAngle += (rawAngle - displayAngle) * lerp;

      
      if (Math.abs(rawAngle - displayAngle) < 0.05) displayAngle = rawAngle;

      setCubeAngle(displayAngle);

      
      var newStep = Math.round(-displayAngle / 90);
      if (newStep !== rotStep) {
        rotStep = newStep;
        syncFaces(rotStep);
      }

      updateRulers(displayAngle);
      updateCounter(displayAngle);

      if (displayAngle !== rawAngle) requestRender();
    }


    
    document.querySelectorAll('[data-chr]').forEach(function(el) {
      var text = el.dataset.chr;
      el.removeAttribute('data-chr');
      el.innerHTML = '';
      Array.from(text).forEach(function(ch, i) {
        if (ch === ' ') {
          el.insertAdjacentHTML('beforeend', '<span style="width:0.35em;display:inline-block">&nbsp;</span>');
          return;
        }
        var wrap = document.createElement('span');
        wrap.className = 'ch-wrap';
        wrap.style.setProperty('--i', i);
        var chHTML = window.getCharHTML ? window.getCharHTML(ch) : ch;
        wrap.innerHTML = '<span class="ch-top">' + chHTML + '</span><span class="ch-bot">' + chHTML + '</span>';
        el.appendChild(wrap);
      });
    });


    
    const fromIndexTransition = setupHomeLink('work');
    const galleryNavigation = document.querySelectorAll('#back-btn, #project-visit, .directory-trigger, .page-nav > a');
    gsap.set(galleryNavigation, { autoAlpha: 0 });

    function playIntro() {
      var overlay = document.getElementById('intro-overlay');
      var title = document.getElementById('page-title');
      var viewport = document.getElementById('cube-viewport');
      var rl = document.getElementById('ruler-left');
      var rr = document.getElementById('ruler-right');
      var cw = document.getElementById('counter-wrap');
      var hint = document.getElementById('scroll-hint');

      var fromIndex = fromIndexTransition;


      var tl = gsap.timeline();
      introTl = tl;

      if (fromIndex) {
        gsap.set(overlay, { opacity: 1 });
        gsap.set(title, { opacity: 1 });
        tl.to(overlay, { opacity: 0, duration: 0.8, ease: 'power2.out' }, 0.1);
      } else {
        gsap.set(overlay, { opacity: 1 });
        gsap.set(title, { opacity: 0 });
        tl.to(overlay, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 0);
        tl.to(title, { opacity: 1, duration: 0.8, ease: 'power2.out' }, 0.2);
      }

      var t0 = fromIndex ? 0.6 : 0.4;
      tl.to(viewport, { opacity: 1, duration: 1, ease: 'power2.out' }, t0);
      tl.to(galleryNavigation, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, t0 + 0.2);
      tl.to([rl, rr], { opacity: 1, duration: 0.8, ease: 'power2.out' }, t0 + 0.3);
      tl.to(cw, { opacity: 1, duration: 0.6, ease: 'power2.out' }, t0 + 0.4);
      tl.set(hint, { display: 'none' });

      
      var chevron = document.getElementById('scroll-chevron');
      tl.to(chevron, { opacity: 1, duration: 0.6, ease: 'power2.out' }, t0 + 0.5);
      if (!reduceMotion) gsap.to(chevron, {
        y: 6, duration: 0.9, ease: 'power1.inOut', repeat: -1, yoyo: true, delay: t0 + 0.5
      });
      tl.to(chevron, { opacity: 0, duration: 0.8, ease: 'power2.in' }, t0 + 5);
      if (reduceMotion) tl.progress(1);
    }


    
    buildCounter();
    measureCube();
    syncFaces(0);
    requestRender();

    window.addEventListener('resize', measureCube);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(playIntro);
    } else {
      window.addEventListener('load', playIntro);
    }

    window.addEventListener('pageshow', function(e) {

      if (!e.persisted) return;
      var overlay = document.getElementById('intro-overlay');
      gsap.killTweensOf(overlay);
      gsap.set(['#page-title', ...galleryNavigation], { autoAlpha: 1 });
      gsap.set(overlay, { opacity: 0 });
      overlay.style.pointerEvents = 'none';
    });

    
    document.addEventListener('visibilitychange', function() {
      if (document.hidden) return;
      if (introTl && introTl.progress() < 1) introTl.progress(1);
      displayAngle = rawAngle;
      requestRender();
    });
