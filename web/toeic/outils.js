// Pépite TOEIC — outils : recherche, favoris, glossaire, statistiques, plan de révision,
// minuteur de concentration, accueil du premier lancement, partage.
import { esc, fmt, fmtGap, dayKey, dayNum, keyOf, store, sfx, haptic, toast } from './lib.js';
import { T, ORDER, TN, weakTenses } from './temps.js';

let C;
const S = () => store.s;
const fold = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/* ---------------- Recherche ---------------- */
let index = null, query = '';
function buildIndex() {
  const D = C.D, out = [];
  const add = (type, title, sub, text, extra = {}) => out.push({ type, title, sub, k: fold(`${title} ${sub} ${text}`), ...extra });
  for (const l of D.lessons) add('Cours', `${l.emoji || '📘'} ${l.title}`, l.summary, (l.keywords || []).join(' '), { go: `#/cours/${l.id}` });
  for (const id of ORDER) { const t = T.tenses[id]; if (t) add('Les temps', t.name, t.fr, `${t.markers.join(' ')} ${t.uses.join(' ')}`, { go: `#/temps/fiche/${id}` }); }
  for (const d of T.duels) add('Duel', d.title, `${d.a.name} / ${d.b.name}`, d.tip, { go: '#/temps/duels' });
  for (const m of T.mini) add('Mini-leçon', `${m.emoji} ${m.title}`, m.intro, m.points.join(' '), { go: `#/temps/lecon/${m.id}` });
  for (const g of T.glossary) add('Glossaire', g.term, g.def, g.ex, { go: '#/outils/glossaire' });
  for (const w of D.words) add('Mot', w.en, w.fr, w.ex, { say: w.en });
  for (const v of D.irregular) add('Verbe irrégulier', `${v[0]} – ${v[1]} – ${v[2]}`, v[3], '', { say: `${v[0]}, ${v[1].split('/')[0]}, ${v[2].split('/')[0]}` });
  for (const p of D.phrasal) add('Phrasal verb', p.en, p.fr, p.ex, { say: p.en });
  for (const f of D.fauxAmis) add('Faux ami', f.en, `≠ ${f.piege} · = ${f.sens}`, f.ex, { say: f.en });
  return out;
}
function results() {
  const q = fold(query.trim());
  if (q.length < 2) return `<div class="empty"><div class="e">🔎</div>Tape au moins 2 lettres : un mot anglais, un mot français, un temps, une règle…</div>`;
  index ||= buildIndex();
  const terms = q.split(/\s+/);
  const hits = index.filter((e) => terms.every((t) => e.k.includes(t)))
    .sort((a, b) => (fold(b.title).startsWith(q) - fold(a.title).startsWith(q)) || a.title.length - b.title.length).slice(0, 50);
  if (!hits.length) return `<div class="empty"><div class="e">🤷</div>Aucun résultat pour « ${esc(query)} ».</div>`;
  const hl = (s) => { let h = esc(s); for (const t of terms) { if (t.length < 2) continue; const i = fold(s).indexOf(t); if (i >= 0 && fold(s).length === s.length) { const raw = s.slice(i, i + t.length); h = h.replace(esc(raw), `<span class="hl">${esc(raw)}</span>`); } } return h; };
  return `<p class="small muted" style="margin:12px 4px 8px">${hits.length}${hits.length === 50 ? '+' : ''} résultat${hits.length > 1 ? 's' : ''}</p><div class="list">${hits.map((e) =>
    `<${e.go ? `button class="item" data-go="${e.go}"` : 'div class="item"'}>${e.say ? C.sayBtn(e.say) : ''}<span class="tx"><span class="t">${hl(e.title)}</span>
    <span class="d wrap">${esc(e.type)} · ${hl(e.sub || '')}</span></span>${e.go ? C.I.chev : ''}</${e.go ? 'button' : 'div'}>`).join('')}</div>`;
}
const searchPage = () => `<div class="top">${C.backBtn('#/outils')}<div class="spacer"></div></div>
  <h1 class="h1">Recherche</h1><p class="sub" style="margin:6px 0 14px">Dans les cours, les temps, le vocabulaire, les verbes…</p>
  <input type="search" value="${esc(query)}" data-input="search" placeholder="ex : depuis, since, warehouse, went…" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Rechercher">
  <div id="search-out">${results()}</div>`;

