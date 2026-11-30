/**
 * ColoringGame - 🎨 快樂塗鴉上色 小遊戲
 * Features:
 * - 6 Kid-friendly vector SVG templates (Dinosaur, Rocket, Butterfly, Car, House, Fish)
 * - Tap-to-Fill magic bucket mode + Freehand finger brush mode (touch-action: none)
 * - 12 Candy colors + Eraser with Mandarin voice color readout
 * - Confetti & Star reward on completion
 */
class ColoringGame {
  constructor(stageEl, engine, audio) {
    this.stageEl = stageEl;
    this.engine = engine;
    this.audio = audio;

    this.currentTemplateIndex = 0;
    this.selectedColor = '#FF5252';
    this.selectedColorName = '紅色';
    this.toolMode = 'fill'; // 'fill' | 'brush'
    this.brushSize = 10;

    this.isDrawing = false;
    this.lastPoint = null;
    this.hasColored = false;

    this.canvas = null;
    this.ctx = null;
    this.svgEl = null;
    this.onCompleteCallback = null;
    this.currentChallenge = null;

    // Store bound window listeners so destroy() cleans them up cleanly
    this._onMouseMove = null;
    this._onMouseUp = null;

    this.colors = [
      { hex: '#FF5252', name: '紅色' },
      { hex: '#FF9F43', name: '橘色' },
      { hex: '#FFD32A', name: '黃色' },
      { hex: '#2ECC71', name: '綠色' },
      { hex: '#4BCFFA', name: '天空藍' },
      { hex: '#3B82F6', name: '藍色' },
      { hex: '#9B59B6', name: '紫色' },
      { hex: '#FF6B81', name: '粉紅色' },
      { hex: '#A0522D', name: '咖啡色' },
      { hex: '#FDE68A', name: '淺黃色' },
      { hex: '#1E293B', name: '黑色' },
      { hex: '#FFFFFF', name: '白色橡皮擦' }
    ];

    this.templates = [
      {
        id: 'dino',
        icon: '🦖',
        name: '小恐龍',
        svg: `
          <rect class="colorable-part" x="0" y="0" width="400" height="230" fill="#FFFFFF" stroke="none"/>
          <path class="colorable-part" d="M 0 230 Q 100 215 200 230 T 400 230 L 400 300 L 0 300 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle class="colorable-part" cx="340" cy="52" r="28" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <path class="colorable-part" d="M 55 70 C 40 70 35 52 50 47 C 55 32 80 32 86 46 C 102 46 104 70 86 70 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <polygon class="colorable-part" points="168,95 148,76 178,76" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <polygon class="colorable-part" points="154,128 128,118 158,105" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <polygon class="colorable-part" points="146,162 120,160 144,142" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 155 170 Q 95 215 70 190 Q 90 235 160 225 L 160 260 L 195 260 L 195 230 L 230 230 L 230 260 L 265 260 L 265 210 Q 285 165 255 125 L 250 110 Q 290 112 296 86 Q 298 55 245 52 Q 190 50 175 95 Q 152 135 155 170 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 225 130 Q 268 155 255 208 Q 222 222 208 205 Q 205 160 225 130 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle class="colorable-part" cx="255" cy="92" r="9" fill="#FFFFFF" stroke="#1E293B" stroke-width="3"/>
          <circle cx="242" cy="74" r="6" fill="#1E293B"/>
          <circle cx="244" cy="72" r="2" fill="#FFFFFF"/>
          <path d="M 270 96 Q 282 100 290 92" fill="none" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round"/>
        `
      },
      {
        id: 'rocket',
        icon: '🚀',
        name: '太空火箭',
        svg: `
          <rect class="colorable-part" x="0" y="0" width="400" height="300" fill="#FFFFFF" stroke="none"/>
          <circle class="colorable-part" cx="76" cy="78" r="30" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <ellipse cx="76" cy="78" rx="48" ry="12" transform="rotate(-20 76 78)" fill="none" stroke="#1E293B" stroke-width="4"/>
          <polygon class="colorable-part" points="325,45 332,62 350,62 336,73 341,90 325,80 309,90 314,73 300,62 318,62" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5" stroke-linejoin="round"/>
          <polygon class="colorable-part" points="330,190 335,202 348,202 338,210 342,222 330,215 318,222 322,210 312,202 325,202" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 176 225 Q 168 270 200 288 Q 232 270 224 225 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 155 165 Q 115 190 120 232 L 160 212 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 245 165 Q 285 190 280 232 L 240 212 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 162 95 Q 146 160 162 225 L 238 225 Q 254 160 238 95 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 162 95 Q 200 22 238 95 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <circle class="colorable-part" cx="200" cy="145" r="28" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle class="colorable-part" cx="200" cy="145" r="18" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
        `
      },
      {
        id: 'butterfly',
        icon: '🦋',
        name: '花叢蝴蝶',
        svg: `
          <rect class="colorable-part" x="0" y="0" width="400" height="300" fill="#FFFFFF" stroke="none"/>
          <path class="colorable-part" d="M 188 125 C 125 45 45 75 65 140 C 78 175 140 165 188 148 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <path class="colorable-part" d="M 212 125 C 275 45 355 75 335 140 C 322 175 260 165 212 148 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <path class="colorable-part" d="M 188 152 C 130 165 82 205 112 242 C 140 272 182 225 190 175 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <path class="colorable-part" d="M 212 152 C 270 165 318 205 288 242 C 260 272 218 225 210 175 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle class="colorable-part" cx="112" cy="116" r="20" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <circle class="colorable-part" cx="288" cy="116" r="20" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <circle class="colorable-part" cx="138" cy="212" r="14" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <circle class="colorable-part" cx="262" cy="212" r="14" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <path d="M 192 84 Q 175 45 155 52" fill="none" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
          <path d="M 208 84 Q 225 45 245 52" fill="none" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
          <circle class="colorable-part" cx="152" cy="54" r="7" fill="#FFFFFF" stroke="#1E293B" stroke-width="3"/>
          <circle class="colorable-part" cx="248" cy="54" r="7" fill="#FFFFFF" stroke="#1E293B" stroke-width="3"/>
          <ellipse class="colorable-part" cx="200" cy="162" rx="15" ry="55" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle class="colorable-part" cx="200" cy="96" r="20" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle cx="193" cy="92" r="3.5" fill="#1E293B"/>
          <circle cx="207" cy="92" r="3.5" fill="#1E293B"/>
          <path d="M 194 102 Q 200 108 206 102" fill="none" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>
        `
      },
      {
        id: 'car',
        icon: '🚗',
        name: '快樂小汽車',
        svg: `
          <rect class="colorable-part" x="0" y="0" width="400" height="240" fill="#FFFFFF" stroke="none"/>
          <rect class="colorable-part" x="0" y="240" width="400" height="60" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle class="colorable-part" cx="62" cy="56" r="26" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <path class="colorable-part" d="M 275 72 C 258 72 254 52 270 46 C 276 30 304 30 310 46 C 328 46 330 72 312 72 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <path class="colorable-part" d="M 122 145 L 152 88 Q 200 84 252 88 L 282 145 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 66 155 Q 68 140 90 140 L 315 140 Q 345 142 348 175 L 348 212 Q 348 225 332 225 L 78 225 Q 64 225 66 208 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <polygon class="colorable-part" points="136,140 158,98 196,98 196,140" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5" stroke-linejoin="round"/>
          <polygon class="colorable-part" points="208,140 208,98 244,98 268,140" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5" stroke-linejoin="round"/>
          <ellipse class="colorable-part" cx="336" cy="176" rx="10" ry="14" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <circle class="colorable-part" cx="130" cy="225" r="32" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle class="colorable-part" cx="130" cy="225" r="15" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <circle class="colorable-part" cx="282" cy="225" r="32" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle class="colorable-part" cx="282" cy="225" r="15" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
        `
      },
      {
        id: 'house',
        icon: '🏠',
        name: '夢幻小屋',
        svg: `
          <rect class="colorable-part" x="0" y="0" width="400" height="245" fill="#FFFFFF" stroke="none"/>
          <rect class="colorable-part" x="0" y="245" width="400" height="55" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle class="colorable-part" cx="62" cy="54" r="24" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <rect class="colorable-part" x="236" y="64" width="28" height="52" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <rect class="colorable-part" x="105" y="135" width="175" height="115" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <polygon class="colorable-part" points="86,140 192,58 298,140" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 142 250 L 142 185 Q 165 170 188 185 L 188 250 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle cx="178" cy="218" r="4" fill="#1E293B"/>
          <rect class="colorable-part" x="210" y="168" width="44" height="44" rx="6" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <line x1="232" y1="168" x2="232" y2="212" stroke="#1E293B" stroke-width="3"/>
          <line x1="210" y1="190" x2="254" y2="190" stroke="#1E293B" stroke-width="3"/>
          <rect class="colorable-part" x="328" y="190" width="22" height="60" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <circle class="colorable-part" cx="339" cy="155" r="38" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
        `
      },
      {
        id: 'fish',
        icon: '🐠',
        name: '海底熱帶魚',
        svg: `
          <rect class="colorable-part" x="0" y="0" width="400" height="300" fill="#FFFFFF" stroke="none"/>
          <circle class="colorable-part" cx="315" cy="82" r="14" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <circle class="colorable-part" cx="342" cy="52" r="10" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <circle class="colorable-part" cx="295" cy="48" r="8" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <path class="colorable-part" d="M 45 298 Q 30 250 52 218 Q 70 248 64 298 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <path class="colorable-part" d="M 75 298 Q 68 260 88 232 Q 100 262 94 298 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <polygon class="colorable-part" points="325,222 334,244 358,244 339,258 346,282 325,268 304,282 311,258 292,244 316,244" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 155 102 Q 185 52 225 88 L 215 112 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <path class="colorable-part" d="M 118 150 Q 65 98 62 150 Q 65 202 118 150 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
          <ellipse class="colorable-part" cx="204" cy="152" rx="92" ry="58" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>
          <path class="colorable-part" d="M 162 98 Q 145 152 162 206 L 188 208 Q 172 152 188 96 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <path class="colorable-part" d="M 212 96 Q 196 152 212 208 L 236 205 Q 222 152 236 100 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <path class="colorable-part" d="M 190 162 Q 158 188 182 198 Q 204 190 198 164 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <circle cx="256" cy="136" r="10" fill="#FFFFFF" stroke="#1E293B" stroke-width="3.5"/>
          <circle cx="259" cy="136" r="5" fill="#1E293B"/>
          <path d="M 272 168 Q 286 172 293 160" fill="none" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round"/>
        `
      }
    ];
  }

