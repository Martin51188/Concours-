// Pépite TOEIC — outils : texte, dates, hasard, sauvegarde, voix, sons, vibrations, confettis.

/* ---------- texte ---------- */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
/** Texte du contenu → HTML sûr (seul **gras** est reconnu, \n → saut de ligne). */
export const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?![*\w])/g, '$1<em>$2</em>').replace(/\n/g, '<br>');
/** Comme fmt, mais le trou « _____ » devient un emplacement visuel (ou le mot choisi). */
export function fmtGap(s, fill, ok) {
  const n = (String(s ?? '').match(/_{3,}/g) || []).length;
  const parts = fill == null ? [] : String(fill).split(' / ');
  let k = 0;
  return fmt(s).replace(/_{3,}/g, () => {
    const f = fill == null ? null : n > 1 && parts.length === n ? parts[k] : k === 0 ? String(fill) : null;
    k++;
    return f == null ? '<span class="gap"></span>' : `<span class="gap-fill ${ok ? 'ok' : 'ko'}">${esc(f)}</span>`;
  });
}
/** Phrase complète (pour la lecture à voix haute) : les trous remplis, les indices entre parenthèses retirés. */
export function fillGaps(s, fill) {
  const n = (String(s ?? '').match(/_{3,}/g) || []).length;
  const parts = String(fill ?? '').split(' / ');
  let k = 0;
  return plain(s).replace(/_{3,}(\s*\([^)]*\))?/g, () => { const f = n > 1 && parts.length === n ? parts[k] : k === 0 ? String(fill) : ''; k++; return f; });
}
export const plain = (s) => String(s ?? '').replace(/\*+/g, '');

/* ---------- dates (jour local du téléphone) ---------- */
const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dayNum = (key = dayKey()) => {
  const [y, m, d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 864e5);
};
export const keyOf = (num) => {
  const d = new Date(num * 864e5);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};
export const frDate = (d = new Date()) =>
  d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

/* ---------- hasard ---------- */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, r = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
export const hash = (s) => {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
/** Mélange les options d'une question en gardant la bonne réponse. */
export function shuffleOptions(options, answer, r = Math.random) {
  const idx = shuffle(options.map((_, i) => i), r);
  return { options: idx.map((i) => options[i]), answer: idx.indexOf(answer) };
}

/* ---------- sauvegarde ---------- */
const KEY = 'pepite-toeic-v1';
export const DEFAULT_SETTINGS = {
  goal: 20, rate: 0.9, accent: 'mix', sound: true, haptics: true, examDate: '', name: '',
  theme: 'light', size: 'm', calm: false, joker: true, loud: true, toeic: false,
};
function blankState() {
  return {
    v: 1, created: dayKey(), xp: 0,
    days: {},        // 'AAAA-MM-JJ' → { n, ok, xp, fiche }
    topics: {},      // thème de grammaire → { n, ok, last: [1,0,…] }
    sections: {},    // p2…p7, vocab → { n, ok, last: [] }
    seen: {},        // id de question → horodatage
    mistakes: {},    // id → { box, n, t }
    cards: {},       // carte de vocabulaire → { box, due }
    read: {},        // fiche de cours lue → horodatage
    fiche: { date: null, topic: null, step: 0, done: false, count: 0, words: [] },
    best: { chrono: 0, combo: 0 },
    exams: [],
    badges: {},
    fixed: 0,
    history: [],     // séances terminées { d, t, k, ok, n }
    grades: [],      // notes sur 20 { d, k, v }
    favs: {},        // questions gardées → horodatage
    memo: {},        // notes perso par fiche
    prof: {},        // QCM du prof : n° → 1/0 (dernière réponse)
    games: {},       // records des jeux
    settings: { ...DEFAULT_SETTINGS },
  };
}
export const store = {
  s: blankState(),
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        this.s = { ...blankState(), ...saved, settings: { ...DEFAULT_SETTINGS, ...(saved.settings || {}) } };
      }
    } catch { /* stockage indisponible : on garde l'état vide */ }
    try { navigator.storage?.persist?.(); } catch { /* facultatif */ }
    return this.s;
  },
  save() {
    clearTimeout(this._t);
    this._t = setTimeout(() => this.saveNow(), 150);
  },
  saveNow() {
    try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* plein ou bloqué */ }
  },
  reset() { this.s = blankState(); this.saveNow(); },
  export() { return btoa(unescape(encodeURIComponent(JSON.stringify(this.s)))); },
  import(code) {
    const data = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!data || typeof data !== 'object' || !data.days) throw new Error('code invalide');
    this.s = { ...blankState(), ...data, settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) } };
    this.saveNow();
  },
  get set() { return this.s.settings; },
  day(key = dayKey()) {
    return (this.s.days[key] ||= { n: 0, ok: 0, xp: 0, fiche: false });
  },
};

