(function (root, factory) {
  const Security = typeof module === 'object' && module.exports ? require('./security.js') : root.LuckySecurity;
  const api = factory(Security);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LuckyDigitalUI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Security) {
  'use strict';

  function createDigitalController(container) {
    let timerId = null;

    function renderIdle(previewText, subText) {
      container.textContent = '';
      const box = document.createElement('div');
      box.className = 'digital-board';

      const screen = document.createElement('div');
      screen.className = 'digital-screen';

      const main = document.createElement('div');
      main.className = 'digital-main-readout';
      main.textContent = previewText || 'READY';

      const sub = document.createElement('div');
      sub.className = 'digital-sub-readout';
      sub.textContent = subText || '點擊「開始數位選號」快速滾動鎖定';

      screen.appendChild(main);
      screen.appendChild(sub);
      box.appendChild(screen);
      container.appendChild(box);
    }

    function spin(pool, finalItem, durationMs, onTick, onDone) {
      if (timerId) clearTimeout(timerId);
      container.textContent = '';

      const box = document.createElement('div');
      box.className = 'digital-board is-rolling';

      const screen = document.createElement('div');
      screen.className = 'digital-screen';

      const imgWrap = document.createElement('div');
      imgWrap.className = 'digital-img-wrap';
      imgWrap.style.display = 'none';
      const imgEl = document.createElement('img');
      imgEl.className = 'digital-preview-img';
      imgWrap.appendChild(imgEl);

      const main = document.createElement('div');
      main.className = 'digital-main-readout';

      const sub = document.createElement('div');
      sub.className = 'digital-sub-readout';
      sub.textContent = '數位快速檢索中…';

      screen.appendChild(imgWrap);
      screen.appendChild(main);
      screen.appendChild(sub);
      box.appendChild(screen);
      container.appendChild(box);

      const totalSteps = 26;
      const totalMs = Math.max(900, durationMs || 2200);
      let step = 0;

      function showItem(item, locked) {
        if (!item) return;
        main.textContent = item.label || '';
        if (item.dataUrl && Security.isSafeImageDataUrl(item.dataUrl)) {
          imgEl.src = item.dataUrl;
          imgEl.alt = Security.sanitizeLabel(item.label, 40);
          imgWrap.style.display = 'flex';
        } else {
          imgWrap.style.display = 'none';
        }
        if (locked) {
          sub.textContent = item.sublabel || '已鎖定幸運結果！';
        }
      }

      function nextStep() {
        step++;
        if (step >= totalSteps) {
          box.classList.remove('is-rolling');
          box.classList.add('is-locked');
          showItem(finalItem, true);
          timerId = null;
          if (typeof onDone === 'function') onDone(finalItem);
          return;
        }
        const sample = pool[Math.floor(Math.random() * pool.length)] || finalItem;
        showItem(sample, false);
        if (typeof onTick === 'function') onTick(step);

        // Quadratic slowdown
        const ratio = step / totalSteps;
        const delay = Math.round((totalMs / totalSteps) * (0.45 + ratio * ratio * 1.4));
        timerId = setTimeout(nextStep, delay);
      }

      nextStep();
    }

    function cancel() {
      if (timerId) clearTimeout(timerId);
      timerId = null;
    }

    return { renderIdle, spin, cancel };
  }

  return { createDigitalController };
});
