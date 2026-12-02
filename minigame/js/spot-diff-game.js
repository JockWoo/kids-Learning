/**
 * SpotDiffGame - 🔍 大家來找碴 (無限自動生成關卡版)
 * Procedurally generates endless, non-overlapping, kid-friendly SVG scenes
 * across 6 worlds with 20+ modular animated/expressive sprites and 3 random differences per puzzle!
 */
class SpotDiffGame {
  constructor(stageEl, engine, audio) {
    this.stageEl = stageEl;
    this.engine = engine;
    this.audio = audio;

    this.currentChallenge = null;
    this.onCompleteCallback = null;
    this.isGameActive = false;

    this.foundIds = new Set();
    this.currentScene = null;
    this.leftSvg = null;
    this.rightSvg = null;
    this.progressBadge = null;

    this.themes = [
      {
        id: 'meadow',
        title: '🌳 快樂大樹公園',
        sky: '#BAE6FD',
        ground: '#86EFAC',
        hill: '#4ADE80',
        skyPool: ['sun', 'cloud', 'bird', 'butterfly', 'balloon'],
        groundPool: ['tree', 'house', 'mushroom', 'flower', 'dino', 'car']
      },
      {
        id: 'ocean',
        title: '🌊 奇幻海底世界',
        sky: '#38BDF8',
        ground: '#FDE68A',
        hill: '#FCD34D',
        skyPool: ['fish', 'bubbles', 'jellyfish', 'star_sky', 'sub_bird'],
        groundPool: ['octopus', 'chest', 'coral', 'crab', 'starfish', 'fish']
      },
      {
        id: 'space',
        title: '🚀 外太空大冒險',
        sky: '#1E1B4B',
        ground: '#64748B',
        hill: '#475569',
        skyPool: ['planet', 'ufo', 'star_sky', 'moon', 'alien_bird'],
        groundPool: ['rocket', 'dino', 'robot', 'chest', 'flower']
      },
      {
        id: 'party',
        title: '🍰 森林生日派對',
        sky: '#FCE7F3',
        ground: '#BBF7D0',
        hill: '#86EFAC',
        skyPool: ['sun', 'balloon', 'butterfly', 'cloud', 'bird'],
        groundPool: ['cake', 'house', 'chest', 'flower', 'dino', 'car']
      },
      {
        id: 'snow',
        title: '❄️ 冰雪奇緣王國',
        sky: '#E0F2FE',
        ground: '#F8FAFC',
        hill: '#E2E8F0',
        skyPool: ['cloud', 'sun', 'star_sky', 'bird', 'balloon'],
        groundPool: ['snowman', 'pine', 'house', 'chest', 'robot']
      },
      {
        id: 'dino_land',
        title: '🦖 遠古恐龍樂園',
        sky: '#FEF3C7',
        ground: '#86EFAC',
        hill: '#4ADE80',
        skyPool: ['sun', 'cloud', 'ufo', 'bird', 'butterfly'],
        groundPool: ['dino', 'volcano', 'egg', 'tree', 'mushroom', 'flower']
      },
      {
        id: 'beach',
        title: '🏝️ 陽光熱帶沙灘',
        sky: '#7DD3FC',
        ground: '#FDE68A',
        hill: '#FBBF24',
        skyPool: ['sun', 'cloud', 'bird', 'balloon', 'butterfly'],
        groundPool: ['crab', 'starfish', 'chest', 'tree', 'octopus', 'flower']
      },
      {
        id: 'sunset',
        title: '🌇 夕陽魔法山丘',
        sky: '#FDBA74',
        ground: '#A7F3D0',
        hill: '#34D399',
        skyPool: ['moon', 'cloud', 'bird', 'balloon', 'star_sky'],
        groundPool: ['house', 'tree', 'car', 'flower', 'mushroom', 'robot']
      },
      {
        id: 'candy',
        title: '🍭 甜蜜糖果城堡',
        sky: '#FBCFE8',
        ground: '#DDD6FE',
        hill: '#C4B5FD',
        skyPool: ['sun', 'cloud', 'balloon', 'butterfly', 'star_sky'],
        groundPool: ['cake', 'house', 'mushroom', 'flower', 'chest', 'car']
      },
      {
        id: 'magic_mix',
        title: '✨ 奇幻綜合大冒險',
        sky: '#C7D2FE',
        ground: '#BBF7D0',
        hill: '#86EFAC',
        skyPool: ['sun', 'moon', 'cloud', 'ufo', 'planet', 'balloon', 'butterfly', 'bird', 'star_sky'],
        groundPool: ['dino', 'rocket', 'robot', 'house', 'cake', 'chest', 'car', 'snowman', 'octopus', 'flower', 'mushroom', 'tree']
      }
    ];

    this.slots = [
      { id: 'sky_left', x: 58, y: 48, group: 'sky' },
      { id: 'sky_mid', x: 160, y: 46, group: 'sky' },
      { id: 'sky_right', x: 262, y: 48, group: 'sky' },
      { id: 'ground_left', x: 60, y: 162, group: 'ground' },
      { id: 'ground_mid', x: 160, y: 164, group: 'ground' },
      { id: 'ground_right', x: 260, y: 162, group: 'ground' }
    ];
  }

