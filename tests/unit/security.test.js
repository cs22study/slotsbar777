'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Security = require('../../src/js/security.js');

test('escapeHtml neutralizes XSS vectors', () => {
  const dirty = '<script>alert("xss")</script>&\'';
  const clean = Security.escapeHtml(dirty);
  assert.equal(clean, '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;&amp;&#39;');
});

test('sanitizeSvg strips script, foreignObject, on* handlers, and javascript: URIs', () => {
  const dirtySvg = `<svg onload="alert(1)" xmlns="http://www.w3.org/2000/svg">
    <script>fetch('https://evil.test')</script>
    <foreignObject><div>bad</div></foreignObject>
    <a href="javascript:alert(2)"><rect width="10" height="10" onclick="evil()"/></a>
    <circle cx="5" cy="5" r="4"/>
  </svg>`;
  const clean = Security.sanitizeSvg(dirtySvg);
  assert.equal(/<script/i.test(clean), false);
  assert.equal(/<foreignObject/i.test(clean), false);
  assert.equal(/onload=/i.test(clean), false);
  assert.equal(/onclick=/i.test(clean), false);
  assert.equal(/javascript:/i.test(clean), false);
  assert.equal(/<circle/i.test(clean), true);
});

test('isAllowedImageFile and isSafeImageDataUrl enforce strict image whitelist', () => {
  assert.equal(Security.isAllowedImageFile('card1.png', 'image/png'), true);
  assert.equal(Security.isAllowedImageFile('card2.svg', 'image/svg+xml'), true);
  assert.equal(Security.isAllowedImageFile('evil.html', 'text/html'), false);
  assert.equal(Security.isAllowedImageFile('payload.js', 'application/javascript'), false);

  assert.equal(Security.isSafeImageDataUrl('data:image/png;base64,AAAA'), true);
  assert.equal(Security.isSafeImageDataUrl('data:image/svg+xml;charset=utf-8,%3Csvg%3E'), true);
  assert.equal(Security.isSafeImageDataUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(Security.isSafeImageDataUrl('javascript:alert(1)'), false);
});

test('isWhitelistedId validates GAS URL and Spreadsheet ID whitelist', () => {
  const wl = ['1AbCdEfGhIjKlMnOpQrStUvWxYz_1234567890'];
  assert.equal(Security.isWhitelistedId(wl[0], wl), true);
  assert.equal(Security.isWhitelistedId('1EvilSheetId_1234567890123456', wl), false);
  assert.equal(Security.isWhitelistedId('short', wl), false);

  assert.equal(Security.isValidGasUrl('https://script.google.com/macros/s/AKfycbx1234567890/exec'), true);
  assert.equal(Security.isValidGasUrl('http://evil.com/macros/s/abc/exec'), false);
});
