'use strict';

const fs = require('node:fs');
const path = require('node:path');

const CARDS_DIR = path.resolve(__dirname, '..', 'cards');

const DEFAULT_CARDS = [
  { file: '01_大吉幸運星.svg', title: '大吉幸運星', subtitle: 'SUPER LUCKY', emoji: '🌟', c1: '#f59e0b', c2: '#ef4444' },
  { file: '02_加分獎勵卡.svg', title: '加分獎勵卡', subtitle: 'BONUS +5', emoji: '🏆', c1: '#10b981', c2: '#059669' },
  { file: '03_免作業通行證.svg', title: '免作業通行證', subtitle: 'FREE PASS', emoji: '🎫', c1: '#6366f1', c2: '#8b5cf6' },
  { file: '04_優先選座卡.svg', title: '優先選座卡', subtitle: 'VIP SEAT', emoji: '💺', c1: '#0ea5e9', c2: '#2563eb' },
  { file: '05_神隊友助攻卡.svg', title: '神隊友助攻卡', subtitle: 'TEAM HELP', emoji: '🤝', c1: '#ec4899', c2: '#f43f5e' },
  { file: '06_歡呼掌聲卡.svg', title: '歡呼掌聲卡', subtitle: 'APPLAUSE', emoji: '👏', c1: '#f97316', c2: '#eab308' },
  { file: '07_再抽一次卡.svg', title: '再抽一次卡', subtitle: 'DRAW AGAIN', emoji: '🔄', c1: '#14b8a6', c2: '#06b6d4' },
  { file: '08_神秘驚喜盒.svg', title: '神秘驚喜盒', subtitle: 'MYSTERY BOX', emoji: '🎁', c1: '#a855f7', c2: '#ec4899' }
];

function makeSvg(card) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480" width="360" height="480">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${card.c1}"/>
      <stop offset="100%" stop-color="${card.c2}"/>
    </linearGradient>
  </defs>
  <rect width="360" height="480" rx="28" fill="url(#bg)"/>
  <rect x="16" y="16" width="328" height="448" rx="20" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="4"/>
  <circle cx="180" cy="185" r="88" fill="rgba(255,255,255,0.22)"/>
  <text x="180" y="210" font-size="96" text-anchor="middle" dominant-baseline="middle">${card.emoji}</text>
  <rect x="38" y="318" width="284" height="106" rx="16" fill="rgba(255,255,255,0.92)"/>
  <text x="180" y="362" font-family="Microsoft JhengHei, PingFang TC, sans-serif" font-size="30" font-weight="bold" fill="#0f172a" text-anchor="middle">${card.title}</text>
  <text x="180" y="400" font-family="Arial, sans-serif" font-size="16" font-weight="bold" letter-spacing="3" fill="#64748b" text-anchor="middle">${card.subtitle}</text>
</svg>
`;
}

if (!fs.existsSync(CARDS_DIR)) {
  fs.mkdirSync(CARDS_DIR, { recursive: true });
}

for (const card of DEFAULT_CARDS) {
  fs.writeFileSync(path.join(CARDS_DIR, card.file), makeSvg(card), 'utf8');
}
console.log('Generated', DEFAULT_CARDS.length, 'default cards in', CARDS_DIR);
