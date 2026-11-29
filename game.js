/* ============================================================
   《真假消息侦探社》游戏逻辑（四关闯关版）
   第一关 · 真假消息判断（20 分）
   第二关 · 寻找隐藏线索（25 分）
   第三关 · 真假信息大对比（25 分）
   第四关 · 网络谣言危机（30 分）
   总分 100，五档侦探称号，最终结算页，结束后可重新开始。
   ============================================================ */

const SAVE_KEY = 'true-false-detective-v4';
const DEFAULT_STATE = {
  unlocked: 1,
  completed: { l1: false, l2: false, l3: false, l4: false },
  scores: { l1: 0, l2: 0, l3: 0, l4: 0 },
  record: {},
  done: false,
  picks: null,      // 本轮四关抽到的案例 id
  lastRound: null   // 上一轮抽到的案例 id，用于避免重复
};

const LEVEL_META = {
  l1: { name: '真假消息判断', max: 20, icon: '❓', desc: '读一条消息，判断真假并说出依据' },
  l2: { name: '寻找隐藏线索', max: 25, icon: '🔍', desc: '点开线索卡片，找来源、时间和证据' },
  l3: { name: '真假信息大对比', max: 25, icon: '⚖️', desc: '三条消息比一比，找矛盾、找遗漏、再分类' },
  l4: { name: '网络谣言危机', max: 30, icon: '🚨', desc: '进入完整事件，决定核实、纠正与责任' }
};
const LEVEL_ORDER = ['l1', 'l2', 'l3', 'l4'];

const RANKS = [
  { min: 90, key: 'chief', name: '首席真相守护者', medal: '👑', accent: '#c98a00',
    grad: 'conic-gradient(from 200deg,#fff3b0,#ffcf4a,#ff9de0,#9b6bff,#4a63e8,#fff3b0)',
    blurb: '你已经是真相的守门人：不急着信，也不急着传，总能用证据说话。继续用这份冷静，守护身边人的信息世界。' },
  { min: 80, key: 'senior', name: '资深信息侦探', medal: '🕵️‍♂️', accent: '#6b3fe0',
    grad: 'conic-gradient(from 210deg,#ffe08a,#ffb648,#ffd9f0,#8a5cff,#4a63e8,#ffe08a)',
    blurb: '出色的信息侦探！你大多时候都能找对来源、看清破绽。再稳一点，你就是首席真相守护者。' },
  { min: 65, key: 'analyst', name: '线索分析员', medal: '🔍', accent: '#4a63e8',
    grad: 'conic-gradient(from 220deg,#dfe6fb,#bcd0ff,#c9b6ff,#8a5cff,#4a63e8,#dfe6fb)',
    blurb: '你已经会找线索、比来源了，有很好的侦探底子。下次遇到拿不准的消息，记得把证据再核对一遍。' },
  { min: 50, key: 'junior', name: '初级调查员', medal: '🧭', accent: '#2f9f7a',
    grad: 'conic-gradient(from 230deg,#e0f8ee,#b6f0d4,#cfe9ff,#8ab4ff,#5aa0ff,#e0f8ee)',
    blurb: '你迈出了重要的一步：开始用证据而不是感觉看问题。多练几次“停、看、查、证”，你会越来越敏锐。' },
  { min: 0, key: 'trainee', name: '见习侦探', medal: '🔰', accent: '#7d86a6',
    grad: 'conic-gradient(from 240deg,#eef1fa,#d7def2,#cfd7ee,#b7c3ee,#9aa6d0,#eef1fa)',
    blurb: '欢迎加入侦探社！这次的经历会让你记住：看到消息先停一停。每多核实一次，你就离真相更近一步。' }
];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const app = $('#app');

let state = loadState();
let l1 = null;   // 第一关会话
let l2 = null;   // 第二关会话
let l3 = null;   // 第三关会话
let l4 = null;   // 第四关会话

/* ---------------- 工具 ---------------- */
function esc(str) {
  return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function show(html) {
  app.innerHTML = html;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------- 存档 ---------------- */
function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return clone(DEFAULT_STATE);
    const data = JSON.parse(raw);
    if (!data || typeof data.unlocked === 'undefined') return clone(DEFAULT_STATE);
    const completed = { l1: false, l2: false, l3: false, l4: false };
    const scores = { l1: 0, l2: 0, l3: 0, l4: 0 };
    LEVEL_ORDER.forEach(k => {
      completed[k] = !!(data.completed && data.completed[k]);
      scores[k] = Math.max(0, Math.min(LEVEL_META[k].max, Number((data.scores && data.scores[k]) || 0)));
    });
    return {
      unlocked: Math.max(1, Math.min(4, Number(data.unlocked) || 1)),
      completed,
      scores,
      record: (data.record && typeof data.record === 'object') ? data.record : {},
      done: !!data.done,
      picks: (data.picks && typeof data.picks === 'object') ? data.picks : null,
      lastRound: (data.lastRound && typeof data.lastRound === 'object') ? data.lastRound : null
    };
  } catch (e) {
    return clone(DEFAULT_STATE);
  }
}
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function saveState() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* 隐私模式忽略 */ }
}

/* ---------------- 随机题库 ---------------- */
const LEVEL_LIB = {
  l1: () => L1_CASES,
  l2: () => CASES,
  l3: () => L3_SCENARIOS,
  l4: () => L4_SCENARIOS
};
/* 第二关沿用旧题库，用映射补充主题，避免同一轮四关出现同一主题 */
const L2_THEME = {
  1: 'notice', 2: 'flood', 3: 'foodtray', 4: 'milktea', 5: 'exam', 6: 'uniform',
  7: 'scoldchat', 8: 'assembly', 9: 'eyedrop', 10: 'fox', 11: 'donation', 12: 'price'
};
function caseTheme(level, c) {
  if (c.theme) return c.theme;
  if (level === 'l2' && L2_THEME[c.id]) return L2_THEME[c.id];
  return level + '-' + c.id;
}
/* 一次性为四关抽取案例：排除上一轮用过的案例，并避免四关主题重复 */
function drawPicks(exclude) {
  exclude = exclude || {};
  const picks = {};
  const usedThemes = new Set();
  LEVEL_ORDER.forEach(level => {
    const lib = LEVEL_LIB[level]();
    const notLastRound = lib.filter(c => String(c.id) !== String(exclude[level]));
    const freshThemes = notLastRound.filter(c => !usedThemes.has(caseTheme(level, c)));
    let pool = freshThemes.length ? freshThemes : notLastRound;
    if (!pool.length) pool = lib;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    picks[level] = chosen.id;
    usedThemes.add(caseTheme(level, chosen));
  });
  return picks;
}
function getCase(level) {
  const lib = LEVEL_LIB[level]();
  const id = state.picks && state.picks[level];
  return lib.find(c => String(c.id) === String(id)) || lib[0];
}
function ensurePicks() {
  const valid = state.picks && LEVEL_ORDER.every(level =>
    LEVEL_LIB[level]().some(c => String(c.id) === String(state.picks[level])));
  if (!valid) {
    state.picks = drawPicks(state.lastRound || {});
    saveState();
  }
}

/* ---------------- 积分与称号 ---------------- */
function totalScore() {
  return LEVEL_ORDER.reduce((s, k) => s + state.scores[k], 0);
}
function levelScore(k) { return state.scores[k]; }
function rankOf(score) {
  for (const r of RANKS) { if (score >= r.min) return r; }
  return RANKS[RANKS.length - 1];
}
function answered(id) { return state.record[id] !== undefined; }
function recordAnswer(id, payload) {
  if (state.record[id] !== undefined) return false;
  state.record[id] = payload;
  return true;
}
function addPoints(k, n, msg) {
  if (n <= 0) { if (msg) toast(msg); return; }
  if (state.completed[k]) return; // 已通关不再加分
  state.scores[k] = Math.min(LEVEL_META[k].max, state.scores[k] + n);
  saveState();
  updateHud(true);
  if (msg) toast(msg);
}
function finishLevel(k) {
  if (!state.completed[k]) {
    state.completed[k] = true;
    const nextNum = { l1: 2, l2: 3, l3: 4, l4: 4 }[k];
    state.unlocked = Math.max(state.unlocked, nextNum);
    if (k === 'l4') state.done = true;
    saveState();
  }
  updateHud();
}

/* ---------------- HUD / 进度 ---------------- */
function updateHud(pulse) {
  const scoreEl = $('#score');
  if (scoreEl) {
    scoreEl.textContent = totalScore();
    if (pulse) {
      const chip = scoreEl.closest('.hud-score');
      if (chip) { chip.classList.remove('is-pulse'); void chip.offsetWidth; chip.classList.add('is-pulse'); }
    }
  }
  const titleEl = $('#titleText');
  if (titleEl) titleEl.textContent = rankOf(totalScore()).name;
}
function setProgress(levelName, text, pct) {
  const levelEl = $('#levelName');
  const textEl = $('#progressText');
  const fillEl = $('#progressFill');
  if (levelEl) levelEl.textContent = levelName;
  if (textEl) textEl.textContent = text;
  if (fillEl) fillEl.style.width = Math.max(0, Math.min(100, pct)) + '%';
}
function overallProgress() {
  const done = LEVEL_ORDER.filter(k => state.completed[k]).length;
  return Math.round(done / 4 * 100);
}

/* ---------------- 反馈效果 ---------------- */
function toast(msg) {
  const layer = $('#toastLayer');
  if (!layer) return;
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  layer.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}
function floatPoint(target, text) {
  if (!target) return;
  const r = target.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-point';
  el.textContent = text;
  el.style.left = (r.left + r.width / 2 - 14) + 'px';
  el.style.top = (r.top + r.height / 2 - 12) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}
