/* NOVATECH — cinematic interaction system
   Vanilla JS only: IntersectionObserver + rAF + custom logic (no libs).
*/

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

/* Year */
$('#year').textContent = new Date().getFullYear();

/* Intro: Mouse Parallax + Logo Assemble */
(() => {
  const logo = $('#logo3d');
  const layer1 = $('#parallaxLayer1');
  const layer2 = $('#parallaxLayer2');

  // Assemble intro in 3D
  let t = 0;
  const enter = () => {
    t += 1;
    const z = Math.max(0, 120 - t);
    logo.style.transform = `translateZ(${z}px) rotateX(${(120 - z) / 6}deg)`;
    if (z > 0) requestAnimationFrame(enter);
  };
  requestAnimationFrame(enter);

  // Mouse parallax
  window.addEventListener('mousemove', (e) => {
    const x = (e.clientX / innerWidth - 0.5);
    const y = (e.clientY / innerHeight - 0.5);
    logo.style.transform = `translateZ(30px) rotateX(${y * -8}deg) rotateY(${x * 12}deg)`;
    layer1.style.transform = `translate(${x * -20}px, ${y * -20}px)`;
    layer2.style.transform = `translate(${x * 24}px, ${y * 24}px)`;
  }, { passive: true });
})();

/* Manifesto: Scroll-pinned text transformations */
(() => {
  const lines = $$('.m-line');
  const mObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const el = entry.target;
      const type = el.dataset.anim;
      if (entry.isIntersecting) {
        if (type === 'split-rotate') {
          el.animate([{ letterSpacing: '8px', transform: 'rotateX(40deg)' }, { letterSpacing: '0', transform: 'rotateX(0)' }], { duration: 800, fill: 'forwards', easing: 'cubic-bezier(.2,.9,.2,1)' });
        } else if (type === 'scale-flicker') {
          el.animate([{ transform: 'scale(.94)', filter: 'brightness(.6)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 700, fill: 'forwards' });
        } else if (type === 'glitch-slice') {
          el.animate([{ transform: 'translateX(-8px)' }, { transform: 'translateX(0)' }], { duration: 600, fill: 'forwards' });
        } else if (type === 'write-laser') {
          const len = el.textContent.length;
          el.style.backgroundSize = '100% 2px';
          el.animate([{ backgroundSize: `0% 2px` }, { backgroundSize: `100% 2px` }], { duration: 900, fill: 'forwards' });
        }
        mObs.unobserve(el);
      }
    });
  }, { threshold: 0.3 });
  lines.forEach((l) => {
    if (l.dataset.anim === 'glitch-slice') l.setAttribute('data-text', l.textContent);
    mObs.observe(l);
  });
})();

/* Services: counters on view */
(() => {
  const counters = $$('[data-counter]');
  const o = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        const el = e.target;
        const target = +el.dataset.counter;
        let cur = 0;
        const t0 = performance.now();
        const dur = 900 + Math.random() * 600;

        const tick = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          cur = Math.floor(target * (1 - Math.pow(1 - p, 3)));
          el.textContent = cur.toLocaleString();
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        o.unobserve(el);
      }
    });
  }, { threshold: 0.4 });
  counters.forEach((c) => o.observe(c));
})();

/* Team: cursor tilt cards */
(() => {
  const cards = $$('.tilt-card');
  cards.forEach((card) => {
    let rID;
    const onMove = (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(rID);
      rID = requestAnimationFrame(() => {
        card.style.transform = `rotateX(${y * -8}deg) rotateY(${x * 12}deg) translateZ(0)`;
      });
    };
    const reset = () => card.animate([{ transform: card.style.transform }, { transform: 'rotateX(0) rotateY(0)' }], { duration: 300, fill: 'forwards' });
    card.addEventListener('mousemove', onMove);
    card.addEventListener('mouseleave', reset);
  });
})();

