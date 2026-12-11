(function (root, factory) {
  const Security = typeof module === 'object' && module.exports ? require('./security.js') : root.LuckySecurity;
  const api = factory(Security);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LuckySlotUI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Security) {
  'use strict';

  // Precompute normalized monotonic Slow -> Fast -> Slow curve table
  // Velocity profile: v(u) = u^1.15 * (1 - u)^2.45 (slow start, fast middle ~32%, long slow glide stop)
  const CURVE_SAMPLES = 256;
  const CURVE_LUT = (function buildCurveLut() {
    const lut = new Float64Array(CURVE_SAMPLES + 1);
    let acc = 0;
    lut[0] = 0;
    for (let i = 1; i <= CURVE_SAMPLES; i++) {
      const u = (i - 0.5) / CURVE_SAMPLES;
      const v = Math.pow(u, 1.15) * Math.pow(1 - u, 2.45);
      acc += v;
      lut[i] = acc;
    }
    for (let i = 0; i <= CURVE_SAMPLES; i++) {
      lut[i] = lut[i] / acc;
    }
    lut[CURVE_SAMPLES] = 1;
    return lut;
  })();

  function easeSlowFastSlow(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const pos = t * CURVE_SAMPLES;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = CURVE_LUT[idx];
    const b = CURVE_LUT[Math.min(CURVE_SAMPLES, idx + 1)];
    return a + (b - a) * frac;
  }

  function createSlotController(container, options) {
    const opts = options || {};
    let isSpinning = false;
    let rafIds = [];
    let leverBtn = null;
    let statusBanner = null;
    let machineEl = null;
    let reelsRowEl = null;
    let reelWinEls = [];
    let reelTrackEls = [];
    let currentReelCount = 3;
    let hasLandedResult = false;

    function getReelCountForLayout(layout) {
      if (layout === '1') return 1;
      if (layout === '2') return 2;
      return 3; // '3' or 'triple'
    }

    function makeCell(item) {
      const cell = document.createElement('div');
      cell.className = 'slot-cell';

      if (item && item.dataUrl && Security.isSafeImageDataUrl(item.dataUrl)) {
        const img = document.createElement('img');
        img.className = 'slot-cell-img';
        img.src = item.dataUrl;
        img.alt = Security.sanitizeLabel(item.label || '圖卡', 40);
        cell.appendChild(img);
      } else {
        const numBadge = document.createElement('div');
        numBadge.className = 'slot-cell-num';
        numBadge.textContent = item ? (item.shortLabel || item.label || '★') : '★';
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

    function buildMachine(previewPool, layout) {
      const reelCount = getReelCountForLayout(layout);
      currentReelCount = reelCount;
      container.textContent = '';
      reelWinEls = [];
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
      title.textContent = layout === 'triple'
        ? '★ 魔法驚喜抽抽樂・三連驚喜 ★'
        : ('★ 魔法驚喜抽抽樂（' + reelCount + ' 格抽籤）★');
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
        : [{ label: '準備中', shortLabel: '★' }];

      for (let r = 0; r < reelCount; r++) {
        const reelWin = document.createElement('div');
        reelWin.className = 'slot-reel-window';

        const track = document.createElement('div');
        track.className = 'slot-reel-track';

        for (let row = 0; row < 3; row++) {
          const item = samples[(r * 3 + row) % samples.length];
          track.appendChild(makeCell(item));
        }
        track.style.transform = 'translateY(calc(-1 * var(--slot-cell-h, 118px)))';
        reelWinEls.push(reelWin);
        reelTrackEls.push(track);
        reelWin.appendChild(track);
        reelsRowEl.appendChild(reelWin);
      }

      windowFrame.appendChild(reelsRowEl);
      cabinet.appendChild(windowFrame);

      statusBanner = document.createElement('div');
      statusBanner.className = 'slot-status-bar';
      statusBanner.textContent = previewPool && previewPool.length > 0
        ? '拉下右側紅球拉桿或點下方按鈕，開始抽籤！'
        : '請先到「進階設定」設定座號或匯入圖卡！';
      cabinet.appendChild(statusBanner);

      const leverMount = document.createElement('div');
      leverMount.className = 'slot-lever-mount';

      leverBtn = document.createElement('button');
      leverBtn.type = 'button';
      leverBtn.className = 'slot-lever-btn';
      leverBtn.setAttribute('aria-label', '拉下歡樂拉吧拉桿開始抽籤');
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
      if (statusBanner) statusBanner.textContent = '✨ 慢慢啟動 → 加速旋轉 → 緩慢停定中…';

      const cellH = measureCellHeight(reelTrackEls[0]);
      // Total spin duration ~5.0 seconds (last reel finishes right at 5000ms)
      const baseDurations = reelCount === 1
        ? [5000]
        : reelCount === 2
          ? [4100, 5000]
          : [3700, 4350, 5000];
      const baseCounts = reelCount === 1
        ? [28]
        : reelCount === 2
          ? [24, 30]
          : [22, 26, 30];
      let finishedCount = 0;

      for (let r = 0; r < reelCount; r++) {
        const track = reelTrackEls[r];
        const reelWin = reelWinEls[r];
        const target = targetItems[r] || targetItems[0];
        const alt1 = itemsPool.find(x => x.id !== target.id) || target;
        const alt2 = itemsPool.slice().reverse().find(x => x.id !== target.id && x.id !== alt1.id) || alt1;
        const totalCells = baseCounts[r];

        track.textContent = '';
        for (let i = 0; i < totalCells - 3; i++) {
          const sample = itemsPool[Math.floor(Math.random() * itemsPool.length)];
          track.appendChild(makeCell(sample));
        }
        track.appendChild(makeCell(alt1));
        const winningCell = makeCell(target);
        track.appendChild(winningCell);
        track.appendChild(makeCell(alt2));

        const targetOffsetY = -((totalCells - 2) * cellH);
        const startTime = performance.now();
        const dur = baseDurations[r];
        let lastStep = -1;

        function animateReel(now) {
          const elapsed = now - startTime;
          const progress = Math.min(1, elapsed / dur);
          const eased = easeSlowFastSlow(progress);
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
            track.style.transform = 'translateY(' + targetOffsetY + 'px)';
            track.dataset.landedLabel = target.label || '';
            // Highlight winning reel window & cell with animated rainbow frame (七彩框)!
            if (reelWin) reelWin.classList.add('is-winner-rainbow');
            winningCell.classList.add('is-winner-cell-rainbow');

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
                statusBanner.textContent = layout === 'triple'
                  ? ('🌈 三連驚喜中籤！【' + (targetItems[0] ? targetItems[0].label : '') + '】')
                  : ('🌈 恭喜中籤：' + labels);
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

    return { renderIdle, markReset, spin, cancel, isSpinning: () => isSpinning, easeSlowFastSlow };
  }

  return { createSlotController, easeSlowFastSlow };
});