/* ---------------- Favoris ---------------- */
function favsPage() {
  const ids = Object.keys(S().favs).sort((a, b) => S().favs[b] - S().favs[a]);
  const steps = ids.map((id) => [id, C.stepById(id)]).filter(([, s]) => s);
  return `<div class="top">${C.backBtn('#/outils')}<div class="spacer"></div></div>
  <h1 class="h1">Mes favoris</h1><p class="sub" style="margin:6px 0 14px">Les questions que tu as gardées avec ⭐ pendant les exercices.</p>
  ${steps.length ? `<button class="btn btn-gold" data-act="favs-quiz">✍️ Réviser mes ${steps.length} favori${steps.length > 1 ? 's' : ''}</button>
  ${steps.map(([id, st]) => `<div class="mist"><div class="row-flex" style="align-items:flex-start"><div style="flex:1">
    <div class="ctx">${esc(st.label || (st.tense ? TN[st.tense] : C.SECTION[st.section] || ''))}</div>
    <div class="q">${st.review || (st.gap ? fmtGap(st.q, st.options ? st.options[st.answer] : st.expected, true) : fmt(st.q))}</div>
    ${st.options && !st.review?.includes(st.options[st.answer]) ? `<div class="a" style="color:var(--green)">✓ ${esc(st.options[st.answer])}</div>` : st.expected && !st.gap ? `<div class="a" style="color:var(--green)">✓ ${esc(st.expected)}</div>` : ''}
    <div class="x">${fmt(st.explain || '')}</div></div>
    <button class="icon-btn on" data-act="fav" data-arg="${esc(id)}" aria-label="Retirer des favoris">⭐</button></div></div>`).join('')}`
    : '<div class="empty"><div class="e">⭐</div>Pas encore de favori. Pendant un exercice, touche l\'étoile sous la correction pour garder une question.</div>'}`;
}

/* ---------------- Glossaire ---------------- */
const glossary = () => `<div class="top">${C.backBtn('#/outils')}<div class="spacer"></div></div>
  <h1 class="h1">Glossaire</h1><p class="sub" style="margin:6px 0 14px">Les mots de la grammaire, expliqués simplement.</p>
  <div class="list">${[...T.glossary].sort((a, b) => a.term.localeCompare(b.term, 'fr')).map((g) => `<div class="gl"><div class="t">${esc(g.term)}</div><div class="d">${fmt(g.def)}</div><div class="e">${fmt(g.ex)}</div></div>`).join('')}</div>`;

/* ---------------- Outils (onglet Apprendre) ---------------- */
function toolsPage() {
  const nFav = Object.keys(S().favs).length;
  const it = (attr, em, bg, t, d) => `<button class="item" ${attr}><span class="ic" style="background:var(${bg})">${em}</span><span class="tx"><span class="t">${t}</span><span class="d">${d}</span></span>${C.I.chev}</button>`;
  return `<div class="top"><div><h1 class="h1">Apprendre</h1></div></div>${C.learnTabs('outils')}
  <div class="list">
    ${it('data-go="#/outils/recherche"', '🔎', '--blue-soft', 'Recherche', 'Trouve un mot, une règle, un verbe')}
    ${it('data-go="#/outils/favoris"', '⭐', '--gold-soft', 'Mes favoris', nFav ? `${nFav} question${nFav > 1 ? 's' : ''} gardée${nFav > 1 ? 's' : ''}` : 'Garde les questions utiles')}
    ${it('data-go="#/temps/conjugueur"', '⚙️', '--teal-soft', 'Conjugueur', 'N\'importe quel verbe aux 8 temps')}
    ${it('data-go="#/outils/glossaire"', '📖', '--violet-soft', 'Glossaire', `${T.glossary.length} mots de grammaire expliqués`)}
    ${it('data-go="#/temps/antiseche"', '🗒️', '--green-soft', 'Antisèche des temps', 'Une page à imprimer ou relire')}
    ${it('data-act="pomo-open"', '⏲️', '--red-soft', 'Minuteur de concentration', 'Révise 25 min sans distraction')}
    ${it('data-go="#/profil/plan"', '🗓️', '--orange-soft', 'Mon plan de révision', store.set.examDate ? 'Jour par jour jusqu\'à l\'éval' : 'Indique la date de ton éval')}
    ${it('data-go="#/profil/stats"', '📈', '--blue-soft', 'Mes statistiques', 'Calendrier, notes, historique')}
  </div>`;
}

