/**
 * DotCopyGame - 📐 點點臨摹畫圖 (運筆能力・空間對稱・專注力訓練)
 * Inspired by preschool dot-grid copy workbooks:
 * - Left board: Example figure on a sky-blue dot grid
 * - Right board: Blank dot grid for the child to copy the exact figure
 * - Features:
 *   - Procedural random connected & symmetrical dot-grid generator + classic recognizable figures (House, Boat, Rocket, Tree, Fish, Crown, Car, Robot)
 *   - 3 Difficulty tiers: 🌱 簡單 (5×5), ⭐ 標準 (6×6), 🚀 挑戰 (7×7)
 *   - Smart Dot-to-Dot Snap mode (auto-splits collinear segments & auto-celebrates when matching!) + Freehand Marker mode
 *   - Undo, Clear, Hint next line, and Random New Pattern buttons
 */
class DotCopyGame {
  constructor(stageEl, engine, audio) {
    this.stageEl = stageEl;
    this.engine = engine;
    this.audio = audio;

    this.difficulty = 'medium'; // 'easy' (5x5), 'medium' (6x6), 'hard' (7x7)
    this.gridSizes = { easy: 5, medium: 6, hard: 7 };
    this.gridSize = 6;

    this.drawMode = 'snap'; // 'snap' | 'freehand'
    this.currentPattern = null; // { title, size, edges: [[r1,c1,r2,c2], ...] }
    this.targetUnitEdges = new Set(); // normalized atomic edge keys

    this.drawnSnapEdges = []; // [{ key, r1, c1, r2, c2 }]
    this.freehandStrokes = []; // [[{x, y}, ...], ...]
    this.activeFreeStroke = null;

    this.isPointerDown = false;
    this.activeDot = null;
    this.hoverDot = null;
    this.hintEdge = null;
    this.hintTimer = null;

    this.leftCanvas = null;
    this.leftCtx = null;
    this.rightCanvas = null;
    this.rightCtx = null;

    this.isGameActive = false;
    this.currentChallenge = null;
    this.onCompleteCallback = null;
    this._onWindowMouseUp = null;
  }

  gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  edgeKey(r1, c1, r2, c2) {
    if (r1 < r2 || (r1 === r2 && c1 <= c2)) {
      return `${r1},${c1}-${r2},${c2}`;
    }
    return `${r2},${c2}-${r1},${c1}`;
  }

  /**
   * Decompose a segment into atomic unit grid steps so swiping across middle dots matches seamlessly
   */
  decomposeSegment(r1, c1, r2, c2) {
    const dr = r2 - r1;
    const dc = c2 - c1;
    if (dr === 0 && dc === 0) return [];
    const g = this.gcd(dr, dc);
    const sr = dr / g;
    const sc = dc / g;
    const units = [];
    for (let k = 0; k < g; k++) {
      const ar = r1 + k * sr;
      const ac = c1 + k * sc;
      const br = r1 + (k + 1) * sr;
      const bc = c1 + (k + 1) * sc;
      units.push({
        key: this.edgeKey(ar, ac, br, bc),
        r1: ar, c1: ac, r2: br, c2: bc
      });
    }
    return units;
  }