function confetti(count = 50) {
  const layer = $('#fxLayer');
  if (!layer) return;
  const colors = ['#4a63e8', '#8a5cff', '#ffcd4d', '#ff7aa8', '#39d0b0', '#ffffff'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.style.left = (Math.random() * 100) + 'vw';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDuration = (2.2 + Math.random() * 1.8) + 's';
    piece.style.animationDelay = (Math.random() * 0.5) + 's';
    piece.style.width = (6 + Math.random() * 7) + 'px';
    piece.style.height = (10 + Math.random() * 12) + 'px';
    piece.style.setProperty('--drift', (Math.random() * 180 - 90) + 'px');
    layer.appendChild(piece);
    setTimeout(() => piece.remove(), 4400);
  }
}
function showModal(opt) {
  const layer = $('#modalLayer');
  if (!layer) return;
  layer.hidden = false;
  layer.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(opt.title)}">
      <h3>${esc(opt.title)}</h3>
      <p>${esc(opt.text || '')}</p>
      <div class="btn-row">
        <button class="btn btn-ghost" data-modal="cancel">${esc(opt.cancelText || '取消')}</button>
        <button class="btn btn-primary" data-modal="confirm">${esc(opt.confirmText || '确定')}</button>
      </div>
    </div>`;
  const close = () => { layer.hidden = true; layer.innerHTML = ''; };
  $('[data-modal="cancel"]', layer).onclick = close;
  $('[data-modal="confirm"]', layer).onclick = () => { close(); if (opt.onConfirm) opt.onConfirm(); };
  layer.onclick = e => { if (e.target === layer) close(); };
}

/* ---------------- 共用片段 ---------------- */
const MASCOT = `
<svg class="hero-mascot" viewBox="0 0 240 240" aria-hidden="true">
  <circle cx="120" cy="122" r="112" fill="#eef2ff"/>
  <circle cx="52" cy="70" r="5" fill="#c9d4ff"/>
  <circle cx="196" cy="58" r="8" fill="#e2d8ff"/>
  <circle cx="206" cy="176" r="5" fill="#d8e2ff"/>
  <path d="M44 128 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z" fill="#ffd166"/>
  <path d="M196 96 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" fill="#b7a5ff"/>
  <path d="M172 196 L214 238" stroke="#3f55d6" stroke-width="30" stroke-linecap="round"/>
  <path d="M176 200 L206 230" stroke="#6a83ff" stroke-width="10" stroke-linecap="round"/>
  <circle cx="120" cy="140" r="66" fill="#ffffff" stroke="#6b3fe0" stroke-width="10"/>
  <circle cx="120" cy="140" r="55" fill="#eaf0ff"/>
  <circle cx="102" cy="132" r="7" fill="#2b3563"/>
  <circle cx="138" cy="132" r="7" fill="#2b3563"/>
  <path d="M105 156 q15 13 30 0" stroke="#2b3563" stroke-width="6" fill="none" stroke-linecap="round"/>
  <circle cx="88" cy="150" r="7" fill="#ffc4d6" opacity=".85"/>
  <circle cx="152" cy="150" r="7" fill="#ffc4d6" opacity=".85"/>
  <ellipse cx="120" cy="82" rx="62" ry="14" fill="#3f55d6"/>
  <path d="M80 82 q4 -50 40 -50 q36 0 40 50 z" fill="#4a63e8"/>
  <path d="M81 70 q39 -12 78 0 l-2 12 q-37 -11 -74 0 z" fill="#8a5cff"/>
  <circle cx="88" cy="108" r="5" fill="#ffffff" opacity=".85"/>
  <circle cx="97" cy="99" r="3" fill="#ffffff" opacity=".6"/>
