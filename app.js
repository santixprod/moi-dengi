// Мои деньги — учёт и аналитика личных финансов. Все данные хранятся в localStorage.
'use strict';
// ---------- категории по умолчанию ----------
const DEF = {
  out: [['Еда','🍔','#f59e0b'],['Транспорт','🚌','#3b82f6'],['Такси','🚕','#eab308'],['Каршеринг','🚗','#06b6d4'],['Жильё','🏠','#8b5cf6'],['Связь','📱','#14b8a6'],
    ['Здоровье','💊','#ef4444'],['Покупки','🛍️','#ec4899'],['Развлечения','🎉','#f97316'],['Подписки','📺','#6366f1'],['Кредиты','🏦','#64748b'],['Снятие','🏧','#78716c'],
    ['Переводы','💸','#0ea5e9'],['Прочее','✨','#a1a1aa']],
  in: [['Доход','💰','#10b981'],['Кешбек','🎁','#22c55e'],['Возврат','↩️','#84cc16'],['Переводы','💸','#0ea5e9'],['Прочее','✨','#a1a1aa']]
};
const COLORS = ['#f59e0b','#ef4444','#ec4899','#8b5cf6','#6366f1','#3b82f6','#0ea5e9','#06b6d4','#14b8a6','#10b981','#84cc16','#eab308','#f97316','#78716c','#64748b','#a1a1aa'];
const EMOJI = Object.entries({
  'Еда и напитки': '🍔 🛒 🍽️ ☕ 🍕 🍟 🌭 🥪 🌮 🍣 🍜 🍲 🥗 🍗 🥩 🍖 🐟 🥚 🧀 🥛 🍞 🥐 🥦 🥕 🍎 🍌 🍓 🍉 🍰 🎂 🍩 🍪 🍫 🍦 🧃 🥤 🍵 🍺 🍷 🍸 🛵',
  'Транспорт и поездки': '🚌 🚕 🚗 🚘 🚙 🏍️ 🚲 🛴 🚇 🚆 ⛽ 🔋 🅿️ 🛞 🧽 ✈️ 🧳 🏨 🏖️ 🏝️ 🏔️ ⛺ 🎒 🧭 🗺️ 🚢 🎫 📸',
  'Дом и быт': '🏠 🏡 🏢 🔑 🛋️ 🛏️ 🚿 🧹 🧺 🧼 🧻 💡 💧 🔥 🔌 🔧 🔨 🧰 🎨 🪴 🌱 📦 🗑️',
  'Покупки и стиль': '🛍️ 👕 👗 👖 👟 👠 🥾 🧥 🧢 👜 👓 ⌚ 💍 💎 💄 💅 💇 🧴 🎁 💐 🌹 🎀',
  'Здоровье и спорт': '💊 🩺 🏥 🦷 👁️ 💉 🧠 💆 🧘 🏋️ 🏃 🚴 🏊 🧗 ⛷️ 🏂 ⛸️ 🥊 ⚽ 🏀 🎾 🏐 🏓 🎣 🏆',
  'Досуг и техника': '🎉 🎮 🎬 🎭 🎵 🎧 🎸 🎤 🎲 🎳 🎯 🎢 📚 📺 📱 💻 🖨️ 📷 🌐 🎄 🎆 🚬 💨',
  'Семья и питомцы': '👶 🧸 🍼 👨‍👩‍👧 👵 ❤️ 💑 💒 🐶 🐱 🐾 🐠 🦜 🐴 🎓 🏫 ✏️ 🎈',
  'Деньги и дела': '💰 💸 💵 💳 🏦 🏧 🪙 📈 📉 💼 🧾 📄 ⚖️ 🛡️ 🤝 🤲 🕌 ⛪ 🏛️ 📮 🚨 🔁 ↩️ ⭐ ✨ ❓ 🏷️'
}).map(([g, l]) => [g, l.split(' ')]);
const ACCENTS = [['#6c5ce7','#a29bfe'],['#2563eb','#60a5fa'],['#059669','#34d399'],['#ea580c','#fb923c'],['#db2777','#f472b6'],['#334155','#64748b'],['#d62839','#ff7a59']];
const XMAS = 6; // тема «Новый год»: красный акцент, в тёмной теме — ёлочно-зелёный фон
// в новогодний сезон — тема «Новый год», если цвет не выбирали вручную
const accI = () => S.accentSet || !nyOn() ? (S.accent || 0) : XMAS;
const RFD = /возврат|повернен|refund|reversal|скасув|отмена операц/i;
const clean = s => String(s || '').replace(/['"`<>&\\$]/g, '').trim();

// ---------- хранилище ----------
let S; try { S = JSON.parse(localStorage.getItem('money') || ''); } catch (e) {}
S = Object.assign({ ops: [], rules: {}, cur: '₸', budgets: {}, theme: 'auto', accent: 0 }, S || {});
if (!S.cats) {
  S.cats = { out: DEF.out.map(([n, e, c]) => ({ n, e, c })), in: DEF.in.map(([n, e, c]) => ({ n, e, c })) };
  S.ops.forEach(o => { const t = o.amt > 0 ? 'in' : 'out'; if (!S.cats[t].some(c => c.n == o.cat)) S.cats[t].push({ n: o.cat, e: '🏷️', c: '#a1a1aa' }); });
  if (S.ops.length) S.onb = true; // старые пользователи не видят приветствие
}
const save = () => { try { localStorage.setItem('money', JSON.stringify(S)); } catch (e) { toast('Не удалось сохранить: память переполнена'); } };

// модуль чтения PDF подгружается только когда нужен
window.loadPdfJs = () => new Promise((ok, no) => { if (window.pdfjsLib) return ok(); const s = document.createElement('script'); s.src = 'lib/pdf.min.js'; s.onload = () => window.pdfjsLib ? ok() : no(new Error('модуль PDF не запустился')); s.onerror = () => no(new Error('не загрузился модуль PDF')); document.head.appendChild(s); });

// ---------- утилиты ----------
const $ = q => document.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = n => (Math.round(n) + 0).toLocaleString('ru-RU');
const fm = n => S.hide ? '••• ' + S.cur : num(n) + ' ' + S.cur;
const fmS = n => S.hide ? '•••' : Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : Math.abs(n) >= 1e3 ? Math.round(n / 1e3) + 'K' : Math.round(n) + '';
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const curM = () => today().slice(0, 7);
const addM = (k, d) => { const t = new Date(k + '-15T12:00'); t.setMonth(t.getMonth() + d); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'); };
const mName = (k, o = { month: 'long', year: 'numeric' }) => new Date(k + '-15T12:00').toLocaleDateString('ru-RU', o).replace(' г.', '');
const dim = k => new Date(+k.slice(0, 4), +k.slice(5), 0).getDate();
const dmy = d => d.split('-').reverse().join('.');
const plural = (n, a, b, c) => n % 10 == 1 && n % 100 != 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c;
const tp = o => o.amt > 0 ? 'in' : 'out';
const cat = (n, t) => (S.cats[t] || []).find(c => c.n == n) || S.cats.out.find(c => c.n == n) || S.cats.in.find(c => c.n == n) || topicBy(n, t) || { n, e: '🏷️', c: '#a1a1aa' };
const icon = (n, t, sz = 40) => { const c = cat(n, t); return `<span class="ic" style="background:${c.c}22;width:${sz}px;height:${sz}px">${c.e}</span>`; };
const topicBy = (n, t) => (t == 'in' ? TOPICS_IN : TOPICS).find(x => x.n == n);
const live = o => !o.ex;
const toast = m => { const t = $('#toast'), up = $('#mod').style.display == 'flex' || $('#ob').style.display == 'block'; t.style.top = up ? 'calc(14px + env(safe-area-inset-top))' : 'auto'; t.style.bottom = up ? 'auto' : ''; t.onclick = null; t.textContent = m; t.style.display = 'block'; clearTimeout(t.h); t.h = setTimeout(() => t.style.display = 'none', 3200); };
// Окна. MB — куда вернуться по «назад» (например, из «Новой категории» обратно в форму операции).
let MB = null;
const modalOpen = () => $('#mod').style.display == 'flex', obOpen = () => $('#ob').style.display == 'block';
const lock = () => { document.documentElement.style.overflow = modalOpen() || obOpen() ? 'hidden' : ''; };
const modal = (h, back) => { MB = back || null; const t = $('#toast'); t.style.display = 'none'; clearTimeout(t.h); $('#mb').innerHTML = `<button class="mx" onclick="backM()" aria-label="Закрыть">✕</button>` + h; $('#mod').style.display = 'flex'; $('#mb').scrollTop = 0; lock(); };
const closeM = () => { MB = null; $('#mod').style.display = 'none'; lock(); };
function backM() { if (MB) { const b = MB; MB = null; b(); } else closeM(); }
const fallback = t => (S.cats[t].find(c => c.n == 'Прочее') || S.cats[t][0] || { n: 'Прочее' }).n;
const months = () => [...new Set(S.ops.map(o => o.date.slice(0, 7)))].sort();
const sumOut = l => -l.filter(o => o.amt < 0).reduce((s, o) => s + o.amt, 0);
const sumIn = l => l.filter(o => o.amt > 0).reduce((s, o) => s + o.amt, 0);
const opsM = k => S.ops.filter(o => live(o) && o.date.startsWith(k));
// для текущего месяца сравниваем с тем же числом дней прошлых месяцев
const cmpDay = k => k == curM() ? new Date().getDate() : 31;
const opsMd = (k, d) => opsM(k).filter(o => +o.date.slice(8) <= d);
const byCat = l => { const r = {}; l.filter(o => o.amt < 0).forEach(o => r[o.cat] = (r[o.cat] || 0) - o.amt); return r; };

// ---------- распознавание категорий ----------
// Категория человека, которая соответствует теме: по названию, по прежнему названию (после переименования) или по синониму.
function topicCat(tp_, t) {
  const L = S.cats[t], c = L.find(c => c.n == tp_.n) || L.find(c => c.t == tp_.n) || L.find(c => !c.t && !topicBy(c.n, t) && cHit(cNorm(c.n), tp_.a));
  return c ? c.n : null;
}
// Слова категории: заданные вручную и, для своих категорий, само название («Рыбалка» найдёт «рыбалк…»).
function ownHit(tx, c, t) {
  const k = c.k ? cHit(tx, cWords(c.k.split(',').map(w => w.trim().length > 3 ? w + '*' : w).join(','))) : 0; if (k) return 100 + k;
  if (topicBy(c.n, t) || c.t || DEF[t].some(d => d[0] == c.n)) return 0;
  return cHit(tx, cNorm(c.n).trim().split(' ').filter(w => w.length > 2).map(w => ({ s: ' ' + (w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w + ' '), l: w.length })));
}
// Возвращает { cat — что поставить сейчас, sug — какую новую категорию предложить, hit — распознано уверенно, rule — человек так решил сам }
function think(r) {
  const inn = r.amt > 0, t = inn ? 'in' : 'out', note = r.note || '', tx = ((r.op || '') + ' ' + note).toLowerCase(), k = (inn ? '+' : '-') + mkey(note);
  const ok = n => S.cats[t].some(c => c.n == n) ? n : null;
  if (S.rules[k] && ok(S.rules[k])) return { cat: S.rules[k], rule: 1 };
  const nt = cNorm(note), own = S.cats[t].map(c => [ownHit(nt, c, t), c.n]).filter(x => x[0]).sort((a, b) => b[0] - a[0])[0];
  if (own) return { cat: own[1], hit: 1, own: 1 };
  if (inn && /кешб|кэшб|cashback|cash\s?back|бонус|bonus/.test(tx)) return { cat: ok('Кешбек') || fallback(t) };
  if (inn && RFD.test(tx)) return { cat: ok('Возврат') || fallback(t) };
  if (!inn && /снятие|withdraw/i.test(r.op || '')) return { cat: ok('Снятие') || fallback(t) };
  // в переводах получатель — обычно человек, поэтому магазины по имени не угадываем
  const tr = /перевод|transfer|p2p/.test(tx) || (!r.op && r.cat == 'Переводы');
  for (const { t: x } of [...cTopics(note, inn)].sort((a, b) => (b.l + (b.t.h && topicCat(b.t, t) ? 50 : 0)) - (a.l + (a.t.h && topicCat(a.t, t) ? 50 : 0)))) {
    if (tr && !inn && !['Жильё', 'Кредиты'].includes(x.n)) continue;
    const have = topicCat(x, t); if (have) return { cat: have, hit: 1 };
    if (x.h) continue;
    if (!x.p) continue; // базовую категорию человек удалил — не навязываем
    const par = topicBy(x.p, t);
    return { cat: (par && topicCat(par, t)) || ok(x.p) || fallback(t), sug: x.n, hit: 1 };
  }
  if (tr) return { cat: ok('Переводы') || fallback(t) };
  const h = !inn && RU.find(([c, re]) => re.test(tx)), hc = h && topicBy(h[0], t);
  return { cat: inn ? ok('Доход') || fallback(t) : (hc && topicCat(hc, t)) || (h && ok(h[0])) || fallback(t), un: !inn && !h };
}
const guess = r => think(r).cat;
// Создать категорию по теме, если её ещё нет
function ensureCat(n, t) { if (S.cats[t].some(c => c.n == n)) return; const x = topicBy(n, t); if (!x) return; const L = S.cats[t], i = L.findIndex(c => c.n == 'Прочее'); L.splice(i < 0 ? L.length : i, 0, { n, e: x.e, c: x.c }); }
// Включать ли предложение сразу: нет, если от него раньше отказались или если оно заберёт траты из категории с бюджетом
const sugOn = (n, t) => { const x = topicBy(n, t), p = x && x.p && topicBy(x.p, t), pc = p && topicCat(p, t); return !(S.noCat || {})[n] && !(t == 'out' && pc && S.budgets[pc] > 0); };
// Что изменится, если заново распознать сохранённые операции. Решения человека не трогаем.
function scan() {
  const G = {}, M = new Map(); // одинаковые места разбираем один раз
  const K = {}, known = (c, t) => K[t + c] ??= DEF[t].some(d => d[0] == c) || (t == 'out' ? TOPICS : TOPICS_IN).some(x => topicCat(x, t) == c);
  S.ops.forEach(o => {
    const t = tp(o), mk = [t, o.op, o.cat == 'Переводы', o.note].join('|'), r = M.get(mk) || think(o); M.set(mk, r); if (r.rule || !r.hit) return;
    const to = r.sug || r.cat; if (to == o.cat) return;
    if (o.man && o.cat != 'Прочее' && o.cat != 'Доход') return;
    if (!r.own && !known(o.cat, t)) return;
    const g = G[t + to] = G[t + to] || { t, to, isNew: !!r.sug, ops: [] }; g.ops.push(o);
  });
  return Object.values(G).map(g => ({ ...g, on: !g.isNew || sugOn(g.to, g.t), sum: g.ops.reduce((s, o) => s + Math.abs(o.amt), 0) })).sort((a, b) => b.sum - a.sum);
}
const names = (l, n = 4) => { const u = [...new Set(l.map(o => o.note).filter(Boolean))]; return esc(u.slice(0, n).join(', ')) + (u.length > n ? ` и ещё ${u.length - n}` : ''); };
const opsN = n => n + ' ' + plural(n, 'операция', 'операции', 'операций');

let SM = null, SMonly = null;
function smartM(only) {
  SMonly = only || null; SM = scan().filter(g => !only || g.to == only); if (only) SM.forEach(g => g.on = true); smartDraw();
}
// перерисовать список, сохранив выключенные переключатели
function smartKeep() { const off = SM.filter(g => !g.on).map(g => g.to); render(); SMonly = null; SM = scan(); SM.forEach(g => { if (off.includes(g.to) && g.isNew) g.on = false; }); smartDraw(); }
// своя категория прямо из распознавания; id — операция, для которой её создают
function smartNew(id) {
  catEdit('out', -1, 0, n => { const o = n && id && S.ops.find(x => x.id == id); if (o) { o.cat = n; learn(o, n); save(); } smartKeep(); if (n) toast(o ? 'Запомнил: ' + n : `Категория «${n}» добавлена`); }, !!id);
}
function unknowns() {
  const U = {}; S.ops.forEach(o => { if (o.amt < 0 && o.cat == fallback('out') && think(o).un && mkey(o.note)) { const k = mkey(o.note); (U[k] = U[k] || []).push(o); } });
  return Object.values(U).sort((a, b) => sumOut(b) - sumOut(a)).slice(0, 10);
}
function smartDraw() {
  const U = SMonly ? [] : unknowns(), n = SM.filter(g => g.on).reduce((s, g) => s + g.ops.length, 0), sc = $('#mb').scrollTop;
  modal(`<h3>✨ Распознать категории</h3>
  ${SM.length ? `<p class="mu">Вот что можно уточнить. Снимите переключатель, если перенос не нужен. То, что вы выбирали вручную, не изменится.</p>
  <div class="card">${SM.map((g, i) => `<div class="row" style="cursor:pointer" onclick="SM[${i}].on=!SM[${i}].on;smartDraw()">${icon(g.to, g.t)}<div class="g"><b>${esc(g.to)}</b>${g.isNew ? '<span class="nw">новая</span>' : ''}<div class="mu">${opsN(g.ops.length)} · ${fm(g.sum)}</div><div class="mu">${names(g.ops)}</div>${budNote(g)}</div><span class="tg${g.on ? ' on' : ''}"><i></i></span></div>`).join('')}</div>
  <button class="pri" ${n ? '' : 'disabled style="opacity:.5"'} onclick="smartApply()">Перенести: ${opsN(n)}</button>` : `<div class="card" style="text-align:center"><div style="font-size:42px">👌</div><p>Всё, что приложение узнаёт, уже разложено по категориям.</p></div>`}
  <button style="width:100%;margin-top:10px" onclick="smartNew()">＋ Добавить свою категорию</button>
  ${U.length ? `<div class="card" style="margin-top:14px"><h3>🤔 Не узнал эти места</h3><p class="mu">Выберите категорию один раз — приложение запомнит её.</p>${U.map(l => `<div class="row"><div class="g"><div class="n">${esc(l[0].note)}</div><div class="mu">${opsN(l.length)} · ${fm(sumOut(l))}</div></div><select data-id="${l[0].id}" onchange="unkSet(this)" style="width:auto;max-width:150px;margin:0;padding:8px;font-size:13px"><option value="">Выбрать…</option><option value="+">＋ Новая категория</option>${S.cats.out.filter(c => c.n != l[0].cat).map(c => `<option value="${esc(c.n)}">${c.e} ${esc(c.n)}</option>`).join('')}</select></div>`).join('')}</div>` : ''}`);
  $('#mb').scrollTop = sc;
}
const budNote = g => { if (!g.isNew || g.t != 'out') return ''; const b = [...new Set(g.ops.map(o => o.cat))].find(c => S.budgets[c] > 0); return b ? `<div class="mu" style="color:var(--warn)">Уйдёт из бюджета «${esc(b)}»</div>` : ''; };
function unkSet(el) { if (el.value == '+') return smartNew(+el.dataset.id); const o = S.ops.find(x => x.id == el.dataset.id), c = el.value; if (!o || !c) return; o.cat = c; learn(o, c); save(); smartKeep(); toast('Запомнил: ' + c); }
let UNDO = null;
function smartApply() {
  UNDO = { cats: JSON.stringify(S.cats), ops: SM.flatMap(g => g.on ? g.ops.map(o => [o.id, o.cat]) : []) };
  const n = applyGroups(SM); save(); closeM(); render();
  toast(`Перенесено: ${opsN(n)}. Нажмите, чтобы отменить`);
  const t = $('#toast'); clearTimeout(t.h); t.h = setTimeout(() => t.style.display = 'none', 7000); t.onclick = smartUndo;
}
function applyGroups(G) {
  let n = 0; S.noCat = S.noCat || {};
  G.forEach(g => { if (!g.on) { if (g.isNew) S.noCat[g.to] = 1; return; } delete S.noCat[g.to]; ensureCat(g.to, g.t); g.ops.forEach(o => { o.cat = g.to; n++; }); });
  return n;
}
function smartUndo() { if (!UNDO) return; const m = new Map(UNDO.ops); S.cats = JSON.parse(UNDO.cats); S.ops.forEach(o => { if (m.has(o.id)) o.cat = m.get(o.id); }); UNDO = null; save(); render(); toast('Вернул как было'); }
function smartCard() {
  const G = scan().filter(g => g.on), n = G.reduce((s, g) => s + g.ops.length, 0); if (!n) return '';
  return `<div class="card" style="display:flex;gap:12px;align-items:center;cursor:pointer" onclick="smartM()"><span style="font-size:28px">✨</span><div style="flex:1;min-width:0"><b>Уточнить категории</b><div class="mu">${opsN(n)}: ${G.slice(0, 4).map(g => cat(g.to, g.t).e + ' ' + esc(g.to)).join(', ')}${G.length > 4 ? '…' : ''}</div></div><b class="lnk">›</b></div>`;
}

function learn(o, c) {
  const k = mkey(o.note); if (!k) return 0; const s = o.amt > 0; let n = 0;
  S.rules[(s ? '+' : '-') + k] = c;
  S.ops.forEach(x => { if (x !== o && (x.amt > 0) == s && mkey(x.note) == k && x.cat != c) { x.cat = c; n++; } });
  return n;
}

// ---------- тема ----------
function applyTheme() {
  const r = document.documentElement, a = ACCENTS[accI()] || ACCENTS[0];
  if (S.theme == 'auto') delete r.dataset.theme; else r.dataset.theme = S.theme;
  r.style.setProperty('--ac', a[0]); r.style.setProperty('--ac2', a[1]);
  if (accI() == XMAS) r.dataset.xmas = 1; else delete r.dataset.xmas;
  document.body.classList.toggle('ny', nyOn());
  document.querySelector('meta[name=theme-color]').content = a[0];
}

// ---------- состояние экрана ----------
let tab = 'stats', per = curM(), fc = '', fd = '', q = '', PR = [];
const inP = o => per == 'all' || o.date.startsWith(per);
function go(t) { tab = t; if (t != 'ops') { fd = ''; } render(); scrollTo(0, 0); }
function shift(d) { if (per == 'all') per = curM(); else per = addM(per, d); fd = ''; render(); }
function togglePer() { per = per == 'all' ? (months().pop() || curM()) : 'all'; fd = ''; render(); }

function render() {
  applyTheme();
  $('#nav').innerHTML = [['stats','📊','Обзор'],['ops','📋','Операции'],['add','+',''],['load','📥','Выписка'],['more','⚙️','Ещё']].map(([k, i, t]) =>
    k == 'add' ? `<button class="add" onclick="opForm()" aria-label="Добавить операцию"><span>+</span></button>` :
    `<button class="${tab == k ? 'on' : ''}" onclick="go('${k}')"><span>${i}</span>${t}</button>`).join('');
  $('#app').innerHTML = ({ stats, ops: opsV, load, more })[tab]();
  if (tab == 'ops') opsList();
  if (nyOn() && tab == 'stats') startSnow(); else stopSnow();
}
const topBar = () => `<div class="top"><div class="brand"><div class="logo"><img src="icons/icon-192.png" alt="">${nyOn() ? HAT : ''}</div><div><b>Мои <span>деньги</span></b><small>by Santix</small></div></div><button class="ib" onclick="S.hide=!S.hide;save();render()" title="Скрыть суммы">${S.hide ? '🙈' : '👁️'}</button></div>`;

// ---------- регулярные платежи ----------
function regulars() {
  const g = {}, last = S.ops.reduce((m, o) => o.date > m ? o.date : m, '');
  S.ops.filter(o => o.amt < 0 && live(o)).forEach(o => { const k = mkey(o.note); if (k) (g[k] = g[k] || []).push(o); });
  return Object.values(g).map(l => {
    const ms = new Set(l.map(o => o.date.slice(0, 7)));
    if (ms.size < 2 || l.length / ms.size > 1.5) return null;
    const a = l.map(o => -o.amt).sort((x, y) => x - y), med = a[a.length >> 1];
    if (l.filter(o => Math.abs(-o.amt - med) / med < .25).length < l.length * .6) return null;
    const ld = l.map(o => o.date).sort().pop();
    if ((new Date(last) - new Date(ld)) / 864e5 > 45) return null;
    const nx = new Date(ld + 'T12:00'); nx.setMonth(nx.getMonth() + 1);
    return { name: l[0].note, cat: l[l.length - 1].cat, amt: med, last: ld, next: nx.toISOString().slice(0, 10), n: ms.size };
  }).filter(Boolean).sort((a, b) => b.amt - a.amt);
}
function regM() {
  const R = regulars(), tot = R.reduce((s, r) => s + r.amt, 0);
  modal(`<h3>🔁 Подписки и регулярные</h3><p class="mu">Приложение само нашло платежи, которые повторяются каждый месяц примерно на одну сумму.</p>
  ${R.length ? `<div class="card"><div class="mu">Всего в месяц</div><b style="font-size:24px">${fm(tot)}</b><div class="mu">≈ ${fm(tot * 12)} в год</div></div>
  <div class="card">${R.map(r => `<div class="row">${icon(r.cat, 'out')}<div class="g"><div class="n">${esc(r.name)}</div><div class="mu">${r.n} ${plural(r.n, 'месяц', 'месяца', 'месяцев')} подряд · след. ~${dmy(r.next).slice(0, 5)}</div></div><b>${fm(r.amt)}</b></div>`).join('')}</div>`
    : '<div class="card mu">Пока не найдено. Нужна выписка хотя бы за 2 месяца.</div>'}
  <button class="pri" onclick="closeM()">Закрыть</button>`);
}

// ---------- советы ----------
function insights(L, out, inc) {
  const T = [], cm = byCat(L);
  if (per != 'all') {
    const prev = [1, 2, 3].map(i => byCat(opsMd(addM(per, -i), cmpDay(per)))).filter(x => Object.keys(x).length);
    if (prev.length) Object.entries(cm).forEach(([c, v]) => {
      const avg = prev.reduce((s, p) => s + (p[c] || 0), 0) / prev.length;
      if (avg > 0 && v > avg * 1.3 && v - avg > Math.max(out * .03, 1)) T.push([v - avg, '📈', `На «${esc(c)}» потрачено на <b>${Math.round((v / avg - 1) * 100)}%</b> больше обычного (+${fm(v - avg)})`]);
      else if (avg > 0 && v < avg * .7 && avg - v > out * .03) T.push([(avg - v) * .8, '👏', `На «${esc(c)}» вы потратили на <b>${Math.round((1 - v / avg) * 100)}%</b> меньше обычного`]);
    });
    Object.entries(S.budgets).forEach(([c, b]) => { if (b > 0 && (cm[c] || 0) > b) T.push([1e12, '🚨', `Бюджет на «${esc(c)}» превышен на <b>${fm(cm[c] - b)}</b>`]); });
  }
  const pl = {}; L.filter(o => o.amt < 0).forEach(o => { const k = mkey(o.note); if (!k) return; pl[k] = pl[k] || [0, 0, o.note]; pl[k][0] -= o.amt; pl[k][1]++; });
  const fr = Object.values(pl).filter(x => x[1] >= 4).sort((a, b) => b[0] - a[0])[0];
  if (fr) T.push([fr[0] * .5, '📍', `«${esc(fr[2])}» — ${fr[1]} ${plural(fr[1], 'раз', 'раза', 'раз')}, всего <b>${fm(fr[0])}</b>`]);
  const wd = [0, 0, 0, 0, 0, 0, 0]; L.filter(o => o.amt < 0 && !['Жильё', 'Кредиты'].includes(o.cat)).forEach(o => wd[(new Date(o.date + 'T12:00').getDay() + 6) % 7] -= o.amt);
  const wmax = Math.max(...wd), wsum = wd.reduce((a, b) => a + b, 0);
  if (wsum && wmax / wsum > .25) T.push([wmax * .3, '📅', `Больше всего тратите по <b>${['понедельникам', 'вторникам', 'средам', 'четвергам', 'пятницам', 'субботам', 'воскресеньям'][wd.indexOf(wmax)]}</b> — ${Math.round(wmax / wsum * 100)}% расходов`]);
  if (inc > 0) T.push([out > inc ? 1e11 : 1, out > inc ? '⚠️' : '💚', out > inc ? `Расходы больше доходов на <b>${fm(out - inc)}</b>` : `Вы сохранили <b>${Math.round((inc - out) / inc * 100)}%</b> дохода`]);
  const R = regulars(); if (R.length) T.push([R.reduce((s, r) => s + r.amt, 0) * .2, '🔁', `Регулярные платежи: <b>${fm(R.reduce((s, r) => s + r.amt, 0))}</b> в месяц`]);
  return T.sort((a, b) => b[0] - a[0]).slice(0, 4);
}

// ---------- обзор ----------
function stats() {
  if (!S.ops.length) return topBar() + instBanner() + `<div class="hero" style="text-align:center">${nyDeco()}<div style="font-size:52px">👋</div><h3>Добро пожаловать!</h3><p>Загрузите выписку из банка — операции разложатся по категориям, и здесь появится аналитика.</p></div>
    <button class="pri" onclick="go('load')">📥 Загрузить выписку</button><p class="mu" style="text-align:center">или нажмите <b>+</b>, чтобы добавить операцию вручную</p>`;
  const L = S.ops.filter(o => inP(o) && live(o)), inc = sumIn(L), out = sumOut(L), cm = byCat(L), cl = Object.entries(cm).sort((a, b) => b[1] - a[1]);
  const isCur = per == curM(), pc = per != 'all' ? byCat(opsMd(addM(per, -1), cmpDay(per))) : {}, hasPrev = Object.keys(pc).length;
  // прогноз: крупные разовые (жильё, кредиты) не растягиваем на остаток месяца
  let fc_ = '';
  if (isCur && out > 0) {
    const d = new Date().getDate(), D = dim(per), fix = L.filter(o => o.amt < 0 && ['Жильё', 'Кредиты'].includes(o.cat)).reduce((s, o) => s - o.amt, 0);
    const R = regulars().filter(r => !L.some(o => mkey(o.note) == mkey(r.name))).reduce((s, r) => s + r.amt, 0);
    const f = out + (out - fix) / d * (D - d) + R;
    fc_ = `<div class="fc">🔮 Прогноз расходов к ${D}-му: <b>${fm(f)}</b>${inc > 0 ? ` · останется ~${fm(inc - f)}` : ''}</div>`;
  }
  const dl = c => { if (!hasPrev) return ''; const p = pc[c] || 0, v = cm[c] || 0; if (!p) return '<span class="dl" style="color:var(--mu)">новое</span>'; const x = Math.round((v / p - 1) * 100); return Math.abs(x) < 5 ? '' : `<span class="dl ${x > 0 ? 'out' : 'in'}">${x > 0 ? '▲' : '▼'}${Math.abs(x)}%</span>`; };
  const hero = `<div class="hero">${nyDeco()}<div class="pn"><button onclick="shift(-1)">‹</button><b onclick="togglePer()">${per == 'all' ? 'Всё время' : mName(per)}</b><button onclick="shift(1)">›</button></div>
    <div class="mu">${inc - out >= 0 ? 'Осталось' : 'Перерасход'}</div><div class="big">${inc - out >= 0 ? '' : '−'}${fm(Math.abs(inc - out))}</div>
    <div class="chips"><span>↑ ${fm(inc)}</span><span>↓ ${fm(out)}</span></div>${fc_}</div>`;
  if (!L.length) return topBar() + instBanner() + hero + `<div class="card mu">За этот период операций нет. Листайте месяцы стрелками или загрузите выписку.</div>`;
  const tips = insights(L, out, inc), tipH = tips.length ? `<div class="card"><h3>💡 Советы</h3>${tips.map(t => `<div class="tip"><span>${t[1]}</span><div>${t[2]}</div></div>`).join('')}</div>` : '';
  // бюджеты
  const B = Object.entries(S.budgets).filter(([c, b]) => b > 0 && S.cats.out.some(x => x.n == c));
  const budH = per != 'all' ? (B.length ? `<div class="card"><h3>🎯 Бюджеты <button class="lnk" onclick="budM()">Изменить</button></h3>${B.map(([c, b]) => {
    const v = cm[c] || 0, p = v / b, col = p > 1 ? 'var(--out)' : p > .85 ? 'var(--warn)' : cat(c).c;
    return `<div class="row">${icon(c, 'out', 34)}<div class="g"><div style="display:flex;justify-content:space-between"><span>${esc(c)}</span><span><b style="color:${p > 1 ? 'var(--out)' : 'inherit'}">${fm(v)}</b> <span class="mu">/ ${fm(b)}</span></span></div><div class="bar"><i style="width:${Math.min(100, p * 100)}%;background:${col}"></i></div><div class="mu">${p > 1 ? `превышен на ${fm(v - b)}` : `осталось ${fm(b - v)}`}</div></div></div>`;
  }).join('')}</div>` : `<div class="card" style="display:flex;gap:12px;align-items:center;cursor:pointer" onclick="budM()"><span style="font-size:28px">🎯</span><div style="flex:1"><b>Задайте бюджеты</b><div class="mu">Лимит на категорию в месяц — и вы увидите, сколько осталось</div></div><b class="lnk">›</b></div>`) : '';
  // пончик
  let off = 0; const R0 = 54, C = 2 * Math.PI * R0;
  const arcs = cl.map(([c, v]) => { const l = v / out * C, s = `<circle r="${R0}" cx="70" cy="70" fill="none" stroke="${cat(c).c}" stroke-width="22" stroke-dasharray="${Math.max(l - 1.5, 0)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`; off += l; return s; }).join('');
  const donut = out ? `<div class="card"><h3>Куда ушли деньги</h3><div class="donut"><svg width="140" height="140" viewBox="0 0 140 140">${arcs}<text x="70" y="66" text-anchor="middle" font-size="11" fill="var(--mu)">расходы</text><text x="70" y="85" text-anchor="middle" font-size="16" font-weight="800" fill="var(--tx)">${fmS(out)}</text></svg>
    <div class="leg">${cl.slice(0, 5).map(([c, v]) => `<div class="mu" style="display:flex;gap:6px;align-items:center;margin:4px 0"><i style="width:9px;height:9px;border-radius:3px;background:${cat(c).c};flex:none"></i><span style="flex:1" class="n">${esc(c)}</span><b style="color:var(--tx)">${Math.round(v / out * 100)}%</b></div>`).join('')}</div></div>
    <div style="margin-top:12px">${cl.map(([c, v]) => `<div class="row" style="cursor:pointer" onclick="fc='${esc(c)}';go('ops')">${icon(c, 'out')}<div class="g"><div style="display:flex;justify-content:space-between;align-items:center"><span class="n">${esc(c)}${dl(c)}</span><b>${fm(v)}</b></div><div class="bar"><i style="width:${v / cl[0][1] * 100}%;background:${cat(c).c}"></i></div></div></div>`).join('')}</div>
    ${hasPrev ? `<p class="mu" style="margin-bottom:0">▲▼ — изменение к ${isCur ? `1–${cmpDay(per)} ` : ''}${mName(addM(per, -1), { month: isCur ? 'long' : 'long' }).replace(/ь$/, isCur ? 'я' : 'ю').replace(/й$/, isCur ? 'я' : 'ю').replace(/т$/, isCur ? 'та' : 'ту')}</p>` : ''}</div>` : '';
  // регулярные
  const R = regulars(), regH = R.length ? `<div class="card" style="cursor:pointer" onclick="regM()"><h3>🔁 Подписки и регулярные <b class="lnk">›</b></h3>${R.slice(0, 3).map(r => `<div class="row">${icon(r.cat, 'out', 34)}<div class="g n">${esc(r.name)}</div><b>${fm(r.amt)}</b></div>`).join('')}<div class="mu" style="margin-top:6px">Всего ${R.length} · ${fm(R.reduce((s, r) => s + r.amt, 0))} в месяц</div></div>` : '';
  // по месяцам
  const ms = months().slice(-6), mv = ms.map(k => { const x = opsM(k); return [k, sumIn(x), sumOut(x)]; }), mx = Math.max(1, ...mv.flatMap(x => [x[1], x[2]]));
  const trend = ms.length > 1 ? `<div class="card"><h3>По месяцам</h3><div class="cols">${mv.map(([k, i, o]) => `<div onclick="per='${k}';render()"><div class="pr"><i style="height:${i / mx * 100}%;background:var(--in)"></i><i style="height:${o / mx * 100}%;background:var(--out)"></i></div><small style="${k == per ? 'color:var(--ac);font-weight:800' : ''}">${mName(k, { month: 'short' })}</small></div>`).join('')}</div><div class="mu" style="margin-top:8px"><span class="in">■</span> доходы &nbsp; <span class="out">■</span> расходы</div></div>` : '';
  // календарь
  let calH = '';
  if (per != 'all') {
    const dd = {}; L.filter(o => o.amt < 0).forEach(o => dd[o.date] = (dd[o.date] || 0) - o.amt);
    const vals = Object.values(dd).sort((a, b) => a - b), cap = vals[Math.floor(vals.length * .9)] || 1, first = (new Date(per + '-01T12:00').getDay() + 6) % 7, D = dim(per), td = today();
    calH = `<div class="card"><h3>📆 Календарь трат</h3><div class="cal">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(d => `<b>${d}</b>`).join('')}${'<span></span>'.repeat(first)}${[...Array(D)].map((_, i) => {
      const k = per + '-' + String(i + 1).padStart(2, '0'), v = dd[k] || 0, a = v ? Math.min(1, .15 + .85 * v / cap) : 0;
      return `<div class="${k == td ? 'today' : ''}" style="${v ? `background:color-mix(in srgb,var(--ac) ${Math.round(a * 100)}%,var(--bd));color:${a > .55 ? '#fff' : 'inherit'}` : ''}" onclick="${v ? `fd='${k}';fc='';go('ops')` : ''}">${i + 1}${v ? `<small>${fmS(v)}</small>` : ''}</div>`;
    }).join('')}</div><p class="mu" style="margin-bottom:0">Чем темнее день — тем больше трат. Нажмите на день, чтобы увидеть операции.</p></div>`;
  }
  // топ мест
  const pl = {}; L.filter(o => o.amt < 0).forEach(o => { const k = o.note || o.cat; pl[k] = pl[k] || [0, 0, o.cat]; pl[k][0] -= o.amt; pl[k][1]++; });
  const top = Object.entries(pl).sort((a, b) => b[1][0] - a[1][0]).slice(0, 7);
  const topH = top.length ? `<div class="card"><h3>Где тратите больше всего</h3>${top.map(([n, [v, c, k]]) => `<div class="row">${icon(k, 'out')}<div class="g"><div class="n">${esc(n)}</div><div class="mu">${c} ${plural(c, 'операция', 'операции', 'операций')}</div></div><b>${fm(v)}</b></div>`).join('')}</div>` : '';
  return topBar() + instBanner() + hero + smartCard() + tipH + budH + donut + regH + calH + trend + topH;
}

// ---------- операции ----------
const perBar = () => `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><button onclick="shift(-1)">‹</button><b style="flex:1;text-align:center;text-transform:capitalize;cursor:pointer" onclick="togglePer()">${per == 'all' ? 'Всё время' : mName(per)}</b><button onclick="shift(1)">›</button></div>`;
function opsV() {
  const used = [...new Set(S.ops.filter(inP).map(o => o.cat))];
  return `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h1 style="margin:0">Операции</h1>${S.ops.length ? '<button onclick="smartM()" style="padding:8px 12px;font-size:14px">✨ Распознать</button>' : ''}</div>${perBar()}
  <input type="search" placeholder="🔍 Поиск по названию или сумме" value="${esc(q)}" oninput="q=this.value;opsList()" style="margin-top:0">
  ${fd ? `<div class="tabs"><button class="on" onclick="fd='';render()">📆 ${dmy(fd)} ✕</button></div>` : ''}
  <div class="tabs"><button class="${!fc ? 'on' : ''}" onclick="fc='';render()">Все</button>${used.map(c => `<button class="${fc == c ? 'on' : ''}" onclick="fc='${esc(c)}';render()">${cat(c).e} ${esc(c)}</button>`).join('')}</div>
  <div id="opl"></div>`;
}
function opsList() {
  const qq = q.trim().toLowerCase(), qn = qq.replace(/[\s ]/g, '').replace(',', '.');
  const L = S.ops.filter(o => (qq ? true : inP(o)) && (!fc || o.cat == fc) && (!fd || o.date == fd) &&
    (!qq || (o.note || '').toLowerCase().includes(qq) || o.cat.toLowerCase().includes(qq) || (/^\d/.test(qn) && String(Math.abs(o.amt)).startsWith(qn))))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const g = {}; L.forEach(o => (g[o.date] = g[o.date] || []).push(o));
  const tot = L.filter(live);
  $('#opl').innerHTML = L.length ? `<p class="mu">${qq ? 'Найдено во всех месяцах: ' : ''}${L.length} ${plural(L.length, 'операция', 'операции', 'операций')} · <span class="out">−${fm(sumOut(tot))}</span>${sumIn(tot) ? ` · <span class="in">+${fm(sumIn(tot))}</span>` : ''}</p>
  <div class="card" style="padding-top:4px">${Object.entries(g).map(([d, l]) => `<div class="dh">${new Date(d + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' })}</div>${l.map(o => `<div class="row" style="cursor:pointer;${o.ex ? 'opacity:.45' : ''}" onclick="opForm(${o.id})">${icon(o.cat, tp(o))}<div class="g"><div class="n">${esc(o.note || o.cat)}</div><div class="mu">${esc(o.cat)}${o.man ? ' · вручную' : ''}${o.ex ? ' · не учитывается' : ''}</div></div><b class="${o.amt > 0 ? 'in' : ''}">${o.amt > 0 ? '+' : '−'}${fm(Math.abs(o.amt))}</b></div>`).join('')}`).join('')}</div>`
    : `<div class="card mu" style="text-align:center">Нет операций${qq ? ' по запросу' : ''}</div>`;
}

// ---------- форма операции (ручной ввод / редактирование) ----------
let F = null;
function opForm(id, pre) {
  const o = id ? S.ops.find(x => x.id == id) : null;
  F = pre || (o ? { id, t: tp(o), amt: Math.abs(o.amt), cat: o.cat, note: o.note || '', date: o.date, ex: !!o.ex } : { t: 'out', amt: '', cat: '', note: '', date: today(), ex: false });
  modal(`<h3>${o ? 'Операция' : 'Новая операция'}</h3>
  <div class="seg"><button id="f_out" onclick="fT('out')">Расход</button><button id="f_in" onclick="fT('in')">Доход</button></div>
  <input id="f_a" class="amt" type="number" inputmode="decimal" placeholder="0" value="${F.amt}" step="any">
  <label class="l">Категория</label><div class="tabs" id="f_c" style="margin-top:6px"></div>
  <label class="l">Описание</label><input id="f_n" type="text" placeholder="Например: Magnum" value="${esc(F.note)}" maxlength="70">
  <label class="l">Дата</label><input id="f_d" type="date" value="${F.date}">
  <label class="mu" style="display:flex;gap:8px;align-items:center;margin:0 0 14px"><input type="checkbox" id="f_x" ${F.ex ? 'checked' : ''}> Не учитывать в аналитике (перевод между своими счетами)</label>
  <button class="pri" onclick="opSave()">${o ? 'Сохранить' : 'Добавить'}</button>
  ${o ? `<button class="lnk out" style="width:100%;margin-top:10px" onclick="if(confirm('Удалить операцию?')){S.ops=S.ops.filter(x=>x.id!=${id});save();closeM();render()}">Удалить операцию</button>` : ''}`);
  fT(F.t, true); if (!o) setTimeout(() => $('#f_a').focus(), 50);
}
function fT(t, keep) {
  F.t = t; $('#f_out').className = t == 'out' ? 'on' : ''; $('#f_in').className = t == 'in' ? 'on' : '';
  if (!keep && !S.cats[t].some(c => c.n == F.cat)) F.cat = '';
  $('#f_c').innerHTML = [...S.cats[t].map(c => c.n), ...(F.cat && !S.cats[t].some(c => c.n == F.cat) ? [F.cat] : [])].map((n, i) => `<button class="${F.cat == n ? 'on' : ''}" data-n="${esc(n)}" onclick="F.cat=this.dataset.n;fT(F.t,1)">${cat(n, t).e} ${esc(n)}</button>`).join('') + `<button onclick="fCap();catEdit('${t}',-1,1)">＋ Своя</button>`;
}
function fCap() { F.amt = $('#f_a').value; F.note = $('#f_n').value; F.date = $('#f_d').value; F.ex = $('#f_x').checked; }
function opSave() {
  const a = +String($('#f_a').value).replace(',', '.'), n = $('#f_n').value.trim().slice(0, 70), d = $('#f_d').value;
  if (!(a > 0)) return toast('Введите сумму');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast('Укажите дату');
  const c = F.cat || (n ? guess({ amt: F.t == 'in' ? 1 : -1, note: n }) : fallback(F.t));
  const v = Math.round((F.t == 'in' ? a : -a) * 100) / 100, x = $('#f_x').checked;
  let msg;
  if (F.id) { const o = S.ops.find(z => z.id == F.id), cc = o.cat != c; Object.assign(o, { amt: v, note: n, date: d, cat: c, ex: x || undefined }); if (cc && F.cat) { const k = learn(o, c); msg = k ? `Сохранено. Ещё ${k} похожих → ${c}` : 'Сохранено'; } else msg = 'Сохранено'; }
  else { S.ops.push({ id: Date.now(), date: d, amt: v, note: n, cat: c, man: 1, ex: x || undefined }); msg = 'Добавлено: ' + c; }
  save(); closeM(); render(); toast(budWarn([c], d.slice(0, 7)) || msg);
}

// ---------- бюджеты ----------
function budWarn(cs, m) {
  const cm = byCat(opsM(m));
  for (const c of new Set(cs)) { const b = S.budgets[c]; if (b > 0 && (cm[c] || 0) > b) return `🚨 Бюджет на «${c}» превышен на ${fm(cm[c] - b)}`; if (b > 0 && (cm[c] || 0) > b * .85) return `⚠️ «${c}»: потрачено ${Math.round(cm[c] / b * 100)}% бюджета`; }
  return '';
}
function budM() {
  const ms = [1, 2, 3].map(i => byCat(opsM(addM(curM(), -i)))).filter(x => Object.keys(x).length);
  const avg = c => ms.length ? ms.reduce((s, m) => s + (m[c] || 0), 0) / ms.length : 0;
  modal(`<h3>🎯 Бюджеты на месяц</h3><p class="mu">Укажите лимит для нужных категорий. Пустое поле — без лимита.${ms.length ? ' Подсказка — ваш средний расход за последние месяцы.' : ''}</p>
  <div class="card">${S.cats.out.map((c, i) => `<div class="row">${icon(c.n, 'out', 34)}<div class="g"><div class="n">${esc(c.n)}</div>${avg(c.n) ? `<div class="mu">в среднем ${fm(avg(c.n))}</div>` : ''}</div><input type="number" inputmode="numeric" data-c="${i}" value="${S.budgets[c.n] || ''}" placeholder="${avg(c.n) ? Math.round(avg(c.n) / 1000) * 1000 || '' : '—'}" style="width:120px;margin:0;text-align:right"></div>`).join('')}</div>
  <button class="pri" onclick="budSave()">Сохранить</button>`);
}
function budSave() {
  const b = {}; document.querySelectorAll('#mb input[data-c]').forEach(i => { const v = +i.value; if (v > 0) b[S.cats.out[+i.dataset.c].n] = v; });
  S.budgets = b; save(); closeM(); render(); toast(Object.keys(b).length ? 'Бюджеты сохранены' : 'Бюджеты убраны');
}

// ---------- категории ----------
function catsM() {
  modal(`<h3>🏷️ Категории</h3><p class="mu">Нажмите на категорию, чтобы изменить название, значок, цвет или слова для распознавания.</p>
  <button style="width:100%;margin-bottom:12px" onclick="smartM()">✨ Распознать категории заново</button>
  ${[['out', 'Расходы'], ['in', 'Доходы']].map(([t, h]) => `<div class="card"><h3>${h} <button class="lnk" onclick="catEdit('${t}',-1)">＋ Добавить</button></h3>${S.cats[t].map((c, i) => `<div class="row" style="cursor:pointer" onclick="catEdit('${t}',${i})">${icon(c.n, t, 34)}<div class="g">${esc(c.n)}</div><span class="mu">${S.ops.filter(o => tp(o) == t && o.cat == c.n).length}</span></div>`).join('')}</div>`).join('')}
  <button class="pri" onclick="closeM()">Готово</button>`);
}
let CE = null;
// then(название) — что сделать после сохранения или по «назад» (тогда без названия); fix — тип (доход/расход) уже известен
function catEdit(t, i, fromForm, then, fix) {
  const c = i >= 0 ? S.cats[t][i] : { n: '', e: '🏷️', c: COLORS[S.cats[t].length % COLORS.length] };
  CE = { t, i, e: c.e, c: c.c, back: fromForm ? F : null, then };
  modal(`<h3>${i >= 0 ? 'Изменить категорию' : 'Новая категория'} <span class="mu">${i >= 0 || fromForm || fix ? t == 'in' ? 'доход' : 'расход' : ''}</span></h3>
  ${i >= 0 || fromForm || fix ? '' : `<div class="seg" id="k_t"><button class="${t == 'out' ? 'on' : ''}" onclick="catType('out')">Расход</button><button class="${t == 'in' ? 'on' : ''}" onclick="catType('in')">Доход</button></div>`}
  <label class="l">Название</label><input id="k_n" type="text" value="${esc(c.n)}" maxlength="20" placeholder="Например: Спорт" oninput="catHint()">
  <label class="l">Слова для распознавания</label><input id="k_k" type="text" value="${esc(c.k || '')}" maxlength="200" placeholder="Через запятую: zara, ателье" style="margin-bottom:4px"><p class="mu" id="k_h" style="margin:0 0 12px"></p>
  <label class="l">Значок</label><div style="display:flex;gap:10px;align-items:center;margin:6px 0"><span id="k_p"></span><input id="k_x" type="text" placeholder="Свой эмодзи с клавиатуры" oninput="catOwnE(this)" style="margin:0"></div><div class="emo" id="k_e"></div>
  <label class="l">Цвет</label><div class="sw" id="k_c"></div>
  <button class="pri" onclick="catSave()">Сохранить</button>
  ${i >= 0 ? `<button class="lnk out" style="width:100%;margin-top:10px" onclick="catDel()">Удалить категорию</button>` : ''}`, fromForm ? () => opForm(CE.back.id, CE.back) : then ? () => then() : catsM);
  catPick(); catHint();
}
// Подсказка под названием: какую тему приложение узнало и что уже умеет находить
function catHint() {
  const n = clean($('#k_n').value), L = CE.t == 'in' ? TOPICS_IN : TOPICS, nn = cNorm(n), old = CE.i >= 0 ? S.cats[CE.t][CE.i].t : '';
  const x = n && (L.find(x => x.n.toLowerCase() == n.toLowerCase()) || L.find(x => x.n == old) || L.find(x => cHit(nn, x.a)));
  $('#k_h').textContent = x ? 'Уже узнаю сам: ' + x.kw.split(',').filter(w => !/[*~]/.test(w)).slice(0, 5).join(', ') + ' и другие. Здесь можно добавить свои места.' : 'Операции с этими словами попадут в эту категорию.';
  if (x && CE.i < 0 && !CE.pick) { CE.e = x.e; CE.c = COLORS.includes(x.c) ? x.c : CE.c; catPick(); }
}
function catPick() {
  const el = $('#k_e'), sc = el.scrollTop;
  $('#k_p').innerHTML = `<span class="ic" style="background:${CE.c}22;width:48px;height:48px;font-size:26px">${CE.e}</span>`;
  el.innerHTML = EMOJI.map(([g, l]) => `<small>${g}</small>${l.map(e => `<button class="${e == CE.e ? 'on' : ''}" onclick="CE.e='${e}';CE.pick=1;catPick()">${e}</button>`).join('')}`).join('');
  el.scrollTop = sc;
  $('#k_c').innerHTML = COLORS.map(c => `<button class="${c == CE.c ? 'on' : ''}" style="background:${c}" onclick="CE.c='${c}';CE.pick=1;catPick()"></button>`).join('');
}
// Любой эмодзи с клавиатуры: берём последний введённый, буквы не принимаем
function catOwnE(el) {
  const v = el.value.trim(); if (!v) return;
  const g = window.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(v)].map(x => x.segment) : [v];
  const e = g.filter(x => /^(\p{Extended_Pictographic}|\p{Regional_Indicator})[^<>&"'\w]*$/u.test(x) && x.length < 20).pop();
  el.value = ''; if (!e) return toast('Нужен эмодзи, а не текст'); CE.e = e; CE.pick = 1; catPick();
}
function catType(t) { CE.t = t; [...$('#k_t').children].forEach((b, i) => b.className = (i ? 'in' : 'out') == t ? 'on' : ''); catHint(); }
function catSave() {
  const { t, i } = CE, n = clean($('#k_n').value).slice(0, 20), L = S.cats[t], k = clean($('#k_k').value).toLowerCase() || undefined;
  if (!n) return toast('Введите название');
  if (L.some((c, j) => j != i && c.n.toLowerCase() == n.toLowerCase())) return toast('Такая категория уже есть');
  if (i >= 0) {
    const old = L[i].n;
    if (old != n) {
      S.ops.forEach(o => { if (tp(o) == t && o.cat == old) o.cat = n; });
      Object.keys(S.rules).forEach(k => { if ((k[0] == '+') == (t == 'in') && S.rules[k] == old) S.rules[k] = n; });
      if (t == 'out' && S.budgets[old]) { S.budgets[n] = S.budgets[old]; delete S.budgets[old]; }
      if (fc == old) fc = n;
    }
    if (old != n && topicBy(old, t)) L[i].t = old; // помним тему после переименования
    Object.assign(L[i], { n, e: CE.e, c: CE.c, k });
  } else L.push({ n, e: CE.e, c: CE.c, k });
  if (S.noCat) delete S.noCat[n];
  save(); render();
  if (CE.back) { const f = CE.back; f.cat = n; f.t = t; opForm(f.id, f); } else if (CE.then) CE.then(n); else if (scan().some(g => g.to == n && g.t == t)) smartM(n); else catsM();
}
function catDel() {
  const { t, i } = CE, L = S.cats[t]; if (L.length < 2) return toast('Нужна хотя бы одна категория');
  const old = L[i].n, rest = L.filter((_, j) => j != i), to = (rest.find(c => c.n == 'Прочее') || rest[0]).n, k = S.ops.filter(o => tp(o) == t && o.cat == old).length;
  if (!confirm(`Удалить «${old}»?${k ? ` ${k} ${plural(k, 'операция перейдёт', 'операции перейдут', 'операций перейдут')} в «${to}».` : ''}`)) return;
  S.ops.forEach(o => { if (tp(o) == t && o.cat == old) o.cat = to; });
  Object.keys(S.rules).forEach(r => { if ((r[0] == '+') == (t == 'in') && S.rules[r] == old) delete S.rules[r]; });
  if (t == 'out') delete S.budgets[old];
  if (topicBy(old, t)) (S.noCat = S.noCat || {})[old] = 1; // удалённую категорию сами больше не включаем
  S.cats[t] = rest; if (fc == old) fc = '';
  save(); render(); catsM();
}

// ---------- загрузка выписки ----------
const BANKS = [['Kaspi', 'Kaspi.kz → Kaspi Gold → «Выписка» → выберите период → сохраните PDF.'],
  ['Halyk', 'Homebank → карта → «Выписка» → период → скачайте PDF.'],
  ['Freedom', 'Приложение Freedom → карта → «Выписка» → период → PDF.'],
  ['Другой банк', 'В приложении банка откройте карту или счёт и найдите «Выписка». Выберите период и формат PDF или CSV.']];
const bankHelp = () => `<div class="card"><h3>Как получить выписку</h3>${BANKS.map(([b, t]) => `<details style="padding:8px 0;border-top:1px solid var(--bd)"><summary style="cursor:pointer;font-weight:700">${b}</summary><p class="mu">${t}</p></details>`).join('')}</div>`;
function load() {
  if (PR.length) return preview();
  return `<h1>Загрузить выписку</h1>
  <label class="drop card"><input type="file" accept=".pdf,.csv,.txt" onchange="readFile(this)"><div style="font-size:42px">📄</div><b>Выберите файл выписки</b><p class="mu">PDF или CSV из банка (Kaspi, Halyk, Freedom, Mono и др.).<br>Операции сами разложатся по категориям.</p></label>
  <p id="st" class="mu" style="text-align:center"></p>
  <div class="card"><h3>🏷️ Свои категории заранее</h3><p class="mu">Создайте категорию и впишите слова или магазины — при загрузке операции сразу попадут в неё.</p><button style="width:100%" onclick="catEdit('out',-1,0,n=>{closeM();render();if(n)toast('Категория «'+n+'» добавлена')})">＋ Добавить категорию</button></div>${bankHelp()}
  <p class="mu" style="text-align:center">🔒 Выписка обрабатывается прямо на телефоне и никуда не отправляется.</p>`;
}
async function readFile(i) {
  const f = i.files[0]; if (!f) return; const st = $('#st'); st.textContent = 'Читаю файл…'; let rows;
  try { rows = /\.pdf$/i.test(f.name) ? await pdfRows(f) : stRows((await f.text()).split(/\r?\n/)); } catch (e) { return st.textContent = 'Не удалось прочитать файл. ' + (e && e.message || ''); }
  if (!rows.length) return st.textContent = 'Операции не найдены. Если PDF — это скан-картинка, прочитать его нельзя.';
  rows.forEach(r => { let n = (r.note || '').replace(/^[+\-−–]\s*/, '').trim(); const w = n.match(OPW); if (w) { r.op = r.op || w[1]; n = n.slice(w[0].length).trim(); } r.note = n || r.op || ''; });
  const has = new Set(S.ops.map(o => o.date + '|' + o.amt + '|' + o.note));
  PR = rows.map(r => ({ date: r.date, amt: Math.round(r.amt * 100) / 100, note: r.note, op: r.op, on: true }));
  PR.forEach(r => { r.dup = has.has(r.date + '|' + r.amt + '|' + r.note); if (r.dup) r.on = false; });
  SG = {}; rethink();
  render();
}
// Новые категории, найденные в выписке: { название: включена ли }
let SG = {};
function sgApply() { PR.forEach(r => { if (!r.man) r.cat = r.sug && SG[r.sug] ? r.sug : r.base; }); }
// Разобрать строки выписки заново (после загрузки и после создания своей категории)
function rethink() {
  const old = SG; SG = {};
  PR.forEach(r => { const g = think(r); r.base = g.cat; r.sug = g.sug; if (r.sug && !r.dup && !(r.sug in SG)) SG[r.sug] = r.sug in old ? old[r.sug] : sugOn(r.sug, tp(r)); });
  sgApply();
}
// Своя категория из выписки; i — строка, для которой её создают
function prNew(i) {
  const row = i >= 0;
  catEdit(row ? tp(PR[i]) : 'out', -1, 0, n => {
    closeM(); if (n) { rethink(); if (row) prCat(i, n); } render();
    if (n) { const k = PR.filter(r => r.cat == n).length; toast(k ? `«${n}»: ${opsN(k)} в выписке` : `Категория «${n}» добавлена`); }
  }, row);
}
function sgTog(i) { const n = Object.keys(SG)[i]; SG[n] = !SG[n]; sgApply(); render(); }
function sgCard() {
  const N = Object.keys(SG), add = `<button style="width:100%;margin:${N.length ? '10px 0 0' : '0 0 12px'}" onclick="prNew()">＋ Добавить свою категорию</button>`; if (!N.length) return add;
  return `<div class="card"><h3>✨ Нашёл новые категории</h3><p class="mu">Включённые будут созданы. Похожие старые операции тоже перейдут в них.</p>${N.map((n, i) => { const l = PR.filter(r => r.sug == n && !r.dup), t = tp(l[0]); return `<div class="row" style="cursor:pointer" onclick="sgTog(${i})">${icon(n, t)}<div class="g"><b>${esc(n)}</b><div class="mu">${opsN(l.length)} · ${names(l, 3)}</div>${budNote({ isNew: 1, t, ops: l.map(r => ({ cat: r.base })) })}</div><span class="tg${SG[n] ? ' on' : ''}"><i></i></span></div>`; }).join('')}${add}</div>`;
}
function preview() {
  const on = PR.filter(r => r.on), inc = sumIn(on), out = sumOut(on), dup = PR.filter(r => r.dup).length;
  return `<h1>Проверьте операции</h1>
  <div class="hero" style="padding:16px"><div class="mu">Будет добавлено</div><div class="big" style="font-size:26px">${on.length} из ${PR.length}</div><div class="chips"><span>↑ ${fm(inc)}</span><span>↓ ${fm(out)}</span></div></div>
  ${dup ? `<div class="card mu">⚠️ ${dup} ${plural(dup, 'операция уже была загружена', 'операции уже были загружены', 'операций уже были загружены')} раньше — они сняты с галочки.</div>` : ''}
  ${sgCard()}
  <p class="mu">Поправьте категорию, если она неверная — приложение запомнит это для похожих операций.</p>
  <div class="card" style="padding-top:4px">${PR.map((r, i) => `<div class="row" style="${r.on ? '' : 'opacity:.4'}"><input type="checkbox" ${r.on ? 'checked' : ''} onchange="PR[${i}].on=this.checked;render()" style="width:20px;height:20px"><div class="g"><div class="n">${esc(r.note)}</div><div class="mu">${dmy(r.date)}</div>
  <select onchange="prCat(${i},this.value)" style="margin:4px 0 0;padding:5px 8px;font-size:13px;width:auto">${[...new Set([...S.cats[tp(r)].map(c => c.n), ...Object.keys(SG).filter(n => topicBy(n, tp(r))), r.cat])].map(c => `<option ${c == r.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option>＋ Новая категория</option></select></div><b class="${r.amt > 0 ? 'in' : ''}">${r.amt > 0 ? '+' : '−'}${fm(Math.abs(r.amt))}</b></div>`).join('')}</div>
  <div style="display:flex;gap:8px;position:sticky;bottom:calc(80px + env(safe-area-inset-bottom))"><button onclick="PR=[];render()">Отмена</button><button class="pri" onclick="commit()">Добавить ${on.length}</button></div>`;
}
function prCat(i, c) { if (c == '＋ Новая категория') return prNew(i); const r = PR[i], k = mkey(r.note), s = r.amt > 0; r.cat = c; r.man = 1; if (k) { S.rules[(s ? '+' : '-') + k] = c; save(); PR.forEach(x => { if (!x.man && (x.amt > 0) == s && mkey(x.note) == k) { x.cat = c; x.man = 1; } }); } render(); }
function commit() {
  const on = PR.filter(r => r.on); if (!on.length) return toast('Ничего не выбрано'); let id = Date.now();
  S.noCat = S.noCat || {}; Object.keys(SG).forEach(n => { if (SG[n]) delete S.noCat[n]; else S.noCat[n] = 1; });
  on.forEach(r => ensureCat(r.cat, tp(r)));
  applyGroups(scan().filter(g => SG[g.to] && S.cats[g.t].some(c => c.n == g.to)).map(g => ({ ...g, on: true }))); // старые похожие операции — туда же
  on.forEach(r => S.ops.push({ id: id++, date: r.date, amt: r.amt, note: r.note, cat: r.cat, op: r.op || undefined })); SG = {};
  per = on.map(r => r.date).sort().pop().slice(0, 7); PR = []; save(); go('stats');
  toast(budWarn(on.map(r => r.cat), per) || 'Добавлено операций: ' + on.length);
}

// ---------- экспорт ----------
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
const perName = () => per == 'all' ? 'всё время' : mName(per);
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const rgba = (h, a) => { h = h.replace('#', ''); return `rgba(${parseInt(h.substr(0, 2), 16)},${parseInt(h.substr(2, 2), 16)},${parseInt(h.substr(4, 2), 16)},${a})`; };
const loadScript = (src, ok) => new Promise((res, rej) => { if (ok()) return res(); const s = document.createElement('script'); s.src = src; s.onload = () => ok() ? res() : rej(new Error('модуль не запустился')); s.onerror = () => rej(new Error('не загрузился модуль')); document.head.appendChild(s); });

// Готовый файл: показываем карточку и даём отправить через меню «Поделиться» или скачать.
// В установленном на iPhone приложении прямое скачивание открывает файл без кнопки «назад», поэтому там — только «Поделиться».
let FR = null;
function fileReady(blob, name, thumb) {
  FR = { blob, name };
  const f = new File([blob], name, { type: blob.type }), can = !!(navigator.canShare && navigator.canShare({ files: [f] }));
  const kb = blob.size > 1e6 ? (blob.size / 1e6).toFixed(1).replace('.', ',') + ' МБ' : Math.max(1, Math.round(blob.size / 1e3)) + ' КБ';
  const ico = /\.pdf$/.test(name) ? '📄' : /\.xlsx$/.test(name) ? '📊' : '💾';
  modal(`<h3>Файл готов</h3>${thumb ? `<img src="${thumb}" alt="" style="display:block;width:62%;margin:8px auto 16px;border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.18)">` : ''}
  <div class="card" style="display:flex;gap:12px;align-items:center"><span class="ic" style="background:var(--bd)">${ico}</span><div style="flex:1;min-width:0"><b class="n" style="display:block">${esc(name)}</b><span class="mu">${kb}</span></div></div>
  ${can ? `<button class="pri" onclick="shareFile()">📤 Отправить или сохранить</button><p class="mu" style="text-align:center;margin:8px 0 12px">«Сохранить в Файлы», WhatsApp, Telegram, почта…</p>` : ''}
  ${can && ios && standalone() ? '' : `<button class="${can ? '' : 'pri'}" style="width:100%" onclick="dl(FR.blob,FR.name);toast('Файл скачан')">⬇️ Скачать</button>`}`);
}
async function shareFile() { try { await navigator.share({ files: [new File([FR.blob], FR.name, { type: FR.blob.type })], title: FR.name }); } catch (e) { if (e.name != 'AbortError') toast('Не удалось отправить. Попробуйте «Скачать»'); } }
const fileName = ext => 'moi-dengi-' + (per == 'all' ? 'vse' : per) + '.' + ext;

function expXlsx() {
  const L = S.ops.filter(inP).sort((a, b) => a.date.localeCompare(b.date)); if (!L.length) return toast('За этот период операций нет');
  const Lv = L.filter(live), inc = sumIn(Lv), out = sumOut(Lv), cl = Object.entries(byCat(Lv)).sort((a, b) => b[1] - a[1]), H = t => ({ v: t, s: 'head' });
  const r2 = v => Math.round(v * 100) / 100, ms = per == 'all' ? months() : [per];
  const blob = xlsx([
    { name: 'Сводка', head: false, widths: [30, 18, 10, 16, 18], rows: [
      [{ v: 'Мои деньги — отчёт', s: 'title' }], [{ v: (per == 'all' ? 'Всё время' : cap(mName(per))) + ' · сформирован ' + dmy(today()), s: 'sub' }], [],
      [{ v: 'Доходы', s: 'bold' }, { v: r2(inc), s: 'plus' }], [{ v: 'Расходы', s: 'bold' }, { v: -r2(out), s: 'minus' }],
      [{ v: inc - out >= 0 ? 'Осталось' : 'Перерасход', s: 'totalL' }, { v: r2(inc - out), s: 'total' }], [],
      [H('Категория'), H('Расход'), H('Доля'), H('Бюджет'), H('Остаток бюджета')],
      ...cl.map(([c, v]) => { const b = per != 'all' && S.budgets[c]; return [cat(c, 'out').e + ' ' + c, { v: r2(v), s: 'money' }, { v: Math.round(v / out * 1000) / 10, s: 'pct' }, b ? { v: b, s: 'money' } : '', b ? { v: r2(b - v), s: b - v < 0 ? 'minus' : 'plus' } : '']; }),
      [{ v: 'Всего', s: 'totalL' }, { v: r2(out), s: 'total' }, { v: '', s: 'tint' }, { v: '', s: 'tint' }, { v: '', s: 'tint' }]] },
    { name: 'Операции', widths: [12, 42, 20, 10, 16, 13], rows: [['Дата', 'Описание', 'Категория', 'Тип', 'Сумма', 'В аналитике'],
      ...L.map(o => [dmy(o.date), o.note || '', o.cat, o.amt > 0 ? 'Доход' : 'Расход', { v: o.amt, s: o.amt > 0 ? 'plus' : 'minus' }, o.ex ? 'нет' : 'да'])] },
    { name: 'По месяцам', widths: [18, 16, 16, 16], rows: [['Месяц', 'Доходы', 'Расходы', 'Итог'],
      ...ms.map(k => { const x = opsM(k), i = r2(sumIn(x)), o = r2(sumOut(x)); return [cap(mName(k)), { v: i, s: 'plus' }, { v: -o, s: 'minus' }, { v: r2(i - o), s: i - o < 0 ? 'minus' : 'plus' }]; })] }
  ], { accent: (ACCENTS[accI()] || ACCENTS[0])[0], cur: S.cur });
  fileReady(blob, fileName('xlsx'));
}

async function expPdf() {
  const L = S.ops.filter(o => inP(o) && live(o)).sort((a, b) => a.date.localeCompare(b.date)); if (!L.length) return toast('За этот период операций нет');
  modal(`<div style="text-align:center;padding:36px 0 20px"><div class="spin"></div><h3 style="margin-top:18px">Готовлю PDF…</h3><p class="mu">Это займёт несколько секунд</p></div>`);
  try {
    await loadScript('lib/html2canvas.min.js', () => window.html2canvas);
    await loadScript('lib/jspdf.min.js', () => window.jspdf);
    const r = await buildPdf(L);
    fileReady(r.blob, fileName('pdf'), r.thumb);
  } catch (e) { closeM(); toast('Не удалось создать PDF: ' + (e && e.message || 'ошибка')); }
}

// PDF в стиле приложения: светлая тема, цвет акцента, шрифт Nunito. Каждая страница A4 рисуется как картинка.
async function buildPdf(L) {
  const [A, A2] = ACCENTS[accI()] || ACCENTS[0], h0 = S.hide; S.hide = false;
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none;background:#fff';
  document.body.appendChild(host);
  try {
    const TX = '#25223a', MU = '#8a87a0', BD = '#ece8f8', IN = '#00a67e', OUT = '#e5484d';
    const inc = sumIn(L), out = sumOut(L), cm = byCat(L), cl = Object.entries(cm).sort((a, b) => b[1] - a[1]);
    const isCur = per == curM(), pc = per != 'all' ? byCat(opsMd(addM(per, -1), cmpDay(per))) : {}, hasPrev = Object.keys(pc).length;
    const days = per == 'all' ? Math.max(1, (new Date(L[L.length - 1].date) - new Date(L[0].date)) / 864e5 + 1) : isCur ? new Date().getDate() : dim(per);
    const ic = (n, t, s = 30) => { const c = cat(n, t); return `<div style="width:${s}px;height:${s}px;border-radius:${Math.round(s * .32)}px;background:${rgba(c.c, .15)};display:flex;align-items:center;justify-content:center;font-size:${Math.round(s * .52)}px;flex:none">${c.e}</div>`; };
    const sec = (t, s = '') => `<div data-k="1" style="font-size:17px;font-weight:800;margin-top:8px">${t}${s ? ` <span style="font-size:12px;font-weight:400;color:${MU}">${s}</span>` : ''}</div>`;
    const box = `background:#fff;border:1px solid ${BD};border-radius:18px;padding:14px 18px`;
    const B = [];
    B.push(`<div style="background:linear-gradient(135deg,${A},${A2});color:#fff;border-radius:22px;padding:22px 26px">
      <div style="font-size:15px;font-weight:700;opacity:.9;text-transform:capitalize">${per == 'all' ? 'Всё время' : cap(mName(per))}</div>
      <div style="font-size:13px;opacity:.85;margin-top:10px">${inc - out >= 0 ? 'Осталось' : 'Перерасход'}</div>
      <div style="font-size:38px;font-weight:800;line-height:1.15">${inc - out < 0 ? '−' : ''}${fm(Math.abs(inc - out))}</div>
      <div style="display:flex;gap:8px;margin-top:12px">${[['↑ Доходы', inc], ['↓ Расходы', out]].map(([t, v]) => `<div style="background:rgba(255,255,255,.2);border-radius:14px;padding:6px 14px;font-weight:700;font-size:14px">${t}: ${fm(v)}</div>`).join('')}</div></div>`);
    B.push(`<div style="display:flex;gap:10px">${[['В среднем в день', fm(out / days)], ['Операций', L.length], ['Сохранено', inc > 0 ? Math.max(0, Math.round((inc - out) / inc * 100)) + '%' : '—']].map(([t, v]) => `<div style="flex:1;background:${rgba(A, .08)};border-radius:16px;padding:12px 16px"><div style="font-size:12px;color:${MU}">${t}</div><div style="font-size:19px;font-weight:800">${v}</div></div>`).join('')}</div>`);
    if (out) {
      let off = 0; const R = 60, C = 2 * Math.PI * R;
      const arcs = cl.map(([c, v]) => { const l = v / out * C, s = `<circle r="${R}" cx="80" cy="80" fill="none" stroke="${cat(c, 'out').c}" stroke-width="24" stroke-dasharray="${Math.max(l - 1.5, 0).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 80 80)"/>`; off += l; return s; }).join('');
      B.push(sec('Куда ушли деньги'));
      B.push(`<div style="${box};display:flex;gap:26px;align-items:center"><div style="position:relative;width:160px;height:160px;flex:none"><svg width="160" height="160" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">${arcs}</svg><div style="position:absolute;left:0;top:0;width:160px;height:160px;display:flex;flex-direction:column;align-items:center;justify-content:center"><div style="font-size:11px;color:${MU}">расходы</div><div style="font-size:17px;font-weight:800">${fmS(out)}</div></div></div>
        <div style="flex:1">${cl.slice(0, 7).map(([c, v]) => `<div style="display:flex;align-items:center;gap:8px;margin:5px 0;font-size:14px"><span style="width:10px;height:10px;border-radius:3px;background:${cat(c, 'out').c}"></span><span style="flex:1">${esc(c)}</span><b>${Math.round(v / out * 100)}%</b></div>`).join('')}</div></div>`);
      B.push(sec('Расходы по категориям', hasPrev ? `▲▼ — к ${isCur ? 'тому же периоду ' : ''}прошлого месяца` : ''));
      cl.forEach(([c, v]) => {
        const p = pc[c] || 0, d = hasPrev && p ? Math.round((v / p - 1) * 100) : null, b = per != 'all' && S.budgets[c];
        B.push(`<div style="display:flex;align-items:center;gap:12px;padding:6px 2px;border-bottom:1px solid ${BD}">${ic(c, 'out')}<div style="flex:1"><div style="display:flex;justify-content:space-between;font-size:14px"><span><b>${esc(c)}</b>${d != null && Math.abs(d) >= 5 ? ` <span style="font-size:11px;font-weight:800;color:${d > 0 ? OUT : IN}">${d > 0 ? '▲' : '▼'}${Math.abs(d)}%</span>` : ''}</span><span><b>${fm(v)}</b> <span style="color:${MU}">· ${Math.round(v / out * 100)}%</span></span></div><div style="height:7px;border-radius:4px;background:${BD};margin-top:5px;overflow:hidden"><div style="height:7px;border-radius:4px;width:${(v / cl[0][1] * 100).toFixed(1)}%;background:${cat(c, 'out').c}"></div></div>${b ? `<div style="font-size:11px;color:${v > b ? OUT : MU};margin-top:3px">Бюджет ${fm(b)} · ${v > b ? 'превышен на ' + fm(v - b) : 'осталось ' + fm(b - v)}</div>` : ''}</div></div>`);
      });
    }
    const tips = insights(L, out, inc);
    if (tips.length) { B.push(sec('Советы')); B.push(`<div style="background:${rgba(A, .06)};border-radius:18px;padding:10px 18px">${tips.map(t => `<div style="display:flex;gap:10px;padding:6px 0;font-size:14px"><span style="font-size:17px">${t[1]}</span><div>${t[2]}</div></div>`).join('')}</div>`); }
    const RG = regulars();
    if (RG.length) { B.push(sec('Подписки и регулярные', fm(RG.reduce((s, r) => s + r.amt, 0)) + ' в месяц')); B.push(`<div style="${box}">${RG.map(r => `<div style="display:flex;align-items:center;gap:12px;padding:5px 0">${ic(r.cat, 'out', 26)}<div style="flex:1;font-size:14px">${esc(r.name)}</div><b style="font-size:14px">${fm(r.amt)}</b></div>`).join('')}</div>`); }
    const ms = months().slice(-12);
    if (per == 'all' && ms.length > 1) {
      B.push(sec('По месяцам'));
      B.push(`<div style="${box};padding:6px 18px"><div style="display:flex;font-size:12px;color:${MU};padding:6px 0;border-bottom:1px solid ${BD}"><span style="flex:1">Месяц</span><span style="width:130px;text-align:right">Доходы</span><span style="width:130px;text-align:right">Расходы</span><span style="width:130px;text-align:right">Итог</span></div>${ms.map(k => { const x = opsM(k), i = sumIn(x), o = sumOut(x); return `<div style="display:flex;font-size:14px;padding:6px 0;border-bottom:1px solid ${BD}"><span style="flex:1">${cap(mName(k))}</span><span style="width:130px;text-align:right;color:${IN}">+${fm(i)}</span><span style="width:130px;text-align:right;color:${OUT}">−${fm(o)}</span><b style="width:130px;text-align:right">${fm(i - o)}</b></div>`; }).join('')}</div>`);
    }
    B.push(sec('Операции', L.length + ' ' + plural(L.length, 'операция', 'операции', 'операций')));
    const g = {}; [...L].reverse().forEach(o => (g[o.date] = g[o.date] || []).push(o));
    Object.entries(g).forEach(([d, l]) => {
      B.push(`<div data-k="1" data-t="1" style="font-size:12px;font-weight:700;color:${MU};padding:8px 0 2px;border-bottom:1px solid ${BD}">${new Date(d + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })}</div>`);
      l.forEach(o => B.push(`<div data-t="1" style="display:flex;align-items:center;gap:10px;padding:3px 2px">${ic(o.cat, tp(o), 24)}<div style="flex:1;min-width:0;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(o.note || o.cat)} <span style="color:${MU}">· ${esc(o.cat)}</span></div><b style="font-size:13px;color:${o.amt > 0 ? IN : TX}">${o.amt > 0 ? '+' : '−'}${fm(Math.abs(o.amt))}</b></div>`));
    });

    const W = 794, Hh = 1123, PAD = 40, HEAD = 58, FOOT = 34, CH = Hh - PAD * 2 - HEAD - FOOT, GAP = 10;
    const font = 'font-family:Nunito,-apple-system,"Segoe UI",sans-serif;color:' + TX;
    const tight = b => /^<div[^>]*data-t=/.test(b), mg = b => tight(b) ? 0 : GAP;
    host.innerHTML = `<div style="width:${W - PAD * 2}px;${font}">${B.map(b => `<div style="margin-bottom:${mg(b)}px">${b}</div>`).join('')}</div>`;
    await document.fonts.ready;
    const hs = [...host.firstChild.children].map((e, i) => e.getBoundingClientRect().height + mg(B[i])), keep = B.map(b => /^<div[^>]*data-k=/.test(b));
    const pages = [[]]; let used = 0;
    B.forEach((b, i) => {
      const need = hs[i] + (keep[i] && i + 1 < B.length ? hs[i + 1] : 0);
      if (used + need > CH && pages[pages.length - 1].length) { pages.push([]); used = 0; }
      pages[pages.length - 1].push(b); used += hs[i];
    });
    const { jsPDF } = window.jspdf, pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true }); let thumb = '';
    for (let i = 0; i < pages.length; i++) {
      host.innerHTML = `<div style="width:${W}px;height:${Hh}px;padding:${PAD}px;box-sizing:border-box;background:#fff;position:relative;${font}">
        <div style="display:flex;align-items:center;gap:10px;height:${HEAD - 18}px;margin-bottom:18px;border-bottom:2px solid ${rgba(A, .15)};padding-bottom:8px;box-sizing:content-box">
          <img src="icons/icon-192.png" style="width:32px;height:32px;border-radius:9px"><div style="flex:1;font-size:19px;font-weight:800">Мои <span style="color:${A}">деньги</span> <span style="font-size:11px;color:${MU};font-weight:700">by Santix</span></div>
          <div style="font-size:13px;color:${MU};font-weight:700;text-transform:capitalize">Отчёт · ${cap(perName())}</div></div>
        <div style="height:${CH - 8}px;overflow:hidden">${pages[i].map(b => `<div style="margin-bottom:${mg(b)}px">${b}</div>`).join('')}</div>
        <div style="position:absolute;left:${PAD}px;right:${PAD}px;bottom:${PAD - 12}px;display:flex;justify-content:space-between;font-size:11px;color:${MU}"><span>Сформировано ${dmy(today())} · Мои деньги by Santix</span><span>Стр. ${i + 1} из ${pages.length}</span></div></div>`;
      const img = host.querySelector('img'); if (!img.complete) await new Promise(r => { img.onload = img.onerror = r; });
      const cv = await html2canvas(host.firstChild, { scale: 2, backgroundColor: '#ffffff', logging: false, windowWidth: W });
      if (i) pdf.addPage();
      pdf.addImage(cv.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      if (!i) { const t = document.createElement('canvas'); t.width = 400; t.height = 566; t.getContext('2d').drawImage(cv, 0, 0, 400, 566); thumb = t.toDataURL('image/jpeg', .8); }
    }
    return { blob: pdf.output('blob'), thumb };
  } finally { S.hide = h0; host.remove(); }
}

// ---------- ещё ----------
function more() {
  const th = [['auto', 'Авто'], ['light', '☀️ Светлая'], ['dark', '🌙 Тёмная']];
  return `<h1>Ещё</h1>
  ${standalone() ? '' : `<div class="card" style="cursor:pointer" onclick="install()"><h3>📲 Установить на телефон <b class="lnk">›</b></h3><p class="mu" style="margin:0">Значок на экране «Домой» и работа без интернета</p></div>`}
  <div class="card"><h3>Настройка</h3>
   <div class="row" style="cursor:pointer" onclick="catsM()"><span class="ic" style="background:var(--bd)">🏷️</span><div class="g"><b>Категории</b><div class="mu">Свои названия, значки и цвета</div></div><b class="lnk">›</b></div>
   <div class="row" style="cursor:pointer" onclick="smartM()"><span class="ic" style="background:var(--bd)">✨</span><div class="g"><b>Распознать категории</b><div class="mu">Заново разложить сохранённые операции</div></div><b class="lnk">›</b></div>
   <div class="row" style="cursor:pointer" onclick="budM()"><span class="ic" style="background:var(--bd)">🎯</span><div class="g"><b>Бюджеты</b><div class="mu">${Object.keys(S.budgets).length ? Object.keys(S.budgets).length + ' ' + plural(Object.keys(S.budgets).length, 'категория', 'категории', 'категорий') : 'Лимиты на месяц'}</div></div><b class="lnk">›</b></div>
   <div class="row" style="cursor:pointer" onclick="regM()"><span class="ic" style="background:var(--bd)">🔁</span><div class="g"><b>Подписки и регулярные</b><div class="mu">Найдены автоматически</div></div><b class="lnk">›</b></div>
  </div>
  <div class="card"><h3>Оформление</h3><label class="l">Тема</label><div class="seg" style="margin-top:6px">${th.map(([k, n]) => `<button class="${S.theme == k ? 'on' : ''}" onclick="S.theme='${k}';save();render()">${n}</button>`).join('')}</div>
   <label class="l">Цвет</label><div class="sw">${ACCENTS.map((a, i) => `<button class="${accI() == i ? 'on' : ''}" style="background:linear-gradient(135deg,${a[0]},${a[1]})" onclick="S.accent=${i};S.accentSet=1;save();render()" title="${i == XMAS ? 'Новый год' : ''}">${i == XMAS ? '🎄' : ''}</button>`).join('')}</div>
   ${nySeason() ? `<div class="row" style="cursor:pointer;border-top:0;padding-top:0" onclick="nyToggle()"><span class="ic" style="background:var(--bd)">🎄</span><div class="g"><b>Новогоднее оформление</b><div class="mu">Гирлянда, снег и отсчёт до Нового года</div></div><span class="tg${nyOn() ? ' on' : ''}"><i></i></span></div>` : ''}
   <label class="l">Валюта</label><div class="tabs" style="margin-top:6px">${['₸', '₽', '₴', '$', '€', 'сом', 'сум'].map(c => `<button class="${S.cur == c ? 'on' : ''}" onclick="S.cur='${c}';save();render()">${c}</button>`).join('')}</div></div>
  <div class="card"><h3>Отчёты <span class="mu" style="text-transform:capitalize">${perName()}</span></h3><p class="mu">Период — тот, что выбран в «Обзоре».</p><div style="display:flex;gap:8px"><button style="flex:1" onclick="expXlsx()">📊 Excel</button><button style="flex:1" onclick="expPdf()">📄 PDF</button></div></div>
  <div class="card"><h3>📤 Поделиться</h3><p class="mu">Отправьте ссылку друзьям. У каждого свои данные — они хранятся только на его телефоне.</p><button onclick="share()">Отправить ссылку</button></div>
  <div class="card"><h3>Резервная копия</h3><p class="mu">Скачайте файл, чтобы перенести данные на другое устройство.</p><div style="display:flex;gap:8px"><button style="flex:1" onclick="exp()">⬇️ Скачать</button><button style="flex:1" onclick="this.nextElementSibling.click()">⬆️ Восстановить</button><input type="file" accept=".json" style="display:none" onchange="imp(this)"></div></div>
  <div class="card"><h3>Данные</h3><p class="mu">${S.ops.length} операций · ${Object.keys(S.rules).length} запомненных правил категорий</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button onclick="OB=0;S.onb=false;save();onb()">👋 Показать приветствие</button>${Object.keys(S.rules).length ? `<button onclick="if(confirm('Забыть все запомненные правила категорий?')){S.rules={};save();render()}">Забыть правила</button>` : ''}<button class="dng" onclick="if(confirm('Удалить все операции, категории, бюджеты и правила с этого устройства?')){localStorage.removeItem('money');location.reload()}">Удалить всё</button></div></div>
  <p class="mu" style="text-align:center">Мои деньги by Santix</p>`;
}
async function share() { const d = { title: 'Мои деньги', text: 'Учёт и аналитика личных финансов по банковской выписке', url: location.href.split('#')[0].split('?')[0] }; try { if (navigator.share) return await navigator.share(d); await navigator.clipboard.writeText(d.url); toast('Ссылка скопирована'); } catch (e) {} }
function exp() { fileReady(new Blob([JSON.stringify(S)], { type: 'application/json' }), 'moi-dengi-kopiya-' + today() + '.json'); }
function imp(i) { const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!Array.isArray(d.ops)) throw 0; localStorage.setItem('money', JSON.stringify(d)); location.reload(); } catch (e) { toast('Не тот файл'); } }; r.readAsText(i.files[0]); }

// ---------- приветствие ----------
let OB = 0;
function onb() {
  const o = $('#ob'); if (S.onb) { o.style.display = 'none'; lock(); return; } o.style.display = 'block'; lock(); o.scrollTop = 0;
  const sl = [
    [nyOn() ? '🎄' : '💸', 'Мои деньги', 'Загрузите выписку из банка — приложение само разложит траты по категориям и покажет, куда уходят деньги.', ''],
    ['📄', 'Возьмите выписку в банке', 'Подойдёт PDF или CSV за любой период. Чем больше месяцев — тем точнее советы и прогноз.', bankHelp()],
    ['📲', 'Поставьте на экран «Домой»', 'Приложение будет открываться как обычное и работать без интернета. Ваши данные хранятся только на этом телефоне.', canInstall() ? `<button onclick="install()" style="width:100%">📲 Как установить</button>` : '']
  ][OB];
  o.innerHTML = `<div><div style="text-align:right"><button class="lnk" onclick="obEnd()">Пропустить</button></div><div class="art">${sl[0]}</div><h2>${sl[1]}</h2><p class="mu" style="font-size:16px">${sl[2]}</p>${sl[3]}<div style="flex:1"></div>
  <div class="dots">${[0, 1, 2].map(i => `<i class="${i == OB ? 'on' : ''}"></i>`).join('')}</div>
  <button class="pri" onclick="${OB < 2 ? 'OB++;onb()' : 'obEnd(1)'}">${OB < 2 ? 'Далее' : 'Загрузить выписку'}</button></div>`;
}
function obEnd(toLoad) { S.onb = true; save(); onb(); if (toLoad) go('load'); }

// ---------- Новый год (как в ЕЦЦЫ): гирлянда, шапка на логотипе, снег, отсчёт ----------
// Сезон: с 10 декабря по 14 января. Выключается плашкой на главном экране или в «Ещё».
function nySeason(d = new Date()) { return (d.getMonth() === 11 && d.getDate() >= 10) || (d.getMonth() === 0 && d.getDate() <= 14); }
function nyOn() { return nySeason() && S.ny !== false; }
const GARLAND = `<svg class="garland" viewBox="0 0 360 26" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4 Q45 22 90 6 Q135 22 180 6 Q225 22 270 6 Q315 22 360 4" stroke="#0e1a3a" stroke-width="2" fill="none" opacity=".55"/>${[['#ff4d6d', 12, 9], ['#ffd34d', 36, 15], ['#4dc3ff', 62, 15], ['#2fbf71', 102, 9], ['#ff4d6d', 126, 15], ['#b388ff', 152, 15], ['#ffd34d', 192, 9], ['#4dc3ff', 216, 15], ['#ff4d6d', 242, 15], ['#2fbf71', 282, 9], ['#ffd34d', 306, 15], ['#b388ff', 332, 15]].map((l, i) => `<ellipse class="${i % 2 ? 'bl' : 'bl2'}" cx="${l[1]}" cy="${l[2] + 4}" rx="4" ry="5.5" fill="${l[0]}"/>`).join('')}</svg>`;
const HAT = `<svg class="hat" viewBox="0 0 60 44" aria-hidden="true"><path d="M8 34 C10 14 26 2 44 6 C52 8 56 16 54 24 L46 20 C44 26 38 32 30 34 Z" fill="#e63946"/><rect x="2" y="30" width="40" height="11" rx="5.5" fill="#fff"/><circle cx="53" cy="26" r="6" fill="#fff"/></svg>`;
const DRIFT = `<svg class="drift" viewBox="0 0 360 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14 Q40 4 80 12 T160 10 T240 13 T320 8 T360 12 L360 24 L0 24Z" fill="#fff" opacity=".22"/><path d="M0 19 Q60 12 120 18 T240 17 T360 16 L360 24 L0 24Z" fill="#fff" opacity=".3"/></svg>`;
function nyPill() {
  const now = new Date(), y = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear(), ny = new Date(y, 0, 1);
  if (now < ny) { const d = Math.ceil((ny - now) / 864e5); return `🎄 до ${y}: ${d} ${plural(d, 'день', 'дня', 'дней')}`; }
  return `🎉 С Новым ${y} годом!`;
}
const nyDeco = () => nyOn() ? GARLAND + DRIFT + `<button class="nypill" onclick="nyToggle()" title="Выключить новогоднее оформление">${nyPill()}</button>` : '';
function nyToggle() { S.ny = S.ny === false; save(); render(); toast(S.ny ? '🎄 Праздник включён' : 'Оформление выключено — вернуть можно в «Ещё»'); }
let snowRaf = null;
function stopSnow() { const c = document.getElementById('snow'); if (c) c.remove(); cancelAnimationFrame(snowRaf); snowRaf = null; }
function startSnow() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return stopSnow();
  if (document.getElementById('snow')) return;
  const c = document.createElement('canvas'); c.id = 'snow'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
  const x = c.getContext('2d'); let W, H;
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
  size(); addEventListener('resize', size);
  const F = Array.from({ length: Math.min(60, Math.round(innerWidth / 7)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.2 + .8, s: Math.random() * .6 + .3, w: Math.random() * 6.28 }));
  const dark = () => getComputedStyle(document.documentElement).colorScheme == 'dark';
  (function f() {
    if (!document.getElementById('snow')) return;
    if (!document.hidden && !modalOpen() && !obOpen()) {
      x.clearRect(0, 0, W, H); x.fillStyle = dark() ? 'rgba(255,255,255,.8)' : 'rgba(150,170,215,.55)';
      for (const p of F) { p.y += p.s; p.w += .01; p.x += Math.sin(p.w) * .4; if (p.y > H) { p.y = -5; p.x = Math.random() * W; } x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.28); x.fill(); }
    } else x.clearRect(0, 0, W, H);
    snowRaf = requestAnimationFrame(f);
  })();
}