/* ---------- voix (synthèse vocale de l'iPhone) ---------- */
const NOVELTY = /bad news|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|bahh|albert|grandma|grandpa|eddy|flo\b|reed|rocko|sandy|shelley|junior|ralph|kathy|princess|hysterical|deranged/i;
const FEMALE = /samantha|karen|moira|tessa|fiona|victoria|allison|ava|susan|zoe|nicky|martha|serena|kate|stephanie|catherine|veena|female|aria|jenny|emma|libby|sonia|natasha|clara|michelle|amy|joanna|salli|kimberly|ivy|kendra|olivia|sara|hazel|zira|isha|google uk english female|google us english/i;
const MALE = /daniel|alex\b|fred|\btom\b|aaron|arthur|gordon|\blee\b|oliver|rishi|evan|nathan|male|guy|ryan|thomas|brian|matthew|joey|justin|russell|eric|george|james|william|david|mark|google uk english male/i;
const ACCENTS = { W: 'en-US', M: 'en-GB', W2: 'en-AU', M2: 'en-US' };

export const tts = {
  ok: 'speechSynthesis' in window,
  voices: [],
  map: {},
  token: 0,
  speaking: false,
  init() {
    if (!this.ok) return;
    const load = () => {
      this.voices = speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang) && !NOVELTY.test(v.name));
      this.map = {};
    };
    load();
    speechSynthesis.addEventListener?.('voiceschanged', load);
  },
  score(v, gender, lang) {
    let s = 0;
    if (/enhanced|premium|neural|natural|siri/i.test(v.name)) s += 4;
    if (v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase()) s += 3;
    else if (lang === 'en-AU' && /en-(au|nz|ie|za)/i.test(v.lang)) s += 2;
    if (gender === 'f' && FEMALE.test(v.name)) s += 3;
    if (gender === 'm' && MALE.test(v.name)) s += 3;
    if (gender === 'f' && MALE.test(v.name)) s -= 4;
    if (gender === 'm' && FEMALE.test(v.name)) s -= 4;
    if (v.localService) s += 1;
    return s;
  },
  voiceFor(spk = 'N') {
    if (this.map[spk + store.set.accent]) return this.map[spk + store.set.accent];
    const gender = spk.startsWith('W') ? 'f' : spk.startsWith('M') ? 'm' : 'f';
    const acc = store.set.accent;
    const lang = acc === 'us' ? 'en-US' : acc === 'uk' ? 'en-GB' : (ACCENTS[spk] || 'en-US');
    const used = new Set(Object.values(this.map).map((x) => x.voice?.name));
    const ranked = [...this.voices].sort((a, b) =>
      (this.score(b, gender, lang) - (used.has(b.name) ? 2 : 0)) - (this.score(a, gender, lang) - (used.has(a.name) ? 2 : 0)));
    const voice = ranked[0] || null;
    const isGendered = voice && (gender === 'f' ? FEMALE.test(voice.name) : MALE.test(voice.name));
    // Sans voix d'homme installée, on grave la voix pour bien distinguer les personnes.
    const pitch = isGendered ? 1 : gender === 'm' ? 0.72 : spk.endsWith('2') ? 1.18 : 1.05;
    return (this.map[spk + acc] = { voice, pitch });
  },
  /** Lit une suite de répliques [{s, text, pause}] ; renvoie une promesse (true si lu jusqu'au bout). */
  speak(lines, { rate, onLine } = {}) {
    if (!this.ok) return Promise.resolve(false);
    this.stop();
    setAudioSession();
    try { speechSynthesis.resume(); } catch { /* iOS peut rester en pause */ }
    const token = ++this.token;
    this.speaking = true;
    return new Promise((resolve) => {
      let i = 0;
      const next = () => {
        if (token !== this.token) return resolve(false);
        if (i >= lines.length) { this.speaking = false; return resolve(true); }
        const l = lines[i++];
        onLine?.(i - 1);
        const u = new SpeechSynthesisUtterance(l.text);
        const v = this.voiceFor(l.s || 'W');
        if (v.voice) { u.voice = v.voice; u.lang = v.voice.lang; } else u.lang = 'en-US';
        u.pitch = v.pitch;
        u.rate = rate ?? store.set.rate;
        let done = false;
        const go = () => { if (done) return; done = true; setTimeout(next, l.pause ?? 380); };
        u.onend = go;
        u.onerror = go;
        this.current = u; // garde une référence (sinon Safari peut perdre l'événement onend)
        speechSynthesis.speak(u);
      };
      next();
    });
  },
  say(text, spk = 'W', opts) { return this.speak([{ s: spk, text }], opts); },
  stop() {
    this.token++;
    this.speaking = false;
    if (this.ok) speechSynthesis.cancel();
  },
};