  /**
   * Procedural Sprite Library
   * Each entry returns { mutations: [...], draw: (mutationOrNull) => svgString }
   * Coordinates are centered around (0, 0) within approx [-42, 42].
   */
  getSpriteSpec(type) {
    const specs = {
      sun: {
        mutations: [
          { type: 'sunglasses', label: '太陽公公戴上酷墨鏡了！' },
          { type: 'hat', label: '太陽公公戴上紅色小帽子了！' }
        ],
        draw: (mut) => `
          <circle cx="0" cy="0" r="22" fill="#FDE047" stroke="#F59E0B" stroke-width="3"/>
          ${mut === 'sunglasses' ? `
            <rect x="-14" y="-6" width="12" height="8" rx="2" fill="#1E293B"/>
            <rect x="2" y="-6" width="12" height="8" rx="2" fill="#1E293B"/>
            <line x1="-2" y1="-3" x2="2" y2="-3" stroke="#1E293B" stroke-width="2.5"/>
          ` : `
            <circle cx="-7" cy="-4" r="2.5" fill="#1E293B"/>
            <circle cx="7" cy="-4" r="2.5" fill="#1E293B"/>
          `}
          <path d="M -7 6 Q 0 12 7 6" fill="none" stroke="#1E293B" stroke-width="2.5" stroke-linecap="round"/>
          ${mut === 'hat' ? `
            <polygon points="-14,-18 0,-36 14,-18" fill="#EF4444" stroke="#FFFFFF" stroke-width="2"/>
            <circle cx="0" cy="-36" r="4" fill="#FDE047"/>
          ` : ''}
        `
      },
      moon: {
        mutations: [
          { type: 'color', label: '月亮變成粉紅色的了！' },
          { type: 'sleep', label: '月亮公公戴上睡覺帽了！' }
        ],
        draw: (mut) => `
          <circle cx="0" cy="0" r="22" fill="${mut === 'color' ? '#F472B6' : '#FEF08A'}"/>
          <circle cx="-7" cy="-6" r="4" fill="${mut === 'color' ? '#DB2777' : '#FACC15'}"/>
          <circle cx="8" cy="7" r="5" fill="${mut === 'color' ? '#DB2777' : '#FACC15'}"/>
          <circle cx="-6" cy="9" r="2.5" fill="${mut === 'color' ? '#DB2777' : '#FACC15'}"/>
          ${mut === 'sleep' ? `
            <polygon points="-12,-18 4,-36 16,-16" fill="#3B82F6"/>
            <circle cx="4" cy="-36" r="4" fill="#FFFFFF"/>
          ` : ''}
        `
      },
      cloud: {
        mutations: [
          { type: 'rain', label: '白雲開始下小雨滴了！' },
          { type: 'color', label: '白雲變成粉紅棉花糖了！' },
          { type: 'rainbow', label: '雲朵後面出現小彩虹了！' }
        ],
        draw: (mut) => `
          ${mut === 'rainbow' ? `
            <path d="M -26 6 A 26 26 0 0 1 26 6" fill="none" stroke="#EF4444" stroke-width="5"/>
            <path d="M -20 6 A 20 20 0 0 1 20 6" fill="none" stroke="#FACC15" stroke-width="5"/>
            <path d="M -14 6 A 14 14 0 0 1 14 6" fill="none" stroke="#3B82F6" stroke-width="5"/>
          ` : ''}
          <path d="M -22 10 C -34 10 -36 -6 -22 -10 C -18 -24 6 -24 12 -11 C 28 -11 30 10 14 10 Z" fill="${mut === 'color' ? '#FBCFE8' : '#FFFFFF'}" stroke="${mut === 'color' ? '#EC4899' : '#E2E8F0'}" stroke-width="2"/>
          ${mut === 'rain' ? `
            <circle cx="-12" cy="20" r="3.5" fill="#0284C7"/>
            <circle cx="0" cy="24" r="3.5" fill="#0284C7"/>
            <circle cx="12" cy="20" r="3.5" fill="#0284C7"/>
          ` : ''}
        `
      },
      bird: {
        mutations: [
          { type: 'color', label: '天空的小鳥變色了！' },
          { type: 'flip', label: '小鳥轉頭往反方向飛了！' },
          { type: 'appear', label: '天空飛來一隻小鳥！' }
        ],
        draw: (mut, isRight) => {
          if (mut === 'appear' && !isRight) return '';
          const bodyColor = mut === 'color' ? '#A855F7' : '#3B82F6';
          const scaleX = mut === 'flip' ? -1 : 1;
          return `
            <g transform="scale(${scaleX}, 1)">
              <ellipse cx="0" cy="4" rx="16" ry="12" fill="${bodyColor}"/>
              <circle cx="10" cy="-6" r="9" fill="${bodyColor}"/>
              <polygon points="18,-7 26,-4 18,-1" fill="#F59E0B"/>
              <path d="M -10 2 Q -22 -14 -4 -6" fill="#60A5FA"/>
              <circle cx="13" cy="-8" r="2.2" fill="#FFFFFF"/>
              <circle cx="14" cy="-8" r="1.2" fill="#1E293B"/>
            </g>
          `;
        }
      },
      sub_bird: {
        mutations: [
          { type: 'appear', label: '多了一隻小海豚游過來！' },
          { type: 'color', label: '小海豚變色了！' }
        ],
        draw: (mut, isRight) => {
          if (mut === 'appear' && !isRight) return '';
          const c = mut === 'color' ? '#EC4899' : '#0284C7';
          return `
            <path d="M -24 8 Q -6 -22 24 4 Q 4 14 -24 8 Z" fill="${c}"/>
            <polygon points="-22,6 -32,-4 -30,14" fill="${c}"/>
            <circle cx="12" cy="0" r="2.2" fill="#FFFFFF"/>
          `;
        }
      },
      alien_bird: {
        mutations: [
          { type: 'appear', label: '多了一隻小外星人！' },
          { type: 'eyes', label: '小外星人多了一隻眼睛！' }
        ],
        draw: (mut, isRight) => {
          if (mut === 'appear' && !isRight) return '';
          return `
            <ellipse cx="0" cy="4" rx="18" ry="16" fill="#4ADE80"/>
            <line x1="0" y1="-12" x2="0" y2="-22" stroke="#4ADE80" stroke-width="3"/>
            <circle cx="0" cy="-23" r="4" fill="#FACC15"/>
            <circle cx="-7" cy="0" r="4" fill="#FFFFFF"/><circle cx="-7" cy="0" r="2" fill="#1E293B"/>
            <circle cx="7" cy="0" r="4" fill="#FFFFFF"/><circle cx="7" cy="0" r="2" fill="#1E293B"/>
            ${mut === 'eyes' ? `<circle cx="0" cy="-7" r="4" fill="#FFFFFF"/><circle cx="0" cy="-7" r="2" fill="#1E293B"/>` : ''}
            <path d="M -6 10 Q 0 14 6 10" fill="none" stroke="#1E293B" stroke-width="2" stroke-linecap="round"/>
          `;
        }
      },
      butterfly: {
        mutations: [
          { type: 'color', label: '蝴蝶翅膀變色了！' },
          { type: 'appear', label: '飛來了一隻漂亮蝴蝶！' }
        ],
        draw: (mut, isRight) => {
          if (mut === 'appear' && !isRight) return '';
          const w1 = mut === 'color' ? '#38BDF8' : '#EC4899';
          const w2 = mut === 'color' ? '#FACC15' : '#FB7185';
          return `
            <ellipse cx="-12" cy="-6" rx="12" ry="10" fill="${w1}"/>
            <ellipse cx="12" cy="-6" rx="12" ry="10" fill="${w1}"/>
            <ellipse cx="-9" cy="8" rx="9" ry="8" fill="${w2}"/>
            <ellipse cx="9" cy="8" rx="9" ry="8" fill="${w2}"/>
            <rect x="-3" y="-14" width="6" height="28" rx="3" fill="#1E293B"/>
            <path d="M -2 -14 Q -8 -24 -12 -20" fill="none" stroke="#1E293B" stroke-width="2"/>
            <path d="M 2 -14 Q 8 -24 12 -20" fill="none" stroke="#1E293B" stroke-width="2"/>
          `;
        }
      },
      balloon: {
        mutations: [
          { type: 'color', label: '天空的大氣球變色了！' },
          { type: 'face', label: '氣球上面畫了笑臉！' }
        ],
        draw: (mut) => `
          <line x1="0" y1="16" x2="0" y2="34" stroke="#64748B" stroke-width="2"/>
          <ellipse cx="0" cy="-4" rx="18" ry="22" fill="${mut === 'color' ? '#3B82F6' : '#EF4444'}"/>
          <polygon points="-4,17 4,17 0,13" fill="${mut === 'color' ? '#3B82F6' : '#EF4444'}"/>
          ${mut === 'face' ? `
            <circle cx="-6" cy="-8" r="2.2" fill="#FFFFFF"/>
            <circle cx="6" cy="-8" r="2.2" fill="#FFFFFF"/>
            <path d="M -6 0 Q 0 7 6 0" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
          ` : ''}
        `
      },
      planet: {
        mutations: [
          { type: 'ring_color', label: '星球的光環變色了！' },
          { type: 'color', label: '大星球變色了！' }
        ],
        draw: (mut) => `
          <circle cx="0" cy="0" r="19" fill="${mut === 'color' ? '#EC4899' : '#A855F7'}"/>
          <ellipse cx="0" cy="0" rx="34" ry="8" transform="rotate(-18)" fill="none" stroke="${mut === 'ring_color' ? '#34D399' : '#FBBF24'}" stroke-width="5"/>
        `
      },
      ufo: {
        mutations: [
          { type: 'appear', label: '太空多了一台飛碟！' },
          { type: 'color', label: '飛碟的顏色不一樣了！' }
        ],
        draw: (mut, isRight) => {
          if (mut === 'appear' && !isRight) return '';
          return `
            <path d="M -14 -4 Q 0 -24 14 -4 Z" fill="${mut === 'color' ? '#FDE047' : '#A5F3FC'}"/>
            <ellipse cx="0" cy="0" rx="26" ry="8" fill="${mut === 'color' ? '#EC4899' : '#94A3B8'}"/>
            <circle cx="-13" cy="0" r="3" fill="#FDE047"/>
            <circle cx="0" cy="0" r="3" fill="#FDE047"/>
            <circle cx="13" cy="0" r="3" fill="#FDE047"/>
          `;
        }
      },
      star_sky: {
        mutations: [
          { type: 'color', label: '大星星變成粉紅色的了！' },
          { type: 'appear', label: '天空多了一顆大星星！' }
        ],
        draw: (mut, isRight) => {
          if (mut === 'appear' && !isRight) return '';
          return `
            <polygon points="0,-24 7,-8 24,-8 10,3 15,20 0,10 -15,20 -10,3 -24,-8 -7,-8" fill="${mut === 'color' ? '#F472B6' : '#FACC15'}" stroke="#FFFFFF" stroke-width="2"/>
          `;
        }
      },
      bubbles: {
        mutations: [
          { type: 'color', label: '水裡泡泡變成彩色了！' },
          { type: 'extra', label: '海底泡泡變多了！' }
        ],
        draw: (mut) => `
          <circle cx="-10" cy="8" r="9" fill="${mut === 'color' ? '#F9A8D4' : '#E0F2FE'}" stroke="#FFFFFF" stroke-width="2"/>
          <circle cx="8" cy="-8" r="7" fill="${mut === 'color' ? '#FDE047' : '#E0F2FE'}" stroke="#FFFFFF" stroke-width="2"/>
          ${mut === 'extra' ? `<circle cx="-14" cy="-14" r="6" fill="#E0F2FE" stroke="#FFFFFF" stroke-width="2"/>` : ''}
        `
      },
      jellyfish: {
        mutations: [
          { type: 'color', label: '小水母變顏色了！' },
          { type: 'appear', label: '游來一隻可愛小水母！' }
        ],
        draw: (mut, isRight) => {
          if (mut === 'appear' && !isRight) return '';
          const c = mut === 'color' ? '#FACC15' : '#F472B6';
          return `
            <path d="M -20 0 A 20 20 0 0 1 20 0 Z" fill="${c}"/>
            <path d="M -12 0 Q -15 12 -10 20" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M 0 0 Q 3 12 -2 22" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M 12 0 Q 15 12 10 20" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="-6" cy="-7" r="2.2" fill="#1E293B"/>
            <circle cx="6" cy="-7" r="2.2" fill="#1E293B"/>
          `;
        }
      },
      tree: {
        mutations: [
          { type: 'fruit_color', label: '大樹上的果實變黃色了！' },
          { type: 'owl', label: '樹上飛來一隻小鳥！' }
        ],
        draw: (mut) => `
          <rect x="-10" y="2" width="20" height="44" rx="4" fill="#92400E"/>
          <circle cx="0" cy="-18" r="32" fill="#22C55E"/>
          <circle cx="-22" cy="-10" r="20" fill="#22C55E"/>
          <circle cx="22" cy="-10" r="20" fill="#22C55E"/>
          <circle cx="-12" cy="-22" r="7" fill="${mut === 'fruit_color' ? '#FACC15' : '#EF4444'}" stroke="#FFFFFF" stroke-width="1.5"/>
          <circle cx="14" cy="-14" r="7" fill="${mut === 'fruit_color' ? '#FACC15' : '#EF4444'}" stroke="#FFFFFF" stroke-width="1.5"/>
          <circle cx="2" cy="-34" r="6" fill="#EF4444" stroke="#FFFFFF" stroke-width="1.5"/>
          ${mut === 'owl' ? `
            <circle cx="2" cy="14" r="10" fill="#F59E0B"/>
            <circle cx="-2" cy="12" r="2.5" fill="#FFFFFF"/>
            <circle cx="6" cy="12" r="2.5" fill="#FFFFFF"/>
            <circle cx="-2" cy="12" r="1.2" fill="#1E293B"/>
            <circle cx="6" cy="12" r="1.2" fill="#1E293B"/>
          ` : ''}
        `
      },
      pine: {
        mutations: [
          { type: 'star', label: '聖誕樹頂端多了一顆星星！' },
          { type: 'ornaments', label: '樹上的球球變色了！' }
        ],
        draw: (mut) => `
          <rect x="-8" y="18" width="16" height="28" fill="#78350F"/>
          <polygon points="0,-42 -30,-4 30,-4" fill="#16A34A"/>
          <polygon points="0,-24 -36,18 36,18" fill="#15803D"/>
          <circle cx="-12" cy="6" r="5" fill="${mut === 'ornaments' ? '#3B82F6' : '#EF4444'}"/>
          <circle cx="14" cy="4" r="5" fill="${mut === 'ornaments' ? '#EC4899' : '#FACC15'}"/>
          ${mut === 'star' ? `<polygon points="0,-54 4,-45 14,-45 6,-39 9,-30 0,-36 -9,-30 -6,-39 -14,-45 -4,-45" fill="#FACC15"/>` : ''}
        `
      },
      house: {
        mutations: [
          { type: 'roof_color', label: '小房子的屋頂變成藍色的了！' },
          { type: 'smoke', label: '屋頂煙囪冒出小泡泡了！' },
          { type: 'window', label: '房子的窗戶變成圓形了！' }
        ],
        draw: (mut) => `
          <rect x="16" y="-44" width="12" height="24" fill="#94A3B8"/>
          ${mut === 'smoke' ? `
            <circle cx="22" cy="-54" r="6" fill="#FFFFFF"/>
            <circle cx="28" cy="-66" r="8" fill="#FFFFFF"/>
          ` : ''}
          <rect x="-34" y="-12" width="68" height="54" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5"/>
          <polygon points="-42,-10 0,-46 42,-10" fill="${mut === 'roof_color' ? '#3B82F6' : '#EF4444'}"/>
          <rect x="-22" y="10" width="18" height="32" rx="3" fill="#B45309"/>
          ${mut === 'window'
            ? `<circle cx="14" cy="12" r="11" fill="#7DD3FC" stroke="#FFFFFF" stroke-width="2.5"/>`
            : `<rect x="4" y="2" width="20" height="20" rx="3" fill="#7DD3FC" stroke="#FFFFFF" stroke-width="2.5"/>`
          }
        `
      },
      dino: {
        mutations: [
          { type: 'color', label: '小恐龍變成紫色了！' },
          { type: 'spikes', label: '恐龍背上的刺變粉紅色了！' },
          { type: 'hat', label: '小恐龍戴上皇冠了！' }
        ],
        draw: (mut) => {
          const body = mut === 'color' ? '#A855F7' : '#22C55E';
          const spike = mut === 'spikes' ? '#EC4899' : '#F97316';
          return `
            <polygon points="-14,-18 -28,-28 -10,-28" fill="${spike}"/>
            <polygon points="-18,0 -34,-6 -16,-10" fill="${spike}"/>
            <path d="M -18 14 Q -42 28 -46 16 Q -38 38 -12 32 L -12 46 L 2 46 L 2 34 L 14 34 L 14 46 L 28 46 L 28 20 Q 38 0 22 -16 Q 38 -16 38 -30 Q 38 -44 12 -44 Q -10 -44 -14 -20 Q -20 0 -18 14 Z" fill="${body}"/>
            <circle cx="16" cy="-32" r="3.5" fill="#1E293B"/>
            ${mut === 'hat' ? `<polygon points="4,-44 8,-56 14,-48 18,-58 22,-48 28,-56 32,-44" fill="#FACC15"/>` : ''}
          `;
        }
      },
      car: {
        mutations: [
          { type: 'color', label: '小汽車變成綠色的了！' },
          { type: 'star', label: '小汽車車門多了一顆星星！' }
        ],
        draw: (mut) => {
          const c = mut === 'color' ? '#22C55E' : '#EF4444';
          return `
            <path d="M -24 2 L -14 -22 L 16 -22 L 26 2 Z" fill="${c}"/>
            <rect x="-42" y="0" width="84" height="28" rx="10" fill="${c}"/>
            <polygon points="-18,0 -10,-16 0,-16 0,0" fill="#BAE6FD"/>
            <polygon points="4,0 4,-16 14,-16 22,0" fill="#BAE6FD"/>
            <circle cx="-24" cy="28" r="12" fill="#1E293B"/><circle cx="-24" cy="28" r="5" fill="#CBD5E1"/>
            <circle cx="24" cy="28" r="12" fill="#1E293B"/><circle cx="24" cy="28" r="5" fill="#CBD5E1"/>
            ${mut === 'star' ? `<polygon points="0,4 3,11 10,11 4,15 6,22 0,18 -6,22 -4,15 -10,11 -3,11" fill="#FACC15"/>` : ''}
          `;
        }
      },
      flower: {
        mutations: [
          { type: 'color', label: '小花變成紫色的了！' },
          { type: 'bee', label: '花朵上面飛來一隻小蜜蜂！' }
        ],
        draw: (mut) => {
          const p = mut === 'color' ? '#A855F7' : '#F472B6';
          return `
            <rect x="-3" y="4" width="6" height="40" fill="#16A34A"/>
            <ellipse cx="10" cy="26" rx="10" ry="5" transform="rotate(-20 10 26)" fill="#22C55E"/>
            <circle cx="0" cy="-16" r="10" fill="${p}"/>
            <circle cx="15" cy="-4" r="10" fill="${p}"/>
            <circle cx="10" cy="12" r="10" fill="${p}"/>
            <circle cx="-10" cy="12" r="10" fill="${p}"/>
            <circle cx="-15" cy="-4" r="10" fill="${p}"/>
            <circle cx="0" cy="0" r="11" fill="#FACC15"/>
            ${mut === 'bee' ? `
              <ellipse cx="18" cy="-34" rx="9" ry="6" fill="#FACC15" stroke="#1E293B" stroke-width="2"/>
              <line x1="18" y1="-40" x2="18" y2="-28" stroke="#1E293B" stroke-width="2.5"/>
              <circle cx="15" cy="-42" r="4" fill="#FFFFFF" opacity="0.85"/>
            ` : ''}
          `;
        }
      },
      mushroom: {
        mutations: [
          { type: 'appear', label: '草地上長出一朵大蘑菇！' },
          { type: 'color', label: '蘑菇變成紫色的了！' }
        ],
        draw: (mut, isRight) => {
          if (mut === 'appear' && !isRight) return '';
          return `
            <rect x="-10" y="6" width="20" height="36" rx="5" fill="#FEF3C7"/>
            <path d="M -32 10 Q 0 -36 32 10 Z" fill="${mut === 'color' ? '#9333EA' : '#EF4444'}"/>
            <circle cx="-12" cy="-4" r="5" fill="#FFFFFF"/>
            <circle cx="10" cy="-8" r="4.5" fill="#FFFFFF"/>
            <circle cx="2" cy="-20" r="4" fill="#FFFFFF"/>
          `;
        }
      },
      cake: {
        mutations: [
          { type: 'candles', label: '蛋糕上面的蠟燭少了一根！' },
          { type: 'topping', label: '蛋糕上的草莓變葡萄了！' }
        ],
        draw: (mut) => `
          <rect x="-42" y="8" width="84" height="36" rx="8" fill="#FDBA74"/>
          <rect x="-32" y="-18" width="64" height="28" rx="8" fill="#F9A8D4"/>
          <path d="M -42 14 Q -24 24 -8 14 Q 8 24 24 14 Q 36 24 42 14 L 42 8 L -42 8 Z" fill="#FFFFFF"/>
          <circle cx="-24" cy="-22" r="7" fill="${mut === 'topping' ? '#9333EA' : '#EF4444'}"/>
          <circle cx="24" cy="-22" r="7" fill="${mut === 'topping' ? '#9333EA' : '#EF4444'}"/>
          <rect x="-14" y="-42" width="6" height="24" rx="2" fill="#3B82F6"/>
          <ellipse cx="-11" cy="-48" rx="3.5" ry="5.5" fill="#F59E0B"/>
          ${mut !== 'candles' ? `
            <rect x="-3" y="-42" width="6" height="24" rx="2" fill="#10B981"/>
            <ellipse cx="0" cy="-48" rx="3.5" ry="5.5" fill="#F59E0B"/>
          ` : ''}
          <rect x="8" y="-42" width="6" height="24" rx="2" fill="#EC4899"/>
          <ellipse cx="11" cy="-48" rx="3.5" ry="5.5" fill="#F59E0B"/>
        `
      },
      octopus: {
        mutations: [
          { type: 'crown', label: '小章魚戴上金色皇冠了！' },
          { type: 'color', label: '小章魚變成紫色了！' }
        ],
        draw: (mut) => {
          const c = mut === 'color' ? '#A855F7' : '#FB7185';
          return `
            <circle cx="0" cy="-6" r="26" fill="${c}"/>
            <circle cx="-18" cy="24" r="8" fill="${c}"/>
            <circle cx="0" cy="26" r="8" fill="${c}"/>
            <circle cx="18" cy="24" r="8" fill="${c}"/>
            <circle cx="-8" cy="-10" r="3.5" fill="#1E293B"/>
            <circle cx="8" cy="-10" r="3.5" fill="#1E293B"/>
            <path d="M -6 0 Q 0 6 6 0" fill="none" stroke="#1E293B" stroke-width="2.5" stroke-linecap="round"/>
            ${mut === 'crown' ? `<polygon points="-14,-30 -10,-44 -3,-35 0,-47 3,-35 10,-44 14,-30" fill="#FACC15" stroke="#D97706" stroke-width="2"/>` : ''}
          `;
        }
      },
      fish: {
        mutations: [
          { type: 'color', label: '熱帶魚變成藍色了！' },
          { type: 'flip', label: '熱帶魚轉頭往另一邊游了！' }
        ],
        draw: (mut) => {
          const c = mut === 'color' ? '#3B82F6' : '#FB923C';
          const tail = mut === 'color' ? '#1D4ED8' : '#EA580C';
          const sx = mut === 'flip' ? -1 : 1;
          return `
            <g transform="scale(${sx}, 1)">
              <polygon points="22,0 40,-16 40,16" fill="${tail}"/>
              <ellipse cx="0" cy="0" rx="28" ry="18" fill="${c}"/>
              <circle cx="-14" cy="-4" r="4" fill="#FFFFFF"/>
              <circle cx="-15" cy="-4" r="2" fill="#1E293B"/>
            </g>
          `;
        }
      },
      crab: {
        mutations: [
          { type: 'color', label: '小螃蟹變成藍色的了！' },
          { type: 'appear', label: '沙灘跑來一隻小螃蟹！' }
        ],
        draw: (mut, isRight) => {
          if (mut === 'appear' && !isRight) return '';
          const c = mut === 'color' ? '#0284C7' : '#EF4444';
          return `
            <ellipse cx="0" cy="12" rx="22" ry="14" fill="${c}"/>
            <circle cx="-22" cy="-6" r="8" fill="${c}"/>
            <circle cx="22" cy="-6" r="8" fill="${c}"/>
            <line x1="-16" y1="2" x2="-22" y2="-2" stroke="${c}" stroke-width="4"/>
            <line x1="16" y1="2" x2="22" y2="-2" stroke="${c}" stroke-width="4"/>
            <circle cx="-7" cy="6" r="3" fill="#FFFFFF"/><circle cx="-7" cy="6" r="1.5" fill="#1E293B"/>
            <circle cx="7" cy="6" r="3" fill="#FFFFFF"/><circle cx="7" cy="6" r="1.5" fill="#1E293B"/>
          `;
        }
      },
      starfish: {
        mutations: [
          { type: 'appear', label: '多了一顆可愛海星！' },
          { type: 'color', label: '海星變成黃色的了！' }
        ],
        draw: (mut, isRight) => {
          if (mut === 'appear' && !isRight) return '';
          return `
            <polygon points="0,-24 7,-6 26,-6 11,5 16,24 0,13 -16,24 -11,5 -26,-6 -7,-6" fill="${mut === 'color' ? '#FACC15' : '#F43F5E'}" stroke="#FFFFFF" stroke-width="2"/>
            <circle cx="-4" cy="-2" r="2" fill="#1E293B"/>
            <circle cx="4" cy="-2" r="2" fill="#1E293B"/>
          `;
        }
      },
      coral: {
        mutations: [
          { type: 'color', label: '水草珊瑚變紫紅色了！' },
          { type: 'pearl', label: '珊瑚前面多了一顆亮晶晶珍珠！' }
        ],
        draw: (mut) => `
          <path d="M -14 42 Q -22 8 -10 -16 Q 2 10 -2 42 Z" fill="${mut === 'color' ? '#DB2777' : '#16A34A'}"/>
          <path d="M 8 42 Q 2 12 18 -8 Q 26 14 20 42 Z" fill="${mut === 'color' ? '#EC4899' : '#22C55E'}"/>
          ${mut === 'pearl' ? `<circle cx="0" cy="36" r="9" fill="#FFFFFF" stroke="#38BDF8" stroke-width="2.5"/>` : ''}
        `
      },
      chest: {
        mutations: [
          { type: 'open', label: '寶箱打開露出閃亮金幣了！' },
          { type: 'color', label: '禮物寶箱變紫色的了！' }
        ],
        draw: (mut) => {
          const c = mut === 'color' ? '#9333EA' : '#B45309';
          return `
            <rect x="-28" y="4" width="56" height="34" rx="6" fill="${c}" stroke="#FACC15" stroke-width="3"/>
            ${mut === 'open' ? `
              <rect x="-30" y="-22" width="60" height="18" rx="6" fill="${c}" stroke="#FACC15" stroke-width="3"/>
              <circle cx="-12" cy="4" r="7" fill="#FDE047"/>
              <circle cx="0" cy="1" r="8" fill="#FACC15"/>
              <circle cx="12" cy="4" r="7" fill="#FDE047"/>
            ` : `
              <rect x="-28" y="-10" width="56" height="16" rx="5" fill="${c}" stroke="#FACC15" stroke-width="3"/>
              <rect x="-6" y="-2" width="12" height="14" rx="2" fill="#FACC15"/>
            `}
          `;
        }
      },
      rocket: {
        mutations: [
          { type: 'window', label: '火箭的窗戶變成愛心了！' },
          { type: 'color', label: '火箭的機翼變成藍色了！' }
        ],
        draw: (mut) => {
          const wing = mut === 'color' ? '#3B82F6' : '#EF4444';
          return `
            <path d="M -14 20 Q -24 44 0 54 Q 24 44 14 20 Z" fill="#F97316"/>
            <path d="M -20 0 L -38 24 L -16 18 Z" fill="${wing}"/>
            <path d="M 20 0 L 38 24 L 16 18 Z" fill="${wing}"/>
            <rect x="-20" y="-28" width="40" height="52" rx="12" fill="#F8FAFC"/>
            <path d="M -20 -22 Q 0 -58 20 -22 Z" fill="${wing}"/>
            ${mut === 'window'
              ? `<path d="M 0 6 C -11 -2 -13 -12 -6 -15 C -2 -16 0 -12 0 -10 C 0 -12 2 -16 6 -15 C 13 -12 11 -2 0 6 Z" fill="#EC4899"/>`
              : `<circle cx="0" cy="-6" r="11" fill="#38BDF8" stroke="#64748B" stroke-width="2.5"/>`
            }
          `;
        }
      },
      robot: {
        mutations: [
          { type: 'color', label: '機器人變成橘色的了！' },
          { type: 'heart', label: '機器人胸口多了一顆愛心！' }
        ],
        draw: (mut) => {
          const c = mut === 'color' ? '#F97316' : '#3B82F6';
          return `
            <line x1="0" y1="-34" x2="0" y2="-46" stroke="#94A3B8" stroke-width="3"/>
            <circle cx="0" cy="-48" r="4" fill="#EF4444"/>
            <rect x="-18" y="-34" width="36" height="24" rx="6" fill="${c}"/>
            <circle cx="-7" cy="-22" r="4" fill="#FEF08A"/>
            <circle cx="7" cy="-22" r="4" fill="#FEF08A"/>
            <rect x="-22" y="-6" width="44" height="36" rx="8" fill="${c}"/>
            <rect x="-14" y="30" width="10" height="14" fill="#64748B"/>
            <rect x="4" y="30" width="10" height="14" fill="#64748B"/>
            ${mut === 'heart'
              ? `<path d="M 0 22 C -10 14 -12 4 -5 1 C -2 0 0 4 0 6 C 0 4 2 0 5 1 C 12 4 10 14 0 22 Z" fill="#EC4899"/>`
              : `<rect x="-10" y="4" width="20" height="14" rx="3" fill="#BAE6FD"/>`
            }
          `;
        }
      },
      snowman: {
        mutations: [
          { type: 'scarf', label: '雪人圍上暖暖紅圍巾了！' },
          { type: 'hat', label: '雪人的帽子變色了！' }
        ],
        draw: (mut) => `
          <circle cx="0" cy="18" r="24" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
          <circle cx="0" cy="-12" r="17" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
          <circle cx="-6" cy="-16" r="2.5" fill="#1E293B"/>
          <circle cx="6" cy="-16" r="2.5" fill="#1E293B"/>
          <polygon points="0,-12 12,-10 0,-8" fill="#F97316"/>
          <rect x="-18" y="-29" width="36" height="5" rx="2" fill="${mut === 'hat' ? '#EF4444' : '#1E293B'}"/>
          <rect x="-12" y="-46" width="24" height="18" rx="2" fill="${mut === 'hat' ? '#EF4444' : '#1E293B'}"/>
          ${mut === 'scarf' ? `
            <rect x="-15" y="0" width="30" height="7" rx="3" fill="#EF4444"/>
            <rect x="4" y="4" width="8" height="16" rx="3" fill="#EF4444"/>
          ` : ''}
        `
      },
      volcano: {
        mutations: [
          { type: 'smoke', label: '大火山冒出煙來了！' },
          { type: 'color', label: '火山的岩漿變藍色的了！' }
        ],
        draw: (mut) => `
          <polygon points="-36,42 -12,-18 12,-18 36,42" fill="#78350F"/>
          <polygon points="-12,-18 -6,-6 0,-12 6,-6 12,-18" fill="${mut === 'color' ? '#38BDF8' : '#EF4444'}"/>
          ${mut === 'smoke' ? `
            <circle cx="-2" cy="-30" r="8" fill="#94A3B8"/>
            <circle cx="10" cy="-44" r="11" fill="#CBD5E1"/>
          ` : ''}
        `
      },
      egg: {
        mutations: [
          { type: 'crack', label: '恐龍蛋殼出現裂痕了！' },
          { type: 'spots', label: '恐龍蛋變粉紅色點點了！' }
        ],
        draw: (mut) => `
          <ellipse cx="0" cy="14" rx="22" ry="28" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2.5"/>
          <circle cx="-8" cy="4" r="5" fill="${mut === 'spots' ? '#EC4899' : '#38BDF8'}"/>
          <circle cx="8" cy="20" r="6" fill="${mut === 'spots' ? '#EC4899' : '#38BDF8'}"/>
          ${mut === 'crack' ? `<polyline points="-18,14 -8,6 0,16 10,6 18,14" fill="none" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>` : ''}
        `
      }
    };

    return specs[type] || specs.star_sky;
  }