  /**
   * Classic 6x6 recognizable workbook figures (normalized to 6x6, adaptable via mirror)
   */
  getPresetTemplates6x6() {
    return [
      {
        title: '🏠 小房子',
        edges: [
          // Roof
          [2, 0, 0, 2], [0, 2, 2, 4], [2, 0, 2, 4],
          // Chimney
          [0, 3, 0, 4], [0, 3, 1, 3], [0, 4, 2, 4],
          // Walls
          [2, 1, 5, 1], [5, 1, 5, 3], [2, 3, 5, 3],
          // Door
          [5, 2, 3, 2], [3, 2, 3, 3]
        ]
      },
      {
        title: '⛵ 小帆船',
        edges: [
          // Hull
          [4, 0, 4, 5], [4, 0, 5, 1], [5, 1, 5, 4], [5, 4, 4, 5],
          // Mast & Sail
          [0, 2, 4, 2], [0, 2, 3, 4], [3, 4, 3, 2]
        ]
      },
      {
        title: '🚀 太空火箭',
        edges: [
          // Nose cone
          [0, 2, 1, 1], [0, 2, 1, 3],
          // Body
          [1, 1, 4, 1], [1, 3, 4, 3], [4, 1, 4, 3],
          // Left & Right Fins
          [3, 1, 4, 0], [4, 0, 4, 1],
          [3, 3, 4, 4], [4, 4, 4, 3],
          // Flame
          [4, 1, 5, 2], [5, 2, 4, 3]
        ]
      },
      {
        title: '🎄 聖誕樹',
        edges: [
          // Top tier
          [0, 2, 2, 1], [0, 2, 2, 3], [2, 1, 2, 3],
          // Bottom tier
          [2, 2, 4, 0], [2, 2, 4, 4], [4, 0, 4, 4],
          // Trunk
          [4, 2, 5, 2]
        ]
      },
      {
        title: '🐟 小魚兒',
        edges: [
          // Body diamond
          [2, 1, 1, 2], [1, 2, 2, 4], [2, 4, 3, 2], [3, 2, 2, 1],
          // Tail
          [2, 4, 1, 5], [1, 5, 3, 5], [3, 5, 2, 4]
        ]
      },
      {
        title: '👑 小皇冠',
        edges: [
          [4, 0, 1, 0], [1, 0, 3, 1], [3, 1, 1, 2],
          [1, 2, 3, 3], [3, 3, 1, 4], [1, 4, 4, 4],
          [4, 0, 4, 4]
        ]
      },
      {
        title: '🦋 花蝴蝶',
        edges: [
          // Body
          [1, 2, 4, 2],
          // Left wing
          [2, 2, 1, 0], [1, 0, 3, 0], [3, 0, 2, 2],
          [3, 2, 4, 1], [4, 1, 3, 0],
          // Right wing
          [2, 2, 1, 4], [1, 4, 3, 4], [3, 4, 2, 2],
          [3, 2, 4, 3], [4, 3, 3, 4]
        ]
      },
      {
        title: '🤖 機器人',
        edges: [
          // Antenna
          [0, 2, 1, 2],
          // Head
          [1, 1, 1, 3], [1, 3, 2, 3], [2, 3, 2, 1], [2, 1, 1, 1],
          // Body
          [2, 1, 4, 1], [4, 1, 4, 3], [4, 3, 2, 3],
          // Arms
          [3, 1, 2, 0], [3, 3, 2, 4],
          // Legs
          [4, 1, 5, 1], [4, 3, 5, 3]
        ]
      }
    ];
  }

  /**
   * Procedural Random Dot-Grid Pattern Generator
   * Creates either a symmetric butterfly/crown/geometric shape OR a random connected polyline/polygon
   */
  generateRandomPattern(size) {
    // On 6x6, 40% chance to pick a classic picture (with random horizontal mirror & random col shift!)
    if (size === 6 && Math.random() < 0.4) {
      const presets = this.getPresetTemplates6x6();
      const tpl = presets[Math.floor(Math.random() * presets.length)];
      const mirror = Math.random() < 0.5;
      const shiftC = Math.random() < 0.5 ? 1 : 0;

      const edges = tpl.edges.map(([r1, c1, r2, c2]) => {
        let nc1 = mirror ? (5 - c1) : c1;
        let nc2 = mirror ? (5 - c2) : c2;
        return [r1, Math.min(5, Math.max(0, nc1 + (mirror ? 0 : shiftC))), r2, Math.min(5, Math.max(0, nc2 + (mirror ? 0 : shiftC)))];
      }).map(([r1, c1, r2, c2]) => {
        // Keep exact bounds check
        if (c1 < 0 || c1 >= size || c2 < 0 || c2 >= size) return [r1, 0, r2, 0];
        return [r1, c1, r2, c2];
      });

      // Fallback cleanly to exact preset if shift went out of bounds
      const valid = tpl.edges.every(([, c1, , c2]) => (c1 + shiftC < size && c2 + shiftC < size));
      const finalEdges = valid && !mirror
        ? tpl.edges.map(([r1, c1, r2, c2]) => [r1, c1 + shiftC, r2, c2 + shiftC])
        : (mirror ? tpl.edges.map(([r1, c1, r2, c2]) => [r1, 5 - c1, r2, 5 - c2]) : tpl.edges);

      return { title: tpl.title, size, edges: finalEdges };
    }

    // Otherwise procedurally generate a brand-new symmetric or random connected path!
    const useSymmetric = Math.random() < 0.6;
    if (useSymmetric) {
      return this.generateSymmetricPattern(size);
    }
    return this.generateConnectedWalkPattern(size);
  }

