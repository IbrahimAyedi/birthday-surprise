/* ─────────────────────────────────────────────────────────────
   Cinematic Birthday QR Experience — script.js
   Slideshow → "Alors…" bridge → original text scenes → card reveal
───────────────────────────────────────────────────────────── */

'use strict';

// ═══════════════════════════════════════════════════════════════
// SLIDESHOW DATA
// Replace the src values with your actual image paths.
// ═══════════════════════════════════════════════════════════════

const SLIDES = [
  {
    src: './image/photo1.jpg',
    caption: 'Joyeux anniversaire',
  },
  {
    src: './image/photo2.jpg',
    caption: 'Quelques instants méritent d\'être gardés',
  },
  {
    src: './image/photo3.jpg',
    caption: 'Des souvenirs simples, mais précieux',
  },
  {
    src: './image/photo4.jpg',
    caption: 'Et certaines attentions se choisissent avec soin',
  },
  {
    src: './image/photo5.jpg',
    caption: 'Alors, cette surprise est pour toi',
  },
];

// ═══════════════════════════════════════════════════════════════
// TIMING  (ms — adjust freely)
// ═══════════════════════════════════════════════════════════════

const S = {
  PHOTO_HOLD:      3000,   // how long each photo stays visible
  CAPTION_DELAY:    600,   // wait after photo fades in before showing caption
  CAPTION_FADE_OUT: 700,   // caption fade-out before photo changes
  CROSSFADE:       1400,   // photo crossfade duration (match CSS)
  VEIL_FADE:       1400,   // veil to black duration
  VEIL_HOLD:        800,   // hold in black before "Alors…"
};

// Original text-scene timing (kept identical)
const T = {
  FADE_IN:  1600,
  READ:     2800,
  FADE_OUT: 1100,
  GAP:       300,
  BETWEEN:   600,
};

const START = {
  FADE_OUT: 1100,
  MUSIC_VOLUME: 0.28,
};

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════

const sleep = ms => new Promise(r => setTimeout(r, ms));
const raf   = ()  => new Promise(r => requestAnimationFrame(r));

function hasImageExtension(path) {
  return /\.(jpg|jpeg|png|webp)$/i.test(path);
}

function testImage(url) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(url);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function resolveSlideSource(basePath) {
  if (!hasImageExtension(basePath)) {
    return null;
  }

  return testImage(basePath);
}

// ═══════════════════════════════════════════════════════════════
// SLIDESHOW
// ═══════════════════════════════════════════════════════════════

async function runSlideshow() {
  const slideA      = document.getElementById('slide-a');
  const slideB      = document.getElementById('slide-b');
  const captionEl   = document.getElementById('caption-text');
  const dots        = document.querySelectorAll('#slide-dots .dot');
  const slideshow   = document.getElementById('slideshow');

  // We swap between two layers: "current" and "next"
  let layers   = [slideA, slideB];
  let active   = 0;  // index into layers[]

  // Resolve valid image URLs first so local file paths/extensions always work.
  const preparedSlides = [];
  for (const slide of SLIDES) {
    const src = await resolveSlideSource(slide.src);
    if (src) {
      preparedSlides.push({ ...slide, src });
    }
  }

  if (preparedSlides.length === 0) {
    console.error('No slideshow images could be loaded.');
    return;
  }

  // Preload all resolved images silently.
  preparedSlides.forEach(s => {
    const img = new Image();
    img.src = s.src;
  });

  for (let i = 0; i < preparedSlides.length; i++) {
    const slide   = preparedSlides[i];
    const curr    = layers[active];
    const prev    = layers[1 - active];

    // ── Set up incoming layer ──────────────────────────────────
    // Apply the photo to the incoming layer.
    curr.style.backgroundImage = `url("${slide.src}")`;
    curr.classList.remove('active', 'leaving');
    curr.style.animation = 'none';
    curr.style.removeProperty('opacity');

    // The old bug was here: an inline opacity: 0 kept the layer invisible
    // even after adding .active. We only reset animation now.
    void curr.offsetWidth;

    // ── Activate incoming layer (crossfade + ken-burns) ────────
    curr.classList.add('active');

    // Fade out the previous layer
    if (i > 0) {
      prev.classList.remove('active');
      prev.classList.add('leaving');
    }

    // Update progress dot
    dots.forEach((d, di) => d.classList.toggle('active', di === i));

    // ── Show caption after photo settles ──────────────────────
    await sleep(S.CAPTION_DELAY);
    captionEl.textContent = slide.caption;
    captionEl.classList.remove('fade-out');
    await raf();
    captionEl.classList.add('visible');

    // ── Hold for viewing ───────────────────────────────────────
    await sleep(S.PHOTO_HOLD);

    // ── Fade caption out before transitioning ─────────────────
    captionEl.classList.add('fade-out');
    captionEl.classList.remove('visible');
    await sleep(S.CAPTION_FADE_OUT);
    captionEl.textContent = '';
    captionEl.classList.remove('fade-out');

    // Swap active layer index
    active = 1 - active;
  }

  // ── Fade slideshow to black ────────────────────────────────
  await fadeToBlack();

  // ── Hide slideshow DOM ─────────────────────────────────────
  slideshow.classList.add('hidden');
}