/* ---------- sons ---------- */
let ac;
function audio() {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== 'running') ac.resume().catch(() => {}); // « suspended » ou « interrupted » (iOS)
    return ac;
  } catch { return null; }
}
/** iPhone : par défaut, le mode silencieux coupe les sons et les voix des applis web.
 *  En session « lecture », ils passent quand même (comme une vidéo). */
export function setAudioSession() {
  try { if (navigator.audioSession) navigator.audioSession.type = store.set.loud ? 'playback' : 'auto'; } catch { /* non pris en charge */ }
}
let unlocked = false, silentUrl = null;
function silentWav() {
  const n = 1600, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
  const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
/** À appeler à chaque toucher : réveille le son (Web Audio + voix) dans un geste de l'utilisateur. */
export function unlockAudio() {
  setAudioSession();
  if (store.set.sound) audio();
  if (unlocked) return;
  unlocked = true;
  try { // amorce la synthèse vocale (iOS exige un premier appel pendant un geste)
    if ('speechSynthesis' in window && !speechSynthesis.speaking) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
  } catch { /* rien */ }
  try { // anciens iOS sans navigator.audioSession : un son HTML muet bascule la page en mode « lecture »
    if (!navigator.audioSession && store.set.loud) { silentUrl ||= silentWav(); const a = new Audio(silentUrl); a.setAttribute('playsinline', ''); a.play().catch(() => {}); }
  } catch { /* rien */ }
}
function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}
export const sfx = {
  ok() { if (!store.set.sound) return; tone(784, 0, 0.13); tone(1175, 0.08, 0.22); },
  ko() { if (!store.set.sound) return; tone(196, 0, 0.2, 'triangle', 0.16); tone(147, 0.11, 0.28, 'triangle', 0.14); },
  win() { if (!store.set.sound) return; [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.3, 'sine', 0.1)); },
  tick() { if (!store.set.sound) return; tone(1400, 0, 0.05, 'square', 0.03); },
};

/* ---------- vibrations (iOS 18+ : astuce de l'interrupteur natif) ---------- */
export function haptic(times = 1) {
  if (!store.set.haptics) return;
  try {
    if (navigator.vibrate) { navigator.vibrate(times > 1 ? [30, 60, 30] : 25); return; }
    for (let k = 0; k < times; k++) {
      setTimeout(() => {
        const label = document.createElement('label');
        label.ariaHidden = 'true';
        label.style.display = 'none';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('switch', '');
        label.appendChild(input);
        document.head.appendChild(label);
        label.click();
        label.remove();
      }, k * 120);
    }
  } catch { /* pas de vibration disponible */ }
}

/* ---------- confettis ---------- */
export function confetti(amount = 140) {
  const cv = document.getElementById('confetti');
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colors = ['#2E55E6', '#F5B82E', '#16935A', '#E9A81B', '#14949C', '#C2417E', '#6A4BD6', '#FF8A3D'];
  const parts = Array.from({ length: amount }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 80,
    y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 13,
    vy: -Math.random() * 13 - 4,
    r: Math.random() * 6 + 4,
    rot: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.4,
    c: colors[Math.floor(Math.random() * colors.length)],
    shape: Math.random() < 0.3 ? 'c' : 'r',
  }));
  const t0 = performance.now();
  const frame = (t) => {
    const el = t - t0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - el / 2600);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      if (p.shape === 'c') { ctx.beginPath(); ctx.arc(0, 0, p.r / 2, 0, 7); ctx.fill(); }
      else ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      ctx.restore();
    }
    if (el < 2600) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(frame);
}

/* ---------- toasts ---------- */
// Une bulle à la fois : les suivantes attendent leur tour.
const queue = [];
let busy = false;
export function toast(text, emoji = '✨', ms = 2600) {
  queue.push([text, emoji, ms]);
  if (!busy) nextToast();
}
function nextToast() {
  const root = document.getElementById('toasts');
  const item = queue.shift();
  if (!root || !item) { busy = false; return; }
  busy = true;
  const [text, emoji, ms] = item;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="e">${emoji}</span><span>${esc(text)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => { el.remove(); nextToast(); }, 320);
  }, ms);
}