  generateSymmetricPattern(size) {
    const mid = Math.floor(size / 2);
    const stepCount = size === 5 ? 4 : (size === 6 ? 5 : 6);
    const edges = [];

    // Start near top-center
    let r = Math.floor(Math.random() * 2);
    let c = mid - 1;
    if (c < 0) c = 0;

    // Optionally connect top across symmetry axis
    if (size % 2 === 1) {
      c = mid;
    }

    const visited = new Set([`${r},${c}`]);
    for (let i = 0; i < stepCount; i++) {
      const candidates = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc <= Math.floor((size - 1) / 2)) {
            if (!visited.has(`${nr},${nc}`) || i === stepCount - 1) {
              candidates.push({ nr, nc });
            }
          }
        }
      }
      if (candidates.length === 0) break;
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      edges.push([r, c, pick.nr, pick.nc]);
      const mirrorC1 = size - 1 - c;
      const mirrorC2 = size - 1 - pick.nc;
      if (!(c === mirrorC1 && pick.nc === mirrorC2)) {
        edges.push([r, mirrorC1, pick.nr, mirrorC2]);
      }
      r = pick.nr;
      c = pick.nc;
      visited.add(`${r},${c}`);
    }

    // Ensure at least 4 edges
    if (edges.length < 4) {
      return this.generateConnectedWalkPattern(size);
    }

    return {
      title: '✨ 魔法對稱圖形',
      size,
      edges
    };
  }

  generateConnectedWalkPattern(size) {
    const targetSteps = size === 5 ? 5 : (size === 6 ? 7 : 9);
    const edges = [];
    const usedKeys = new Set();

    let r = Math.floor(Math.random() * (size - 2)) + 1;
    let c = Math.floor(Math.random() * (size - 2)) + 1;
    const startR = r;
    const startC = c;

    for (let i = 0; i < targetSteps; i++) {
      const candidates = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
            const key = this.edgeKey(r, c, nr, nc);
            if (!usedKeys.has(key)) {
              candidates.push({ nr, nc, key });
            }
          }
        }
      }
      if (candidates.length === 0) break;
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      edges.push([r, c, pick.nr, pick.nc]);
      usedKeys.add(pick.key);
      r = pick.nr;
      c = pick.nc;
    }

    // Close loop if adjacent to start and > 3 edges
    if (edges.length >= 3 && Math.abs(r - startR) <= 1 && Math.abs(c - startC) <= 1 && !(r === startR && c === startC)) {
      const closeKey = this.edgeKey(r, c, startR, startC);
      if (!usedKeys.has(closeKey)) {
        edges.push([r, c, startR, startC]);
      }
    }

    return {
      title: '🎨 創意連線圖形',
      size,
      edges
    };
  }

  startChallenge(challenge, onComplete) {
    this.currentChallenge = challenge;
    this.onCompleteCallback = onComplete;
    this.isGameActive = true;

    if (challenge && challenge.difficultyTier && this.gridSizes[challenge.difficultyTier]) {
      this.difficulty = challenge.difficultyTier;
    }

    this.engine.startChallenge();
    this.initPuzzle();
    this.renderStage();
    MiniGameEngine.speakMandarin('看看左邊的圖案，在右邊點點上畫出一樣的圖形吧！');
  }

  initPuzzle() {
    this.gridSize = this.gridSizes[this.difficulty] || 6;
    this.currentPattern = this.generateRandomPattern(this.gridSize);

    this.targetUnitEdges = new Set();
    this.currentPattern.edges.forEach(([r1, c1, r2, c2]) => {
      this.decomposeSegment(r1, c1, r2, c2).forEach(u => this.targetUnitEdges.add(u.key));
    });

    this.drawnSnapEdges = [];
    this.freehandStrokes = [];
    this.activeFreeStroke = null;
    this.activeDot = null;
    this.hoverDot = null;
    this.clearHint();
  }

  renderStage() {
    this.stageEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'dotcopy-stage';

    // Top Bar
    const topBar = document.createElement('div');
    topBar.className = 'dotcopy-topbar';

    const roundPrefix = (this.engine && this.engine.sessionTotalChallenges > 1)
      ? `第 ${this.engine.currentChallengeIndex}/${this.engine.sessionTotalChallenges} 關 · `
      : '';

    const titleBadge = document.createElement('div');
    titleBadge.className = 'dotcopy-title-badge';
    titleBadge.id = 'dotcopy-title-badge';
    titleBadge.textContent = `${roundPrefix}${this.currentPattern.title}`;

    // Difficulty Pills
    const diffGroup = document.createElement('div');
    diffGroup.className = 'dotcopy-pill-group';
    [
      { id: 'easy', label: '🌱 5×5' },
      { id: 'medium', label: '⭐ 6×6' },
      { id: 'hard', label: '🚀 7×7' }
    ].forEach((tier) => {
      const btn = document.createElement('button');
      btn.className = `dotcopy-pill-btn ${this.difficulty === tier.id ? 'active' : ''}`;
      btn.textContent = tier.label;
      btn.addEventListener('click', () => {
        if (!this.isGameActive) return;
        if (this.audio) this.audio.playClick();
        this.difficulty = tier.id;
        this.initPuzzle();
        this.renderStage();
      });
      diffGroup.appendChild(btn);
    });

    // Mode Switcher (Snap vs Freehand)
    const modeGroup = document.createElement('div');
    modeGroup.className = 'dotcopy-pill-group';
    [
      { id: 'snap', label: '📍 點點連線' },
      { id: 'freehand', label: '🖍️ 自由手寫' }
    ].forEach((m) => {
      const btn = document.createElement('button');
      btn.className = `dotcopy-pill-btn mode ${this.drawMode === m.id ? 'active' : ''}`;
      btn.textContent = m.label;
      btn.addEventListener('click', () => {
        if (!this.isGameActive) return;
        if (this.audio) this.audio.playClick();
        this.drawMode = m.id;
        modeGroup.querySelectorAll('.dotcopy-pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.updateMessageBar();
      });
      modeGroup.appendChild(btn);
    });

    topBar.appendChild(titleBadge);
    topBar.appendChild(diffGroup);
    topBar.appendChild(modeGroup);
    container.appendChild(topBar);

    // Status / Message Bar
    const msgBar = document.createElement('div');
    msgBar.className = 'dotcopy-msg-bar';
    msgBar.id = 'dotcopy-msg-bar';
    container.appendChild(msgBar);

    // Side-by-Side Dot Grids
    const boardsRow = document.createElement('div');
    boardsRow.className = 'dotcopy-boards-row';

    // Left Board (Example)
    const leftPanel = document.createElement('div');
    leftPanel.className = 'dotcopy-panel';
    const leftLabel = document.createElement('div');
    leftLabel.className = 'dotcopy-panel-label';
    leftLabel.textContent = '👀 左邊範例圖（照著畫）';

    this.leftCanvas = document.createElement('canvas');
    this.leftCanvas.className = 'dotcopy-canvas example';
    this.leftCanvas.width = 420;
    this.leftCanvas.height = 420;
    this.leftCtx = this.leftCanvas.getContext('2d');

    leftPanel.appendChild(leftLabel);
    leftPanel.appendChild(this.leftCanvas);

    // Right Board (Blank Interactive Dot Grid)
    const rightPanel = document.createElement('div');
    rightPanel.className = 'dotcopy-panel';
    const rightLabel = document.createElement('div');
    rightLabel.className = 'dotcopy-panel-label';
    rightLabel.textContent = '✏️ 右邊畫板（請在點點上畫圖）';

    this.rightCanvas = document.createElement('canvas');
    this.rightCanvas.className = 'dotcopy-canvas interactive';
    this.rightCanvas.width = 420;
    this.rightCanvas.height = 420;
    this.rightCtx = this.rightCanvas.getContext('2d');

    rightPanel.appendChild(rightLabel);
    rightPanel.appendChild(this.rightCanvas);

    boardsRow.appendChild(leftPanel);
    boardsRow.appendChild(rightPanel);
    container.appendChild(boardsRow);

    // Bottom Actions
    const actionsBar = document.createElement('div');
    actionsBar.className = 'dotcopy-actions';

    const btnUndo = document.createElement('button');
    btnUndo.className = 'mg-btn-secondary';
    btnUndo.textContent = '↩️ 退回一筆';
    btnUndo.addEventListener('click', () => {
      if (!this.isGameActive) return;
      if (this.audio) this.audio.playClick();
      if (this.drawMode === 'snap') {
        this.drawnSnapEdges.pop();
      } else {
        this.freehandStrokes.pop();
      }
      this.drawRightBoard();
      this.updateMessageBar();
    });

    const btnClear = document.createElement('button');
    btnClear.className = 'mg-btn-secondary';
    btnClear.textContent = '🧹 清除重畫';
    btnClear.addEventListener('click', () => {
      if (!this.isGameActive) return;
      if (this.audio) this.audio.playClick();
      this.drawnSnapEdges = [];
      this.freehandStrokes = [];
      this.activeDot = null;
      this.drawRightBoard();
      this.updateMessageBar();
    });

    const btnNew = document.createElement('button');
    btnNew.className = 'dotcopy-btn-new';
    btnNew.textContent = '🔀 換一張新圖';
    btnNew.addEventListener('click', () => {
      if (!this.isGameActive) return;
      if (this.audio) this.audio.playClick();
      this.initPuzzle();
      this.renderStage();
      MiniGameEngine.speakMandarin('換好新題目囉！照著左邊畫畫看！');
    });

    const btnHint = document.createElement('button');
    btnHint.className = 'dotcopy-btn-hint';
    btnHint.textContent = '💡 提示';
    btnHint.addEventListener('click', () => {
      if (!this.isGameActive) return;
      if (this.audio) this.audio.playClick();
      this.showHint();
    });

    const btnDone = document.createElement('button');
    btnDone.className = 'mg-btn-primary';
    btnDone.textContent = '🎉 畫好囉！';
    btnDone.addEventListener('click', () => {
      if (!this.isGameActive) return;
      this.handleVictory();
    });

    actionsBar.appendChild(btnUndo);
    actionsBar.appendChild(btnClear);
    actionsBar.appendChild(btnNew);
    actionsBar.appendChild(btnHint);
    actionsBar.appendChild(btnDone);
    container.appendChild(actionsBar);

    this.stageEl.appendChild(container);

    this.bindRightCanvasEvents();
    this.drawLeftBoard();
    this.drawRightBoard();
    this.updateMessageBar();
  }

  getDotCenter(r, c, canvasSize = 420) {
    const pad = 42;
    const step = (canvasSize - pad * 2) / (this.gridSize - 1);
    return {
      x: pad + c * step,
      y: pad + r * step
    };
  }

  getNearestDot(px, py, maxRadius = 26) {
    let best = null;
    let bestDist = maxRadius;
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const pt = this.getDotCenter(r, c);
        const d = Math.hypot(px - pt.x, py - pt.y);
        if (d < bestDist) {
          bestDist = d;
          best = { r, c, x: pt.x, y: pt.y };
        }
      }
    }
    return best;
  }

  bindRightCanvasEvents() {
    const getPos = (e) => {
      const rect = this.rightCanvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * this.rightCanvas.width,
        y: ((clientY - rect.top) / rect.height) * this.rightCanvas.height
      };
    };

    const onStart = (e) => {
      if (!this.isGameActive) return;
      if (e.cancelable) e.preventDefault();
      this.isPointerDown = true;
      const pos = getPos(e);

      if (this.drawMode === 'freehand') {
        this.activeFreeStroke = [pos];
        this.freehandStrokes.push(this.activeFreeStroke);
        this.drawRightBoard();
      } else {
        const dot = this.getNearestDot(pos.x, pos.y, 34);
        if (dot) {
          this.activeDot = dot;
          this.hoverDot = dot;
          this.drawRightBoard();
        }
      }
    };

    const onMove = (e) => {
      if (!this.isPointerDown || !this.isGameActive) return;
      if (e.cancelable) e.preventDefault();
      const pos = getPos(e);

      if (this.drawMode === 'freehand') {
        if (this.activeFreeStroke) {
          this.activeFreeStroke.push(pos);
          this.drawRightBoard();
        }
      } else {
        const dot = this.getNearestDot(pos.x, pos.y, 28);
        if (dot && this.activeDot && (dot.r !== this.activeDot.r || dot.c !== this.activeDot.c)) {
          this.addSnapSegment(this.activeDot.r, this.activeDot.c, dot.r, dot.c);
          this.activeDot = dot;
        } else if (dot && !this.activeDot) {
          this.activeDot = dot;
        }
        this.hoverDot = pos;
        this.drawRightBoard();
      }
    };

    const onEnd = () => {
      if (!this.isPointerDown) return;
      this.isPointerDown = false;
      this.activeFreeStroke = null;
      this.activeDot = null;
      this.hoverDot = null;
      this.drawRightBoard();
    };

    this.rightCanvas.addEventListener('mousedown', onStart);
    this.rightCanvas.addEventListener('mousemove', onMove);
    this._onWindowMouseUp = onEnd;
    window.addEventListener('mouseup', this._onWindowMouseUp);

    this.rightCanvas.addEventListener('touchstart', onStart, { passive: false });
    this.rightCanvas.addEventListener('touchmove', onMove, { passive: false });
    this.rightCanvas.addEventListener('touchend', onEnd);
  }

  addSnapSegment(r1, c1, r2, c2) {
    const units = this.decomposeSegment(r1, c1, r2, c2);
    let added = false;
    units.forEach((u) => {
      if (!this.drawnSnapEdges.some(e => e.key === u.key)) {
        this.drawnSnapEdges.push(u);
        added = true;
      }
    });

    if (added) {
      if (this.audio) this.audio.playClick();
      this.clearHint();
      this.updateMessageBar();
      this.checkSnapCompletion();
    }
  }

  checkSnapCompletion() {
    if (this.targetUnitEdges.size === 0) return;
    const drawnKeys = new Set(this.drawnSnapEdges.map(e => e.key));
    let matched = 0;
    this.targetUnitEdges.forEach((k) => {
      if (drawnKeys.has(k)) matched++;
    });

    if (matched >= this.targetUnitEdges.size) {
      this.handleVictory();
    }
  }

  updateMessageBar() {
    const msgBar = document.getElementById('dotcopy-msg-bar');
    if (!msgBar) return;

    if (this.drawMode === 'freehand') {
      msgBar.textContent = '🖍️ 自由手寫模式：像拿彩色筆一樣在右邊照著畫，畫好按「🎉 畫好囉！」';
      return;
    }

    const drawnKeys = new Set(this.drawnSnapEdges.map(e => e.key));
    let matched = 0;
    this.targetUnitEdges.forEach((k) => {
      if (drawnKeys.has(k)) matched++;
    });

    msgBar.textContent = `📍 點點連線進度：${matched} / ${this.targetUnitEdges.size} 段（手指滑過點點就會自動連起來！）`;
  }

  showHint() {
    const drawnKeys = new Set(this.drawnSnapEdges.map(e => e.key));
    let missingUnit = null;

    for (const [r1, c1, r2, c2] of this.currentPattern.edges) {
      const units = this.decomposeSegment(r1, c1, r2, c2);
      for (const u of units) {
        if (!drawnKeys.has(u.key)) {
          missingUnit = u;
          break;
        }
      }
      if (missingUnit) break;
    }

    if (!missingUnit) return;
    this.hintEdge = missingUnit;
    this.drawRightBoard();
    MiniGameEngine.speakMandarin('看看閃亮的綠色線條，照著連起來喔！');

    if (this.hintTimer) clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => {
      this.hintEdge = null;
      this.drawRightBoard();
    }, 3000);
  }

  clearHint() {
    this.hintEdge = null;
    if (this.hintTimer) {
      clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
  }

  drawGridBackground(ctx, size = 420) {
    // Workbook Soft Sky-Blue Square Background (matches uploaded workbook style!)
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(0, 0, size, size);

    // Subtle inner frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, size - 20, size - 20);
  }

  drawDots(ctx) {
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const pt = this.getDotCenter(r, c);
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawLeftBoard() {
    if (!this.leftCtx || !this.currentPattern) return;
    const ctx = this.leftCtx;
    ctx.clearRect(0, 0, 420, 420);
    this.drawGridBackground(ctx);

    // Draw warm orange/coral workbook example lines
    ctx.save();
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    this.currentPattern.edges.forEach(([r1, c1, r2, c2]) => {
      const p1 = this.getDotCenter(r1, c1);
      const p2 = this.getDotCenter(r2, c2);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });
    ctx.restore();

    this.drawDots(ctx);
  }

  drawRightBoard() {
    if (!this.rightCtx) return;
    const ctx = this.rightCtx;
    ctx.clearRect(0, 0, 420, 420);
    this.drawGridBackground(ctx);

    // Hint Line
    if (this.hintEdge) {
      const h1 = this.getDotCenter(this.hintEdge.r1, this.hintEdge.c1);
      const h2 = this.getDotCenter(this.hintEdge.r2, this.hintEdge.c2);
      ctx.save();
      ctx.strokeStyle = '#22C55E';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(h1.x, h1.y);
      ctx.lineTo(h2.x, h2.y);
      ctx.stroke();
      ctx.restore();
    }

    // Drawn Snap Lines
    ctx.save();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.drawnSnapEdges.forEach((edge) => {
      const p1 = this.getDotCenter(edge.r1, edge.c1);
      const p2 = this.getDotCenter(edge.r2, edge.c2);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });
    ctx.restore();

    // Active Snap Preview Line
    if (this.drawMode === 'snap' && this.activeDot && this.hoverDot) {
      ctx.save();
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.activeDot.x, this.activeDot.y);
      ctx.lineTo(this.hoverDot.x, this.hoverDot.y);
      ctx.stroke();
      ctx.restore();
    }

    // Freehand Marker Strokes
    ctx.save();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.freehandStrokes.forEach((stroke) => {
      if (stroke.length === 1) {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(stroke[0].x, stroke[0].y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (stroke.length > 1) {
        ctx.beginPath();
        ctx.moveTo(stroke[0].x, stroke[0].y);
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x, stroke[i].y);
        }
        ctx.stroke();
      }
    });
    ctx.restore();

    this.drawDots(ctx);

    // Active Dot Glow
    if (this.activeDot) {
      ctx.save();
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(this.activeDot.x, this.activeDot.y, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  handleVictory() {
    this.isGameActive = false;
    this.isPointerDown = false;
    this.clearHint();
    if (this.audio) this.audio.playComplete();

    const msgBar = document.getElementById('dotcopy-msg-bar');
    if (msgBar) msgBar.textContent = '🎉 太棒了！你畫得跟左邊一模一樣喔！';

    MiniGameEngine.speakMandarin('太棒了！你畫得跟左邊一模一樣！');
    this.engine.recordAttempt(this.currentChallenge || { id: 'dot_copy', skillId: 'dot_copy', difficulty: this.gridSize }, true, 1);

    setTimeout(() => {
      if (this.onCompleteCallback) this.onCompleteCallback(true);
    }, 1100);
  }

  destroy() {
    this.isGameActive = false;
    this.isPointerDown = false;
    this.clearHint();
    if (this._onWindowMouseUp) window.removeEventListener('mouseup', this._onWindowMouseUp);
    if (this.stageEl) this.stageEl.innerHTML = '';
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DotCopyGame };
}
