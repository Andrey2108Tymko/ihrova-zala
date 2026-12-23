// Спільний код для всіх ігор: збереження, звук, кнопка «назад».
// Усі дані зберігаються в localStorage під ключами "arcade:<id>".
// Поле `label` — короткий рядок прогресу, його показує меню.
const Store = {
  get(id, def = {}) {
    try {
      const v = JSON.parse(localStorage.getItem('arcade:' + id));
      return Object.assign({}, def, v && typeof v === 'object' ? v : {});
    } catch (e) { return Object.assign({}, def); }
  },
  set(id, data) {
    try { localStorage.setItem('arcade:' + id, JSON.stringify(data)); } catch (e) {}
    if (typeof Sync !== "undefined") Sync.changed();
  },
  update(id, fn) { const d = Store.get(id); fn(d); Store.set(id, d); return d; },
  // Зберігає рекорд. lowerIsBetter — для часу/ходів. Повертає true, якщо рекорд новий.
  record(id, key, value, lowerIsBetter = false) {
    let isNew = false;
    Store.update(id, d => {
      const old = d[key];
      if (old === undefined || (lowerIsBetter ? value < old : value > old)) { d[key] = value; isNew = true; }
    });
    return isNew;
  },
  setLabel(id, label) { Store.update(id, d => { d.label = label; }); },
};

const Sound = {
  ac: null, muted: false,
  beep(freq, dur = 0.08, type = 'square', vol = 0.04) {
    if (Sound.muted) return;
    try {
      Sound.ac = Sound.ac || new (window.AudioContext || window.webkitAudioContext)();
      const ac = Sound.ac, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
    } catch (e) {}
  },
  chord(notes, step = 0.09, type = 'triangle') {
    notes.forEach((f, i) => setTimeout(() => Sound.beep(f, 0.18, type, 0.05), i * step * 1000));
  },
};

(function addBackButton() {
  const add = () => {
    if (document.querySelector('.back-btn')) return;
    const a = document.createElement('a');
    a.href = '../index.html'; a.className = 'back-btn'; a.textContent = '← Усі ігри';
    document.body.appendChild(a);
  };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();

// ---------- Сенсорне керування ----------
// TouchPad.add({ left, right, center }) показує кнопки внизу екрана лише на телефоні/планшеті.
// Кнопка: { label, code, repeat?: мс } — натискання надсилає ті самі keydown/keyup, що й клавіатура.
// left/right можна задати як 'dpad' (хрестовина зі стрілок) або { dpad: true, repeat }.
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
if (IS_TOUCH) document.documentElement.classList.add('touch');
// html.land — телефон лежить горизонтально (низький екран): ігри розкладають панелі збоку від поля
const isLand = () => innerWidth > innerHeight && innerHeight < 560;
const markLand = () => document.documentElement.classList.toggle('land', isLand());
markLand(); addEventListener('resize', markLand);
// На весь екран: на Android/планшетах — після першого дотику; на iPhone — коли гру додано на початковий екран.
const FullScreen = {
  can: !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen),
  standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  enter() {
    const el = document.documentElement;
    if (!FullScreen.can || FullScreen.standalone || document.fullscreenElement || document.webkitFullscreenElement) return;
    try { const r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  },
};
if (IS_TOUCH && FullScreen.can && !FullScreen.standalone) addEventListener('pointerup', FullScreen.enter, true);
const TouchPad = {
  el: null, h: 0,
  // скільки місця знизу зайняли кнопки (у горизонтальному положенні кнопки лежать поверх гри)
  height() { return this.el && innerHeight > innerWidth ? this.h : 0; },
  // скільки місця з кожного боку займають кнопки, коли телефон лежить горизонтально
  side() {
    if (!this.el || innerHeight > innerWidth) return 0;
    let w = 0; for (const c of this.el.querySelectorAll('.tp-cluster')) w = Math.max(w, c.getBoundingClientRect().width);
    return w ? w + 24 : 0;
  },
  key(type, code) {
    const key = code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code.startsWith('Digit') ? code.slice(5) : code;
    window.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true }));
  },
  button(b) {
    const el = document.createElement('button'); el.className = 'tp-btn' + (b.small ? ' small' : '') + (b.wide ? ' wide' : ''); el.textContent = b.label;
    if (b.area) el.style.gridArea = b.area;
    let timer = null;
    const down = e => {
      e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {}
      el.classList.add('on'); TouchPad.key('keydown', b.code);
      if (b.repeat) timer = setInterval(() => TouchPad.key('keydown', b.code), b.repeat);
    };
    const up = () => { if (!el.classList.contains('on')) return; el.classList.remove('on'); clearInterval(timer); TouchPad.key('keyup', b.code); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', e => e.preventDefault());
    return el;
  },
  cluster(spec) {
    const box = document.createElement('div'); box.className = 'tp-cluster';
    if (spec === 'dpad' || (spec && spec.dpad)) {
      const r = spec.repeat || 170; box.classList.add('tp-dpad');
      [['▲', 'ArrowUp', 'u'], ['◀', 'ArrowLeft', 'l'], ['▶', 'ArrowRight', 'r'], ['▼', 'ArrowDown', 'd']].forEach(([label, code, area]) => box.appendChild(TouchPad.button({ label, code, repeat: r, area })));
    } else (spec || []).forEach(b => box.appendChild(TouchPad.button(b)));
    return box;
  },
  add({ left, right, center = [], height } = {}) {
    if (!IS_TOUCH) return false;
    const isPad = c => c === 'dpad' || (c && c.dpad);
    height = height || (isPad(left) || isPad(right) ? 172 : 150);
    const pad = document.createElement('div'); pad.className = 'tpad';
    const mid = TouchPad.cluster(center); mid.classList.add('tp-center');
    const back = document.createElement('a'); back.href = '../index.html'; back.className = 'tp-back'; back.textContent = '← Ігри'; mid.prepend(back);
    const rc = TouchPad.cluster(right);
    pad.append(TouchPad.cluster(left), mid, rc);
    // висота правого стовпчика — щоб у горизонтальному положенні середні кнопки стали над ним
    const rh = () => pad.style.setProperty('--tp-rh', (rc.getBoundingClientRect().height || 64) + 'px');
    addEventListener('resize', rh); setTimeout(rh, 0);
    const place = () => { document.body.appendChild(pad); document.body.classList.add('has-pad'); document.body.style.setProperty('--pad-h', height + 'px'); };
    if (document.body) place(); else document.addEventListener('DOMContentLoaded', place);
    this.el = pad; this.h = height; pad.style.height = height + 'px';
    return true;
  },
};