  startChallenge(challenge, onComplete) {
    this.currentChallenge = challenge;
    this.onCompleteCallback = onComplete;
    this.hasColored = false;
    this.engine.startChallenge();
    this.renderStage();
    MiniGameEngine.speakMandarin('選一個喜歡的顏色，幫圖案畫上漂亮的顏色吧！');
  }

  renderStage() {
    this.stageEl.innerHTML = '';

    const wrapper = document.createElement('div');
    wrapper.className = 'coloring-stage';

    const topBar = document.createElement('div');
    topBar.className = 'coloring-topbar';

    const templateRibbon = document.createElement('div');
    templateRibbon.className = 'coloring-template-ribbon';
    this.templates.forEach((tpl, idx) => {
      const btn = document.createElement('button');
      btn.className = `coloring-tpl-btn ${idx === this.currentTemplateIndex ? 'active' : ''}`;
      btn.innerHTML = `<span>${tpl.icon}</span> ${tpl.name}`;
      btn.addEventListener('click', () => {
        if (this.audio) this.audio.playClick();
        this.currentTemplateIndex = idx;
        this.loadTemplate(idx);
        templateRibbon.querySelectorAll('.coloring-tpl-btn').forEach((b, i) => {
          b.classList.toggle('active', i === idx);
        });
        MiniGameEngine.speakMandarin(`來幫${tpl.name}塗顏色！`);
      });
      templateRibbon.appendChild(btn);
    });

    const toolGroup = document.createElement('div');
    toolGroup.className = 'coloring-tool-group';

    const btnFill = document.createElement('button');
    btnFill.className = `coloring-tool-btn ${this.toolMode === 'fill' ? 'active' : ''}`;
    btnFill.textContent = '🪣 魔法填色';

    const btnBrush = document.createElement('button');
    btnBrush.className = `coloring-tool-btn ${this.toolMode === 'brush' ? 'active' : ''}`;
    btnBrush.textContent = '🖍️ 自由畫筆';

    btnFill.addEventListener('click', () => {
      if (this.audio) this.audio.playClick();
      this.setToolMode('fill', btnFill, btnBrush);
      MiniGameEngine.speakMandarin('魔法填色，點一下就會上色！');
    });

    btnBrush.addEventListener('click', () => {
      if (this.audio) this.audio.playClick();
      this.setToolMode('brush', btnFill, btnBrush);
      MiniGameEngine.speakMandarin('自由畫筆，可以用手指畫畫喔！');
    });

    toolGroup.appendChild(btnFill);
    toolGroup.appendChild(btnBrush);

    topBar.appendChild(templateRibbon);
    topBar.appendChild(toolGroup);
    wrapper.appendChild(topBar);

    const boardWrap = document.createElement('div');
    boardWrap.className = 'coloring-board-wrap';

    const board = document.createElement('div');
    board.className = 'coloring-board';

    this.svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svgEl.setAttribute('viewBox', '0 0 400 300');
    this.svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    this.svgEl.classList.add('coloring-svg');

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'coloring-draw-canvas';
    this.canvas.width = 800;
    this.canvas.height = 600;
    this.ctx = this.canvas.getContext('2d');

    board.appendChild(this.svgEl);
    board.appendChild(this.canvas);
    boardWrap.appendChild(board);
    wrapper.appendChild(boardWrap);

    const palette = document.createElement('div');
    palette.className = 'coloring-palette';
    this.colors.forEach((c) => {
      const swatch = document.createElement('button');
      swatch.className = `coloring-swatch ${c.hex === this.selectedColor ? 'active' : ''} ${c.hex === '#FFFFFF' ? 'eraser' : ''}`;
      swatch.style.backgroundColor = c.hex;
      swatch.title = c.name;
      swatch.setAttribute('aria-label', c.name);
      if (c.hex === '#FFFFFF') swatch.textContent = '🧽';

      swatch.addEventListener('click', () => {
        if (this.audio) this.audio.playClick();
        this.selectedColor = c.hex;
        this.selectedColorName = c.name;
        palette.querySelectorAll('.coloring-swatch').forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        MiniGameEngine.speakMandarin(c.name);
      });
      palette.appendChild(swatch);
    });
    wrapper.appendChild(palette);

    const actions = document.createElement('div');
    actions.className = 'coloring-actions';

    const btnClear = document.createElement('button');
    btnClear.className = 'mg-btn-secondary';
    btnClear.textContent = '🧹 清除重畫';
    btnClear.addEventListener('click', () => {
      if (this.audio) this.audio.playClick();
      this.loadTemplate(this.currentTemplateIndex);
    });

    const btnDone = document.createElement('button');
    btnDone.className = 'mg-btn-primary';
    btnDone.textContent = '🎉 畫好囉！領星星 ⭐';
    btnDone.addEventListener('click', () => {
      this.finishColoring();
    });

    actions.appendChild(btnClear);
    actions.appendChild(btnDone);
    wrapper.appendChild(actions);

    this.stageEl.appendChild(wrapper);

    this.loadTemplate(this.currentTemplateIndex);
    this.bindBrushEvents();
    this.setToolMode(this.toolMode, btnFill, btnBrush);
  }