// ---------- установка ----------
let BIP = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform == 'MacIntel' && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); BIP = e; render(); });
addEventListener('appinstalled', () => { BIP = null; toast('Приложение установлено'); render(); });
function canInstall() { return !standalone() && (BIP || ios); }
async function install() { if (BIP) { BIP.prompt(); await BIP.userChoice; BIP = null; render(); } else howInstall(); }
function howInstall() { modal(`<h3>Установить на экран «Домой»</h3>${ios ? `<p>1. Откройте эту страницу в <b>Safari</b>.</p><p>2. Нажмите <b>Поделиться</b> внизу экрана.</p><p>3. Выберите <b>«На экран Домой»</b> → <b>Добавить</b>.</p>` : `<p>Откройте меню браузера <b>⋮</b> и выберите <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>.</p>`}<p class="mu">После установки приложение работает без интернета, как обычное.</p><button class="pri" onclick="closeM()">Понятно</button>`); }
const instBanner = () => canInstall() && !S.noInst ? `<div class="inst"><span style="font-size:26px">📲</span><div style="flex:1"><b>Установите приложение</b><div style="font-size:13px;opacity:.85">Значок на экране и работа без интернета</div></div><button onclick="install()">Установить</button><button class="x" onclick="S.noInst=1;save();render()">✕</button></div>` : '';
if ('serviceWorker' in navigator && location.protocol != 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const ask = w => { toast('Доступно обновление — нажмите, чтобы обновить'); clearTimeout($('#toast').h); $('#toast').onclick = () => w.postMessage('skip'); };
    if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state == 'installed' && navigator.serviceWorker.controller) ask(w); }); });
  }).catch(() => {});
  // при первом открытии перезагрузка не нужна, только при обновлении
  let rl = navigator.serviceWorker.controller ? 0 : 1; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!rl) { rl = 1; location.reload(); } });
}

if (S.ops.length && !opsM(per).length) per = months().pop();
function goBack() {
  if (modalOpen()) { backM(); return true; }
  if (obOpen()) { if (OB > 0) { OB--; onb(); return true; } return false; }
  if (tab == 'load' && PR.length) { if (confirm('Отменить загрузку выписки?')) { PR = []; render(); } return true; }
  if (tab != 'stats') { go('stats'); return true; }
  return false;
}
history.replaceState({ root: 1 }, ''); history.pushState({ app: 1 }, '');
addEventListener('popstate', () => { if (goBack()) history.pushState({ app: 1 }, ''); else history.back(); });
addEventListener('keydown', e => { if (e.key == 'Escape' && (modalOpen() || obOpen())) goBack(); });
render(); onb();
