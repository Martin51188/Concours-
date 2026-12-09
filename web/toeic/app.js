// Pépite TOEIC — l'appli (écrans, quiz, fiche du jour, cartes mémoire, écoute).
import {
  esc, fmt, fmtGap, fillGaps, plain, dayKey, dayNum, keyOf, frDate, rng, shuffle, hash, shuffleOptions,
  store, tts, sfx, haptic, confetti, toast, unlockAudio, setAudioSession,
} from './lib.js';
import * as TEMPS from './temps.js';
import * as OUTILS from './outils.js';

/* =========================================================================
   Référentiel
   ========================================================================= */
const TOPICS = [
  ['present', 'Présent simple vs continu', 'Temps & verbes', '🕐'],
  ['preterit-perfect', 'Prétérit vs present perfect', 'Temps & verbes', '⏳'],
  ['future', 'Le futur', 'Temps & verbes', '🚀'],
  ['passive', 'La voix passive', 'Temps & verbes', '🔄'],
  ['conditionals', 'Les conditionnels', 'Temps & verbes', '🔀'],
  ['modals', 'Les modaux', 'Temps & verbes', '🎛️'],
  ['gerund-infinitive', 'Gérondif ou infinitif ?', 'Formes des mots', '🧩'],
  ['word-forms', 'Nature des mots', 'Formes des mots', '🧬'],
  ['adj-adv', 'Adjectif ou adverbe ?', 'Formes des mots', '🎯'],
  ['comparatives', 'Comparatifs & superlatifs', 'Formes des mots', '📊'],
  ['participles', 'Participes', 'Formes des mots', '✂️'],
  ['agreement', 'Accord sujet-verbe', 'Formes des mots', '🤝'],
  ['prep-time', 'Prépositions de temps', 'Mots grammaticaux', '📅'],
  ['prep-place', 'Prépositions de lieu', 'Mots grammaticaux', '📍'],
  ['prep-collocations', 'Verbe + préposition', 'Mots grammaticaux', '🔗'],
  ['conjunctions', 'Conjonctions & connecteurs', 'Mots grammaticaux', '🌉'],
  ['relatives', 'Pronoms relatifs', 'Mots grammaticaux', '👉'],
  ['pronouns', 'Pronoms', 'Mots grammaticaux', '🙋'],
  ['quantifiers', 'Quantifieurs', 'Déterminants & structures', '🔢'],
  ['articles', 'Articles', 'Déterminants & structures', '🅰️'],
  ['correlatives', 'Corrélatives & inversion', 'Déterminants & structures', '⚖️'],
  ['so-such', 'so, such, too, enough', 'Déterminants & structures', '📏'],
  ['causatives', 'Causatifs', 'Déterminants & structures', '🛠️'],
  ['confusables', 'Mots qui se ressemblent', 'Déterminants & structures', '👯'],
].map(([id, title, group, emoji]) => ({ id, title, group, emoji }));
const GROUPS = ['Mots grammaticaux', 'Formes des mots', 'Temps & verbes', 'Déterminants & structures'];
// Ordre des fiches du jour : on commence par les « mots grammaticaux » (le QCM raté).
const FICHE_ORDER = ['conjunctions', 'prep-time', 'pronouns', 'word-forms', 'relatives', 'quantifiers',
  'prep-place', 'preterit-perfect', 'adj-adv', 'prep-collocations', 'articles', 'passive', 'comparatives',
  'gerund-infinitive', 'present', 'future', 'conditionals', 'modals', 'correlatives', 'so-such',
  'agreement', 'participles', 'causatives', 'confusables'];
const SECTION = {
  p2: 'Part 2 · Question-réponse', p3: 'Part 3 · Conversation', p4: 'Part 4 · Exposé',
  p5: 'Part 5 · Phrase à trou', p6: 'Part 6 · Texte à trous', p7: 'Part 7 · Lecture', vocab: 'Vocabulaire',
  temps: 'Les temps',
};
const LEVELS = [[0, 'Débutant', '🥚'], [150, 'Apprenti', '🐣'], [400, 'Bronze', '🥉'], [800, 'Argent', '🥈'],
  [1400, 'Or', '🥇'], [2200, 'Platine', '💠'], [3300, 'Diamant', '💎'], [4800, 'Maître', '🏆'], [6800, 'Légende TOEIC', '👑']];
const INTERVALS = [0, 1, 3, 7, 14, 30];
const OK_TITLES = ['Bien joué !', 'Excellent !', 'Parfait !', 'Yes !', 'Trop fort !', 'Nickel !', 'Carrément !'];
const KO_TITLES = ['Pas tout à fait…', 'Presque !', 'Oups !', 'Raté, mais retiens ça :'];
const LEVEL_TAG = { 1: ['Facile', 'green'], 2: ['Moyen', 'gold'], 3: ['Difficile', 'red'] };

/* =========================================================================
   Icônes
   ========================================================================= */
const sv = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra} aria-hidden="true">${d}</svg>`;
const I = {
  home: sv('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  book: sv('<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>'),
  target: sv('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>'),
  cards: sv('<rect x="3" y="7" width="13" height="14" rx="2.5"/><path d="M8 3h10.5A2.5 2.5 0 0 1 21 5.5V16"/>'),
  user: sv('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6.5 8-6.5s8 2.5 8 6.5"/>'),
  chev: sv('<path d="m9 6 6 6-6 6"/>', 'class="chev"'),
  back: sv('<path d="m15 5-7 7 7 7"/>'),
  close: sv('<path d="M6 6l12 12M18 6 6 18"/>'),
  play: sv('<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>'),
  stop: sv('<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none"/>'),
  speaker: sv('<path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),
  flame: sv('<path d="M12 2.5c.8 3.6 6 5.6 6 11.5a6 6 0 0 1-12 0c0-3 1.7-5 3-6.2.1 2 1 3.2 2.2 3.2-.3-3.8-.6-6 .8-8.5z" fill="currentColor" stroke="none"/>'),
  share: sv('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 11H5.5v10h13V11H17"/>', 'class="share-ic"'),
  check: sv('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  video: sv('<rect x="2.5" y="5.5" width="19" height="13" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>'),
  doc: sv('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
  search: sv('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
};
const NUGGET = (cls = '', w = 20) => `<svg class="${cls}" width="${w}" height="${w}" viewBox="0 0 64 64" aria-hidden="true">
<path d="M32 31 14 30 24 16Z" fill="#FFF3B0"/><path d="M32 31 24 16 42 13Z" fill="#FFE27A"/><path d="M32 31 42 13 54 26Z" fill="#FFC93C"/>
<path d="M32 31 54 26 50 44Z" fill="#F59E0B"/><path d="M32 31 50 44 32 52Z" fill="#D97706"/><path d="M32 31 32 52 16 46Z" fill="#E8A317"/>
<path d="M32 31 16 46 14 30Z" fill="#FBBF24"/><path d="M24 19.5l1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4 3-1.4z" fill="#fff"/></svg>`;

/* =========================================================================
   Données
   ========================================================================= */
const D = {
  lessons: [], lessonById: {}, p5: [], p5ById: {}, p6: [], p7: [], p2: [], p3: [], p4: [], byId: {},
  themes: [], words: [], wordById: {}, fauxAmis: [], phrasal: [], irregular: [],
};
const FILES = ['lessons-a', 'lessons-b', 'lessons-c', 'lessons-d', 'p5-a', 'p5-b', 'p5-c', 'p5-d',
  'reading', 'listening', 'vocab', 'extras'];
async function loadData() {
  const res = await Promise.allSettled(FILES.map((f) =>
    fetch(`data/${f}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))));
  const get = (f) => { const r = res[FILES.indexOf(f)]; return r.status === 'fulfilled' ? r.value : null; };
  for (const f of ['lessons-a', 'lessons-b', 'lessons-c', 'lessons-d']) D.lessons.push(...(get(f) || []));
  for (const f of ['p5-a', 'p5-b', 'p5-c', 'p5-d']) D.p5.push(...(get(f) || []));
  const reading = get('reading') || {};
  const listening = get('listening') || {};
  const vocab = get('vocab') || {};
  const extras = get('extras') || {};
  D.p6 = reading.part6 || []; D.p7 = reading.part7 || [];
  D.p2 = listening.part2 || []; D.p3 = listening.part3 || []; D.p4 = listening.part4 || [];
  D.themes = vocab.themes || []; D.words = vocab.words || [];
  D.fauxAmis = extras.fauxAmis || []; D.phrasal = extras.phrasal || []; D.irregular = extras.irregular || [];
  for (const l of D.lessons) D.lessonById[l.id] = l;
  for (const q of D.p5) D.p5ById[q.id] = q;
  for (const w of D.words) D.wordById[w.id] = w;
  for (const k of ['p6', 'p7', 'p2', 'p3', 'p4']) for (const x of D[k]) D.byId[x.id] = { part: k, x };
}
const topicOf = (id) => {
  const ti = TEMPS.topicInfo(id) || (String(id).includes(':') ? TEMPS.ficheInfo(id) : null);
  if (ti) return { id, group: 'Les temps', ...ti };
  const base = TOPICS.find((t) => t.id === id) || { id, title: id, group: '', emoji: '📘' };
  const l = D.lessonById[id];
  return l ? { ...base, long: l.title, emoji: l.emoji || base.emoji, summary: l.summary } : base;
};
/** Guillemets français qui ne restent jamais seuls en bout de ligne. */
const guil = (s) => `« ${esc(s)} »`;
/** Pour revoir une erreur de Part 6 : la phrase du texte qui contient le trou, complétée. */
function gapSentence(st) {
  const c = st.ctx;
  const parts = c.text.split(/(?<=[.!?])\s+|\n+/);
  const s = parts.find((x) => x.includes(`[${st.n}]`));
  if (!s || st.options[st.answer].length > 60) return '';
  return esc(s.replace(/(\[\d\])\s*\([^)]*\)/g, '$1')).replace(`[${st.n}]`, `<strong>${esc(st.options[st.answer])}</strong>`).replace(/\[\d\]/g, '…');
}

/* =========================================================================
   Statistiques, séries, niveaux, badges
   ========================================================================= */
const S = () => store.s;
function bump(map, key, ok) {
  const o = (map[key] ||= { n: 0, ok: 0, last: [] });
  o.n++; if (ok) o.ok++;
  o.last.push(ok ? 1 : 0);
  if (o.last.length > 30) o.last.shift();
}
const pct = (o) => (o && o.last?.length ? Math.round((100 * o.last.reduce((a, b) => a + b, 0)) / o.last.length) : null);
const totalN = () => Object.values(S().sections).reduce((a, o) => a + o.n, 0);

function record(step, ok) {
  const s = S(), d = store.day(), now = Date.now();
  const gain = ok ? 10 : 2;
  d.n++; if (ok) d.ok++; d.xp += gain; s.xp += gain;
  bump(s.sections, step.section, ok);
  if (step.topic) bump(s.topics, step.topic, ok);
  s.seen[step.id] = now;
  const m = s.mistakes[step.id];
  if (!ok) s.mistakes[step.id] = { box: 0, n: (m?.n || 0) + 1, t: now };
  else if (m) {
    m.box++; m.t = now;
    if (m.box >= 2) { delete s.mistakes[step.id]; s.fixed = (s.fixed || 0) + 1; }
  }
  checkDay();
  store.save();
  return gain;
}
function addXp(n) { S().xp += n; store.day().xp += n; store.save(); }

function streakInfo() {
  const days = S().days, today = dayNum();
  const valid = (n) => { const d = days[keyOf(n)]; return !!(d && (d.v || d.fiche)); };
  let n = valid(today) ? today : today - 1, count = 0;
  while (valid(n)) { count++; n--; }
  return { count, today: valid(today) };
}
function checkDay() {
  const d = store.day();
  if (!d.v && (d.fiche || d.n + (d.cards || 0) >= store.set.goal)) {
    d.v = true;
    const st = streakInfo();
    S().best.streak = Math.max(S().best.streak || 0, st.count);
    setTimeout(() => {
      toast(`Objectif du jour atteint ! Série : ${st.count} jour${st.count > 1 ? 's' : ''}`, '🔥', 3200);
      sfx.win();
    }, 600);
  }
}
function level(xp = S().xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
  const [min, name, emoji] = LEVELS[i];
  const next = LEVELS[i + 1];
  return { i, name, emoji, min, next: next?.[0], nextName: next?.[1], prog: next ? (xp - min) / (next[0] - min) : 1 };
}
function estimate() {
  const side = (keys) => {
    let n = 0, ok = 0;
    for (const k of keys) { const o = S().sections[k]; if (o) { n += o.last.length; ok += o.last.reduce((a, b) => a + b, 0); } }
    return { n, ok };
  };
  const conv = (x) => (x.n < 8 ? null : Math.max(5, Math.min(495, Math.round((15 + (480 * x.ok) / x.n) / 5) * 5)));
  const l = side(['p2', 'p3', 'p4']), r = side(['p5', 'p6', 'p7']);
  return { L: conv(l), R: conv(r), n: l.n + r.n };
}
const scoreFrom = (ok, n) => (n ? Math.max(5, Math.min(495, Math.round((15 + (480 * ok) / n) / 5) * 5)) : 5);
const mastered = () => Object.entries(S().cards).filter(([k, c]) => k.startsWith('w:') && c.box >= 3).length;
const listenN = () => ['p2', 'p3', 'p4'].reduce((a, k) => a + (S().sections[k]?.n || 0), 0);

const BADGES = [
  ['first', '🌱', 'Premier pas', '1re question', () => totalN() >= 1],
  ['fiche1', '📒', 'Première fiche', 'Fiche du jour finie', () => S().fiche.count >= 1],
  ['streak3', '🔥', 'En feu', '3 jours de suite', () => (S().best.streak || 0) >= 3],
  ['streak7', '⚡', 'Une semaine', '7 jours de suite', () => (S().best.streak || 0) >= 7],
  ['streak30', '🌋', 'Inarrêtable', '30 jours de suite', () => (S().best.streak || 0) >= 30],
  ['q100', '💯', 'Centurion', '100 questions', () => totalN() >= 100],
  ['q500', '🚀', 'Machine', '500 questions', () => totalN() >= 500],
  ['perfect', '🎯', 'Sans faute', '100 % sur 10+ questions', () => !!S().best.perfect],
  ['combo10', '🔗', 'Combo x10', '10 bonnes d\'affilée', () => (S().best.combo || 0) >= 10],
  ['lessons', '🎓', 'Studieux', 'Les 24 cours lus', () => Object.keys(S().read).length >= 24],
  ['words50', '🧠', 'Éléphant', '50 mots maîtrisés', () => mastered() >= 50],
  ['chrono10', '⏱️', 'Éclair', '10+ au défi chrono', () => (S().best.chrono || 0) >= 10],
  ['exam', '📝', 'Jour J', 'Un TOEIC blanc fini', () => S().exams.length >= 1],
  ['listen50', '🎧', 'Oreille d\'or', '50 questions d\'écoute', () => listenN() >= 50],
  ['fixer', '🩹', 'Réparateur', '10 erreurs corrigées', () => (S().fixed || 0) >= 10],
  ['owl', '🦉', 'Couche-tard', 'Réviser après 23 h', () => !!S().best.owl],
  ['bird', '🐦', 'Lève-tôt', 'Réviser avant 8 h', () => !!S().best.bird],
  ['level-or', '🥇', 'Niveau Or', '1 400 pépites', () => S().xp >= 1400],
];
function checkBadges() {
  let delay = 900;
  for (const [id, e, t, , test] of BADGES) {
    if (!S().badges[id] && test()) {
      S().badges[id] = dayKey();
      setTimeout(() => { toast(`Badge débloqué : ${t}`, e, 3400); haptic(2); }, delay);
      delay += 1200;
    }
  }
  store.save();
}

