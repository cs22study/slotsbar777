'use strict';

const fs = require('node:fs');
const path = require('node:path');

const CARDS_DIR = path.resolve(__dirname, '..', 'cards', '水果範例圖卡');

const FRUITS = [
  {
    file: '01_Apple_蘋果.svg', en: 'APPLE', zh: '蘋果', c1: '#ff6b6b', c2: '#ee5253',
    art: `
      <path d="M180 112 C168 85, 195 75, 205 92 C192 98, 185 106, 180 112 Z" fill="#22c55e"/>
      <path d="M180 118 Q182 95 190 84" stroke="#78350f" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M180 122 C142 106, 102 135, 108 188 C114 238, 146 266, 168 262 C175 260, 185 260, 192 262 C214 266, 246 238, 252 188 C258 135, 218 106, 180 122 Z" fill="#dc2626" stroke="#991b1b" stroke-width="4"/>
      <ellipse cx="144" cy="162" rx="14" ry="26" transform="rotate(-18 144 162)" fill="rgba(255,255,255,0.35)"/>`
  },
  {
    file: '02_Banana_香蕉.svg', en: 'BANANA', zh: '香蕉', c1: '#fbbf24', c2: '#f59e0b',
    art: `
      <path d="M112 222 C138 258, 218 248, 254 176 C262 158, 260 122, 246 108 L236 116 C236 158, 192 204, 118 206 Z" fill="#fde047" stroke="#ca8a04" stroke-width="4" stroke-linejoin="round"/>
      <path d="M104 206 C134 232, 204 220, 238 152 C244 138, 242 116, 232 106 L222 114 C220 148, 178 186, 112 192 Z" fill="#fef08a" stroke="#ca8a04" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="234" y="100" width="14" height="14" rx="4" transform="rotate(20 241 107)" fill="#78350f"/>`
  },
  {
    file: '03_Strawberry_草莓.svg', en: 'STRAWBERRY', zh: '草莓', c1: '#fb7185', c2: '#e11d48',
    art: `
      <path d="M180 116 C140 116, 114 146, 124 188 C134 230, 162 262, 180 264 C198 262, 226 230, 236 188 C246 146, 220 116, 180 116 Z" fill="#ef4444" stroke="#9f1239" stroke-width="4"/>
      <path d="M138 122 L162 104 L180 120 L198 104 L222 122 L198 134 L180 126 L162 134 Z" fill="#16a34a" stroke="#14532d" stroke-width="3"/>
      <circle cx="152" cy="158" r="3.5" fill="#fde047"/><circle cx="180" cy="152" r="3.5" fill="#fde047"/><circle cx="208" cy="158" r="3.5" fill="#fde047"/>
      <circle cx="142" cy="186" r="3.5" fill="#fde047"/><circle cx="168" cy="182" r="3.5" fill="#fde047"/><circle cx="194" cy="182" r="3.5" fill="#fde047"/><circle cx="218" cy="186" r="3.5" fill="#fde047"/>
      <circle cx="160" cy="214" r="3.5" fill="#fde047"/><circle cx="180" cy="222" r="3.5" fill="#fde047"/><circle cx="200" cy="214" r="3.5" fill="#fde047"/>`
  },
  {
    file: '04_Watermelon_西瓜.svg', en: 'WATERMELON', zh: '西瓜', c1: '#34d399', c2: '#059669',
    art: `
      <path d="M96 156 A86 86 0 0 0 264 156 Z" fill="#15803d" stroke="#14532d" stroke-width="4"/>
      <path d="M108 156 A74 74 0 0 0 252 156 Z" fill="#dcfce7"/>
      <path d="M116 156 A66 66 0 0 0 244 156 Z" fill="#ef4444"/>
      <ellipse cx="148" cy="184" rx="4" ry="7" transform="rotate(15 148 184)" fill="#1e293b"/>
      <ellipse cx="180" cy="196" rx="4" ry="7" fill="#1e293b"/>
      <ellipse cx="212" cy="184" rx="4" ry="7" transform="rotate(-15 212 184)" fill="#1e293b"/>
      <ellipse cx="164" cy="172" rx="3.5" ry="6" fill="#1e293b"/>
      <ellipse cx="196" cy="172" rx="3.5" ry="6" fill="#1e293b"/>`
  },
  {
    file: '05_Grape_葡萄.svg', en: 'GRAPE', zh: '葡萄', c1: '#a855f7', c2: '#7e22ce',
    art: `
      <path d="M180 110 Q186 92 204 86" stroke="#78350f" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M180 108 C154 96, 146 112, 162 124 Z" fill="#22c55e"/>
      <circle cx="150" cy="144" r="22" fill="#7c3aed" stroke="#5b21b6" stroke-width="3"/>
      <circle cx="180" cy="144" r="22" fill="#8b5cf6" stroke="#5b21b6" stroke-width="3"/>
      <circle cx="210" cy="144" r="22" fill="#7c3aed" stroke="#5b21b6" stroke-width="3"/>
      <circle cx="164" cy="178" r="22" fill="#8b5cf6" stroke="#5b21b6" stroke-width="3"/>
      <circle cx="196" cy="178" r="22" fill="#7c3aed" stroke="#5b21b6" stroke-width="3"/>
      <circle cx="180" cy="212" r="22" fill="#8b5cf6" stroke="#5b21b6" stroke-width="3"/>
      <circle cx="144" cy="136" r="6" fill="rgba(255,255,255,0.4)"/>
      <circle cx="174" cy="136" r="6" fill="rgba(255,255,255,0.4)"/>
      <circle cx="174" cy="204" r="6" fill="rgba(255,255,255,0.4)"/>`
  },
  {
    file: '06_Orange_柳橙.svg', en: 'ORANGE', zh: '柳橙', c1: '#fb923c', c2: '#ea580c',
    art: `
      <path d="M180 116 C192 92, 224 92, 220 114 C206 122, 192 120, 180 116 Z" fill="#22c55e" stroke="#15803d" stroke-width="3"/>
      <circle cx="180" cy="184" r="68" fill="#f97316" stroke="#c2410c" stroke-width="4"/>
      <ellipse cx="150" cy="154" rx="16" ry="24" transform="rotate(-25 150 154)" fill="rgba(255,255,255,0.3)"/>
      <circle cx="206" cy="174" r="3" fill="#c2410c"/><circle cx="216" cy="192" r="3" fill="#c2410c"/><circle cx="198" cy="204" r="3" fill="#c2410c"/>`
  },
  {
    file: '07_Pineapple_鳳梨.svg', en: 'PINEAPPLE', zh: '鳳梨', c1: '#facc15', c2: '#ca8a04',
    art: `
      <path d="M180 82 L162 128 L142 96 L154 134 L198 134 L218 96 L198 128 Z" fill="#16a34a" stroke="#14532d" stroke-width="3"/>
      <ellipse cx="180" cy="194" rx="50" ry="62" fill="#f59e0b" stroke="#b45309" stroke-width="4"/>
      <path d="M142 160 L218 228 M142 228 L218 160 M155 142 L222 204 M138 184 L204 246 M205 142 L138 204 M222 184 L155 246" stroke="#b45309" stroke-width="3" opacity="0.65"/>`
  },
  {
    file: '08_Mango_芒果.svg', en: 'MANGO', zh: '芒果', c1: '#fbbf24', c2: '#ea580c',
    art: `
      <path d="M188 104 C200 84, 224 88, 218 106 C206 112, 196 110, 188 104 Z" fill="#16a34a"/>
      <path d="M180 112 C226 112, 246 154, 228 206 C214 246, 170 264, 144 244 C118 224, 128 160, 148 134 C160 118, 170 112, 180 112 Z" fill="url(#mangoG)" stroke="#c2410c" stroke-width="4"/>
      <defs><linearGradient id="mangoG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ef4444"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#fde047"/></linearGradient></defs>
      <ellipse cx="158" cy="154" rx="12" ry="22" transform="rotate(15 158 154)" fill="rgba(255,255,255,0.35)"/>`
  },
  {
    file: '09_Cherry_櫻桃.svg', en: 'CHERRY', zh: '櫻桃', c1: '#f43f5e', c2: '#be123c',
    art: `
      <path d="M144 186 Q158 124 196 102 Q194 146 216 190" stroke="#15803d" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M196 102 C214 90, 232 104, 216 118 C206 116, 200 110, 196 102 Z" fill="#22c55e"/>
      <circle cx="142" cy="206" r="34" fill="#dc2626" stroke="#881337" stroke-width="4"/>
      <circle cx="216" cy="214" r="34" fill="#e11d48" stroke="#881337" stroke-width="4"/>
      <circle cx="130" cy="194" r="8" fill="rgba(255,255,255,0.45)"/>
      <circle cx="204" cy="202" r="8" fill="rgba(255,255,255,0.45)"/>`
  },
  {
    file: '10_Peach_水蜜桃.svg', en: 'PEACH', zh: '水蜜桃', c1: '#fda4af', c2: '#f43f5e',
    art: `
      <path d="M180 114 C194 90, 224 96, 214 116 C200 120, 190 118, 180 114 Z" fill="#22c55e"/>
      <path d="M180 122 C142 106, 108 142, 118 192 C128 238, 174 256, 180 258 C186 256, 232 238, 242 192 C252 142, 218 106, 180 122 Z" fill="#fb7185" stroke="#be123c" stroke-width="4"/>
      <path d="M180 124 C172 154, 176 200, 180 248" stroke="#e11d48" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="144" cy="160" rx="14" ry="22" transform="rotate(-15 144 160)" fill="rgba(255,255,255,0.35)"/>`
  },
  {
    file: '11_Lemon_檸檬.svg', en: 'LEMON', zh: '檸檬', c1: '#fde047', c2: '#eab308',
    art: `
      <path d="M196 118 C210 96, 236 102, 226 122 Z" fill="#22c55e"/>
      <path d="M104 184 C104 142, 146 126, 180 126 C214 126, 256 142, 256 184 C256 226, 214 242, 180 242 C146 242, 104 226, 104 184 Z" fill="#facc15" stroke="#a16207" stroke-width="4"/>
      <circle cx="102" cy="184" r="10" fill="#facc15" stroke="#a16207" stroke-width="3"/>
      <circle cx="258" cy="184" r="10" fill="#facc15" stroke="#a16207" stroke-width="3"/>
      <ellipse cx="152" cy="158" rx="22" ry="10" transform="rotate(-12 152 158)" fill="rgba(255,255,255,0.45)"/>`
  },
  {
    file: '12_Kiwi_奇異果.svg', en: 'KIWI', zh: '奇異果', c1: '#84cc16', c2: '#4d7c0f',
    art: `
      <circle cx="180" cy="184" r="68" fill="#78350f" stroke="#451a03" stroke-width="4"/>
      <circle cx="180" cy="184" r="58" fill="#84cc16"/>
      <ellipse cx="180" cy="184" rx="22" ry="28" fill="#ecfccb"/>
      <circle cx="156" cy="156" r="3" fill="#1e293b"/><circle cx="180" cy="146" r="3" fill="#1e293b"/><circle cx="204" cy="156" r="3" fill="#1e293b"/>
      <circle cx="146" cy="184" r="3" fill="#1e293b"/><circle cx="214" cy="184" r="3" fill="#1e293b"/>
      <circle cx="156" cy="212" r="3" fill="#1e293b"/><circle cx="180" cy="222" r="3" fill="#1e293b"/><circle cx="204" cy="212" r="3" fill="#1e293b"/>`
  },
  {
    file: '13_Blueberry_藍莓.svg', en: 'BLUEBERRY', zh: '藍莓', c1: '#60a5fa', c2: '#2563eb',
    art: `
      <path d="M180 120 C162 96, 138 104, 152 126 Z" fill="#22c55e"/>
      <circle cx="144" cy="198" r="36" fill="#2563eb" stroke="#1e3a8a" stroke-width="4"/>
      <circle cx="216" cy="198" r="36" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="4"/>
      <circle cx="180" cy="156" r="38" fill="#3b82f6" stroke="#1e3a8a" stroke-width="4"/>
      <polygon points="180,122 170,132 190,132" fill="#1e3a8a"/>
      <circle cx="164" cy="146" r="9" fill="rgba(255,255,255,0.38)"/>
      <circle cx="132" cy="188" r="7" fill="rgba(255,255,255,0.35)"/>`
  },
  {
    file: '14_Pear_水梨.svg', en: 'PEAR', zh: '水梨', c1: '#bef264', c2: '#65a30d',
    art: `
      <path d="M180 104 Q184 88 192 80" stroke="#78350f" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M182 98 C202 88, 214 102, 200 112 Z" fill="#22c55e"/>
      <path d="M180 106 C158 106, 150 138, 144 158 C134 182, 118 202, 128 232 C138 256, 222 256, 232 232 C242 202, 226 182, 216 158 C210 138, 202 106, 180 106 Z" fill="#d9f99d" stroke="#65a30d" stroke-width="4"/>
      <ellipse cx="152" cy="198" rx="10" ry="20" transform="rotate(-12 152 198)" fill="rgba(255,255,255,0.45)"/>`
  },
  {
    file: '15_Coconut_椰子.svg', en: 'COCONUT', zh: '椰子', c1: '#a8a29e', c2: '#57534e',
    art: `
      <circle cx="180" cy="184" r="68" fill="#78350f" stroke="#451a03" stroke-width="4"/>
      <circle cx="180" cy="184" r="56" fill="#ffffff"/>
      <circle cx="180" cy="184" r="38" fill="#f1f5f9"/>
      <path d="M150 162 Q180 144 210 162" stroke="#cbd5e1" stroke-width="4" fill="none" stroke-linecap="round"/>`
  },
  {
    file: '16_Avocado_酪梨.svg', en: 'AVOCADO', zh: '酪梨', c1: '#4ade80', c2: '#15803d',
    art: `
      <path d="M180 106 C154 106, 140 138, 134 164 C124 196, 128 252, 180 252 C232 252, 236 196, 226 164 C220 138, 206 106, 180 106 Z" fill="#166534"/>
      <path d="M180 116 C160 116, 148 144, 144 166 C136 192, 138 242, 180 242 C222 242, 224 192, 216 166 C212 144, 200 116, 180 116 Z" fill="#bef264"/>
      <circle cx="180" cy="200" r="28" fill="#78350f" stroke="#451a03" stroke-width="3"/>
      <circle cx="170" cy="190" r="7" fill="rgba(255,255,255,0.28)"/>`
  },
  {
    file: '17_DragonFruit_火龍果.svg', en: 'DRAGON FRUIT', zh: '火龍果', c1: '#f472b6', c2: '#db2777',
    art: `
      <path d="M180 96 L166 122 L138 118 L148 144 L122 178 L138 228 L180 256 L222 228 L238 178 L212 144 L222 118 L194 122 Z" fill="#db2777" stroke="#9d174d" stroke-width="4"/>
      <ellipse cx="180" cy="186" rx="44" ry="52" fill="#f8fafc"/>
      <circle cx="164" cy="166" r="3" fill="#0f172a"/><circle cx="186" cy="162" r="3" fill="#0f172a"/><circle cx="196" cy="184" r="3" fill="#0f172a"/>
      <circle cx="162" cy="192" r="3" fill="#0f172a"/><circle cx="180" cy="204" r="3" fill="#0f172a"/><circle cx="174" cy="180" r="3" fill="#0f172a"/>
      <path d="M168 118 L180 94 L192 118 Z" fill="#22c55e"/>`
  },
  {
    file: '18_Papaya_木瓜.svg', en: 'PAPAYA', zh: '木瓜', c1: '#fdba74', c2: '#ea580c',
    art: `
      <path d="M180 108 C140 108, 120 150, 126 196 C132 240, 156 258, 180 258 C204 258, 228 240, 234 196 C240 150, 220 108, 180 108 Z" fill="#f59e0b" stroke="#c2410c" stroke-width="4"/>
      <ellipse cx="180" cy="186" rx="34" ry="52" fill="#fb923c"/>
      <ellipse cx="180" cy="188" rx="18" ry="30" fill="#fed7aa"/>
      <circle cx="174" cy="176" r="4.5" fill="#1e293b"/><circle cx="186" cy="178" r="4.5" fill="#1e293b"/>
      <circle cx="176" cy="192" r="4.5" fill="#1e293b"/><circle cx="186" cy="196" r="4.5" fill="#1e293b"/>
      <circle cx="180" cy="206" r="4.5" fill="#1e293b"/>`
  },
  {
    file: '19_Guava_芭樂.svg', en: 'GUAVA', zh: '芭樂', c1: '#86efac', c2: '#16a34a',
    art: `
      <path d="M180 112 Q184 96 192 88" stroke="#78350f" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="180" cy="184" r="64" fill="#4ade80" stroke="#15803d" stroke-width="4"/>
      <circle cx="180" cy="184" r="52" fill="#ecfccb"/>
      <circle cx="180" cy="184" r="34" fill="#fb7185"/>
      <circle cx="168" cy="176" r="3" fill="#fef08a"/><circle cx="192" cy="176" r="3" fill="#fef08a"/>
      <circle cx="180" cy="194" r="3" fill="#fef08a"/><circle cx="172" cy="190" r="3" fill="#fef08a"/>`
  },
  {
    file: '20_Melon_哈密瓜.svg', en: 'MELON', zh: '哈密瓜', c1: '#a3e635', c2: '#16a34a',
    art: `
      <circle cx="180" cy="184" r="66" fill="#d9f99d" stroke="#65a30d" stroke-width="4"/>
      <path d="M132 142 Q180 184 132 226 M160 120 Q180 184 160 248 M200 120 Q180 184 200 248 M228 142 Q180 184 228 226" stroke="#84cc16" stroke-width="3" fill="none" opacity="0.6"/>
      <path d="M114 184 L246 184 M124 152 L236 152 M124 216 L236 216" stroke="#84cc16" stroke-width="2.5" fill="none" opacity="0.5"/>
      <path d="M180 118 Q186 96 206 94" stroke="#65a30d" stroke-width="6" fill="none" stroke-linecap="round"/>`
  }
];

