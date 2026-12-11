(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LuckyWheel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PALETTE = [
    '#FF6B6B', '#FFB347', '#FFD166', '#4ECDC4',
    '#45B7D1', '#6C8EEF', '#9B72CF', '#F06595',
    '#38B2AC', '#F59E0B', '#10B981', '#EC4899'
  ];

  function createWheelController(canvas, options) {
    const opts = options || {};
    const imgCache = new Map();
    let items = []; // { id, label, sublabel, dataUrl? }
    let rotation = 0; // radians, 0 means slice 0 starts at top? We draw pointer at top (-Math.PI/2)
    let isSpinning = false;
    let rafId = null;

    function getImg(dataUrl) {
      if (!dataUrl) return null;
      if (imgCache.has(dataUrl)) return imgCache.get(dataUrl);
      const img = new Image();
      img.onload = () => draw();
      img.src = dataUrl;
      imgCache.set(dataUrl, img);
      return img;
    }

    function setItems(newItems) {
      items = Array.isArray(newItems) ? newItems.slice() : [];
      for (const it of items) {
        if (it.dataUrl) getImg(it.dataUrl);
      }
      draw();
    }

    function resize() {
      if (!canvas || !canvas.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const maxAvail = Math.min(rect.width || 380, (window.innerWidth || 440) - 48, 440);
      const size = Math.max(240, Math.floor(maxAvail));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = size + 'px';
      canvas.style.height = size + 'px';
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      draw();
    }

    function draw() {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.max(40, Math.min(cx, cy) - w * 0.045);

      ctx.clearRect(0, 0, w, h);

      // Outer bezel shadow ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius + w * 0.022, 0, Math.PI * 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.restore();

      const count = items.length;
      if (count === 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#e2e8f0';
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.font = 'bold ' + Math.round(w * 0.048) + 'px "Microsoft JhengHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('尚無可抽項目', cx, cy);
        ctx.restore();
        return;
      }

      const sliceAngle = (Math.PI * 2) / count;
      const baseOffset = -Math.PI / 2 + rotation;

      for (let i = 0; i < count; i++) {
        const startAngle = baseOffset + i * sliceAngle;
        const endAngle = startAngle + sliceAngle;
        const midAngle = startAngle + sliceAngle / 2;
        const color = PALETTE[i % PALETTE.length];

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = Math.max(1.5, w * 0.004);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.stroke();

        // Draw content inside slice
        ctx.translate(cx, cy);
        ctx.rotate(midAngle);

        const item = items[i];
        const hasImage = Boolean(item.dataUrl && opts.showImages !== false && count <= 24);
        if (hasImage) {
          const img = getImg(item.dataUrl);
          if (img && img.complete && img.naturalWidth > 0) {
            const imgSize = Math.min(radius * 0.3, Math.max(22, (radius * sliceAngle) * 0.55));
            const dist = radius * 0.68;
            ctx.save();
            ctx.beginPath();
            ctx.arc(dist, 0, imgSize / 2, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(img, dist - imgSize / 2, -imgSize / 2, imgSize, imgSize);
            ctx.restore();
          }
        }

        const textDist = hasImage && count <= 20 ? radius * 0.42 : radius * 0.68;
        const fontSize = count > 60 ? w * 0.021 : count > 36 ? w * 0.026 : count > 20 ? w * 0.032 : w * 0.042;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold ' + Math.round(fontSize) + 'px "Microsoft JhengHei", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 4;

        let label = String(item.label || '');
        if (count > 24 && label.length > 5) label = label.slice(0, 4) + '…';
        else if (label.length > 9) label = label.slice(0, 8) + '…';
        ctx.fillText(label, textDist, 0);
        ctx.restore();
      }

      // Rim lights / pegs
      const pegCount = Math.min(Math.max(count, 12), 48);
      for (let i = 0; i < pegCount; i++) {
        const a = baseOffset + i * ((Math.PI * 2) / pegCount);
        const px = cx + Math.cos(a) * (radius + w * 0.011);
        const py = cy + Math.sin(a) * (radius + w * 0.011);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2.5, w * 0.008), 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
        ctx.fill();
      }

      // Center hub
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = w * 0.01;
      ctx.strokeStyle = '#f59e0b';
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold ' + Math.round(w * 0.038) + 'px "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GO', cx, cy);
    }

    function easeOutQuint(t) {
      return 1 - Math.pow(1 - t, 5);
    }

    function spinToIndex(targetIndex, durationMs, onTick, onDone) {
      if (isSpinning || items.length === 0) return;
      isSpinning = true;
      const count = items.length;
      const sliceAngle = (Math.PI * 2) / count;

      // Pointer is at top (-Math.PI/2). Slice i center is at (-Math.PI/2 + rotation + (i + 0.5)*sliceAngle).
      // To align slice targetIndex center with -Math.PI/2, we want rotation + (targetIndex + 0.5)*sliceAngle === 0 (mod 2pi).
      const jitter = (Math.random() - 0.5) * sliceAngle * 0.45;
      const desiredAngleMod = (-(targetIndex + 0.5) * sliceAngle + jitter) % (Math.PI * 2);
      const currentMod = rotation % (Math.PI * 2);
      let deltaMod = (desiredAngleMod - currentMod) % (Math.PI * 2);
      if (deltaMod < 0) deltaMod += Math.PI * 2;
      const extraTurns = (5 + Math.floor(Math.random() * 3)) * Math.PI * 2;
      const startRotation = rotation;
      const totalDelta = extraTurns + deltaMod;
      const startTime = performance.now();
      const totalMs = Math.max(1200, durationMs || 4200);
      let lastSlicePassed = -1;

      function frame(now) {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / totalMs);
        const eased = easeOutQuint(progress);
        rotation = startRotation + totalDelta * eased;

        const slicePassed = Math.floor((rotation / sliceAngle));
        if (slicePassed !== lastSlicePassed) {
          lastSlicePassed = slicePassed;
          if (typeof onTick === 'function') onTick();
        }
        draw();

        if (progress < 1) {
          rafId = requestAnimationFrame(frame);
        } else {
          isSpinning = false;
          rafId = null;
          if (typeof onDone === 'function') onDone(items[targetIndex]);
        }
      }
      rafId = requestAnimationFrame(frame);
    }

    function cancel() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      isSpinning = false;
    }

    return {
      setItems,
      resize,
      draw,
      spinToIndex,
      cancel,
      isSpinning: () => isSpinning
    };
  }

  return { createWheelController };
});