// ═══════════════════════════════════════════════════════════════
// VEIL  (full-screen black transitions)
// ═══════════════════════════════════════════════════════════════

async function fadeToBlack() {
  const veil = document.getElementById('veil');
  veil.classList.remove('hidden');
  await raf();
  veil.classList.add('opaque');
  await sleep(S.VEIL_FADE + 100);
}

async function fadeFromBlack() {
  const veil = document.getElementById('veil');
  veil.classList.remove('opaque');
  await sleep(S.VEIL_FADE + 100);
  veil.classList.add('hidden');
}

// ═══════════════════════════════════════════════════════════════
// BRIDGE  "Alors…"
// ═══════════════════════════════════════════════════════════════

async function runBridge() {
  const stage   = document.getElementById('stage');
  const lineA   = document.getElementById('line-a');
  const lineB   = document.getElementById('line-b');

  // Reveal the text stage (still behind the opaque veil)
  stage.classList.remove('hidden');
  lineA.textContent = '';
  lineB.textContent = '';

  // Fade in from black
  await sleep(S.VEIL_HOLD);
  await fadeFromBlack();

  // Show "Alors…" alone, as a cinematic pause
  lineB.textContent = '';
  lineA.className   = 'line serif-display italic';
  lineA.textContent = 'Alors…';
  await raf();
  lineA.classList.add('visible');

  await sleep(T.FADE_IN + T.READ * 0.9);

  // Fade out
  lineA.classList.add('fade-out');
  await sleep(T.FADE_OUT);
  lineA.classList.remove('visible', 'fade-out');
  lineA.textContent = '';

  await sleep(T.BETWEEN);
}

// ═══════════════════════════════════════════════════════════════
// ORIGINAL TEXT SCENES  (identical to previous version)
// ═══════════════════════════════════════════════════════════════

async function showLine(el, text, classes = '', keepVisible = false) {
  el.className   = 'line ' + classes;
  el.textContent = text;
  el.style.opacity = '';
  await sleep(30);
  el.classList.add('visible');
  await sleep(T.FADE_IN + T.READ);
  if (!keepVisible) {
    el.classList.add('fade-out');
    await sleep(T.FADE_OUT);
    el.classList.remove('visible', 'fade-out');
    el.textContent = '';
  }
}

async function showPair(textA, classesA, textB, classesB) {
  const lineA = document.getElementById('line-a');
  const lineB = document.getElementById('line-b');

  lineA.className   = 'line ' + classesA;
  lineA.textContent = textA;
  lineB.className   = 'line ' + classesB;
  lineB.textContent = '';

  await sleep(30);
  lineA.classList.add('visible');
  await sleep(T.GAP + T.FADE_IN * 0.6);
  lineB.classList.add('visible');
  await sleep(T.FADE_IN * 0.4 + T.READ);

  lineA.classList.add('fade-out');
  lineB.classList.add('fade-out');
  await sleep(T.FADE_OUT);

  lineA.classList.remove('visible', 'fade-out');
  lineB.classList.remove('visible', 'fade-out');
  lineA.textContent = '';
  lineB.textContent = '';
}

async function scene_text1() {
  const lineA = document.getElementById('line-a');
  const lineB = document.getElementById('line-b');
  lineB.textContent = '';
  await showLine(lineA, 'Cette année…', 'serif-display');
  await sleep(T.BETWEEN);
}