  /**
   * Procedurally generate a brand-new unique Spot the Difference scene
   */
  generateScene(preferredThemeIndex = null) {
    let theme;
    if (typeof preferredThemeIndex === 'number') {
      theme = this.themes[preferredThemeIndex % this.themes.length];
    } else {
      const candidates = this.themes.filter(t => t.id !== SpotDiffGame._lastThemeId);
      const pool = candidates.length > 0 ? candidates : this.themes;
      theme = pool[Math.floor(Math.random() * pool.length)];
    }
    SpotDiffGame._lastThemeId = theme.id;

    // Pick 3 unique sky sprites and 3 unique ground sprites
    const skySprites = [...theme.skyPool].sort(() => Math.random() - 0.5).slice(0, 3);
    const groundSprites = [...theme.groundPool].sort(() => Math.random() - 0.5).slice(0, 3);

    const assignedSlots = this.slots.map((slot, i) => {
      const dx = Math.floor(Math.random() * 13) - 6; // -6..+6 organic position shift
      const dy = Math.floor(Math.random() * 9) - 4;  // -4..+4
      return {
        ...slot,
        x: slot.x + dx,
        y: slot.y + dy,
        spriteType: slot.group === 'sky' ? skySprites[i] : groundSprites[i - 3]
      };
    });

    // Pick 3 slots to mutate (guarantee mix: e.g. 1-2 sky + 1-2 ground)
    const mutatedIndices = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, 3);
    const differences = [];
    const slotMutations = {};