/* VERTICAL → HORIZONTAL SCROLL (Pinned Section) */
(() => {
  const track = $('#hTrack');
  const spacer = $('#hSpacer');
  const prog = $('#hProg');
  const pct = $('#hPct');
  const cards = $$('.h-card');
  const section = $('#journey');

  // Compute horizontal width
  const computeWidth = () => {
    const gap = 32;
    let total = 0;
    cards.forEach((c, i) => {
      total += c.getBoundingClientRect().width + gap;
    });
    return total + 120;
  };

  let contentWidth = computeWidth();
  let maxShift = Math.max(0, contentWidth - innerWidth);
  let yStart = 0, yEnd = 0;

  const onResize = () => {
    contentWidth = computeWidth();
    maxShift = Math.max(0, contentWidth - innerWidth);
    // define scroll range (spacer height controls scroll)
    yStart = section.offsetTop;
    yEnd = yStart + spacer.getBoundingClientRect().height - innerHeight;
  };
  onResize();
  addEventListener('resize', onResize);

  let currentX = 0, targetX = 0;
  const loop = () => {
    const y = scrollY;
    const p = Math.min(1, Math.max(0, (y - yStart) / (yEnd - yStart)));
    targetX = -maxShift * p;

    currentX += (targetX - currentX) * 0.08;
    track.style.transform = `translate3d(${currentX}px,0,0)`;

    // background subtle hue shift
    const hue = Math.floor(200 + 80 * p);
    section.style.background = `linear-gradient(180deg, rgba(10,15,24,1) 0%, rgba(${hue},120,255,0.05) 100%)`;

    // progress
    prog.style.width = `${Math.floor(p * 100)}%`;
    pct.textContent = `${Math.floor(p * 100)}%`;

    // micro-3D on cards by position
    cards.forEach((c) => {
      const rect = c.getBoundingClientRect();
      const centerOffset = (rect.left + rect.width / 2) - innerWidth / 2;
      const rot = -centerOffset / innerWidth * 12;
      const scale = 1 + (Math.max(-200, Math.min(200, -Math.abs(centerOffset))) / 2000);
      c.style.transform = `rotateZ(${rot}deg) scale(${scale})`;
      c.style.filter = `drop-shadow(0 8px 24px rgba(56,189,248,${0.35 * (1 - Math.abs(centerOffset) / (innerWidth / 2))}))`;
    });

    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // Card hovers (scale & glow)
  cards.forEach((c) => {
    c.addEventListener('mouseenter', () => {
      c.style.transition = 'transform .2s ease, filter .2s ease';
      c.style.transform += ' scale(1.02)';
      c.style.filter = 'drop-shadow(0 18px 60px rgba(139,92,246,.35))';
    });
    c.addEventListener('mouseleave', () => {
      c.style.transition = 'transform .3s ease, filter .3s ease';
    });
  });
})();

/* Tech Stack: tooltip follow */
(() => {
  const tip = $('#tip');
  const sats = $$('.sat');
  sats.forEach((s) => {
    s.addEventListener('mousemove', (e) => {
      tip.textContent = s.dataset.tip;
      tip.style.left = `${e.clientX}px`;
      tip.style.top = `${e.clientY - 12}px`;
      tip.style.opacity = 1;
    });
    s.addEventListener('mouseleave', () => tip.style.opacity = 0);
  });
})();

/* Why NovaTech metrics animate on view */
(() => {
  const metrics = $$('[data-metric]');
  const io = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      if (e.isIntersecting) {
        const el = e.target;
        const target = +el.dataset.metric;
        let cur = 0; const t0 = performance.now(); const dur = 1000;
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          cur = Math.floor(target * (p * (2 - p))); // easeOutQuad
          el.textContent = cur.toLocaleString();
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        io.unobserve(el);
      }
    });
  }, { threshold: 0.4 });
  metrics.forEach((m) => io.observe(m));
})();

/* Reviews reel + LocalStorage form */
(() => {
  const LS = 'novatech_reviews';
  const reel = $('#reel');
  const save = (arr) => localStorage.setItem(LS, JSON.stringify(arr));
  const load = () => { try { return JSON.parse(localStorage.getItem(LS)) || [] } catch { return [] } };

  const card = (r) => {
    const stars = '★'.repeat(+r.stars) + '☆'.repeat(5 - +r.stars);
    return `<div class="reel-card">
      <div class="flex items-center justify-between mb-2">
        <div class="font-semibold">${r.name}</div>
        <div class="text-xs text-nv-dim">${r.project || '—'}</div>
      </div>
      <div class="text-yellow-300 mb-2">${stars}</div>
      <p class="text-sm text-nv-dim">${r.msg}</p>
    </div>`;
  };

  const render = () => {
    const data = load().slice(-20).reverse();
    reel.innerHTML = data.map(card).join('');
  };
  render();

  // horizontal cinematic drift
  let rx = 0;
  const drift = () => {
    rx -= 0.4;
    reel.style.transform = `translateX(${rx}px)`;
    // loop
    if (reel.scrollWidth + rx < innerWidth) rx = 0;
    requestAnimationFrame(drift);
  };
  requestAnimationFrame(drift);

  // form
  $('#revForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const item = {
      name: $('#rName').value.trim() || 'Anonymous',
      stars: $('#rStars').value,
      project: $('#rProj').value.trim(),
      msg: $('#rMsg').value.trim() || '—',
      ts: Date.now()
    };
    const arr = load(); arr.push(item); save(arr);
    $('#rNote').classList.remove('hidden');
    render();
    e.target.reset();
    setTimeout(() => $('#rNote').classList.add('hidden'), 2000);
  });
})();

/* Contact form success + energy ripple already handled via CSS */
(() => {
  $('#contactForm').addEventListener('submit', (e) => {
    e.preventDefault();
    // fake send
    $('#cSent').classList.remove('hidden');
    setTimeout(() => $('#cSent').classList.add('hidden'), 2200);
    e.target.reset();
  });
})();

/* Simple sticky nav opacity change on scroll */
(() => {
  const header = document.querySelector('header nav > div');
  const onScroll = () => {
    const y = scrollY;
    header.style.backgroundColor = `rgba(255,255,255,${Math.min(0.04 + y / 1200, 0.10)})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
})();

/* Accessibility: focus outline visible on Tab */
(() => {
  let tabbed = false;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !tabbed) { document.body.classList.add('outline'); tabbed = true; }
  }, { once: true });
})();
