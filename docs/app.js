(() => {
  'use strict';
  const calendar = document.querySelector('#calendario');
  const dialog = document.querySelector('#calendar-diary');
  if (!calendar || !dialog || typeof dialog.showModal !== 'function') return;
  const textarea = dialog.querySelector('textarea');
  const dayTitle = dialog.querySelector('#diary-day-title');
  const dayEvent = dialog.querySelector('#diary-day-event');
  const error = dialog.querySelector('#diary-error');
  const save = dialog.querySelector('.diary-save');
  const remove = dialog.querySelector('.diary-delete');
  const announce = document.getElementById('diary-status');
  const hint = document.getElementById('diary-hint');
  const install = document.getElementById('calendar-install');
  const scope = new URL('./', location.href);
  const key = `todos-los-dias:diario.v1:${scope.pathname}`;
  const dateFormatter = new Intl.DateTimeFormat('es-ES', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'});
  let notes = Object.create(null);
  let storageReadable = true;
  let selected = null;
  const days = [];

  function readNotes() {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? '{}');
      if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new Error();
      const next = Object.create(null);
      for (const [date, text] of Object.entries(data)) {
        if (/^2027-\d{2}-\d{2}$/.test(date) && typeof text === 'string') next[date] = text;
      }
      return next;
    } catch {
      storageReadable = false;
      return Object.create(null);
    }
  }
  function dayLabel(item) {
    const hasNote = !!notes[item.date];
    item.button.dataset.written = String(hasNote);
    item.button.setAttribute('aria-label', [item.label, item.event, hasNote ? 'Tu nota guardada' : 'Añadir una nota'].filter(Boolean).join('. '));
  }
  function showError(message) {
    error.textContent = message;
    error.hidden = !message;
  }
  function updateDelete() {
    remove.hidden = !selected || !notes[selected.date];
  }
  function openNote(item) {
    selected = item;
    notes = readNotes();
    dayTitle.textContent = item.label;
    dayEvent.textContent = item.event;
    dayEvent.hidden = !item.event;
    textarea.value = notes[item.date] || '';
    save.disabled = textarea.disabled = !storageReadable;
    showError(storageReadable ? '' : 'El navegador no permite guardar notas en este momento. Prueba desde tu navegador habitual.');
    updateDelete();
    dialog.showModal();
  }
  function persist(value) {
    if (!selected || !storageReadable) return;
    if (!value && !notes[selected.date]) { dialog.close(); return; }
    const next = readNotes();
    if (!storageReadable) { showError('No se pudo acceder a las notas guardadas. Tu texto sigue aquí.'); return; }
    if (value) next[selected.date] = value;
    else delete next[selected.date];
    try { localStorage.setItem(key, JSON.stringify(next)); }
    catch { showError('No se pudo guardar en este dispositivo. Tu texto sigue aquí.'); return; }
    notes = next;
    days.forEach(dayLabel);
    announce.textContent = value ? 'Nota guardada.' : 'Nota borrada.';
    dialog.close();
  }

  notes = readNotes();
  for (const month of calendar.querySelectorAll('.month')) {
    const number = Number(month.id.slice(-2));
    for (const cell of month.querySelectorAll('tbody td')) {
      if (!cell.textContent.trim()) continue;
      const day = Number(cell.textContent.match(/^\s*(\d{1,2})/)?.[1]);
      if (!Number.isInteger(day) || day < 1 || day > 31) continue;
      const date = `2027-${String(number).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      const event = cell.querySelector('.sr')?.textContent.replace(/^,\s*/, '') || '';
      const label = dateFormatter.format(Date.UTC(2027, number-1, day));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'diary-day';
      button.dataset.date = date;
      button.replaceChildren(...cell.childNodes);
      cell.classList.add('diary-cell');
      cell.append(button);
      const item = {label, event, date, button};
      days.push(item);
      button.addEventListener('click', () => openNote(item));
      dayLabel(item);
    }
  }
  hint.hidden = false;
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) { notes = readNotes(); days.forEach(dayLabel); }
  });
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const text = textarea.value.trim();
    if (!text && selected && notes[selected.date]) {
      showError('Si quieres quitar la nota guardada, toca Borrar nota.');
      return;
    }
    persist(text);
  });
  remove.addEventListener('click', () => persist(''));
  dialog.querySelector('.diary-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { selected?.button.focus({preventScroll:true}); selected = null; });

  if (window.isSecureContext && ['http:', 'https:'].includes(location.protocol) && window.top === window) {
    const standalone = matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (!standalone) install.hidden = false;
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
