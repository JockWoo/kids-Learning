/**
 * MemoryMatchGame - 🃏 翻翻樂記憶配對 (持續性注意力、工作記憶)
 * Features:
 * - 3 Difficulty tiers: 初階 4 組 (8張), 進階 6 組 (12張), 高手 8 組 (16張)
 * - 5 Randomized icon themes (Animals, Fruits, Vehicles, Dino & Space, Super Mix)
 * - Brief 2.5s "👀 記憶時間" preview peek at start + 3D card flip animation
 * - Mandarin voice encouragement on every matched pair + "👀 偷看一下" helper
 */
class MemoryMatchGame {
  constructor(stageEl, engine, audio) {
    this.stageEl = stageEl;
    this.engine = engine;
    this.audio = audio;

    this.pairCount = 4; // 4, 6, or 8
    this.themeId = 'mix';

    this.themes = {
      animals: {
        label: '🦁 動物',
        items: [
          { icon: '🦁', name: '小獅子' }, { icon: '🐼', name: '熊貓' },
          { icon: '🐨', name: '無尾熊' }, { icon: '🦊', name: '小狐狸' },
          { icon: '🐸', name: '青蛙' }, { icon: '🐰', name: '小兔子' },
          { icon: '🐶', name: '小狗狗' }, { icon: '🐱', name: '小貓咪' },
          { icon: '🐷', name: '小豬' }, { icon: '🦄', name: '獨角獸' }
        ]
      },
      fruits: {
        label: '🍓 水果',
        items: [
          { icon: '🍎', name: '蘋果' }, { icon: '🍌', name: '香蕉' },
          { icon: '🍇', name: '葡萄' }, { icon: '🍓', name: '草莓' },
          { icon: '🍉', name: '西瓜' }, { icon: '🍊', name: '橘子' },
          { icon: '🍍', name: '鳳梨' }, { icon: '🍑', name: '水蜜桃' },
          { icon: '🍒', name: '櫻桃' }, { icon: '🥝', name: '奇異果' }
        ]
      },
      vehicles: {
        label: '🚗 交通',
        items: [
          { icon: '🚗', name: '小汽車' }, { icon: '🚌', name: '公車' },
          { icon: '🚒', name: '消防車' }, { icon: '🚓', name: '警車' },
          { icon: '🚂', name: '小火車' }, { icon: '🚀', name: '火箭' },
          { icon: '✈️', name: '飛機' }, { icon: '⛵', name: '帆船' },
          { icon: '🚁', name: '直升機' }, { icon: '🚜', name: '拖拉機' }
        ]
      },
      space_dino: {
        label: '🦖 恐龍太空',
        items: [
          { icon: '🦖', name: '暴龍' }, { icon: '🦕', name: '長頸龍' },
          { icon: '🌋', name: '火山' }, { icon: '🚀', name: '太空船' },
          { icon: '🛸', name: '飛碟' }, { icon: '🌍', name: '地球' },
          { icon: '🌙', name: '月亮' }, { icon: '⭐', name: '星星' },
          { icon: '🤖', name: '機器人' }, { icon: '👾', name: '外星人' }
        ]
      }
    };

    this.cards = [];
    this.flippedIndices = [];
    this.matchedCount = 0;
    this.isLocked = false;
    this.isGameActive = false;
    this.peekTimer = null;

    this.currentChallenge = null;
    this.onCompleteCallback = null;
  }

  startChallenge(challenge, onComplete) {
    this.currentChallenge = challenge;
    this.onCompleteCallback = onComplete;
    this.isGameActive = true;
    this.engine.startChallenge();
    this.setupBoard();
    this.renderStage();
    this.runInitialPeek();
  }

  getItemPool() {
    if (this.themeId === 'mix') {
      return Object.values(this.themes).flatMap(t => t.items);
    }
    return this.themes[this.themeId]?.items || this.themes.animals.items;
  }