  setToolMode(mode, btnFill, btnBrush) {
    this.toolMode = mode;
    btnFill.classList.toggle('active', mode === 'fill');
    btnBrush.classList.toggle('active', mode === 'brush');
    if (this.canvas) {
      this.canvas.style.pointerEvents = (mode === 'brush') ? 'auto' : 'none';
    }
  }

  loadTemplate(idx) {
    const tpl = this.templates[idx] || this.templates[0];
    this.svgEl.innerHTML = tpl.svg;

    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    const parts = this.svgEl.querySelectorAll('.colorable-part');
    parts.forEach((part) => {
      part.style.cursor = 'pointer';
      part.addEventListener('click', (e) => {
        if (this.toolMode !== 'fill') return;
        e.stopPropagation();
        part.setAttribute('fill', this.selectedColor);
        this.hasColored = true;
        if (this.audio) this.audio.playClick();
      });
    });
  }

  bindBrushEvents() {
    const getPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * this.canvas.width,
        y: ((clientY - rect.top) / rect.height) * this.canvas.height
      };
    };

    const startDraw = (e) => {
      if (this.toolMode !== 'brush') return;
      e.preventDefault();
      this.isDrawing = true;
      this.hasColored = true;
      const pt = getPos(e);
      this.lastPoint = pt;

      this.ctx.save();
      if (this.selectedColor === '#FFFFFF') {
        this.ctx.globalCompositeOperation = 'destination-out';
        this.ctx.fillStyle = 'rgba(0,0,0,1)';
      } else {
        this.ctx.fillStyle = this.selectedColor;
      }
      this.ctx.beginPath();
      this.ctx.arc(pt.x, pt.y, this.brushSize / 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    };

    const moveDraw = (e) => {
      if (!this.isDrawing || this.toolMode !== 'brush') return;
      if (e.cancelable) e.preventDefault();
      const pt = getPos(e);

      this.ctx.save();
      if (this.selectedColor === '#FFFFFF') {
        this.ctx.globalCompositeOperation = 'destination-out';
        this.ctx.strokeStyle = 'rgba(0,0,0,1)';
        this.ctx.lineWidth = this.brushSize * 2;
      } else {
        this.ctx.strokeStyle = this.selectedColor;
        this.ctx.lineWidth = this.brushSize;
      }
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
      this.ctx.beginPath();
      this.ctx.moveTo(this.lastPoint.x, this.lastPoint.y);
      this.ctx.lineTo(pt.x, pt.y);
      this.ctx.stroke();
      this.ctx.restore();

      this.lastPoint = pt;
    };

    const stopDraw = (e) => {
      if (this.isDrawing) {
        if (e.cancelable) e.preventDefault();
        this.isDrawing = false;
        this.lastPoint = null;
      }
    };

    this._onMouseMove = moveDraw;
    this._onMouseUp = stopDraw;

    this.canvas.addEventListener('mousedown', startDraw);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mouseup', this._onMouseUp);

    this.canvas.addEventListener('touchstart', startDraw, { passive: false });
    this.canvas.addEventListener('touchmove', moveDraw, { passive: false });
    this.canvas.addEventListener('touchend', stopDraw, { passive: false });
  }

  finishColoring() {
    if (this.audio) this.audio.playComplete();
    MiniGameEngine.speakMandarin('哇！你畫得太漂亮了！獲得好多星星！');
    this.engine.recordAttempt(this.currentChallenge || { id: 'coloring', skillId: 'coloring', difficulty: 1 }, true, 1);
    if (this.onCompleteCallback) {
      this.onCompleteCallback(true);
    }
  }

  destroy() {
    this.isDrawing = false;
    if (this._onMouseMove) window.removeEventListener('mousemove', this._onMouseMove);
    if (this._onMouseUp) window.removeEventListener('mouseup', this._onMouseUp);
    if (this.stageEl) this.stageEl.innerHTML = '';
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ColoringGame };
}