async function scene_text2() {
  await showPair(
    'un petit détail peut tout changer',
    'serif-display',
    'Mais certaines choses…',
    'serif-body'
  );
  await sleep(T.BETWEEN);
}

async function scene_text3() {
  const lineA = document.getElementById('line-a');
  const lineB = document.getElementById('line-b');
  await showLine(lineA, 'ne peuvent pas être choisies à ta place', 'serif-display italic');
  await sleep(T.BETWEEN);
}

async function scene_reveal() {
  const stage    = document.getElementById('stage');
  const cardWrap = document.getElementById('card-wrap');
  const card     = document.getElementById('card');
  const sig      = document.getElementById('signature');
  const footer   = document.getElementById('footer');

  // Fade out text stage
  stage.style.transition = 'opacity 1.2s ease';
  stage.style.opacity    = '0';
  await sleep(1300);
  stage.style.display = 'none';

  // Card reveal (unchanged logic)
  cardWrap.classList.remove('hidden');
  await sleep(60);
  cardWrap.classList.add('visible');

  await sleep(200);
  card.classList.add('enter');

  await sleep(1400);
  sig.style.transition = 'opacity 1.4s cubic-bezier(0.25,0.1,0.25,1) 0s, transform 1.4s cubic-bezier(0.16,1,0.3,1) 0s';
  sig.classList.add('enter');

  await sleep(2000);
  footer.classList.remove('hidden');
  await sleep(80);
  footer.classList.add('visible');
}

// ═══════════════════════════════════════════════════════════════
// AMBIENT PARTICLES  (unchanged)
// ═══════════════════════════════════════════════════════════════

function initParticles() {
  const canvas = document.getElementById('particles');
  const ctx    = canvas.getContext('2d');
  let W, H, motes;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function createMotes(n) {
    return Array.from({ length: n }, () => ({
      x:     Math.random() * W,
      y:     Math.random() * H,
      r:     Math.random() * 1.2 + 0.3,
      vx:   (Math.random() - 0.5) * 0.12,
      vy:  -(Math.random() * 0.08 + 0.03),
      a:     Math.random() * 0.18 + 0.04,
      life:  Math.random(),
      speed: Math.random() * 0.003 + 0.001,
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const m of motes) {
      m.life += m.speed;
      const breathe = Math.sin(m.life * Math.PI * 2) * 0.5 + 0.5;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(201, 169, 110, ${m.a * breathe})`;
      ctx.fill();
      m.x += m.vx;
      m.y += m.vy;
      if (m.y < -4)   m.y = H + 4;
      if (m.x < -4)   m.x = W + 4;
      if (m.x > W+4)  m.x = -4;
    }
    requestAnimationFrame(draw);
  }

  resize();
  motes = createMotes(28);
  window.addEventListener('resize', () => { resize(); motes = createMotes(28); });
  draw();
}

// ═══════════════════════════════════════════════════════════════
// MAIN SEQUENCE
// ═══════════════════════════════════════════════════════════════

async function run() {
  // 1. Slideshow (5 photos with captions)
  await runSlideshow();

  // 2. Bridge: fade to black → "Alors…" → continue
  await runBridge();

  // 3. Original cinematic text scenes
  await scene_text1();
  await scene_text2();
  await scene_text3();

  // 4. Final gift card reveal
  await scene_reveal();
}

function initStartScreen() {
  const startScreen = document.getElementById('start-screen');
  const startButton = document.getElementById('start-button');
  const music = document.getElementById('bg-music');

  let started = false;

  async function beginExperience() {
    if (started) return;
    started = true;

    startButton.disabled = true;

    // Music must begin from the click gesture to satisfy mobile autoplay rules.
    if (music) {
      music.volume = START.MUSIC_VOLUME;
      try {
        await music.play();
      } catch (error) {
        console.warn('Background music could not start automatically.', error);
      }
    }

    startScreen.classList.add('is-exiting');
    await sleep(START.FADE_OUT);
    startScreen.classList.add('hidden');

    await run();
  }

  startButton.addEventListener('click', beginExperience, { once: true });
}

function boot() {
  initParticles();
  initStartScreen();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