</svg>`;

const MNEMONIC = [
  { char: '停', title: '停一下', text: '不要急着转发' },
  { char: '看', title: '看来源', text: '谁发的？什么时候？' },
  { char: '查', title: '去核实', text: '官网、老师、官方号' },
  { char: '证', title: '找证据', text: '比较不同来源' }
];

const JUDGE_META = {
  credible: { label: '信息基本可信', sub: '来源可靠，证据也能对上' },
  misleading: { label: '信息存在错误或误导', sub: '关键内容被夸大或改动' },
  insufficient: { label: '信息缺乏足够证据', sub: '目前没人能证明它是真的' },
  partly: { label: '信息部分真实，但存在重要遗漏', sub: '对了一半，漏掉了关键信息' }
};

function steps(items, active) {
  return `<div class="steps">${items.map((t, i) =>
    `<div class="step ${i === active ? 'is-active' : ''} ${i < active ? 'is-done' : ''}">
      <span class="step-dot">${i < active ? '✓' : i + 1}</span>
      <span class="step-name">${esc(t)}</span>
    </div>`).join('<span class="step-line"></span>')}</div>`;
}
function photoBlockHtml(m) {
  if (!m.photoImage) return m.photo ? `<div class="photo">${esc(m.photo)}</div>` : '';
  return `<figure class="photo-shot">
      <img src="${esc(m.photoImage)}" alt="${esc(m.photo || '消息中的图片')}" loading="lazy">
      <span class="photo-tag">虚构图片 · AI 模拟</span>
      ${m.photo ? `<figcaption>${esc(m.photo)}</figcaption>` : ''}
    </figure>`;
}
function postHtml(c) {
  const p = c.post || {};
  return `<div class="post-card">
    <div class="post-head">
      <span class="post-avatar">${esc(String(p.user || c.sender || '?').slice(0, 1))}</span>
      <span class="post-user"><b>${esc(p.user || c.sender)}</b><span>${esc(p.time || c.time)} · ${esc(c.app)}</span></span>
      <span class="post-follow">关注</span>
    </div>
    <p class="post-text">${esc(c.text)}</p>
    ${photoBlockHtml(c)}
    <div class="post-stats">
      <span>❤ ${esc(p.likes || '0')}</span><span>💬 ${esc(p.comments || '0')}</span><span>↗ ${esc(p.shares || '0')}</span>
    </div>
    <div class="media-source">虚构教学案例，仅用于信息辨别训练</div>
  </div>`;
}
function videoHtml(v) {
  const frames = v.frames || [];
  const first = frames[0] || {};
  return `<div class="video-card">
    <div class="video-head">
      <span class="video-flag">▶ 短视频</span>
      <b class="video-title">${esc(v.title)}</b>
    </div>
    <div class="video-stage">
      <img class="video-frame" src="${esc(first.src || '')}" alt="视频画面"
        style="object-position:${esc(first.focus || '50% 50%')};transform:scale(${Number(first.zoom) || 1})" loading="lazy">
      <span class="video-play" aria-hidden="true">▶</span>
      <span class="video-stamp">${esc(first.at || '00:00')} / ${esc(v.duration || '')}</span>
      <span class="video-tag">虚构视频 · AI 模拟</span>
    </div>
    <div class="video-frames">
      ${frames.map((f, i) => `<button class="vframe ${i === 0 ? 'is-active' : ''}" data-act="video-frame"
        data-src="${esc(f.src)}" data-at="${esc(f.at || '')}" data-focus="${esc(f.focus || '50% 50%')}" data-zoom="${Number(f.zoom) || 1}">画面 ${i + 1} · ${esc(f.at || '')}</button>`).join('')}
    </div>
    <div class="video-meta">
      <span>👤 ${esc(v.account || '')}</span>
      <span>🕒 ${esc(v.posted || '')}</span>
      <span>▶ ${esc(v.views || '')} 次播放</span>
    </div>
    <div class="video-probes">
      ${(v.probes || []).map(p => `<button class="probe" data-act="probe"><span class="probe-label">${esc(p.label)}</span><b class="probe-q">点击查看</b><em class="probe-val">${esc(p.value)}</em></button>`).join('')}
    </div>
    <div class="media-source">虚构教学案例，仅用于信息辨别训练</div>
  </div>`;
}
function mediaBlockHtml(m) {
  if (!m) return '';
  if (m.video) return videoHtml(m.video);
  if (m.post) return postHtml(m);
  return photoBlockHtml(m);
}
function mediaCardHtml(m) {
  if (!m) return '';
  return `<div class="media-card">${mediaBlockHtml(m)}</div>`;
}
function phoneHtml(c) {
  const rich = c.post || c.video;
  return `<div class="phone">
    <div class="phone-top"><span>📱 ${esc(c.app)}</span><span class="dots">···</span></div>
    <div class="phone-body">
      <div class="time-divider">${esc(c.time)}</div>
      <div class="msg">
        <div class="avatar">${esc(c.avatar || '?')}</div>
        <div style="flex:1;min-width:0">
          <div class="sender">${esc(c.sender)}</div>
          ${rich ? '' : `<div class="bubble"><p>${esc(c.text)}</p>${photoBlockHtml(c)}</div>`}
          ${c.post ? postHtml(c) : ''}
          ${c.video ? videoHtml(c.video) : ''}
          <div class="bubble-meta">${c.meta ? `<span class="fwd">${esc(c.meta)}</span>` : ''}<span>${esc(c.time)}</span></div>
        </div>
      </div>
      <div class="msg-note">虚构教学案例，仅用于信息辨别训练</div>
    </div>
  </div>`;
}
function clueCardHtml(c, open, act) {
  return `<button class="clue ${open ? 'is-open' : ''}" data-act="${act}" data-id="${esc(c.id)}" aria-expanded="${open ? 'true' : 'false'}">
    <span class="seen">✓ 已查看</span>
    <span class="clue-top">
      <span class="clue-icon">${c.icon}</span>
      <span style="display:block;min-width:0">
        <span class="clue-label">${esc(c.kind)}</span>
        <span class="clue-title">${esc(c.title)}</span>
      </span>
    </span>
    <span class="clue-body">${esc(c.body)}</span>
    <span class="clue-hint">👆 点击查看线索</span>
  </button>`;
}
function mnemonicCards() {
  return MNEMONIC.map(m => `
    <div class="mnemonic-card">
      <div class="mnemonic-char">${m.char}</div>
      <b>${m.title}</b>
      <span>${m.text}</span>
    </div>`).join('');
}
function markSelected(node, groupSelector) {
  const group = node.closest(groupSelector);
  if (!group) return;
  $$('.opt', group).forEach(o => { o.classList.remove('is-selected'); o.setAttribute('aria-pressed', 'false'); });
  node.classList.add('is-selected');
  node.setAttribute('aria-pressed', 'true');
}

/* 选项文字：兼容 text / label 两种字段，附带可选说明 */
function optionLabelHtml(o) {
  const main = o.text != null ? o.text : (o.label || '');
  const sub = o.sub ? `<span class="opt-sub">${esc(o.sub)}</span>` : '';
  return `${esc(main)}${sub}`;
}
/* 渲染一组选项（选中态） */
function optionsHtml(options, act, dataAttr) {
  return options.map((o, i) => `<button class="opt" data-act="${act}" data-${dataAttr}="${i}" aria-pressed="false">
    <span class="key">${'ABCDE'[i]}</span><span class="opt-text">${optionLabelHtml(o)}</span><span class="tick">✓</span>
  </button>`).join('');
}
/* 渲染提交后的选项回顾：标出你的选择与正确答案 */
function optionsReviewHtml(options, pickedIdx, isCorrectFn) {
  return options.map((o, i) => {
    const picked = i === pickedIdx;
    const correct = isCorrectFn(o, i);
    let cls = 'opt is-disabled';
    let mark = '';
    if (picked && correct) { cls += ' is-correct'; mark = '<span class="opt-mark ok">✓ 你选对了</span>'; }
    else if (picked && !correct) { cls += ' is-wrong'; mark = '<span class="opt-mark bad">✗ 这是你的选择</span>'; }
    else if (correct) { cls += ' is-correct is-show'; mark = '<span class="opt-mark ok">✓ 正确答案</span>'; }
    return `<button class="${cls}" disabled><span class="key">${'ABCDE'[i]}</span><span class="opt-text">${optionLabelHtml(o)}${mark}</span></button>`;
  }).join('');
}

/* ============================================================
   首页 / 关卡地图
   ============================================================ */
function renderStart() {
  l1 = l2 = l3 = l4 = null;
  updateHud();
  const doneCount = LEVEL_ORDER.filter(k => state.completed[k]).length;
  setProgress('侦探训练营', state.done ? '全部完成' : `已完成 ${doneCount} / 4 关`, overallProgress());

  const total = totalScore();
  const mapCards = LEVEL_ORDER.map((k, i) => {
    const meta = LEVEL_META[k];
    const num = i + 1;
    const isDone = state.completed[k];
    const isActive = !state.done && !isDone && num === state.unlocked;
    const isLocked = !isDone && num > state.unlocked;
    let statusBadge, action;
    if (isDone) {
      statusBadge = `<span class="lv-badge lv-done">已通关</span>`;
      action = `<button class="btn btn-mini" data-act="review-level" data-level="${num}">复习（不计分）</button>`;
    } else if (isActive) {
      statusBadge = `<span class="lv-badge lv-active">进行中</span>`;
      action = `<button class="btn btn-primary" data-act="go-level" data-level="${num}">开始第 ${num} 关 <span class="arrow">→</span></button>`;
    } else {
      statusBadge = `<span class="lv-badge lv-lock">🔒 未解锁</span>`;
      action = `<button class="btn btn-ghost" disabled>完成第 ${num - 1} 关后解锁</button>`;
    }
    return `<div class="lv-card ${isActive ? 'is-active' : ''} ${isLocked ? 'is-locked' : ''}">
      <div class="lv-head">
        <span class="lv-icon">${meta.icon}</span>
        <span class="lv-num">第 ${num} 关</span>
        ${statusBadge}
      </div>
      <h3>${esc(meta.name)}</h3>
      <p class="muted small">${esc(meta.desc)}</p>
      <div class="lv-foot">
        <span class="lv-max">满分 ${meta.max} 分${isDone ? ` · 得分 <b>${state.scores[k]}</b>` : ''}</span>
        ${action}
      </div>
    </div>`;
  }).join('');

  const heroEyebrow = state.done ? '本轮游戏已完成' : '信息侦探训练营';
  const heroTitle = state.done ? '本轮调查结束，来看看你的成绩单' : '真假消息侦探社';
  const heroLead = state.done
    ? '你已经走完四关。下面这张成绩单，会告诉你这一趟的收获和下次可以做得更好的地方。'
    : '班群里又出现“紧急消息”了。别急着转发——当一次侦探，用四关练出识别真假消息的本领。';

  const typeFallback = { l1: '真假判断', l2: '线索调查', l3: '信息对比', l4: '谣言危机' };
  const roundList = LEVEL_ORDER.map((k, i) => {
    const c = getCase(k);
    return `<div class="round-item">
      <span class="round-no">${i + 1}</span>
      <span class="round-body">
        <b>${esc(c.headline || c.title)}</b>
        <span>${esc(c.type || typeFallback[k])}</span>
      </span>
    </div>`;
  }).join('');

  show(`<section class="screen">
    <div class="hero">
      <div style="position:relative">
        ${MASCOT}
        <span class="sparkle" style="left:4%;top:8%">✨</span>
        <span class="sparkle" style="right:2%;bottom:16%;animation-delay:1.1s">🔍</span>
      </div>
      <div>
        <span class="eyebrow">${heroEyebrow}</span>
        <h1>${heroTitle}</h1>
        <p class="lead">${heroLead}</p>
        <div class="tag-row">
          <span class="tag">🎯 四关闯关</span>
          <span class="tag tag-purple">💯 满分 100</span>
          <span class="tag tag-ghost">🎖 五档称号</span>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="start-stats">
        <div class="stat"><span>当前总分</span><b>${total}</b><small>/ 100</small></div>
        <div class="stat"><span>当前称号</span><b>${esc(rankOf(total).name)}</b></div>
        <div class="stat"><span>通关进度</span><b>${doneCount}</b><small>/ 4</small></div>
      </div>
      <div class="btn-row">
        ${state.done
          ? `<button class="btn btn-primary" data-act="go-settlement">查看最终结算 <span class="arrow">→</span></button>`
          : `<button class="btn btn-primary" data-act="continue">继续游戏 · 第 ${state.unlocked} 关 <span class="arrow">→</span></button>`}
        <button class="btn btn-ghost" data-act="restart-all">重新开始</button>
      </div>
    </div>

    <h2 class="map-title">关卡地图</h2>
    <div class="level-map">${mapCards}</div>

    <div class="round-card">
      <div class="round-head">
        <span class="tag">本轮随机案例</span>
        <span class="small">每次重新开始，四关都会换成新的案例</span>
      </div>
      <div class="round-list">${roundList}</div>
    </div>

    <div class="note-card">
      <span class="icon">🛡️</span>
      <span>所有案例均为虚构教学情境，仅用于信息辨别训练，不对应任何真实学校、人物或事件。游戏不需要登录，也不会收集学生个人信息。第一次提交后会立即显示正确答案与解析，每题只记一次分。</span>
    </div>
  </section>`);
}

/* ============================================================
   第一关 · 真假消息判断（满分 20）
   ============================================================ */
/* 第一关案例来自 L1_CASES，按本轮随机抽取的结果使用 */
function startLevel1(review) {
  const data = getCase('l1');
  l1 = {
    review: !!review,
    data,
    judgePick: null,
    judgeOpts: shuffle(Object.keys(JUDGE_META).map(k => ({ key: k, ...JUDGE_META[k] }))),
    basisPick: null,
    basisOpts: shuffle(data.basis.map(o => ({ ...o })))
  };
  if (!review) recordAnswer('l1:case', { id: data.id });
  l2 = l3 = l4 = null;
  renderL1Judge();
}
function renderL1Judge() {
  setProgress('第一关 · 真假消息判断', '第 1 题 / 共 2 题', 12);
  const done = answered('l1:judge');
  show(`<section class="screen">
    ${steps(['判断真假', '说出依据'], 0)}
    <div class="card">
      <div class="card-head">
        <span class="tag">第一关 · 任务一</span>
        <span class="case-stamp">虚构模拟案例</span>
      </div>
      <h2>${esc(l1.data.question)}</h2>
      <p class="muted">${esc(l1.data.intro)}</p>
      ${phoneHtml(l1.data.chat)}
      <div class="q-block">
        <h3>你判断这条消息属于——</h3>
        <p class="q-sub">不用怕选错：先做出判断，再看解析。</p>
        <div class="options" id="l1Judge">${done ? optionsReviewHtml(l1.judgeOpts, l1.judgePick, o => o.key === l1.data.judge.correct) : optionsHtml(l1.judgeOpts, 'l1-judge-pick', 'idx')}</div>
        ${done ? '' : `<button class="btn btn-primary btn-wide" id="l1JudgeSubmit" data-act="l1-judge-submit" disabled>提交我的判断</button>`}
        <p class="hint" id="l1JudgeHint">${done ? '已作答，本题不再重复计分。' : '选一个最贴近你想法的选项。'}</p>
      </div>
      ${done ? `<div class="card-foot"><button class="btn btn-primary" data-act="l1-to-basis">下一题：选择判断依据 <span class="arrow">→</span></button></div>` : ''}
    </div>
  </section>`);
}
function renderL1JudgeFeedback() {
  const rec = state.record['l1:judge'];
  const ok = rec && rec.correct;
  const picked = l1.judgeOpts[l1.judgePick];
  setProgress('第一关 · 真假消息判断', '第 1 题解析', 25);
  show(`<section class="screen">
    ${steps(['判断真假', '说出依据'], 0)}
    <div class="card">
      <div class="card-head"><span class="tag">即时反馈</span><span class="case-stamp">虚构模拟案例</span></div>
      <h2>${ok ? '判断准确！' : '判断可以再校准一下'}</h2>
      <div class="result-row">
        <span class="pill-result ${ok ? 'pill-ok' : 'pill-miss'}">${ok ? '✅' : '🤔'} 你选：${esc(picked.label)}</span>
        <span class="pill-result pill-ok">✅ 正确判断：${esc(JUDGE_META[l1.data.judge.correct].label)}</span>
      </div>
      <div class="feedback ${ok ? 'fb-ok' : 'fb-warn'}">
        <h4>为什么？</h4>
        <p>${esc(l1.data.judge.insight)}</p>
      </div>
      <div class="card-foot">
        <button class="btn btn-primary" data-act="l1-to-basis">下一题：选择判断依据 <span class="arrow">→</span></button>
      </div>
    </div>
  </section>`);
}
function renderL1Basis() {
  setProgress('第一关 · 真假消息判断', '第 2 题 / 共 2 题', 50);
  const done = answered('l1:basis');
  show(`<section class="screen">
    ${steps(['判断真假', '说出依据'], 1)}
    <div class="card">
      <div class="card-head"><span class="tag">第一关 · 任务二</span><span class="case-stamp">虚构模拟案例</span></div>
      <h2>你做出这个判断，最主要的依据是什么？</h2>
      <p class="muted">真正的侦探不只给结论，还能说清“凭什么”。</p>
      <div class="options" id="l1Basis">${done ? optionsReviewHtml(l1.basisOpts, l1.basisPick, o => o.correct) : optionsHtml(l1.basisOpts, 'l1-basis-pick', 'idx')}</div>
      ${done ? '' : `<button class="btn btn-primary btn-wide" id="l1BasisSubmit" data-act="l1-basis-submit" disabled>提交我的依据</button>`}
      <p class="hint">${done ? '已作答，本题不再重复计分。' : '选一个最能支撑你判断的理由。'}</p>
      ${done ? `<div class="card-foot"><button class="btn btn-primary" data-act="l1-finish">完成第一关 <span class="arrow">→</span></button></div>` : ''}
    </div>
  </section>`);
}
function renderL1BasisFeedback() {
  const rec = state.record['l1:basis'];
  const ok = rec && rec.correct;
  const picked = l1.basisOpts[l1.basisPick];
  const correctOpt = l1.basisOpts.find(o => o.correct);
  setProgress('第一关 · 真假消息判断', '第 2 题解析', 75);
  show(`<section class="screen">
    ${steps(['判断真假', '说出依据'], 1)}
    <div class="card">
      <div class="card-head"><span class="tag">即时反馈</span><span class="case-stamp">虚构模拟案例</span></div>
      <h2>${ok ? '依据找得很准！' : '依据可以再换一个'}</h2>
      <div class="feedback ${ok ? 'fb-ok' : 'fb-warn'}">
        <h4>${ok ? '✅ ' : '🤔 '}你的选择：${esc(picked.text)}</h4>
        <p>${esc(picked.note)}</p>
        ${ok ? '' : `<p><strong>更可靠的依据：</strong>${esc(correctOpt.text)}<br>${esc(correctOpt.note)}</p>`}
      </div>
      <div class="answer-line"><span class="mark">💡</span><span>${esc(l1.data.method)}</span></div>
      <div class="divider"></div>
      <h3>记住这四个字，消息再急也不怕</h3>
      <div class="mnemonic">${mnemonicCards()}</div>
      <div class="card-foot">
        <button class="btn btn-primary" data-act="l1-finish">完成第一关 <span class="arrow">→</span></button>
      </div>
    </div>
  </section>`);
}
function renderL1Complete() {
  const score = levelScore('l1');
  const max = LEVEL_META.l1.max;
  setProgress('第一关 · 真假消息判断', '第一关完成', 100);
  show(`<section class="screen">
    <div class="card complete-hero">
      <span class="eyebrow">${l1 && l1.review ? '复习完成' : '第一关通关'}</span>
      <div class="badge-medal"><div class="medal-inner"><span class="medal-icon">🔍</span><span class="medal-name">${l1 && l1.review ? '复习' : '过关'}</span></div></div>
      <h2>第一关完成！</h2>
      <p class="lead">你学会了：判断真假不只靠感觉，还要说出依据。</p>
      <div class="reward-row">
        <span class="reward">📊 本关得分 <b>${score} / ${max}</b></span>
        <span class="reward">🏆 当前总分 <b>${totalScore()}</b></span>
      </div>
      <div class="card-foot" style="justify-content:center;margin-top:18px">
        ${l1 && l1.review
          ? `<button class="btn btn-primary" data-act="home">回到关卡地图</button>`
          : `<button class="btn btn-primary" data-act="go-level" data-level="2">进入第二关 · 寻找隐藏线索 <span class="arrow">→</span></button>
             <button class="btn btn-ghost" data-act="home">回到地图</button>`}
      </div>
    </div>
  </section>`);
  if (!(l1 && l1.review)) confetti(50);
}

/* ============================================================
   第二关 · 寻找隐藏线索（满分 25）
   ============================================================ */
function pickL2Clues(d) {
  const map = {}; d.clues.forEach(c => { map[c.id] = c; });
  const ids = ['source', map.time ? 'time' : 'photo', 'proof'].filter(id => map[id]);
  return ids.map(id => map[id]);
}
function startLevel2(review) {
  const data = getCase('l2');
  l2 = { review: !!review, data, clues: pickL2Clues(data), opened: new Set(), judgePick: null, judgeOpts: shuffle(Object.keys(JUDGE_META).map(k => ({ key: k, ...JUDGE_META[k] }))) };
  if (!review) recordAnswer('l2:case', { id: data.id });
  l1 = l3 = l4 = null;
  renderL2Story();
}
function renderL2Story() {
  const d = l2.data;
  setProgress('第二关 · 寻找隐藏线索', '阅读事件', 8);
  show(`<section class="screen">
    ${steps(['找线索', '做判断'], -1)}
    <div class="card">
      <div class="card-head"><span class="tag tag-purple">第二关 · 线索调查</span><span class="case-stamp">虚构情境</span></div>
      <h2>${esc(d.headline)}</h2>
      <div class="brief"><span class="brief-label">事件背景</span>${esc(d.background)}</div>
      ${phoneHtml(d.chat)}
      <div class="clue-counter" style="margin-top:14px">
        <span class="counter-pill">本关满分 ${LEVEL_META.l2.max} 分</span>
        <span class="small">先点开 3 条线索（来源 / 时间 / 证据），再做最终判断。</span>
      </div>
      <div class="card-foot">
        <button class="btn btn-primary" data-act="l2-begin">开始调查线索 <span class="arrow">→</span></button>
        <button class="btn btn-mini" data-act="home">返回地图</button>
      </div>
    </div>
  </section>`);
}
function renderL2Clues() {
  const d = l2.data;
  const total = l2.clues.length;
  const opened = l2.opened.size;
  setProgress('第二关 · 寻找隐藏线索', `线索 ${opened} / ${total}`, 8 + opened / total * 45);
  show(`<section class="screen">
    ${steps(['找线索', '做判断'], 0)}
    <div class="card">
      <div class="card-head"><span class="tag">任务 · 寻找线索</span><span class="case-stamp">${esc(d.type)}</span></div>
      <h2>点开 3 条线索，找出破绽</h2>
      <p class="muted">线索涉及信息来源、发布时间和相关证据。全部看完，再进入最终判断。</p>
      <div class="clues">
        ${l2.clues.map(c => clueCardHtml(c, l2.opened.has(c.id), 'l2-clue')).join('')}
      </div>
      <div class="clue-counter">
        <span class="counter-pill">已查看 <b id="clueCount">${opened}</b> / ${total} 条线索</span>
        <span class="small" id="clueHint">${opened === total ? '线索全部到手，可以做判断了。' : `还有 ${total - opened} 条线索没看。`}</span>
      </div>
      <div class="card-foot">
        <button class="btn btn-primary" data-act="l2-to-judge" id="toJudgeBtn" ${opened === total ? '' : 'disabled'}>线索齐了，去做判断 <span class="arrow">→</span></button>
        <button class="btn btn-mini" data-act="home">返回地图</button>
      </div>
    </div>
  </section>`);
}
function renderL2Judge() {
  const d = l2.data;
  setProgress('第二关 · 寻找隐藏线索', '最终判断', 75);
  const done = answered('l2:judge');
  show(`<section class="screen">
    ${steps(['找线索', '做判断'], 1)}
    <div class="card">
      <div class="card-head"><span class="tag">任务 · 最终判断</span><span class="case-stamp">${esc(d.type)}</span></div>
      <h2>综合你找到的线索，这条消息属于——</h2>
      <p class="muted">你已经查了来源、时间和证据。选一个最贴近证据的判断。</p>
      <div class="options" id="l2Judge">${done ? optionsReviewHtml(l2.judgeOpts, l2.judgePick, o => o.key === d.judge.correct) : optionsHtml(l2.judgeOpts, 'l2-judge-pick', 'idx')}</div>
      ${done ? '' : `<button class="btn btn-primary btn-wide" id="l2JudgeSubmit" data-act="l2-judge-submit" disabled>提交我的判断</button>`}
      <p class="hint">${done ? '已作答，本题不再重复计分。' : '先选择一种判断。'}</p>
      ${done ? `<div class="card-foot"><button class="btn btn-primary" data-act="l2-finish">完成第二关 <span class="arrow">→</span></button></div>` : ''}
    </div>
  </section>`);
}
function renderL2JudgeFeedback() {
  const d = l2.data;
  const rec = state.record['l2:judge'];
  const ok = rec && rec.correct;
  const picked = l2.judgeOpts[l2.judgePick];
  setProgress('第二关 · 寻找隐藏线索', '判断解析', 88);
  show(`<section class="screen">
    ${steps(['找线索', '做判断'], 1)}
    <div class="card">
      <div class="card-head"><span class="tag">即时反馈</span><span class="case-stamp">${esc(d.type)}</span></div>
      <h2>${ok ? '判断准确！证据链对上了' : '判断可以再校准一下'}</h2>
      <div class="result-row">
        <span class="pill-result ${ok ? 'pill-ok' : 'pill-miss'}">${ok ? '✅' : '🤔'} 你的判断：${esc(picked.label)}</span>
        ${ok ? '' : `<span class="pill-result pill-ok">✅ 更贴近证据：${esc(JUDGE_META[d.judge.correct].label)}</span>`}
      </div>
      <div class="feedback ${ok ? 'fb-ok' : 'fb-warn'}">
        <h4>为什么是这个判断？</h4>
        <p>${esc(d.judge.insight)}</p>
      </div>
      <div class="answer-line"><span class="mark">💡</span><span>${esc(d.lesson)}</span></div>
      <div class="card-foot">
        <button class="btn btn-primary" data-act="l2-finish">完成第二关 <span class="arrow">→</span></button>
      </div>
    </div>
  </section>`);
  if (ok) confetti(20);
}
function renderL2Complete() {
  const score = levelScore('l2');
  const max = LEVEL_META.l2.max;
  setProgress('第二关 · 寻找隐藏线索', '第二关完成', 100);
  show(`<section class="screen">
    <div class="card complete-hero">
      <span class="eyebrow">${l2 && l2.review ? '复习完成' : '第二关通关'}</span>
      <div class="badge-medal"><div class="medal-inner"><span class="medal-icon">🧩</span><span class="medal-name">${l2 && l2.review ? '复习' : '过关'}</span></div></div>
      <h2>第二关完成！</h2>
      <p class="lead">你学会了：不凭感觉下结论，主动去找来源、时间和证据。</p>
      <div class="reward-row">
        <span class="reward">📊 本关得分 <b>${score} / ${max}</b></span>
        <span class="reward">🏆 当前总分 <b>${totalScore()}</b></span>
      </div>
      <div class="card-foot" style="justify-content:center;margin-top:18px">
        ${l2 && l2.review
          ? `<button class="btn btn-primary" data-act="home">回到关卡地图</button>`
          : `<button class="btn btn-primary" data-act="go-level" data-level="3">进入第三关 · 真假信息大对比 <span class="arrow">→</span></button>
             <button class="btn btn-ghost" data-act="home">回到地图</button>`}
      </div>
    </div>
  </section>`);
  if (!(l2 && l2.review)) confetti(50);
}

/* ============================================================
   第三关 · 真假信息大对比（满分 25）
   ============================================================ */
function startLevel3(review) {
  const data = getCase('l3');
  l3 = {
    review: !!review,
    data,
    contradictionPick: null, contradictionOpts: shuffle(data.contradiction.options.map(o => ({ ...o }))),
    omissionPick: null, omissionOpts: shuffle(data.omission.options.map(o => ({ ...o }))),
    classify: { A: null, B: null, C: null }
  };
  if (!review) recordAnswer('l3:case', { id: data.id });
  l1 = l2 = l4 = null;
  renderL3Contradiction();
}
function srcCardsHtml(showClassify) {
  return `<div class="compare-grid">
    ${l3.data.sources.map(s => `
      <div class="src-card">
        <div class="src-head">
          <span class="src-key">${s.key}</span>
          <span class="src-badge">${esc(s.badge)}</span>
        </div>
        <div class="src-tag">${esc(s.tag)}</div>
        <div class="src-meta">${esc(s.meta)}</div>
        ${s.img ? `<img class="src-img" src="${esc(s.img)}" alt="消息配图" loading="lazy"><div class="media-source">虚构教学案例，仅用于信息辨别训练</div>` : ''}
        <p class="src-text">${esc(s.text)}</p>
        ${showClassify ? `<div class="src-result" data-key="${s.key}"></div>` : ''}
      </div>`).join('')}
  </div>`;
}
function renderL3Contradiction() {
  setProgress('第三关 · 真假信息大对比', '任务 1 / 3 · 找矛盾', 12);
  const done = answered('l3:contradiction');
  show(`<section class="screen">
    ${steps(['找矛盾', '找遗漏', '做分类'], 0)}
    <div class="card">
      <div class="card-head"><span class="tag tag-purple">第三关 · 任务一</span><span class="case-stamp">虚构情境</span></div>
      <h2>${esc(l3.data.title)}</h2>
      <p class="muted">${esc(l3.data.intro)}</p>
      ${srcCardsHtml(false)}
      <div class="q-block">
        <h3>${esc(l3.data.contradiction.question)}</h3>
        <div class="options" id="l3Contradiction">${done ? optionsReviewHtml(l3.contradictionOpts, l3.contradictionPick, o => o.correct) : optionsHtml(l3.contradictionOpts, 'l3-contradiction-pick', 'idx')}</div>
        ${done ? '' : `<button class="btn btn-primary btn-wide" id="l3ContradictionSubmit" data-act="l3-contradiction-submit" disabled>提交</button>`}
      </div>
      ${done ? `<div class="card-foot"><button class="btn btn-primary" data-act="l3-to-omission">下一题：找出遗漏的信息 <span class="arrow">→</span></button></div>` : ''}
    </div>
  </section>`);
}
function renderL3ContradictionFeedback() {
  const rec = state.record['l3:contradiction'];
  const ok = rec && rec.correct;
  const picked = l3.contradictionOpts[l3.contradictionPick];
  setProgress('第三关 · 真假信息大对比', '任务 1 解析', 22);
  show(`<section class="screen">
    ${steps(['找矛盾', '找遗漏', '做分类'], 0)}
    <div class="card">
      <div class="card-head"><span class="tag">即时反馈</span></div>
      <h2>${ok ? '矛盾找对了！' : '再看看哪两条说的正好相反'}</h2>
      ${srcCardsHtml(false)}
      <div class="feedback ${ok ? 'fb-ok' : 'fb-warn'}">
        <h4>${ok ? '✅ ' : '🤔 '}你的选择：${esc(picked.text)}</h4>
        <p>${esc(picked.note)}</p>
      </div>
      <div class="answer-line"><span class="mark">💡</span><span>${esc(l3.data.contradiction.insight)}</span></div>
      <div class="card-foot"><button class="btn btn-primary" data-act="l3-to-omission">下一题：找出遗漏的信息 <span class="arrow">→</span></button></div>
    </div>
  </section>`);
}
function renderL3Omission() {
  setProgress('第三关 · 真假信息大对比', '任务 2 / 3 · 找遗漏', 40);
  const done = answered('l3:omission');
  show(`<section class="screen">
    ${steps(['找矛盾', '找遗漏', '做分类'], 1)}
    <div class="card">
      <div class="card-head"><span class="tag tag-purple">第三关 · 任务二</span><span class="case-stamp">虚构情境</span></div>
      <h2>哪条信息缺了关键内容？</h2>
      ${srcCardsHtml(false)}
      <div class="q-block">
        <h3>${esc(l3.data.omission.question)}</h3>
        <div class="options" id="l3Omission">${done ? optionsReviewHtml(l3.omissionOpts, l3.omissionPick, o => o.correct) : optionsHtml(l3.omissionOpts, 'l3-omission-pick', 'idx')}</div>
        ${done ? '' : `<button class="btn btn-primary btn-wide" id="l3OmissionSubmit" data-act="l3-omission-submit" disabled>提交</button>`}
      </div>
      ${done ? `<div class="card-foot"><button class="btn btn-primary" data-act="l3-to-classify">下一题：给消息分类 <span class="arrow">→</span></button></div>` : ''}
    </div>
  </section>`);
}
function renderL3OmissionFeedback() {
  const rec = state.record['l3:omission'];
  const ok = rec && rec.correct;
  const picked = l3.omissionOpts[l3.omissionPick];
  setProgress('第三关 · 真假信息大对比', '任务 2 解析', 50);
  show(`<section class="screen">
    ${steps(['找矛盾', '找遗漏', '做分类'], 1)}
    <div class="card">
      <div class="card-head"><span class="tag">即时反馈</span></div>
      <h2>${ok ? '找对了！信息不全就无法判断' : '再看看哪条内容被裁掉了'}</h2>
      <div class="feedback ${ok ? 'fb-ok' : 'fb-warn'}">
        <h4>${ok ? '✅ ' : '🤔 '}你的选择：${esc(picked.text)}</h4>
        <p>${esc(picked.note)}</p>
      </div>
      <div class="answer-line"><span class="mark">💡</span><span>${esc(l3.data.omission.insight)}</span></div>
      <div class="card-foot"><button class="btn btn-primary" data-act="l3-to-classify">下一题：给消息分类 <span class="arrow">→</span></button></div>
    </div>
  </section>`);
}
function renderL3Classify() {
  const done = answered('l3:classify');
  setProgress('第三关 · 真假信息大对比', '任务 3 / 3 · 做分类', 72);
  const rows = l3.data.sources.map(s => {
    const picked = done ? (state.record['l3:classify'].picks[s.key]) : l3.classify[s.key];
    return `<div class="classify-row" data-key="${s.key}">
      <div class="classify-msg"><b>消息 ${s.key}</b><span class="muted small">${esc(s.tag)}</span></div>
      <div class="bucket-row">
        ${L3_BUCKETS.map(b => `<button class="bucket ${picked === b.key ? 'is-selected' : ''} ${done ? 'is-locked' : ''}"
          data-act="${done ? '' : 'l3-bucket-pick'}" data-key="${s.key}" data-bucket="${b.key}" ${done ? 'disabled' : ''}
          style="${done ? '' : ''}">
          <span class="bucket-dot" style="background:${b.color}"></span>${esc(b.label)}
        </button>`).join('')}
      </div>
    </div>`;
  }).join('');
  show(`<section class="screen">
    ${steps(['找矛盾', '找遗漏', '做分类'], 2)}
    <div class="card">
      <div class="card-head"><span class="tag tag-purple">第三关 · 任务三</span><span class="case-stamp">虚构情境</span></div>
      <h2>${esc(l3.data.classify.question)}</h2>
      <p class="muted">把三条消息再看一遍，给每条选一个最合适的分类。</p>
      ${srcCardsHtml(false)}
      <div class="classify-box">${rows}</div>
      ${done ? '' : `<button class="btn btn-primary btn-wide" id="l3ClassifySubmit" data-act="l3-classify-submit" disabled>提交分类</button>
        <p class="hint" id="l3ClassifyHint">给三条消息都选好分类后才能提交。</p>`}
      ${done ? `<div class="card-foot"><button class="btn btn-primary" data-act="l3-finish">完成第三关 <span class="arrow">→</span></button></div>` : ''}
    </div>
  </section>`);
  if (done) {
    const rec = state.record['l3:classify'];
    // 标注每条正确/错误
    $$('.classify-row').forEach(row => {
      const key = row.dataset.key;
      const correct = l3.data.sources.find(s => s.key === key).classify;
      const picked = rec.picks[key];
      const buckets = $$('.bucket', row);
      buckets.forEach(btn => {
        const bk = btn.dataset.bucket;
        if (bk === correct) btn.classList.add('is-correct');
        if (bk === picked && picked !== correct) btn.classList.add('is-wrong');
      });
    });
  }
}
function renderL3ClassifyFeedback() {
  const rec = state.record['l3:classify'];
  const correctCount = rec.correctCount;
  setProgress('第三关 · 真假信息大对比', '任务 3 解析', 86);
  const allOk = correctCount === 3;
  show(`<section class="screen">
    ${steps(['找矛盾', '找遗漏', '做分类'], 2)}
    <div class="card">
      <div class="card-head"><span class="tag">即时反馈</span></div>
      <h2>${allOk ? '三条都分对了！' : `分对了 ${correctCount} / 3 条，再看看解析`}</h2>
      <div class="feedback ${allOk ? 'fb-ok' : 'fb-info'}">
        <h4>正确分类</h4>
        <ul class="fade-list">
          ${l3.data.sources.map(s => `<li><b>消息 ${s.key}</b> → ${esc(L3_BUCKETS.find(b => b.key === s.classify).label)}：${esc(s.tag)}</li>`).join('')}
        </ul>
      </div>
      <div class="answer-line"><span class="mark">💡</span><span>${esc(l3.data.classify.insight)}</span></div>
      <div class="card-foot"><button class="btn btn-primary" data-act="l3-finish">完成第三关 <span class="arrow">→</span></button></div>
    </div>
  </section>`);
  if (allOk) confetti(24);
}
function renderL3Complete() {
  const score = levelScore('l3');
  const max = LEVEL_META.l3.max;
  setProgress('第三关 · 真假信息大对比', '第三关完成', 100);
  show(`<section class="screen">
    <div class="card complete-hero">
      <span class="eyebrow">${l3 && l3.review ? '复习完成' : '第三关通关'}</span>
      <div class="badge-medal"><div class="medal-inner"><span class="medal-icon">⚖️</span><span class="medal-name">${l3 && l3.review ? '复习' : '过关'}</span></div></div>
      <h2>第三关完成！</h2>
      <p class="lead">你学会了：多条消息放在一起比，找矛盾、找遗漏、再分类。</p>
      <div class="reward-row">
        <span class="reward">📊 本关得分 <b>${score} / ${max}</b></span>
        <span class="reward">🏆 当前总分 <b>${totalScore()}</b></span>
      </div>
      <div class="card-foot" style="justify-content:center;margin-top:18px">
        ${l3 && l3.review
          ? `<button class="btn btn-primary" data-act="home">回到关卡地图</button>`
          : `<button class="btn btn-primary" data-act="go-level" data-level="4">进入第四关 · 网络谣言危机 <span class="arrow">→</span></button>
             <button class="btn btn-ghost" data-act="home">回到地图</button>`}
      </div>
    </div>
  </section>`);
  if (!(l3 && l3.review)) confetti(50);
}

/* ============================================================
   第四关 · 网络谣言危机（满分 30）
   ============================================================ */
function startLevel4(review) {
  const data = getCase('l4');
  l4 = { review: !!review, data, step: 0, picks: { verify: null, correct: null, responsibility: new Set() } };
  if (!review) recordAnswer('l4:case', { id: data.id });
  l1 = l2 = l3 = null;
  renderL4Story();
}
function renderL4Story() {
  setProgress('第四关 · 网络谣言危机', '事件导入', 6);
  show(`<section class="screen">
    ${steps(['如何核实', '如何纠正', '谁该负责'], -1)}
    <div class="card">
      <div class="card-head"><span class="tag tag-purple">第四关 · 情境模拟</span><span class="case-stamp">虚构事件</span></div>
      <h2>🚨 ${esc(l4.data.title)}</h2>
      <div class="crisis-stage">${esc(l4.data.stage)}</div>
      <div class="brief crisis-brief"><span class="brief-label">事件经过</span>${esc(l4.data.story)}</div>
      ${l4.data.media ? mediaCardHtml(l4.data.media) : ''}
      <div class="clue-counter" style="margin-top:14px">
        <span class="counter-pill">本关满分 ${LEVEL_META.l4.max} 分</span>
        <span class="small">你要依次决定：怎么核实、怎么纠正、谁该负责。</span>
      </div>
      <div class="card-foot">
        <button class="btn btn-primary" data-act="l4-begin">开始应对 <span class="arrow">→</span></button>
        <button class="btn btn-mini" data-act="home">返回地图</button>
      </div>
    </div>
  </section>`);
}
function renderL4Decision() {
  const idx = l4.step;
  const d = l4.data.decisions[idx];
  const done = answered('l4:' + d.id);
  const stepLabels = ['如何核实', '如何纠正', '谁该负责'];
  setProgress('第四关 · 网络谣言危机', `决策 ${idx + 1} / 3 · ${stepLabels[idx]}`, 12 + idx * 28);

  let body;
  if (d.type === 'multi') {
    const picked = done ? new Set(state.record['l4:' + d.id].picks) : l4.picks.responsibility;
    const chips = d.options.map((o, i) => {
      const sel = picked.has(i);
      let cls = 'chip' + (sel ? ' is-selected' : '');
      let extra = '';
      if (done) {
        if (o.correct) cls += ' is-correct';
        if (sel && !o.correct) cls += ' is-wrong';
        if (o.correct) extra = `<span class="chip-tag ok">✓ 应选</span>`;
        else if (sel) extra = `<span class="chip-tag bad">✗ 误选</span>`;
      }
      return `<button class="${cls}" data-act="${done ? '' : 'l4-multi-pick'}" data-idx="${i}" ${done ? 'disabled' : ''}>
        <span class="box">${sel ? '✓' : ''}</span><span>${esc(o.text)}</span>${extra}
      </button>`;
    }).join('');
    body = `<div class="chips">${chips}</div>
      ${done ? '' : `<button class="btn btn-primary btn-wide" id="l4Submit" data-act="l4-submit" disabled>提交我的选择</button>
        <p class="hint" id="l4Hint">至少选一项；选好后提交。</p>`}`;
  } else {
    const picked = done ? state.record['l4:' + d.id].pick : l4.picks[d.id];
    const opts = d.options;
    const html = done
      ? optionsReviewHtml(opts, picked, o => o.value === 'best')
      : optionsHtml(opts, 'l4-pick', 'idx');
    body = `<div class="options" id="l4Options">${html}</div>
      ${done ? '' : `<button class="btn btn-primary btn-wide" id="l4Submit" data-act="l4-submit" disabled>提交我的选择</button>
        <p class="hint">选一个你最可能采取的做法。</p>`}`;
  }

  show(`<section class="screen">
    ${steps(stepLabels, idx)}
    <div class="card">
      <div class="card-head"><span class="tag">决策 ${idx + 1} / 3</span><span class="case-stamp">虚构事件</span></div>
      <h2>${esc(d.title)}</h2>
      <p class="muted">${esc(d.hint)}</p>
      ${body}
      ${done ? `<div class="card-foot"><button class="btn btn-primary" data-act="l4-next">${idx < 2 ? '下一个决策' : '完成第四关'} <span class="arrow">→</span></button></div>` : ''}
    </div>
  </section>`);
}
function renderL4DecisionFeedback() {
  const idx = l4.step;
  const d = l4.data.decisions[idx];
  const rec = state.record['l4:' + d.id];
  const stepLabels = ['如何核实', '如何纠正', '谁该负责'];
  setProgress('第四关 · 网络谣言危机', `决策 ${idx + 1} 解析`, 22 + idx * 28);

  let detail = '';
  if (d.type === 'multi') {
    const correctTexts = d.options.filter(o => o.correct).map(o => `<li>${esc(o.text)}</li>`).join('');
    detail = `<div class="feedback ${rec.exact ? 'fb-ok' : 'fb-info'}">
      <h4>你选了 ${rec.picks.length} 项，得分 ${rec.points}</h4>
      <p>本应承担责任的是：</p><ul class="fade-list">${correctTexts}</ul>
    </div>`;
  } else {
    const opt = d.options[rec.pick];
    detail = `<div class="feedback ${opt.value === 'best' ? 'fb-ok' : opt.value === 'good' ? 'fb-info' : 'fb-warn'}">
      <h4>${opt.value === 'best' ? '🏅 ' : opt.value === 'good' ? '👍 ' : '🤔 '}你的选择：${esc(opt.text)}</h4>
      <p>${esc(opt.feedback)}</p>
    </div>`;
  }

  show(`<section class="screen">
    ${steps(stepLabels, idx)}
    <div class="card">
      <div class="card-head"><span class="tag">决策反馈</span></div>
      <h2>${d.type === 'multi' ? (rec.exact ? '责任判断很全面！' : '责任可以再想想') : (rec.points >= 8 ? '做得好！' : '还可以更负责任一点')}</h2>
      ${detail}
      <div class="answer-line"><span class="mark">💡</span><span>${esc(d.insight)}</span></div>
      <div class="card-foot"><button class="btn btn-primary" data-act="l4-next">${idx < 2 ? '下一个决策' : '完成第四关'} <span class="arrow">→</span></button></div>
    </div>
  </section>`);
  if (d.type !== 'multi' && d.options[rec.pick].value === 'best') confetti(16);
  if (d.type === 'multi' && rec.exact) confetti(16);
}
function renderL4Complete() {
  const score = levelScore('l4');
  const max = LEVEL_META.l4.max;
  setProgress('第四关 · 网络谣言危机', '第四关完成', 100);
  show(`<section class="screen">
    <div class="card complete-hero">
      <span class="eyebrow">${l4 && l4.review ? '复习完成' : '第四关通关'}</span>
      <div class="badge-medal badge-elite"><div class="medal-inner"><span class="medal-icon">🛡️</span><span class="medal-name">${l4 && l4.review ? '复习' : '过关'}</span></div></div>
      <h2>第四关完成！</h2>
      <p class="lead">你走完了整个事件：核实、纠正、明确责任。现在来看看你的最终成绩单。</p>
      <div class="reward-row">
        <span class="reward">📊 本关得分 <b>${score} / ${max}</b></span>
        <span class="reward">🏆 总分 <b>${totalScore()} / 100</b></span>
      </div>
      <div class="card-foot" style="justify-content:center;margin-top:18px">
        ${l4 && l4.review
          ? `<button class="btn btn-primary" data-act="home">回到关卡地图</button>`
          : `<button class="btn btn-primary" data-act="go-settlement">查看最终结算 <span class="arrow">→</span></button>`}
      </div>
    </div>
  </section>`);
  if (!(l4 && l4.review)) confetti(80);
}

/* ============================================================
   最终结算页
   ============================================================ */
function buildReport() {
  const rec = state.record;
  const strengths = [];
  const improvements = [];

  const l1j = rec['l1:judge'];
  const l1b = rec['l1:basis'];
  if (l1j && l1b && l1j.correct && l1b.correct) strengths.push('能准确判断信息真假，并说出可靠的依据');
  else {
    if (!(l1j && l1j.correct)) improvements.push('判断信息真假时，先别凭感觉，把它归入“可信 / 误导 / 证据不足 / 部分真实”再下结论');
    if (!(l1b && l1b.correct)) improvements.push('说依据时，优先用官方证据，而不是“转发多”或“凭直觉”');
  }

  const l2j = rec['l2:judge'];
  if (l2j && l2j.correct) strengths.push('会主动去找来源、时间和证据，再下结论');
  else improvements.push('看到消息别急着判断，先点开线索：来源、时间、证据都查一遍');

  const l3c = rec['l3:classify'];
  if (l3c && l3c.allCorrect) strengths.push('能比较不同来源，找出矛盾和遗漏，再给信息分类');
  else improvements.push('多条信息放一起时，先找“谁和谁矛盾”“哪条信息不全”，再分类');

  const v = rec['l4:verify'];
  const c = rec['l4:correct'];
  if (v && c && v.tier === 'best' && c.tier === 'best') strengths.push('面对谣言，知道先核实、再用证据纠正');
  else {
    if (!(v && v.tier === 'best')) improvements.push('看到“紧急消息”，第一反应应该是核实，而不是转发');
    if (!(c && c.tier === 'best')) improvements.push('纠正谣言要给出证据，不能只说一句“这是假的”');
  }
  if (!strengths.length) strengths.push('你坚持完成了全部四关，已经迈出了成为信息侦探的重要一步');

  const lessons = ['停、看、查、证：看到消息先停一下，看来源，去核实，找证据。'];
  lessons.push(`第一关学到：${getCase('l1').method}`);
  lessons.push(`第二关学到：${getCase('l2').method}`);
  lessons.push(`第三关学到：${getCase('l3').method || '多条信息一起看——先找矛盾，再找遗漏，最后分类。'}`);
  lessons.push(`第四关学到：${getCase('l4').method}`);

  return { strengths, improvements: improvements.length ? improvements : ['这一次四关完成得很扎实，继续保持这份冷静和严谨。'], lessons };
}
function renderSettlement() {
  const total = totalScore();
  const rank = rankOf(total);
  const report = buildReport();
  setProgress('侦探训练营', '最终结算', 100);

  const levelRows = LEVEL_ORDER.map((k, i) => {
    const meta = LEVEL_META[k];
    const s = state.scores[k];
    const pct = Math.round(s / meta.max * 100);
    return `<div class="settle-row">
      <div class="settle-row-head">
        <span><b>第 ${i + 1} 关</b> · ${esc(meta.name)}</span>
        <span><b>${s}</b> / ${meta.max} 分</span>
      </div>
      <div class="settle-bar"><div class="settle-bar-fill" style="width:${pct}%"></div></div>
    </div>`;
  }).join('');

  show(`<section class="screen settlement-screen">
    <div class="card settle-hero" style="--rank-grad:${rank.grad};--rank-accent:${rank.accent}">
      <span class="eyebrow">最终结算 · 本轮成绩单</span>
      <div class="settle-rank-badge" style="background:${rank.grad}">
        <div class="medal-inner"><span class="medal-icon">${rank.medal}</span><span class="medal-name">${esc(rank.name)}</span></div>
      </div>
      <div class="settle-total">
        <span class="settle-total-label">最终总分</span>
        <span class="settle-total-num">${total}<small> / 100</small></span>
      </div>
      <h2>你的称号：${esc(rank.name)}</h2>
      <p class="lead">${esc(rank.blurb)}</p>
    </div>

    <div class="card">
      <div class="card-head"><span class="tag">四关得分明细</span></div>
      <div class="settle-rows">${levelRows}</div>
    </div>

    <div class="debrief-grid">
      <div class="debrief-box good">
        <h4>✅ 你做得好的地方</h4>
        <ul>${report.strengths.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
      <div class="debrief-box think">
        <h4>💡 还可以提高的地方</h4>
        <ul>${report.improvements.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
      <div class="debrief-box learn">
        <h4>🧠 本次学到的方法</h4>
        <ul>${report.lessons.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
    </div>

    <div class="card">
      <h3>记住这四个字，受用整个网络世界</h3>
      <div class="mnemonic">${mnemonicCards()}</div>
      <div class="encourage">🌟 ${esc(rank.blurb)}</div>
      <p class="muted" style="text-align:center;margin-top:10px">每一次停下来核实，你都在让网络世界更可信一点。做一个负责任的数字公民，从你开始。</p>
      <div class="card-foot" style="justify-content:center;margin-top:18px">
        <button class="btn btn-primary" data-act="restart-all">重新开始游戏 <span class="arrow">↻</span></button>
      </div>
    </div>
  </section>`);
  confetti(total >= 80 ? 120 : total >= 50 ? 70 : 40);
}

/* ============================================================
   交互事件
   ============================================================ */
const ACTIONS = {
  'home': () => renderStart(),

  'restart-all': () => {
    showModal({
      title: '重新开始整个游戏？',
      text: '积分、关卡进度、称号和答题记录都会清零，重新从第一关开始。这个操作不能撤销。',
      confirmText: '确认重新开始', cancelText: '再想想',
      onConfirm: () => {
        const prev = state.picks;
        try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 忽略 */ }
        state = clone(DEFAULT_STATE);
        state.lastRound = prev;
        state.picks = drawPicks(prev || {});
        saveState();
        l1 = l2 = l3 = l4 = null;
        updateHud();
        renderStart();
        toast('已更换四关案例，开始新一轮调查');
      }
    });
  },

  'continue': () => {
    if (state.done) { renderSettlement(); return; }
    startLevel(state.unlocked, false);
  },
  'go-level': (node) => startLevel(Number(node.dataset.level), false),
  'review-level': (node) => startLevel(Number(node.dataset.level), true),
  'go-settlement': () => renderSettlement(),

  /* ---- 媒体调查 ---- */
  'probe': (node) => {
    node.classList.toggle('is-open');
    const q = $('.probe-q', node);
    if (q) q.textContent = node.classList.contains('is-open') ? '收起' : '点击查看';
  },
  'video-frame': (node) => {
    const card = node.closest('.video-card');
    if (!card) return;
    const img = $('.video-frame', card);
    const stamp = $('.video-stamp', card);
    if (img) {
      img.src = node.dataset.src || img.src;
      img.style.objectPosition = node.dataset.focus || '50% 50%';
      img.style.transform = `scale(${Number(node.dataset.zoom) || 1})`;
    }
    if (stamp) {
      const total = (stamp.textContent.split('/')[1] || '').trim();
      stamp.textContent = `${node.dataset.at || ''} / ${total}`;
    }
    $$('.vframe', card).forEach(b => b.classList.remove('is-active'));
    node.classList.add('is-active');
  },

  /* ---- 第一关 ---- */
  'l1-judge-pick': (node) => {
    if (!l1) return;
    l1.judgePick = Number(node.dataset.idx);
    markSelected(node, '#l1Judge');
    const btn = $('#l1JudgeSubmit'); if (btn) btn.disabled = false;
  },
  'l1-judge-submit': () => {
    if (!l1 || l1.judgePick == null) return;
    const picked = l1.judgeOpts[l1.judgePick];
    const correct = picked.key === l1.data.judge.correct;
    if (recordAnswer('l1:judge', { correct, pick: l1.judgePick, key: picked.key })) {
      const pts = correct ? 12 : 3;
      addPoints('l1', pts, correct ? '判断准确 +12' : '做出判断 +3');
    }
    renderL1JudgeFeedback();
  },
  'l1-to-basis': () => { if (l1) renderL1Basis(); },
  'l1-basis-pick': (node) => {
    if (!l1) return;
    l1.basisPick = Number(node.dataset.idx);
    markSelected(node, '#l1Basis');
    const btn = $('#l1BasisSubmit'); if (btn) btn.disabled = false;
  },
  'l1-basis-submit': () => {
    if (!l1 || l1.basisPick == null) return;
    const picked = l1.basisOpts[l1.basisPick];
    const correct = !!picked.correct;
    if (recordAnswer('l1:basis', { correct, pick: l1.basisPick })) {
      const pts = correct ? 8 : 2;
      addPoints('l1', pts, correct ? '依据准确 +8' : '认真思考 +2');
    }
    renderL1BasisFeedback();
  },
  'l1-finish': () => {
    if (!l1) return;
    if (!l1.review) finishLevel('l1');
    renderL1Complete();
  },

  /* ---- 第二关 ---- */
  'l2-begin': () => { if (l2) renderL2Clues(); },
  'l2-clue': (node) => {
    if (!l2) return;
    const id = node.dataset.id;
    if (l2.opened.has(id)) return;
    l2.opened.add(id);
    node.classList.add('is-open');
    node.setAttribute('aria-expanded', 'true');
    if (!l2.review && recordAnswer('l2:clue:' + id, { opened: true })) {
      addPoints('l2', 4, '发现线索 +4');
      floatPoint(node, '+4');
    }
    const countEl = $('#clueCount');
    if (countEl) countEl.textContent = l2.opened.size;
    const total = l2.clues.length;
    if (l2.opened.size === total) {
      const hint = $('#clueHint'); if (hint) hint.textContent = '线索全部到手，可以做判断了。';
      const btn = $('#toJudgeBtn'); if (btn) btn.disabled = false;
      if (!l2.review && recordAnswer('l2:bonus', { bonus: true })) addPoints('l2', 3, '线索全部看完 +3');
      confetti(14);
    } else {
      const hint = $('#clueHint'); if (hint) hint.textContent = `还有 ${total - l2.opened.size} 条线索没看。`;
    }
  },
  'l2-to-judge': () => {
    if (!l2 || l2.opened.size < l2.clues.length) return;
    if (!l2.review) recordAnswer('l2:caseId', { id: l2.data.id }); // 记录所用案例
    renderL2Judge();
  },
  'l2-judge-pick': (node) => {
    if (!l2) return;
    l2.judgePick = Number(node.dataset.idx);
    markSelected(node, '#l2Judge');
    const btn = $('#l2JudgeSubmit'); if (btn) btn.disabled = false;
  },
  'l2-judge-submit': () => {
    if (!l2 || l2.judgePick == null) return;
    const picked = l2.judgeOpts[l2.judgePick];
    const correct = picked.key === l2.data.judge.correct;
    if (recordAnswer('l2:judge', { correct, pick: l2.judgePick, key: picked.key })) {
      const pts = correct ? 10 : 3;
      addPoints('l2', pts, correct ? '判断准确 +10' : '认真判断 +3');
    }
    renderL2JudgeFeedback();
  },
  'l2-finish': () => {
    if (!l2) return;
    if (!l2.review) finishLevel('l2');
    renderL2Complete();
  },

  /* ---- 第三关 ---- */
  'l3-contradiction-pick': (node) => {
    if (!l3) return;
    l3.contradictionPick = Number(node.dataset.idx);
    markSelected(node, '#l3Contradiction');
    const btn = $('#l3ContradictionSubmit'); if (btn) btn.disabled = false;
  },
  'l3-contradiction-submit': () => {
    if (!l3 || l3.contradictionPick == null) return;
    const picked = l3.contradictionOpts[l3.contradictionPick];
    const correct = !!picked.correct;
    if (recordAnswer('l3:contradiction', { correct, pick: l3.contradictionPick })) {
      const pts = correct ? 8 : 2;
      addPoints('l3', pts, correct ? '找对矛盾 +8' : '认真比较 +2');
    }
    renderL3ContradictionFeedback();
  },
  'l3-to-omission': () => { if (l3) renderL3Omission(); },
  'l3-omission-pick': (node) => {
    if (!l3) return;
    l3.omissionPick = Number(node.dataset.idx);
    markSelected(node, '#l3Omission');
    const btn = $('#l3OmissionSubmit'); if (btn) btn.disabled = false;
  },
  'l3-omission-submit': () => {
    if (!l3 || l3.omissionPick == null) return;
    const picked = l3.omissionOpts[l3.omissionPick];
    const correct = !!picked.correct;
    if (recordAnswer('l3:omission', { correct, pick: l3.omissionPick })) {
      const pts = correct ? 8 : 2;
      addPoints('l3', pts, correct ? '找对遗漏 +8' : '认真比较 +2');
    }
    renderL3OmissionFeedback();
  },
  'l3-to-classify': () => { if (l3) renderL3Classify(); },
  'l3-bucket-pick': (node) => {
    if (!l3) return;
    const key = node.dataset.key;
    const bucket = node.dataset.bucket;
    l3.classify[key] = bucket;
    const row = node.closest('.classify-row');
    $$('.bucket', row).forEach(b => b.classList.remove('is-selected'));
    node.classList.add('is-selected');
    const allPicked = l3.data.sources.every(s => l3.classify[s.key] != null);
    const btn = $('#l3ClassifySubmit'); if (btn) btn.disabled = !allPicked;
    const hint = $('#l3ClassifyHint'); if (hint) hint.textContent = allPicked ? '三条都分好了，可以提交。' : '给三条消息都选好分类后才能提交。';
  },
  'l3-classify-submit': () => {
    if (!l3) return;
    const picks = {}; let correctCount = 0;
    l3.data.sources.forEach(s => { picks[s.key] = l3.classify[s.key]; if (picks[s.key] === s.classify) correctCount++; });
    const allCorrect = correctCount === 3;
    const pts = allCorrect ? 9 : (correctCount === 2 ? 5 : 2);
    if (recordAnswer('l3:classify', { picks, correctCount, allCorrect })) {
      addPoints('l3', pts, allCorrect ? '全部分类正确 +9' : `分对 ${correctCount} 条 +${pts}`);
    }
    renderL3ClassifyFeedback();
  },
  'l3-finish': () => {
    if (!l3) return;
    if (!l3.review) finishLevel('l3');
    renderL3Complete();
  },

  /* ---- 第四关 ---- */
  'l4-begin': () => { if (l4) { l4.step = 0; renderL4Decision(); } },
  'l4-pick': (node) => {
    if (!l4) return;
    const idx = l4.step;
    const d = l4.data.decisions[idx];
    l4.picks[d.id] = Number(node.dataset.idx);
    markSelected(node, '#l4Options');
    const btn = $('#l4Submit'); if (btn) btn.disabled = false;
  },
  'l4-multi-pick': (node) => {
    if (!l4) return;
    const i = Number(node.dataset.idx);
    if (l4.picks.responsibility.has(i)) l4.picks.responsibility.delete(i);
    else l4.picks.responsibility.add(i);
    node.classList.toggle('is-selected');
    const btn = $('#l4Submit'); if (btn) btn.disabled = l4.picks.responsibility.size === 0;
    const hint = $('#l4Hint'); if (hint) hint.textContent = `已选 ${l4.picks.responsibility.size} 项`;
  },
  'l4-submit': () => {
    if (!l4) return;
    const d = l4.data.decisions[l4.step];
    let payload;
    if (d.type === 'multi') {
      if (l4.picks.responsibility.size === 0) return;
      const correctSet = new Set(d.options.map((o, i) => o.correct ? i : -1).filter(i => i >= 0));
      const picked = Array.from(l4.picks.responsibility);
      const hasWrong = picked.some(i => !correctSet.has(i));
      const allCorrect = picked.length > 0 && picked.every(i => correctSet.has(i)) && correctSet.size === picked.length;
      let pts, exact;
      if (allCorrect) { pts = d.exactScore; exact = true; }
      else if (!hasWrong) { pts = d.partialScore; exact = false; }
      else { pts = d.wrongScore; exact = false; }
      payload = { picks: picked, exact, points: pts };
      if (recordAnswer('l4:' + d.id, payload)) addPoints('l4', pts, exact ? '责任判断全面 +' + pts : '做出责任判断 +' + pts);
    } else {
      if (l4.picks[d.id] == null) return;
      const opt = d.options[l4.picks[d.id]];
      payload = { pick: l4.picks[d.id], tier: opt.value, points: opt.score };
      if (recordAnswer('l4:' + d.id, payload)) addPoints('l4', opt.score, opt.value === 'best' ? '做得好 +' + opt.score : '做出选择 +' + opt.score);
    }
    renderL4DecisionFeedback();
  },
  'l4-next': () => {
    if (!l4) return;
    if (l4.step < 2) { l4.step++; renderL4Decision(); }
    else {
      const review = l4.review;
      if (!review) finishLevel('l4');
      if (review) renderL4Complete();
      else renderSettlement();
    }
  }
};

app.addEventListener('click', (e) => {
  const node = e.target.closest('[data-act]');
  if (!node || node.disabled) return;
  const fn = ACTIONS[node.dataset.act];
  if (typeof fn === 'function') { e.preventDefault(); fn(node, e); }
});

const brand = $('.brand');
if (brand) {
  brand.addEventListener('click', () => ACTIONS['home']());
  brand.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ACTIONS['home'](); }
  });
}

function startLevel(n, review) {
  review = !!review;
  if (!review && n > state.unlocked) { toast('先完成前面的关卡，才能解锁'); return; }
  if (n === 1) startLevel1(review);
  else if (n === 2) startLevel2(review);
  else if (n === 3) startLevel3(review);
  else startLevel4(review);
}

/* ---------------- 调试 / 测试钩子（不影响正常游玩） ---------------- */
if (typeof window !== 'undefined') {
  window.__detective = {
    get state() { return state; },
    get sessions() { return { l1, l2, l3, l4 }; },
    get picks() { return state.picks; },
    CASES, JUDGE_META, L3_SCENARIOS, L4_SCENARIOS, L1_CASES, LEVEL_META,
    totalScore, rankOf, drawPicks, getCase,
    reset() {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 忽略 */ }
      const prev = state.picks;
      state = clone(DEFAULT_STATE);
      state.lastRound = prev;
      state.picks = drawPicks(prev || {});
      l1 = l2 = l3 = l4 = null;
      saveState();
      updateHud();
      renderStart();
    }
  };
}

/* ---------------- 启动 ---------------- */
ensurePicks();
updateHud();
renderStart();
