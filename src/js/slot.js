(function (root, factory) {
  const Security = typeof module === 'object' && module.exports ? require('./security.js') : root.LuckySecurity;
  const api = factory(Security);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LuckySlotUI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Security) {
  'use strict';

  function createSlotController(container, options) {
    const opts = options || {};
    let isSpinning = false;
    let rafIds = [];
    let leverBtn = null;
    let statusBanner = null;
    let machineEl = null;
    let reelTrackEls = [];

    function makeCell(item) {
      const cell = document.createElement('div');
      cell.className = 'slot-cell';

      if (item && item.dataUrl && Security.isSafeImageDataUrl(item.dataUrl)) {
        const img = document.createElement('img');
        img.className = 'slot-cell-img';
        img.src = item.dataUrl;
        img.alt = Security.sanitizeLabel(item.label || '水果圖卡', 40);
        cell.appendChild(img);
      } else {
        const numBadge = document.createElement('div');
        numBadge.className = 'slot-cell-num';
        numBadge.textContent = item ? (item.shortLabel || item.label || '777') : '777';
        cell.appendChild(numBadge);
      }

      const lbl = document.createElement('div');
      lbl.className = 'slot-cell-label';
      lbl.textContent = item ? (item.label || '') : '';
      cell.appendChild(lbl);
      return cell;
    }

    function buildMachine(previewPool) {
      container.textContent = '';
      reelTrackEls = [];

      const stage = document.createElement('div');
      stage.className = 'slot-machine-wrap';

      const cabinet = document.createElement('div');
      cabinet.className = 'slot-cabinet';
      machineEl = cabinet;

      // Top Marquee with 777 badge and arcade bulbs
      const marquee = document.createElement('div');
      marquee.className = 'slot-marquee';
      const title = document.createElement('div');
      title.className = 'slot-marquee-title';
      title.textContent = '★ 777 LUCKY 水果拉吧 ★';
      marquee.appendChild(title);

      const bulbs = document.createElement('div');
      bulbs.className = 'slot-bulbs';
      for (let i = 0; i < 9; i++) {
        const b = document.createElement('span');
        b.className = 'slot-bulb';
        bulbs.appendChild(b);
      }
      marquee.appendChild(bulbs);
      cabinet.appendChild(marquee);

      // 3-Reel Window Frame
      const windowFrame = document.createElement('div');
      windowFrame.className = 'slot-window-frame';

      const paylineL = document.createElement('div');
      paylineL.className = 'slot-payline-arrow left';
      paylineL.textContent = '▶';
      const paylineR = document.createElement('div');
      paylineR.className = 'slot-payline-arrow right';
      paylineR.textContent = '◀';
      const paylineBar = document.createElement('div');
      paylineBar.className = 'slot-payline-bar';

      windowFrame.appendChild(paylineL);
      windowFrame.appendChild(paylineR);
      windowFrame.appendChild(paylineBar);

      const reelsRow = document.createElement('div');
      reelsRow.className = 'slot-reels-row';

      const samples = Array.isArray(previewPool) && previewPool.length > 0
        ? previewPool
        : [{ label: '777', shortLabel: '777' }];

      for (let r = 0; r < 3; r++) {
        const reelWin = document.createElement('div');
        reelWin.className = 'slot-reel-window';

        const track = document.createElement('div');
        track.className = 'slot-reel-track';

        // Populate initial 3 visible cells (top, center, bottom)
        for (let row = 0; row < 3; row++) {
          const item = samples[(r * 3 + row) % samples.length];
          track.appendChild(makeCell(item));
        }
        // Center row is index 1 (offset = -cellHeight)
        track.style.transform = 'translateY(calc(-1 * var(--slot-cell-h, 118px)))';
        reelTrackEls.push(track);
        reelWin.appendChild(track);
        reelsRow.appendChild(reelWin);
      }

      windowFrame.appendChild(reelsRow);
      cabinet.appendChild(windowFrame);

      // Status LED Bar
      statusBanner = document.createElement('div');
      statusBanner.className = 'slot-status-bar';
      statusBanner.textContent = previewPool && previewPool.length > 0
        ? '拉下右側紅色拉桿或點下方按鈕，挑戰 777 三連線！'
        : '請先設定座號或匯入圖卡！';
      cabinet.appendChild(statusBanner);

      // Pull Lever (Right Side)
      const leverMount = document.createElement('div');
      leverMount.className = 'slot-lever-mount';

      leverBtn = document.createElement('button');
      leverBtn.type = 'button';
      leverBtn.className = 'slot-lever-btn';
      leverBtn.setAttribute('aria-label', '拉下 777 水果盤拉桿開始抽籤');
      leverBtn.title = '點擊拉下紅球拉桿啟動！';

      const arm = document.createElement('div');
      arm.className = 'slot-lever-arm';
      const knob = document.createElement('div');
      knob.className = 'slot-lever-knob';
      arm.appendChild(knob);

      const leverText = document.createElement('div');
      leverText.className = 'slot-lever-caption';
      leverText.textContent = '拉桿';

      leverBtn.appendChild(arm);
      leverBtn.appendChild(leverText);
      leverBtn.addEventListener('click', () => {
        if (!isSpinning && typeof opts.onPull === 'function') {
          opts.onPull();
        }
      });

      leverMount.appendChild(leverBtn);

      stage.appendChild(cabinet);
      stage.appendChild(leverMount);
      container.appendChild(stage);
    }

    function renderIdle(previewPool) {
      if (isSpinning) return;
      buildMachine(previewPool);
    }

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function spin(pool, targetItems, callbacks) {
      if (isSpinning) return;
      const cb = callbacks || {};
      const itemsPool = Array.isArray(pool) && pool.length > 0 ? pool : targetItems;
      if (!itemsPool || itemsPool.length === 0) return;

      isSpinning = true;
      buildMachine(itemsPool);

      if (leverBtn) {
        leverBtn.disabled = true;
        leverBtn.classList.add('is-pulled');
        setTimeout(() => {
          if (leverBtn) leverBtn.classList.remove('is-pulled');
        }, 420);
      }
      if (machineEl) machineEl.classList.add('is-spinning');
      if (statusBanner) statusBanner.textContent = '🎰 滾輪高速旋轉中… 祝您好手氣！';

      // Build long reel strips so each reel scrolls smoothly and lands with target centered
      const cellH = (reelTrackEls[0] && reelTrackEls[0].firstElementChild)
        ? (reelTrackEls[0].firstElementChild.getBoundingClientRect().height || 118)
        : 118;

      const durations = [1350, 2000, 2680];
      const stripCounts = [16, 22, 28];
      let finishedCount = 0;

      for (let r = 0; r < 3; r++) {
        const track = reelTrackEls[r];
        const target = targetItems[r] || targetItems[0];
        const aboveItem = itemsPool[(r + 1) % itemsPool.length];
        const belowItem = itemsPool[(r + 2) % itemsPool.length];
        const totalCells = stripCounts[r];

        track.textContent = '';
        // Index 0..totalCells-4 are random filler cells; totalCells-3 = above, totalCells-2 = TARGET (centered!), totalCells-1 = below
        for (let i = 0; i < totalCells - 3; i++) {
          const sample = itemsPool[Math.floor(Math.random() * itemsPool.length)];
          track.appendChild(makeCell(sample));
        }
        track.appendChild(makeCell(aboveItem));
        track.appendChild(makeCell(target));
        track.appendChild(makeCell(belowItem));

        const targetOffsetY = -((totalCells - 3) * cellH);
        const startTime = performance.now();
        const dur = durations[r];
        let lastStep = -1;

        function animateReel(now) {
          const elapsed = now - startTime;
          const progress = Math.min(1, elapsed / dur);
          const eased = easeOutCubic(progress);
          const y = targetOffsetY * eased;
          track.style.transform = 'translateY(' + y.toFixed(1) + 'px)';

          const step = Math.floor(Math.abs(y) / cellH);
          if (step !== lastStep) {
            lastStep = step;
            if (r === 2 && typeof cb.onTick === 'function') cb.onTick(step);
          }

          if (progress < 1) {
            rafIds[r] = requestAnimationFrame(animateReel);
          } else {
            track.style.transform = 'translateY(' + targetOffsetY + 'px)';
            if (typeof cb.onReelLock === 'function') cb.onReelLock(r);
            finishedCount++;
            if (finishedCount === 3) {
              isSpinning = false;
              if (machineEl) {
                machineEl.classList.remove('is-spinning');
                machineEl.classList.add('is-jackpot');
              }
              if (leverBtn) leverBtn.disabled = false;
              if (statusBanner) {
                const allSame = targetItems.length >= 3 &&
                  targetItems[0] && targetItems[1] && targetItems[2] &&
                  targetItems[0].id === targetItems[1].id && targetItems[1].id === targetItems[2].id;
                statusBanner.textContent = allSame
                  ? ('🎉 777 三連線大獎！【' + targetItems[0].label + '】')
                  : '✨ 抽籤結果已鎖定！';
              }
              if (typeof cb.onDone === 'function') cb.onDone();
            }
          }
        }
        rafIds[r] = requestAnimationFrame(animateReel);
      }
    }

    function cancel() {
      for (const id of rafIds) {
        if (id) cancelAnimationFrame(id);
      }
      rafIds = [];
      isSpinning = false;
    }

    return { renderIdle, spin, cancel, isSpinning: () => isSpinning };
  }

  return { createSlotController };
});
