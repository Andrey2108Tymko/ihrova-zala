// Онлайн-гра вдвох через домашній сервер (server.js).
// Net.lobby(gameId, { onStart(conn, role) }) — показує вікно «створити кімнату / ввести код».
// conn.send(obj), conn.on(type, fn), conn.close(). role: 'host' | 'guest'.
const Net = {
  isTouch: matchMedia('(pointer: coarse)').matches,
  connect(game, joinCode) {
    const handlers = {}, proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws?game=${encodeURIComponent(game)}${joinCode ? '&join=' + encodeURIComponent(joinCode) : ''}`);
    const conn = {
      ws, open: true,
      send(obj) { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); },
      on(type, fn) { handlers[type] = fn; return conn; },
      close() { conn.open = false; try { ws.close(); } catch (e) {} },
    };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } const h = handlers[m.t]; if (h) h(m); };
    ws.onerror = () => { if (handlers._fail) handlers._fail(); };
    ws.onclose = () => { if (conn.open) { conn.open = false; if (handlers._closed) handlers._closed(); } };
    return conn;
  },
  lobby(game, { onStart, onCancel }) {
    let box = document.getElementById('net-lobby');
    if (!box) { box = document.createElement('div'); box.id = 'net-lobby'; box.className = 'overlay'; box.style.zIndex = 40; document.body.appendChild(box); }
    box.innerHTML = `
      <h1>Онлайн удвох</h1>
      <p>Обидва телефони мають бути підключені до одного домашнього Wi‑Fi. Один створює кімнату, другий вводить її код.</p>
      <div class="row"><button class="btn" id="nl-create">Створити кімнату</button></div>
      <div class="row" style="align-items:center">
        <input id="nl-code" inputmode="numeric" maxlength="4" placeholder="Код" style="width:110px;font:inherit;font-size:22px;text-align:center;padding:8px;border-radius:12px;border:1px solid #3a4486;background:#151935;color:#fff;letter-spacing:4px">
        <button class="btn ghost" id="nl-join">Увійти</button>
      </div>
      <p id="nl-status" style="min-height:52px;color:var(--text);font-size:18px"></p>
      <div class="row"><button class="btn ghost" id="nl-cancel">Скасувати</button></div>`;
    box.classList.remove('hidden');
    const st = box.querySelector('#nl-status');
    let conn = null;
    const web = typeof SITE_STATIC !== 'undefined' && SITE_STATIC, offline = location.protocol === 'file:' || web;
    if (web) st.innerHTML = 'Онлайн удвох працює лише вдома: коли на Mac запущено залу і обидва телефони в одному Wi‑Fi.';
    else if (offline) st.innerHTML = 'Онлайн працює, лише якщо залу запущено через <b>Запустити.command</b> і відкрито за адресою http://…';
    const attach = c => {
      conn = c;
      c.on('_room', m => { if (!m.code) return; if (!c.joined) st.innerHTML = `Код кімнати: <b style="font-size:34px;letter-spacing:6px;color:var(--gold)">${m.code}</b><br>Скажи його супернику й чекай…`; });
      c.on('_err', m => { st.textContent = m.msg; c.open = false; conn = null; });
      c.on('_fail', () => { st.textContent = 'Немає зв’язку із сервером. Чи запущено «Запустити.command» на Mac?'; conn = null; });
      c.on('_closed', () => { if (!started) { if (!st.textContent) st.textContent = 'З’єднання закрито'; conn = null; } else Net.left(); });
      c.on('_left', () => { c.open = false; Net.left(); });
      let started = false;
      c.on('_start', m => { started = true; box.classList.add('hidden'); Sound.chord([523, 784]); onStart(c, m.role); });
    };
    box.querySelector('#nl-create').onclick = () => { if (offline) return; if (conn) conn.close(); st.textContent = 'Створюю кімнату…'; attach(Net.connect(game)); };
    box.querySelector('#nl-join').onclick = () => {
      if (offline) return;
      const code = box.querySelector('#nl-code').value.trim(); if (!/^\d{4}$/.test(code)) { st.textContent = 'Код — це 4 цифри'; return; }
      if (conn) conn.close(); st.textContent = 'Під’єднуюся…'; const c = Net.connect(game, code); c.joined = true; attach(c);
    };
    box.querySelector('#nl-cancel').onclick = () => { if (conn) conn.close(); box.classList.add('hidden'); if (onCancel) onCancel(); };
  },
  onLeft: null,
  left() {
    let box = document.getElementById('net-left');
    if (!box) { box = document.createElement('div'); box.id = 'net-left'; box.className = 'overlay'; box.style.zIndex = 45; document.body.appendChild(box); }
    box.innerHTML = '<h1>Зв’язок втрачено</h1><p>Суперник вийшов із гри або зникло з’єднання.</p><div class="row"><button class="btn">Зрозуміло</button></div>';
    box.classList.remove('hidden');
    box.querySelector('button').onclick = () => { box.classList.add('hidden'); if (Net.onLeft) Net.onLeft(); };
  },
};
