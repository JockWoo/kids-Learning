/**
 * MazeGame - 🧭 魔法迷宮冒險 (100% 原創演算法隨機生成迷宮)
 * Features:
 * - Procedurally generated guaranteed-solvable mazes via Randomized DFS Backtracker
 * - 3 Age-appropriate difficulty tiers: 5x5 (Easy), 7x7 (Normal), 9x9 (Challenge)
 * - 5 Original storybook themes with Mandarin voice narration
 * - Smooth touch/stylus/mouse path-tracing with anti-wall-cheating & corner assist + keyboard arrow support
 * - Bonus collectible stars + BFS "💡 路線提示" helper
 */
class MazeGame {
  constructor(stageEl, engine, audio) {
    this.stageEl = stageEl;
    this.engine = engine;
    this.audio = audio;

    this.difficulty = 'easy'; // 'easy' (5x5) | 'medium' (7x7) | 'hard' (9x9)
    this.gridSizes = {
      easy: 5,
      medium: 7,
      hard: 9
    };

    this.themes = [
      {
        id: 'bunny',
        title: '🐰 小兔子找紅蘿蔔',
        hero: '🐰',
        goal: '🥕',
        wallColor: '#16A34A',
        pathColor: '#FB923C',
        bgTint: '#F0FDF4',
        intro: '小兔子肚子餓了，帶牠穿過迷宮去找紅蘿蔔吧！',
        win: '太棒了！小兔子吃到香甜的紅蘿蔔囉！'
      },
      {
        id: 'bee',
        title: '🐝 小蜜蜂採花蜜',
        hero: '🐝',
        goal: '🌻',
        wallColor: '#D97706',
        pathColor: '#FACC15',
        bgTint: '#FEFCE8',
        intro: '幫小蜜蜂穿過花園迷宮，飛向漂亮的太陽花！',
        win: '好厲害！小蜜蜂採到滿滿的花蜜囉！'
      },
      {
        id: 'space',
        title: '🚀 太空船回地球',
        hero: '🚀',
        goal: '🌍',
        wallColor: '#4F46E5',
        pathColor: '#38BDF8',
        bgTint: '#EEF2FF',
        intro: '太空大冒險！帶太空船穿過星空迷宮安全回到地球！',
        win: '任務成功！太空船順利降落地球囉！'
      },
      {
        id: 'puppy',
        title: '🐶 小狗狗找骨頭',
        hero: '🐶',
        goal: '🦴',
        wallColor: '#9333EA',
        pathColor: '#F472B6',
        bgTint: '#FAF5FF',
        intro: '小狗狗在找大骨頭，牽著牠走出迷宮吧！',
        win: '汪汪！小狗狗找到最愛的大骨頭了！'
      },
      {
        id: 'fish',
        title: '🐠 小魚找亮晶晶貝殼',
        hero: '🐠',
        goal: '🐚',
        wallColor: '#0284C7',
        pathColor: '#2DD4BF',
        bgTint: '#F0F9FF',
        intro: '帶小魚游過海底珊瑚迷宮，找到漂亮的貝殼吧！',
        win: '好棒喔！小魚找到閃閃發亮的貝殼了！'
      }
    ];

    this.currentTheme = this.themes[0];
    this.cols = 5;
    this.rows = 5;
    this.grid = [];
    this.playerPath = [{ r: 0, c: 0 }];
    this.bonusStars = []; // [{ r, c, collected }]
    this.hintPath = null;
    this.hintTimer = null;

    this.canvas = null;
    this.ctx = null;
    this.isDragging = false;
    this.isGameActive = false;
    this.lastWallBumpTime = 0;

    this.currentChallenge = null;
    this.onCompleteCallback = null;

    this._onKeyDown = null;
    this._onWindowMouseUp = null;
  }

  startChallenge(challenge, onComplete) {
    this.currentChallenge = challenge;
    this.onCompleteCallback = onComplete;
    this.isGameActive = true;

    // Pick theme avoiding immediate repeat
    const pool = this.themes.filter(t => t.id !== MazeGame._lastThemeId);
    const chosen = (pool.length ? pool : this.themes)[Math.floor(Math.random() * (pool.length || this.themes.length))];
    this.currentTheme = chosen;
    MazeGame._lastThemeId = chosen.id;

    // Scale difficulty slightly if challenge specifies or keep user selection
    if (challenge && challenge.difficultyTier && this.gridSizes[challenge.difficultyTier]) {
      this.difficulty = challenge.difficultyTier;
    }

    this.engine.startChallenge();
    this.initMazeData();
    this.renderStage();
    MiniGameEngine.speakMandarin(this.currentTheme.intro);
  }

