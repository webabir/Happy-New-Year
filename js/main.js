/* =========================================================
   Happy New Year 2027 — main.js
   jQuery + jQuery Ripples + AOS + Typed.js + Fireworks-js
   + canvas-confetti + Vanilla-Tilt + Swiper + Bootstrap
   ========================================================= */
(function ($) {
  'use strict';

  const NEW_YEAR = new Date(2027, 0, 1, 0, 0, 0); // local midnight, 1 Jan 2027
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const rand = (min, max) => Math.random() * (max - min) + min;
  const GOLD_COLORS = ['#ffd36e', '#f5a623', '#fff1c1', '#ff4ecd', '#7b5cff', '#ffffff'];

  const $win = $(window);
  const $hero = $('#home');
  let fireworks = null;
  let ripplesOn = false;
  let heroVisible = true;

  /* ------------------------------------------------------
     1. Night-sky + city skyline background, drawn on a canvas
        (a data-URI keeps WebGL ripples working even from file://)
  ------------------------------------------------------ */
  function buildSkyImage() {
    const W = 1920, H = 1200, HORIZON = Math.round(H * 0.7);
    const top = document.createElement('canvas');
    top.width = W; top.height = HORIZON;
    const t = top.getContext('2d');

    // sky gradient
    const sky = t.createLinearGradient(0, 0, 0, HORIZON);
    sky.addColorStop(0, '#02030f');
    sky.addColorStop(0.45, '#120c3f');
    sky.addColorStop(0.8, '#3b1460');
    sky.addColorStop(1, '#7a2a6e');
    t.fillStyle = sky; t.fillRect(0, 0, W, HORIZON);

    // nebula glows
    [[W * 0.25, HORIZON * 0.35, 420, 'rgba(123,92,255,.25)'],
     [W * 0.7, HORIZON * 0.55, 500, 'rgba(255,78,205,.18)']].forEach(([x, y, r, c]) => {
      const g = t.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c); g.addColorStop(1, 'transparent');
      t.fillStyle = g; t.fillRect(0, 0, W, HORIZON);
    });

    // stars
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * W, y = Math.random() * HORIZON * 0.85;
      const r = Math.random() < 0.08 ? rand(1.2, 2.2) : rand(0.3, 1.1);
      t.globalAlpha = rand(0.35, 1);
      t.fillStyle = Math.random() < 0.15 ? '#ffe9a8' : '#ffffff';
      t.beginPath(); t.arc(x, y, r, 0, Math.PI * 2); t.fill();
    }
    t.globalAlpha = 1;

    // moon
    const mx = W * 0.82, my = HORIZON * 0.22;
    const moonGlow = t.createRadialGradient(mx, my, 20, mx, my, 220);
    moonGlow.addColorStop(0, 'rgba(255,240,200,.45)'); moonGlow.addColorStop(1, 'transparent');
    t.fillStyle = moonGlow; t.fillRect(mx - 240, my - 240, 480, 480);
    t.fillStyle = '#fff6dc'; t.beginPath(); t.arc(mx, my, 55, 0, Math.PI * 2); t.fill();
    t.fillStyle = 'rgba(220,200,160,.35)';
    [[-15, -10, 10], [18, 12, 7], [5, 25, 5]].forEach(([dx, dy, r]) => {
      t.beginPath(); t.arc(mx + dx, my + dy, r, 0, Math.PI * 2); t.fill();
    });

    // city skyline
    let x = 0;
    while (x < W) {
      const bw = rand(40, 110);
      const bh = rand(60, 260) * (Math.abs(x - W / 2) < 300 ? 1.4 : 1);
      t.fillStyle = '#07051a';
      t.fillRect(x, HORIZON - bh, bw, bh);
      if (Math.random() < 0.18) t.fillRect(x + bw / 2 - 2, HORIZON - bh - rand(20, 60), 4, 60); // antenna
      for (let wy = HORIZON - bh + 10; wy < HORIZON - 8; wy += 14) {
        for (let wx = x + 6; wx < x + bw - 8; wx += 12) {
          if (Math.random() < 0.38) {
            t.fillStyle = Math.random() < 0.8 ? 'rgba(255,211,110,.85)' : 'rgba(255,140,220,.8)';
            t.fillRect(wx, wy, 5, 7);
          }
        }
      }
      x += bw + rand(0, 6);
    }

    // compose final with water reflection
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.drawImage(top, 0, 0);

    const water = ctx.createLinearGradient(0, HORIZON, 0, H);
    water.addColorStop(0, '#1b0f3d'); water.addColorStop(1, '#03040f');
    ctx.fillStyle = water; ctx.fillRect(0, HORIZON, W, H - HORIZON);

    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.translate(0, HORIZON * 2);
    ctx.scale(1, -1);
    ctx.drawImage(top, 0, 0);
    ctx.restore();

    const fade = ctx.createLinearGradient(0, HORIZON, 0, H);
    fade.addColorStop(0, 'rgba(6,10,30,0)'); fade.addColorStop(1, 'rgba(6,10,30,.95)');
    ctx.fillStyle = fade; ctx.fillRect(0, HORIZON, W, H - HORIZON);

    return c.toDataURL('image/jpeg', 0.9);
  }

  /* ------------------------------------------------------
     2. jQuery Ripples (water effect) on hero
  ------------------------------------------------------ */
  function initRipples() {
    $hero.css('background-image', 'url(' + buildSkyImage() + ')');
    if (!$.fn.ripples) return;
    try {
      $hero.ripples({ resolution: 512, dropRadius: 22, perturbance: 0.035, interactive: true });
      ripplesOn = true;

      // ambient raindrops
      setInterval(() => {
        if (!heroVisible) return;
        $hero.ripples('drop', rand(0, $hero.outerWidth()), rand($hero.outerHeight() * 0.55, $hero.outerHeight()), rand(15, 35), rand(0.03, 0.07));
      }, 1400);
    } catch (e) {
      console.warn('WebGL ripples not supported:', e);
    }
  }

  function heroSplash(count = 6) {
    if (!ripplesOn) return;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        $hero.ripples('drop', rand(0, $hero.outerWidth()), rand(0, $hero.outerHeight()), rand(30, 60), rand(0.08, 0.14));
      }, i * 120);
    }
  }

  /* ------------------------------------------------------
     3. Fireworks-js
  ------------------------------------------------------ */
  function initFireworks() {
    const FW = window.Fireworks && (window.Fireworks.Fireworks || window.Fireworks.default);
    if (!FW) return;
    fireworks = new FW(document.getElementById('fireworks'), {
      autoresize: true,
      opacity: 0.4,
      acceleration: 1.03,
      friction: 0.97,
      gravity: 1.4,
      particles: 70,
      traceLength: 3,
      traceSpeed: 10,
      explosion: 6,
      intensity: 12,
      flickering: 50,
      lineStyle: 'round',
      hue: { min: 0, max: 360 },
      delay: { min: 40, max: 80 },
      rocketsPoint: { min: 15, max: 85 },
      lineWidth: { explosion: { min: 1, max: 3 }, trace: { min: 1, max: 2 } },
      brightness: { min: 55, max: 85 },
      decay: { min: 0.015, max: 0.03 },
      mouse: { click: false, move: false, max: 1 },
      sound: { enabled: false }
    });
    fireworks.start();
  }

  /* ------------------------------------------------------
     4. Confetti celebration (throttled so spam-clicks never hang)
  ------------------------------------------------------ */
  let lastCelebrate = 0;
  let streamEnd = 0;
  let streamRunning = false;

  function celebrate() {
    const now = Date.now();
    if (now - lastCelebrate < 1200) return; // cooldown to prevent lag/hang
    lastCelebrate = now;

    heroSplash(4);
    if (fireworks && typeof fireworks.launch === 'function') fireworks.launch(3);
    if (typeof confetti !== 'function') return;

    confetti({
      particleCount: 85,
      spread: 100,
      startVelocity: 42,
      origin: { y: 0.6 },
      colors: GOLD_COLORS,
      shapes: ['circle', 'square', 'star'],
      disableForReducedMotion: true
    });

    // Single shared side-cannon stream (emits every ~110ms instead of every 16ms frame)
    streamEnd = now + 1800;
    if (!streamRunning) {
      streamRunning = true;
      let lastEmit = 0;
      (function frame(ts) {
        if (Date.now() >= streamEnd) {
          streamRunning = false;
          return;
        }
        if (ts - lastEmit >= 110) {
          lastEmit = ts;
          confetti({ particleCount: 4, angle: 60, spread: 65, origin: { x: 0, y: 0.8 }, colors: GOLD_COLORS, disableForReducedMotion: true });
          confetti({ particleCount: 4, angle: 120, spread: 65, origin: { x: 1, y: 0.8 }, colors: GOLD_COLORS, disableForReducedMotion: true });
        }
        requestAnimationFrame(frame);
      })(performance.now());
    }
  }

  /* ------------------------------------------------------
     5. Countdown
  ------------------------------------------------------ */
  function initCountdown() {
    const els = { d: $('#cdDays'), h: $('#cdHours'), m: $('#cdMins'), s: $('#cdSecs') };
    let celebrated = false;
    const pad = (n) => String(n).padStart(2, '0');
    const set = ($el, val) => {
      if ($el.text() !== val) {
        $el.text(val).removeClass('tick');
        void $el[0].offsetWidth; // restart animation
        $el.addClass('tick');
      }
    };

    function tick() {
      const diff = NEW_YEAR - new Date();
      if (diff <= 0) {
        if (!celebrated) {
          celebrated = true;
          $('#countdown').addClass('d-none');
          $('#celebrateMsg').removeClass('d-none');
          celebrate();
        }
        return;
      }
      set(els.d, pad(Math.floor(diff / 864e5)));
      set(els.h, pad(Math.floor((diff / 36e5) % 24)));
      set(els.m, pad(Math.floor((diff / 6e4) % 60)));
      set(els.s, pad(Math.floor((diff / 1e3) % 60)));
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ------------------------------------------------------
     6. Scroll effects (hero, 2026 BLAST -> 2027, nav, progress)
  ------------------------------------------------------ */
  function initScrollEffects() {
    const $nav = $('#mainNav');
    const $progress = $('#scrollProgress');
    const $top = $('#backToTop');
    const heroContent = document.getElementById('heroContent');

    const popSection = document.getElementById('popSection');
    const popSticky = document.getElementById('popSticky');
    const popStage = document.getElementById('popStage');
    const popFlash = document.getElementById('popFlash');
    const popShock = document.getElementById('popShock');
    const oldYear = document.getElementById('oldYear');
    const oldInner = document.getElementById('oldInner');
    const oldDigits = oldInner ? Array.from(oldInner.querySelectorAll('span')) : [];
    const popQuote = document.getElementById('popQuote');
    const popHint = document.getElementById('popHint');
    const popHintText = document.getElementById('popHintText');

    // Blast trajectories for each digit of "2026"
    const blastDirs = [
      { x: -340, y: -220, r: -55 },
      { x: -130, y: -320, r: -28 },
      { x:  140, y: -300, r:  32 },
      { x:  350, y: -200, r:  58 }
    ];

    let isBurst = false;
    let ticking = false;

    function triggerBlast() {
      isBurst = true;
      popSticky.classList.add('burst');
      oldYear.classList.add('popped');
      oldInner.style.setProperty('--s', '0');

      oldDigits.forEach((span, idx) => {
        const d = blastDirs[idx] || { x: 0, y: -250, r: 30 };
        span.style.transform = `translate(${d.x}px, ${d.y}px) rotate(${d.r}deg) scale(1.65)`;
        span.style.opacity = '0';
      });

      // Replay flash + shockwave
      [popFlash, popShock].forEach((el) => {
        el.classList.remove('go');
        void el.offsetWidth;
        el.classList.add('go');
      });

      if (popHintText) popHintText.textContent = '2027 is here ✨';

      // Center blast confetti
      if (typeof confetti === 'function') {
        confetti({
          particleCount: 150,
          spread: 130,
          startVelocity: 55,
          origin: { x: 0.5, y: 0.48 },
          colors: GOLD_COLORS,
          shapes: ['star', 'circle', 'square']
        });
        setTimeout(() => {
          confetti({
            particleCount: 70,
            angle: 60,
            spread: 70,
            origin: { x: 0.15, y: 0.65 },
            colors: GOLD_COLORS
          });
          confetti({
            particleCount: 70,
            angle: 120,
            spread: 70,
            origin: { x: 0.85, y: 0.65 },
            colors: GOLD_COLORS
          });
        }, 180);
      }
    }

    function resetBlast() {
      isBurst = false;
      popSticky.classList.remove('burst');
      oldYear.classList.remove('popped');
      popFlash.classList.remove('go');
      popShock.classList.remove('go');
      oldDigits.forEach((span) => {
        span.style.transform = '';
        span.style.opacity = '';
      });
    }

    function update() {
      const y = window.scrollY;
      const vh = window.innerHeight;
      const docH = Math.max(1, document.documentElement.scrollHeight - vh);

      $progress.css('width', (y / docH) * 100 + '%');
      $nav.toggleClass('scrolled', y > 60);
      $top.toggleClass('show', y > vh);

      // Hero: zoom-in + fade while leaving
      const hp = clamp(y / $hero.outerHeight());
      heroContent.style.transform = `translateY(${hp * 120}px) scale(${1 + hp * 0.6})`;
      heroContent.style.opacity = 1 - hp * 1.3;

      // 2026 Balloon -> Shake -> BLAST -> 2027 section
      if (popSection) {
        const rect = popSection.getBoundingClientRect();
        const total = Math.max(1, popSection.offsetHeight - vh);
        const p = clamp(-rect.top / total);

        if (p < 0.55) {
          if (isBurst && p < 0.5) resetBlast();

          const inflate = clamp(p / 0.55);
          const scaleX = 1 + inflate * 1.05;
          const scaleY = 1 + inflate * 0.92;
          const shakeAmt = Math.pow(clamp((inflate - 0.12) / 0.88), 2) * 18;

          oldYear.style.transform = `scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
          oldYear.style.filter = `brightness(${(1 + inflate * 0.45).toFixed(2)}) saturate(${(1 + inflate * 0.55).toFixed(2)})`;
          oldInner.style.setProperty('--s', shakeAmt.toFixed(2));

          popStage.style.transform = '';
          popQuote.style.opacity = '0';
          popQuote.style.transform = 'translate(-50%, 40px)';
          popHint.style.opacity = '1';

          if (popHintText) {
            if (inflate < 0.35) popHintText.textContent = 'scroll to inflate 2026';
            else if (inflate < 0.8) popHintText.textContent = "keep scrolling… it's shaking!";
            else popHintText.textContent = 'almost ready to blast! 💥';
          }
        } else {
          if (!isBurst) triggerBlast();

          const q = clamp((p - 0.62) / 0.24);
          popStage.style.transform = `translateY(${(-q * 48).toFixed(1)}px)`;
          popQuote.style.opacity = q.toFixed(3);
          popQuote.style.transform = `translate(-50%, ${((1 - q) * 40).toFixed(1)}px)`;
          popHint.style.opacity = (1 - clamp((p - 0.7) / 0.16)).toFixed(3);
        }
      }

      ticking = false;
    }

    $win.on('scroll resize', () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    });
    update();

    $top.on('click', () => $('html, body').animate({ scrollTop: 0 }, 900));

    // pause heavy hero effects when it's off-screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        heroVisible = entry.isIntersecting;
        if (!fireworks) return;
        heroVisible ? fireworks.start() : fireworks.stop();
      }).observe($hero[0]);
    }
  }

  /* ------------------------------------------------------
     7. Ambient Starfield + Shooting Stars
  ------------------------------------------------------ */
  function initStarfield() {
    const canvas = document.getElementById('starfield');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, stars = [], shoots = [];

    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      stars = Array.from({ length: 130 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rand(0.5, 1.8),
        a: rand(0.2, 1),
        da: rand(0.005, 0.02) * (Math.random() < 0.5 ? 1 : -1),
        gold: Math.random() < 0.25
      }));
    }
    resize();
    window.addEventListener('resize', resize);

    function spawnShoot() {
      shoots.push({
        x: rand(W * 0.1, W * 0.9),
        y: rand(0, H * 0.35),
        vx: rand(8, 14) * (Math.random() < 0.5 ? 1 : -1),
        vy: rand(4, 8),
        life: 1
      });
    }
    setInterval(() => { if (!document.hidden && Math.random() < 0.65) spawnShoot(); }, 3500);

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (const s of stars) {
        s.a += s.da;
        if (s.a > 1 || s.a < 0.15) s.da *= -1;
        ctx.globalAlpha = clamp(s.a, 0.1, 1);
        ctx.fillStyle = s.gold ? '#ffe49e' : '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = shoots.length - 1; i >= 0; i--) {
        const sh = shoots[i];
        const grad = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * 8, sh.y - sh.vy * 8);
        grad.addColorStop(0, `rgba(255, 240, 190, ${sh.life})`);
        grad.addColorStop(1, 'rgba(255, 240, 190, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x - sh.vx * 8, sh.y - sh.vy * 8);
        ctx.stroke();
        sh.x += sh.vx;
        sh.y += sh.vy;
        sh.life -= 0.025;
        if (sh.life <= 0) shoots.splice(i, 1);
      }
      requestAnimationFrame(draw);
    }
    draw();
  }

  /* ------------------------------------------------------
     8. Falling Gold Dust Particles
  ------------------------------------------------------ */
  function initGoldDust() {
    const canvas = document.getElementById('goldDust');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, dust = [];

    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      dust = Array.from({ length: 42 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rand(0.8, 2.6),
        vy: rand(0.25, 0.75),
        vx: rand(-0.25, 0.25),
        a: rand(0.18, 0.65),
        phase: rand(0, Math.PI * 2)
      }));
    }
    resize();
    window.addEventListener('resize', resize);

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (const d of dust) {
        d.phase += 0.02;
        d.x += d.vx + Math.sin(d.phase) * 0.25;
        d.y += d.vy;
        if (d.y > H + 10) { d.y = -10; d.x = Math.random() * W; }
        if (d.x > W + 10) d.x = -10;
        if (d.x < -10) d.x = W + 10;

        ctx.globalAlpha = d.a * (0.65 + 0.35 * Math.sin(d.phase));
        ctx.fillStyle = '#ffd36e';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    }
    draw();
  }

  /* ------------------------------------------------------
     9. jQuery click-ripple on buttons
  ------------------------------------------------------ */
  function initClickRipple() {
    $(document).on('click', '.ripple-btn', function (e) {
      const $btn = $(this);
      const size = Math.max($btn.outerWidth(), $btn.outerHeight());
      const off = $btn.offset();
      $('<span class="ink"></span>')
        .css({ width: size, height: size, left: e.pageX - off.left - size / 2, top: e.pageY - off.top - size / 2 })
        .appendTo($btn);
      setTimeout(() => $btn.find('.ink').first().remove(), 700);
    });
  }

  /* ------------------------------------------------------
     10. Cursor sparkle trail (desktop only)
  ------------------------------------------------------ */
  function initSparkles() {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    let last = 0;
    $(document).on('mousemove', (e) => {
      const now = Date.now();
      if (now - last < 45) return;
      last = now;
      const $s = $('<span class="sparkle"></span>').css({ left: e.clientX - 4, top: e.clientY - 4 });
      $s[0].style.setProperty('--dx', rand(-30, 30) + 'px');
      $s[0].style.setProperty('--dy', rand(10, 40) + 'px');
      $s[0].style.background = GOLD_COLORS[Math.floor(Math.random() * 3)];
      $s.appendTo('body');
      setTimeout(() => $s.remove(), 900);
    });
  }

  /* ------------------------------------------------------
     11. Plugins: Typed, Tilt, Swiper, Bootstrap ScrollSpy
  ------------------------------------------------------ */
  function initPlugins() {
    if (window.Typed) {
      new Typed('#typed', {
        strings: [
          'New year, new dreams, new beginnings ✨',
          '365 fresh pages are waiting for your story 📖',
          'Let the sky light up with hope 🎆',
          'Cheers to love, laughter & success in 2027 🥂'
        ],
        typeSpeed: 45, backSpeed: 22, backDelay: 1800, startDelay: 800, loop: true
      });
    }

    if (window.VanillaTilt) {
      VanillaTilt.init(document.querySelectorAll('[data-tilt]'), {
        max: 12, speed: 500, perspective: 1000, glare: true, 'max-glare': 0.25, scale: 1.03
      });
    }

    if (window.Swiper) {
      new Swiper('.quoteSwiper', {
        effect: 'coverflow',
        grabCursor: true,
        centeredSlides: true,
        slidesPerView: 'auto',
        rewind: true,
        autoplay: { delay: 3800, disableOnInteraction: false },
        coverflowEffect: { rotate: 25, stretch: 0, depth: 160, modifier: 1, slideShadows: false },
        pagination: { el: '.swiper-pagination', clickable: true }
      });
    }

    if (window.bootstrap) {
      new bootstrap.ScrollSpy(document.body, { target: '#mainNav', rootMargin: '0px 0px -40%' });
      // close mobile menu after clicking a link
      $('#navMenu .nav-link').on('click', () => {
        const menu = document.getElementById('navMenu');
        if (menu.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(menu).hide();
      });
    }

    $('#celebrateBtn').on('click', celebrate);
  }

  /* ------------------------------------------------------
     Boot
  ------------------------------------------------------ */
  $(function () {
    initStarfield();
    initGoldDust();
    initRipples();
    initFireworks();
    initCountdown();
    initScrollEffects();
    initClickRipple();
    initSparkles();
    initPlugins();
  });

  let started = false;
  function hidePreloader() {
    if (started) return;
    started = true;
    $('#preloader').addClass('hide');
    if (window.AOS) {
      AOS.init({ duration: 1000, easing: 'ease-out-cubic', offset: 80, once: false, mirror: false });
    }
    setTimeout(() => { if (typeof confetti === 'function') confetti({ particleCount: 120, spread: 100, origin: { y: 0.4 }, colors: GOLD_COLORS }); }, 900);
  }
  $win.on('load', () => setTimeout(hidePreloader, 500));
  setTimeout(hidePreloader, 4000); // safety net
})(jQuery);
