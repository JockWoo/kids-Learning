/**
 * DotCopyGame - 📐 點點臨摹畫圖 (真實物體圖庫＋隨機變化引擎)
 * Every generated pattern is a recognizable real-world object (House, Boat, Car, Plane, Fish,
 * Butterfly, Cat, Ice Cream, Cake, Umbrella, etc.) with parametric variations, mirroring, and grid shifts!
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
    this.currentPattern = null; // { id, title, size, edges: [[r1,c1,r2,c2], ...] }
    this.targetUnitEdges = new Set();

    this.drawnSnapEdges = [];
    this.freehandStrokes = [];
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
   * 22 Recognizable Real-World Object Blueprints with Parametric Variations!
   * Each blueprint specifies minSize (5 or 6) and a builder(size) returning { id, title, edges }.
   */
  getObjectBlueprints() {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    return [
      {
        id: 'house',
        minSize: 5,
        build: () => {
          const hasChimney = Math.random() < 0.75;
          const doorCol = pick([1, 2]);
          const edges = [
            // Roof
            [2, 0, 0, 2], [0, 2, 2, 4], [2, 0, 2, 4],
            // Walls
            [2, 1, 4, 1], [4, 1, 4, 3], [2, 3, 4, 3],
            // Door
            [4, doorCol, 3, doorCol], [3, doorCol, 3, doorCol + 1], [3, doorCol + 1, 4, doorCol + 1]
          ];
          if (hasChimney) {
            edges.push([0, 3, 0, 4], [0, 3, 1, 3], [0, 4, 2, 4]);
          }
          return { id: 'house', title: '🏠 小房子', edges };
        }
      },
      {
        id: 'tall_house',
        minSize: 6,
        build: () => {
          const hasWindow = Math.random() < 0.7;
          const edges = [
            [2, 0, 0, 2], [0, 2, 2, 4], [2, 0, 2, 4],
            [0, 3, 0, 4], [0, 3, 1, 3], [0, 4, 2, 4],
            [2, 1, 5, 1], [5, 1, 5, 3], [2, 3, 5, 3],
            [5, 2, 3, 2], [3, 2, 3, 3]
          ];
          if (hasWindow) {
            edges.push([3, 1, 4, 1]); // window accent on wall
          }
          return { id: 'tall_house', title: '🏡 雙層小屋', edges };
        }
      },
      {
        id: 'boat',
        minSize: 5,
        build: () => {
          const hasFlag = Math.random() < 0.6;
          const edges = [
            // Hull
            [3, 0, 3, 4], [3, 0, 4, 1], [4, 1, 4, 3], [4, 3, 3, 4],
            // Mast & Sail
            [0, 2, 3, 2], [0, 2, 2, 4], [2, 4, 2, 2]
          ];
          if (hasFlag) {
            edges.push([0, 2, 0, 1], [0, 1, 1, 2]);
          }
          return { id: 'boat', title: '⛵ 小帆船', edges };
        }
      },
      {
        id: 'car',
        minSize: 5,
        build: () => {
          const edges = [
            // Cabin
            [2, 1, 1, 2], [1, 2, 1, 3], [1, 3, 2, 4],
            // Body
            [2, 0, 2, 4], [2, 0, 3, 0], [3, 0, 3, 4], [3, 4, 2, 4],
            // Wheels (diamond/square)
            [3, 1, 4, 1], [3, 3, 4, 3]
          ];
          return { id: 'car', title: '🚗 小汽車', edges };
        }
      },
      {
        id: 'truck',
        minSize: 6,
        build: () => {
          const edges = [
            // Cargo box
            [1, 0, 1, 3], [1, 3, 4, 3], [4, 3, 4, 0], [4, 0, 1, 0],
            // Cab
            [2, 3, 2, 4], [2, 4, 3, 5], [3, 5, 4, 5], [4, 5, 4, 3],
            // Wheels
            [4, 1, 5, 1], [4, 4, 5, 4]
          ];
          return { id: 'truck', title: '🚚 小貨車', edges };
        }
      },
      {
        id: 'train',
        minSize: 6,
        build: () => {
          const edges = [
            // Smokestack
            [0, 1, 1, 1], [0, 1, 0, 2], [0, 2, 2, 2],
            // Engine body
            [2, 0, 2, 3], [2, 0, 4, 0], [4, 0, 4, 5],
            // Cabin
            [1, 3, 1, 5], [1, 5, 4, 5], [1, 3, 4, 3],
            // Wheels
            [4, 1, 5, 1], [4, 4, 5, 4]
          ];
          return { id: 'train', title: '🚂 小火車', edges };
        }
      },
      {
        id: 'rocket',
        minSize: 5,
        build: () => {
          const hasFlame = Math.random() < 0.7;
          const edges = [
            [0, 2, 1, 1], [0, 2, 1, 3],
            [1, 1, 3, 1], [1, 3, 3, 3], [3, 1, 3, 3],
            [2, 1, 3, 0], [3, 0, 3, 1],
            [2, 3, 3, 4], [3, 4, 3, 3]
          ];
          if (hasFlame) {
            edges.push([3, 1, 4, 2], [4, 2, 3, 3]);
          }
          return { id: 'rocket', title: '🚀 太空火箭', edges };
        }
      },
      {
        id: 'plane',
        minSize: 5,
        build: () => ({
          id: 'plane',
          title: '✈️ 小飛機',
          edges: [
            // Fuselage
            [2, 0, 2, 4],
            // Wings
            [0, 2, 4, 2], [0, 2, 2, 3], [4, 2, 2, 3],
            // Tail
            [1, 0, 2, 1], [2, 0, 1, 0]
          ]
        })
      },
      {
        id: 'fish',
        minSize: 5,
        build: () => ({
          id: 'fish',
          title: '🐟 小魚兒',
          edges: [
            [2, 0, 1, 1], [1, 1, 2, 3], [2, 3, 3, 1], [3, 1, 2, 0],
            [2, 3, 1, 4], [1, 4, 3, 4], [3, 4, 2, 3]
          ]
        })
      },
      {
        id: 'butterfly',
        minSize: 5,
        build: () => {
          const hasAntenna = Math.random() < 0.7;
          const edges = [
            [1, 2, 4, 2],
            [2, 2, 1, 0], [1, 0, 3, 0], [3, 0, 2, 2],
            [3, 2, 4, 1], [4, 1, 3, 0],
            [2, 2, 1, 4], [1, 4, 3, 4], [3, 4, 2, 2],
            [3, 2, 4, 3], [4, 3, 3, 4]
          ];
          if (hasAntenna) {
            edges.push([1, 2, 0, 1], [1, 2, 0, 3]);
          }
          return { id: 'butterfly', title: '🦋 花蝴蝶', edges };
        }
      },
      {
        id: 'cat',
        minSize: 5,
        build: () => ({
          id: 'cat',
          title: '🐱 小貓咪',
          edges: [
            // Ears
            [2, 1, 0, 1], [0, 1, 1, 2], [1, 2, 1, 3], [1, 3, 0, 4], [0, 4, 2, 4],
            // Face
            [2, 1, 4, 2], [4, 2, 4, 3], [4, 3, 2, 4],
            // Whiskers
            [3, 0, 3, 1], [3, 4, 3, 5]
          ].map(([r1, c1, r2, c2]) => [r1, Math.min(4, c1), r2, Math.min(4, c2)])
            .filter(([r1, c1, r2, c2]) => !(r1 === r2 && c1 === c2))
        })
      },
      {
        id: 'duck',
        minSize: 6,
        build: () => ({
          id: 'duck',
          title: '🐥 小鴨子',
          edges: [
            // Beak
            [2, 0, 2, 1], [2, 1, 1, 1],
            // Head
            [1, 1, 0, 2], [0, 2, 1, 3], [1, 3, 2, 2],
            // Body
            [2, 2, 3, 4], [3, 4, 2, 5], [2, 5, 4, 4], [4, 4, 4, 2], [4, 2, 2, 1],
            // Legs
            [4, 2, 5, 2], [4, 3, 5, 3]
          ]
        })
      },
      {
        id: 'tree',
        minSize: 5,
        build: () => ({
          id: 'tree',
          title: '🎄 聖誕樹',
          edges: [
            [0, 2, 2, 1], [0, 2, 2, 3], [2, 1, 2, 3],
            [2, 2, 3, 0], [2, 2, 3, 4], [3, 0, 3, 4],
            [3, 2, 4, 2]
          ]
        })
      },
      {
        id: 'mushroom',
        minSize: 5,
        build: () => ({
          id: 'mushroom',
          title: '🍄 大蘑菇',
          edges: [
            // Cap
            [2, 0, 0, 2], [0, 2, 2, 4], [2, 0, 2, 4],
            // Stem
            [2, 1, 4, 1], [4, 1, 4, 3], [4, 3, 2, 3]
          ]
        })
      },
      {
        id: 'flower',
        minSize: 5,
        build: () => {
          const leafRight = Math.random() < 0.5;
          const edges = [
            // Tulip cup
            [0, 1, 2, 1], [2, 1, 2, 3], [2, 3, 0, 3],
            [0, 1, 1, 2], [1, 2, 0, 3],
            // Stem
            [2, 2, 4, 2]
          ];
          if (leafRight) {
            edges.push([4, 2, 3, 4], [3, 4, 4, 3]);
          } else {
            edges.push([4, 2, 3, 0], [3, 0, 4, 1]);
          }
          return { id: 'flower', title: '🌷 鬱金香花', edges };
        }
      },
      {
        id: 'umbrella',
        minSize: 5,
        build: () => ({
          id: 'umbrella',
          title: '☂️ 小雨傘',
          edges: [
            [2, 0, 0, 2], [0, 2, 2, 4], [2, 0, 2, 4],
            [2, 2, 4, 2], [4, 2, 4, 1], [4, 1, 3, 1]
          ]
        })
      },
      {
        id: 'icecream',
        minSize: 5,
        build: () => ({
          id: 'icecream',
          title: '🍦 冰淇淋甜筒',
          edges: [
            // Scoop
            [2, 1, 1, 1], [1, 1, 0, 2], [0, 2, 1, 3], [1, 3, 2, 3], [2, 1, 2, 3],
            // Cone
            [2, 1, 4, 2], [4, 2, 2, 3]
          ]
        })
      },
      {
        id: 'cake',
        minSize: 5,
        build: () => {
          const candles = pick([1, 2]);
          const edges = [
            // Base
            [2, 0, 2, 4], [2, 4, 4, 4], [4, 4, 4, 0], [4, 0, 2, 0]
          ];
          if (candles === 1) {
            edges.push([2, 2, 0, 2]);
          } else {
            edges.push([2, 1, 0, 1], [2, 3, 0, 3]);
          }
          return { id: 'cake', title: '🎂 生日蛋糕', edges };
        }
      },
      {
        id: 'cup',
        minSize: 5,
        build: () => ({
          id: 'cup',
          title: '☕ 小茶杯',
          edges: [
            [1, 1, 4, 1], [4, 1, 4, 3], [4, 3, 1, 3], [1, 1, 1, 3],
            // Handle
            [1, 3, 1, 4], [1, 4, 3, 4], [3, 4, 3, 3]
          ]
        })
      },
      {
        id: 'gift',
        minSize: 5,
        build: () => ({
          id: 'gift',
          title: '🎁 禮物盒',
          edges: [
            [1, 1, 1, 3], [1, 3, 4, 3], [4, 3, 4, 1], [4, 1, 1, 1],
            // Ribbon
            [1, 2, 4, 2], [2, 1, 2, 3],
            // Bow
            [1, 2, 0, 1], [1, 2, 0, 3]
          ]
        })
      },
      {
        id: 'kite',
        minSize: 5,
        build: () => ({
          id: 'kite',
          title: '🪁 大風箏',
          edges: [
            [0, 2, 2, 1], [2, 1, 3, 2], [3, 2, 2, 3], [2, 3, 0, 2],
            [0, 2, 3, 2], [2, 1, 2, 3],
            // Tail
            [3, 2, 4, 3], [4, 3, 4, 4]
          ]
        })
      },
      {
        id: 'crown',
        minSize: 5,
        build: () => ({
          id: 'crown',
          title: '👑 小皇冠',
          edges: [
            [4, 0, 1, 0], [1, 0, 3, 1], [3, 1, 1, 2],
            [1, 2, 3, 3], [3, 3, 1, 4], [1, 4, 4, 4],
            [4, 0, 4, 4]
          ]
        })
      },
      {
        id: 'robot',
        minSize: 6,
        build: () => ({
          id: 'robot',
          title: '🤖 機器人',
          edges: [
            [0, 2, 1, 2],
            [1, 1, 1, 3], [1, 3, 2, 3], [2, 3, 2, 1], [2, 1, 1, 1],
            [2, 1, 4, 1], [4, 1, 4, 3], [4, 3, 2, 3],
            [3, 1, 2, 0], [3, 3, 2, 4],
            [4, 1, 5, 1], [4, 3, 5, 3]
          ]
        })
      }
    ];
  }

  /**
   * Generate a random recognizable object pattern (avoiding consecutive repeats,
   * applying horizontal mirror & random grid placement on larger grids).
   */
  generateRandomPattern(size) {
    const blueprints = this.getObjectBlueprints().filter(b => b.minSize <= size);
    const nonRecent = blueprints.filter(b => !DotCopyGame._recentObjectIds.includes(b.id));
    const pool = nonRecent.length > 0 ? nonRecent : blueprints;
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    DotCopyGame._recentObjectIds.push(chosen.id);
    if (DotCopyGame._recentObjectIds.length > 6) {
      DotCopyGame._recentObjectIds.shift();
    }

    const built = chosen.build();

    // Compute bounding box of built pattern so we can safely mirror or shift within `size x size`
    let maxR = 0;
    let maxC = 0;
    built.edges.forEach(([r1, c1, r2, c2]) => {
      maxR = Math.max(maxR, r1, r2);
      maxC = Math.max(maxC, c1, c2);
    });

    const maxShiftR = Math.max(0, size - 1 - maxR);
    const maxShiftC = Math.max(0, size - 1 - maxC);
    const shiftR = maxShiftR > 0 ? Math.floor(Math.random() * (maxShiftR + 1)) : 0;
    const shiftC = maxShiftC > 0 ? Math.floor(Math.random() * (maxShiftC + 1)) : 0;
    const mirror = Math.random() < 0.5;

    const finalEdges = built.edges.map(([r1, c1, r2, c2]) => {
      const nc1 = mirror ? (maxC - c1) : c1;
      const nc2 = mirror ? (maxC - c2) : c2;
      return [r1 + shiftR, nc1 + shiftC, r2 + shiftR, nc2 + shiftC];
    });

    return {
      id: built.id,
      title: built.title,
      size,
      edges: finalEdges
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
    MiniGameEngine.speakMandarin(`這一關是${this.currentPattern.title.replace(/^[^\u4e00-\u9fa5]+/, '')}，照著左邊在右邊畫出來吧！`);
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
    this.lastAddedWasWrong = false;
    this.clearHint();
  }

  renderStage() {
    this.stageEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'dotcopy-stage';

    const topBar = document.createElement('div');
    topBar.className = 'dotcopy-topbar';

    const roundPrefix = (this.engine && this.engine.sessionTotalChallenges > 1)
      ? `第 ${this.engine.currentChallengeIndex}/${this.engine.sessionTotalChallenges} 關 · `
      : '';

    const titleBadge = document.createElement('div');
    titleBadge.className = 'dotcopy-title-badge';
    titleBadge.id = 'dotcopy-title-badge';
    titleBadge.textContent = `${roundPrefix}${this.currentPattern.title}`;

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

    const msgBar = document.createElement('div');
    msgBar.className = 'dotcopy-msg-bar';
    msgBar.id = 'dotcopy-msg-bar';
    container.appendChild(msgBar);

    const boardsRow = document.createElement('div');
    boardsRow.className = 'dotcopy-boards-row';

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
      MiniGameEngine.speakMandarin(`換好${this.currentPattern.title.replace(/^[^\u4e00-\u9fa5]+/, '')}囉！照著畫畫看！`);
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
      this.verifyAndFinish();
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

  getNearestDot(px, py, maxRadius = null) {
    const step = (420 - 42 * 2) / (this.gridSize - 1);
    const limit = maxRadius !== null ? maxRadius : step * 0.35;
    let best = null;
    let bestDist = limit;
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
      const touch = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
      const clientX = touch ? touch.clientX : e.clientX;
      const clientY = touch ? touch.clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * this.rightCanvas.width,
        y: ((clientY - rect.top) / rect.height) * this.rightCanvas.height
      };
    };

    const getStep = () => (420 - 42 * 2) / (this.gridSize - 1);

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
        const dot = this.getNearestDot(pos.x, pos.y, getStep() * 0.42);
        if (dot) {
          // Tap-to-connect: if another dot was already selected by tapping, connect & finish!
          if (this.activeDot && (dot.r !== this.activeDot.r || dot.c !== this.activeDot.c)) {
            this.addSnapSegment(this.activeDot.r, this.activeDot.c, dot.r, dot.c);
            this.activeDot = dot;
            this.hoverDot = dot;
          } else {
            this.activeDot = dot;
            this.hoverDot = dot;
          }
          this.drawRightBoard();
        } else {
          this.activeDot = null;
          this.hoverDot = null;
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
      } else if (this.activeDot) {
        // Preview rubber-band line ONLY without committing intermediate dots passed along the way!
        const snapTarget = this.getNearestDot(pos.x, pos.y, getStep() * 0.33);
        this.hoverDot = snapTarget || pos;
        this.drawRightBoard();
      }
    };

    const onEnd = (e) => {
      if (!this.isPointerDown) return;
      this.isPointerDown = false;
      this.activeFreeStroke = null;

      if (this.drawMode === 'snap' && this.activeDot) {
        const pos = e ? getPos(e) : this.hoverDot;
        if (pos) {
          const endDot = this.getNearestDot(pos.x, pos.y, getStep() * 0.36);
          if (endDot && (endDot.r !== this.activeDot.r || endDot.c !== this.activeDot.c)) {
            this.addSnapSegment(this.activeDot.r, this.activeDot.c, endDot.r, endDot.c);
            this.activeDot = null;
          }
          // If released on the same dot (a tap), keep activeDot highlighted for tap-to-tap connection!
        }
        this.hoverDot = null;
      } else {
        this.activeDot = null;
        this.hoverDot = null;
      }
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
    let addedWrong = false;
    units.forEach((u) => {
      if (!this.drawnSnapEdges.some(e => e.key === u.key)) {
        this.drawnSnapEdges.push(u);
        added = true;
        if (!this.targetUnitEdges.has(u.key)) {
          addedWrong = true;
        }
      }
    });

    if (added) {
      this.lastAddedWasWrong = addedWrong;
      if (addedWrong) {
        if (this.audio) this.audio.playIncorrect();
      } else {
        if (this.audio) this.audio.playClick();
      }
      this.clearHint();
      this.updateMessageBar();
      this.checkSnapCompletion();
    }
  }

  getSnapEvaluation() {
    const total = this.targetUnitEdges.size;
    const drawnKeys = new Set(this.drawnSnapEdges.map(e => e.key));
    let matched = 0;
    this.targetUnitEdges.forEach((k) => {
      if (drawnKeys.has(k)) matched++;
    });
    let extraCount = 0;
    this.drawnSnapEdges.forEach((e) => {
      if (!this.targetUnitEdges.has(e.key)) extraCount++;
    });
    return {
      total,
      matched,
      extraCount,
      isExactMatch: total > 0 && matched === total && extraCount === 0
    };
  }

  pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  getFreehandEvaluation() {
    const allPts = [];
    this.freehandStrokes.forEach((stroke) => {
      for (let i = 0; i < stroke.length; i++) {
        allPts.push(stroke[i]);
        // Interpolate sparse mouse/touch points so fast straight strokes are evenly sampled
        if (i > 0) {
          const prev = stroke[i - 1];
          const dist = Math.hypot(stroke[i].x - prev.x, stroke[i].y - prev.y);
          const steps = Math.floor(dist / 12);
          for (let s = 1; s < steps; s++) {
            const ratio = s / steps;
            allPts.push({
              x: prev.x + (stroke[i].x - prev.x) * ratio,
              y: prev.y + (stroke[i].y - prev.y) * ratio
            });
          }
        }
      }
    });

    if (allPts.length < 6) {
      return { isMatch: false, reason: 'empty', coverageRatio: 0, onTargetRatio: 0 };
    }

    const targetCoords = [];
    this.targetUnitEdges.forEach((key) => {
      const [a, b] = key.split('-');
      const [r1, c1] = a.split(',').map(Number);
      const [r2, c2] = b.split(',').map(Number);
      const p1 = this.getDotCenter(r1, c1);
      const p2 = this.getDotCenter(r2, c2);
      targetCoords.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
    });

    if (targetCoords.length === 0) {
      return { isMatch: false, reason: 'empty', coverageRatio: 0, onTargetRatio: 0 };
    }

    // 1. Check how many target edges are covered by drawn points
    let coveredEdges = 0;
    const coverRadius = 28;
    targetCoords.forEach((seg) => {
      let hits = 0;
      for (const t of [0.2, 0.5, 0.8]) {
        const sx = seg.x1 + (seg.x2 - seg.x1) * t;
        const sy = seg.y1 + (seg.y2 - seg.y1) * t;
        if (allPts.some(pt => Math.hypot(pt.x - sx, pt.y - sy) <= coverRadius)) {
          hits++;
        }
      }
      if (hits >= 2) coveredEdges++;
    });
    const coverageRatio = coveredEdges / targetCoords.length;

    // 2. Check how many drawn points stay near the target figure (anti-scribble)
    let onTargetPts = 0;
    const offTargetRadius = 34;
    allPts.forEach((pt) => {
      const minD = targetCoords.reduce((best, seg) => {
        const d = this.pointToSegmentDist(pt.x, pt.y, seg.x1, seg.y1, seg.x2, seg.y2);
        return d < best ? d : best;
      }, Infinity);
      if (minD <= offTargetRadius) onTargetPts++;
    });
    const onTargetRatio = onTargetPts / allPts.length;

    const isMatch = coverageRatio >= 0.78 && onTargetRatio >= 0.58;
    let reason = 'ok';
    if (!isMatch) {
      reason = onTargetRatio < 0.58 ? 'off_target' : 'incomplete';
    }
    return { isMatch, reason, coverageRatio, onTargetRatio };
  }

  checkSnapCompletion() {
    const evalRes = this.getSnapEvaluation();
    if (evalRes.isExactMatch) {
      this.handleVictory();
    }
  }

  verifyAndFinish() {
    const msgBar = document.getElementById('dotcopy-msg-bar');
    const shakeBoard = () => {
      if (this.rightCanvas && this.rightCanvas.parentElement) {
        const panel = this.rightCanvas.parentElement;
        panel.classList.remove('spot-shake');
        void panel.offsetWidth;
        panel.classList.add('spot-shake');
      }
    };

    if (this.drawMode === 'snap') {
      const evalRes = this.getSnapEvaluation();
      if (evalRes.isExactMatch) {
        this.handleVictory();
        return;
      }
      if (this.audio) this.audio.playIncorrect();
      shakeBoard();

      if (evalRes.extraCount > 0) {
        if (msgBar) msgBar.textContent = `❌ 有 ${evalRes.extraCount} 條多出來的紅線喔！請按「↩️ 退回一筆」修一下！`;
        MiniGameEngine.speakMandarin('有幾條多出來的紅線喔，按退回一筆再檢查一下！');
      } else {
        const remaining = evalRes.total - evalRes.matched;
        if (msgBar) msgBar.textContent = `🔍 還沒畫完喔！還差 ${remaining} 條線，點「💡 提示」看看吧！`;
        MiniGameEngine.speakMandarin(`還沒畫完喔，還差 ${remaining} 條線！`);
        this.showHint();
      }
      return;
    }

    // Freehand verification
    const freeRes = this.getFreehandEvaluation();
    if (freeRes.isMatch) {
      this.handleVictory();
      return;
    }

    if (this.audio) this.audio.playIncorrect();
    shakeBoard();
    if (freeRes.reason === 'empty') {
      if (msgBar) msgBar.textContent = '✏️ 右邊還是空的喔！照著左邊在點點上畫圖吧！';
      MiniGameEngine.speakMandarin('右邊還沒畫圖喔，照著左邊畫畫看！');
    } else if (freeRes.reason === 'off_target') {
      if (msgBar) msgBar.textContent = '⚠️ 有些線畫到別的地方去囉！按「🧹 清除重畫」對準點點畫吧！';
      MiniGameEngine.speakMandarin('有些線畫歪囉，對準點點再畫一次吧！');
    } else {
      if (msgBar) msgBar.textContent = '🔍 還沒畫完整喔！再看看左邊少畫了哪一條線？';
      MiniGameEngine.speakMandarin('還沒畫完喔，再檢查一下左邊的圖案！');
    }
  }

  updateMessageBar() {
    const msgBar = document.getElementById('dotcopy-msg-bar');
    if (!msgBar) return;

    if (this.drawMode === 'freehand') {
      msgBar.textContent = '🖍️ 自由手寫模式：對準點點照著左邊畫，畫好按「🎉 畫好囉！」';
      return;
    }

    const evalRes = this.getSnapEvaluation();
    if (evalRes.extraCount > 0) {
      msgBar.textContent = `⚠️ 有 ${evalRes.extraCount} 條線畫錯囉（紅線），請按「↩️ 退回一筆」修改！（進度 ${evalRes.matched}/${evalRes.total}）`;
    } else {
      msgBar.textContent = `📍 點點連線進度：${evalRes.matched} / ${evalRes.total} 段（照著左邊連起來！）`;
    }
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
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(0, 0, size, size);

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

    ctx.save();
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.drawnSnapEdges.forEach((edge) => {
      const p1 = this.getDotCenter(edge.r1, edge.c1);
      const p2 = this.getDotCenter(edge.r2, edge.c2);
      const isValid = this.targetUnitEdges.has(edge.key);
      ctx.strokeStyle = isValid ? '#1E293B' : '#EF4444';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });
    ctx.restore();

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

    if (this.activeDot) {
      ctx.save();
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(this.activeDot.x, this.activeDot.y, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.drawMode === 'snap' && this.hoverDot && typeof this.hoverDot.r === 'number') {
      ctx.save();
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(this.hoverDot.x, this.hoverDot.y, 12, 0, Math.PI * 2);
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
    if (msgBar) msgBar.textContent = `🎉 太棒了！你畫出${this.currentPattern.title}了！`;

    MiniGameEngine.speakMandarin(`太棒了！你畫出${this.currentPattern.title.replace(/^[^\u4e00-\u9fa5]+/, '')}囉！`);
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

DotCopyGame._recentObjectIds = [];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DotCopyGame };
}