  initMazeData() {
    const size = this.gridSizes[this.difficulty] || 5;
    this.cols = size;
    this.rows = size;
    this.grid = this.generateMaze(this.rows, this.cols);
    this.playerPath = [{ r: 0, c: 0 }];
    this.clearHint();

    // Place 2 bonus collectible stars on intermediate cells
    const candidates = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if ((r === 0 && c === 0) || (r === this.rows - 1 && c === this.cols - 1)) continue;
        candidates.push({ r, c });
      }
    }
    candidates.sort(() => Math.random() - 0.5);
    this.bonusStars = candidates.slice(0, 2).map(pos => ({ ...pos, collected: false }));
  }

  /**
   * Pure Randomized Depth-First Search (Recursive Backtracker) Maze Generator
   * Guarantees 100% reachability and unique simple path from (0,0) to (rows-1, cols-1).
   */
  generateMaze(rows, cols) {
    const grid = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        row.push({
          r,
          c,
          walls: { top: true, right: true, bottom: true, left: true },
          visited: false
        });
      }
      grid.push(row);
    }

    const dirs = [
      { dr: -1, dc: 0, wall: 'top', opp: 'bottom' },
      { dr: 0, dc: 1, wall: 'right', opp: 'left' },
      { dr: 1, dc: 0, wall: 'bottom', opp: 'top' },
      { dr: 0, dc: -1, wall: 'left', opp: 'right' }
    ];

    const stack = [grid[0][0]];
    grid[0][0].visited = true;

    while (stack.length > 0) {
      const curr = stack[stack.length - 1];
      const neighbors = [];

      for (const d of dirs) {
        const nr = curr.r + d.dr;
        const nc = curr.c + d.dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !grid[nr][nc].visited) {
          neighbors.push({ cell: grid[nr][nc], dir: d });
        }
      }

      if (neighbors.length > 0) {
        const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
        curr.walls[pick.dir.wall] = false;
        pick.cell.walls[pick.dir.opp] = false;
        pick.cell.visited = true;
        stack.push(pick.cell);
      } else {
        stack.pop();
      }
    }

    return grid;
  }

  canMoveBetween(r1, c1, r2, c2) {
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
    const cell = this.grid[r1]?.[c1];
    if (!cell) return false;
    if (r2 === r1 - 1) return !cell.walls.top;
    if (r2 === r1 + 1) return !cell.walls.bottom;
    if (c2 === c1 - 1) return !cell.walls.left;
    if (c2 === c1 + 1) return !cell.walls.right;
    return false;
  }

  /**
   * Shortest open-wall BFS path between two cells (bounded by maxSteps if provided)
   */
  findOpenPath(startR, startC, goalR, goalC, maxSteps = Infinity) {
    const queue = [[{ r: startR, c: startC }]];
    const visited = new Set([`${startR},${startC}`]);

    while (queue.length > 0) {
      const path = queue.shift();
      const curr = path[path.length - 1];
      if (curr.r === goalR && curr.c === goalC) return path;
      if (path.length - 1 >= maxSteps) continue;

      const neighbors = [
        { r: curr.r - 1, c: curr.c },
        { r: curr.r + 1, c: curr.c },
        { r: curr.r, c: curr.c - 1 },
        { r: curr.r, c: curr.c + 1 }
      ];

      for (const n of neighbors) {
        if (n.r < 0 || n.r >= this.rows || n.c < 0 || n.c >= this.cols) continue;
        const key = `${n.r},${n.c}`;
        if (!visited.has(key) && this.canMoveBetween(curr.r, curr.c, n.r, n.c)) {
          visited.add(key);
          queue.push([...path, n]);
        }
      }
    }
    return null;
  }

  renderStage() {
    this.stageEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'maze-stage';

    // Top Header Bar
    const topBar = document.createElement('div');
    topBar.className = 'maze-topbar';

    const titleBadge = document.createElement('div');
    titleBadge.className = 'maze-title-badge';
    const roundPrefix = (this.engine && this.engine.sessionTotalChallenges > 1)
      ? `第 ${this.engine.currentChallengeIndex}/${this.engine.sessionTotalChallenges} 關 · `
      : '';
    titleBadge.textContent = `${roundPrefix}${this.currentTheme.title}`;

    // Difficulty Selector
    const diffGroup = document.createElement('div');
    diffGroup.className = 'maze-diff-group';
    [
      { id: 'easy', label: '🌱 簡單' },
      { id: 'medium', label: '⭐ 標準' },
      { id: 'hard', label: '🚀 挑戰' }
    ].forEach((tier) => {
      const btn = document.createElement('button');
      btn.className = `maze-diff-btn ${this.difficulty === tier.id ? 'active' : ''}`;
      btn.textContent = tier.label;
      btn.addEventListener('click', () => {
        if (!this.isGameActive) return;
        if (this.audio) this.audio.playClick();
        this.difficulty = tier.id;
        this.initMazeData();
        diffGroup.querySelectorAll('.maze-diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.drawMaze();
      });
      diffGroup.appendChild(btn);
    });

    topBar.appendChild(titleBadge);
    topBar.appendChild(diffGroup);
    container.appendChild(topBar);

    // Hint/Instruction Bar
    const msgBar = document.createElement('div');
    msgBar.className = 'maze-msg-bar';
    msgBar.id = 'maze-msg-bar';
    msgBar.textContent = `👆 用手指從 ${this.currentTheme.hero} 沿著白色通道畫線到 ${this.currentTheme.goal} 吧！`;
    container.appendChild(msgBar);

    // Canvas Board
    const boardWrap = document.createElement('div');
    boardWrap.className = 'maze-board-wrap';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'maze-canvas';
    this.canvas.width = 600;
    this.canvas.height = 600;
    this.ctx = this.canvas.getContext('2d');

    boardWrap.appendChild(this.canvas);
    container.appendChild(boardWrap);

    // Bottom Actions
    const actionsBar = document.createElement('div');
    actionsBar.className = 'maze-actions';

    const btnReset = document.createElement('button');
    btnReset.className = 'mg-btn-secondary';
    btnReset.textContent = '🧹 重新畫路線';
    btnReset.addEventListener('click', () => {
      if (!this.isGameActive) return;
      if (this.audio) this.audio.playClick();
      this.playerPath = [{ r: 0, c: 0 }];
      this.bonusStars.forEach(s => (s.collected = false));
      this.drawMaze();
    });

    const btnNewMaze = document.createElement('button');
    btnNewMaze.className = 'maze-btn-new';
    btnNewMaze.textContent = '🔀 換新迷宮';
    btnNewMaze.addEventListener('click', () => {
      if (!this.isGameActive) return;
      if (this.audio) this.audio.playClick();
      this.initMazeData();
      this.drawMaze();
      MiniGameEngine.speakMandarin('變出全新的迷宮囉！');
    });

    const btnHint = document.createElement('button');
    btnHint.className = 'maze-btn-hint';
    btnHint.textContent = '💡 路線提示';
    btnHint.addEventListener('click', () => {
      if (!this.isGameActive) return;
      if (this.audio) this.audio.playClick();
      this.showHint();
    });

    actionsBar.appendChild(btnReset);
    actionsBar.appendChild(btnNewMaze);
    actionsBar.appendChild(btnHint);
    container.appendChild(actionsBar);

    this.stageEl.appendChild(container);

    this.bindInputEvents();
    this.drawMaze();
  }

  bindInputEvents() {
    const getCellFromEvent = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const pad = 24;
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const x = (clientX - rect.left) * scaleX - pad;
      const y = (clientY - rect.top) * scaleY - pad;
      const boardW = this.canvas.width - pad * 2;
      const cellSize = boardW / this.cols;
      const c = Math.floor(x / cellSize);
      const r = Math.floor(y / cellSize);
      if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return null;
      return { r, c };
    };

    const handlePointerMove = (e) => {
      if (!this.isDragging || !this.isGameActive) return;
      if (e.cancelable) e.preventDefault();
      const target = getCellFromEvent(e);
      if (target) this.tryAdvanceTo(target.r, target.c);
    };

    const handlePointerStart = (e) => {
      if (!this.isGameActive) return;
      if (e.cancelable) e.preventDefault();
      this.isDragging = true;
      const target = getCellFromEvent(e);
      if (target) this.tryAdvanceTo(target.r, target.c);
    };

    const handlePointerEnd = () => {
      this.isDragging = false;
    };

    this.canvas.addEventListener('mousedown', handlePointerStart);
    this.canvas.addEventListener('mousemove', handlePointerMove);
    this._onWindowMouseUp = handlePointerEnd;
    window.addEventListener('mouseup', this._onWindowMouseUp);

    this.canvas.addEventListener('touchstart', handlePointerStart, { passive: false });
    this.canvas.addEventListener('touchmove', handlePointerMove, { passive: false });
    this.canvas.addEventListener('touchend', handlePointerEnd);

    // Desktop Keyboard Arrow Support
    this._onKeyDown = (e) => {
      if (!this.isGameActive) return;
      const head = this.playerPath[this.playerPath.length - 1];
      let nr = head.r;
      let nc = head.c;
      if (e.key === 'ArrowUp') nr--;
      else if (e.key === 'ArrowDown') nr++;
      else if (e.key === 'ArrowLeft') nc--;
      else if (e.key === 'ArrowRight') nc++;
      else return;
      e.preventDefault();
      if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
        this.tryAdvanceTo(nr, nc);
      }
    };
    window.addEventListener('keydown', this._onKeyDown);
  }

  tryAdvanceTo(targetR, targetC) {
    const head = this.playerPath[this.playerPath.length - 1];
    if (head.r === targetR && head.c === targetC) return;

    // 1. Check backtracking into immediately previous cell (smooth undo)
    if (this.playerPath.length >= 2) {
      const prev = this.playerPath[this.playerPath.length - 2];
      if (prev.r === targetR && prev.c === targetC && this.canMoveBetween(head.r, head.c, prev.r, prev.c)) {
        this.playerPath.pop();
        this.drawMaze();
        return;
      }
    }

    // 2. Allow up to 2 open-wall steps at once so fast finger swipes around corners feel fluid without skipping walls
    const stepPath = this.findOpenPath(head.r, head.c, targetR, targetC, 2);
    if (!stepPath || stepPath.length < 2) {
      // Blocked by a wall: gentle throttled feedback
      const now = Date.now();
      if (now - this.lastWallBumpTime > 500 && Math.abs(head.r - targetR) + Math.abs(head.c - targetC) === 1) {
        this.lastWallBumpTime = now;
        if (this.audio) this.audio.playIncorrect();
      }
      return;
    }

    for (let i = 1; i < stepPath.length; i++) {
      const nextCell = stepPath[i];
      // Prevent revisiting an older loop segment cleanly by trimming back if already in path
      const existingIdx = this.playerPath.findIndex(p => p.r === nextCell.r && p.c === nextCell.c);
      if (existingIdx !== -1) {
        this.playerPath = this.playerPath.slice(0, existingIdx + 1);
      } else {
        this.playerPath.push(nextCell);
      }

      // Collect bonus star if stepped on
      const star = this.bonusStars.find(s => !s.collected && s.r === nextCell.r && s.c === nextCell.c);
      if (star) {
        star.collected = true;
        if (this.audio) this.audio.playCorrect();
      }
    }

    this.drawMaze();

    // Check Goal Reached!
    const finalHead = this.playerPath[this.playerPath.length - 1];
    if (finalHead.r === this.rows - 1 && finalHead.c === this.cols - 1) {
      this.handleVictory();
    }
  }

  handleVictory() {
    this.isGameActive = false;
    this.isDragging = false;
    this.clearHint();
    if (this.audio) this.audio.playComplete();

    const msgBar = document.getElementById('maze-msg-bar');
    if (msgBar) msgBar.textContent = `🎉 ${this.currentTheme.win}`;

    MiniGameEngine.speakMandarin(this.currentTheme.win);
    this.engine.recordAttempt(this.currentChallenge || { id: 'maze', skillId: 'maze', difficulty: this.cols }, true, 1);

    setTimeout(() => {
      if (this.onCompleteCallback) this.onCompleteCallback(true);
    }, 1200);
  }

  showHint() {
    const head = this.playerPath[this.playerPath.length - 1];
    const path = this.findOpenPath(head.r, head.c, this.rows - 1, this.cols - 1);
    if (!path) return;
    this.hintPath = path;
    this.drawMaze();
    MiniGameEngine.speakMandarin('跟著閃亮的虛線走就會到終點喔！');

    if (this.hintTimer) clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => {
      this.hintPath = null;
      this.drawMaze();
    }, 3500);
  }

  clearHint() {
    this.hintPath = null;
    if (this.hintTimer) {
      clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
  }

  drawMaze() {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const pad = 24;
    const boardW = w - pad * 2;
    const cellSize = boardW / this.cols;

    ctx.clearRect(0, 0, w, h);

    // Paper Workbook Background
    ctx.fillStyle = this.currentTheme.bgTint;
    ctx.fillRect(0, 0, w, h);

    // Subtle Grid Cell Backing
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(pad, pad, boardW, boardW);

    // Highlight Start & Goal Cells
    ctx.fillStyle = 'rgba(59, 130, 246, 0.12)';
    ctx.fillRect(pad, pad, cellSize, cellSize);

    ctx.fillStyle = 'rgba(34, 197, 94, 0.18)';
    ctx.fillRect(pad + (this.cols - 1) * cellSize, pad + (this.rows - 1) * cellSize, cellSize, cellSize);

    // Draw Hint Path if active
    if (this.hintPath && this.hintPath.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = Math.max(6, cellSize * 0.14);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      this.hintPath.forEach((pt, idx) => {
        const px = pad + (pt.c + 0.5) * cellSize;
        const py = pad + (pt.r + 0.5) * cellSize;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Draw Player Crayon Trail
    if (this.playerPath.length > 1) {
      ctx.save();
      ctx.strokeStyle = this.currentTheme.pathColor;
      ctx.lineWidth = Math.max(10, cellSize * 0.24);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      this.playerPath.forEach((pt, idx) => {
        const px = pad + (pt.c + 0.5) * cellSize;
        const py = pad + (pt.r + 0.5) * cellSize;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Draw Maze Walls
    ctx.save();
    ctx.strokeStyle = this.currentTheme.wallColor;
    ctx.lineWidth = Math.max(5, cellSize * 0.1);
    ctx.lineCap = 'round';

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        const x = pad + c * cellSize;
        const y = pad + r * cellSize;

        ctx.beginPath();
        if (cell.walls.top) {
          ctx.moveTo(x, y);
          ctx.lineTo(x + cellSize, y);
        }
        if (cell.walls.right) {
          ctx.moveTo(x + cellSize, y);
          ctx.lineTo(x + cellSize, y + cellSize);
        }
        if (cell.walls.bottom) {
          ctx.moveTo(x, y + cellSize);
          ctx.lineTo(x + cellSize, y + cellSize);
        }
        if (cell.walls.left) {
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + cellSize);
        }
        ctx.stroke();
      }
    }
    ctx.restore();

    // Draw Uncollected Bonus Stars
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.floor(cellSize * 0.45)}px system-ui, sans-serif`;
    this.bonusStars.forEach((star) => {
      if (!star.collected) {
        const sx = pad + (star.c + 0.5) * cellSize;
        const sy = pad + (star.r + 0.5) * cellSize;
        ctx.fillText('⭐', sx, sy + 2);
      }
    });
    ctx.restore();

    // Draw Goal Emoji at Bottom-Right (unless hero already reached it)
    const head = this.playerPath[this.playerPath.length - 1];
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.floor(cellSize * 0.62)}px system-ui, sans-serif`;

    if (!(head.r === this.rows - 1 && head.c === this.cols - 1)) {
      const gx = pad + (this.cols - 0.5) * cellSize;
      const gy = pad + (this.rows - 0.5) * cellSize;
      ctx.fillText(this.currentTheme.goal, gx, gy + 2);
    }

    // Draw Hero Character at Player Head
    const hx = pad + (head.c + 0.5) * cellSize;
    const hy = pad + (head.r + 0.5) * cellSize;
    ctx.fillText(this.currentTheme.hero, hx, hy + 2);
    ctx.restore();
  }

  destroy() {
    this.isGameActive = false;
    this.isDragging = false;
    this.clearHint();
    if (this._onKeyDown) window.removeEventListener('keydown', this._onKeyDown);
    if (this._onWindowMouseUp) window.removeEventListener('mouseup', this._onWindowMouseUp);
    if (this.stageEl) this.stageEl.innerHTML = '';
  }
}

MazeGame._lastThemeId = null;

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MazeGame };
}
