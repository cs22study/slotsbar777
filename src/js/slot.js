(function (root, factory) {
  const Security = typeof module === 'object' && module.exports ? require('./security.js') : root.LuckySecurity;
  const Random = typeof module === 'object' && module.exports ? require('./random.js') : root.LuckyRandom;
  const api = factory(Security, Random);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LuckySlotUI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Security, Random) {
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

  /**
   * Builds a genuine circular reel sequence (either sequential or cached random order)
   * and returns the consecutive strip slice ending on `target` with true above/below neighbors.
   */
  function buildCircularTrackItems(strip, target, totalCells) {
    const n = strip.length;
    if (n === 0) return { cells: [], above: target, center: target, below: target };
    let targetIdx = strip.findIndex(x => x.id === target.id);
    if (targetIdx === -1) targetIdx = 0;

    const cells = [];
    for (let i = 0; i < totalCells; i++) {
      const rel = i - (totalCells - 2); // totalCells - 2 lands on rel === 0 (targetIdx)
      const idx = ((targetIdx + rel) % n + n) % n;
      cells.push(strip[idx]);
    }
    return {
      cells,
      above: cells[totalCells - 3],
      center: cells[totalCells - 2],
      below: cells[totalCells - 1]
    };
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
    let cachedRandomStrips = [null, null, null];

    function getReelCountForLayout(layout) {
      if (layout === '1') return 1;
      if (layout === '2') return 2;
      return 3; // '3' or 'triple'
    }

    function resolveStrip(itemsPool, orderMode, reelIdx) {
      if (!Array.isArray(itemsPool) || itemsPool.length === 0) return [];
      if (orderMode !== 'random') {
        return itemsPool.slice();
      }
      const poolMap = new Map(itemsPool.map(it => [it.id, it]));
      const existing = cachedRandomStrips[reelIdx];
      if (Array.isArray(existing) && existing.length > 0) {
        // Keep existing shuffled relative order for remaining items, append any newly added items shuffled
        const kept = existing.filter(c => poolMap.has(c.id)).map(c => poolMap.get(c.id));
        const keptIds = new Set(kept.map(c => c.id));
        const extras = itemsPool.filter(it => !keptIds.has(it.id));
        if (kept.length > 0 && extras.length === 0) {
          cachedRandomStrips[reelIdx] = kept;
          return kept;
        }
        if (kept.length > 0) {
          const merged = kept.concat(Random.shuffleArray(extras));
          cachedRandomStrips[reelIdx] = merged;
          return merged;
        }
      }
      const shuffled = Random.shuffleArray(itemsPool);
      cachedRandomStrips[reelIdx] = shuffled;
      return shuffled;
    }

    function reshuffleStrips() {
      cachedRandomStrips = [null, null, null];
      hasLandedResult = false;
    }

    function getSeatColorClass(item) {
      if (!item) return 'seat-color-0';
      let n = Number.isInteger(item.seat) ? item.seat : NaN;
      if (!Number.isFinite(n)) {
        const m = String(item.shortLabel || item.label || '').match(/\d+/);
        n = m ? parseInt(m[0], 10) : 1;
      }
      const idx = ((Math.abs(n) - 1) % 12 + 12) % 12;
      return 'seat-color-' + idx;
    }

    function makeCell(item) {
      const cell = document.createElement('div');
      cell.className = 'slot-cell';

      if (item && item.dataUrl && Security.isSafeImageDataUrl(item.dataUrl)) {
        cell.classList.add('has-card-img');
        const img = document.createElement('img');
        img.className = 'slot-cell-img';
        img.src = item.dataUrl;
        img.alt = Security.sanitizeLabel(item.label || '圖卡', 40);
        cell.appendChild(img);

        if (item.showRawLabel !== false) {
          cell.classList.add('has-raw-label');
          const lbl = document.createElement('div');
          lbl.className = 'slot-cell-label';
          lbl.textContent = item.label || '';
          cell.appendChild(lbl);
        }
      } else {
        const numBadge = document.createElement('div');
        numBadge.className = 'slot-cell-num ' + getSeatColorClass(item);
        const rawText = item ? (item.shortLabel || item.label || '★') : '★';
        numBadge.textContent = String(rawText).replace(/\s*號$/, '');
        cell.appendChild(numBadge);

        const lbl = document.createElement('div');
        lbl.className = 'slot-cell-label';
        lbl.textContent = item ? (item.label || '') : '';
        cell.appendChild(lbl);
      }

      return cell;
    }

    function measureCellHeight(track) {
      if (track && track.firstElementChild) {
        const h = track.firstElementChild.getBoundingClientRect().height;
        if (h > 20) return h;
      }
      return (typeof window !== 'undefined' && window.innerWidth <= 520) ? 92 : 118;
    }

    function buildMachine(previewPool, layout, orderMode) {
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

      const hasPool = Array.isArray(previewPool) && previewPool.length > 0;

      for (let r = 0; r < reelCount; r++) {
        const reelWin = document.createElement('div');
        reelWin.className = 'slot-reel-window';

        const track = document.createElement('div');
        track.className = 'slot-reel-track';

        const strip = hasPool ? resolveStrip(previewPool, orderMode, r) : [{ label: '準備中', shortLabel: '★' }];
        const n = strip.length;
        const offset = orderMode === 'random' ? 0 : (r * 3) % n;
        for (let row = 0; row < 3; row++) {
          const item = strip[(offset + row) % n];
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

      statusBanner = document.createElement('button');
      statusBanner.type = 'button';
      statusBanner.id = 'btnStartSlot';
      statusBanner.setAttribute('data-draw-trigger', '');
      statusBanner.className = 'slot-status-bar slot-arcade-spin-btn';
      statusBanner.disabled = !hasPool;
      statusBanner.textContent = hasPool
        ? '🎪 拉一下抽驚喜！（點此或拉右側拉桿）'
        : '請先點右上角「⚙️」設定座號或匯入圖卡！';
      statusBanner.addEventListener('click', () => {
        if (!isSpinning && hasPool && typeof opts.onPull === 'function') {
          opts.onPull();
        }
      });
      cabinet.appendChild(statusBanner);

      // 3D Mechanical Pull Lever Assembly (Right Side)
      const leverMount = document.createElement('div');
      leverMount.className = 'slot-lever-mount';

      const leverJoint = document.createElement('div');
      leverJoint.className = 'slot-lever-joint';

      leverBtn = document.createElement('button');
      leverBtn.type = 'button';
      leverBtn.className = 'slot-lever-btn';
      leverBtn.setAttribute('aria-label', '拉下立體拉桿開始抽籤');
      leverBtn.title = '點擊拉下紅球拉桿啟動！';

      const groove = document.createElement('div');
      groove.className = 'slot-lever-groove';

      const castShadow = document.createElement('div');
      castShadow.className = 'slot-lever-shadow';

      const arm = document.createElement('div');
      arm.className = 'slot-lever-arm';
      const collar = document.createElement('div');
      collar.className = 'slot-lever-collar';
      const knob = document.createElement('div');
      knob.className = 'slot-lever-knob';
      arm.appendChild(collar);
      arm.appendChild(knob);

      const leverText = document.createElement('div');
      leverText.className = 'slot-lever-caption';
      leverText.textContent = '拉桿';

      leverBtn.appendChild(groove);
      leverBtn.appendChild(castShadow);
      leverBtn.appendChild(arm);
      leverBtn.appendChild(leverText);
      leverBtn.addEventListener('click', () => {
        if (!isSpinning && typeof opts.onPull === 'function') {
          opts.onPull();
        }
      });

      leverMount.appendChild(leverJoint);
      leverMount.appendChild(leverBtn);

      stage.appendChild(cabinet);
      stage.appendChild(leverMount);
      container.appendChild(stage);
    }

    function renderIdle(previewPool, layout, orderMode, forceReset) {
      if (isSpinning) return;
      if (hasLandedResult && !forceReset && getReelCountForLayout(layout) === currentReelCount && machineEl) {
        return;
      }
      hasLandedResult = false;
      buildMachine(previewPool, layout, orderMode || 'sequential');
    }

    function markReset() {
      hasLandedResult = false;
    }

    function spin(pool, targetItems, layout, orderMode, callbacks) {
      if (isSpinning) return;
      const cb = callbacks || {};
      const itemsPool = Array.isArray(pool) && pool.length > 0 ? pool : targetItems;
      if (!itemsPool || itemsPool.length === 0) return;

      const mode = orderMode || 'sequential';
      const reelCount = getReelCountForLayout(layout);
      isSpinning = true;
      hasLandedResult = false;
      buildMachine(itemsPool, layout, mode);

      if (leverBtn) {
        leverBtn.disabled = true;
        leverBtn.classList.add('is-pulled');
        setTimeout(() => {
          if (leverBtn) leverBtn.classList.remove('is-pulled');
        }, 560);
      }
      if (machineEl) machineEl.classList.add('is-spinning');
      if (statusBanner) {
        statusBanner.disabled = true;
        statusBanner.textContent = '✨ 慢慢啟動 → 加速旋轉 → 緩慢停定中…';
      }

      const cellH = measureCellHeight(reelTrackEls[0]);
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
        const strip = resolveStrip(itemsPool, mode, r);
        const totalCells = baseCounts[r];
        const built = buildCircularTrackItems(strip, target, totalCells);

        track.textContent = '';
        let winningCell = null;
        for (let i = 0; i < built.cells.length; i++) {
          const cellEl = makeCell(built.cells[i]);
          if (i === totalCells - 2) winningCell = cellEl;
          track.appendChild(cellEl);
        }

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
            track.style.transform = 'translateY(calc(-' + (totalCells - 2) + ' * var(--slot-cell-h, ' + cellH + 'px)))';
            track.dataset.landedLabel = built.center.label || '';
            track.dataset.aboveLabel = built.above.label || '';
            track.dataset.belowLabel = built.below.label || '';
            if (reelWin) reelWin.classList.add('is-winner-rainbow');
            if (winningCell) winningCell.classList.add('is-winner-cell-rainbow');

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
                statusBanner.disabled = false;
                const labels = targetItems.slice(0, reelCount).map(it => it.label).join(' ｜ ');
                statusBanner.textContent = layout === 'triple'
                  ? ('🌈 三連驚喜：【' + (targetItems[0] ? targetItems[0].label : '') + '】（點此再抽）')
                  : ('🌈 恭喜中籤：' + labels + '（點此再抽）');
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

    return {
      renderIdle,
      markReset,
      reshuffleStrips,
      spin,
      cancel,
      isSpinning: () => isSpinning,
      easeSlowFastSlow,
      buildCircularTrackItems
    };
  }

  return { createSlotController, easeSlowFastSlow, buildCircularTrackItems };
});
