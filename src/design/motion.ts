/* Global motion settings (§5.1). [EDITABLE]
   House style: slow, weighty, long gentle endings, no bounce. Plays once. Nothing loops. */

/** Multiplies every duration and stagger: 1.3 is 30% slower, 0.8 is faster. */
export const SPEED = 1;

export const effects = {
  colourHandOff: true,
  depthExit: true,
  photoParallax: true,
  smoothScroll: true,
  headerAutoHide: true,
};

export const ease = {
  reveal: "power3.out",
  settle: "power2.out",
  curtain: "power4.out",
  draw: "power2.inOut",
};

const s = (n: number) => n * SPEED;

export const duration = {
  reveal: s(1.25),
  word: s(1.3),
  curtain: s(1.4),
  settle: s(2),
  draw: s(1.4),
  count: s(2.8),
  pushIn: s(9),
};

export const stagger = {
  words: s(0.075),
  items: s(0.12),
  strokes: s(0.16),
};

export const distance = {
  /** px */
  blockRise: 28,
  /** em */
  wordRise: 0.4,
  /** fraction of the photo's height, each way */
  parallax: 0.07,
  /** fraction of the screen height */
  depthLift: 0.04,
};

export const trigger = {
  block: "top 88%",
  word: "top 86%",
};

export const lenis = {
  /** How long the page keeps gliding after a mouse-wheel turn, in seconds. Was 1.25 (felt floaty on
      desktop); 0.8 decided 26 Nov. Phones scroll natively and ignore this. */
  duration: 0.8,
  easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  anchors: true,
};

/** Scroll scene lengths, in multiples of the screen height. */
export const scene = {
  drawing: 4.2,
  /** The office descent: 243 frames over this many screens of scroll (~95 frames per screen). */
  descent: 2.6,
};

/** The Statement section (homepage 1b): the sentence lights up word by word as it is read. */
export const statementWords = {
  /** How dim an unread word is (0–1). Kept well above zero so the sentence is always legible. */
  unlit: 0.22,
  /** Where the lighting starts and ends, as ScrollTrigger positions of the sentence. */
  start: "top 82%",
  end: "bottom 52%",
  /** Smoothing of the scrub, in seconds. */
  smooth: 0.6,
};

/** Intro timing in seconds; keep in step with --intro-* in tokens.css. */
export const intro = {
  hold: 2.35,
  open: 1.2,
  /** Screen 1's entrance waits for the curtains to be half open. */
  heroOffset: 0.35,
  minDelay: 0.15,
  /** The safety timer that shows everything if motion never starts. */
  safetyMs: 8000,
};

/** The frame player (src/motion/hero-walk*.ts). The office walk that used it was removed on
    8 Dec 2026; the player stays for the coming, shorter 3D frame animation. Its loader should
    wait on `openingReady` (src/motion/opening-ready.ts) so screen 1's film arrives first. (§16, web/hero/README.md; how it loads: src/motion/hero-walk-loader.ts). */
export const walk = {
  /** Eased glide toward the scroll position, as a time constant in ms. The picture and the overlays
      (give-way, room labels, lines, end card) all follow this one glided position. */
  glideMs: 60,
  /** Downloads in flight. The background fill keeps a few going; frames needed right now get extra
      "urgent" slots on top, so they never queue behind the fill. A handful in flight already fills
      the line; more only make the urgent ones wait. */
  fetch: { background: { desktop: 6, phone: 4 }, urgent: 4 },
  /** Attempts per frame before it is left for a few seconds. */
  retries: 3,
  /** Decodes running at once (each is a full frame; more than this starves the scroll). */
  decodeConcurrency: { desktop: 3, phone: 2 },
  /** Decoded frames kept at most (about 8 MB each). Phones and low-memory devices keep fewer, so
      the tab is never killed for memory. */
  decodedBudget: { desktop: 28, phone: 16, lowMemory: 10 },
  /** A frame that isn't ready yet is shown as a cross-fade of the nearest ready frames on either
      side, if they are at most this many positions apart; farther apart, the nearer one is shown. */
  blendGap: 16,
  /** Without smooth scroll (touch, keyboard, scrollbar), how far ahead a moving scroll is
      predicted, in seconds. The frames on the way there are loaded first. */
  lookaheadS: 0.35,
  /** Pixel ratio cap for the canvas. The canvas is also never larger than the frames themselves. */
  maxDpr: 2,
  /** Load frames when the walk is this close to the screen; farther away, downloads pause and
      decoded frames are released (the canvas keeps its last picture). */
  nearMargin: "100% 0px",
};

/** The office descent (5b) on the same player. Its frames start loading as soon as screen 1's film
    is ready, while the visitor reads the sections above (a lower section that loads only when near
    arrives late: see docs/PROGRESS.md, "Approaches that failed"). Released once far past it. */
export const descentPlayer = {
  /** IntersectionObserver margin: active from 20 screens before the section to 2 screens after it. */
  activeMargin: "200% 0px 2000% 0px",
  /** 0 = never blend: every picture is one whole frame, like video. 15 Dec: with 1 (blend true
      neighbours) the canvas showed two frames mixed for almost every scroll position (469 of 481
      samples), which read as a faded, ghosted image while moving, worse since the frames were halved. */
  blendGap: 0,
  /** Where, as progress through the scroll (0–1), the line over the render starts to rise in, and
      the products button after it (13 Dec). Each takes about 0.07 of the scroll. */
  lineAt: 0.55,
  ctaAt: 0.7,
};
