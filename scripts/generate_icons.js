'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');

function findBrowserPath() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Edge or Chrome executable not found');
}

function makeIconSvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#4f46e5"/>
        <stop offset="100%" stop-color="#7c3aed"/>
      </linearGradient>
    </defs>
    <rect width="512" height="512" rx="112" fill="url(#bg)"/>
    <circle cx="256" cy="264" r="168" fill="#0f172a"/>
    <path d="M256,264 L256,104 A160,160 0 0,1 394.5,184 Z" fill="#FF6B6B"/>
    <path d="M256,264 L394.5,184 A160,160 0 0,1 394.5,344 Z" fill="#FFD166"/>
    <path d="M256,264 L394.5,344 A160,160 0 0,1 256,424 Z" fill="#4ECDC4"/>
    <path d="M256,264 L256,424 A160,160 0 0,1 117.5,344 Z" fill="#45B7D1"/>
    <path d="M256,264 L117.5,344 A160,160 0 0,1 117.5,184 Z" fill="#F06595"/>
    <path d="M256,264 L117.5,184 A160,160 0 0,1 256,104 Z" fill="#FFB347"/>
    <circle cx="256" cy="264" r="46" fill="#ffffff" stroke="#f59e0b" stroke-width="10"/>
    <text x="256" y="276" font-family="Arial, sans-serif" font-size="34" font-weight="900" fill="#0f172a" text-anchor="middle">GO</text>
    <polygon points="256,118 232,64 280,64" fill="#ef4444" stroke="#ffffff" stroke-width="6"/>
  </svg>`;
}

async function main() {
  const browser = await chromium.launch({
    executablePath: findBrowserPath(),
    headless: true
  });
  try {
    for (const size of [192, 512]) {
      const page = await browser.newPage({ viewport: { width: size, height: size } });
      await page.setContent(`<!DOCTYPE html><html><body style="margin:0;padding:0;background:transparent">${makeIconSvg(size)}</body></html>`);
      await page.screenshot({
        path: path.join(ROOT, `icon-${size}.png`),
        omitBackground: true
      });
      await page.close();
      console.log(`Generated icon-${size}.png`);
    }
  } finally {
    await browser.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