/* ---------------- Statistiques ---------------- */
function weekSum(from) {
  let n = 0, ok = 0, xp = 0, v = 0;
  for (let i = 0; i < 7; i++) { const d = S().days[keyOf(from + i)]; if (d) { n += d.n; ok += d.ok; xp += d.xp; if (d.v || d.fiche) v++; } }
  return { n, ok, xp, v, p: n ? Math.round((100 * ok) / n) : null };
}
function lineChart(vals) {
  const W = 320, H = 150, P = 26, n = vals.length;
  const x = (i) => P + (n === 1 ? (W - 2 * P) / 2 : (i * (W - 2 * P)) / (n - 1)), y = (v) => H - 20 - (v / 20) * (H - 36);
  const grid = [0, 10, 20].map((v) => `<line class="grid" x1="${P}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}"/><text x="4" y="${y(v) + 3}">${v}</text>`).join('');
  const path = vals.map((g, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(g.v).toFixed(1)}`).join(' ');
  return `<svg class="line-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution des notes">${grid}<path class="ln" d="${path}"/>
  ${vals.map((g, i) => `<circle class="dot" cx="${x(i)}" cy="${y(g.v)}" r="4.5"/><text x="${x(i)}" y="${y(g.v) - 9}" text-anchor="middle">${g.v}</text>`).join('')}</svg>`;
}
const GK = { prof: 'QCM du prof', controle: 'Contrôle blanc', diag: 'Test de niveau', 'prof-train': 'QCM du prof (entraînement)' };
function statsPage() {
  const today = dayNum();
  const monday = today - ((new Date().getDay() + 6) % 7);
  const w = weekSum(today - 6), pw = weekSum(today - 13);
  const delta = (a, b, unit = '') => (b == null || a == null ? '' : a > b ? `<span style="color:var(--green)">▲ ${a - b}${unit}</span>` : a < b ? `<span style="color:var(--red)">▼ ${b - a}${unit}</span>` : '<span class="muted">=</span>');
  const weeks = 16, start = monday - (weeks - 1) * 7;
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const n = start + i, d = S().days[keyOf(n)], v = d ? d.n + (d.cards || 0) : 0;
    const l = v === 0 ? '' : v < 10 ? 'l1' : v < 25 ? 'l2' : 'l3';
    return `<i class="${l} ${d?.v || d?.fiche ? 'v' : ''} ${n > today ? 'fut' : ''}" title="${keyOf(n)} : ${v}"></i>`;
  }).join('');
  const grades = S().grades.filter((g) => g.k !== 'prof-train').slice(-12);
  const hist = [...S().history].reverse().slice(0, 25);
  return `<div class="top">${C.backBtn('#/profil')}<div class="spacer"></div></div>
  <h1 class="h1">Mes statistiques</h1>
  <div class="label">Bilan des 7 derniers jours</div>
  <div class="grid2"><div class="stat"><div class="k">Questions</div><div class="v">${w.n}</div><div class="s">${delta(w.n, pw.n)} vs semaine d'avant</div></div>
  <div class="stat"><div class="k">Réussite</div><div class="v">${w.p ?? '—'}<small>${w.p != null ? ' %' : ''}</small></div><div class="s">${delta(w.p, pw.p, ' pts')}</div></div>
  <div class="stat"><div class="k">Jours validés</div><div class="v">${w.v}<small>/7</small></div><div class="s">${delta(w.v, pw.v)}</div></div>
  <div class="stat"><div class="k">Pépites gagnées</div><div class="v">${w.xp}</div><div class="s">${delta(w.xp, pw.xp)}</div></div></div>
  <div class="label">Calendrier (16 semaines)</div>
  <div class="card"><div class="heat">${cells}</div>
  <div class="legend">Moins <i></i><i class="l1" style="background:color-mix(in srgb,var(--act) 28%,var(--card-3))"></i><i style="background:color-mix(in srgb,var(--act) 55%,var(--card-3))"></i><i style="background:var(--act)"></i> Plus · cadre doré = jour validé</div></div>
  <div class="label">Mes notes sur 20</div>
  <div class="card">${grades.length ? `${lineChart(grades)}<div class="small muted" style="margin-top:6px">${grades.slice(-4).reverse().map((g) => `${GK[g.k] || g.k} · ${g.d.split('-').reverse().join('/')} : <b>${g.v}/20</b>`).join('<br>')}</div>`
    : '<p class="muted">Fais le QCM du prof en mode examen ou un contrôle blanc pour voir ta courbe ici.</p>'}</div>
  <div class="label">Dernières séances</div>
  ${hist.length ? `<div class="list">${hist.map((h) => `<div class="item" style="min-height:56px"><span class="tx"><span class="t">${esc(h.t)}</span><span class="d">${h.d.split('-').reverse().join('/')}</span></span>
    <span class="tag ${h.n && h.ok / h.n >= 0.7 ? 'green' : h.n && h.ok / h.n < 0.5 ? 'red' : 'gold'}">${h.ok}/${h.n}</span></div>`).join('')}</div>` : '<div class="card muted">Aucune séance terminée pour l\'instant.</div>'}`;
}

/* ---------------- Plan de révision ---------------- */
function planPage() {
  const ex = store.set.examDate;
  const head = `<div class="top">${C.backBtn('#/profil')}<div class="spacer"></div></div><h1 class="h1">Mon plan de révision</h1>`;
  const dateIn = `<div class="card" style="margin-top:14px"><div class="row-flex"><span style="flex:1;font-weight:700">Date de mon éval</span><input type="date" value="${esc(ex)}" data-input="examDate" aria-label="Date de l'éval"></div></div>`;
  if (!ex) return `${head}<p class="sub" style="margin:6px 0">Indique la date de ton éval : l'appli te prépare un programme jour par jour, en commençant par tes points faibles.</p>${dateIn}`;
  const left = dayNum(ex) - dayNum();
  if (left < 0) return `${head}${dateIn}<div class="empty"><div class="e">🏁</div>Cette date est passée. Indique la date de ta prochaine éval.</div>`;
  const weak = weakTenses(8);
  const duelsFor = { ps: 'd4', pc: 'd4', pp: 'd1', ppc: 'd6', pas: 'd1', pco: 'd5', pap: 'd7', papc: 'd6' };
  const n = Math.min(left, 21);
  const days = [];
  for (let i = 0; i <= n; i++) {
    const rem = left - i;
    let title, tasks;
    if (rem === 0) { title = 'Jour J 💪'; tasks = [['Relis l\'antisèche (5 min)', 'data-go="#/temps/antiseche"'], ['Respire : tu es prêt', '']]; }
    else if (rem === 1) { title = 'Répétition générale'; tasks = [['QCM du prof en mode examen', 'data-act="prof-exam-intro"'], ['Refais tes erreurs', 'data-act="start" data-arg="mistakes"']]; }
    else if (i % 4 === 3) { title = 'Contrôle blanc'; tasks = [['Contrôle blanc noté sur 20', 'data-act="t-exam-intro"'], ['Carnet d\'erreurs', 'data-act="start" data-arg="mistakes"']]; }
    else {
      const t = weak[(i - Math.floor(i / 4)) % weak.length];
      title = TN[t];
      tasks = [[`Fiche : ${TN[t]}`, `data-go="#/temps/fiche/${t}"`], ['12 questions sur ce temps', `data-act="start" data-arg="t-mix:${t}"`], ['Le duel qui va avec', `data-act="start" data-arg="duel:${duelsFor[t]}"`]];
    }
    const d = new Date(); d.setDate(d.getDate() + i);
    days.push(`<div class="plan-day ${i === 0 ? 'today' : ''}"><div class="dd"><small>${d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</small><b>${d.getDate()}</b></div>
      <div class="tx"><b>${esc(title)}</b>${tasks.map(([l, a]) => (i === 0 && a ? `<button class="chip" style="margin:4px 6px 0 0;height:30px" ${a}>${esc(l)} →</button>` : `<div>• ${esc(l)}</div>`)).join('')}</div></div>`);
  }
  return `${head}<div class="card countdown" style="margin-top:14px"><div class="n">J-${left}</div><div><b>${left === 0 ? 'C\'est aujourd\'hui !' : `avant ton éval`}</b><div class="small muted">le ${new Date(ex).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</div></div></div>
  <p class="small muted" style="margin:12px 4px">Le plan commence par tes temps les plus faibles et s'adapte à tes résultats. Fais au moins la fiche du jour !</p>
  <div class="list">${days.join('')}</div>${left > 21 ? '<p class="small muted center" style="margin-top:10px">… la suite s\'affichera au fil des jours.</p>' : ''}${dateIn}`;
}

/* ---------------- Minuteur de concentration ---------------- */
const P = { total: 25 * 60, left: 25 * 60, running: false, end: 0, t: null };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function pomoTick() {
  if (P.running) {
    P.left = Math.max(0, Math.round((P.end - Date.now()) / 1000));
    if (P.left === 0) {
      P.running = false; clearInterval(P.t);
      sfx.win(); haptic(3); C.addXp(15);
      S().history.push({ d: dayKey(), t: `Concentration ${P.total / 60} min`, k: 'pomo', ok: 1, n: 1 });
      store.save();
      toast('Séance de concentration terminée ! +15 pépites. Fais une pause de 5 min.', '⏲️', 4200);
    }
  }
  const pill = document.getElementById('pomo');
  if (pill) { pill.style.display = P.running || (P.left < P.total && P.left > 0) ? '' : 'none'; pill.textContent = `⏲️ ${mmss(P.left)}${P.running ? '' : ' ⏸'}`; }
  const big = document.getElementById('pomo-big');
  if (big) big.textContent = mmss(P.left);
  const btn = document.getElementById('pomo-go');
  if (btn) btn.textContent = P.running ? 'Pause' : P.left < P.total && P.left > 0 ? 'Reprendre' : 'Démarrer';
}
function pomoSheet() {
  C.sheet(`<h2 class="h2">Minuteur de concentration</h2><p class="sub" style="margin-top:6px">Range ton téléphone dans un coin de ta tête : une seule tâche, sans notifications. Ensuite, 5 min de pause.</p>
  <div class="pomo-big" id="pomo-big">${mmss(P.left)}</div>
  <div class="center" style="margin-bottom:6px"><div class="seg">${[10, 15, 25, 40].map((m) => `<button class="${P.total === m * 60 ? 'on' : ''}" data-act="pomo-set" data-arg="${m}">${m} min</button>`).join('')}</div></div>
  <div class="cta-stack"><button class="btn btn-gold" id="pomo-go" data-act="pomo-go">${P.running ? 'Pause' : 'Démarrer'}</button><button class="btn btn-dark" data-act="pomo-reset">Remettre à zéro</button></div>`);
}

/* ---------------- Premier lancement / nouveautés ---------------- */
let onbStep = 0;
function onbHtml() {
  const dots = `<div class="dots">${[0, 1, 2].map((i) => `<i class="${i === onbStep ? 'on' : ''}"></i>`).join('')}</div>`;
  const set = store.set;
  const pages = [
    `<div class="big">💎</div><h1 class="h1">Bienvenue dans Pépite TOEIC</h1>
    <p class="sub" style="margin-top:10px">10 minutes par jour pour être au point en anglais, et surtout sur <b>les temps du présent et du passé</b>.</p>
    <div class="feat"><span class="e">⏳</span><span><b>Les 8 temps, enfin clairs</b>Une frise, une fiche par temps, des duels pour les confusions.</span></div>
    <div class="feat"><span class="e">📝</span><span><b>Le QCM de ton prof</b>Les 40 questions, notées sur 20, avec les erreurs à refaire.</span></div>
    <div class="feat"><span class="e">🎮</span><span><b>Des exercices variés</b>Conjugue, dictée, phrases dans l'ordre, survie, paires…</span></div>
    <label class="small muted" style="margin-top:20px;display:block;font-weight:700">Ton prénom (facultatif)</label>
    <input type="text" id="onb-name" value="${esc(set.name)}" maxlength="20" autocomplete="given-name" placeholder="Martin">`,
    `<div class="big">🗓️</div><h1 class="h1">Ton objectif</h1>
    <p class="sub" style="margin-top:10px">Avec la date de ton éval, l'appli affiche un compte à rebours et te prépare un plan jour par jour.</p>
    <label class="small muted" style="margin-top:18px;display:block;font-weight:700">Date de ton éval (facultatif)</label>
    <input type="date" id="onb-date" value="${esc(set.examDate)}">
    <label class="small muted" style="margin-top:18px;display:block;font-weight:700">Combien de questions par jour ?</label>
    <div class="seg" style="margin-top:8px">${[[10, '10 · tranquille'], [20, '20 · sérieux'], [30, '30 · à fond']].map(([v, l]) => `<button class="${set.goal === v ? 'on' : ''}" data-act="onb-goal" data-arg="${v}">${l}</button>`).join('')}</div>
    <div class="feat"><span class="e">🔔</span><span><b>Rappel tous les jours vers 18 h</b>Une notification ntfy te rappelle de faire ta fiche du jour.</span></div>`,
    `<div class="big">🧭</div><h1 class="h1">Par quoi on commence ?</h1>
    <p class="sub" style="margin-top:10px">Le test de niveau (16 questions, 5 min) repère les temps qui te posent problème. L'appli s'en sert pour ta fiche du jour et ton plan.</p>
    <div class="cta-stack"><button class="btn btn-gold" data-act="onb-go" data-arg="diag">🧭 Faire le test de niveau</button>
    <button class="btn btn-dark" data-act="onb-go" data-arg="prof">📝 Commencer par le QCM du prof</button>
    <button class="btn btn-dark" data-act="onb-go" data-arg="fiche">📒 Voir ma fiche du jour</button></div>`,
  ];
  return `<div class="in">${dots}${pages[onbStep]}<div class="foot">${onbStep < 2 ? '<button class="btn btn-gold" data-act="onb-next">Continuer</button>' : ''}
    <button class="btn btn-ghost" data-act="onb-skip">${onbStep < 2 ? 'Passer' : 'Plus tard'}</button></div></div>`;
}
function showOnb() {
  let el = document.getElementById('onb');
  if (!el) { el = document.createElement('div'); el.id = 'onb'; el.className = 'onb'; document.getElementById('app').appendChild(el); }
  el.innerHTML = onbHtml();
  document.body.classList.add('immersive');
}
function saveOnbFields() {
  const n = document.getElementById('onb-name'), d = document.getElementById('onb-date');
  if (n) store.set.name = n.value.trim().slice(0, 20);
  if (d) store.set.examDate = d.value;
  store.save();
}
function closeOnb() {
  saveOnbFields();
  S().onb = 2; store.save();
  document.getElementById('onb')?.remove();
  document.body.classList.remove('immersive');
  C.render();
}
const NEWS = [
  ['🎨', 'Nouveau design clair, avec thème sombre et taille du texte au choix (Profil)'],
  ['⏳', 'Un onglet « Temps » : frise interactive, 8 fiches complètes, 14 duels, la recette des temps'],
  ['📝', 'Le QCM de ton prof (40 questions), en entraînement ou en examen noté sur 20'],
  ['🎯', 'Contrôle blanc et test de niveau notés sur 20, avec ta courbe de notes'],
  ['⌨️', 'De nouveaux exercices : Conjugue, Quel temps ?, Trouve l\'erreur, Traduis, Dans l\'ordre, Dictée, Histoires'],
  ['🎮', 'Des jeux : Survie, Vrai ou faux, Paires, Mots-signaux, Son du -ed, Irréguliers à taper'],
  ['⚙️', 'Un conjugueur, 10 mini-leçons, un glossaire et une antisèche imprimable'],
  ['🔎', 'Recherche, favoris ⭐, notes perso, plan de révision, minuteur, statistiques et nouveaux badges'],
];

/* ---------------- Installation ---------------- */
export function install(core) {
  C = core;
  C.ROUTES.push(
    [/^#\/outils$/, () => toolsPage()],
    [/^#\/outils\/recherche$/, () => searchPage()],
    [/^#\/outils\/favoris$/, () => favsPage()],
    [/^#\/outils\/glossaire$/, () => glossary()],
    [/^#\/profil\/stats$/, () => statsPage()],
    [/^#\/profil\/plan$/, () => planPage()],
  );
  C.INPUT.search = (el) => { query = el.value; const o = document.getElementById('search-out'); if (o) o.innerHTML = results(); };
  C.INPUT.memo = (el) => { const k = el.dataset.arg; if (el.value.trim()) S().memo[k] = el.value; else delete S().memo[k]; store.save(); };
  Object.assign(C.ACT, {
    fav: (arg, el) => {
      const on = !S().favs[arg];
      if (on) S().favs[arg] = Date.now(); else delete S().favs[arg];
      store.save();
      if (el) { el.classList.toggle('on', on); if (el.dataset.label) el.innerHTML = on ? '⭐ Gardée' : '☆ Garder'; }
      toast(on ? 'Ajoutée à tes favoris' : 'Retirée des favoris', on ? '⭐' : '☆', 1500);
      if (location.hash === '#/outils/favoris' && !C.inQuiz()) C.render();
    },
    'favs-quiz': () => {
      const steps = Object.keys(S().favs).map((id) => C.stepById(id)).filter(Boolean);
      C.startQuiz({ title: 'Mes favoris', steps });
    },
    'pomo-open': () => pomoSheet(),
    'pomo-set': (arg) => { if (P.running) return; P.total = P.left = Number(arg) * 60; C.closeSheets(); pomoSheet(); pomoTick(); },
    'pomo-go': () => {
      if (P.running) { P.running = false; clearInterval(P.t); }
      else { if (P.left <= 0) P.left = P.total; P.running = true; P.end = Date.now() + P.left * 1000; clearInterval(P.t); P.t = setInterval(pomoTick, 500); }
      pomoTick();
    },
    'pomo-reset': () => { P.running = false; clearInterval(P.t); P.left = P.total; pomoTick(); },
    share: async (arg) => {
      try { if (navigator.share) { await navigator.share({ title: 'Pépite TOEIC', text: arg }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(arg); toast('Résultat copié, colle-le où tu veux', '📋'); } catch { toast('Partage indisponible', '⚠️'); }
    },
    'onb-next': () => { saveOnbFields(); onbStep = Math.min(2, onbStep + 1); showOnb(); },
    'onb-goal': (arg) => { store.set.goal = Number(arg); store.save(); saveOnbFields(); showOnb(); },
    'onb-skip': () => closeOnb(),
    'onb-go': (arg) => {
      closeOnb();
      if (arg === 'diag') C.ACT['diag-intro']();
      else if (arg === 'prof') C.go('#/temps/prof');
      else C.go('#/fiche');
    },
    'onb-show': () => { onbStep = 0; showOnb(); },
    'news-ok': () => { S().onb = 2; store.save(); C.closeSheets(); },
  });
  const pill = document.createElement('button');
  pill.id = 'pomo'; pill.className = 'pomo-pill'; pill.dataset.act = 'pomo-open'; pill.style.display = 'none';
  document.getElementById('app').appendChild(pill);
}
/** Au démarrage : accueil (nouvel utilisateur) ou liste des nouveautés (utilisateur existant). */
export function firstRun() {
  if (S().onb === 2) return;
  if (S().xp > 0 || Object.values(S().days).some((d) => d.n || d.cards || d.fiche)) {
    S().onb = 2; store.save();
    C.sheet(`<div style="font-size:44px">✨</div><h2 class="h2" style="margin-top:8px">Pépite TOEIC fait peau neuve</h2>
      <p class="sub" style="margin-top:6px">Ta progression est gardée. Voici ce qui change :</p>
      <div class="news">${NEWS.map(([e, t]) => `<div><span>${e}</span><span>${esc(t)}</span></div>`).join('')}</div>
      <div class="cta-stack"><button class="btn btn-gold" data-act="news-ok">Découvrir</button></div>`);
  } else { onbStep = 0; showOnb(); }
}
