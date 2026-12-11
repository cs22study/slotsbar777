(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LuckySecurity = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ALLOWED_IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg']);
  const ALLOWED_MIME_TYPES = new Set([
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'image/svg+xml'
  ]);

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeLabel(value, maxLen) {
    const limit = typeof maxLen === 'number' && maxLen > 0 ? maxLen : 60;
    const cleaned = String(value == null ? '' : value)
      .replace(/[\u0000-\u001F\u007F<>]/g, '')
      .trim();
    return cleaned.slice(0, limit) || '未命名圖卡';
  }

  function stripExt(filename) {
    return String(filename || '').replace(/\.[^.\/\\]+$/, '');
  }

  function getFileExt(filename) {
    const match = String(filename || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return match ? match[1] : '';
  }

  function isAllowedImageFile(filename, mimeType) {
    const ext = getFileExt(filename);
    const hasValidExt = ALLOWED_IMAGE_EXTS.has(ext);
    if (!mimeType) return hasValidExt;
    return ALLOWED_MIME_TYPES.has(String(mimeType).toLowerCase()) && (hasValidExt || ext === '');
  }

  function sanitizeSvg(svgText) {
    if (typeof svgText !== 'string') return '';
    let clean = svgText;
    // Strip dangerous elements
    clean = clean.replace(/<\s*(script|foreignObject|iframe|object|embed|applet|link|meta)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '');
    clean = clean.replace(/<\s*(script|foreignObject|iframe|object|embed|applet|link|meta)\b[^>]*\/?\s*>/gi, '');
    // Strip event handlers (on*)
    clean = clean.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    // Strip javascript: / vbscript: / data:text/html URIs in href/xlink:href/src/style
    clean = clean.replace(/(?:href|xlink:href|src)\s*=\s*(?:"\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^"]*"|'\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^']*')/gi, '');
    clean = clean.replace(/url\(\s*['"]?\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^)]*\)/gi, 'none');
    return clean.trim();
  }

  function isSafeImageDataUrl(url) {
    if (typeof url !== 'string') return false;
    return /^data:image\/(png|jpeg|webp|gif|svg\+xml);(base64|utf8|charset=utf-8),/i.test(url);
  }

  function isValidGasUrl(url) {
    if (typeof url !== 'string') return false;
    const trimmed = url.trim();
    return /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]{10,}\/exec$/i.test(trimmed);
  }

  function isWhitelistedId(id, whitelist) {
    if (typeof id !== 'string') return false;
    const trimmed = id.trim();
    if (!/^[a-zA-Z0-9_-]{10,120}$/.test(trimmed)) return false;
    if (!Array.isArray(whitelist) || whitelist.length === 0) return false;
    return whitelist.indexOf(trimmed) !== -1;
  }

  return {
    ALLOWED_IMAGE_EXTS,
    ALLOWED_MIME_TYPES,
    escapeHtml,
    sanitizeLabel,
    stripExt,
    getFileExt,
    isAllowedImageFile,
    sanitizeSvg,
    isSafeImageDataUrl,
    isValidGasUrl,
    isWhitelistedId
  };
});