    mutatedIndices.forEach((idx) => {
      const slot = assignedSlots[idx];
      const spec = this.getSpriteSpec(slot.spriteType);
      const mut = spec.mutations[Math.floor(Math.random() * spec.mutations.length)];
      slotMutations[slot.id] = mut.type;
      differences.push({
        id: `${slot.id}_${mut.type}`,
        x: slot.x,
        y: slot.y,
        r: 36,
        label: mut.label
      });
    });

    return {
      id: `proc_${theme.id}_${Date.now()}`,
      title: theme.title,
      differences,
      render: (isRight) => {
        let svg = `
          <rect x="0" y="0" width="320" height="175" fill="${theme.sky}"/>
          <path d="M 0 175 Q 160 156 320 175 L 320 240 L 0 240 Z" fill="${theme.ground}"/>
          <path d="M 0 212 Q 120 198 320 216 L 320 240 L 0 240 Z" fill="${theme.hill}" opacity="0.45"/>
        `;

        // Decorative background stars in space / sunset themes
        if (theme.id === 'space' || theme.id === 'sunset') {
          svg += `
            <circle cx="24" cy="110" r="2.5" fill="#FDE047"/>
            <circle cx="112" cy="96" r="2" fill="#FFFFFF"/>
            <circle cx="212" cy="108" r="2.5" fill="#FFFFFF"/>
            <circle cx="298" cy="118" r="2" fill="#FDE047"/>
          `;
        }

        assignedSlots.forEach((slot) => {
          const spec = this.getSpriteSpec(slot.spriteType);
          const assignedMut = slotMutations[slot.id] || null;
          if (assignedMut === 'appear' && !isRight) {
            return; // Hidden on Left, appears on Right!
          }
          const activeMut = isRight ? assignedMut : null;
          const spriteHtml = spec.draw(activeMut, isRight);
          if (spriteHtml) {
            svg += `<g transform="translate(${slot.x}, ${slot.y})">${spriteHtml}</g>`;
          }
        });

        return svg;
      }
    };
  }

  startChallenge(challenge, onComplete) {
    this.currentChallenge = challenge;
    this.onCompleteCallback = onComplete;
    this.isGameActive = true;
    this.foundIds = new Set();

    const themeIdx = (challenge && typeof challenge.sceneIndex === 'number')
      ? challenge.sceneIndex
      : null;
    this.currentScene = this.generateScene(themeIdx);

    this.engine.startChallenge();
    this.renderStage();
    MiniGameEngine.speakMandarin(`${this.currentScene.title.replace(/^[^\u4e00-\u9fa5]+/, '')}，找找看兩張圖有哪三個地方不一樣！`);
  }

  regenerateCurrentScene() {
    if (!this.isGameActive) return;
    this.foundIds = new Set();
    this.currentScene = this.generateScene(null);
    this.renderStage();
    MiniGameEngine.speakMandarin(`換好新圖案囉！找找看哪三個地方不一樣！`);
  }

  renderStage() {
    this.stageEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'spot-stage';

    const topBar = document.createElement('div');
    topBar.className = 'spot-topbar';

    const titleBadge = document.createElement('div');
    titleBadge.className = 'spot-title-badge';
    const roundPrefix = (this.engine && this.engine.sessionTotalChallenges > 1)
      ? `第 ${this.engine.currentChallengeIndex}/${this.engine.sessionTotalChallenges} 關 · `
      : '';
    titleBadge.textContent = `${roundPrefix}${this.currentScene.title}`;

    this.progressBadge = document.createElement('div');
    this.progressBadge.className = 'spot-progress-badge';
    this.updateProgressUI();

    const btnGroup = document.createElement('div');
    btnGroup.style.display = 'flex';
    btnGroup.style.gap = '8px';

    const newSceneBtn = document.createElement('button');
    newSceneBtn.className = 'spot-new-btn';
    newSceneBtn.textContent = '🔀 換一張圖';
    newSceneBtn.addEventListener('click', () => {
      if (this.audio) this.audio.playClick();
      this.regenerateCurrentScene();
    });

    const hintBtn = document.createElement('button');
    hintBtn.className = 'spot-hint-btn';
    hintBtn.textContent = '💡 小提示';
    hintBtn.addEventListener('click', () => {
      if (this.audio) this.audio.playClick();
      this.showHint();
    });

    btnGroup.appendChild(newSceneBtn);
    btnGroup.appendChild(hintBtn);

    topBar.appendChild(titleBadge);
    topBar.appendChild(this.progressBadge);
    topBar.appendChild(btnGroup);
    container.appendChild(topBar);

    const msgBar = document.createElement('div');
    msgBar.className = 'spot-msg-bar';
    msgBar.id = 'spot-msg-bar';
    msgBar.textContent = '🔍 每次都會隨機生成新圖片喔！左右兩邊都可以點！';
    container.appendChild(msgBar);

    const boardsRow = document.createElement('div');
    boardsRow.className = 'spot-boards-row';

    const leftPanel = this.createBoardPanel(false, '原本的圖');
    const rightPanel = this.createBoardPanel(true, '找找看哪裡變了？');

    this.leftSvg = leftPanel.querySelector('svg');
    this.rightSvg = rightPanel.querySelector('svg');

    boardsRow.appendChild(leftPanel);
    boardsRow.appendChild(rightPanel);
    container.appendChild(boardsRow);

    this.stageEl.appendChild(container);
  }

  createBoardPanel(isRight, labelText) {
    const panel = document.createElement('div');
    panel.className = 'spot-panel';

    const label = document.createElement('div');
    label.className = 'spot-panel-label';
    label.textContent = labelText;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 320 240');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.classList.add('spot-svg');
    svg.innerHTML = this.currentScene.render(isRight);

    this.currentScene.differences.forEach((diff) => {
      const hit = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      hit.setAttribute('cx', diff.x);
      hit.setAttribute('cy', diff.y);
      hit.setAttribute('r', diff.r);
      hit.setAttribute('fill', 'transparent');
      hit.setAttribute('data-diff-id', diff.id);
      hit.style.cursor = 'pointer';

      hit.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.isGameActive) return;
        this.handleFound(diff);
      });
      svg.appendChild(hit);
    });

    svg.addEventListener('click', () => {
      if (!this.isGameActive) return;
      if (this.audio) this.audio.playIncorrect();
      panel.classList.remove('spot-shake');
      void panel.offsetWidth;
      panel.classList.add('spot-shake');
    });

    panel.appendChild(label);
    panel.appendChild(svg);
    return panel;
  }

  handleFound(diff) {
    if (this.foundIds.has(diff.id)) return;
    this.foundIds.add(diff.id);

    if (this.audio) this.audio.playCorrect();
    MiniGameEngine.speakMandarin(`找到了！${diff.label}`);

    const msgBar = document.getElementById('spot-msg-bar');
    if (msgBar) msgBar.textContent = `🎉 找到了！${diff.label}`;

    this.stageEl.querySelectorAll('.spot-hint-ring').forEach(el => el.remove());

    [this.leftSvg, this.rightSvg].forEach((svg) => {
      if (!svg) return;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.classList.add('spot-found-mark');
      g.innerHTML = `
        <circle cx="${diff.x}" cy="${diff.y}" r="28" fill="rgba(34, 197, 94, 0.2)" stroke="#16A34A" stroke-width="4.5"/>
        <circle cx="${diff.x + 20}" cy="${diff.y - 20}" r="11" fill="#16A34A"/>
        <text x="${diff.x + 20}" y="${diff.y - 16}" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="bold">✓</text>
      `;
      svg.appendChild(g);
    });

    this.updateProgressUI();

    if (this.foundIds.size >= this.currentScene.differences.length) {
      this.isGameActive = false;
      if (this.audio) this.audio.playComplete();
      this.engine.recordAttempt(this.currentChallenge || { id: 'spot_diff', skillId: 'spot_diff', difficulty: 1 }, true, 1);

      setTimeout(() => {
        if (this.onCompleteCallback) this.onCompleteCallback(true);
      }, 1200);
    }
  }

  showHint() {
    if (!this.isGameActive || !this.currentScene) return;
    const remaining = this.currentScene.differences.find(d => !this.foundIds.has(d.id));
    if (!remaining) return;

    this.stageEl.querySelectorAll('.spot-hint-ring').forEach(el => el.remove());

    [this.leftSvg, this.rightSvg].forEach((svg) => {
      if (!svg) return;
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      ring.setAttribute('cx', remaining.x);
      ring.setAttribute('cy', remaining.y);
      ring.setAttribute('r', '32');
      ring.setAttribute('fill', 'none');
      ring.setAttribute('stroke', '#F59E0B');
      ring.setAttribute('stroke-width', '5');
      ring.setAttribute('stroke-dasharray', '8 6');
      ring.classList.add('spot-hint-ring');
      svg.appendChild(ring);
    });

    MiniGameEngine.speakMandarin('看看閃閃發光的地方喔！');
  }

  updateProgressUI() {
    if (!this.progressBadge || !this.currentScene) return;
    const total = this.currentScene.differences.length;
    const found = this.foundIds.size;
    let icons = '';
    for (let i = 0; i < total; i++) {
      icons += i < found ? '✅' : '🔍';
    }
    this.progressBadge.textContent = `${icons} ${found} / ${total}`;
  }

  destroy() {
    this.isGameActive = false;
    if (this.stageEl) this.stageEl.innerHTML = '';
  }
}

SpotDiffGame._lastThemeId = null;

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SpotDiffGame };
}
