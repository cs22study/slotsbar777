(function (root, factory) {
  const Security = typeof module === 'object' && module.exports ? require('./security.js') : root.LuckySecurity;
  const api = factory(Security);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LuckyCardsUI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Security) {
  'use strict';

  function renderDeck(container, options) {
    const opts = options || {};
    const displaySlots = Math.min(Math.max(opts.slotCount || 12, 1), 18);
    const poolCount = opts.poolCount || 0;
    const onCardPick = opts.onCardPick;

    container.textContent = '';

    if (poolCount === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-stage-msg';
      empty.textContent = '目前牌組是空的，請調整座號/圖卡或點「重置已抽池」！';
      container.appendChild(empty);
      return { flipSlot: () => {}, shuffleAnim: () => {} };
    }

    const grid = document.createElement('div');
    grid.className = 'flip-card-grid';

    const cardEls = [];
    const actualSlots = Math.min(displaySlots, poolCount);

    for (let i = 0; i < actualSlots; i++) {
      const cardBtn = document.createElement('button');
      cardBtn.type = 'button';
      cardBtn.className = 'flip-card';
      cardBtn.setAttribute('aria-label', '第 ' + (i + 1) + ' 張神秘牌');
      cardBtn.dataset.slotIndex = String(i);

      const inner = document.createElement('div');
      inner.className = 'flip-card-inner';

      const back = document.createElement('div');
      back.className = 'flip-card-face flip-card-back';
      const star = document.createElement('div');
      star.className = 'card-back-emblem';
      star.textContent = '★';
      const hint = document.createElement('div');
      hint.className = 'card-back-num';
      hint.textContent = '#' + (i + 1);
      back.appendChild(star);
      back.appendChild(hint);

      const front = document.createElement('div');
      front.className = 'flip-card-face flip-card-front';
      front.textContent = '?';

      inner.appendChild(back);
      inner.appendChild(front);
      cardBtn.appendChild(inner);

      cardBtn.addEventListener('click', () => {
        if (cardBtn.classList.contains('is-flipped') || cardBtn.disabled) return;
        if (typeof onCardPick === 'function') onCardPick(i, cardBtn);
      });

      cardEls.push(cardBtn);
      grid.appendChild(cardBtn);
    }

    container.appendChild(grid);

    function flipSlot(slotIndex, revealData) {
      const target = cardEls[slotIndex] || cardEls[0];
      if (!target) return;
      const front = target.querySelector('.flip-card-front');
      if (front) {
        front.textContent = '';
        if (revealData && revealData.dataUrl && Security.isSafeImageDataUrl(revealData.dataUrl)) {
          const img = document.createElement('img');
          img.src = revealData.dataUrl;
          img.alt = Security.sanitizeLabel(revealData.label || '圖卡', 40);
          img.className = 'flip-front-img';
          front.appendChild(img);
        }
        const badge = document.createElement('div');
        badge.className = 'flip-front-label';
        badge.textContent = (revealData && revealData.label) ? revealData.label : '';
        front.appendChild(badge);
        if (revealData && revealData.sublabel) {
          const sub = document.createElement('div');
          sub.className = 'flip-front-sub';
          sub.textContent = revealData.sublabel;
          front.appendChild(sub);
        }
      }
      target.classList.add('is-flipped');
    }

    function shuffleAnim() {
      grid.classList.remove('is-shuffling');
      void grid.offsetWidth;
      grid.classList.add('is-shuffling');
      setTimeout(() => grid.classList.remove('is-shuffling'), 650);
    }

    return { flipSlot, shuffleAnim, cardEls };
  }

  return { renderDeck };
});
