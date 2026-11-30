/**
 * SpotDiffGame - 🔍 大家來找碴 小遊戲
 * Features:
 * - 6 Colorful kid-friendly SVG scenes (Park, Ocean, Space, House, Birthday Cake, Dino Forest)
 * - 3 Distinct, playful differences per scene with generous touch hitboxes on BOTH Left & Right images
 * - Helpful 💡 Hint button with glowing ring + Mandarin voice celebration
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

    this.scenes = [
      {
        id: 'park',
        title: '🌳 快樂大樹公園',
        differences: [
          { id: 'sun', x: 265, y: 46, r: 34, label: '太陽公公戴上墨鏡了！' },
          { id: 'apple', x: 110, y: 112, r: 34, label: '樹上的蘋果變色了！' },
          { id: 'mushroom', x: 248, y: 202, r: 34, label: '草地上多了一朵蘑菇！' }
        ],
        render: (isRight) => `
          <rect x="0" y="0" width="320" height="180" fill="#BAE6FD"/>
          <path d="M 0 180 Q 160 162 320 180 L 320 240 L 0 240 Z" fill="#86EFAC"/>
          <!-- Cloud -->
          <path d="M 45 58 C 32 58 28 42 42 38 C 46 25 68 25 74 37 C 88 37 90 58 74 58 Z" fill="#FFFFFF"/>
          <!-- Sun (diff 1: sunglasses on right) -->
          <circle cx="265" cy="46" r="24" fill="#FDE047" stroke="#F59E0B" stroke-width="3"/>
          ${isRight
            ? `<rect x="251" y="39" width="12" height="8" rx="2" fill="#1E293B"/>
               <rect x="267" y="39" width="12" height="8" rx="2" fill="#1E293B"/>
               <line x1="263" y1="42" x2="267" y2="42" stroke="#1E293B" stroke-width="2.5"/>`
            : `<circle cx="257" cy="42" r="2.5" fill="#1E293B"/>
               <circle cx="273" cy="42" r="2.5" fill="#1E293B"/>`
          }
          <path d="M 258 53 Q 265 59 272 53" fill="none" stroke="#1E293B" stroke-width="2.5" stroke-linecap="round"/>
          <!-- Tree -->
          <rect x="108" y="138" width="24" height="58" rx="6" fill="#92400E"/>
          <circle cx="120" cy="108" r="52" fill="#22C55E"/>
          <circle cx="88" cy="118" r="32" fill="#22C55E"/>
          <circle cx="152" cy="118" r="32" fill="#22C55E"/>
          <!-- Tree fruits (diff 2: top-left fruit red apple vs yellow star/lemon) -->
          <circle cx="110" cy="112" r="11" fill="${isRight ? '#FACC15' : '#EF4444'}" stroke="#FFFFFF" stroke-width="2"/>
          <circle cx="145" cy="102" r="10" fill="#EF4444" stroke="#FFFFFF" stroke-width="2"/>
          <circle cx="95" cy="88" r="9" fill="#EF4444" stroke="#FFFFFF" stroke-width="2"/>
          <!-- Flower on left grass -->
          <circle cx="48" cy="202" r="9" fill="#F472B6"/>
          <circle cx="48" cy="202" r="4" fill="#FDE047"/>
          <rect x="46" y="208" width="4" height="16" fill="#15803D"/>
          <!-- Mushroom on right grass (diff 3: only on right) -->
          ${isRight
            ? `<rect x="242" y="202" width="12" height="18" rx="3" fill="#FEF3C7"/>
               <path d="M 228 205 Q 248 175 268 205 Z" fill="#EF4444"/>
               <circle cx="242" cy="196" r="3.5" fill="#FFFFFF"/>
               <circle cx="255" cy="194" r="3" fill="#FFFFFF"/>`
            : ``
          }
        `
      },
      {
        id: 'ocean',
        title: '🌊 海底大冒險',
        differences: [
          { id: 'crown', x: 96, y: 74, r: 34, label: '小章魚戴上金色皇冠了！' },
          { id: 'fish_color', x: 222, y: 120, r: 36, label: '熱帶魚變成藍色了！' },
          { id: 'starfish', x: 245, y: 204, r: 34, label: '海星不見了！' }
        ],
        render: (isRight) => `
          <rect x="0" y="0" width="320" height="240" fill="#38BDF8"/>
          <path d="M 0 205 Q 80 192 160 205 T 320 205 L 320 240 L 0 240 Z" fill="#FDE68A"/>
          <!-- Seaweed -->
          <path d="M 32 215 Q 22 175 36 145 Q 48 175 44 215 Z" fill="#16A34A"/>
          <path d="M 285 215 Q 275 170 292 140 Q 305 175 298 215 Z" fill="#16A34A"/>
          <!-- Bubbles -->
          <circle cx="152" cy="52" r="8" fill="#E0F2FE" stroke="#FFFFFF" stroke-width="2"/>
          <circle cx="166" cy="34" r="5" fill="#E0F2FE" stroke="#FFFFFF" stroke-width="2"/>
          <!-- Octopus -->
          <circle cx="96" cy="108" r="28" fill="#FB7185"/>
          <circle cx="75" cy="138" r="8" fill="#FB7185"/>
          <circle cx="96" cy="140" r="8" fill="#FB7185"/>
          <circle cx="117" cy="138" r="8" fill="#FB7185"/>
          <circle cx="87" cy="104" r="4" fill="#1E293B"/>
          <circle cx="105" cy="104" r="4" fill="#1E293B"/>
          <path d="M 90 116 Q 96 122 102 116" fill="none" stroke="#1E293B" stroke-width="2.5" stroke-linecap="round"/>
          <!-- Diff 1: Crown on Octopus -->
          ${isRight
            ? `<polygon points="78,82 82,66 90,76 96,62 102,76 110,66 114,82" fill="#FACC15" stroke="#D97706" stroke-width="2"/>`
            : ``
          }
          <!-- Diff 2: Fish Color (Orange on Left, Blue on Right) -->
          <path d="M 255 120 L 280 100 L 280 140 Z" fill="${isRight ? '#2563EB' : '#F97316'}"/>
          <ellipse cx="222" cy="120" rx="38" ry="24" fill="${isRight ? '#3B82F6' : '#FB923C'}"/>
          <circle cx="202" cy="114" r="4.5" fill="#FFFFFF"/>
          <circle cx="201" cy="114" r="2.2" fill="#1E293B"/>
          <!-- Diff 3: Starfish (Present on Left, Missing on Right) -->
          ${!isRight
            ? `<polygon points="245,184 251,198 266,198 254,207 258,221 245,212 232,221 236,207 224,198 239,198" fill="#F43F5E" stroke="#FFFFFF" stroke-width="2"/>`
            : ``
          }
        `
      },
      {
        id: 'space',
        title: '🚀 外太空探險',
        differences: [
          { id: 'window', x: 160, y: 122, r: 34, label: '火箭的窗戶變成愛心了！' },
          { id: 'ring', x: 64, y: 68, r: 34, label: '星球的光環變色了！' },
          { id: 'ufo', x: 256, y: 74, r: 34, label: '天空多了一台飛碟！' }
        ],
        render: (isRight) => `
          <rect x="0" y="0" width="320" height="240" fill="#1E1B4B"/>
          <circle cx="38" cy="175" r="3" fill="#FDE047"/>
          <circle cx="280" cy="185" r="3.5" fill="#FFFFFF"/>
          <circle cx="115" cy="38" r="2.5" fill="#FFFFFF"/>
          <circle cx="210" cy="46" r="3" fill="#FDE047"/>
          <!-- Diff 2: Planet Ring Color -->
          <circle cx="64" cy="68" r="22" fill="#A855F7"/>
          <ellipse cx="64" cy="68" rx="38" ry="9" transform="rotate(-18 64 68)" fill="none" stroke="${isRight ? '#34D399' : '#FBBF24'}" stroke-width="5"/>
          <!-- Rocket -->
          <path d="M 142 162 Q 126 196 160 218 Q 194 196 178 162 Z" fill="#F97316"/>
          <path d="M 134 134 L 112 166 L 138 158 Z" fill="#EF4444"/>
          <path d="M 186 134 L 208 166 L 182 158 Z" fill="#EF4444"/>
          <rect x="134" y="88" width="52" height="78" rx="14" fill="#F8FAFC"/>
          <path d="M 134 94 Q 160 40 186 94 Z" fill="#EF4444"/>
          <!-- Diff 1: Rocket Window (Circle vs Heart) -->
          ${isRight
            ? `<path d="M 160 136 C 145 125 142 112 152 108 C 157 106 160 112 160 114 C 160 112 163 106 168 108 C 178 112 175 125 160 136 Z" fill="#EC4899"/>`
            : `<circle cx="160" cy="122" r="15" fill="#38BDF8" stroke="#64748B" stroke-width="3"/>`
          }
          <!-- Diff 3: UFO on Right -->
          ${isRight
            ? `<path d="M 240 70 Q 256 48 272 70 Z" fill="#A5F3FC"/>
               <ellipse cx="256" cy="74" rx="28" ry="9" fill="#94A3B8"/>
               <circle cx="242" cy="74" r="3" fill="#FDE047"/>
               <circle cx="256" cy="74" r="3" fill="#FDE047"/>
               <circle cx="270" cy="74" r="3" fill="#FDE047"/>`
            : ``
          }
        `
      },
      {
        id: 'house',
        title: '🏠 彩虹小屋',
        differences: [
          { id: 'rainbow', x: 245, y: 55, r: 36, label: '天空出現一道美麗的彩虹！' },
          { id: 'roof', x: 155, y: 92, r: 36, label: '屋頂變成藍色的了！' },
          { id: 'smoke', x: 202, y: 45, r: 32, label: '煙囪沒有冒煙了！' }
        ],
        render: (isRight) => `
          <rect x="0" y="0" width="320" height="190" fill="#E0F2FE"/>
          <rect x="0" y="190" width="320" height="50" fill="#4ADE80"/>
          <!-- Diff 1: Rainbow on Right -->
          ${isRight
            ? `<path d="M 205 90 A 42 42 0 0 1 290 90" fill="none" stroke="#EF4444" stroke-width="6"/>
               <path d="M 211 90 A 36 36 0 0 1 284 90" fill="none" stroke="#FACC15" stroke-width="6"/>
               <path d="M 217 90 A 30 30 0 0 1 278 90" fill="none" stroke="#3B82F6" stroke-width="6"/>`
            : ``
          }
          <!-- Chimney -->
          <rect x="192" y="64" width="20" height="40" fill="#94A3B8"/>
          <!-- Diff 3: Smoke on Left, missing on Right -->
          ${!isRight
            ? `<circle cx="202" cy="50" r="8" fill="#FFFFFF"/>
               <circle cx="212" cy="36" r="10" fill="#FFFFFF"/>`
            : ``
          }
          <!-- House Wall & Roof -->
          <rect x="95" y="118" width="120" height="76" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/>
          <!-- Diff 2: Roof Color -->
          <polygon points="80,122 155,66 230,122" fill="${isRight ? '#3B82F6' : '#EF4444'}"/>
          <!-- Door & Window -->
          <rect x="115" y="148" width="28" height="46" rx="4" fill="#B45309"/>
          <circle cx="137" cy="172" r="3" fill="#FDE047"/>
          <rect x="162" y="142" width="34" height="30" rx="4" fill="#7DD3FC" stroke="#FFFFFF" stroke-width="3"/>
        `
      },
      {
        id: 'cake',
        title: '🍰 生日派對蛋糕',
        differences: [
          { id: 'candles', x: 160, y: 66, r: 34, label: '蛋糕上的蠟燭少了一根！' },
          { id: 'topping', x: 112, y: 120, r: 32, label: '草莓變成紫色葡萄了！' },
          { id: 'balloon', x: 52, y: 80, r: 34, label: '氣球變成黃色笑臉了！' }
        ],
        render: (isRight) => `
          <rect x="0" y="0" width="320" height="240" fill="#FFF1F2"/>
          <rect x="0" y="200" width="320" height="40" fill="#FDE68A"/>
          <!-- Balloon -->
          <line x1="52" y1="108" x2="52" y2="185" stroke="#64748B" stroke-width="2.5"/>
          <circle cx="52" cy="80" r="24" fill="${isRight ? '#FACC15' : '#EC4899'}"/>
          ${isRight
            ? `<circle cx="44" cy="76" r="2.5" fill="#1E293B"/>
               <circle cx="60" cy="76" r="2.5" fill="#1E293B"/>
               <path d="M 44 86 Q 52 93 60 86" fill="none" stroke="#1E293B" stroke-width="2.5" stroke-linecap="round"/>`
            : ``
          }
          <!-- Cake Base -->
          <rect x="92" y="148" width="136" height="52" rx="10" fill="#FDBA74"/>
          <rect x="106" y="106" width="108" height="44" rx="10" fill="#F9A8D4"/>
          <!-- Frosting -->
          <path d="M 92 154 Q 112 168 132 154 Q 152 168 172 154 Q 192 168 212 154 L 228 154 L 228 148 L 92 148 Z" fill="#FFFFFF"/>
          <!-- Diff 2: Berry on left of cake -->
          <circle cx="114" cy="100" r="10" fill="${isRight ? '#9333EA' : '#EF4444'}"/>
          <circle cx="206" cy="100" r="10" fill="#EF4444"/>
          <!-- Candles (Diff 1: 3 candles on Left, 2 on Right) -->
          <rect x="134" y="72" width="8" height="34" rx="2" fill="#3B82F6"/>
          <ellipse cx="138" cy="64" rx="4" ry="7" fill="#F59E0B"/>
          ${!isRight
            ? `<rect x="156" y="72" width="8" height="34" rx="2" fill="#10B981"/>
               <ellipse cx="160" cy="64" rx="4" ry="7" fill="#F59E0B"/>`
            : ``
          }
          <rect x="178" y="72" width="8" height="34" rx="2" fill="#EC4899"/>
          <ellipse cx="182" cy="64" rx="4" ry="7" fill="#F59E0B"/>
        `
      },
      {
        id: 'dino_forest',
        title: '🦖 恐龍森林',
        differences: [
          { id: 'volcano', x: 256, y: 78, r: 36, label: '後面的小火山冒煙了！' },
          { id: 'egg', x: 230, y: 192, r: 34, label: '恐龍蛋出現裂痕了！' },
          { id: 'spikes', x: 96, y: 102, r: 34, label: '恐龍背上的刺變色了！' }
        ],
        render: (isRight) => `
          <rect x="0" y="0" width="320" height="186" fill="#FEF9C3"/>
          <rect x="0" y="186" width="320" height="54" fill="#86EFAC"/>
          <!-- Volcano -->
          <polygon points="218,186 244,106 270,106 296,186" fill="#78350F"/>
          <polygon points="244,106 250,122 257,114 264,122 270,106" fill="#EF4444"/>
          <!-- Diff 1: Volcano Smoke -->
          ${isRight
            ? `<circle cx="256" cy="88" r="10" fill="#94A3B8"/>
               <circle cx="268" cy="68" r="13" fill="#CBD5E1"/>`
            : ``
          }
          <!-- Cute Dino -->
          <polygon points="96,98 78,86 102,84" fill="${isRight ? '#EC4899' : '#F97316'}"/>
          <polygon points="88,124 68,116 92,108" fill="${isRight ? '#EC4899' : '#F97316'}"/>
          <path d="M 92 150 Q 52 174 44 156 Q 58 188 98 182 L 98 208 L 122 208 L 122 184 L 146 184 L 146 208 L 170 208 L 170 166 Q 186 135 162 108 Q 188 108 190 86 Q 190 64 148 64 Q 112 64 102 98 Q 88 124 92 150 Z" fill="#22C55E"/>
          <circle cx="152" cy="80" r="4.5" fill="#1E293B"/>
          <!-- Dino Egg -->
          <ellipse cx="230" cy="192" rx="18" ry="24" fill="#FFFFFF" stroke="#64748B" stroke-width="3"/>
          <circle cx="222" cy="186" r="4" fill="#38BDF8"/>
          <!-- Diff 2: Crack on Egg -->
          ${isRight
            ? `<polyline points="214,194 224,188 230,196 238,188 246,195" fill="none" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>`
            : ``
          }
        `
      }
    ];
  }

  startChallenge(challenge, onComplete) {
    this.currentChallenge = challenge;
    this.onCompleteCallback = onComplete;
    this.isGameActive = true;
    this.foundIds = new Set();

    // Pick scene based on challenge index or sceneId
    const idx = (challenge && typeof challenge.sceneIndex === 'number')
      ? challenge.sceneIndex % this.scenes.length
      : Math.floor(Math.random() * this.scenes.length);
    this.currentScene = this.scenes[idx];

    this.engine.startChallenge();
    this.renderStage();
    MiniGameEngine.speakMandarin(`${this.currentScene.title.replace(/^[^\u4e00-\u9fa5]+/, '')}，找找看兩張圖有哪三個地方不一樣！`);
  }

  renderStage() {
    this.stageEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'spot-stage';

    // Top Prompt & Progress Bar
    const topBar = document.createElement('div');
    topBar.className = 'spot-topbar';

    const titleBadge = document.createElement('div');
    titleBadge.className = 'spot-title-badge';
    titleBadge.textContent = this.currentScene.title;

    this.progressBadge = document.createElement('div');
    this.progressBadge.className = 'spot-progress-badge';
    this.updateProgressUI();

    const hintBtn = document.createElement('button');
    hintBtn.className = 'spot-hint-btn';
    hintBtn.textContent = '💡 小提示';
    hintBtn.addEventListener('click', () => {
      if (this.audio) this.audio.playClick();
      this.showHint();
    });

    topBar.appendChild(titleBadge);
    topBar.appendChild(this.progressBadge);
    topBar.appendChild(hintBtn);
    container.appendChild(topBar);

    // Sub-hint instruction
    const msgBar = document.createElement('div');
    msgBar.className = 'spot-msg-bar';
    msgBar.id = 'spot-msg-bar';
    msgBar.textContent = '🔍 點點看兩張圖哪裡不一樣？（左右兩邊都可以點喔！）';
    container.appendChild(msgBar);

    // Two Panels Container (Left = Original, Right = Modified)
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

    // Add transparent generous touch hitboxes for every difference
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

    // Gentle miss feedback when tapping empty spots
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

    // Remove any active hint circles
    this.stageEl.querySelectorAll('.spot-hint-ring').forEach(el => el.remove());

    // Draw celebratory green mark on BOTH Left and Right boards
    [this.leftSvg, this.rightSvg].forEach((svg) => {
      if (!svg) return;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.classList.add('spot-found-mark');
      g.innerHTML = `
        <circle cx="${diff.x}" cy="${diff.y}" r="26" fill="rgba(34, 197, 94, 0.2)" stroke="#16A34A" stroke-width="4.5"/>
        <circle cx="${diff.x + 18}" cy="${diff.y - 18}" r="11" fill="#16A34A"/>
        <text x="${diff.x + 18}" y="${diff.y - 14}" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="bold">✓</text>
      `;
      svg.appendChild(g);
    });

    this.updateProgressUI();

    // Check if all 3 differences are found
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

    // Clear existing hint rings
    this.stageEl.querySelectorAll('.spot-hint-ring').forEach(el => el.remove());

    [this.leftSvg, this.rightSvg].forEach((svg) => {
      if (!svg) return;
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      ring.setAttribute('cx', remaining.x);
      ring.setAttribute('cy', remaining.y);
      ring.setAttribute('r', '30');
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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SpotDiffGame };
}