function makeFruitCardSvg(f) {
  const enSize = f.en.length > 10 ? 28 : 34;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480" width="360" height="480">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${f.c1}"/>
      <stop offset="100%" stop-color="${f.c2}"/>
    </linearGradient>
  </defs>
  <rect width="360" height="480" rx="28" fill="url(#bg)"/>
  <rect x="14" y="14" width="332" height="452" rx="22" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="4"/>
  <circle cx="180" cy="184" r="106" fill="rgba(255,255,255,0.88)"/>
  ${f.art}
  <rect x="28" y="316" width="304" height="122" rx="18" fill="rgba(255,255,255,0.95)"/>
  <text x="180" y="365" font-family="Arial Black, Arial, sans-serif" font-size="${enSize}" font-weight="900" letter-spacing="1" fill="#0f172a" text-anchor="middle">${f.en}</text>
  <text x="180" y="416" font-family="Microsoft JhengHei, PingFang TC, sans-serif" font-size="34" font-weight="bold" fill="#475569" text-anchor="middle">${f.zh}</text>
</svg>
`;
}

if (!fs.existsSync(CARDS_DIR)) {
  fs.mkdirSync(CARDS_DIR, { recursive: true });
}

for (const fruit of FRUITS) {
  fs.writeFileSync(path.join(CARDS_DIR, fruit.file), makeFruitCardSvg(fruit), 'utf8');
}
console.log('Generated', FRUITS.length, 'bilingual fruit cards in', CARDS_DIR);