/* =========================================================================
   Fabrique des questions (« étapes »)
   ========================================================================= */
const stepP5 = (q) => ({ kind: 'p5', gap: true, id: q.id, section: 'p5', topic: q.topic, level: q.level,
  q: q.q, options: q.options, answer: q.answer, explain: q.explain });

function stepsP6(t) {
  return t.blanks.map((b) => ({ kind: 'p6', id: `${t.id}#${b.n}`, section: 'p6', n: b.n,
    q: `Que faut-il mettre dans le trou **[${b.n}]** ?`, options: b.options, answer: b.answer, explain: b.explain,
    ctx: { type: 'p6', key: t.id, title: t.title, docType: t.type, text: t.text, blanks: t.blanks } }));
}
function stepsP7(d) {
  return d.questions.map((qq, i) => ({ kind: 'p7', id: `${d.id}#${i}`, section: 'p7', qi: i, qn: d.questions.length,
    q: qq.q, options: qq.options, answer: qq.answer, explain: qq.explain,
    ctx: { type: 'p7', key: d.id, title: d.title, docType: d.type, text: d.text } }));
}
function stepP2(it) {
  const a = hash(it.id) % 2 ? 'W' : 'M', b = a === 'W' ? 'M' : 'W';
  const L = ['A', 'B', 'C'];
  const lines = [{ s: a, text: it.prompt, pause: 800 }];
  it.options.forEach((o, i) => { lines.push({ s: 'N', text: L[i], pause: 150 }, { s: b, text: o, pause: 650 }); });
  return { kind: 'p2', id: it.id, section: 'p2', letters: true, q: 'Écoute, puis choisis la meilleure réponse.',
    options: it.options, answer: it.answer, explain: it.explain,
    transcript: [{ s: a, t: it.prompt }, ...it.options.map((o, i) => ({ s: b, t: `(${L[i]}) ${o}` }))],
    ctx: { type: 'audio', key: it.id, title: 'Question – réponse', lines } };
}
function stepsTalk(c, part) {
  const lines = c.lines.map((l) => ({ s: l.s, text: l.t, pause: 450 }));
  return c.questions.map((qq, i) => ({ kind: 'p' + part, id: `${c.id}#${i}`, section: 'p' + part, qi: i, qn: c.questions.length,
    q: qq.q, options: qq.options, answer: qq.answer, explain: qq.explain, transcript: c.lines,
    ctx: { type: 'audio', key: c.id, title: c.title + (c.type ? ` · ${c.type}` : ''), lines } }));
}
function uniqueOpts(right, pool, n = 3) {
  const out = [right];
  for (const p of pool) {
    if (out.length > n) break;
    if (p && !out.some((o) => o.toLowerCase() === p.toLowerCase())) out.push(p);
  }
  return out;
}
function stepWord(w, r = Math.random) {
  const en2fr = r() < 0.65;
  const others = D.words.filter((x) => x.id !== w.id);
  const pool = [...shuffle(others.filter((x) => x.theme === w.theme), r), ...shuffle(others, r)];
  const opts = uniqueOpts(en2fr ? w.fr : w.en, pool.map((x) => (en2fr ? x.fr : x.en)));
  return { kind: 'vocab', id: 'w:' + w.id, section: 'vocab', sayQ: en2fr ? w.en : null, sayAfter: w.en,
    q: en2fr ? `Que veut dire « **${w.en}** » ?` : `Comment dit-on « **${w.fr}** » en anglais ?`,
    ...shuffleOptions(opts, 0, r),
    explain: `**${w.en}** (${w.pos}) = ${w.fr}\n« ${w.ex} »\n${w.exFr}` };
}
function stepFA(f, r = Math.random) {
  const opts = uniqueOpts(f.sens, [f.piege, ...shuffle(D.fauxAmis.filter((x) => x.en !== f.en), r).map((x) => x.sens)]);
  return { kind: 'vocab', id: 'fa:' + f.en, section: 'vocab', sayQ: f.en, sayAfter: f.en,
    q: `Faux ami ! « **${f.en}** » veut dire…`, ...shuffleOptions(opts, 0, r),
    explain: `Piège : ce n'est **pas** « ${f.piege} ». ${f.bon}\n« ${f.ex} »\n${f.exFr || ''}` };
}
function stepPV(p, r = Math.random) {
  const opts = uniqueOpts(p.fr, shuffle(D.phrasal.filter((x) => x.en !== p.en), r).map((x) => x.fr));
  return { kind: 'vocab', id: 'pv:' + p.en, section: 'vocab', sayQ: p.en, sayAfter: p.en,
    q: `« **${p.en}** » veut dire…`, ...shuffleOptions(opts, 0, r),
    explain: `**${p.en}** = ${p.fr}\n« ${p.ex} »\n${p.exFr || ''}` };
}
const regular = (b) => (/e$/.test(b) ? b + 'd' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ied' : b + 'ed');
function stepIrr(v, r = Math.random) {
  const [b, p, pp, fr] = v;
  const first = (x) => x.split('/')[0].trim();
  const P = first(p), PP = first(pp), R = regular(b);
  const right = `${p} – ${pp}`;
  const norm = (x) => x.replace(/\s+/g, '').toLowerCase();
  const opts = [right];
  for (const c of [`${PP} – ${P}`, `${R} – ${R}`, `${P} – ${R}`, `${R} – ${PP}`, `${b} – ${PP}`, `${P} – ${P}`, `${b} – ${b}`]) {
    if (opts.length >= 4) break;
    if (!opts.some((o) => norm(o) === norm(c))) opts.push(c);
  }
  return { kind: 'vocab', id: 'irr:' + b, section: 'vocab', sayQ: b, sayAfter: `${b}, ${P}, ${PP}`,
    q: `**${b}** (${fr}) → prétérit – participe passé ?`, ...shuffleOptions(opts, 0, r),
    explain: `**${b} – ${p} – ${pp}** : ${fr}` };
}
const RESOLVE = [];
function stepById(id) {
  if (D.p5ById[id]) return stepP5(D.p5ById[id]);
  for (const r of RESOLVE) { const st = r(id); if (st) return st; }
  if (id.startsWith('w:')) { const w = D.wordById[id.slice(2)]; return w ? stepWord(w) : null; }
  if (id.startsWith('fa:')) { const f = D.fauxAmis.find((x) => x.en === id.slice(3)); return f ? stepFA(f) : null; }
  if (id.startsWith('pv:')) { const p = D.phrasal.find((x) => x.en === id.slice(3)); return p ? stepPV(p) : null; }
  if (id.startsWith('irr:')) { const v = D.irregular.find((x) => x[0] === id.slice(4)); return v ? stepIrr(v) : null; }
  const [setId, sub] = id.split('#');
  const e = D.byId[setId];
  if (!e) return null;
  if (e.part === 'p2') return stepP2(e.x);
  const steps = e.part === 'p6' ? stepsP6(e.x) : e.part === 'p7' ? stepsP7(e.x) : stepsTalk(e.x, e.part[1]);
  return steps.find((s) => s.id === id) || null;
}

/* =========================================================================
   Composition des sessions
   ========================================================================= */
function leastSeen(items, n, idOf = (x) => x.id) {
  const seen = S().seen;
  return items.map((x) => [x, (seen[idOf(x)] || 0) + Math.random() * 1e6])
    .sort((a, b) => a[1] - b[1]).slice(0, n).map((x) => x[0]);
}
const firstQ = (x) => `${x.id}#${x.blanks ? x.blanks[0].n : 0}`;
function weakTopics(k = 2) {
  const tested = TOPICS.map((t) => [t.id, S().topics[t.id]]).filter(([, o]) => o && o.last.length >= 3)
    .sort((a, b) => pct(a[1]) - pct(b[1])).filter(([, o]) => pct(o) < 85).map(([id]) => id);
  const untested = FICHE_ORDER.filter((id) => !S().topics[id]);
  return [...tested, ...untested].slice(0, k);
}
function mistakeSteps(n) {
  return Object.entries(S().mistakes).sort((a, b) => a[1].box - b[1].box || a[1].t - b[1].t)
    .map(([id]) => stepById(id)).filter(Boolean).slice(0, n);
}
const SESS = {
  p5(topic) {
    if (topic) {
      const t = topicOf(topic);
      const qs = D.p5.filter((q) => q.topic === topic).sort((a, b) => a.level - b.level);
      return { title: `${t.emoji} ${t.title}`, steps: qs.map(stepP5) };
    }
    return { title: 'Part 5 · Phrases à trous', steps: leastSeen(D.p5, 10).map(stepP5) };
  },
  p6: () => ({ title: 'Part 6 · Textes à trous', steps: leastSeen(D.p6, 2, firstQ).flatMap(stepsP6) }),
  p7: () => ({ title: 'Part 7 · Lecture', steps: leastSeen(D.p7, 2, firstQ).flatMap(stepsP7) }),
  p2: () => ({ title: 'Part 2 · Question-réponse', steps: leastSeen(D.p2, 10).map(stepP2) }),
  p3: () => ({ title: 'Part 3 · Conversations', steps: leastSeen(D.p3, 2, firstQ).flatMap((c) => stepsTalk(c, 3)) }),
  p4: () => ({ title: 'Part 4 · Exposés', steps: leastSeen(D.p4, 2, firstQ).flatMap((c) => stepsTalk(c, 4)) }),
  vocab(theme) {
    const pool = theme ? D.words.filter((w) => w.theme === theme) : D.words.filter((w) => S().cards['w:' + w.id]);
    const src = pool.length >= 4 ? pool : D.words;
    return { title: 'Quiz de vocabulaire', steps: leastSeen(src, 10, (w) => 'w:' + w.id).map((w) => stepWord(w)) };
  },
  fa: () => ({ title: 'Faux amis', steps: leastSeen(D.fauxAmis, 10, (f) => 'fa:' + f.en).map((f) => stepFA(f)) }),
  pv: () => ({ title: 'Phrasal verbs', steps: leastSeen(D.phrasal, 10, (p) => 'pv:' + p.en).map((p) => stepPV(p)) }),
  irr: () => ({ title: 'Verbes irréguliers', steps: leastSeen(D.irregular, 10, (v) => 'irr:' + v[0]).map((v) => stepIrr(v)) }),
  mistakes: () => ({ title: 'Carnet d\'erreurs', steps: mistakeSteps(15) }),
  smart() {
    const m = mistakeSteps(4);
    const weak = weakTopics(2).flatMap((t) => leastSeen(D.p5.filter((q) => q.topic === t), 3).map(stepP5));
    const fill = leastSeen(D.p5, 12).map(stepP5).filter((s) => !weak.some((w) => w.id === s.id) && !m.some((x) => x.id === s.id));
    const read = shuffle([...m, ...weak, ...fill].slice(0, 10));
    return { title: 'Révision intelligente', steps: [...read, ...leastSeen(D.p2, 2).map(stepP2)] };
  },
  exam() {
    const singles = D.p7.filter((d) => !/Document 2/.test(d.text));
    const steps = [
      ...leastSeen(D.p2, 6).map(stepP2),
      ...leastSeen(D.p3, 1, firstQ).flatMap((c) => stepsTalk(c, 3)),
      ...leastSeen(D.p4, 1, firstQ).flatMap((c) => stepsTalk(c, 4)),
      ...leastSeen(D.p5, 12).map(stepP5),
      ...leastSeen(D.p6, 1, firstQ).flatMap(stepsP6),
      ...leastSeen(singles, 1, firstQ).flatMap(stepsP7),
    ];
    return { title: 'Mini TOEIC blanc', steps, mode: 'exam', time: 20 * 60, onEnd: examEnd };
  },
  chrono: () => ({ title: 'Défi chrono', steps: shuffle(D.p5).map(stepP5), mode: 'chrono', time: 90, recordKey: 'chrono' }),
};
function examEnd(Q) {
  const isL = (st) => ['p2', 'p3', 'p4'].includes(st.section);
  const Ls = Q.steps.filter(isL), Rs = Q.steps.filter((st) => !isL(st));
  const okOf = (arr) => arr.filter((st) => Q.answers.find((a) => a.step === st)?.ok).length;
  const L = scoreFrom(okOf(Ls), Ls.length), R = scoreFrom(okOf(Rs), Rs.length);
  Q.exam = { date: dayKey(), L, R, total: L + R };
  S().exams.push(Q.exam);
  addXp(40);
  Q.bonus = 40;
}
function chronoEnd(Q) {
  const ok = Q.answers.filter((a) => a.ok).length;
  const k = Q.recordKey || 'chrono';
  const best = (k === 'chrono' ? S().best.chrono : S().games[k]) || 0;
  Q.record = ok > best;
  Q.best = Math.max(best, ok);
  if (k === 'chrono') S().best.chrono = Q.best; else S().games[k] = Q.best;
  store.save();
}

/* =========================================================================
   Fiche du jour
   ========================================================================= */
function ensureFiche() {
  const f = S().fiche, today = dayKey();
  if (f.date === today || !D.words.length) return f;
  if (S().ficheBase == null) S().ficheBase = f.count || 0; // le programme repart sur les temps
  const plan = [...TEMPS.FICHE_PLAN, ...FICHE_ORDER];
  const topic = plan[Math.max(0, (f.count || 0) - S().ficheBase) % plan.length];
  const fresh = D.words.filter((w) => !S().cards['w:' + w.id])
    .sort((a, b) => a.level - b.level || hash(a.id + today) - hash(b.id + today));
  S().fiche = { date: today, topic, step: 0, done: false, count: f.count || 0, words: fresh.slice(0, 5).map((w) => w.id) };
  store.save();
  return S().fiche;
}
function ficheQuiz() {
  const f = S().fiche;
  const isT = String(f.topic).includes(':');
  const topicQs = isT ? TEMPS.ficheSteps(f.topic)
    : leastSeen(D.p5.filter((q) => q.topic === f.topic), 5).sort((a, b) => a.level - b.level).map(stepP5);
  let review = mistakeSteps(isT ? 2 : 3);
  if (!isT && review.length < 3) {
    const extra = weakTopics(3).filter((t) => t !== f.topic)
      .flatMap((t) => leastSeen(D.p5.filter((q) => q.topic === t), 1)).map(stepP5);
    review = [...review, ...extra].slice(0, 3);
  }
  const listen = leastSeen(D.p2, 2).map(stepP2);
  const words = f.words.map((id) => D.wordById[id]).filter(Boolean).slice(0, 2).map((w) => stepWord(w));
  return { title: 'Quiz du jour', steps: [...topicQs, ...review, ...listen, ...words], onEnd: ficheEnd };
}
function ficheEnd(Q) {
  const f = S().fiche;
  if (f.done || f.date !== dayKey()) return;
  f.done = true; f.step = 3; f.count = (f.count || 0) + 1;
  store.day().fiche = true;
  addXp(50);
  Q.bonus = 50;
  Q.ficheDone = true;
  checkDay();
}
function wordOfDay() {
  if (!D.words.length) return null;
  return D.words[(dayNum() * 37) % D.words.length]; // même calcul que la notification quotidienne
}

/* =========================================================================
   Routeur & rendu
   ========================================================================= */
const view = () => document.getElementById('view');
const layer = () => document.getElementById('layer');
const ROUTES = [
  [/^#?\/?$/, () => screenHomeFocus()],
  [/^#\/cours$/, () => screenCourses()],
  [/^#\/cours\/([\w-]+)$/, (m) => screenLesson(m[1])],
  [/^#\/fiche$/, () => screenFiche()],
  [/^#\/fiche\/cours$/, () => ficheCourse()],
  [/^#\/train$/, () => TEMPS.trainFocus() + (store.set.toeic ? screenTrain() : '')],
  [/^#\/vocab$/, () => screenVocab()],
  [/^#\/vocab\/theme\/([\w-]+)$/, (m) => screenTheme(m[1])],
  [/^#\/vocab\/faux-amis$/, () => screenFauxAmis()],
  [/^#\/vocab\/phrasal$/, () => screenPhrasal()],
  [/^#\/vocab\/irreguliers$/, () => screenIrregular()],
  [/^#\/profil$/, () => screenProfile()],
];
function render() {
  const h = location.hash || '#/';
  const r = ROUTES.find(([re]) => re.test(h));
  const html = r ? r[1](h.match(r[0])) : screenHomeFocus();
  view().innerHTML = `<div class="screen">${html}</div>`;
  const tab = h.startsWith('#/temps') ? 'temps' : h.startsWith('#/cours') || h.startsWith('#/vocab') || h.startsWith('#/outils') ? 'cours'
    : h.startsWith('#/train') ? 'train' : h.startsWith('#/profil') ? 'profil' : 'home';
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === tab));
  const coursTab = document.querySelector('.tab[data-tab="cours"]');
  if (coursTab) coursTab.style.display = store.set.toeic ? '' : 'none';
}
/** Accueil : le programme « les temps » d'abord ; le TOEIC seulement si l'utilisateur l'a réaffiché. */
function screenHomeFocus() {
  if (!store.set.toeic) return TEMPS.homeFocus();
  const f = ensureFiche();
  return `${TEMPS.homeFocus()}<div class="label">Le TOEIC</div><div class="list">
    <button class="item" data-go="#/fiche"><span class="ic" style="background:var(--blue-soft)">📒</span><span class="tx"><span class="t">Fiche TOEIC du jour</span><span class="d">${f.done ? 'Faite ✓' : esc(topicOf(f.topic).title)}</span></span>${I.chev}</button>
    <button class="item" data-go="#/vocab"><span class="ic" style="background:var(--green-soft)">🃏</span><span class="tx"><span class="t">Vocabulaire</span><span class="d">${mastered()}/${D.words.length} mots maîtrisés</span></span>${I.chev}</button>
    <button class="item" data-go="#/train"><span class="ic" style="background:var(--gold-soft)">🎧</span><span class="tx"><span class="t">Parts du TOEIC et TOEIC blanc</span><span class="d">Écoute, lecture, score estimé</span></span>${I.chev}</button>
  </div>`;
}
function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
  window.scrollTo(0, 0);
}
function ficheCourse() {
  const t = ensureFiche().topic;
  if (t.startsWith('temps:')) return TEMPS.ficheHtml(t.slice(6), { fiche: true });
  if (t.startsWith('duel:')) return TEMPS.duelFiche(t.slice(5));
  return screenLesson(t, true);
}
const learnTabs = (on) => `<div class="seg-tabs">${[['cours', '#/cours', 'Grammaire'], ['vocab', '#/vocab', 'Vocabulaire'], ['outils', '#/outils', 'Outils']]
  .map(([k, h, l]) => `<a href="${h}" data-go="${h}" class="${k === on ? 'on' : ''}">${l}</a>`).join('')}</div>`;
const backBtn = (to) => `<button class="icon-btn" data-go="${to}" aria-label="Retour">${I.back}</button>`;
const sayBtn = (text, spk = 'W') => `<button class="say" data-act="say" data-arg="${esc(text)}" data-spk="${spk}" aria-label="Écouter">${I.speaker}</button>`;
const ringSvg = (p, size = 64, stroke = 7, color = 'var(--gold)') => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 ${size} ${size}"><circle class="bg" cx="${size / 2}" cy="${size / 2}" r="${r}"/>
  <circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${r}" style="stroke:${color}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, p))}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
};

/* ---------------- Accueil ---------------- */
function greet() {
  const h = new Date().getHours();
  const name = store.set.name ? ` ${esc(store.set.name)}` : '';
  if (h < 5) return `Toujours debout${name} ? 🦉`;
  if (h < 12) return `Bonjour${name} 👋`;
  if (h < 18) return `Salut${name} 👋`;
  return `Bonsoir${name} 🌙`;
}
function installBanner() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let hidden = false;
  try { hidden = localStorage.getItem('pepite-install-hide') === '1'; } catch { /* */ }
  if (!ios || navigator.standalone || hidden) return '';
  return `<div class="banner"><span style="font-size:22px">📲</span><div><b>Installe l'appli sur ton iPhone</b><br>
  Dans Safari, touche ${I.share} <b>Partager</b>, puis <b>« Sur l'écran d'accueil »</b>. Elle s'ouvrira en plein écran, comme une vraie appli.</div>
  <button class="x" data-act="hide-install" aria-label="Masquer">×</button></div>`;
}
function examCountdown() {
  const d = store.set.examDate;
  if (!d) return '';
  const n = dayNum(d) - dayNum();
  if (n < 0) return '';
  return `<button class="chip" data-go="#/profil/plan" style="${n <= 7 ? 'color:var(--red)' : ''}">🗓️ ${n === 0 ? 'Jour J, fonce !' : `J-${n} avant l'éval`}</button>`;
}
function tensesCard() {
  const rows = TEMPS.ORDER.map((t) => {
    const o = S().topics['t:' + t], p = o && o.last.length ? pct(o) : null;
    return `<button class="topic-row" style="width:100%;text-align:left;padding:7px 0" data-act="start" data-arg="t-mix:${t}"><span class="nm">${esc(TEMPS.T.tenses[t]?.name || t)}</span>
      <div class="bar ${TEMPS.FAM[t]}"><i style="width:${p ?? 0}%"></i></div><span class="pc">${p == null ? '—' : p + '%'}</span></button>`;
  }).join('');
  return `<div class="label">⏳ Les temps <a class="more" data-go="#/temps">Tout voir</a></div>
  <div class="card" style="padding:10px 16px 16px">${rows}
    <div class="grid2" style="margin-top:12px"><button class="btn btn-gold btn-sm" style="width:100%" data-go="#/temps/prof">📝 QCM du prof</button>
    <button class="btn btn-dark btn-sm" style="width:100%" data-act="start" data-arg="t-weak">🩹 Points faibles</button></div></div>`;
}
function screenHome() {
  const f = ensureFiche(), d = store.day(), st = streakInfo(), est = estimate();
  const goal = store.set.goal, prog = d.n + (d.cards || 0);
  const t = topicOf(f.topic || TEMPS.FICHE_PLAN[0]);
  const w = wordOfDay();
  const nMist = Object.keys(S().mistakes).length;
  const stepsDone = f.done ? 3 : f.step;
  const ficheBtn = f.done ? 'Fiche terminée ✅ · la revoir' : stepsDone ? 'Continuer ma fiche' : 'Commencer ma fiche';
  const score = est.L != null || est.R != null
    ? `${(est.L || 0) + (est.R || 0)}<small> /990</small>` : '—';
  const weak = weakTopics(1)[0];
  return `${installBanner()}
  <div class="top">
    <div><div class="date">${esc(frDate())}</div><h1 class="hello">${greet()}</h1></div>
    <button class="icon-btn" data-go="#/outils/recherche" aria-label="Rechercher">${I.search}</button>
  </div>
  <div class="row-flex" style="margin:-6px 0 16px;flex-wrap:wrap;gap:8px">
    <span class="chip ${st.today ? 'flame-on' : 'flame-off'}">${I.flame} ${st.count} jour${st.count > 1 ? 's' : ''}</span>
    <span class="chip gold">${NUGGET('', 18)} ${S().xp} pépites</span>
    ${examCountdown()}
  </div>
  <section class="hero">
    ${NUGGET('nugget-big', 96)}
    <div class="kicker">Fiche du jour${f.done ? ' · faite' : ''}</div>
    <h2 class="ttl">${t.emoji} ${esc(t.title)}</h2>
    <p class="sub" style="max-width:85%">${esc(t.summary || 'Cours express, 5 mots et un quiz : 10 minutes chrono.')}</p>
    <div class="steps">
      <div class="st ${stepsDone >= 1 ? 'ok' : ''}"><b>${stepsDone >= 1 ? '✓' : '📖'}</b>Cours</div>
      <div class="st ${stepsDone >= 2 ? 'ok' : ''}"><b>${stepsDone >= 2 ? '✓' : '🃏'}</b>5 mots</div>
      <div class="st ${stepsDone >= 3 ? 'ok' : ''}"><b>${stepsDone >= 3 ? '✓' : '✍️'}</b>Quiz</div>
    </div>
    <button class="btn btn-gold" data-go="#/fiche">${ficheBtn}</button>
  </section>
  ${tensesCard()}
  <div class="grid2" style="margin-top:12px">
    <div class="stat"><div class="k">Objectif du jour</div><div class="v">${Math.min(prog, goal)}<small>/${goal}</small></div>
      <div class="s">${d.v ? 'Validé 🔥' : 'à faire'}</div>${ringSvg(prog / goal, 64, 7, d.v ? 'var(--green)' : 'var(--act)')}</div>
    <button class="stat" data-go="#/profil" style="text-align:left"><div class="k">Score TOEIC estimé</div><div class="v">${score}</div>
      <div class="s">${est.n < 16 ? 'Réponds à quelques questions' : `L ${est.L ?? '?'} · R ${est.R ?? '?'}`}</div></button>
  </div>
  ${w ? `<div class="label">Mot du jour</div>
  <div class="card wotd">
    <div style="flex:1"><div class="w">${esc(w.en)}</div><div class="f">${esc(w.fr)} <span class="muted small">· ${esc(w.pos)}</span></div>
    <div class="e">${guil(w.ex)}</div></div>${sayBtn(w.en)}
  </div>` : ''}
  <div class="label">On s'entraîne ?</div>
  <div class="tiles">
    <button class="tile t-red" data-act="start" data-arg="survie"><span class="em">❤️</span><span><span class="t">Survie</span><br><span class="d">3 vies · record ${S().games.survie || 0}</span></span></button>
    <button class="tile t-orange" data-act="start" data-arg="chrono"><span class="em">⏱️</span><span><span class="t">Défi chrono</span><br><span class="d">90 s · record ${S().best.chrono || 0}</span></span></button>
    <button class="tile t-pink" data-act="start" data-arg="mistakes" ${nMist ? '' : 'data-empty="1"'}>${nMist ? `<span class="badge-n">${nMist}</span>` : ''}<span class="em">🩹</span><span><span class="t">Carnet d'erreurs</span><br><span class="d">${nMist ? 'Corrige tes fautes' : 'Vide pour l\'instant'}</span></span></button>
    <button class="tile t-violet" data-act="start" data-arg="smart"><span class="em">🧠</span><span><span class="t">Révision maligne</span><br><span class="d">${weak ? `Cible : ${esc(topicOf(weak).title)}` : 'Tes points faibles'}</span></span></button>
    <button class="tile t-blue" data-act="start" data-arg="p2"><span class="em">🎧</span><span><span class="t">Écoute</span><br><span class="d">Part 2 · 10 questions</span></span></button>
    <button class="tile t-teal" data-act="start" data-arg="t-dictee"><span class="em">✍️</span><span><span class="t">Dictée</span><br><span class="d">Écoute et écris</span></span></button>
    <button class="tile t-gold" data-act="exam-intro"><span class="em">📝</span><span><span class="t">TOEIC blanc</span><br><span class="d">${S().exams.length ? `Dernier : ${S().exams.at(-1).total}/990` : '32 questions · 20 min'}</span></span></button>
    <button class="tile t-green" data-go="#/vocab"><span class="em">🃏</span><span><span class="t">Vocabulaire</span><br><span class="d">${mastered()}/${D.words.length} mots maîtrisés</span></span></button>
  </div>`;
}

/* ---------------- Fiche du jour ---------------- */
function screenFiche() {
  const f = ensureFiche();
  const t = topicOf(f.topic);
  const st = (i, emoji, title, desc, act) => {
    const done = f.done || f.step > i, cur = !f.done && f.step === i, lock = !f.done && f.step < i;
    return `<button class="fstep ${done ? 'ok' : cur ? 'cur' : 'lock'}" ${lock ? 'disabled' : act}>
      <span class="num">${done ? '✓' : i + 1}</span><span class="tx"><span class="t">${emoji} ${title}</span><br><span class="d">${desc}</span></span>${I.chev}</button>`;
  };
  const words = f.words.map((id) => D.wordById[id]).filter(Boolean);
  return `<div class="top">${backBtn('#/')}<div class="spacer"></div><span class="tag gold">Fiche n°${(f.count || 0) + (f.done ? 0 : 1)}</span></div>
  <h1 class="h1">Fiche du jour</h1>
  <p class="sub" style="margin-top:6px">${esc(frDate())} · environ 10 minutes</p>
  ${f.done ? `<div class="card center" style="margin-top:18px;background:linear-gradient(150deg,rgba(62,224,143,.15),var(--card) 70%)">
    <div style="font-size:46px">🏆</div><div class="h2" style="margin-top:8px">Fiche terminée !</div>
    <p class="sub" style="margin-top:6px">+50 pépites. Reviens demain pour la suivante, ta série compte sur toi 🔥</p></div>` : ''}
  <div class="label">Au programme</div>
  ${st(0, '📖', `Le cours : ${esc(t.title)}`, 'Les règles clés et les pièges, en 2 minutes', 'data-go="#/fiche/cours"')}
  ${st(1, '🃏', '5 mots du jour', words.map((w) => esc(w.en)).join(' · ') || 'Vocabulaire TOEIC', 'data-act="fiche-cards"')}
  ${st(2, '✍️', 'Le quiz du jour', '12 questions : grammaire, révisions, écoute, vocabulaire', 'data-act="fiche-quiz"')}
  ${f.done ? `<div class="cta-stack"><button class="btn btn-dark" data-act="fiche-quiz">Refaire un quiz bonus</button></div>` : ''}`;
}

/* ---------------- Cours ---------------- */
function mastery(id) {
  const o = S().topics[id];
  return o && o.last.length ? pct(o) : null;
}
function screenCourses() {
  const read = S().read;
  const nRead = Object.keys(read).length;
  return `<div class="top"><div><h1 class="h1">Apprendre</h1></div></div>${learnTabs('cours')}
  <button class="big-card" data-go="#/temps" style="margin-bottom:6px"><span class="em" style="background:var(--present-soft)">⏳</span><span style="flex:1"><span class="t">Les temps ont leur onglet</span>
  <span class="d">Frise, 8 fiches, duels, conjugueur, QCM du prof</span></span>${I.chev}</button>
  <p class="sub" style="margin:14px 4px 0">${TOPICS.length} fiches de grammaire TOEIC · ${nRead} lue${nRead > 1 ? 's' : ''}</p>
  ${GROUPS.map((g) => `<div class="label">${esc(g)}</div><div class="list">
    ${TOPICS.filter((t) => t.group === g).map((base) => {
      const t = topicOf(base.id), m = mastery(t.id), nq = D.p5.filter((q) => q.topic === t.id).length;
      return `<button class="item" data-go="#/cours/${t.id}"><span class="ic">${t.emoji}</span>
      <span class="tx"><span class="t">${esc(t.title)} ${read[t.id] ? '<span class="done">✓</span>' : ''}</span>
      <span class="d">${m == null ? `${nq} QCM · pas encore testé` : `Maîtrise ${m} %`}</span>
      ${m != null ? `<div class="bar mini-bar ${m >= 75 ? 'green' : m < 50 ? 'red' : ''}"><i style="width:${m}%"></i></div>` : ''}</span>${I.chev}</button>`;
    }).join('')}</div>`).join('')}`;
}
function screenLesson(id, ficheMode = false) {
  const l = D.lessonById[id];
  const t = topicOf(id);
  if (!S().read[id]) { S().read[id] = Date.now(); store.save(); setTimeout(checkBadges, 300); }
  const back = ficheMode ? '#/fiche' : '#/cours';
  if (!l) return `<div class="top">${backBtn(back)}</div><div class="empty"><div class="e">📭</div>Cette fiche arrive bientôt.</div>`;
  const nq = D.p5.filter((q) => q.topic === id).length;
  const m = mastery(id);
  return `<div class="top">${backBtn(back)}<div class="spacer"></div>${m != null ? `<span class="tag ${m >= 75 ? 'green' : m < 50 ? 'red' : 'gold'}">Maîtrise ${m} %</span>` : ''}</div>
  <div class="lesson-head"><div class="em">${l.emoji || t.emoji}</div><h1 class="h1">${esc(l.title)}</h1><p class="sub">${fmt(l.summary)}</p></div>
  ${l.why ? `<div class="why"><b>Pourquoi au TOEIC ?</b> ${fmt(l.why)}</div>` : ''}
  ${(l.sections || []).map((s, i) => `<section class="card sec"><h3><span class="n">${i + 1}</span>${fmt(s.title)}</h3>
    <ul class="pts">${(s.points || []).map((p) => `<li>${fmt(p)}</li>`).join('')}</ul>
    ${(s.examples || []).map((e) => `<div class="ex">${sayBtn(e.en)}<div><div class="en">${fmt(e.en)}</div><div class="fr">${fmt(e.fr)}</div></div></div>`).join('')}
  </section>`).join('')}
  ${l.table && l.table.head ? `<section class="card sec"><h3>📋 Le tableau à retenir</h3><div class="tbl-wrap"><table class="tbl">
    <tr>${l.table.head.map((h) => `<th>${fmt(h)}</th>`).join('')}</tr>
    ${l.table.rows.map((r) => `<tr>${r.map((c) => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</table></div></section>` : ''}
  ${(l.traps || []).length ? `<section class="sec"><div class="label" style="margin-top:22px">⚠️ Les pièges</div>
    ${l.traps.map((p) => `<div class="trap"><span class="i">🚫</span><span>${fmt(p)}</span></div>`).join('')}</section>` : ''}
  ${l.tip ? `<div class="tip"><div class="k">⚡ Réflexe TOEIC</div>${fmt(l.tip)}</div>` : ''}
  ${l.mnemonic ? `<div class="tip" style="background:rgba(180,151,255,.1);border-color:rgba(180,151,255,.3)"><div class="k" style="color:var(--violet)">🧠 Pour retenir</div>${fmt(l.mnemonic)}</div>` : ''}
  ${(l.keywords || []).length ? `<div class="label">Mots-signaux</div><div class="kw">${l.keywords.map((k) => `<span>${esc(k)}</span>`).join('')}</div>` : ''}
  <div class="cta-stack">
    ${ficheMode ? `<button class="btn btn-gold" data-act="fiche-read">J'ai compris → les 5 mots du jour</button>` : ''}
    <button class="btn ${ficheMode ? 'btn-dark' : 'btn-gold'}" data-act="start" data-arg="p5:${id}">✍️ M'entraîner (${nq} QCM)</button>
    ${l.video ? `<a class="btn btn-dark" href="https://www.youtube.com/results?search_query=${encodeURIComponent(l.video)}" target="_blank" rel="noopener">${I.video} Voir des vidéos sur ce point</a>` : ''}
  </div>`;
}

/* ---------------- S'entraîner ---------------- */
function secLine(k) {
  const o = S().sections[k];
  return o?.n ? `${o.n} réponse${o.n > 1 ? 's' : ''} · ${pct(o)} % de réussite` : 'Pas encore commencé';
}
const trainItem = (act, arg, ic, bg, title, desc) =>
  `<button class="item" data-act="${act}" data-arg="${arg}"><span class="ic" style="background:${bg}">${ic}</span>
  <span class="tx"><span class="t">${title}</span><span class="d">${desc}</span></span>${I.chev}</button>`;
function screenTrain() {
  const nMist = Object.keys(S().mistakes).length;
  return `<div class="label" style="margin-top:34px">🎓 Le TOEIC</div>
  <div class="label">📖 Reading</div><div class="list">
    ${trainItem('start', 'p5', '✏️', 'var(--gold-soft)', 'Part 5 · Phrases à trous', `${D.p5.length} QCM · ${secLine('p5')}`)}
    ${trainItem('pick-topic', '', '🗂️', 'var(--gold-soft)', 'Part 5 · Par thème', 'Choisis la notion à travailler')}
    ${trainItem('start', 'p6', '📄', 'var(--gold-soft)', 'Part 6 · Textes à trous', `${D.p6.length} textes · ${secLine('p6')}`)}
    ${trainItem('start', 'p7', '📰', 'var(--gold-soft)', 'Part 7 · Compréhension écrite', `${D.p7.length} documents · ${secLine('p7')}`)}
  </div>
  <div class="label">🎧 Listening</div><div class="list">
    ${trainItem('start', 'p2', '💬', 'var(--blue-soft)', 'Part 2 · Question-réponse', `${D.p2.length} questions · ${secLine('p2')}`)}
    ${trainItem('start', 'p3', '👥', 'var(--blue-soft)', 'Part 3 · Conversations', `${D.p3.length} dialogues · ${secLine('p3')}`)}
    ${trainItem('start', 'p4', '📢', 'var(--blue-soft)', 'Part 4 · Exposés & annonces', `${D.p4.length} monologues · ${secLine('p4')}`)}
  </div>
  <p class="muted small" style="margin:10px 4px 0">🔊 Pas de son ? Monte le volume, et vérifie dans Profil que « Son même en mode silencieux » est activé. La Part 1 (photos) n'est pas proposée.</p>
  <div class="label">🏆 Défis</div><div class="list">
    ${trainItem('start', 'chrono', '⏱️', 'var(--orange-soft)', 'Défi chrono', `Un max de bonnes réponses en 90 s · record ${S().best.chrono || 0}`)}
    ${trainItem('exam-intro', '', '📝', 'var(--gold-soft)', 'Mini TOEIC blanc', S().exams.length ? `Meilleur : ${Math.max(...S().exams.map((e) => e.total))}/990` : '32 questions · 20 min · score estimé')}
    ${trainItem('start', 'smart', '🧠', 'var(--violet-soft)', 'Révision intelligente', 'Tes erreurs + tes thèmes les plus faibles')}
    ${trainItem('start', 'mistakes', '🩹', 'var(--red-soft)', 'Carnet d\'erreurs', nMist ? `${nMist} question${nMist > 1 ? 's' : ''} à corriger` : 'Aucune erreur en attente')}
  </div>`;
}

/* ---------------- Vocabulaire ---------------- */
const dueCards = () => Object.entries(S().cards).filter(([, c]) => c.due <= dayNum()).map(([k]) => k);
function cardFromKey(key) {
  const [type, ...rest] = key.split(':');
  const id = rest.join(':');
  if (type === 'w') { const w = D.wordById[id]; return w && { key, front: w.en, sub: w.pos, back: w.fr, ex: w.ex, exFr: w.exFr, say: w.en }; }
  if (type === 'pv') { const p = D.phrasal.find((x) => x.en === id); return p && { key, front: p.en, sub: 'phrasal verb', back: p.fr, ex: p.ex, exFr: p.exFr, say: p.en }; }
  if (type === 'fa') { const f = D.fauxAmis.find((x) => x.en === id); return f && { key, front: f.en, sub: 'faux ami', back: f.sens, ex: f.ex, exFr: `≠ ${f.piege} · ${f.bon}`, say: f.en }; }
  if (type === 'irr') { const v = D.irregular.find((x) => x[0] === id); return v && { key, front: v[0], sub: v[3], back: `${v[1]} – ${v[2]}`, ex: `${v[0]} – ${v[1]} – ${v[2]}`, exFr: v[3], say: `${v[0]}, ${v[1].split('/')[0]}, ${v[2].split('/')[0]}` }; }
  return null;
}
function screenVocab() {
  const due = dueCards().length;
  const m = mastered();
  const themeStat = (id) => {
    const ws = D.words.filter((w) => w.theme === id);
    return [ws.filter((w) => (S().cards['w:' + w.id]?.box || 0) >= 3).length, ws.length];
  };
  return `<div class="top"><div><h1 class="h1">Apprendre</h1></div></div>${learnTabs('vocab')}
  <section class="hero soft" style="padding:18px">
    <div class="kicker">Révision espacée</div>
    <h2 class="ttl">${due ? `${due} carte${due > 1 ? 's' : ''} à revoir aujourd'hui` : 'Rien à revoir, bravo !'}</h2>
    <p class="sub">${D.words.length} mots du TOEIC. La méthode des boîtes : tu revois chaque mot juste avant de l'oublier.</p>
    <div class="bar" style="margin:14px 0 6px"><i style="width:${D.words.length ? (100 * m) / D.words.length : 0}%"></i></div>
    <p class="small muted" style="margin-bottom:14px">${m} mots maîtrisés sur ${D.words.length}</p>
    <div class="grid2"><button class="btn btn-gold" data-act="cards-due" ${due ? '' : 'disabled'}>Réviser</button>
    <button class="btn btn-dark" data-act="cards-new">10 nouveaux mots</button></div>
  </section>
  <div class="label">Par thème</div>
  <div class="tiles">${D.themes.map((t) => {
    const [a, b] = themeStat(t.id);
    return `<button class="tile" data-go="#/vocab/theme/${t.id}" style="min-height:104px"><span class="em">${t.emoji}</span>
      <span style="width:100%"><span class="t" style="font-size:15px">${esc(t.name)}</span><div class="bar mini-bar"><i style="width:${b ? (100 * a) / b : 0}%"></i></div><span class="d">${a}/${b} maîtrisés</span></span></button>`;
  }).join('')}</div>
  <div class="label">Pièges & listes</div><div class="list">
    <button class="item" data-go="#/vocab/faux-amis"><span class="ic" style="background:var(--red-soft)">🎭</span><span class="tx"><span class="t">Faux amis</span><span class="d">${D.fauxAmis.length} pièges classiques pour les Français</span></span>${I.chev}</button>
    <button class="item" data-go="#/vocab/phrasal"><span class="ic" style="background:var(--teal-soft)">🔌</span><span class="tx"><span class="t">Phrasal verbs</span><span class="d">${D.phrasal.length} verbes à particule du TOEIC</span></span>${I.chev}</button>
    <button class="item" data-go="#/vocab/irreguliers"><span class="ic" style="background:var(--violet-soft)">📚</span><span class="tx"><span class="t">Verbes irréguliers</span><span class="d">Les ${D.irregular.length} à connaître par cœur</span></span>${I.chev}</button>
  </div>`;
}
function boxDot(key) {
  const c = S().cards[key];
  if (!c) return '<span class="tag">Nouveau</span>';
  return c.box >= 3 ? '<span class="tag green">Maîtrisé</span>' : `<span class="tag gold">Boîte ${c.box}</span>`;
}
function screenTheme(id) {
  const t = D.themes.find((x) => x.id === id);
  if (!t) return `<div class="top">${backBtn('#/vocab')}</div><div class="empty">Thème introuvable.</div>`;
  const ws = D.words.filter((w) => w.theme === id);
  return `<div class="top">${backBtn('#/vocab')}</div>
  <div class="lesson-head"><div class="em">${t.emoji}</div><h1 class="h1">${esc(t.name)}</h1><p class="sub">${ws.length} mots</p></div>
  <div class="grid2" style="margin:18px 0 4px"><button class="btn btn-gold" data-act="cards-theme" data-arg="${id}">🃏 Cartes</button>
  <button class="btn btn-dark" data-act="start" data-arg="vocab:${id}">✍️ Quiz</button></div>
  <div class="list" style="margin-top:14px">${ws.map((w) => `<div class="item">${sayBtn(w.en)}<span class="tx"><span class="t">${esc(w.en)} <span class="muted small">${esc(w.pos)}</span></span>
  <span class="d" style="white-space:normal">${esc(w.fr)}</span></span>${boxDot('w:' + w.id)}</div>`).join('')}</div>`;
}
function screenFauxAmis() {
  return `<div class="top">${backBtn('#/vocab')}</div>
  <div class="lesson-head"><div class="em">🎭</div><h1 class="h1">Faux amis</h1><p class="sub">Ils ressemblent au français… mais ne veulent pas dire la même chose.</p></div>
  <div class="grid2" style="margin:18px 0 14px"><button class="btn btn-gold" data-act="start" data-arg="fa">✍️ Quiz</button>
  <button class="btn btn-dark" data-act="cards-list" data-arg="fa">🃏 Cartes</button></div>
  <div class="list">${D.fauxAmis.map((f) => `<div class="fa-card"><div class="en">${sayBtn(f.en)} ${esc(f.en)}</div>
  <div class="no">✗ ${esc(f.piege)}</div><div class="yes">✓ ${esc(f.sens)}</div><div class="ex">${fmt(f.bon)} · ${guil(f.ex)}</div></div>`).join('')}</div>`;
}
function screenPhrasal() {
  return `<div class="top">${backBtn('#/vocab')}</div>
  <div class="lesson-head"><div class="em">🔌</div><h1 class="h1">Phrasal verbs</h1><p class="sub">Verbe + petite particule = sens nouveau. Le TOEIC adore.</p></div>
  <div class="grid2" style="margin:18px 0 14px"><button class="btn btn-gold" data-act="start" data-arg="pv">✍️ Quiz</button>
  <button class="btn btn-dark" data-act="cards-list" data-arg="pv">🃏 Cartes</button></div>
  <div class="list">${D.phrasal.map((p) => `<div class="fa-card"><div class="en">${sayBtn(p.en)} ${esc(p.en)}</div>
  <div class="yes">${esc(p.fr)}</div><div class="ex">${guil(p.ex)}</div></div>`).join('')}</div>`;
}
function screenIrregular() {
  return `<div class="top">${backBtn('#/vocab')}</div>
  <div class="lesson-head"><div class="em">📚</div><h1 class="h1">Verbes irréguliers</h1><p class="sub">Base verbale · prétérit · participe passé</p></div>
  <div class="grid2" style="margin:18px 0 10px"><button class="btn btn-gold" data-act="start" data-arg="irr">✍️ Quiz</button>
  <button class="btn btn-dark" data-act="cards-list" data-arg="irr">🃏 Cartes</button></div>
  <div class="grid2" style="margin:0 0 12px"><button class="btn btn-dark" data-act="start" data-arg="irrtype">⌨️ À taper</button>
  <button class="btn btn-dark" data-act="memory">🧩 Paires</button></div>
  <input type="search" placeholder="Chercher un verbe (anglais ou français)…" data-input="irr-filter" aria-label="Chercher un verbe">
  <div class="card" style="margin-top:12px;padding:6px 14px"><table class="irr" id="irr-table">${D.irregular.map((v) =>
    `<tr data-k="${esc((v.join(' ')).toLowerCase())}"><td>${esc(v[0])}</td><td>${esc(v[1])}</td><td>${esc(v[2])}</td><td class="fr">${esc(v[3])}</td>
    <td style="width:36px">${sayBtn(`${v[0]}, ${v[1].split('/')[0]}, ${v[2].split('/')[0]}`)}</td></tr>`).join('')}</table></div>`;
}

/* ---------------- Profil ---------------- */
function screenProfile() {
  const s = S(), lv = level(), st = streakInfo(), est = estimate();
  const n = totalN(), ok = Object.values(s.sections).reduce((a, o) => a + o.ok, 0);
  const days = Array.from({ length: 14 }, (_, i) => dayNum() - 13 + i);
  const max = Math.max(10, ...days.map((x) => (s.days[keyOf(x)]?.n || 0) + (s.days[keyOf(x)]?.cards || 0)));
  const tested = TOPICS.map((t) => [t, s.topics[t.id]]).filter(([, o]) => o?.last.length).sort((a, b) => pct(a[1]) - pct(b[1]));
  const set = store.set;
  const TOEIC_BADGES = ['fiche1', 'lessons', 'words50', 'chrono10', 'exam', 'listen50', 'level-or', 'q500'];
  const badgeList = set.toeic ? BADGES : BADGES.filter(([id]) => !TOEIC_BADGES.includes(id));
  const bestOf = (k) => { const g = (s.grades || []).filter((x) => x.k === k); return g.length ? Math.max(...g.map((x) => x.v)) : null; };
  const seg = (key, vals) => `<div class="seg">${vals.map(([v, l]) => `<button class="${String(set[key]) === String(v) ? 'on' : ''}" data-act="set" data-arg="${key}=${v}">${l}</button>`).join('')}</div>`;
  const sw = (key) => `<button class="switch ${set[key] ? 'on' : ''}" data-act="toggle" data-arg="${key}" role="switch" aria-checked="${!!set[key]}" aria-label="${key}"></button>`;
  return `<div class="top"><div><h1 class="h1">Profil</h1></div></div>
  <section class="hero soft"><div class="lvl"><div style="font-size:58px;line-height:1">${lv.emoji}</div>
    <div style="flex:1"><div class="kicker">Niveau ${lv.i + 1}</div><div class="ttl" style="margin:6px 0">${lv.name}</div>
    <div class="bar"><i style="width:${Math.round(lv.prog * 100)}%"></i></div>
    <div class="small muted" style="margin-top:6px">${s.xp} pépites${lv.next ? ` · ${lv.next - s.xp} avant ${lv.nextName}` : ' · niveau max !'}</div></div></div></section>
  <div class="grid2" style="margin-top:12px">
    <div class="stat"><div class="k">Questions</div><div class="v">${n}</div><div class="s">${n ? Math.round((100 * ok) / n) : 0} % de réussite</div></div>
    <div class="stat"><div class="k">Série</div><div class="v">${st.count} 🔥</div><div class="s">Record : ${Math.max(s.best.streak || 0, st.count)} jours</div></div>
    ${set.toeic ? `<div class="stat"><div class="k">Mots maîtrisés</div><div class="v">${mastered()}</div><div class="s">sur ${D.words.length}</div></div>
    <div class="stat"><div class="k">Score estimé</div><div class="v">${est.L != null || est.R != null ? (est.L || 0) + (est.R || 0) : '—'}</div><div class="s">L ${est.L ?? '?'} · R ${est.R ?? '?'}</div></div>`
    : `<div class="stat"><div class="k">QCM du prof</div><div class="v">${bestOf('prof') ?? '—'}<small>${bestOf('prof') != null ? '/20' : ''}</small></div><div class="s">meilleure note</div></div>
    <div class="stat"><div class="k">Contrôle blanc</div><div class="v">${bestOf('controle') ?? '—'}<small>${bestOf('controle') != null ? '/20' : ''}</small></div><div class="s">meilleure note</div></div>`}
  </div>
  <div class="label">Tes 14 derniers jours</div>
  <div class="card"><div class="chart">${days.map((x) => {
    const d = s.days[keyOf(x)], v = (d?.n || 0) + (d?.cards || 0);
    return `<div class="c"><i class="${d?.v || d?.fiche ? 'on' : ''} ${x === dayNum() ? 'today' : ''}" style="height:${Math.max(4, (100 * v) / max)}%"></i><span>${new Date(x * 864e5).getUTCDate()}</span></div>`;
  }).join('')}</div><p class="small muted" style="margin-top:10px">En or : journées validées (objectif atteint ou fiche faite).</p></div>
  ${set.toeic ? `  <div class="label">Par partie</div>
  <div class="card">${['temps', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'vocab'].map((k) => {
    const p = pct(s.sections[k]);
    return `<div class="topic-row"><span class="nm">${SECTION[k]}</span><div class="bar ${k < 'p5' ? 'blue' : ''}"><i style="width:${p ?? 0}%"></i></div><span class="pc">${p == null ? '—' : p + '%'}</span></div>`;
  }).join('')}</div>
  <div class="label">Grammaire : du plus faible au plus fort</div>
  <div class="card">${tested.length ? tested.map(([t, o]) => {
    const p = pct(o);
    return `<button class="topic-row" style="width:100%;text-align:left" data-go="#/cours/${t.id}"><span class="nm">${t.emoji} ${esc(topicOf(t.id).title)}</span>
    <div class="bar ${p >= 75 ? 'green' : p < 50 ? 'red' : ''}"><i style="width:${p}%"></i></div><span class="pc">${p}%</span></button>`;
  }).join('') : '<p class="muted">Fais quelques QCM de Part 5 pour voir tes points forts et faibles.</p>'}
  ${tested.length && tested.length < TOPICS.length ? `<p class="small muted" style="margin-top:8px">${TOPICS.length - tested.length} thèmes pas encore testés.</p>` : ''}</div>
  ${s.exams.length ? `<div class="label">Tes TOEIC blancs</div><div class="list">${s.exams.slice(-6).reverse().map((e) =>
    `<div class="item"><span class="ic">📝</span><span class="tx"><span class="t">${e.total}/990</span><span class="d">${e.date.split('-').reverse().join('/')} · Listening ${e.L} · Reading ${e.R}</span></span></div>`).join('')}</div>` : ''}
` : TEMPS.masteryCard('Par temps')}
  <div class="label">Badges · ${badgeList.filter(([id]) => s.badges[id]).length}/${badgeList.length}</div>
  <div class="badges">${badgeList.map(([id, e, t, d]) => `<div class="bdg ${s.badges[id] ? '' : 'off'}"><div class="e">${e}</div><div class="t">${t}</div><div class="d">${d}</div></div>`).join('')}</div>
  <div class="label">Réglages</div>
  <div class="list">
    <div class="set"><span class="lb">Afficher aussi le TOEIC<small>vocabulaire, Parts 1 à 7, TOEIC blanc… (rangés pendant les révisions des temps)</small></span>${sw('toeic')}</div>
    <div class="set"><span class="lb">Objectif quotidien<small>questions par jour</small></span>${seg('goal', [[10, '10'], [20, '20'], [30, '30'], [50, '50']])}</div>
    <div class="set"><span class="lb">Vitesse des voix</span>${seg('rate', [[0.75, 'Lent'], [0.9, 'Normal'], [1, 'TOEIC']])}</div>
    <div class="set"><span class="lb">Accents</span>${seg('accent', [['mix', 'Mix'], ['us', 'US'], ['uk', 'UK']])}</div>
    <div class="set"><span class="lb">Tester les voix<small>Homme, femme, accents</small></span><button class="btn btn-dark btn-sm" data-act="test-voice">▶︎ Écouter</button></div>
    <div class="set"><span class="lb">Thème<small>clair par défaut</small></span>${seg('theme', [['light', 'Clair'], ['dark', 'Sombre'], ['auto', 'Auto']])}</div>
    <div class="set"><span class="lb">Taille du texte</span>${seg('size', [['m', 'A'], ['l', 'A+'], ['xl', 'A++']])}</div>
    <div class="set"><span class="lb">Animations réduites</span>${sw('calm')}</div>
    <div class="set"><span class="lb">Joker 50/50<small>3 par série, retire 2 mauvaises réponses</small></span>${sw('joker')}</div>
    <div class="set"><span class="lb">Sons</span>${sw('sound')}</div>
    <div class="set"><span class="lb">Son même en mode silencieux<small>sinon l'iPhone coupe les voix et les sons (met ta musique en pause pendant les sons)</small></span>${sw('loud')}</div>
    <div class="set"><span class="lb">Vibrations</span>${sw('haptics')}</div>
    <div class="set"><span class="lb">Date de mon éval<small>pour le compte à rebours</small></span><input type="date" value="${esc(set.examDate)}" data-input="examDate" aria-label="Date de l'éval"></div>
    <div class="set"><span class="lb">Mon prénom<small>pour te dire bonjour</small></span><button class="btn btn-dark btn-sm" data-act="ask-name">${set.name ? esc(set.name) : 'Ajouter'}</button></div>
  </div>
  <div class="label">Outils</div>
  <div class="list">
    <button class="item" data-go="#/profil/stats"><span class="ic" style="background:var(--blue-soft)">📈</span><span class="tx"><span class="t">Mes statistiques</span><span class="d">Bilan de la semaine, calendrier, notes, historique</span></span>${I.chev}</button>
    <button class="item" data-go="#/programme"><span class="ic" style="background:var(--orange-soft)">🗓️</span><span class="tx"><span class="t">Mon programme</span><span class="d">Les missions jusqu'à l'éval</span></span>${I.chev}</button>
    <button class="item" data-act="pomo-open"><span class="ic" style="background:var(--red-soft)">⏲️</span><span class="tx"><span class="t">Minuteur de concentration</span><span class="d">25 min sans distraction</span></span>${I.chev}</button>
    <button class="item" data-go="#/outils/favoris"><span class="ic" style="background:var(--gold-soft)">⭐</span><span class="tx"><span class="t">Mes favoris</span><span class="d">${Object.keys(s.favs || {}).length} question(s) gardée(s)</span></span>${I.chev}</button>
    <button class="item" data-act="onb-show"><span class="ic" style="background:var(--green-soft)">👋</span><span class="tx"><span class="t">Revoir l'accueil</span><span class="d">Prénom, date de l'éval, objectif</span></span>${I.chev}</button>
  </div>
  <div class="label">Rappel quotidien</div>
  <div class="card small" style="color:var(--text-2)">🔔 Tous les jours vers <b>18 h</b>, une notification arrive sur ton iPhone via l'appli <b>ntfy</b> (la même que pour tes concours), avec le compte à rebours et ta mission du jour. Ouvre ensuite Pépite TOEIC depuis ton écran d'accueil (pas depuis Safari, sinon tu ne retrouves pas ta progression).</div>
  <div class="label">Sauvegarde</div>
  <div class="list">
    <button class="item" data-act="export"><span class="ic">📤</span><span class="tx"><span class="t">Copier mon code de sauvegarde</span><span class="d">À coller dans Notes, au cas où</span></span></button>
    <button class="item" data-act="import"><span class="ic">📥</span><span class="tx"><span class="t">Restaurer une sauvegarde</span><span class="d">Coller un code</span></span></button>
    <button class="item" data-act="reset"><span class="ic">🗑️</span><span class="tx"><span class="t" style="color:var(--red)">Tout remettre à zéro</span></span></button>
  </div>
  <p class="center small muted" style="margin-top:24px">Pépite TOEIC · contenu écrit par Claude Sonnet & Haiku, appli codée par Claude<br>Score estimé = indication, pas un score officiel ETS.</p>`;
}

/* =========================================================================
   Moteur de quiz
   ========================================================================= */
let Q = null;
function startQuiz(sess) {
  if (!sess || !sess.steps?.length) { toast('Rien à réviser ici pour l\'instant', '🙌'); return; }
  tts.stop();
  Q = { mode: 'learn', i: 0, answers: [], combo: 0, maxCombo: 0, xp: 0, played: new Set(), help: false, sel: null, cur: null,
    start: Date.now(), jokers: 3, hide: null, build: [], draft: '', ...sess };
  Q.lives = sess.lives ?? null;
  if (Q.recordKey && !Q.onEnd) Q.onEnd = chronoEnd;
  if (Q.time) {
    Q.deadline = Date.now() + Q.time * 1000;
    Q.timer = setInterval(tickTimer, 250);
  }
  document.body.classList.add('immersive');
  renderQuiz(true);
}
function tickTimer() {
  if (!Q || !Q.deadline) return;
  const left = Math.max(0, Q.deadline - Date.now());
  const el = document.getElementById('qtimer');
  if (el) {
    const s = Math.ceil(left / 1000);
    el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    el.classList.toggle('low', s <= (Q.mode === 'chrono' ? 10 : 60));
  }
  if (left <= 0) finishQuiz();
}
function docHtml(st) {
  const c = st.ctx;
  let text = esc(c.text);
  if (c.type === 'p6') {
    text = text.replace(/\[(\d)\]/g, (m, n) => {
      n = Number(n);
      const blank = c.blanks.find((b) => b.n === n);
      const ans = Q.answers.find((a) => a.step.ctx?.key === c.key && a.step.n === n);
      const isCur = st.n === n;
      if (ans && blank) return `<span class="slot ${ans.ok ? 'okf' : 'kof'}">${esc(blank.options[ans.ok ? blank.answer : ans.choice])}</span>`;
      if (isCur && Q.cur && blank) return `<span class="slot ${Q.cur.ok ? 'okf' : 'kof'}">${esc(blank.options[Q.cur.choice])}</span>`;
      return `<span class="slot ${isCur ? 'cur' : ''}">[${n}]</span>`;
    });
  }
  text = text.replace(/^\s*—\s*Document\s*(\d+)\s*—\s*$/gm, '<span class="sep">— Document $1 —</span>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const qinfo = st.qn ? `<span class="tag">Question ${st.qi + 1}/${st.qn}</span>` : '';
  return `<div class="doc-head">${I.doc}<span class="t">${esc(c.docType || '')}${c.title ? ' · ' + esc(c.title) : ''}</span><span class="spacer"></span>${qinfo}</div>
  <div class="doc" id="doc">${text}</div>`;
}
function playerHtml(st) {
  const c = st.ctx;
  const exam = Q.mode === 'exam';
  const canPlay = !exam || !Q.played.has(c.key);
  const bars = Array.from({ length: 22 }, () => '<i></i>').join('');
  const rateLbl = { 0.75: 'Lent', 0.9: 'Normal', 1: 'TOEIC' }[store.set.rate] || 'Normal';
  return `<div class="player ${tts.speaking ? 'on' : ''}" id="player">
    <button class="play" data-act="play" ${canPlay || tts.speaking ? '' : 'disabled style="opacity:.35"'} aria-label="Écouter">${tts.speaking ? I.stop : I.play}</button>
    <div style="flex:1;min-width:0"><div class="wave">${bars}</div><div class="meta">${esc(c.title || '')}${st.qn ? ` · Question ${st.qi + 1}/${st.qn}` : ''}</div></div>
  </div>
  ${exam ? '<p class="small muted" style="margin:-6px 0 14px">Mode examen : une seule écoute, comme le jour J.</p>' : `<div class="audio-tools">
    <button class="chip" data-act="rate">🐢 ${rateLbl}</button>
    ${!Q.cur && !st.noHelp ? `<button class="chip" data-act="help">${Q.help ? '🙈 Cacher le texte' : '👀 Afficher le texte'}</button>` : ''}
  </div>${Q.help && !Q.cur ? transcriptHtml(st) : ''}`}`;
}
function transcriptHtml(st) {
  const lines = st.transcript || [];
  const who = { W: 'Femme', M: 'Homme', W2: 'Femme 2', M2: 'Homme 2', N: '' };
  return `<div class="transcript">${lines.map((l) => `<p>${who[l.s] ? `<span class="sp">${who[l.s]} :</span>` : ''}${esc(l.t)}</p>`).join('')}</div>`;
}
const answerOf = (st) => (st.options ? st.options[st.answer] : st.expected);
const yoursOf = (st, choice) => (typeof choice === 'number' ? st.options[choice] : choice || '(vide)');
function inputArea(st, answered) {
  if (st.input === 'build') {
    const sel = Q.build;
    return `<div class="build-ans ${answered ? (Q.cur.ok ? 'ok' : 'ko') : ''}" aria-label="Ta phrase">${sel.map((ti, j) =>
      `<button class="wtile" data-act="untile" data-arg="${j}" ${answered ? 'disabled' : ''}>${esc(st.tiles[ti])}</button>`).join('')}
      ${sel.length === st.tiles.length ? `<span class="punct">${esc(st.end)}</span>` : ''}</div>
    ${answered ? '' : `<div class="build-pool">${st.order.map((ti) => `<button class="wtile ${sel.includes(ti) ? 'used' : ''}" data-act="tile" data-arg="${ti}" ${answered ? 'disabled' : ''}>${esc(st.tiles[ti])}</button>`).join('')}</div>`}`;
  }
  const val = answered ? yoursOf(st, Q.cur.choice) : Q.draft;
  return `<div class="typein"><input id="tin" type="text" value="${esc(val)}" placeholder="${esc(st.ph || 'Ta réponse…')}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" data-input="tin"
    class="${answered ? (Q.cur.ok ? 'ok' : 'ko') : ''}" ${answered ? 'disabled' : ''} aria-label="Ta réponse"></div>
    ${answered ? '' : `<div class="keys">${["'", "n't", 'have', 'has', 'been', 'had'].map((k) => `<button data-ins="${k === "'" ? "'" : k + ' '}" aria-label="Insérer ${k}">${k}</button>`).join('')}</div>`}`;
}
function renderQuiz(autoplay = false) {
  const st = Q.steps[Q.i];
  const open = Q.mode === 'chrono' || Q.mode === 'survie';
  const total = open ? null : Q.steps.length;
  const progress = total ? (Q.i + (Q.cur ? 1 : 0)) / total : 0;
  const answered = !!Q.cur;
  const showFb = answered && Q.mode !== 'exam' && Q.mode !== 'chrono';
  const L = ['A', 'B', 'C', 'D'];
  let qHtml;
  if (st.qHtml) qHtml = st.qHtml(answered);
  else if (st.gap) qHtml = st.input ? fmtGap(st.q, answered && Q.mode !== 'exam' ? st.expected : null, true)
    : fmtGap(st.q, answered ? st.options[Q.cur.ok ? st.answer : Q.cur.choice] : null, answered && Q.cur.ok);
  else qHtml = fmt(st.q);
  const optCls = (i) => {
    if (!answered) return Q.hide?.has(i) ? 'hide' : Q.sel === i ? 'sel' : '';
    if (Q.mode === 'exam') return Q.cur.choice === i ? 'sel' : 'dim';
    if (i === st.answer) return 'correct';
    if (i === Q.cur.choice) return 'wrong';
    return 'dim';
  };
  const letters = st.letters && !(Q.help || answered);
  let area;
  if (st.input) area = inputArea(st, answered);
  else area = `<div class="opts ${letters ? 'lettered' : st.optsClass || ''}">${st.options.map((o, i) =>
    `<button class="opt ${letters ? 'letter-only' : ''} ${optCls(i)}" data-act="opt" data-arg="${i}" ${answered || Q.hide?.has(i) ? 'disabled' : ''}>
      <span class="l">${L[i]}</span><span class="o">${letters ? L[i] : esc(o)}</span></button>`).join('')}</div>`;
  let fb = '';
  if (showFb) {
    const ok = Q.cur.ok;
    const title = ok ? OK_TITLES[hash(st.id + Q.i) % OK_TITLES.length] : KO_TITLES[hash(st.id + Q.i) % KO_TITLES.length];
    const full = st.gap ? fillGaps(st.q, answerOf(st)) : st.sayAfter;
    const fav = !!S().favs[st.id];
    fb = `<div class="fb ${ok ? 'ok' : 'ko'}" id="fb" role="status">
      <div class="ft">${ok ? '✅' : '❌'} ${title}</div>
      ${ok ? '' : st.diff ? `<div class="fa">La phrase était :</div><div class="diff">${st.diff(Q.cur.choice)}</div>` : `<div class="fa">${st.answerLabel || 'Bonne réponse'} : <strong>${esc(answerOf(st))}</strong></div>`}
      <div class="fx">${fmt(st.explain)}</div>
      ${st.transcript && st.qi == null || (st.transcript && st.qi === st.qn - 1) || (st.transcript && Q.help) ? transcriptHtml(st) : ''}
      <div class="tools">${full ? `<button class="chip" data-act="say" data-arg="${esc(full)}">${I.speaker} Écouter</button>` : ''}
      ${st.topic ? `<button class="chip" data-act="open-lesson" data-arg="${st.topic}">📖 Revoir le cours</button>` : ''}
      <button class="chip ${fav ? 'on' : ''}" data-act="fav" data-arg="${esc(st.id)}" data-label="1">${fav ? '⭐ Gardée' : '☆ Garder'}</button></div>
    </div>`;
  }
  const tagCls = st.tense ? TEMPS.FAM[st.tense] : ['p2', 'p3', 'p4'].includes(st.section) ? 'blue' : st.section === 'vocab' ? 'violet' : st.section === 'temps' ? 'violet' : 'gold';
  const meta = `<div class="qmeta"><span class="tag ${st.label ? 'gold' : tagCls}">${esc(st.label || SECTION[st.section] || '')}</span>
    ${st.topic ? `<span class="tag ${st.tense ? TEMPS.FAM[st.tense] : ''}">${esc(topicOf(st.topic).title)}</span>` : ''}
    ${st.level && Q.mode === 'learn' ? `<span class="tag ${LEVEL_TAG[st.level][1]}">${LEVEL_TAG[st.level][0]}</span>` : ''}
    ${Q.combo >= 3 && Q.mode !== 'exam' ? `<span class="combo">🔥 ${Q.combo} d'affilée</span>` : ''}</div>`;
  let ctx = '';
  if (st.ctx?.type === 'audio') ctx = playerHtml(st);
  else if (st.ctx) ctx = docHtml(st);
  const tools = [];
  if (st.sayQ && Q.mode !== 'exam') tools.push(`<button class="chip" data-act="say" data-arg="${esc(st.sayQ)}">${I.speaker} Prononcer</button>`);
  if (!answered && !st.input && st.options?.length === 4 && store.set.joker && (Q.mode === 'learn' || Q.mode === 'survie') && !Q.hide)
    tools.push(`<button class="chip" data-act="joker" ${Q.jokers ? '' : 'disabled'}>🃏 50/50 · ${Q.jokers}</button>`);
  let foot;
  const okN = Q.answers.filter((a) => a.ok).length;
  if (Q.mode === 'exam') foot = `<button class="btn btn-gold" data-act="exam-next" ${Q.sel == null && !st.input ? 'disabled' : ''}>${Q.i + 1 < Q.steps.length ? 'Valider et continuer' : 'Terminer'}</button>`;
  else if (Q.mode === 'chrono' && !st.input) foot = `<p class="center muted small">Touche la bonne réponse, le plus vite possible ⚡ · ${okN} bonne(s)</p>`;
  else if (answered) foot = `<button class="btn ${Q.cur.ok ? 'btn-green' : 'btn-red'}" data-act="next">${Q.lives === 0 ? 'Voir mon résultat' : Q.i + 1 < Q.steps.length ? 'Continuer' : 'Voir mon résultat'}</button>`;
  else if (st.input === 'build') foot = `<div class="grid2"><button class="btn btn-dark" data-act="build-clear" ${Q.build.length ? '' : 'disabled'}>Effacer</button><button class="btn btn-gold" data-act="submit-text" ${Q.build.length === st.tiles.length ? '' : 'disabled'}>Valider</button></div>`;
  else if (st.input) foot = `<button class="btn btn-gold" data-act="submit-text">Valider</button>`;
  else foot = `<p class="center muted small" style="padding:14px 0">Touche la réponse de ton choix</p>`;
  const right = Q.lives != null ? `<span class="lives" aria-label="${Q.lives} vies">${'❤️'.repeat(Q.lives)}${'🤍'.repeat(Math.max(0, 3 - Q.lives))}</span>`
    : Q.time ? '<span class="timer" id="qtimer"></span>' : `<span class="cnt">${Q.i + 1}/${total}</span>`;
  layer().innerHTML = `<div class="quiz" role="dialog" aria-label="${esc(Q.title)}">
    <div class="quiz-top"><button class="icon-btn" data-act="quit" aria-label="Quitter">${I.close}</button>
      <div class="bar"><i style="width:${open ? (Q.mode === 'survie' ? Math.min(100, okN * 5) : 100) : progress * 100}%"></i></div>${right}</div>
    <div class="quiz-body" id="qbody">${meta}${ctx}<div class="qtext ${st.ctx ? 'small-q' : ''}">${qHtml}</div>${tools.length ? `<div class="qtools">${tools.join('')}</div>` : ''}${area}${fb}</div>
    <div class="quiz-foot"><div class="in">${foot}</div></div></div>`;
  if (Q.time) tickTimer();
  const doc = document.getElementById('doc');
  const cur = doc?.querySelector('.slot.cur, .slot.okf:last-child');
  if (doc && cur) doc.scrollTop = Math.max(0, cur.offsetTop - doc.clientHeight / 2);
  if (autoplay && st.ctx?.type === 'audio') playCtx(st);
  else if (autoplay && st.sayQ && Q.mode === 'learn' && !st.sayQ.includes(',')) tts.say(st.sayQ, 'W');
  if (!answered && st.input === 'type') { const inp = document.getElementById('tin'); if (inp) { inp.focus(); inp.setSelectionRange?.(inp.value.length, inp.value.length); } }
  if (showFb) requestAnimationFrame(() => document.getElementById('fb')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
}
function setPlayer(on) {
  const p = document.getElementById('player');
  if (!p) return;
  p.classList.toggle('on', on);
  const b = p.querySelector('.play');
  if (b) b.innerHTML = on ? I.stop : I.play;
}
function playCtx(st) {
  if (!tts.ok) { toast('Ta voix de synthèse est indisponible sur cet appareil', '🔇'); Q.help = true; return; }
  if (Q.mode === 'exam' && Q.played.has(st.ctx.key)) return;
  Q.played.add(st.ctx.key);
  setPlayer(true);
  tts.speak(st.ctx.lines).then(() => setPlayer(false));
}
function commit(st, choice, ok) {
  Q.cur = { choice, ok };
  Q.answers.push({ step: st, choice, ok });
  Q.xp += record(st, ok);
  st.onAnswer?.(ok);
  Q.combo = ok ? Q.combo + 1 : 0;
  Q.maxCombo = Math.max(Q.maxCombo, Q.combo);
  if (ok) { sfx.ok(); haptic(); } else { sfx.ko(); haptic(2); }
  if (!ok && Q.lives != null) Q.lives = Math.max(0, Q.lives - 1);
  if (Q.mode === 'chrono') {
    renderQuiz();
    setTimeout(() => { if (Q && Q.mode === 'chrono') nextStep(); }, ok ? 280 : 900);
    return;
  }
  // l'audio continue s'il reste des questions sur le même enregistrement ; sinon on coupe
  if (st.ctx?.type === 'audio' && (st.kind === 'p2' || st.input)) tts.stop();
  renderQuiz();
}
function answer(i) {
  if (!Q || Q.cur) return;
  const st = Q.steps[Q.i];
  if (Q.mode === 'exam') { Q.sel = i; renderQuiz(); return; }
  commit(st, i, i === st.answer);
}
function textValue(st) {
  if (st.input === 'build') return Q.build.map((ti) => st.tiles[ti]).join(' ');
  return (document.getElementById('tin')?.value ?? Q.draft ?? '').trim();
}
function answerText() {
  if (!Q || Q.cur) return;
  const st = Q.steps[Q.i];
  if (!st.input) return;
  if (Q.mode === 'exam') { examNext(); return; }
  const v = textValue(st);
  if (!v) { toast('Écris ta réponse d\'abord', '✏️', 1400); return; }
  commit(st, v, !!st.check(v));
}
function nextStep() {
  if (!Q) return;
  const prev = Q.steps[Q.i];
  Q.i++; Q.cur = null; Q.sel = null; Q.hide = null; Q.build = []; Q.draft = '';
  if (Q.i >= Q.steps.length || Q.lives === 0) { finishQuiz(); return; }
  const st = Q.steps[Q.i];
  const newCtx = st.ctx?.key !== prev.ctx?.key;
  if (newCtx) { Q.help = false; tts.stop(); }
  renderQuiz(newCtx || !!st.sayQ);
  document.getElementById('qbody')?.scrollTo(0, 0);
}
function examNext() {
  if (!Q) return;
  const st = Q.steps[Q.i];
  let choice, ok;
  if (st.input) { choice = textValue(st); ok = choice ? !!st.check(choice) : false; }
  else { if (Q.sel == null) return; choice = Q.sel; ok = Q.sel === st.answer; }
  Q.answers.push({ step: st, choice, ok });
  Q.xp += record(st, ok);
  st.onAnswer?.(ok);
  haptic();
  nextStep();
}
function finishQuiz() {
  if (!Q || Q.finished) return;
  Q.finished = true;
  clearInterval(Q.timer);
  tts.stop();
  const s = S();
  const n = Q.answers.length, ok = Q.answers.filter((a) => a.ok).length;
  if (Q.mode === 'learn' && n >= 10 && ok === n) s.best.perfect = true;
  s.best.combo = Math.max(s.best.combo || 0, Q.maxCombo);
  const h = new Date().getHours();
  if (h >= 23 || h < 4) s.best.owl = true;
  if (h >= 4 && h < 8) s.best.bird = true;
  Q.onEnd?.(Q);
  if (Q.mission && n) TEMPS.markStep(Q.mission);
  if (n) {
    s.history.push({ d: dayKey(), t: Q.title, k: Q.kind || '', ok, n: Q.mode === 'exam' ? Q.steps.length : n });
    if (s.history.length > 300) s.history.splice(0, s.history.length - 300);
  }
  store.save();
  renderResult();
  checkBadges();
}
function renderResult() {
  const n = Q.mode === 'exam' ? Q.steps.length : Q.answers.length;
  const ok = Q.answers.filter((a) => a.ok).length;
  const p = n ? ok / n : 0;
  const wrong = Q.answers.filter((a) => !a.ok);
  const open = Q.mode === 'chrono' || Q.mode === 'survie';
  const title = open ? (Q.record ? 'Nouveau record ! 🏆' : Q.mode === 'survie' ? 'Plus de vies !' : 'Temps écoulé !')
    : p >= 0.9 ? 'Incroyable ! 🤩' : p >= 0.7 ? 'Très bien ! 💪' : p >= 0.5 ? 'Pas mal du tout !' : 'On lâche rien 💪';
  const sub = open ? `${ok} bonne${ok > 1 ? 's' : ''} réponse${ok > 1 ? 's' : ''}${Q.mode === 'chrono' ? ` en ${Q.time} secondes` : ''} · record : ${Q.best ?? ok}`
    : p >= 0.7 ? 'Ça rentre, continue comme ça.' : 'Chaque erreur va dans ton carnet : tu vas la revoir et la corriger.';
  const C2 = 2 * Math.PI * 79;
  const color = open || p >= 0.7 ? 'var(--green)' : p >= 0.5 ? 'var(--gold-fill)' : 'var(--red)';
  const exam = Q.exam ? `<div class="card" style="margin-top:16px;text-align:center"><div class="k muted small" style="font-weight:700">SCORE TOEIC ESTIMÉ</div>
    <div style="font:800 46px/1.1 var(--display);margin-top:6px;color:var(--act)">${Q.exam.total}<span class="muted" style="font-size:18px"> /990</span></div>
    <div class="sub" style="margin-top:4px">Listening ${Q.exam.L} · Reading ${Q.exam.R}</div>
    <p class="small muted" style="margin-top:8px">Estimation sur un mini-test : refais-en régulièrement pour voir ta progression.</p></div>` : '';
  const diag = Q.diag ? `<div class="label">Ton niveau, temps par temps</div><div class="card">${TEMPS.ORDER.map((t) => {
    const o = Q.diag[t] || { ok: 0, n: 0 }, v = o.n ? o.ok / o.n : 0;
    return `<div class="topic-row"><span class="nm">${esc(TEMPS.T.tenses[t]?.name || t)}</span><div class="bar ${v >= 1 ? 'green' : v === 0 ? 'red' : 'gold'}"><i style="width:${v * 100}%"></i></div><span class="pc">${o.ok}/${o.n}</span></div>`;
  }).join('')}<p class="small muted" style="margin-top:10px">Tes fiches du jour et ton plan de révision vont cibler en priorité les temps en rouge.</p></div>` : '';
  if (p >= 0.7 || Q.record || Q.ficheDone || (open && ok >= 5)) { confetti(); sfx.win(); }
  const shareTxt = Q.note20 != null ? `J'ai eu ${Q.note20}/20 à « ${Q.title} » sur Pépite TOEIC 💎` : open ? `${ok} bonnes réponses au ${Q.title} sur Pépite TOEIC 💎`
    : `${ok}/${n} à « ${Q.title} » sur Pépite TOEIC 💎`;
  layer().innerHTML = `<div class="quiz"><div class="quiz-body" style="padding-top:calc(var(--safe-t) + 20px)">
    <div class="result">
      <div class="big-score"><svg viewBox="0 0 170 170"><circle cx="85" cy="85" r="79" style="stroke:var(--card-3)"/>
      <circle cx="85" cy="85" r="79" style="stroke:${color}" stroke-dasharray="${C2}" stroke-dashoffset="${open ? 0 : C2 * (1 - p)}"/></svg>
      <div class="v"><div>${open ? ok : Math.round(p * 100) + '%'}<small>${open ? 'bonnes' : `${ok}/${n} bonnes`}</small></div></div></div>
      <h1 class="h1" style="margin-top:8px">${title}</h1>
      ${Q.note20 != null ? `<div class="note20">${String(Q.note20).replace('.', ',')}<small>/20</small></div>` : ''}
      <p class="sub" style="margin-top:8px">${sub}</p>
      <div class="gain">${NUGGET('', 22)} +${Q.xp + (Q.bonus || 0)} pépites${Q.bonus ? ` (dont ${Q.bonus} de bonus)` : ''}</div>
    </div>
    ${exam}${diag}
    ${wrong.length && Q.mode !== 'chrono' ? `<div class="label">À retenir (${wrong.length})</div>${wrong.map((a) => {
      const st = a.step;
      let q = st.review || (st.gap ? fmtGap(st.q, answerOf(st), true) : fmt(st.q));
      let ctx = st.label ? esc(st.label) : '';
      if (st.kind === 'p2') q = `🎧 ${esc(st.transcript[0].t)}`;
      else if (st.kind === 'p6' || st.kind === 'story') { const g = gapSentence(st); if (g) q = g; ctx = `📄 ${esc(st.ctx.title)} · trou [${st.n}]`; }
      else if (st.ctx && st.ctx.type !== 'audio') ctx = `📄 ${esc(st.ctx.title)}`;
      else if (st.ctx && !st.input) ctx = `🎧 ${esc(st.ctx.title)}`;
      return `<div class="mist">${ctx ? `<div class="ctx">${ctx}</div>` : ''}<div class="q">${q}</div>
        <div class="a"><span style="color:var(--red)">✗ ${esc(yoursOf(st, a.choice))}</span> &nbsp; <span style="color:var(--green)">${st.answerLabel ? 'Erreur : ' : '✓ '}${esc(answerOf(st))}</span></div>
        <div class="x">${fmt(st.explain)}</div></div>`;
    }).join('')}` : ''}
    <div class="cta-stack" style="margin-bottom:20px">
      ${wrong.length ? `<button class="btn btn-gold" data-act="redo-wrong">🩹 Refaire mes ${wrong.length} erreur${wrong.length > 1 ? 's' : ''}</button>` : ''}
      ${Q.again ? `<button class="btn ${wrong.length ? 'btn-dark' : 'btn-gold'}" data-act="again">🔁 Une autre série</button>` : ''}
      <div class="grid2"><button class="btn btn-dark" data-act="share" data-arg="${esc(shareTxt)}">📤 Partager</button>
      <button class="btn btn-dark" data-act="close-quiz">Terminer</button></div>
    </div></div></div>`;
}
function closeQuiz() {
  if (Q) clearInterval(Q.timer);
  tts.stop();
  Q = null;
  layer().innerHTML = '';
  document.body.classList.remove('immersive');
  render();
}

/* =========================================================================
   Cartes mémoire
   ========================================================================= */
let F = null;
function startCards({ title, cards, onEnd }) {
  cards = cards.filter(Boolean);
  if (!cards.length) { toast('Aucune carte à revoir', '🙌'); return; }
  tts.stop();
  F = { title, cards, i: 0, flipped: false, known: 0, again: new Set(), onEnd, total: cards.length };
  document.body.classList.add('immersive');
  renderCard(true);
}
function renderCard(speak) {
  const c = F.cards[F.i];
  layer().innerHTML = `<div class="quiz">
    <div class="quiz-top"><button class="icon-btn" data-act="cards-quit" aria-label="Quitter">${I.close}</button>
      <div class="bar"><i style="width:${(100 * F.i) / F.cards.length}%"></i></div><span class="cnt">${F.i + 1}/${F.cards.length}</span></div>
    <div class="quiz-body">
      <p class="sub center" style="margin:4px 0 2px">${esc(F.title)}</p>
      <div class="flash-wrap"><div class="flash ${F.flipped ? 'flipped' : ''}" data-act="flip" role="button" aria-label="Retourner la carte">
        <div class="face"><button class="say" data-act="say" data-arg="${esc(c.say)}">${I.speaker}</button>
          <div class="w">${esc(c.front)}</div><div class="pos">${esc(c.sub || '')}</div><div class="hint">Touche pour voir la traduction</div></div>
        <div class="face back"><button class="say" data-act="say" data-arg="${esc(c.ex || c.say)}">${I.speaker}</button>
          <div class="pos" style="margin:0 0 8px">${esc(c.front)}</div><div class="tr">${esc(c.back)}</div>
          ${c.ex ? `<div class="exe">${guil(c.ex)}</div>` : ''}${c.exFr ? `<div class="exf">${fmt(c.exFr)}</div>` : ''}</div>
      </div></div>
    </div>
    <div class="quiz-foot"><div class="in">${F.flipped
      ? `<div class="grid2"><button class="btn btn-red" data-act="card" data-arg="0">😅 À revoir</button><button class="btn btn-green" data-act="card" data-arg="1">😎 Je savais</button></div>`
      : `<button class="btn btn-gold" data-act="flip">Voir la réponse</button>`}</div></div></div>`;
  if (speak && c.say) tts.say(c.say, 'W');
}
function cardAnswer(knew) {
  const c = F.cards[F.i];
  const s = S();
  const cur = s.cards[c.key] || { box: 0, due: dayNum() };
  if (knew) { cur.box = Math.min(5, cur.box + 1); F.known++; addXp(3); haptic(); sfx.ok(); }
  else {
    cur.box = 0; addXp(1); haptic(2);
    if (!F.again.has(c.key)) { F.again.add(c.key); F.cards.push(c); }
  }
  cur.due = dayNum() + INTERVALS[cur.box];
  s.cards[c.key] = cur;
  const d = store.day();
  d.cards = (d.cards || 0) + 1;
  checkDay();
  store.save();
  F.i++; F.flipped = false;
  if (F.i >= F.cards.length) return finishCards();
  renderCard(true);
}
function finishCards() {
  const f = F;
  tts.stop();
  f.onEnd?.(f);
  checkBadges();
  confetti(90); sfx.win();
  layer().innerHTML = `<div class="quiz"><div class="quiz-body" style="padding-top:calc(var(--safe-t) + 40px)"><div class="result">
    <div style="font-size:70px">🃏</div><h1 class="h1" style="margin-top:10px">Cartes terminées !</h1>
    <p class="sub" style="margin-top:8px">${f.total} carte${f.total > 1 ? 's' : ''} révisée${f.total > 1 ? 's' : ''} · ${f.again.size ? `${f.again.size} à revoir bientôt` : 'tout est su, bravo'}</p>
    <p class="small muted" style="margin-top:12px">Les mots reviendront au bon moment : demain, dans 3 jours, puis 1 semaine…</p>
    <div class="cta-stack">${f.next ? `<button class="btn btn-gold" data-act="${f.next[0]}">${f.next[1]}</button>` : ''}
    <button class="btn btn-dark" data-act="close-quiz">Terminer</button></div></div></div></div>`;
  F = null;
}

/* =========================================================================
   Feuilles (dialogues)
   ========================================================================= */
function sheet(html) {
  closeSheets();
  const bg = document.createElement('div');
  bg.className = 'sheet-bg';
  bg.dataset.act = 'close-sheet-bg';
  bg.innerHTML = `<div class="sheet" role="dialog"><div class="grab"></div>${html}</div>`;
  document.getElementById('sheets').appendChild(bg);
  return bg;
}
const closeSheets = () => { document.getElementById('sheets').innerHTML = ''; };

/* =========================================================================
   Actions
   ========================================================================= */
function startSession(arg, extra = {}) {
  const i = String(arg).indexOf(':');
  const kind = i < 0 ? String(arg) : String(arg).slice(0, i), param = i < 0 ? undefined : String(arg).slice(i + 1);
  if (kind === 'mistakes' && !Object.keys(S().mistakes).length) { if (!extra.mission) toast('Ton carnet d\'erreurs est vide, bravo !', '🎉'); return false; }
  const sess = SESS[kind]?.(param);
  if (!sess) return false;
  if (!sess.steps?.length) { if (!extra.mission) toast('Rien à réviser ici pour l\'instant', '🙌'); return false; }
  Object.assign(sess, extra);
  sess.again = () => startSession(arg);
  sess.kind = kind;
  startQuiz(sess);
  return true;
}
const ACT = {
  start: (arg) => startSession(arg),
  say: (arg, el) => {
    el.classList.add('playing');
    tts.say(arg, el.dataset.spk || 'W').then(() => el.classList.remove('playing'));
  },
  opt: (arg) => answer(Number(arg)),
  'submit-text': () => answerText(),
  tile: (arg) => { if (!Q || Q.cur) return; const i = Number(arg); if (!Q.build.includes(i)) { Q.build.push(i); sfx.tick(); renderQuiz(); } },
  untile: (arg) => { if (!Q || Q.cur) return; Q.build.splice(Number(arg), 1); renderQuiz(); },
  'build-clear': () => { if (!Q || Q.cur) return; Q.build = []; renderQuiz(); },
  joker: () => {
    const st = Q?.steps[Q.i];
    if (!st || Q.cur || !Q.jokers || !st.options) return;
    Q.hide = new Set(shuffle(st.options.map((_, i) => i).filter((i) => i !== st.answer)).slice(0, 2));
    Q.jokers--; haptic(); renderQuiz();
  },
  'go-prof': () => go('#/temps/prof'),
  next: () => nextStep(),
  'exam-next': () => examNext(),
  play: () => {
    const st = Q?.steps[Q.i];
    if (!st) return;
    if (tts.speaking) { tts.stop(); setPlayer(false); return; }
    playCtx(st);
  },
  rate: () => {
    const order = [0.75, 0.9, 1];
    const i = order.indexOf(store.set.rate);
    store.set.rate = order[(i + 1) % order.length];
    store.save();
    const was = tts.speaking;
    renderQuiz();
    if (was) setPlayer(true);
  },
  help: () => { Q.help = !Q.help; const was = tts.speaking; renderQuiz(); if (was) setPlayer(true); },
  quit: () => {
    if (!Q.answers.length || Q.finished) return closeQuiz();
    const bg = sheet(`<h2 class="h2">Quitter la session ?</h2><p class="sub" style="margin-top:8px">Tes réponses déjà données sont gardées.</p>
      <div class="cta-stack"><button class="btn btn-red" data-act="quit-yes">Quitter</button><button class="btn btn-dark" data-act="close-sheet">Continuer</button></div>`);
    return bg;
  },
  'quit-yes': () => { closeSheets(); if (Q?.mode === 'exam' && Q.answers.length) { finishQuiz(); return; } closeQuiz(); },
  'close-quiz': () => closeQuiz(),
  'redo-wrong': () => {
    const steps = Q.answers.filter((a) => !a.ok).map((a) => stepById(a.step.id) || a.step);
    closeQuiz();
    startQuiz({ title: 'Mes erreurs', steps });
  },
  again: () => { const fn = Q.again; closeQuiz(); fn(); },
  'open-lesson': (arg) => {
    if (String(arg).startsWith('t:')) { sheet(TEMPS.ficheHtml(arg.slice(2), { sheet: true })); return; }
    const bg = sheet(`<div id="sheet-lesson">${screenLesson(arg).replace(/data-go="#\/cours"/, 'data-act="close-sheet"')}</div>`);
    bg.querySelectorAll('[data-act="start"]').forEach((b) => b.remove());
  },
  'close-sheet': () => closeSheets(),
  'close-sheet-bg': (arg, el, e) => { if (e.target === el) closeSheets(); },
  'hide-install': () => { try { localStorage.setItem('pepite-install-hide', '1'); } catch { /* */ } render(); },
  'exam-intro': () => sheet(`<div style="font-size:44px">📝</div><h2 class="h2" style="margin-top:8px">Mini TOEIC blanc</h2>
    <p class="sub" style="margin-top:8px">32 questions dans l'ordre du vrai test : Listening (Parts 2, 3, 4) puis Reading (Parts 5, 6, 7).
    <b>20 minutes</b>, une seule écoute, pas de correction avant la fin. À la fin : ton score estimé sur 990.</p>
    <p class="small muted" style="margin-top:10px">🔊 Mets le son et un casque si possible.</p>
    <div class="cta-stack"><button class="btn btn-gold" data-act="exam-go">C'est parti</button><button class="btn btn-dark" data-act="close-sheet">Plus tard</button></div>`),
  'exam-go': () => { closeSheets(); startSession('exam'); },
  'pick-topic': () => sheet(`<h2 class="h2">Choisis un thème</h2><p class="sub" style="margin:6px 0 12px">15 QCM, du plus facile au plus dur.</p>
    <div class="list">${TOPICS.map((t) => { const m = mastery(t.id); return `<button class="item" data-act="topic-go" data-arg="${t.id}"><span class="ic">${topicOf(t.id).emoji}</span>
    <span class="tx"><span class="t">${esc(topicOf(t.id).title)}</span><span class="d">${m == null ? 'Pas encore testé' : `Maîtrise ${m} %`}</span></span>${I.chev}</button>`; }).join('')}</div>`),
  'topic-go': (arg) => { closeSheets(); startSession('p5:' + arg); },
  // fiche du jour
  'fiche-read': () => { const f = ensureFiche(); f.step = Math.max(f.step, 1); store.save(); ACT['fiche-cards'](); },
  'fiche-cards': () => {
    const f = ensureFiche();
    f.step = Math.max(f.step, 1);
    store.save();
    startCards({ title: '5 mots du jour', cards: f.words.map((id) => cardFromKey('w:' + id)),
      onEnd: (fc) => { const ff = S().fiche; ff.step = Math.max(ff.step, 2); store.save(); fc.next = ['fiche-quiz', '✍️ Le quiz du jour']; } });
  },
  'fiche-quiz': () => {
    if (F || Q) { F = null; if (Q) clearInterval(Q.timer); Q = null; }
    startQuiz(ficheQuiz());
  },
  // cartes
  flip: () => { if (!F) return; F.flipped = !F.flipped; renderCard(false); },
  card: (arg) => cardAnswer(arg === '1'),
  'cards-quit': () => { F = null; closeQuiz(); },
  'cards-due': () => startCards({ title: 'Révision du jour', cards: shuffle(dueCards()).slice(0, 25).map(cardFromKey) }),
  'cards-new': () => {
    const fresh = D.words.filter((w) => !S().cards['w:' + w.id]).sort((a, b) => a.level - b.level || Math.random() - 0.5);
    startCards({ title: '10 nouveaux mots', cards: fresh.slice(0, 10).map((w) => cardFromKey('w:' + w.id)) });
  },
  'cards-theme': (arg) => {
    const ws = D.words.filter((w) => w.theme === arg);
    const due = ws.filter((w) => S().cards['w:' + w.id]?.due <= dayNum());
    const fresh = ws.filter((w) => !S().cards['w:' + w.id]);
    const pickW = [...due, ...fresh].slice(0, 10);
    startCards({ title: D.themes.find((t) => t.id === arg)?.name || 'Vocabulaire',
      cards: (pickW.length ? pickW : shuffle(ws).slice(0, 10)).map((w) => cardFromKey('w:' + w.id)) });
  },
  'cards-list': (arg) => {
    const src = arg === 'fa' ? D.fauxAmis.map((f) => 'fa:' + f.en) : arg === 'pv' ? D.phrasal.map((p) => 'pv:' + p.en) : D.irregular.map((v) => 'irr:' + v[0]);
    const rank = (k) => (S().cards[k] ? (S().cards[k].due <= dayNum() ? 0 : 2) : 1);
    const keys = src.map((k) => [k, rank(k) + Math.random()]).sort((a, b) => a[1] - b[1]).slice(0, 10).map((x) => x[0]);
    startCards({ title: arg === 'fa' ? 'Faux amis' : arg === 'pv' ? 'Phrasal verbs' : 'Verbes irréguliers', cards: keys.map(cardFromKey) });
  },
  // réglages
  set: (arg) => {
    const [k, v] = arg.split('=');
    store.set[k] = isNaN(Number(v)) ? v : Number(v);
    if (k === 'accent') tts.map = {};
    store.save(); applyLook(); render();
  },
  toggle: (arg) => { store.set[arg] = !store.set[arg]; store.save(); applyLook(); setAudioSession(); unlockAudio(); render(); },
  'test-voice': () => { sfx.ok(); return tts.speak([
    { s: 'W', text: 'Hello! Welcome to your daily TOEIC practice.' },
    { s: 'M', text: 'Thanks. Could you tell me where the meeting is being held?' },
    { s: 'W2', text: 'It has been moved to conference room B.' },
  ]); },
  'ask-name': () => sheet(`<h2 class="h2">Ton prénom</h2><input id="name-in" type="text" value="${esc(store.set.name)}" maxlength="20" autocomplete="given-name"
    style="width:100%;margin-top:14px;background:var(--card-2);border:1px solid var(--line-2);border-radius:12px;padding:12px;font-size:17px;color:var(--text)">
    <div class="cta-stack"><button class="btn btn-gold" data-act="save-name">Enregistrer</button></div>`),
  'save-name': () => { store.set.name = document.getElementById('name-in').value.trim().slice(0, 20); store.save(); closeSheets(); render(); },
  export: async () => {
    const code = store.export();
    try { await navigator.clipboard.writeText(code); toast('Code copié ! Colle-le dans Notes', '📋'); }
    catch { sheet(`<h2 class="h2">Ton code de sauvegarde</h2><p class="sub" style="margin:6px 0 10px">Copie-le et garde-le dans Notes.</p><textarea readonly>${esc(code)}</textarea>`); }
  },
  import: () => sheet(`<h2 class="h2">Restaurer une sauvegarde</h2><p class="sub" style="margin:6px 0 10px">Colle ton code ici. Ta progression actuelle sera remplacée.</p>
    <textarea id="import-in" placeholder="Code de sauvegarde"></textarea><div class="cta-stack"><button class="btn btn-gold" data-act="import-go">Restaurer</button></div>`),
  'import-go': () => {
    try { store.import(document.getElementById('import-in').value); closeSheets(); render(); toast('Progression restaurée', '✅'); }
    catch { toast('Ce code ne marche pas', '⚠️'); }
  },
  reset: () => sheet(`<h2 class="h2">Tout remettre à zéro ?</h2><p class="sub" style="margin-top:8px">Pépites, série, statistiques, cartes : tout sera effacé. Impossible d'annuler.</p>
    <div class="cta-stack"><button class="btn btn-red" data-act="reset-go">Oui, tout effacer</button><button class="btn btn-dark" data-act="close-sheet">Annuler</button></div>`),
  'reset-go': () => { store.reset(); closeSheets(); go('#/'); toast('C\'est reparti de zéro', '🌱'); },
};

/* =========================================================================
   Démarrage
   ========================================================================= */
function bind() {
  const root = document.getElementById('app');
  document.addEventListener('touchend', unlockAudio, { capture: true, passive: true });
  document.addEventListener('click', unlockAudio, true);
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-go],[data-act]');
    if (!el || el.disabled) return;
    if (el.dataset.go) { e.preventDefault(); closeSheets(); go(el.dataset.go); return; }
    const fn = ACT[el.dataset.act];
    if (fn) {
      // un bouton « écouter » posé sur une carte ne doit pas la retourner
      if (el.dataset.act !== 'flip' || !e.target.closest('[data-act="say"]')) e.stopPropagation();
      fn(el.dataset.arg, el, e);
    }
  });
  root.addEventListener('input', (e) => {
    const k = e.target.dataset.input;
    if (k === 'tin') { if (Q) Q.draft = e.target.value; return; }
    if (INPUT[k]) { INPUT[k](e.target, e); return; }
    if (k === 'irr-filter') {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('#irr-table tr').forEach((tr) => { tr.style.display = !q || tr.dataset.k.includes(q) ? '' : 'none'; });
    }
  });
  root.addEventListener('change', (e) => {
    const k = e.target.dataset.input;
    if (k === 'examDate') { store.set.examDate = e.target.value; store.save(); toast('Date enregistrée', '📅'); if (location.hash === '#/profil/plan') render(); }
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'tin') { e.preventDefault(); answerText(); }
  });
  // touches d'aide (apostrophe, n't…) : on insère sans fermer le clavier
  const ins = (e) => {
    const k = e.target.closest?.('[data-ins]');
    if (!k) return;
    e.preventDefault();
    const inp = document.getElementById('tin');
    if (!inp || inp.disabled) return;
    const a = inp.selectionStart ?? inp.value.length, b = inp.selectionEnd ?? inp.value.length;
    inp.value = inp.value.slice(0, a) + k.dataset.ins + inp.value.slice(b);
    const pos = a + k.dataset.ins.length;
    inp.setSelectionRange?.(pos, pos);
    if (Q) Q.draft = inp.value;
    inp.focus();
  };
  root.addEventListener('touchstart', ins, { passive: false });
  root.addEventListener('mousedown', ins);
  addEventListener('hashchange', () => { closeSheets(); render(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { store.saveNow(); tts.stop(); }
    else if (!Q && !F) render(); // nouveau jour, nouvelle fiche
  });
}
function applyLook() {
  const st = store.set;
  const dark = st.theme === 'dark' || (st.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.body.classList.toggle('size-l', st.size === 'l');
  document.body.classList.toggle('size-xl', st.size === 'xl');
  document.body.classList.toggle('calm', !!st.calm);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#141B2B' : '#EEF2F7');
}
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !Q && !F) location.reload();
  });
}
const INPUT = {};
const C = {
  D, S, ROUTES, ACT, SESS, RESOLVE, INPUT, BADGES, I, NUGGET, SECTION,
  leastSeen, pct, mistakeSteps, stepById, startQuiz, startSession, startCards, sheet, closeSheets, closeQuiz,
  go, render, layer, backBtn, sayBtn, addXp, checkBadges, learnTabs, inQuiz: () => !!(Q || F), streak: () => streakInfo(),
};
async function main() {
  store.load();
  for (const k of ['history', 'grades']) if (!Array.isArray(S()[k])) S()[k] = [];
  for (const k of ['favs', 'memo', 'prof', 'games']) if (!S()[k] || typeof S()[k] !== 'object') S()[k] = {};
  applyLook();
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyLook);
  tts.init();
  TEMPS.install(C);
  OUTILS.install(C);
  bind();
  const params = new URLSearchParams(location.search);
  await Promise.all([loadData(), TEMPS.loadTemps()]);
  if (!D.p5.length && !D.words.length) {
    view().innerHTML = `<div class="empty"><div class="e">📡</div>Impossible de charger les exercices.<br>Vérifie ta connexion, puis rouvre l'appli.</div>`;
    return;
  }
  if (params.get('fiche') && !location.hash) location.hash = '#/fiche';
  render();
  OUTILS.firstRun();
  TEMPS.focusNews();
  registerSW();
}
main();
