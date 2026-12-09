// Pépite TOEIC — module « Les temps » (présent & passé) : frise, fiches, duels, conjugueur,
// QCM du prof, exercices (taper, remettre dans l'ordre, dictée, trouver l'erreur…) et jeux.
import { esc, fmt, fmtGap, dayKey, dayNum, hash, shuffle, shuffleOptions, rng, store, tts, sfx, haptic, confetti, toast } from './lib.js';

let C; // le cœur de l'appli (fourni par app.js)
const S = () => store.s;

/* =========================================================================
   Référentiel
   ========================================================================= */
export const ORDER = ['ps', 'pc', 'pp', 'ppc', 'pas', 'pco', 'pap', 'papc'];
export const TN = {
  ps: 'Present simple', pc: 'Present continuous', pp: 'Present perfect', ppc: 'Present perfect continuous',
  pas: 'Past simple (prétérit)', pco: 'Past continuous', pap: 'Past perfect', papc: 'Past perfect continuous',
};
const SHORT = { ps: 'Présent simple', pc: 'Présent be + -ing', pp: 'Present perfect', ppc: 'Present perf. continu',
  pas: 'Prétérit', pco: 'Prétérit be + -ing', pap: 'Past perfect', papc: 'Past perf. continu' };
export const FAM = { ps: 'pres', pc: 'pres', pp: 'pres', ppc: 'pres', pas: 'past', pco: 'past', pap: 'past', papc: 'past' };
const CONF = { ps: ['pc', 'pp', 'pas'], pc: ['ps', 'pco', 'ppc'], pp: ['pas', 'ppc', 'pap'], ppc: ['pp', 'pc', 'papc'],
  pas: ['pp', 'pco', 'pap'], pco: ['pas', 'pc', 'papc'], pap: ['pas', 'pp', 'papc'], papc: ['pap', 'ppc', 'pco'] };
export const T = { tenses: {}, duels: [], fdt: [], prof: [], course: {}, mini: [], duelQuiz: {}, glossary: [],
  mcq: [], type: [], error: [], which: [], translate: [], stories: [], sentences: [], signals: [], ed: [], stative: [] };

export async function loadTemps() {
  const files = ['tenses', 'tenses-course', 'tq-mcq', 'tq-type', 'tq-error', 'tq-mixed', 'tq-basics'];
  const res = await Promise.allSettled(files.map((f) => fetch(`data/${f}.json`).then((r) => (r.ok ? r.json() : Promise.reject()))));
  const get = (f) => { const r = res[files.indexOf(f)]; return r.status === 'fulfilled' ? r.value : null; };
  const base = get('tenses') || {}, course = get('tenses-course') || {}, mixed = get('tq-mixed') || {}, basics = get('tq-basics') || {};
  for (const t of base.tenses || []) T.tenses[t.id] = { ...t, ...(course.tenses?.[t.id] || {}) };
  T.duels = [...(base.duels || []), ...(course.duels || []).map((d) => ({ ...d, a: { name: d.a.name, text: `${d.a.text}\n*${d.a.ex}*` }, b: { name: d.b.name, text: `${d.b.text}\n*${d.b.ex}*` } }))];
  T.fdt = base.questions || []; T.prof = base.prof || [];
  T.mini = course.mini || []; T.duelQuiz = course.duelQuiz || {}; T.glossary = course.glossary || [];
  T.mcq = get('tq-mcq') || []; T.type = get('tq-type') || []; T.error = get('tq-error') || [];
  T.which = mixed.which || []; T.translate = mixed.translate || []; T.stories = mixed.stories || [];
  T.sentences = basics.sentences || []; T.signals = basics.signals || []; T.ed = basics.edVerbs || []; T.stative = basics.stative || [];
}

/* =========================================================================
   Vérification des réponses tapées (contractions, apostrophes, sujet tapé en trop…)
   ========================================================================= */
