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
const EMOJI = ['🍔','🛒','☕','🍕','🚌','🚕','🚗','⛽','🏠','💡','📱','💊','🏋️','🛍️','👕','🎉','🎮','📺','✈️','🎓','👶','🐶','🎁','💸','🏦','💰','📈','🔧','💄','🍷','🚬','✨'];
const ACCENTS = [['#6c5ce7','#a29bfe'],['#2563eb','#60a5fa'],['#059669','#34d399'],['#ea580c','#fb923c'],['#db2777','#f472b6'],['#334155','#64748b']];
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
const cat = (n, t) => (S.cats[t] || []).find(c => c.n == n) || S.cats.out.find(c => c.n == n) || S.cats.in.find(c => c.n == n) || { n, e: '🏷️', c: '#a1a1aa' };
const icon = (n, t, sz = 40) => { const c = cat(n, t); return `<span class="ic" style="background:${c.c}22;width:${sz}px;height:${sz}px">${c.e}</span>`; };
const live = o => !o.ex;
const toast = m => { const t = $('#toast'); t.onclick = null; t.textContent = m; t.style.display = 'block'; clearTimeout(t.h); t.h = setTimeout(() => t.style.display = 'none', 3200); };
const modal = h => { $('#mb').innerHTML = h; $('#mod').style.display = 'flex'; $('#mb').scrollTop = 0; };
const closeM = () => $('#mod').style.display = 'none';
const fallback = t => (S.cats[t].find(c => c.n == 'Прочее') || S.cats[t][0] || { n: 'Прочее' }).n;
const months = () => [...new Set(S.ops.map(o => o.date.slice(0, 7)))].sort();
const sumOut = l => -l.filter(o => o.amt < 0).reduce((s, o) => s + o.amt, 0);
const sumIn = l => l.filter(o => o.amt > 0).reduce((s, o) => s + o.amt, 0);
const opsM = k => S.ops.filter(o => live(o) && o.date.startsWith(k));
// для текущего месяца сравниваем с тем же числом дней прошлых месяцев
const cmpDay = k => k == curM() ? new Date().getDate() : 31;
const opsMd = (k, d) => opsM(k).filter(o => +o.date.slice(8) <= d);
const byCat = l => { const r = {}; l.filter(o => o.amt < 0).forEach(o => r[o.cat] = (r[o.cat] || 0) - o.amt); return r; };

function guess(r) {
  const inn = r.amt > 0, t = inn ? 'in' : 'out', tx = ((r.op || '') + ' ' + (r.note || '')).toLowerCase(), k = (inn ? '+' : '-') + mkey(r.note);
  const ok = n => S.cats[t].some(c => c.n == n) ? n : null;
  if (S.rules[k] && ok(S.rules[k])) return S.rules[k];
  let g;
  if (inn) g = /кешб|кэшб|cashback|cash\s?back/.test(tx) ? 'Кешбек' : RFD.test(tx) ? 'Возврат' : /перевод|transfer|p2p/.test(tx) ? 'Переводы' : 'Доход';
  else { const h = RU.find(([c, re]) => re.test(tx)); g = h ? h[0] : 'Прочее'; }
  return ok(g) || fallback(t);
}
function learn(o, c) {
  const k = mkey(o.note); if (!k) return 0; const s = o.amt > 0; let n = 0;
  S.rules[(s ? '+' : '-') + k] = c;
  S.ops.forEach(x => { if (x !== o && (x.amt > 0) == s && mkey(x.note) == k && x.cat != c) { x.cat = c; n++; } });
  return n;
}

// ---------- тема ----------
function applyTheme() {
  const r = document.documentElement, a = ACCENTS[S.accent] || ACCENTS[0];
  if (S.theme == 'auto') delete r.dataset.theme; else r.dataset.theme = S.theme;
  r.style.setProperty('--ac', a[0]); r.style.setProperty('--ac2', a[1]);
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
}
const topBar = () => `<div class="top"><div><b>Мои <span>деньги</span></b><small>by Santix</small></div><button class="ib" onclick="S.hide=!S.hide;save();render()" title="Скрыть суммы">${S.hide ? '🙈' : '👁️'}</button></div>`;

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
  if (!S.ops.length) return topBar() + instBanner() + `<div class="hero" style="text-align:center"><div style="font-size:52px">👋</div><h3>Добро пожаловать!</h3><p>Загрузите выписку из банка — операции разложатся по категориям, и здесь появится аналитика.</p></div>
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
  const hero = `<div class="hero"><div class="pn"><button onclick="shift(-1)">‹</button><b onclick="togglePer()">${per == 'all' ? 'Всё время' : mName(per)}</b><button onclick="shift(1)">›</button></div>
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
  return topBar() + instBanner() + hero + tipH + budH + donut + regH + calH + trend + topH;
}