  setupBoard() {
    this.flippedIndices = [];
    this.matchedCount = 0;
    this.isLocked = true;

    const pool = [...this.getItemPool()].sort(() => Math.random() - 0.5);
    const chosen = pool.slice(0, this.pairCount);

    const deck = [];
    chosen.forEach((item, pairId) => {
      deck.push({ pairId, icon: item.icon, name: item.name, matched: false, flipped: true });
      deck.push({ pairId, icon: item.icon, name: item.name, matched: false, flipped: true });
    });

    // Fisher-Yates shuffle
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    this.cards = deck;
  }

  renderStage() {
    this.stageEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'memory-stage';

    // Top Bar: Difficulty & Theme
    const topBar = document.createElement('div');
    topBar.className = 'memory-topbar';

    const diffGroup = document.createElement('div');
    diffGroup.className = 'memory-pill-group';
    [
      { count: 4, label: '🌱 初階 4組' },
      { count: 6, label: '⭐ 進階 6組' },
      { count: 8, label: '🚀 高手 8組' }
    ].forEach((tier) => {
      const btn = document.createElement('button');
      btn.className = `memory-pill-btn ${this.pairCount === tier.count ? 'active' : ''}`;
      btn.textContent = tier.label;
      btn.addEventListener('click', () => {
        if (this.audio) this.audio.playClick();
        this.pairCount = tier.count;
        this.restartBoard();
      });
      diffGroup.appendChild(btn);
    });

    const themeGroup = document.createElement('div');
    themeGroup.className = 'memory-pill-group';
    [
      { id: 'mix', label: '🎲 隨機大混合' },
      { id: 'animals', label: '🦁 動物' },
      { id: 'fruits', label: '🍓 水果' },
      { id: 'vehicles', label: '🚗 交通' },
      { id: 'space_dino', label: '🦖 恐龍太空' }
    ].forEach((th) => {
      const btn = document.createElement('button');
      btn.className = `memory-pill-btn theme ${this.themeId === th.id ? 'active' : ''}`;
      btn.textContent = th.label;
      btn.addEventListener('click', () => {
        if (this.audio) this.audio.playClick();
        this.themeId = th.id;
        this.restartBoard();
      });
      themeGroup.appendChild(btn);
    });

    topBar.appendChild(diffGroup);
    topBar.appendChild(themeGroup);
    container.appendChild(topBar);

    // Status & Helper Bar
    const statusBar = document.createElement('div');
    statusBar.className = 'memory-status-bar';

    const progressEl = document.createElement('div');
    progressEl.className = 'memory-progress-badge';
    progressEl.id = 'memory-progress-badge';
    progressEl.textContent = `🃏 已配對：0 / ${this.pairCount} 組`;

    const msgEl = document.createElement('div');
    msgEl.className = 'memory-msg-text';
    msgEl.id = 'memory-msg-text';
    msgEl.textContent = '👀 先記住圖案在哪裡喔！';

    const peekBtn = document.createElement('button');
    peekBtn.className = 'memory-peek-btn';
    peekBtn.textContent = '👀 偷看一下';
    peekBtn.addEventListener('click', () => {
      if (!this.isGameActive || this.isLocked) return;
      if (this.audio) this.audio.playClick();
      this.triggerQuickPeek();
    });

    statusBar.appendChild(progressEl);
    statusBar.appendChild(msgEl);
    statusBar.appendChild(peekBtn);
    container.appendChild(statusBar);

    // Card Grid
    const grid = document.createElement('div');
    grid.className = `memory-grid cols-${this.pairCount === 4 ? 4 : 4} pairs-${this.pairCount}`;
    grid.id = 'memory-grid';

    this.cards.forEach((card, index) => {
      const cardEl = document.createElement('button');
      cardEl.className = `memory-card ${card.flipped ? 'flipped' : ''}`;
      cardEl.setAttribute('data-index', String(index));
      cardEl.setAttribute('aria-label', '記憶卡片');

      cardEl.innerHTML = `
        <div class="memory-card-inner">
          <div class="memory-card-back">❓</div>
          <div class="memory-card-front">${card.icon}</div>
        </div>
      `;

      cardEl.addEventListener('click', () => this.handleCardClick(index));
      grid.appendChild(cardEl);
    });

    container.appendChild(grid);
    this.stageEl.appendChild(container);
  }

