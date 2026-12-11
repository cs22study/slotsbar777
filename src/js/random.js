(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LuckyRandom = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function getCryptoObj() {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      return globalThis.crypto;
    }
    if (typeof require === 'function') {
      try {
        const nodeCrypto = require('node:crypto');
        if (nodeCrypto && nodeCrypto.webcrypto) return nodeCrypto.webcrypto;
      } catch (_) {}
    }
    return null;
  }

  /**
   * Cryptographically fair integer in [0, maxExclusive - 1] using rejection sampling.
   */
  function secureRandomInt(maxExclusive) {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new RangeError('maxExclusive must be a positive integer');
    }
    if (maxExclusive === 1) return 0;
    const cryptoObj = getCryptoObj();
    if (!cryptoObj) {
      return Math.floor(Math.random() * maxExclusive);
    }
    const maxUint32 = 0xffffffff;
    const limit = maxUint32 - ((maxUint32 + 1) % maxExclusive);
    const buf = new Uint32Array(1);
    while (true) {
      cryptoObj.getRandomValues(buf);
      if (buf[0] <= limit) {
        return buf[0] % maxExclusive;
      }
    }
  }

  function shuffleArray(items) {
    const arr = Array.isArray(items) ? items.slice() : [];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function pickUnique(items, count) {
    const pool = Array.isArray(items) ? items.slice() : [];
    const n = Math.max(0, Math.min(count || 1, pool.length));
    return shuffleArray(pool).slice(0, n);
  }

  function pickWithReplacement(items, count) {
    const pool = Array.isArray(items) ? items : [];
    if (pool.length === 0) return [];
    const n = Math.max(1, count || 1);
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push(pool[secureRandomInt(pool.length)]);
    }
    return out;
  }

  /**
   * Parses seat numbers in [1, 99], supporting ranges like "1-30", "1~35",
   * comma/space/newline separated lists like "1, 3, 5-10".
   */
  function parseSeatInput(input) {
    const text = String(input == null ? '' : input).trim();
    if (!text) {
      return { valid: [], invalidTokens: [] };
    }
    const tokens = text.split(/[\s,，、;；]+/).filter(Boolean);
    const numSet = new Set();
    const invalidTokens = [];

    for (const token of tokens) {
      const rangeMatch = token.match(/^(\d{1,3})\s*[-~～到至]\s*(\d{1,3})$/);
      if (rangeMatch) {
        const a = parseInt(rangeMatch[1], 10);
        const b = parseInt(rangeMatch[2], 10);
        if (a < 1 || a > 99 || b < 1 || b > 99) {
          invalidTokens.push(token);
          continue;
        }
        const start = Math.min(a, b);
        const end = Math.max(a, b);
        for (let k = start; k <= end; k++) {
          numSet.add(k);
        }
        continue;
      }
      if (/^\d{1,3}$/.test(token)) {
        const n = parseInt(token, 10);
        if (n >= 1 && n <= 99) {
          numSet.add(n);
        } else {
          invalidTokens.push(token);
        }
        continue;
      }
      invalidTokens.push(token);
    }

    const valid = Array.from(numSet).sort((a, b) => a - b);
    return { valid, invalidTokens };
  }

  function buildRangeSeats(minSeat, maxSeat) {
    const min = Math.max(1, Math.min(99, parseInt(minSeat, 10) || 1));
    const max = Math.max(1, Math.min(99, parseInt(maxSeat, 10) || 30));
    const start = Math.min(min, max);
    const end = Math.max(min, max);
    const res = [];
    for (let i = start; i <= end; i++) {
      res.push(i);
    }
    return res;
  }

  return {
    secureRandomInt,
    shuffleArray,
    pickUnique,
    pickWithReplacement,
    parseSeatInput,
    buildRangeSeats
  };
});
