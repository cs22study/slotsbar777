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
    let reelsRowEl = null;
    let reelTrackEls = [];
    let currentReelCount = 3;
    let hasLandedResult = false;

    function getReelCountForLayout(layout) {
      if (layout === '1') return 1;
      if (layout === '2') return 2;
      return 3; // '3' or '777'
    }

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

    function measureCellHeight(track) {
      if (track && track.firstElementChild) {
        const h = track.firstElementChild.getBoundingClientRect().height;
        if (h > 20) return h;
      }
      return (typeof window !== 'undefined' && window.innerWidth <= 520) ? 92 : 118;
    }

    function buildMachine(previewPool, layout, preserveDisplay) {
      const reelCount = getReelCountForLayout(layout);
      currentReelCount = reelCount;
      container.textContent = '';
      reelTrackEls = [];

      const stage = document.createElement('div');
      stage.className = 'slot-machine-wrap' + (reelCount === 1 ? ' is-single-reel' : reelCount === 2 ? ' is-two-reels' : '');

      const cabinet = document.createElement('div');
      cabinet.className = 'slot-cabinet';
      machineEl = cabinet;

      const marquee = document.createElement('div');
      marquee.className = 'slot-marquee';
      const title = document.createElement('div');
      title.className = 'slot-marquee-title';
      title.textContent = layout === '777'
        ? '★ 777 LUCKY 三連線水果拉吧 ★'
        : ('★ 777 LUCKY 水果拉吧（' + reelCount + ' 種並列）★');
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

      reelsRowEl = document.createElement('div');
      reelsRowEl.className = 'slot-reels-row';
      reelsRowEl.style.gridTemplateColumns = 'repeat(' + reelCount + ', minmax(0, 1fr))';

      const samples = Array.isArray(previewPool) && previewPool.length > 0
        ? previewPool
        : [{ label: '777', shortLabel: '777' }];

      for (let r = 0; r < reelCount; r++) {
        const reelWin = document.createElement('div');
        reelWin.className = 'slot-reel-window';

        const track = document.createElement('div');
        track.className = 'slot-reel-track';

        if (preserveDisplay && preserveDisplay[r]) {
          track.appendChild(makeCell(preserveDisplay[r].above));
          track.appendChild(makeCell(preserveDisplay[r].center));
          track.appendChild(makeCell(preserveDisplay[r].below));
        } else {
          for (let row = 0; row < 3; row++) {
            const item = samples[(r * 3 + row) % samples.length];
            track.appendChild(makeCell(item));
          }
        }
        // Row index 1 (center cell) aligns with payline when translated -1 * cellH
        track.style.transform = 'translateY(calc(-1 * var(--slot-cell-h, 118px)))';
        reelTrackEls.push(track);
        reelWin.appendChild(track);
        reelsRowEl.appendChild(reelWin);
      }

      windowFrame.appendChild(reelsRowEl);
      cabinet.appendChild(windowFrame);

      statusBanner = document.createElement('div');
      statusBanner.className = 'slot-status-bar';
      statusBanner.textContent = previewPool && previewPool.length > 0
        ? '拉下右側紅色拉桿或點下方按鈕，開始水果拉吧！'
        : '請先設定座號或匯入圖卡！';
      cabinet.appendChild(statusBanner);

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

    function renderIdle(previewPool, layout, forceReset) {
      if (isSpinning) return;
      if (hasLandedResult && !forceReset && getReelCountForLayout(layout) === currentReelCount && machineEl) {
        return;
      }
      hasLandedResult = false;
      buildMachine(previewPool, layout);
    }

    function markReset() {
      hasLandedResult = false;
    }

    /**
     * Smooth deceleration curve with an extended slow-glide tail before stopping.
     */
    function easeOutSmoothGlide(t) {
      return 1 - Math.pow(1 - t, 4.5);
    }

    function spin(pool, targetItems, layout, callbacks) {
      if (isSpinning) return;
      const cb = callbacks || {};
      const itemsPool = Array.isArray(pool) && pool.length > 0 ? pool : targetItems;
      if (!itemsPool || itemsPool.length === 0) return;

      const reelCount = getReelCountForLayout(layout);
      isSpinning = true;
      hasLandedResult = false;
      buildMachine(itemsPool, layout);

      if (leverBtn) {
        leverBtn.disabled = true;
        leverBtn.classList.add('is-pulled');
        setTimeout(() => {
          if (leverBtn) leverBtn.classList.remove('is-pulled');
        }, 420);
      }
      if (machineEl) machineEl.classList.add('is-spinning');
      if (statusBanner) statusBanner.textContent = '🎰 滾輪滑動中… 即將緩慢鎖定結果！';

      const cellH = measureCellHeight(reelTrackEls[0]);
      const baseDurations = reelCount === 1 ? [2500] : reelCount === 2 ? [2100, 3000] : [2000, 2900, 3850];
      const baseCounts = reelCount === 1 ? [20] : reelCount === 2 ? [16, 22] : [16, 22, 28];
      let finishedCount = 0;

      for (let r = 0; r < reelCount; r++) {
        const track = reelTrackEls[r];
        const target = targetItems[r] || targetItems[0];
        // Pick deterministic distinct neighbors that won't be confused with target
        const alt1 = itemsPool.find(x => x.id !== target.id) || target;
        const alt2 = itemsPool.slice().reverse().find(x => x.id !== target.id && x.id !== alt1.id) || alt1;
        const totalCells = baseCounts[r];

        // Track index 0..totalCells-1:
        // padding-top = 0.575 * cellH places index 0 centered at translateY(0).
        // Index totalCells - 2 is TARGET -> centered at translateY(-(totalCells - 2) * cellH).
        // Index totalCells - 3 is above target; index totalCells - 1 is below target.
        track.textContent = '';
        for (let i = 0; i < totalCells - 3; i++) {
          const sample = itemsPool[Math.floor(Math.random() * itemsPool.length)];
          track.appendChild(makeCell(sample));
        }
        track.appendChild(makeCell(alt1));
        track.appendChild(makeCell(target));
        track.appendChild(makeCell(alt2));

        const targetOffsetY = -((totalCells - 2) * cellH);
        const startTime = performance.now();
        const dur = baseDurations[r];
        let lastStep = -1;

        function animateReel(now) {
          const elapsed = now - startTime;
          const progress = Math.min(1, elapsed / dur);
          const eased = easeOutSmoothGlide(progress);
          const y = targetOffsetY * eased;
          track.style.transform = 'translateY(' + y.toFixed(2) + 'px)';

          const step = Math.floor(Math.abs(y) / cellH);
          if (step !== lastStep) {
            lastStep = step;
            if (r === reelCount - 1 && typeof cb.onTick === 'function') cb.onTick(step);
          }

          if (progress < 1) {
            rafIds[r] = requestAnimationFrame(animateReel);
          } else {
            // Keep exact landed cell at exact transform — NEVER swap or rebuild!
            track.style.transform = 'translateY(' + targetOffsetY + 'px)';
            track.dataset.landedLabel = target.label || '';
            if (typeof cb.onReelLock === 'function') cb.onReelLock(r);
            finishedCount++;
            if (finishedCount === reelCount) {
              isSpinning = false;
              hasLandedResult = true;
              if (machineEl) {
                machineEl.classList.remove('is-spinning');
                machineEl.classList.add('is-jackpot');
              }
              if (leverBtn) leverBtn.disabled = false;
              if (statusBanner) {
                const labels = targetItems.slice(0, reelCount).map(it => it.label).join(' ｜ ');
                statusBanner.textContent = layout === '777'
                  ? ('🎉 777 三連線大獎！【' + (targetItems[0] ? targetItems[0].label : '') + '】')
                  : ('✨ 鎖定結果：' + labels);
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

    return { renderIdle, markReset, spin, cancel, isSpinning: () => isSpinning };
  }

  return { createSlotController };
});