export function norm(x) {
  x = String(x ?? '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.!?;,:«»"]+/g, ' ').replace(/\s+/g, ' ').trim();
  x = x.replace(/\bcan't\b/g, 'cannot').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not')
    .replace(/\b(do|does|did|have|has|had|is|are|was|were)nt\b/g, '$1 not')
    .replace(/'ve\b/g, ' have').replace(/'re\b/g, ' are').replace(/'m\b/g, ' am').replace(/'d\b/g, ' had');
  return x.replace(/\s+/g, ' ').trim();
}
const variants = (x) => { const n = norm(x); return /'s\b/.test(n) ? [n.replace(/'s\b/g, ' is'), n.replace(/'s\b/g, ' has')].map((s) => s.replace(/\s+/g, ' ')) : [n]; };
export function matchAns(user, answers) {
  const us = variants(user);
  if (!us[0]) return false;
  return answers.some((a) => {
    const n = norm(a).replace(/^'/, '');
    return us.some((u) => u === n || (u.endsWith(' ' + n) && u.slice(0, -n.length).trim().split(' ').length <= 2));
  });
}
const words = (s) => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[.!?;,:«»"]+/g, ' ').split(/\s+/).filter(Boolean);
/** Dictée : compare mot à mot, renvoie le HTML de la correction. */
function diffHtml(user, expected) {
  const a = words(expected), b = words(user);
  const L = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const keep = new Set();
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { keep.add(i); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  const orig = String(expected).split(/\s+/);
  return orig.map((w, i) => `<span class="${keep.has(i) ? 'w-ok' : 'w-miss'}">${esc(w)}</span>`).join(' ');
}

/* =========================================================================
   Conjugueur
   ========================================================================= */
const DOUBLE_EX = new Set(['prefer', 'refer', 'occur', 'admit', 'permit', 'regret', 'commit', 'control', 'transfer', 'submit',
  'omit', 'equip', 'patrol', 'compel', 'propel', 'travel', 'cancel', 'label', 'signal', 'quarrel', 'level', 'upset', 'forbid', 'begin', 'forget']);
const doubles = (v) => DOUBLE_EX.has(v) || /^[^aeiou]*[aeiou][bcdfgklmnprstvz]$/.test(v);
export const edForm = (v) => (/e$/.test(v) ? v + 'd' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ied' : doubles(v) ? v + v.at(-1) + 'ed' : v + 'ed');
export const ingForm = (v) => (v === 'be' ? 'being' : /ie$/.test(v) ? v.slice(0, -2) + 'ying' : /[^eoy]e$/.test(v) && v.length > 2 ? v.slice(0, -1) + 'ing' : doubles(v) ? v + v.at(-1) + 'ing' : v + 'ing');
export const s3Form = (v) => ({ have: 'has', be: 'is', do: 'does', go: 'goes' }[v] || (/(s|sh|ch|x|z|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's'));
const firstAlt = (s) => String(s).split('/')[0].trim();
function verbForms(input) {
  let v = String(input).trim().toLowerCase().replace(/^to\s+/, '').replace(/[^a-z' -]/g, '');
  const D = C.D;
  let irr = D.irregular.find((x) => x[0] === v);
  let fromFr = null;
  if (!irr && !/^[a-z]+$/.test(v)) return null;
  if (!irr) { // un verbe français ? (« aller » → go)
    const f = D.irregular.find((x) => x[3].toLowerCase().split(/[,(]/).map((s) => s.trim()).includes(v));
    if (f) { irr = f; fromFr = v; v = f[0]; }
  }
  if (!v || v.length < 2) return null;
  return { base: v, s3: s3Form(v), ing: ingForm(v), past: irr ? firstAlt(irr[1]) : edForm(v), pp: irr ? firstAlt(irr[2]) : edForm(v),
    irr: !!irr, fr: irr?.[3], pastAll: irr?.[1], ppAll: irr?.[2], fromFr };
}
const PERSONS = [['I', '1s'], ['you', '2'], ['he', '3s'], ['she', '3s'], ['it', '3s'], ['we', 'p'], ['they', 'p']];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
function conjugate(f, [subj, k], t) {
  const S1 = cap(subj), s = subj === 'I' ? 'I' : subj, is3 = k === '3s', is1 = k === '1s';
  const be = is1 ? 'am' : is3 ? 'is' : 'are', beN = is1 ? 'am not' : is3 ? "isn't" : "aren't";
  const was = is1 || is3 ? 'was' : 'were';
  const have = is3 ? 'has' : 'have', haveN = is3 ? "hasn't" : "haven't";
  const b = f.base, isBe = b === 'be';
  switch (t) {
    case 'ps': return isBe ? [`${S1} **${be}**`, `${S1} **${beN}**`, `**${cap(be)}** ${s}…?`]
      : [`${S1} **${is3 ? f.s3 : b}**`, `${S1} **${is3 ? "doesn't" : "don't"} ${b}**`, `**${is3 ? 'Does' : 'Do'}** ${s} **${b}**?`];
    case 'pc': return [`${S1} **${be} ${f.ing}**`, `${S1} **${beN} ${f.ing}**`, `**${cap(be)}** ${s} **${f.ing}**?`];
    case 'pp': return [`${S1} **${have} ${f.pp}**`, `${S1} **${haveN} ${f.pp}**`, `**${cap(have)}** ${s} **${f.pp}**?`];
    case 'ppc': return [`${S1} **${have} been ${f.ing}**`, `${S1} **${haveN} been ${f.ing}**`, `**${cap(have)}** ${s} **been ${f.ing}**?`];
    case 'pas': return isBe ? [`${S1} **${was}**`, `${S1} **${was}n't**`, `**${cap(was)}** ${s}…?`]
      : [`${S1} **${f.past}**`, `${S1} **didn't ${b}**`, `**Did** ${s} **${b}**?`];
    case 'pco': return [`${S1} **${was} ${f.ing}**`, `${S1} **${was}n't ${f.ing}**`, `**${cap(was)}** ${s} **${f.ing}**?`];
    case 'pap': return [`${S1} **had ${f.pp}**`, `${S1} **hadn't ${f.pp}**`, `**Had** ${s} **${f.pp}**?`];
    case 'papc': return [`${S1} **had been ${f.ing}**`, `${S1} **hadn't been ${f.ing}**`, `**Had** ${s} **been ${f.ing}**?`];
    default: return ['', '', ''];
  }
}

/* =========================================================================
   Frise (schéma de chaque temps)
   ========================================================================= */
let tlId = 0;
function wave(x1, x2, y) { let d = `M${x1} ${y}`; for (let x = x1; x < x2; x += 12) d += ' q3 -7 6 0 q3 7 6 0'; return `<path class="wv" d="${d}"/>`; }
export function timeline(id) {
  const k = ++tlId, fam = FAM[id], ref = fam === 'past';
  const m = `<defs><marker id="ah${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--cf)"/></marker></defs>`;
  let g = `<line x1="10" y1="52" x2="284" y2="52" class="ax"/><path d="M284 47L293 52L284 57" class="ax" fill="none"/>
  <line x1="228" y1="38" x2="228" y2="64" class="now"/><text x="228" y="80" class="lb" text-anchor="middle">maintenant</text>`;
  if (ref) g += '<line x1="140" y1="38" x2="140" y2="64" class="ref"/><text x="140" y="80" class="lb" text-anchor="middle">moment passé</text>';
  const A = `marker-end="url(#ah${k})"`;
  const e = {
    ps: [30, 70, 110, 150, 190, 228, 266].map((x) => `<circle class="ev" cx="${x}" cy="52" r="5"/>`).join('') + '<text x="148" y="26" class="tag" text-anchor="middle">toujours, souvent</text>',
    pc: wave(196, 258, 52) + '<text x="228" y="26" class="tag" text-anchor="middle">en ce moment</text>',
    pp: `<circle class="ev" cx="80" cy="52" r="7"/><text x="80" y="34" class="tag" text-anchor="middle">quand ? peu importe</text><path class="arr" d="M88 46 Q158 6 222 44" ${A}/>`,
    ppc: wave(64, 226, 52) + '<circle class="ev" cx="64" cy="52" r="5"/><text x="146" y="26" class="tag" text-anchor="middle">depuis… et ça dure</text>',
    pas: '<circle class="ev" cx="100" cy="52" r="8"/><text x="100" y="32" class="tag" text-anchor="middle">fini, daté</text>',
    pco: wave(66, 196, 52) + '<path d="M140 20 l-6 12 h8 l-5 12" fill="none" class="now" stroke-linejoin="round"/><text x="92" y="28" class="tag" text-anchor="middle">en cours</text>',
    pap: `<circle class="ev" cx="58" cy="52" r="7"/><text x="58" y="32" class="tag" text-anchor="middle">① avant</text><path class="arr" d="M66 46 Q100 18 132 44" ${A}/><circle cx="140" cy="52" r="5" class="ink"/><text x="180" y="32" class="tag" text-anchor="middle">② ensuite</text>`,
    papc: wave(40, 134, 52) + '<circle class="ev" cx="40" cy="52" r="5"/><text x="88" y="26" class="tag" text-anchor="middle">durée jusqu\'à ce moment</text>',
  }[id];
  return `<svg class="tl ${fam}" viewBox="0 0 300 88" role="img" aria-label="Frise : ${TN[id]}">${m}${g}${e}</svg>`;
}

/* =========================================================================
   Étapes de quiz
   ========================================================================= */
const base = (tense, id) => ({ id, section: 'temps', topic: 't:' + tense, tense });
const r0 = (id) => rng(hash(id + dayKey()));
const stepMcq = (q) => ({ ...base(q.tense, 'tq:' + q.id), kind: 'tq', gap: true, level: q.level,
  q: q.q, ...shuffleOptions(q.options, q.answer, r0(q.id)), explain: q.explain });
const stepFdtMcq = (q) => ({ ...base(q.tense, 'fm:' + q.id), kind: 'tq', gap: true,
  q: q.q, ...shuffleOptions([q.answers[0].trim(), ...q.traps], 0, r0(q.id)), explain: q.explain });
const typeStep = (tense, id, q, answers, explain) => ({ ...base(tense, id), kind: 'ttype', input: 'type', gap: true, q, explain,
  expected: answers[0], check: (v) => matchAns(v, answers), ph: 'Tape la forme du verbe…' });
const stepType = (q) => typeStep(q.tense, 'tt:' + q.id, q.q, q.answers, q.explain);
const stepFdtType = (q) => typeStep(q.tense, 'ft:' + q.id, q.q, q.answers.map((a) => a.trim()), q.explain);
const stepProf = (p) => ({ id: 'prof:' + p.n, section: 'temps', kind: 'tq', gap: true, profN: p.n, q: p.q, options: p.options, answer: p.answer,
  explain: p.explain, label: `Question ${p.n} du prof`, onAnswer: (ok) => { S().prof[p.n] = ok ? 1 : 0; } });
function stepWhich(w) {
  const opts = [w.tense, ...CONF[w.tense]];
  return { ...base(w.tense, 'tw:' + w.id), kind: 'twhich', q: 'Quel est le temps du verbe en gras ?', qHtml: () => `<span class="hint">Quel est le temps du verbe en gras ?</span>${fmt(w.s)}`,
    ...shuffleOptions(opts.map((t) => TN[t]), 0, r0(w.id)), explain: w.explain, review: fmt(w.s) };
}
const stepTrans = (r) => ({ ...base(r.tense, 'tr:' + r.id), kind: 'ttrans', q: `Comment traduire : « ${r.fr} » ?`,
  qHtml: () => `<span class="hint">Choisis la bonne traduction</span><div class="frq">${esc(r.fr)}</div>`,
  options: r.options, answer: r.answer, explain: r.explain, review: `« ${esc(r.fr)} »` });
function stepError(e) {
  const L = ['A', 'B', 'C', 'D'];
  const html = (done) => e.parts.map((p, i) => `<span class="seg-u ${done && i === e.wrong ? 'bad' : ''}">${esc(p)}<sub>${L[i]}</sub></span>`).join(' ');
  return { ...base(e.tense, 'te:' + e.id), kind: 'terror', q: e.parts.join(' '),
    qHtml: (done) => `<span class="hint">Quel morceau contient une erreur ?</span>${html(done)}`,
    options: e.parts, answer: e.wrong, answerLabel: 'L\'erreur était dans', explain: `Correction : ~${e.parts[e.wrong]}~ → **${e.fix}**\n${e.explain}`.replace(/~(.+?)~/, '« $1 »'),
    review: esc(e.parts.map((p, i) => (i === e.wrong ? e.fix : p)).join(' ')) };
}
const LOWER_OK = /^(the|a|an|she|he|we|they|you|it|my|our|his|her|their|your|this|that|these|those|have|has|had|did|do|does|was|were|is|are|am|how|what|where|when|why|who|which|there|people|nobody|everyone|someone|last|yesterday)$/i;
function stepBuild(s) {
  const end = (s.en.match(/[.?!]$/) || ['.'])[0];
  const toks = s.en.replace(/[.?!]$/, '').split(/\s+/);
  const tiles = toks.map((w, i) => (i === 0 && LOWER_OK.test(w) ? w.toLowerCase() : w));
  const order = shuffle(tiles.map((_, i) => i), r0(s.id));
  if (order.every((x, i) => x === i) && order.length > 1) order.reverse();
  return { ...base(s.tense, 'tb:' + s.id), kind: 'tbuild', input: 'build', q: s.fr, tiles, order, end,
    qHtml: () => `<span class="hint">Remets les mots dans l'ordre pour traduire :</span><div class="frq">${esc(s.fr)}</div>`,
    expected: s.en, check: (v) => norm(v) === norm(tiles.join(' ')),
    explain: `*${TN[s.tense]}* · ${s.fr}`, sayAfter: s.en, review: esc(s.fr) };
}
const stepDictee = (s) => ({ ...base(s.tense, 'td:' + s.id), kind: 'tdictee', input: 'dictee', q: 'Écoute et écris la phrase', noHelp: true,
  ctx: { type: 'audio', key: 'td:' + s.id, title: 'Dictée', lines: [{ s: hash(s.id) % 2 ? 'W' : 'M', text: s.en, pause: 200 }] },
  expected: s.en, check: (v) => { const a = norm(v), b = norm(s.en); return a === b || variants(v).includes(b); },
  diff: (v) => diffHtml(v, s.en), explain: `${s.fr}\n*${TN[s.tense]}*`, ph: 'Écris ce que tu entends…', sayAfter: s.en, review: esc(s.en) });
function storySteps(st) {
  return st.blanks.map((b) => ({ ...base(b.tense, `st:${st.id}#${b.n}`), kind: 'story', n: b.n,
    q: `Trou **[${b.n}]** : quelle forme de *${b.verb}* ?`, options: b.options, answer: b.answer, explain: b.explain,
    ctx: { type: 'p6', key: 'st:' + st.id, title: st.title, docType: `${st.emoji} Histoire`, text: st.text, blanks: st.blanks } }));
}
function stepTF(q, fillIdx) {
  const ok = fillIdx === q.answer;
  const fill = q.options[fillIdx];
  const sentence = (cls) => fmt(q.q).replace(/_{3,}/, `<span class="fill ${cls}">${esc(fill)}</span>`);
  return { ...base(q.tense, `tf:${q.id}:${fillIdx}`), kind: 'ttf', q: q.q, optsClass: 'duo',
    qHtml: () => `<span class="hint">Cette phrase est-elle correcte ?</span>${sentence('')}`,
    options: ['✓ Correcte', '✗ Fausse'], answer: ok ? 0 : 1,
    explain: `${ok ? 'Oui, c\'est juste.' : `Non : il fallait **${q.options[q.answer]}**.`} ${q.explain}`,
    review: fmtGap(q.q, q.options[q.answer], true) };
}
function stepSignal(sg) {
  const right = sg.tenses[0];
  const others = shuffle(ORDER.filter((t) => !sg.tenses.includes(t)), r0(sg.w)).slice(0, 3);
  return { id: 'sig:' + sg.w, section: 'temps', topic: 't:' + right, kind: 'tsig', q: `« **${sg.w}** » te fait penser à quel temps ?`,
    ...shuffleOptions([right, ...others].map((t) => TN[t]), 0, r0(sg.w + 'o')),
    explain: `**${sg.w}** = ${sg.fr} → ${sg.tenses.map((t) => TN[t]).join(' ou ')}.\n*${sg.ex}*`, sayAfter: sg.ex };
}
const ED_WHY = { t: 'après un son « sourd » (p, k, f, s, ch, sh, x) → /t/', d: 'après une voyelle ou un son « sonore » (l, n, m, r, v, b, g, z…) → /d/', id: 'après un son t ou d, on ajoute une syllabe → /ɪd/' };
const stepEd = (e) => ({ id: 'ed:' + e.v, section: 'temps', topic: 't:pas', kind: 'ted', optsClass: 'tri', sayQ: e.v,
  q: `Comment se prononce la fin de « **${e.v}** » ?`, options: ['/t/', '/d/', '/ɪd/'], answer: ['t', 'd', 'id'].indexOf(e.sound),
  explain: `**${e.base} → ${e.v}** : ${ED_WHY[e.sound]}.`, sayAfter: e.v });
function stepIrrType(v) {
  const [b, p, pp, fr] = v;
  const P = p.split('/').map((x) => x.trim().toLowerCase()), PP = pp.split('/').map((x) => x.trim().toLowerCase());
  return { id: 'it:' + b, section: 'vocab', kind: 'tirr', input: 'type', ph: 'ex : went gone',
    q: `**${b}** (${fr}) : tape le **prétérit** puis le **participe passé**`, expected: `${p} – ${pp}`,
    check: (val) => {
      let w = words(val.replace(/[–—/-]/g, ' '));
      if (w.length === 3 && w[0] === b && !P.includes(b)) w = w.slice(1);
      if (w.length === 3 && P.includes(w[0]) && P.includes(w[1])) w = [w[0], w[2]];
      return w.length === 2 && P.includes(w[0]) && PP.includes(w[1]);
    },
    explain: `**${b} – ${p} – ${pp}** : ${fr}`, sayAfter: `${b}, ${firstAlt(p)}, ${firstAlt(pp)}` };
}
const stepDuelQ = (did, q, i) => ({ id: `dq:${did}:${i}`, section: 'temps', kind: 'tq', gap: true, q: q.q,
  options: q.options, answer: q.answer, explain: q.explain, label: 'Duel' });

/** Recrée une question à partir de son identifiant (carnet d'erreurs, favoris). */
function resolve(id) {
  const [p, ...r] = id.split(':');
  const k = r.join(':');
  const find = (arr, key = 'id') => arr.find((x) => x[key] === k);
  switch (p) {
    case 'tq': { const q = find(T.mcq); return q && stepMcq(q); }
    case 'fm': { const q = find(T.fdt); return q && stepFdtMcq(q); }
    case 'ft': { const q = find(T.fdt); return q && stepFdtType(q); }
    case 'tt': { const q = find(T.type); return q && stepType(q); }
    case 'te': { const q = find(T.error); return q && stepError(q); }
    case 'tw': { const q = find(T.which); return q && stepWhich(q); }
    case 'tr': { const q = find(T.translate); return q && stepTrans(q); }
    case 'tb': { const q = find(T.sentences); return q && stepBuild(q); }
    case 'td': { const q = find(T.sentences); return q && stepDictee(q); }
    case 'prof': { const q = T.prof.find((x) => x.n === Number(k)); return q && stepProf(q); }
    case 'st': { const [sid, n] = k.split('#'); const s = T.stories.find((x) => x.id === sid); return s && storySteps(s).find((x) => x.n === Number(n)); }
    case 'tf': { const [qid, f] = r; const q = T.mcq.find((x) => x.id === qid); return q && stepTF(q, Number(f)); }
    case 'sig': { const s = T.signals.find((x) => x.w === k); return s && stepSignal(s); }
    case 'ed': { const e = T.ed.find((x) => x.v === k); return e && stepEd(e); }
    case 'it': { const v = C.D.irregular.find((x) => x[0] === k); return v && stepIrrType(v); }
    case 'dq': { const [did, i] = r; const q = T.duelQuiz[did]?.[Number(i)]; return q && stepDuelQ(did, q, Number(i)); }
    default: return null;
  }
}

/* =========================================================================
   Sessions
   ========================================================================= */
const ls = (items, n, idOf) => C.leastSeen(items, n, idOf);
const byT = (arr, t) => (t && t !== 'all' ? arr.filter((x) => x.tense === t) : arr);
const tl = (t) => (t && t !== 'all' ? ` · ${SHORT[t]}` : '');
function mixFor(t, n = 12) {
  const parts = [
    ...ls(byT(T.mcq, t), 4, (q) => 'tq:' + q.id).map(stepMcq),
    ...ls(byT(T.fdt, t), 1, (q) => 'fm:' + q.id).map(stepFdtMcq),
    ...ls(byT(T.type, t), 2, (q) => 'tt:' + q.id).map(stepType),
    ...ls(byT(T.which, t), 1, (q) => 'tw:' + q.id).map(stepWhich),
    ...ls(byT(T.error, t), 1, (q) => 'te:' + q.id).map(stepError),
    ...ls(byT(T.translate, t), 1, (q) => 'tr:' + q.id).map(stepTrans),
    ...ls(byT(T.sentences, t), 1, (q) => 'tb:' + q.id).map(stepBuild),
    ...ls(byT(T.fdt, t), 1, (q) => 'ft:' + q.id).map(stepFdtType),
  ];
  return shuffle(parts).slice(0, n);
}
export function weakTenses(k = 3) {
  const m = ORDER.map((t) => [t, S().topics['t:' + t]]);
  const tested = m.filter(([, o]) => o && o.last.length >= 3).sort((a, b) => C.pct(a[1]) - C.pct(b[1])).filter(([, o]) => C.pct(o) < 85).map(([t]) => t);
  const untested = m.filter(([, o]) => !o || o.last.length < 3).map(([t]) => t);
  return [...tested, ...untested].slice(0, k);
}
const grade = (Q) => {
  const n = Q.steps.length, ok = Q.answers.filter((a) => a.ok).length;
  return Math.round((40 * ok) / Math.max(1, n)) / 2;
};
function gradeEnd(kind, xp) {
  return (Q) => {
    const v = grade(Q);
    Q.note20 = v;
    S().grades.push({ d: dayKey(), k: kind, v });
    if (xp) { C.addXp(xp); Q.bonus = xp; }
  };
}
const SESS = {
  't-mix': (t) => ({ title: `Les temps${tl(t)}`, steps: mixFor(t) }),
  't-mcq': (t) => ({ title: `Le bon verbe${tl(t)}`, steps: shuffle([...ls(byT(T.mcq, t), 9, (q) => 'tq:' + q.id).map(stepMcq), ...ls(byT(T.fdt, t), 3, (q) => 'fm:' + q.id).map(stepFdtMcq)]) }),
  't-type': (t) => ({ title: `Conjugue${tl(t)}`, steps: shuffle([...ls(byT(T.type, t), 7, (q) => 'tt:' + q.id).map(stepType), ...ls(byT(T.fdt, t), 3, (q) => 'ft:' + q.id).map(stepFdtType)]) }),
  't-which': (t) => ({ title: 'Quel temps ?', steps: ls(byT(T.which, t), 10, (q) => 'tw:' + q.id).map(stepWhich) }),
  't-error': (t) => ({ title: 'Trouve l\'erreur', steps: ls(byT(T.error, t), 8, (q) => 'te:' + q.id).map(stepError) }),
  't-trans': (t) => ({ title: 'Traduis', steps: ls(byT(T.translate, t), 8, (q) => 'tr:' + q.id).map(stepTrans) }),
  't-build': (t) => ({ title: 'Remets dans l\'ordre', steps: ls(byT(T.sentences, t), 8, (q) => 'tb:' + q.id).map(stepBuild) }),
  't-dictee': (t) => ({ title: 'Dictée', steps: ls(byT(T.sentences, t), 8, (q) => 'td:' + q.id).map(stepDictee) }),
  't-story': (id) => {
    const s = T.stories.find((x) => x.id === id) || ls(T.stories, 1, (x) => `st:${x.id}#1`)[0];
    return s && { title: `${s.emoji} ${s.title}`, steps: storySteps(s), onEnd: (Q) => { const ok = Q.answers.filter((a) => a.ok).length; S().games['st:' + s.id] = Math.max(S().games['st:' + s.id] || 0, ok); } };
  },
  't-weak': () => {
    const w = weakTenses(3);
    return { title: 'Mes points faibles', steps: shuffle([...C.mistakeSteps(4).filter((s) => s.section === 'temps'), ...w.flatMap((t) => mixFor(t, 3))]).slice(0, 12) };
  },
  't-exam': () => {
    const steps = shuffle([
      ...ORDER.flatMap((t) => ls(byT(T.mcq, t), 1, (q) => 'tq:' + q.id)).map(stepMcq),
      ...ls(T.mcq, 4, (q) => 'tq:' + q.id).filter((q) => q.level >= 2).map(stepMcq),
      ...ls(T.type, 4, (q) => 'tt:' + q.id).map(stepType),
      ...ls(T.error, 2, (q) => 'te:' + q.id).map(stepError),
      ...ls(T.which, 2, (q) => 'tw:' + q.id).map(stepWhich),
    ]).slice(0, 20);
    return { title: 'Contrôle blanc · les temps', steps, mode: 'exam', time: 15 * 60, onEnd: gradeEnd('controle', 40) };
  },
  prof: () => ({ title: 'Le QCM du prof', steps: T.prof.map(stepProf), onEnd: gradeEnd('prof-train', 0) }),
  'prof-exam': () => ({ title: 'QCM du prof · mode examen', steps: T.prof.map(stepProf), mode: 'exam', time: 30 * 60, onEnd: gradeEnd('prof', 50) }),
  'prof-wrong': () => ({ title: 'Mes erreurs du QCM du prof', steps: T.prof.filter((p) => S().prof[p.n] === 0).map(stepProf) }),
  diag: () => ({ title: 'Test de niveau', mode: 'exam', time: 12 * 60,
    steps: ORDER.flatMap((t) => [...ls(T.mcq.filter((q) => q.tense === t && q.level === 1), 1, (q) => 'tq:' + q.id), ...ls(T.mcq.filter((q) => q.tense === t && q.level >= 2), 1, (q) => 'tq:' + q.id)]).map(stepMcq),
    onEnd: (Q) => {
      const by = {};
      for (const a of Q.answers) { const o = (by[a.step.tense] ||= { ok: 0, n: 0 }); o.n++; if (a.ok) o.ok++; }
      S().diag = { d: dayKey(), by };
      gradeEnd('diag', 30)(Q);
      Q.diag = by;
    } }),
  survie: () => ({ title: 'Survie', mode: 'survie', lives: 3, recordKey: 'survie',
    steps: shuffle([...T.mcq.map(stepMcq), ...T.fdt.map(stepFdtMcq), ...T.which.map(stepWhich), ...T.translate.map(stepTrans)]) }),
  vf: () => ({ title: 'Vrai ou faux éclair', mode: 'chrono', time: 60, recordKey: 'vf',
    steps: shuffle(T.mcq).map((q, i) => stepTF(q, i % 2 ? q.answer : (q.answer + 1 + (hash(q.id) % 3)) % 4)) }),
  signals: () => ({ title: 'Mots-signaux', steps: ls(T.signals, 10, (s) => 'sig:' + s.w).map(stepSignal) }),
  ed: () => ({ title: 'Le son du -ed', steps: ls(T.ed, 12, (e) => 'ed:' + e.v).map(stepEd) }),
  tm: (list) => {
    const ts = String(list || '').split(',').filter((t) => ORDER.includes(t));
    const per = Math.ceil(15 / Math.max(1, ts.length));
    return { title: ts.map((t) => SHORT[t]).join(' + '), steps: shuffle(ts.flatMap((t) => mixFor(t, per))).slice(0, 15) };
  },
  't-mistakes': () => ({ title: 'Mes erreurs sur les temps', steps: C.mistakeSteps(80).filter((st) => st.section === 'temps' || String(st.id).startsWith('it:')).slice(0, 15) }),
  't-warm': () => ({ title: 'Échauffement', steps: ls(T.mcq.filter((q) => q.level === 1), 10, (q) => 'tq:' + q.id).map(stepMcq) }),
  irrtype: () => ({ title: 'Irréguliers à taper', steps: ls(C.D.irregular, 10, (v) => 'it:' + v[0]).map(stepIrrType) }),
  duel: (id) => {
    const qs = (T.duelQuiz[id] || []).map((q, i) => stepDuelQ(id, q, i));
    const d = T.duels.find((x) => x.id === id);
    return { title: d ? d.title : 'Duel', steps: qs };
  },
};

/* =========================================================================
   Paires (jeu de mémoire)
   ========================================================================= */
let M = null;
function startMemory() {
  const vs = shuffle(C.D.irregular.filter((v) => firstAlt(v[1]) !== v[0])).slice(0, 6);
  const cards = shuffle(vs.flatMap((v, i) => [{ k: i, t: v[0] }, { k: i, t: `${firstAlt(v[1])}\n${firstAlt(v[2])}` }]));
  M = { cards, open: [], done: new Set(), moves: 0, start: Date.now(), lock: false };
  tts.stop();
  document.body.classList.add('immersive');
  renderMemory();
}
function renderMemory() {
  const pairs = M.done.size / 2;
  C.layer().innerHTML = `<div class="quiz"><div class="quiz-top"><button class="icon-btn" data-act="mem-quit" aria-label="Quitter">${C.I.close}</button>
    <div class="bar"><i style="width:${(100 * pairs) / 6}%"></i></div><span class="cnt">${pairs}/6</span></div>
    <div class="quiz-body"><h2 class="h2" style="margin-top:6px">Paires</h2>
    <p class="sub" style="margin:4px 0 10px">Associe chaque verbe à son prétérit et son participe passé. ${M.moves} coup${M.moves > 1 ? 's' : ''}.</p>
    <div class="mem-grid">${M.cards.map((c, i) => {
      const st = M.done.has(i) ? 'done' : M.open.includes(i) ? (M.bad ? 'open bad' : 'open') : '';
      return `<button class="mem ${st}" data-act="mem" data-arg="${i}">${st ? esc(c.t).replace('\n', '<br>') : '<span class="q">?</span>'}</button>`;
    }).join('')}</div></div></div>`;
}
function memTap(i) {
  if (!M || M.lock || M.done.has(i) || M.open.includes(i)) return;
  M.open.push(i);
  sfx.tick();
  if (M.open.length === 2) {
    M.moves++;
    const [a, b] = M.open.map((x) => M.cards[x]);
    if (a.k === b.k) {
      M.open.forEach((x) => M.done.add(x)); M.open = []; haptic(); sfx.ok();
      const v = C.D.irregular.find((x) => x[0] === a.t || x[0] === b.t);
      if (v) tts.say(`${v[0]}, ${firstAlt(v[1])}, ${firstAlt(v[2])}`, 'W');
      if (M.done.size === M.cards.length) return setTimeout(endMemory, 500);
    } else {
      M.bad = true; M.lock = true; haptic(2);
      setTimeout(() => { if (!M) return; M.open = []; M.bad = false; M.lock = false; renderMemory(); }, 850);
    }
  }
  renderMemory();
}
function endMemory() {
  const sec = Math.round((Date.now() - M.start) / 1000);
  const best = S().games.mem;
  const rec = !best || sec < best;
  if (rec) S().games.mem = sec;
  S().games.memN = (S().games.memN || 0) + 1;
  C.addXp(20);
  S().history.push({ d: dayKey(), t: 'Paires', k: 'mem', ok: 6, n: 6 });
  store.save();
  confetti(); sfx.win();
  C.layer().innerHTML = `<div class="quiz"><div class="quiz-body" style="padding-top:calc(var(--safe-t) + 40px)"><div class="result">
    <div style="font-size:64px">🧩</div><h1 class="h1" style="margin-top:10px">${rec ? 'Nouveau record !' : 'Bravo !'}</h1>
    <p class="sub" style="margin-top:8px">6 paires en ${sec} s et ${M.moves} coups${best ? ` · record : ${Math.min(best, sec)} s` : ''}</p>
    <div class="gain">${C.NUGGET('', 22)} +20 pépites</div>
    <div class="cta-stack"><button class="btn btn-gold" data-act="mem-again">Rejouer</button><button class="btn btn-dark" data-act="close-quiz">Terminer</button></div></div></div></div>`;
  M = null;
  C.checkBadges();
}

/* =========================================================================
   Écrans
   ========================================================================= */
const mast = (t) => { const o = S().topics['t:' + t]; return o && o.last.length ? C.pct(o) : null; };
const famOf = (t) => FAM[t];
const exLine = (en, fr, use) => `<div class="ex">${C.sayBtn(en.replace(/\*+/g, ''))}<div><div class="en">${fmt(en)}</div><div class="fr">${fmt(fr)}</div>${use ? `<span class="use">${esc(use)}</span>` : ''}</div></div>`;
const bestGrade = (k) => { const g = S().grades.filter((x) => x.k === k); return g.length ? Math.max(...g.map((x) => x.v)) : null; };
const lastGrade = (k) => S().grades.filter((x) => x.k === k).at(-1)?.v ?? null;
let explorer = 'pp';

const modeBtn = (act, arg, em, title, desc) => `<button class="mode" data-act="${act}" data-arg="${arg}"><span class="em">${em}</span><span class="t">${title}</span><span class="d">${desc}</span></button>`;
const itemBtn = (go, em, bg, title, desc) => `<button class="item" ${go}><span class="ic" style="background:var(${bg})">${em}</span><span class="tx"><span class="t">${title}</span><span class="d">${desc}</span></span>${C.I.chev}</button>`;
const bigCard = (attr, em, bg, title, desc, accent = false) => `<button class="big-card ${accent ? 'accent' : ''}" ${attr}><span class="em" ${bg ? `style="background:var(${bg})"` : ''}>${em}</span><span style="flex:1"><span class="t">${title}</span><span class="d">${desc}</span></span>${C.I.chev}</button>`;
export function masteryCard(title = 'Ta maîtrise des 8 temps') {
  const rows = ORDER.map((t) => {
    const p = mast(t);
    return `<button class="topic-row" style="width:100%;text-align:left;padding:7px 0" data-act="start" data-arg="t-mix:${t}"><span class="nm">${esc(T.tenses[t]?.name || TN[t])}</span>
      <div class="bar ${FAM[t]}"><i style="width:${p ?? 0}%"></i></div><span class="pc">${p == null ? '—' : p + '%'}</span></button>`;
  }).join('');
  return `<div class="label">${title}</div><div class="card" style="padding:10px 16px 14px">${rows}
    <p class="small muted" style="margin-top:8px">Touche un temps pour t'entraîner dessus. « — » = pas encore testé.</p></div>`;
}

/* ---------------- Comprendre (onglet) ---------------- */
function hub() {
  tlId = 0;
  const t = T.tenses[explorer];
  const chip = (id) => `<button class="tchip ${FAM[id]} ${id === explorer ? 'on' : ''}" data-act="t-explore" data-arg="${id}">${esc(T.tenses[id]?.name || TN[id])}</button>`;
  return `<div class="top"><div><h1 class="h1">Comprendre les temps</h1><p class="sub" style="margin-top:6px">Présent et passé : les 8 temps, sur une seule frise</p></div></div>
  ${t ? `<div class="explorer">
    <div class="side-label"><i style="background:var(--past-fill)"></i>Côté passé</div><div class="tchips">${['pas', 'pco', 'pap', 'papc'].map(chip).join('')}</div>
    <div class="side-label"><i style="background:var(--present-fill)"></i>Côté présent</div><div class="tchips">${['ps', 'pc', 'pp', 'ppc'].map(chip).join('')}</div>
    <div class="stage ${FAM[explorer]}"><div class="nm">${esc(t.name)}</div><div class="fr">${esc(t.fr)}</div>${timeline(explorer)}
      <div class="exl">${C.sayBtn(t.ex.en.replace(/\*+/g, ''))}<div><div class="en">${fmt(t.ex.en)}</div><div class="fr">${fmt(t.ex.fr)}</div></div></div>
      <div class="grid2" style="margin-top:14px"><button class="btn btn-gold btn-sm" style="width:100%" data-go="#/temps/fiche/${explorer}">Voir la fiche</button>
      <button class="btn btn-dark btn-sm" style="width:100%" data-act="start" data-arg="t-mix:${explorer}">M'entraîner</button></div>
    </div></div>` : ''}
  <div style="margin-top:14px">${bigCard('data-go="#/temps/arbre"', '🌳', '', 'L\'arbre : trouve le bon temps', 'Réponds à 2 ou 3 questions, l\'appli te dit quel temps utiliser', true)}</div>
  <div class="label">Les cours</div>
  <div class="list">
    ${itemBtn('data-go="#/temps/fiches"', '📚', '--blue-soft', 'Les 8 fiches', 'Formation, emplois, pièges, exemples audio')}
    ${itemBtn('data-go="#/temps/duels"', '🥊', '--red-soft', `Les ${T.duels.length} duels`, 'Les confusions classiques, côte à côte')}
    ${itemBtn('data-go="#/temps/tableau"', '🧮', '--gold-soft', 'La recette des temps', 'Tout le système en un tableau')}
    ${itemBtn('data-go="#/temps/lecons"', '💡', '--violet-soft', `${T.mini.length} mini-leçons`, 'Verbes d\'état, -ed, since/for/ago, used to…')}
  </div>
  <div class="label">Les outils</div>
  <div class="list">
    ${itemBtn('data-go="#/temps/conjugueur"', '⚙️', '--teal-soft', 'Conjugueur', 'N\'importe quel verbe, aux 8 temps')}
    ${itemBtn('data-go="#/temps/antiseche"', '🗒️', '--green-soft', 'Antisèche', 'Une page à relire avant l\'éval')}
    ${itemBtn('data-go="#/outils/glossaire"', '📖', '--violet-soft', 'Glossaire', 'Auxiliaire, participe passé… expliqués simplement')}
    ${itemBtn('data-go="#/vocab/irreguliers"', '📚', '--gold-soft', 'Verbes irréguliers', `Les ${C.D.irregular.length} à connaître, avec le son`)}
  </div>
  ${masteryCard()}`;
}

/* ---------------- S'entraîner (onglet) ---------------- */
export function trainFocus() {
  const profBest = bestGrade('prof'), ctrlBest = bestGrade('controle');
  const profWrong = T.prof.filter((p) => S().prof[p.n] === 0).length;
  const weak = weakTenses(2).filter((x) => mast(x) != null);
  const nMist = tenseMistakes();
  return `<div class="top"><div><h1 class="h1">S'entraîner</h1><p class="sub" style="margin-top:6px">Les temps, rien que les temps</p></div></div>
  <div class="label">Pour ton éval</div>
  ${bigCard('data-go="#/temps/prof"', '📝', '', 'Le QCM du prof', `Les 40 questions de ta feuille${profBest != null ? ` · record ${profBest}/20` : ''}${profWrong ? ` · ${profWrong} à revoir` : ''}`, true)}
  ${bigCard('data-act="t-exam-intro"', '🎯', '--violet-soft', 'Contrôle blanc', `20 questions · 15 min · noté sur 20${ctrlBest != null ? ` · record ${ctrlBest}/20` : ''}`)}
  ${bigCard('data-act="start" data-arg="t-mistakes"', '🩹', '--red-soft', 'Mes erreurs', nMist ? `${nMist} question${nMist > 1 ? 's' : ''} à corriger` : 'Rien à corriger pour l\'instant')}
  ${S().diag ? bigCard('data-act="start" data-arg="t-weak"', '🎚️', '--orange-soft', 'Mes points faibles', weak.length ? 'Surtout : ' + weak.map((x) => SHORT[x]).join(', ') : 'Les temps les moins sûrs')
    : bigCard('data-act="diag-intro"', '🧭', '--green-soft', 'Test de niveau', '16 questions pour savoir quels temps travailler')}
  <div class="label">Exercices</div>
  <div class="mode-grid">
    ${modeBtn('start', 't-mcq', '✅', 'Le bon verbe', 'QCM comme chez ton prof')}
    ${modeBtn('start', 't-type', '⌨️', 'Conjugue', 'Tape toi-même la forme')}
    ${modeBtn('start', 't-which', '🔎', 'Quel temps ?', 'Reconnais le temps')}
    ${modeBtn('start', 't-error', '🕵️', 'Trouve l\'erreur', 'Une faute par phrase')}
    ${modeBtn('start', 't-trans', '🇫🇷', 'Traduis', 'Le bon temps en anglais')}
    ${modeBtn('start', 't-build', '🧱', 'Dans l\'ordre', 'Remets les mots en place')}
    ${modeBtn('start', 't-dictee', '🎧', 'Dictée', 'Écoute et écris')}
    ${modeBtn('', '', '📖', 'Histoires', `${T.stories.length} textes à trous`).replace('data-act="" data-arg=""', 'data-go="#/temps/histoires"')}
    ${modeBtn('pick-tense', '', '🎚️', 'Par temps', 'Choisis un des 8 temps')}
    ${modeBtn('start', 'irrtype', '✍️', 'Irréguliers', 'Tape prétérit + participe')}
  </div>
  <div class="label">Jeux</div>
  <div class="mode-grid">
    ${modeBtn('start', 'survie', '❤️', 'Survie', `3 vies · record ${S().games.survie || 0}`)}
    ${modeBtn('start', 'vf', '⚡', 'Vrai ou faux', `60 s · record ${S().games.vf || 0}`)}
    ${modeBtn('memory', '', '🧩', 'Paires', S().games.mem ? `Record ${S().games.mem} s` : 'Verbes irréguliers')}
    ${modeBtn('start', 'signals', '🚦', 'Mots-signaux', 'since, ago, while…')}
  </div>`;
}
const tenseMistakes = () => Object.keys(S().mistakes).filter((id) => /^(tq|fm|ft|tt|te|tw|tr|tb|td|prof|st|tf|sig|it|dq):/.test(id)).length;

/* ---------------- L'arbre : trouver le bon temps ---------------- */
const TREE = {
  root: { q: 'L\'action se passe quand ?', hint: 'Cherche les mots-signaux. yesterday, last…, ago, in 2020, when I was… → passé. now, every day, since, for, already, yet… → présent.',
    opts: [['Au présent, ou ça dure jusqu\'à maintenant', 'pres'], ['Dans le passé : on raconte, il y a un moment passé', 'past']] },
  pres: { q: 'Au présent, tu veux dire…', opts: [['Une habitude, un fait général, un goût', '=ps', 'always, usually, every day, never'],
    ['Une action en train de se passer, ou temporaire', '=pc', 'now, at the moment, Look!, this week'],
    ['Ça a commencé avant, et ça compte encore maintenant', 'link', 'since, for, already, ever, yet, just, so far']] },
  link: { q: 'Tu insistes sur quoi ?', hint: 'Les verbes d\'état (know, like, want, need…) restent toujours au present perfect simple.',
    opts: [['Le résultat, le nombre de fois, l\'expérience', '=pp', 'already, ever, never, 3 times, so far'],
      ['La durée d\'une activité qui continue', '=ppc', 'for 2 hours, since 8 am, all day, How long…?']] },
  past: { q: 'Dans le passé, c\'est…', opts: [['Une action terminée, à un moment précis', '=pas', 'yesterday, last week, in 2020, ago, then'],
    ['Une action en cours à ce moment-là (le décor)', '=pco', 'while, at 8 pm yesterday, … when the phone rang'],
    ['Une action AVANT une autre action passée', 'before', 'by the time, before, already, after']] },
  before: { q: 'Tu insistes sur quoi ?', opts: [['C\'était déjà fait (le résultat)', '=pap', 'had already left, had never seen'],
    ['La durée de l\'activité jusqu\'à ce moment passé', '=papc', 'had been waiting for 2 hours']] },
};
let treePath = ['root'];
function treeHtml(inSheet = false) {
  const last = treePath.at(-1);
  const crumbs = treePath.slice(0, -1).map((n, i) => {
    const node = TREE[n], next = treePath[i + 1];
    const o = node.opts.find((x) => x[1] === next);
    return `<div class="tree-crumb">✓ ${esc(o ? o[0] : '')}</div>`;
  }).join('');
  let body;
  if (last.startsWith('=')) {
    const id = last.slice(1), t = T.tenses[id];
    body = `<div class="fiche-head ${FAM[id]}" style="margin-top:12px"><div class="kicker" style="color:var(--c)">Le bon temps</div>
      <div class="nm" style="margin-top:6px">${esc(t.name)}</div><div class="fr">${esc(t.fr)}</div>
      <div style="margin-top:10px;font-size:15.5px">${fmt(t.form[0].f)}</div>
      <div style="margin-top:8px;font-weight:700">${fmt(t.ex.en)}</div><div class="small muted">${fmt(t.ex.fr)}</div></div>
      <div class="trap" style="margin-top:10px"><span class="i">⚠️</span><span>${fmt(t.trap)}</span></div>
      <div class="grid2" style="margin-top:14px">${inSheet ? '' : `<button class="btn btn-gold btn-sm" style="width:100%" data-go="#/temps/fiche/${id}">Voir la fiche</button>`}
      <button class="btn btn-dark btn-sm" style="width:100%${inSheet ? ';grid-column:1/-1' : ''}" data-act="tree" data-arg="root">↺ Recommencer</button></div>`;
  } else {
    const n = TREE[last];
    body = `<h2 class="h2" style="margin-top:14px">${esc(n.q)}</h2>${n.hint ? `<p class="small muted" style="margin-top:6px">${esc(n.hint)}</p>` : ''}
      <div class="cta-stack" style="margin-top:14px">${n.opts.map(([l, nx, ex]) => `<button class="tree-opt" data-act="tree" data-arg="${nx}"><b>${esc(l)}</b>${ex ? `<span>${esc(ex)}</span>` : ''}</button>`).join('')}</div>
      ${treePath.length > 1 ? '<button class="btn btn-ghost" data-act="tree" data-arg="back">← Revenir</button>' : ''}`;
  }
  return `<div id="tree-box">${crumbs}${body}</div>`;
}
const treePage = () => `<div class="top">${C.backBtn('#/temps')}<div class="spacer"></div></div>
  <h1 class="h1">L'arbre des temps</h1><p class="sub" style="margin:6px 0 4px">Pense à une phrase de l'exercice, puis réponds. 3 questions maximum.</p>${treeHtml()}`;

/* ---------------- Le programme jusqu'à l'éval ---------------- */
export const DEFAULT_EVAL = '2026-12-15';
const Fi = (t) => ({ k: 'go', a: `#/temps/fiche/${t}`, l: `Lire la fiche ${TN[t]}`, e: '📖' });
const Du = (d, l) => ({ k: 'go', a: `#/temps/duel/${d}`, l: `Duel : ${l}`, e: '🥊' });
const Qz = (a, l, e = '✍️') => ({ k: 'start', a, l, e });
const Go = (a, l, e) => ({ k: 'go', a, l, e });
const MISSIONS = [
  { id: 'm1', emoji: '🧭', title: 'Le point de départ', why: 'On repère tes points faibles, puis on pose la logique des 8 temps.',
    steps: [Qz('diag', 'Test de niveau : 16 questions', '🧭'), Go('#/temps/tableau', 'La recette des temps (3 min)', '🧮'), Go('#/temps/arbre', 'L\'arbre : trouver le bon temps', '🌳')] },
  { id: 'm2', emoji: '🟡', title: 'Présent simple ou be + -ing', why: 'Habitude ou en ce moment ? Le premier réflexe à avoir.',
    steps: [Fi('ps'), Fi('pc'), Du('d4', 'simple ou be + -ing ?'), Go('#/temps/lecon/stative', 'Les verbes d\'état (jamais en -ing)', '🧠'), Qz('tm:ps,pc', '15 questions sur ces 2 temps')] },
  { id: 'm3', emoji: '🔵', title: 'Prétérit et past continuous', why: 'Raconter au passé : l\'action courte et le décor.',
    steps: [Fi('pas'), Fi('pco'), Du('d5', 'prétérit ou past continuous ?'), Du('d11', 'when ou while ?'), Qz('irrtype', '10 verbes irréguliers à taper'), Qz('tm:pas,pco', '15 questions sur ces 2 temps')] },
  { id: 'm4', emoji: '🌉', title: 'Present perfect ou prétérit', why: 'La confusion n°1 des Français, et la plus fréquente dans les QCM.',
    steps: [Fi('pp'), Du('d1', 'prétérit ou present perfect ?'), Du('d8', 'il y a… = ago'), Du('d9', 'already, just, yet, still'), Du('d12', 'been ou gone ?'), Qz('tm:pp,pas', '15 questions sur ces 2 temps')] },
  { id: 'm5', emoji: '⏳', title: '« Depuis » et le perfect continu', why: 'since, for, how long : jamais le présent comme en français.',
    steps: [Fi('ppc'), Du('d2', 'since ou for ?'), Du('d3', '« depuis » en anglais'), Du('d6', 'perfect simple ou continu ?'), Qz('tm:ppc,pp', '15 questions sur ces 2 temps')] },
  { id: 'm6', emoji: '⏪', title: 'Le past perfect', why: 'Le passé du passé : by the time, before, already.',
    steps: [Fi('pap'), Fi('papc'), Du('d7', 'prétérit ou past perfect ?'), Du('d14', 'present perfect ou past perfect ?'), Qz('tm:pap,papc,pas', '15 questions sur ces temps')] },
  { id: 'm7', emoji: '🎯', title: 'Contrôle blanc n°1', why: 'Comme le jour J : 20 questions en 15 minutes, noté sur 20. Puis on corrige.',
    steps: [Qz('t-exam', 'Contrôle blanc : 20 questions, 15 min', '🎯'), Qz('t-mistakes', 'Refaire mes erreurs', '🩹'), Qz('t-weak', '12 questions sur mes points faibles', '🎚️')] },
  { id: 'm8', emoji: '📝', title: 'Le QCM du prof', why: 'Les 40 questions de ta feuille, en conditions d\'examen.',
    steps: [Qz('prof-exam', 'QCM du prof en mode examen', '📝'), Qz('prof-wrong', 'Refaire mes erreurs du QCM', '🩹'), Qz('survie', 'Survie : tiens le plus longtemps possible', '❤️')] },
  { id: 'm9', emoji: '🏁', title: 'La veille : répétition générale', why: 'Un dernier contrôle, puis on relit l\'essentiel. Couche-toi tôt !',
    steps: [Qz('t-exam', 'Contrôle blanc n°2', '🎯'), Go('#/temps/antiseche', 'Relire l\'antisèche', '🗒️'), Qz('t-mistakes', 'Refaire mes dernières erreurs', '🩹')] },
];
// Programme resserré quand il reste 6 à 8 jours : 6 missions un peu plus longues.
const COMPACT = [
  { id: 'c1', emoji: '🧭', title: 'Le point de départ et le présent', why: 'On repère tes points faibles, puis : habitude ou en ce moment ?',
    steps: [Qz('diag', 'Test de niveau : 16 questions', '🧭'), Go('#/temps/tableau', 'La recette des temps (3 min)', '🧮'), Fi('ps'), Fi('pc'), Du('d4', 'simple ou be + -ing ?'), Qz('tm:ps,pc', '15 questions sur le présent')] },
  { id: 'c2', emoji: '🔵', title: 'Prétérit et past continuous', why: 'Raconter au passé : l\'action courte et le décor.',
    steps: [Fi('pas'), Fi('pco'), Du('d5', 'prétérit ou past continuous ?'), Du('d11', 'when ou while ?'), Qz('tm:pas,pco', '15 questions sur ces 2 temps')] },
  { id: 'c3', emoji: '🌉', title: 'Present perfect ou prétérit', why: 'La confusion n°1 des Français, et la plus fréquente dans les QCM.',
    steps: [Fi('pp'), Du('d1', 'prétérit ou present perfect ?'), Du('d8', 'il y a… = ago'), Du('d12', 'been ou gone ?'), Qz('tm:pp,pas', '15 questions sur ces 2 temps')] },
  { id: 'c4', emoji: '⏳', title: '« Depuis » et le past perfect', why: 'since / for, how long… puis le passé du passé (by the time, before).',
    steps: [Fi('ppc'), Du('d3', '« depuis » en anglais'), Du('d2', 'since ou for ?'), Fi('pap'), Du('d7', 'prétérit ou past perfect ?'), Qz('tm:ppc,pp,pap,papc', '15 questions sur ces temps')] },
  { id: 'c5', emoji: '🎯', title: 'Contrôle blanc et QCM du prof', why: 'Les conditions du jour J, deux fois. Puis on corrige.',
    steps: [Qz('t-exam', 'Contrôle blanc : 20 questions, 15 min', '🎯'), Qz('prof-exam', 'QCM du prof en mode examen', '📝'), Qz('t-mistakes', 'Refaire mes erreurs', '🩹')] },
  { id: 'c6', emoji: '🏁', title: 'La veille : on consolide', why: 'Tes points faibles une dernière fois, puis l\'antisèche. Couche-toi tôt !',
    steps: [Qz('t-weak', '12 questions sur mes points faibles', '🎚️'), Qz('prof-wrong', 'Refaire mes erreurs du QCM du prof', '📝'), Go('#/temps/antiseche', 'Relire l\'antisèche', '🗒️'), Qz('t-mistakes', 'Refaire mes dernières erreurs', '🩹')] },
];
const FILLER = (i) => ({ id: 'mx' + i, emoji: '🎚️', title: 'Révision ciblée', why: 'On reprend tes temps les plus faibles, sous toutes les formes.',
  steps: [Qz('t-weak', '12 questions sur mes points faibles', '🎚️'), Qz('t-error', 'Trouve l\'erreur : 8 phrases', '🕵️'), Qz('t-trans', 'Traduis : 8 phrases', '🇫🇷')] });
const DAY_J = { id: 'mj', emoji: '💪', title: 'Jour J : échauffement', why: '10 minutes pour te mettre en route, pas plus. Tu es prêt.',
  steps: [Go('#/temps/antiseche', 'Relire l\'antisèche', '🗒️'), Qz('t-warm', 'Échauffement : 10 questions faciles', '🔥')] };
export const evalDate = () => store.set.examDate || DEFAULT_EVAL;
function prog() {
  const p = (S().prog ||= { start: dayKey() });
  p.done ||= {}; p.fin ||= {};
  return p;
}
export function missions() {
  const span = dayNum(evalDate()) - dayNum(prog().start);
  if (span < MISSIONS.length) {
    const extra = Math.max(0, span - COMPACT.length);
    return [...COMPACT.slice(0, 4), ...Array.from({ length: extra }, (_, i) => FILLER(i + 1)), ...COMPACT.slice(4)];
  }
  const extra = Math.max(0, Math.min(5, span - MISSIONS.length));
  return [...MISSIONS.slice(0, 6), ...Array.from({ length: extra }, (_, i) => FILLER(i + 1)), ...MISSIONS.slice(6)];
}
const stepDone = (m, i) => !!prog().done[`${m.id}:${i}`];
const missionDone = (m) => m.steps.every((_, i) => stepDone(m, i));
const findMission = (id) => [...missions(), ...MISSIONS, ...COMPACT, DAY_J].find((m) => m.id === id);
export function markStep(key) {
  const p = prog();
  if (!key || p.done[key]) return;
  p.done[key] = dayKey();
  const m = findMission(key.split(':')[0]);
  if (m && missionDone(m) && !p.fin[m.id]) {
    p.fin[m.id] = dayKey();
    C.addXp(50);
    setTimeout(() => { toast(`Mission accomplie : ${m.title} ! +50 pépites`, '🏆', 3400); confetti(); sfx.win(); haptic(2); }, 800);
  }
  store.save();
}
function runStep(key) {
  const m = findMission(key.split(':')[0]);
  const st = m?.steps[Number(key.split(':')[1])];
  if (!st) return;
  if (st.k === 'go') { markStep(key); C.go(st.a); return; }
  if (!C.startSession(st.a, { mission: key })) { markStep(key); toast('Rien à refaire ici, c\'est validé 👌', '✅'); C.render(); }
}
function missionCard(m, n, total, todayMode) {
  const next = m.steps.findIndex((_, i) => !stepDone(m, i));
  return `<section class="hero">
    <div class="kicker">${todayMode ? 'Mission du jour' : 'Mission'} · ${n}/${total}</div>
    <h2 class="ttl">${m.emoji} ${esc(m.title)}</h2>
    <p class="sub">${esc(m.why)}</p>
    <div class="msteps">${m.steps.map((s, i) => {
      const d = stepDone(m, i);
      return `<button class="mstep ${d ? 'ok' : i === next ? 'cur' : ''}" data-act="m-step" data-arg="${m.id}:${i}"><span class="ck">${d ? '✓' : i + 1}</span><span class="tx">${s.e} ${esc(s.l)}</span>${C.I.chev}</button>`;
    }).join('')}</div>
    ${next >= 0 ? `<button class="btn btn-gold" data-act="m-step" data-arg="${m.id}:${next}">${next === 0 ? 'Commencer la mission' : 'Continuer'}</button>` : ''}
  </section>`;
}
export function homeFocus() {
  const s = S(), set = store.set;
  const ex = evalDate(), left = dayNum(ex) - dayNum();
  const list = missions(), cur = list.find((m) => !missionDone(m)), idx = cur ? list.indexOf(cur) : list.length;
  const remaining = list.length - idx;
  const h = new Date().getHours();
  const hello = `${h < 5 ? 'Toujours debout' : h < 12 ? 'Bonjour' : h < 18 ? 'Salut' : 'Bonsoir'}${set.name ? ' ' + esc(set.name) : ''}`;
  const dateTxt = new Date(ex + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const nMist = tenseMistakes();
  let main, pace = '';
  if (left < 0) {
    main = `<section class="hero soft"><div class="kicker">Ton éval est passée</div><h2 class="ttl">Bravo pour le travail 💪</h2>
      <p class="sub">Indique la date de ta prochaine éval dans Profil, et continue à t'entraîner quand tu veux.</p>
      <button class="btn btn-gold" data-go="#/profil">Changer la date</button></section>`;
  } else if (left === 0) {
    main = missionCard(DAY_J, '', '', true).replace('Mission du jour · /', 'Jour J');
  } else if (cur) {
    main = missionCard(cur, idx + 1, list.length, true);
    if (remaining > left) pace = `<div class="banner gold"><span style="font-size:20px">⏱️</span><div>Il reste <b>${remaining} missions</b> pour <b>${left} jour${left > 1 ? 's' : ''}</b> : fais-en <b>${Math.ceil(remaining / left)} par jour</b> pour finir à temps.</div></div>`;
    else if (remaining < left) pace = `<div class="banner green"><span style="font-size:20px">👍</span><div>Tu es en avance sur le programme. Si tu as le temps, fais la mission suivante ou un contrôle blanc.</div></div>`;
  } else {
    main = `<section class="hero"><div class="kicker">Programme terminé</div><h2 class="ttl">🎉 Toutes les missions sont faites !</h2>
      <p class="sub">D'ici l'éval : un contrôle blanc par jour et tes erreurs. C'est ce qui rapporte le plus.</p>
      <div class="grid2"><button class="btn btn-gold" data-act="t-exam-intro">Contrôle blanc</button><button class="btn btn-gold" data-act="start" data-arg="t-mistakes">Mes erreurs</button></div></section>`;
  }
  const choose = '';
  const st = C.streak();
  return `<div class="top"><div><div class="date">${esc(new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))}</div><h1 class="hello">${hello}</h1></div>
    <span class="chip ${st.today ? 'flame-on' : 'flame-off'}">${C.I.flame} ${st.count}</span></div>
  ${left >= 0 ? `<div class="card countdown" style="margin-bottom:14px"><div class="n">${left === 0 ? 'J' : 'J-' + left}</div>
    <div style="flex:1"><b>${left === 0 ? 'C\'est aujourd\'hui, tu vas gérer !' : 'avant ton éval sur les temps'}</b><div class="small muted">${esc(dateTxt)}</div></div></div>${choose}` : ''}
  ${main}${pace}
  <div class="row-flex" style="justify-content:space-between;margin:10px 4px 0"><a class="small" style="color:var(--act);font-weight:700" data-go="#/programme" href="#/programme">Voir tout le programme →</a>
  <span class="small muted">${Object.keys(prog().fin).length} mission${Object.keys(prog().fin).length > 1 ? 's' : ''} finie${Object.keys(prog().fin).length > 1 ? 's' : ''}</span></div>
  <div class="label">En plus</div>
  <div class="tiles">
    <button class="tile t-gold" data-go="#/temps/prof"><span class="em">📝</span><span><span class="t">QCM du prof</span><br><span class="d">${bestGrade('prof') != null ? `Record ${bestGrade('prof')}/20` : '40 questions'}</span></span></button>
    <button class="tile t-violet" data-act="t-exam-intro"><span class="em">🎯</span><span><span class="t">Contrôle blanc</span><br><span class="d">${bestGrade('controle') != null ? `Record ${bestGrade('controle')}/20` : 'Noté sur 20'}</span></span></button>
    <button class="tile t-red" data-act="start" data-arg="t-mistakes">${nMist ? `<span class="badge-n">${nMist}</span>` : ''}<span class="em">🩹</span><span><span class="t">Mes erreurs</span><br><span class="d">${nMist ? 'À corriger' : 'Rien pour l\'instant'}</span></span></button>
    <button class="tile t-blue" data-go="#/temps/arbre"><span class="em">🌳</span><span><span class="t">L'arbre</span><br><span class="d">Trouver le bon temps</span></span></button>
  </div>
  ${masteryCard()}`;
}
function programmePage() {
  const list = missions(), cur = list.find((m) => !missionDone(m));
  const start = dayNum(prog().start);
  return `<div class="top">${C.backBtn('#/')}<div class="spacer"></div></div>
  <h1 class="h1">Le programme</h1><p class="sub" style="margin:6px 0 14px">${list.length} missions jusqu'à ton éval, puis l'échauffement du jour J. Une mission par jour, environ 20 à 30 minutes.</p>
  <div class="list">${[...list, DAY_J].map((m, i) => {
    const done = missionDone(m), n = m.steps.filter((_, k) => stepDone(m, k)).length;
    const d = new Date((start + (m === DAY_J ? dayNum(evalDate()) - start : i)) * 864e5);
    return `<button class="item" data-act="m-open" data-arg="${m.id}"><span class="ic" style="background:var(${done ? '--green-soft' : m === cur ? '--act-soft' : '--card-3'})">${done ? '✅' : m.emoji}</span>
      <span class="tx"><span class="t">${m === DAY_J ? '' : `${i + 1}. `}${esc(m.title)}</span><span class="d">${d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' })} · ${done ? 'faite ✓' : `${n}/${m.steps.length} étapes`}${m === cur ? ' · à faire maintenant' : ''}</span></span>${C.I.chev}</button>`;
  }).join('')}</div>`;
}
let newsShown = false;
export function focusNews() {
  if (S().v3 || newsShown || S().onb !== 2) return;
  newsShown = true;
  S().v3 = dayKey();
  store.set.examDate = DEFAULT_EVAL; // date de l'éval donnée par Martin
  store.save();
  C.render();
  C.sheet(`<div style="font-size:44px">🎯</div><h2 class="h2" style="margin-top:8px">Mode éval : les temps</h2>
    <p class="sub" style="margin-top:8px">L'appli est maintenant centrée sur les <b>temps du présent et du passé</b> jusqu'à ton éval.</p>
    <div class="news"><div><span>🗓️</span><span><b>Un programme de missions</b> jour par jour, sur l'accueil (environ 20 min par jour).</span></div>
    <div><span>🌳</span><span><b>L'arbre</b> : 2 ou 3 questions pour trouver le bon temps.</span></div>
    <div><span>🧹</span><span>Le TOEIC et le vocabulaire sont rangés. Tu peux les réafficher dans Profil.</span></div></div>
    <div class="cta-stack"><button class="btn btn-gold" data-act="close-sheet">C'est parti</button></div>`);
}

function fichesList() {
  tlId = 0;
  return `<div class="top">${C.backBtn('#/temps')}<div class="spacer"></div></div>
  <h1 class="h1">Les 8 fiches</h1><p class="sub" style="margin:6px 0 16px">Une fiche par temps : comment on le forme, quand on l'utilise, les pièges.</p>
  ${['pres', 'past'].map((f) => `<div class="label">${f === 'pres' ? '🟡 Côté présent' : '🔵 Côté passé'}</div><div class="list">${ORDER.filter((t) => FAM[t] === f).map((id) => {
    const t = T.tenses[id], m = mast(id);
    return `<button class="item" data-go="#/temps/fiche/${id}"><span class="ic" style="background:var(--${f === 'pres' ? 'present' : 'past'}-soft);font:800 14px/1 var(--display);color:var(--${f === 'pres' ? 'present' : 'past'})">${id.toUpperCase()}</span>
    <span class="tx"><span class="t">${esc(t?.name || TN[id])}</span><span class="d">${esc(t?.fr || '')}${m != null ? ` · maîtrise ${m} %` : ''}</span></span>${C.I.chev}</button>`;
  }).join('')}</div>`).join('')}`;
}

export function ficheHtml(id, { fiche = false, sheet = false } = {}) {
  tlId = 0;
  const t = T.tenses[id];
  if (!t) return '<div class="empty">Fiche introuvable.</div>';
  const i = ORDER.indexOf(id), prev = ORDER[i - 1], next = ORDER[i + 1];
  const m = mast(id);
  const memo = S().memo['t:' + id] || '';
  return `${sheet ? '' : `<div class="top">${C.backBtn(fiche ? '#/fiche' : '#/temps/fiches')}<div class="spacer"></div>${m != null ? `<span class="tag ${m >= 75 ? 'green' : m < 50 ? 'red' : 'gold'}">Maîtrise ${m} %</span>` : ''}</div>`}
  <div class="fiche-head ${FAM[id]}"><div class="kicker" style="color:var(--c)">${FAM[id] === 'pres' ? 'Côté présent' : 'Côté passé'} · fiche ${i + 1}/8</div>
    <div class="nm" style="margin-top:6px">${esc(t.name)}</div><div class="fr">${esc(t.fr)}</div>${timeline(id)}
    <div class="exl" style="display:flex;gap:10px">${C.sayBtn(t.ex.en.replace(/\*+/g, ''))}<div><div style="font-weight:700;font-size:17px">${fmt(t.ex.en)}</div><div class="fr" style="font-weight:400">${fmt(t.ex.fr)}</div></div></div></div>
  <section class="card sec ${FAM[id]}" style="padding:4px 2px"><div class="form">${t.form.map((f) => `<span class="s">${esc(f.s)}</span><span>${fmt(f.f)}</span>`).join('')}</div>
  ${t.short ? `<p class="small muted" style="padding:0 14px 12px">💬 ${fmt(t.short)}</p>` : ''}</section>
  <section class="card sec"><h3>🎯 Quand l'utiliser</h3><ul class="pts">${t.uses.map((u) => `<li>${fmt(u)}</li>`).join('')}</ul>
    <div class="label" style="margin:16px 0 0">Mots-signaux</div><div class="kw">${t.markers.map((k) => `<span>${esc(k)}</span>`).join('')}</div></section>
  ${(t.examples || []).length ? `<section class="sec"><div class="label">Exemples à écouter</div>${t.examples.map((e) => exLine(e.en, e.fr, e.use)).join('')}</section>` : ''}
  <div class="label">⚠️ Le piège</div><div class="trap"><span class="i">🚫</span><span>${fmt(t.trap)}</span></div>
  ${(t.frErrors || []).length ? `<div class="label">Les erreurs des Français</div><div class="list">${t.frErrors.map((e) => `<div class="fa-card">
    <div class="no">✗ ${fmt(e.wrong)}</div><div class="yes">✓ ${fmt(e.right)}</div><div class="ex">${fmt(e.why)}</div></div>`).join('')}</div>` : ''}
  ${t.spelling ? `<div class="tip blue"><div class="k">✏️ Orthographe</div>${fmt(t.spelling)}</div>` : ''}
  ${t.toeic ? `<div class="tip violet"><div class="k">📝 À l'éval et au TOEIC</div>${fmt(t.toeic)}</div>` : ''}
  <div class="tip"><div class="k">🧠 Pour retenir</div>${fmt(t.memo)}</div>
  ${sheet ? '' : `<div class="label">📝 Mes notes</div><textarea class="memo-box" data-input="memo" data-arg="t:${id}" placeholder="Écris ici ce que tu veux retenir…">${esc(memo)}</textarea>
  <div class="cta-stack">
    ${fiche ? '<button class="btn btn-gold" data-act="fiche-read">J\'ai compris → les 5 mots du jour</button>' : ''}
    <button class="btn ${fiche ? 'btn-dark' : 'btn-gold'}" data-act="start" data-arg="t-mix:${id}">✍️ M'entraîner sur ce temps</button>
    <div class="grid2"><button class="btn btn-dark" data-act="start" data-arg="t-type:${id}">⌨️ Conjugue</button><button class="btn btn-dark" data-act="start" data-arg="t-mcq:${id}">✅ QCM</button></div>
  </div>
  ${fiche ? '' : `<div class="grid2" style="margin-top:14px">${prev ? `<button class="btn btn-ghost" data-go="#/temps/fiche/${prev}">← ${esc(T.tenses[prev].name)}</button>` : '<span></span>'}
    ${next ? `<button class="btn btn-ghost" data-go="#/temps/fiche/${next}">${esc(T.tenses[next].name)} →</button>` : ''}</div>`}`}`;
}

function duelCard(d, fiche = false) {
  return `<div class="duel" id="duel-${d.id}"><h3>${esc(d.title)}</h3><div class="vs"><div class="a"><b>${esc(d.a.name)}</b>${fmt(d.a.text)}</div><div class="b"><b>${esc(d.b.name)}</b>${fmt(d.b.text)}</div></div>
  <div class="tipline">${fmt(d.tip)}</div>
  ${T.duelQuiz[d.id]?.length && !fiche ? `<div class="row-flex"><button class="btn btn-dark btn-sm" data-act="start" data-arg="duel:${d.id}">⚔️ Quiz (${T.duelQuiz[d.id].length} questions)</button></div>` : ''}</div>`;
}
const duels = () => `<div class="top">${C.backBtn('#/temps')}<div class="spacer"></div></div>
  <h1 class="h1">Les duels</h1><p class="sub" style="margin:6px 0 16px">Les confusions qui font perdre des points, expliquées côte à côte. Chaque duel a son mini-quiz.</p>
  ${T.duels.map((d) => duelCard(d)).join('')}`;
function duelPage(id) {
  const d = T.duels.find((x) => x.id === id);
  if (!d) return '<div class="empty">Duel introuvable.</div>';
  return `<div class="top">${C.backBtn('#/')}<div class="spacer"></div><span class="tag violet">Duel</span></div>
  <h1 class="h1" style="margin-bottom:14px">${esc(d.title)}</h1>${duelCard(d, true)}
  ${T.duelQuiz[d.id]?.length ? `<div class="cta-stack"><button class="btn btn-gold" data-act="start" data-arg="duel:${d.id}">⚔️ Le quiz du duel (${T.duelQuiz[d.id].length} questions)</button>
  <button class="btn btn-dark" data-go="#/">Retour à la mission</button></div>` : ''}`;
}
export function duelFiche(id) {
  const d = T.duels.find((x) => x.id === id);
  if (!d) return '<div class="empty">Duel introuvable.</div>';
  return `<div class="top">${C.backBtn('#/fiche')}<div class="spacer"></div><span class="tag violet">Duel</span></div>
  <h1 class="h1" style="margin-bottom:14px">${esc(d.title)}</h1>${duelCard(d, true)}
  <div class="cta-stack"><button class="btn btn-gold" data-act="fiche-read">J'ai compris → les 5 mots du jour</button>
  ${T.duelQuiz[d.id]?.length ? `<button class="btn btn-dark" data-act="start" data-arg="duel:${d.id}">⚔️ Quiz du duel</button>` : ''}</div>`;
}

function recipe() {
  const cell = (id, n) => { const t = T.tenses[id]; return `<div class="cell ${FAM[id]}"><b>${esc(t.name)}</b><div class="f">${fmt(t.form[0].f.split(' · ')[0])}</div><div class="n">${n}</div></div>`; };
  return `<div class="top">${C.backBtn('#/temps')}<div class="spacer"></div></div>
  <h1 class="h1">La recette des temps</h1><p class="sub" style="margin:6px 0 16px">Chaque ligne ajoute un ingrédient. Retiens la logique, pas 8 règles séparées.</p>
  <div class="card"><div class="recipe"><div class="hd">Présent</div><div class="hd">Passé</div>
    ${cell('ps', 'base verbale (+ -s)')}${cell('pas', 'V-ed / 2e colonne')}
    ${cell('pc', 'be + V-ing')}${cell('pco', 'was/were + V-ing')}
    ${cell('pp', 'have + participe passé')}${cell('pap', 'had + participe passé')}
    ${cell('ppc', 'have been + V-ing')}${cell('papc', 'had been + V-ing')}</div></div>
  <div class="tip green"><div class="k">🍳 La recette</div>**-ing** = ça dure, c'est en cours.\n**have / had + participe** = ça remonte à avant (un pont vers le moment dont on parle).\nPour passer du présent au passé, on met l'auxiliaire au passé : **is → was**, **have → had**, **do → did**.`.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>') + `</div>
  <div class="tip blue"><div class="k">🔑 Les 3 questions à se poser</div>1. C'est du présent ou du passé ? → la colonne.<br>2. L'action dure, est en cours ? → <strong>-ing</strong>.<br>3. Ça a commencé avant, avec un lien vers maintenant ou vers un moment passé ? → <strong>have / had</strong>.</div>
  <div class="label">Les auxiliaires</div>
  <div class="tbl-wrap"><table class="tbl"><tr><th>Temps</th><th>Négation</th><th>Question</th></tr>
  ${ORDER.map((id) => { const f = T.tenses[id].form; return `<tr><td><strong>${esc(T.tenses[id].name)}</strong></td><td>${fmt(f[1].f.split(' · ')[0])}</td><td>${fmt(f[2].f.split(' · ')[0])}</td></tr>`; }).join('')}</table></div>`;
}

const lessonsList = () => `<div class="top">${C.backBtn('#/temps')}<div class="spacer"></div></div>
  <h1 class="h1">Mini-leçons</h1><p class="sub" style="margin:6px 0 16px">Les petites règles qui font la différence.</p>
  <div class="list">${T.mini.map((l) => `<button class="item" data-go="#/temps/lecon/${l.id}"><span class="ic">${l.emoji}</span><span class="tx"><span class="t">${esc(l.title)}</span><span class="d">${esc(l.intro)}</span></span>${C.I.chev}</button>`).join('')}</div>`;
function miniLesson(id) {
  const l = T.mini.find((x) => x.id === id);
  if (!l) return '<div class="empty">Leçon introuvable.</div>';
  const quiz = id === 'ed-sound' ? 'ed' : id === 'since-for-ago' ? 'signals' : null;
  return `<div class="top">${C.backBtn('#/temps/lecons')}</div>
  <div class="lesson-head"><div class="em">${l.emoji}</div><h1 class="h1">${esc(l.title)}</h1><p class="sub">${fmt(l.intro)}</p></div>
  <section class="card sec"><ul class="pts">${l.points.map((p) => `<li>${fmt(p)}</li>`).join('')}</ul></section>
  ${l.examples.map((e) => exLine(e.en, e.fr)).join('')}
  ${l.table?.head ? `<section class="sec"><div class="tbl-wrap"><table class="tbl"><tr>${l.table.head.map((h) => `<th>${fmt(h)}</th>`).join('')}</tr>
  ${l.table.rows.map((r) => `<tr>${r.map((c) => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</table></div></section>` : ''}
  ${l.trap ? `<div class="trap" style="margin-top:14px"><span class="i">🚫</span><span>${fmt(l.trap)}</span></div>` : ''}
  ${l.tip ? `<div class="tip"><div class="k">⚡ Astuce</div>${fmt(l.tip)}</div>` : ''}
  ${id === 'stative' ? `<div class="label">Les verbes d'état</div><div class="list">${T.stative.map((s) => `<div class="item" style="min-height:0">${C.sayBtn(s.ex)}<span class="tx"><span class="t">${esc(s.v)} <span class="muted small" style="font-weight:400">${esc(s.fr)}</span></span><span class="d wrap">${esc(s.ex)}</span></span></div>`).join('')}</div>` : ''}
  ${quiz ? `<div class="cta-stack"><button class="btn btn-gold" data-act="start" data-arg="${quiz}">🎮 S'entraîner</button></div>` : ''}`;
}

let conjVerb = 'work', conjP = 2;
function conjOut() {
  const f = verbForms(conjVerb);
  if (!f) return `<div class="empty" style="padding:24px"><div class="e">🤔</div>Tape un verbe anglais (ex : work, go, study) ou un verbe français irrégulier (ex : aller).</div>`;
  const p = PERSONS[conjP];
  return `<div class="card" style="margin-top:12px;padding:14px 16px"><div class="row-flex"><div style="flex:1"><div class="h2">${esc(f.base)}</div>
    <div class="small muted">${f.irr ? `irrégulier · ${esc(f.fr)}` : 'verbe régulier (prétérit en -ed)'}${f.fromFr ? ` · « ${esc(f.fromFr)} »` : ''}</div></div>${C.sayBtn(`${f.base}, ${f.past}, ${f.pp}`)}</div>
    <div class="kw" style="margin-top:10px"><span>BV : ${esc(f.base)}</span><span>prétérit : ${esc(f.pastAll || f.past)}</span><span>participe : ${esc(f.ppAll || f.pp)}</span><span>-ing : ${esc(f.ing)}</span><span>3e pers. : ${esc(f.s3)}</span></div></div>
  ${ORDER.map((t) => {
    const [a, n, q] = conjugate(f, p, t);
    const line = (s, x) => `<div class="ln"><span class="s">${s}</span><span class="t">${fmt(x)}</span>${C.sayBtn(x.replace(/\*+/g, '').replace('…', ''))}</div>`;
    return `<div class="conj ${FAM[t]}"><div class="hd">${esc(T.tenses[t]?.name || TN[t])}<small>${esc(T.tenses[t]?.fr || '')}</small></div>${line('+', a)}${line('−', n)}${line('?', q)}</div>`;
  }).join('')}`;
}
const conjugueur = () => `<div class="top">${C.backBtn('#/temps')}<div class="spacer"></div></div>
  <h1 class="h1">Conjugueur</h1><p class="sub" style="margin:6px 0 14px">N'importe quel verbe, aux 8 temps, à la forme affirmative, négative et interrogative.</p>
  <div class="conj-in"><input type="text" value="${esc(conjVerb)}" data-input="conj" placeholder="work, go, study…" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Verbe à conjuguer"></div>
  <div class="kw">${['be', 'have', 'go', 'work', 'study', 'stop', 'write', 'make', 'travel', 'try'].map((v) => `<button data-act="conj-set" data-arg="${v}">${v}</button>`).join('')}</div>
  <div class="persons">${PERSONS.map(([s], i) => `<button class="chip ${i === conjP ? 'on' : ''}" data-act="conj-p" data-arg="${i}">${s}</button>`).join('')}</div>
  <div id="conj-out">${conjOut()}</div>`;

function profPage() {
  const answered = T.prof.filter((p) => S().prof[p.n] != null).length;
  const ok = T.prof.filter((p) => S().prof[p.n] === 1).length;
  const wrong = answered - ok;
  const best = bestGrade('prof'), last = lastGrade('prof');
  return `<div class="top">${C.backBtn('#/temps')}<div class="spacer"></div>${best != null ? `<span class="tag green">Record ${best}/20</span>` : ''}</div>
  <h1 class="h1">Le QCM du prof</h1><p class="sub" style="margin:6px 0 16px">« MCQ about tenses » : les 40 questions et les choix A, B, C, D sont ceux de ta feuille.</p>
  <div class="grid2"><div class="stat"><div class="k">Réponses justes</div><div class="v">${ok}<small>/${answered || 40}</small></div><div class="s">${answered ? `${Math.round((100 * ok) / answered)} % de réussite` : 'pas encore commencé'}</div></div>
  <div class="stat"><div class="k">Dernière note</div><div class="v">${last ?? '—'}<small>${last != null ? '/20' : ''}</small></div><div class="s">${best != null ? `meilleure : ${best}/20` : 'fais le mode examen'}</div></div></div>
  <div class="cta-stack">
    <button class="btn btn-gold" data-act="start" data-arg="prof">✍️ S'entraîner (corrigé à chaque question)</button>
    <button class="btn btn-dark" data-act="prof-exam-intro">📝 Mode examen : noté sur 20</button>
    ${wrong ? `<button class="btn btn-dark" data-act="start" data-arg="prof-wrong">🩹 Refaire mes ${wrong} erreur${wrong > 1 ? 's' : ''}</button>` : ''}
  </div>
  <div class="tip blue"><div class="k">💡 Question 15</div>« worked » serait aussi accepté par un natif, mais la réponse attendue par ton prof est <strong>had worked</strong> (avant un autre moment passé).</div>
  <div class="label">La feuille complète</div>
  <div class="list">${T.prof.map((p) => {
    const st = S().prof[p.n];
    return `<details class="fa-card"><summary style="list-style:none;cursor:pointer"><span class="small muted" style="font-weight:700">Question ${p.n} ${st === 1 ? '✅' : st === 0 ? '❌' : ''}</span>
    <div style="font-weight:700;margin-top:4px">${fmtGap(p.q, null)}</div></summary>
    <div style="margin-top:8px;font-size:14.5px">${p.options.map((o, i) => `<div style="${i === p.answer ? 'color:var(--green);font-weight:700' : 'color:var(--text-3)'}">${'ABCD'[i]}. ${esc(o)} ${i === p.answer ? '✓' : ''}</div>`).join('')}</div>
    <div class="ex">${esc(p.explain)}</div></details>`;
  }).join('')}</div>`;
}

function stories() {
  return `<div class="top">${C.backBtn('#/temps')}<div class="spacer"></div></div>
  <h1 class="h1">Histoires à trous</h1><p class="sub" style="margin:6px 0 16px">De petits textes avec 6 verbes à conjuguer. Le contexte t'aide à trouver le bon temps.</p>
  ${['present', 'past'].map((f) => `<div class="label">${f === 'present' ? '🟡 Au présent' : '🔵 Au passé'}</div><div class="list">${T.stories.filter((s) => s.focus === f).map((s) => {
    const b = S().games['st:' + s.id];
    return `<button class="item" data-act="start" data-arg="t-story:${s.id}"><span class="ic" style="background:var(--${f === 'present' ? 'present' : 'past'}-soft)">${s.emoji}</span>
    <span class="tx"><span class="t">${esc(s.title)}</span><span class="d">6 trous${b != null ? ` · meilleur score ${b}/6` : ''}</span></span>${C.I.chev}</button>`;
  }).join('')}</div>`).join('')}`;
}

function cheat() {
  const keyTraps = [
    '**Depuis** + ça dure encore → present perfect (+ since / for). Jamais *I live here since 2019*.',
    '**Date passée** (yesterday, last…, in 2020, ago) → prétérit. Jamais le present perfect.',
    'Après **did / didn\'t / does / doesn\'t** → base verbale : *didn\'t go*, *doesn\'t work*.',
    '**Verbes d\'état** (know, like, want, need, believe) → jamais en -ing.',
    '**while** + action longue (was -ing) ; **when** + action courte (prétérit).',
    '**by the time / before / already** + deux moments passés → past perfect pour le plus ancien.',
    '**He / she / it** au présent simple → le -s : *she works*, *it costs*, *he has*.',
  ];
  return `<div class="top">${C.backBtn('#/temps')}<div class="spacer"></div><button class="btn btn-dark btn-sm no-print" data-act="print">🖨️ Imprimer / PDF</button></div>
  <div class="cheat"><h1 class="h1">Antisèche : les temps</h1><p class="sub" style="margin-top:6px">À relire 5 minutes avant l'éval.</p>
  <h2>Les 8 temps</h2><div class="tbl-wrap"><table class="tbl"><tr><th>Temps</th><th>Forme</th><th>Mots-signaux</th></tr>
  ${ORDER.map((id) => { const t = T.tenses[id]; return `<tr><td><strong>${esc(t.name)}</strong><br><span class="small">${esc(t.fr)}</span></td><td>${fmt(t.form[0].f)}</td><td class="small">${esc(t.markers.slice(0, 5).join(', '))}</td></tr>`; }).join('')}</table></div>
  <h2>Les 7 règles qui rapportent des points</h2><div class="card">${keyTraps.map((x, i) => `<p style="margin:${i ? '10px' : 0} 0 0">${i + 1}. ${fmt(x)}</p>`).join('')}</div>
  <h2>Les duels en une ligne</h2><div class="card">${T.duels.slice(0, 8).map((d, i) => `<p style="margin:${i ? '10px' : 0} 0 0"><strong>${esc(d.title)}</strong> ${fmt(d.tip.replace(/\*\*Test :\*\*|\*\*Les deux\*\*|\*\*Mots-clés :\*\*|\*\*Compare :\*\*|\*\*Le piège n°1 des francophones :\*\*/g, '').trim())}</p>`).join('')}</div></div>`;
}

/* =========================================================================
   Fiche du jour (intégration)
   ========================================================================= */
export const FICHE_PLAN = ['temps:ps', 'temps:pc', 'duel:d4', 'temps:pas', 'temps:pco', 'duel:d5', 'temps:pp', 'duel:d1',
  'duel:d2', 'temps:ppc', 'duel:d6', 'duel:d3', 'temps:pap', 'duel:d7', 'temps:papc', 'duel:d8', 'duel:d9', 'duel:d11', 'duel:d10', 'duel:d12', 'duel:d13', 'duel:d14'];
export function ficheInfo(topic) {
  const [k, id] = topic.split(':');
  if (k === 'temps') { const t = T.tenses[id]; return t && { emoji: FAM[id] === 'pres' ? '🟡' : '🔵', title: t.name, summary: `${t.fr} : ${t.uses[0]}.` }; }
  if (k === 'duel') { const d = T.duels.find((x) => x.id === id); return d && { emoji: '🥊', title: d.title, summary: `Duel : ${d.a.name} ou ${d.b.name}, côte à côte.` }; }
  return null;
}
export function ficheSteps(topic) {
  const [k, id] = topic.split(':');
  if (k === 'temps') return mixFor(id, 6);
  const d = T.duels.find((x) => x.id === id);
  const qs = (T.duelQuiz[id] || []).map((q, i) => stepDuelQ(id, q, i));
  const ts = { d1: ['pas', 'pp'], d2: ['pp', 'ppc'], d3: ['pp', 'ppc'], d4: ['ps', 'pc'], d5: ['pas', 'pco'], d6: ['pp', 'ppc'], d7: ['pas', 'pap'], d8: ['pas'],
    d9: ['pp'], d10: ['pas'], d11: ['pco'], d12: ['pp'], d13: ['pp', 'pas'], d14: ['pp', 'pap'] }[id] || [];
  return d ? [...qs, ...shuffle(ts.flatMap((t) => mixFor(t, 2))).slice(0, 3)] : mixFor(null, 6);
}
export const topicInfo = (id) => (id?.startsWith('t:') ? { id, title: T.tenses[id.slice(2)]?.name || TN[id.slice(2)], group: 'Les temps', emoji: FAM[id.slice(2)] === 'pres' ? '🟡' : '🔵' } : null);

/* =========================================================================
   Installation dans l'appli
   ========================================================================= */
export function install(core) {
  C = core;
  C.ROUTES.push(
    [/^#\/temps$/, () => hub()],
    [/^#\/temps\/fiches$/, () => fichesList()],
    [/^#\/temps\/fiche\/(\w+)$/, (m) => ficheHtml(m[1])],
    [/^#\/temps\/duels$/, () => duels()],
    [/^#\/temps\/tableau$/, () => recipe()],
    [/^#\/temps\/lecons$/, () => lessonsList()],
    [/^#\/temps\/lecon\/([\w-]+)$/, (m) => miniLesson(m[1])],
    [/^#\/temps\/conjugueur$/, () => conjugueur()],
    [/^#\/temps\/prof$/, () => profPage()],
    [/^#\/temps\/histoires$/, () => stories()],
    [/^#\/temps\/antiseche$/, () => cheat()],
    [/^#\/temps\/arbre$/, () => treePage()],
    [/^#\/temps\/duel\/(\w+)$/, (m) => duelPage(m[1])],
    [/^#\/programme$/, () => programmePage()],
  );
  Object.assign(C.SESS, SESS);
  C.RESOLVE.push(resolve);
  C.INPUT.conj = (el) => { conjVerb = el.value; const o = document.getElementById('conj-out'); if (o) o.innerHTML = conjOut(); };
  Object.assign(C.ACT, {
    't-explore': (arg) => { explorer = arg; C.render(); },
    tree: (arg) => {
      if (arg === 'root') treePath = ['root'];
      else if (arg === 'back') { if (treePath.length > 1) treePath.pop(); }
      else treePath.push(arg);
      const box = document.querySelector('.sheet #tree-box');
      if (box) box.outerHTML = treeHtml(true); else { C.render(); window.scrollTo(0, 0); }
    },
    'tree-sheet': () => { treePath = ['root']; C.sheet(`<h2 class="h2">🌳 Trouve le bon temps</h2>${treeHtml(true)}`); },
    'm-step': (arg) => runStep(arg),
    'm-open': (arg) => {
      const m = findMission(arg);
      if (!m) return;
      C.sheet(`<div style="font-size:40px">${m.emoji}</div><h2 class="h2" style="margin-top:6px">${esc(m.title)}</h2><p class="sub" style="margin:6px 0 12px">${esc(m.why)}</p>
        <div class="list">${m.steps.map((st, i) => `<button class="item" data-act="m-step" data-arg="${m.id}:${i}"><span class="ic">${stepDone(m, i) ? '✅' : st.e}</span>
        <span class="tx"><span class="t">${esc(st.l)}</span><span class="d">${stepDone(m, i) ? 'fait' : 'à faire'}</span></span>${C.I.chev}</button>`).join('')}</div>`);
    },
    'eval-date': (arg) => { store.set.examDate = arg; store.save(); toast('Date enregistrée', '📅'); C.render(); },
    'conj-set': (arg) => { conjVerb = arg; C.render(); },
    'conj-p': (arg) => { conjP = Number(arg); const o = document.getElementById('conj-out'); if (o) o.innerHTML = conjOut(); document.querySelectorAll('.persons .chip').forEach((b, i) => b.classList.toggle('on', i === conjP)); },
    memory: () => startMemory(),
    mem: (arg) => memTap(Number(arg)),
    'mem-quit': () => { M = null; C.closeQuiz(); },
    'mem-again': () => startMemory(),
    print: () => { try { window.print(); } catch { toast('Impression indisponible ici', '🖨️'); } },
    'pick-tense': () => C.sheet(`<h2 class="h2">Choisis un temps</h2><p class="sub" style="margin:6px 0 12px">12 questions variées sur ce temps.</p>
      <div class="list">${ORDER.map((t) => { const m = mast(t); return `<button class="item" data-act="tense-go" data-arg="${t}"><span class="ic" style="background:var(--${FAM[t] === 'pres' ? 'present' : 'past'}-soft)">${FAM[t] === 'pres' ? '🟡' : '🔵'}</span>
      <span class="tx"><span class="t">${esc(T.tenses[t]?.name || TN[t])}</span><span class="d">${m == null ? 'Pas encore testé' : `Maîtrise ${m} %`}</span></span>${C.I.chev}</button>`; }).join('')}</div>`),
    'tense-go': (arg) => { C.closeSheets(); C.startSession('t-mix:' + arg); },
    't-exam-intro': () => C.sheet(`<div style="font-size:44px">🎯</div><h2 class="h2" style="margin-top:8px">Contrôle blanc : les temps</h2>
      <p class="sub" style="margin-top:8px">20 questions variées (QCM, conjugaison à taper, erreur à trouver, temps à reconnaître) en <b>15 minutes</b>. Pas de correction avant la fin, puis ta <b>note sur 20</b>.</p>
      <div class="cta-stack"><button class="btn btn-gold" data-act="sheet-start" data-arg="t-exam">C'est parti</button><button class="btn btn-dark" data-act="close-sheet">Plus tard</button></div>`),
    'prof-exam-intro': () => C.sheet(`<div style="font-size:44px">📝</div><h2 class="h2" style="margin-top:8px">QCM du prof : mode examen</h2>
      <p class="sub" style="margin-top:8px">Les 40 questions dans l'ordre de la feuille, <b>30 minutes</b>, sans correction avant la fin. Comme le jour de l'éval.</p>
      <div class="cta-stack"><button class="btn btn-gold" data-act="sheet-start" data-arg="prof-exam">Commencer</button><button class="btn btn-dark" data-act="close-sheet">Plus tard</button></div>`),
    'diag-intro': () => C.sheet(`<div style="font-size:44px">🧭</div><h2 class="h2" style="margin-top:8px">Test de niveau</h2>
      <p class="sub" style="margin-top:8px">16 questions, 2 par temps, sans correction pendant le test. À la fin, tu vois quels temps sont solides et lesquels travailler en priorité.</p>
      <div class="cta-stack"><button class="btn btn-gold" data-act="sheet-start" data-arg="diag">Commencer le test</button><button class="btn btn-dark" data-act="close-sheet">Plus tard</button></div>`),
    'sheet-start': (arg) => { C.closeSheets(); C.startSession(arg); },
  });
  C.BADGES.push(
    ['prof16', '🧑‍🏫', 'Chouchou du prof', '16/20 au QCM du prof', () => (bestGrade('prof') || 0) >= 16],
    ['prof20', '🏅', 'Sans faute', '20/20 au QCM du prof', () => (bestGrade('prof') || 0) >= 20],
    ['ctrl', '🎯', 'Contrôle réussi', '14/20 au contrôle blanc', () => (bestGrade('controle') || 0) >= 14],
    ['diag', '🧭', 'Éclaireur', 'Test de niveau fait', () => !!S().diag],
    ['tenses8', '⏳', 'Maître du temps', '8 temps à 80 % ou plus', () => ORDER.every((t) => (mast(t) || 0) >= 80)],
    ['survie15', '❤️', 'Survivant', '15 au mode Survie', () => (S().games.survie || 0) >= 15],
    ['vf15', '⚡', 'Réflexe', '15 au Vrai ou faux', () => (S().games.vf || 0) >= 15],
    ['mem', '🧩', 'Mémoire d\'acier', 'Une partie de Paires', () => (S().games.memN || 0) >= 1],
    ['story', '📖', 'Conteur', 'Une histoire à 6/6', () => Object.entries(S().games).some(([k, v]) => k.startsWith('st:') && v >= 6)],
  );
}
export const tenseCount = () => T.mcq.length + T.fdt.length * 2 + T.type.length + T.error.length + T.which.length + T.translate.length + T.sentences.length * 2 + T.stories.length * 6 + T.prof.length;