  runInitialPeek() {
    this.clearPeekTimer();
    this.isLocked = true;
    MiniGameEngine.speakMandarin('先看清楚圖案在哪裡，要翻過去囉！');

    const previewMs = this.pairCount >= 8 ? 3200 : 2400;
    this.peekTimer = setTimeout(() => {
      this.cards.forEach(c => {
        if (!c.matched) c.flipped = false;
      });
      this.syncCardDOM();
      this.isLocked = false;
      const msgEl = document.getElementById('memory-msg-text');
      if (msgEl) msgEl.textContent = '🔍 翻開兩張一樣的圖案配對吧！';
    }, previewMs);
  }

  triggerQuickPeek() {
    this.clearPeekTimer();
    this.isLocked = true;
    this.flippedIndices = [];
    this.cards.forEach(c => (c.flipped = true));
    this.syncCardDOM();
    MiniGameEngine.speakMandarin('偷偷看一秒鐘！');

    this.peekTimer = setTimeout(() => {
      this.cards.forEach(c => {
        if (!c.matched) c.flipped = false;
      });
      this.syncCardDOM();
      this.isLocked = false;
    }, 1300);
  }

  restartBoard() {
    this.clearPeekTimer();
    this.setupBoard();
    this.renderStage();
    this.runInitialPeek();
  }

  handleCardClick(index) {
    if (!this.isGameActive || this.isLocked) return;
    const card = this.cards[index];
    if (!card || card.flipped || card.matched) return;

    if (this.audio) this.audio.playClick();
    card.flipped = true;
    this.flippedIndices.push(index);
    this.syncCardDOM();

    if (this.flippedIndices.length === 2) {
      this.isLocked = true;
      const [idxA, idxB] = this.flippedIndices;
      const cardA = this.cards[idxA];
      const cardB = this.cards[idxB];

      if (cardA.pairId === cardB.pairId) {
        // Match!
        cardA.matched = true;
        cardB.matched = true;
        this.matchedCount++;
        this.flippedIndices = [];

        if (this.audio) this.audio.playCorrect();
        MiniGameEngine.speakMandarin(`太棒了！找到${cardA.name}！`);

        const progressEl = document.getElementById('memory-progress-badge');
        if (progressEl) progressEl.textContent = `🃏 已配對：${this.matchedCount} / ${this.pairCount} 組`;

        const msgEl = document.getElementById('memory-msg-text');
        if (msgEl) msgEl.textContent = `🎉 找到一對「${cardA.icon} ${cardA.name}」！`;

        this.syncCardDOM();
        this.isLocked = false;

        if (this.matchedCount >= this.pairCount) {
          this.handleVictory();
        }
      } else {
        // Mismatch: gentle flip back
        const msgEl = document.getElementById('memory-msg-text');
        if (msgEl) msgEl.textContent = '💡 記住這兩張的位置，再試試看！';

        setTimeout(() => {
          cardA.flipped = false;
          cardB.flipped = false;
          this.flippedIndices = [];
          this.syncCardDOM();
          this.isLocked = false;
        }, 850);
      }
    }
  }

  syncCardDOM() {
    const grid = document.getElementById('memory-grid');
    if (!grid) return;
    const els = grid.querySelectorAll('.memory-card');
    els.forEach((el, idx) => {
      const card = this.cards[idx];
      if (!card) return;
      el.classList.toggle('flipped', card.flipped || card.matched);
      el.classList.toggle('matched', card.matched);
    });
  }

  handleVictory() {
    this.isGameActive = false;
    this.clearPeekTimer();
    if (this.audio) this.audio.playComplete();
    MiniGameEngine.speakMandarin('好厲害！全部配對成功囉！');

    this.engine.recordAttempt(this.currentChallenge || { id: 'memory_match', skillId: 'memory_match', difficulty: this.pairCount }, true, 1);

    setTimeout(() => {
      if (this.onCompleteCallback) this.onCompleteCallback(true);
    }, 1100);
  }

  clearPeekTimer() {
    if (this.peekTimer) {
      clearTimeout(this.peekTimer);
      this.peekTimer = null;
    }
  }

  destroy() {
    this.isGameActive = false;
    this.clearPeekTimer();
    if (this.stageEl) this.stageEl.innerHTML = '';
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MemoryMatchGame };
}