// ---------- операции ----------
const perBar = () => `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><button onclick="shift(-1)">‹</button><b style="flex:1;text-align:center;text-transform:capitalize;cursor:pointer" onclick="togglePer()">${per == 'all' ? 'Всё время' : mName(per)}</b><button onclick="shift(1)">›</button></div>`;
function opsV() {
  const used = [...new Set(S.ops.filter(inP).map(o => o.cat))];
  return `<h1>Операции</h1>${perBar()}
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
  modal(`<h3>🏷️ Категории</h3><p class="mu">Нажмите на категорию, чтобы изменить название, значок или цвет.</p>
  ${[['out', 'Расходы'], ['in', 'Доходы']].map(([t, h]) => `<div class="card"><h3>${h} <button class="lnk" onclick="catEdit('${t}',-1)">＋ Добавить</button></h3>${S.cats[t].map((c, i) => `<div class="row" style="cursor:pointer" onclick="catEdit('${t}',${i})">${icon(c.n, t, 34)}<div class="g">${esc(c.n)}</div><span class="mu">${S.ops.filter(o => tp(o) == t && o.cat == c.n).length}</span></div>`).join('')}</div>`).join('')}
  <button class="pri" onclick="closeM()">Готово</button>`);
}
let CE = null;
function catEdit(t, i, fromForm) {
  const c = i >= 0 ? S.cats[t][i] : { n: '', e: '🏷️', c: COLORS[S.cats[t].length % COLORS.length] };
  CE = { t, i, e: c.e, c: c.c, back: fromForm ? F : null };
  modal(`<h3>${i >= 0 ? 'Изменить категорию' : 'Новая категория'} <span class="mu">${t == 'in' ? 'доход' : 'расход'}</span></h3>
  <label class="l">Название</label><input id="k_n" type="text" value="${esc(c.n)}" maxlength="20" placeholder="Например: Спорт">
  <label class="l">Значок</label><div class="emo" id="k_e"></div>
  <label class="l">Цвет</label><div class="sw" id="k_c"></div>
  <button class="pri" onclick="catSave()">Сохранить</button>
  ${i >= 0 ? `<button class="lnk out" style="width:100%;margin-top:10px" onclick="catDel()">Удалить категорию</button>` : ''}`);
  catPick();
}
function catPick() {
  const em = EMOJI.includes(CE.e) ? EMOJI : [CE.e, ...EMOJI];
  $('#k_e').innerHTML = em.map(e => `<button class="${e == CE.e ? 'on' : ''}" onclick="CE.e='${e}';catPick()">${e}</button>`).join('');
  $('#k_c').innerHTML = COLORS.map(c => `<button class="${c == CE.c ? 'on' : ''}" style="background:${c}" onclick="CE.c='${c}';catPick()"></button>`).join('');
}
function catSave() {
  const { t, i } = CE, n = clean($('#k_n').value).slice(0, 20), L = S.cats[t];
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
    Object.assign(L[i], { n, e: CE.e, c: CE.c });
  } else L.push({ n, e: CE.e, c: CE.c });
  save(); render();
  if (CE.back) { const f = CE.back; f.cat = n; f.t = t; opForm(f.id, f); } else catsM();
}
function catDel() {
  const { t, i } = CE, L = S.cats[t]; if (L.length < 2) return toast('Нужна хотя бы одна категория');
  const old = L[i].n, rest = L.filter((_, j) => j != i), to = (rest.find(c => c.n == 'Прочее') || rest[0]).n, k = S.ops.filter(o => tp(o) == t && o.cat == old).length;
  if (!confirm(`Удалить «${old}»?${k ? ` ${k} ${plural(k, 'операция перейдёт', 'операции перейдут', 'операций перейдут')} в «${to}».` : ''}`)) return;
  S.ops.forEach(o => { if (tp(o) == t && o.cat == old) o.cat = to; });
  Object.keys(S.rules).forEach(r => { if ((r[0] == '+') == (t == 'in') && S.rules[r] == old) delete S.rules[r]; });
  if (t == 'out') delete S.budgets[old];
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
  <p id="st" class="mu" style="text-align:center"></p>${bankHelp()}
  <p class="mu" style="text-align:center">🔒 Выписка обрабатывается прямо на телефоне и никуда не отправляется.</p>`;
}
async function readFile(i) {
  const f = i.files[0]; if (!f) return; const st = $('#st'); st.textContent = 'Читаю файл…'; let rows;
  try { rows = /\.pdf$/i.test(f.name) ? await pdfRows(f) : stRows((await f.text()).split(/\r?\n/)); } catch (e) { return st.textContent = 'Не удалось прочитать файл. ' + (e && e.message || ''); }
  if (!rows.length) return st.textContent = 'Операции не найдены. Если PDF — это скан-картинка, прочитать его нельзя.';
  rows.forEach(r => { let n = (r.note || '').replace(/^[+\-−–]\s*/, '').trim(); const w = n.match(OPW); if (w) { r.op = r.op || w[1]; n = n.slice(w[0].length).trim(); } r.note = n || r.op || ''; });
  const has = new Set(S.ops.map(o => o.date + '|' + o.amt + '|' + o.note));
  PR = rows.map(r => ({ date: r.date, amt: Math.round(r.amt * 100) / 100, note: r.note, op: r.op, cat: guess(r), on: true }));
  PR.forEach(r => { r.dup = has.has(r.date + '|' + r.amt + '|' + r.note); if (r.dup) r.on = false; });
  render();
}
function preview() {
  const on = PR.filter(r => r.on), inc = sumIn(on), out = sumOut(on), dup = PR.filter(r => r.dup).length;
  return `<h1>Проверьте операции</h1>
  <div class="hero" style="padding:16px"><div class="mu">Будет добавлено</div><div class="big" style="font-size:26px">${on.length} из ${PR.length}</div><div class="chips"><span>↑ ${fm(inc)}</span><span>↓ ${fm(out)}</span></div></div>
  ${dup ? `<div class="card mu">⚠️ ${dup} ${plural(dup, 'операция уже была загружена', 'операции уже были загружены', 'операций уже были загружены')} раньше — они сняты с галочки.</div>` : ''}
  <p class="mu">Поправьте категорию, если она неверная — приложение запомнит это для похожих операций.</p>
  <div class="card" style="padding-top:4px">${PR.map((r, i) => `<div class="row" style="${r.on ? '' : 'opacity:.4'}"><input type="checkbox" ${r.on ? 'checked' : ''} onchange="PR[${i}].on=this.checked;render()" style="width:20px;height:20px"><div class="g"><div class="n">${esc(r.note)}</div><div class="mu">${dmy(r.date)}</div>
  <select onchange="prCat(${i},this.value)" style="margin:4px 0 0;padding:5px 8px;font-size:13px;width:auto">${[...new Set([...S.cats[r.amt > 0 ? 'in' : 'out'].map(c => c.n), r.cat])].map(c => `<option ${c == r.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div><b class="${r.amt > 0 ? 'in' : ''}">${r.amt > 0 ? '+' : '−'}${fm(Math.abs(r.amt))}</b></div>`).join('')}</div>
  <div style="display:flex;gap:8px;position:sticky;bottom:calc(80px + env(safe-area-inset-bottom))"><button onclick="PR=[];render()">Отмена</button><button class="pri" onclick="commit()">Добавить ${on.length}</button></div>`;
}
function prCat(i, c) { const r = PR[i], k = mkey(r.note), s = r.amt > 0; r.cat = c; r.man = 1; if (k) { S.rules[(s ? '+' : '-') + k] = c; save(); PR.forEach(x => { if (!x.man && (x.amt > 0) == s && mkey(x.note) == k) x.cat = c; }); } render(); }
function commit() {
  const on = PR.filter(r => r.on); if (!on.length) return toast('Ничего не выбрано'); let id = Date.now();
  on.forEach(r => S.ops.push({ id: id++, date: r.date, amt: r.amt, note: r.note, cat: r.cat }));
  per = on.map(r => r.date).sort().pop().slice(0, 7); PR = []; save(); go('stats');
  toast(budWarn(on.map(r => r.cat), per) || 'Добавлено операций: ' + on.length);
}

// ---------- экспорт ----------
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
const perName = () => per == 'all' ? 'всё время' : mName(per);
function expXlsx() {
  const L = S.ops.filter(inP).sort((a, b) => a.date.localeCompare(b.date)); if (!L.length) return toast('За этот период операций нет');
  const cm = byCat(L.filter(live)), out = sumOut(L.filter(live));
  const blob = xlsx([
    { name: 'Операции', widths: [12, 40, 18, 10, 14, 14], rows: [['Дата', 'Описание', 'Категория', 'Тип', 'Сумма', 'Учитывается'], ...L.map(o => [dmy(o.date), o.note || '', o.cat, o.amt > 0 ? 'Доход' : 'Расход', o.amt, o.ex ? 'нет' : 'да'])] },
    { name: 'По категориям', widths: [20, 16, 10, 16], rows: [['Категория', 'Расход', 'Доля %', 'Бюджет'], ...Object.entries(cm).sort((a, b) => b[1] - a[1]).map(([c, v]) => [c, Math.round(v * 100) / 100, Math.round(v / out * 1000) / 10, S.budgets[c] || ''])] },
    { name: 'По месяцам', widths: [14, 16, 16, 16], rows: [['Месяц', 'Доходы', 'Расходы', 'Итог'], ...months().map(k => { const x = opsM(k); return [k, sumIn(x), sumOut(x), sumIn(x) - sumOut(x)]; })] }
  ]);
  dl(blob, 'moi-dengi-' + (per == 'all' ? 'vse' : per) + '.xlsx'); toast('Файл Excel скачан');
}
function expPdf() {
  const L = S.ops.filter(o => inP(o) && live(o)).sort((a, b) => a.date.localeCompare(b.date)); if (!L.length) return toast('За этот период операций нет');
  const inc = sumIn(L), out = sumOut(L), cl = Object.entries(byCat(L)).sort((a, b) => b[1] - a[1]), h = S.hide; S.hide = false;
  $('#rep').innerHTML = `<h1>Мои деньги — отчёт</h1><div style="color:#666">${perName()} · сформирован ${dmy(today())}</div>
  <div class="k"><div>Доходы<b>${fm(inc)}</b></div><div>Расходы<b>${fm(out)}</b></div><div>Итог<b>${fm(inc - out)}</b></div></div>
  <h3>Расходы по категориям</h3><table><tr><th>Категория</th><th class="r">Сумма</th><th class="r">Доля</th><th class="r">Бюджет</th></tr>${cl.map(([c, v]) => `<tr><td>${cat(c).e} ${esc(c)}</td><td class="r">${fm(v)}</td><td class="r">${Math.round(v / out * 100)}%</td><td class="r">${S.budgets[c] ? fm(S.budgets[c]) : ''}</td></tr>`).join('')}</table>
  <h3>Операции</h3><table><tr><th>Дата</th><th>Описание</th><th>Категория</th><th class="r">Сумма</th></tr>${L.map(o => `<tr><td>${dmy(o.date)}</td><td>${esc(o.note)}</td><td>${esc(o.cat)}</td><td class="r">${o.amt > 0 ? '+' : '−'}${fm(Math.abs(o.amt))}</td></tr>`).join('')}</table>`;
  S.hide = h; setTimeout(() => window.print(), 100);
}

// ---------- ещё ----------
function more() {
  const th = [['auto', 'Авто'], ['light', '☀️ Светлая'], ['dark', '🌙 Тёмная']];
  return `<h1>Ещё</h1>
  ${standalone() ? '' : `<div class="card" style="cursor:pointer" onclick="install()"><h3>📲 Установить на телефон <b class="lnk">›</b></h3><p class="mu" style="margin:0">Значок на экране «Домой» и работа без интернета</p></div>`}
  <div class="card"><h3>Настройка</h3>
   <div class="row" style="cursor:pointer" onclick="catsM()"><span class="ic" style="background:var(--bd)">🏷️</span><div class="g"><b>Категории</b><div class="mu">Свои названия, значки и цвета</div></div><b class="lnk">›</b></div>
   <div class="row" style="cursor:pointer" onclick="budM()"><span class="ic" style="background:var(--bd)">🎯</span><div class="g"><b>Бюджеты</b><div class="mu">${Object.keys(S.budgets).length ? Object.keys(S.budgets).length + ' ' + plural(Object.keys(S.budgets).length, 'категория', 'категории', 'категорий') : 'Лимиты на месяц'}</div></div><b class="lnk">›</b></div>
   <div class="row" style="cursor:pointer" onclick="regM()"><span class="ic" style="background:var(--bd)">🔁</span><div class="g"><b>Подписки и регулярные</b><div class="mu">Найдены автоматически</div></div><b class="lnk">›</b></div>
  </div>
  <div class="card"><h3>Оформление</h3><label class="l">Тема</label><div class="seg" style="margin-top:6px">${th.map(([k, n]) => `<button class="${S.theme == k ? 'on' : ''}" onclick="S.theme='${k}';save();render()">${n}</button>`).join('')}</div>
   <label class="l">Цвет</label><div class="sw">${ACCENTS.map((a, i) => `<button class="${S.accent == i ? 'on' : ''}" style="background:linear-gradient(135deg,${a[0]},${a[1]})" onclick="S.accent=${i};save();render()"></button>`).join('')}</div>
   <label class="l">Валюта</label><div class="tabs" style="margin-top:6px">${['₸', '₽', '₴', '$', '€', 'сом', 'сум'].map(c => `<button class="${S.cur == c ? 'on' : ''}" onclick="S.cur='${c}';save();render()">${c}</button>`).join('')}</div></div>
  <div class="card"><h3>Отчёты <span class="mu" style="text-transform:capitalize">${perName()}</span></h3><p class="mu">Период — тот, что выбран в «Обзоре».</p><div style="display:flex;gap:8px"><button style="flex:1" onclick="expXlsx()">📊 Excel</button><button style="flex:1" onclick="expPdf()">📄 PDF</button></div></div>
  <div class="card"><h3>📤 Поделиться</h3><p class="mu">Отправьте ссылку друзьям. У каждого свои данные — они хранятся только на его телефоне.</p><button onclick="share()">Отправить ссылку</button></div>
  <div class="card"><h3>Резервная копия</h3><p class="mu">Скачайте файл, чтобы перенести данные на другое устройство.</p><div style="display:flex;gap:8px"><button style="flex:1" onclick="exp()">⬇️ Скачать</button><button style="flex:1" onclick="this.nextElementSibling.click()">⬆️ Восстановить</button><input type="file" accept=".json" style="display:none" onchange="imp(this)"></div></div>
  <div class="card"><h3>Данные</h3><p class="mu">${S.ops.length} операций · ${Object.keys(S.rules).length} запомненных правил категорий</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button onclick="S.onb=false;save();onb()">👋 Показать приветствие</button>${Object.keys(S.rules).length ? `<button onclick="if(confirm('Забыть все запомненные правила категорий?')){S.rules={};save();render()}">Забыть правила</button>` : ''}<button class="dng" onclick="if(confirm('Удалить все операции, категории, бюджеты и правила с этого устройства?')){localStorage.removeItem('money');location.reload()}">Удалить всё</button></div></div>
  <p class="mu" style="text-align:center">Мои деньги by Santix</p>`;
}
async function share() { const d = { title: 'Мои деньги', text: 'Учёт и аналитика личных финансов по банковской выписке', url: location.href.split('#')[0].split('?')[0] }; try { if (navigator.share) return await navigator.share(d); await navigator.clipboard.writeText(d.url); toast('Ссылка скопирована'); } catch (e) {} }
function exp() { dl(new Blob([JSON.stringify(S)], { type: 'application/json' }), 'moi-dengi-' + today() + '.json'); }
function imp(i) { const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!Array.isArray(d.ops)) throw 0; localStorage.setItem('money', JSON.stringify(d)); location.reload(); } catch (e) { toast('Не тот файл'); } }; r.readAsText(i.files[0]); }

// ---------- приветствие ----------
let OB = 0;
function onb() {
  const o = $('#ob'); if (S.onb) { o.style.display = 'none'; return; } o.style.display = 'block';
  const sl = [
    ['💸', 'Мои деньги', 'Загрузите выписку из банка — приложение само разложит траты по категориям и покажет, куда уходят деньги.', ''],
    ['📄', 'Возьмите выписку в банке', 'Подойдёт PDF или CSV за любой период. Чем больше месяцев — тем точнее советы и прогноз.', bankHelp()],
    ['📲', 'Поставьте на экран «Домой»', 'Приложение будет открываться как обычное и работать без интернета. Ваши данные хранятся только на этом телефоне.', canInstall() ? `<button onclick="install()" style="width:100%">📲 Как установить</button>` : '']
  ][OB];
  o.innerHTML = `<div><div style="text-align:right"><button class="lnk" onclick="obEnd()">Пропустить</button></div><div class="art">${sl[0]}</div><h2>${sl[1]}</h2><p class="mu" style="font-size:16px">${sl[2]}</p>${sl[3]}<div style="flex:1"></div>
  <div class="dots">${[0, 1, 2].map(i => `<i class="${i == OB ? 'on' : ''}"></i>`).join('')}</div>
  <button class="pri" onclick="${OB < 2 ? 'OB++;onb()' : 'obEnd(1)'}">${OB < 2 ? 'Далее' : 'Загрузить выписку'}</button></div>`;
}
function obEnd(toLoad) { S.onb = true; save(); onb(); if (toLoad) go('load'); }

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
  let rl = 0; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!rl) { rl = 1; location.reload(); } });
}
addEventListener('afterprint', () => $('#rep').innerHTML = '');

if (S.ops.length && !opsM(per).length) per = months().pop();
render(); onb();
