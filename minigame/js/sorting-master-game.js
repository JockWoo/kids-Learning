/**
 * SortingMasterGame - 🧩 分類小達人 (選擇性注意力、認知轉換)
 * Features:
 * - Procedurally generated colored SVG shape blocks (Color x Shape x Size)
 * - Round 1: Sort by Color (🎨 依顏色分類)
 * - Round 2: Sort by Shape (🔷 依形狀分類)
 * - Round 3+: Sudden Rule Switch! (⚡ 規則突然轉換 — Color <-> Shape <-> Size mid-round!)
 * - Supports both effortless 1-Tap Basket Sorting AND Touch/Mouse Drag-and-Drop
 */
class SortingMasterGame {
  constructor(stageEl, engine, audio) {
    this.stageEl = stageEl;
    this.engine = engine;
    this.audio = audio;

    this.colors = [
      { id: 'red', label: '紅色', hex: '#EF4444', bg: '#FEE2E2' },
      { id: 'blue', label: '藍色', hex: '#3B82F6', bg: '#DBEAFE' },
      { id: 'yellow', label: '黃色', hex: '#EAB308', bg: '#FEF9C3' },
      { id: 'green', label: '綠色', hex: '#22C55E', bg: '#DCFCE7' }
    ];

    this.shapes = [
      { id: 'circle', label: '圓形', icon: '●' },
      { id: 'square', label: '正方形', icon: '■' },
      { id: 'triangle', label: '三角形', icon: '▲' },
      { id: 'star', label: '星星', icon: '★' }
    ];

    this.sizes = [
      { id: 'big', label: '大積木', scale: 1.15 },
      { id: 'small', label: '小積木', scale: 0.68 }
    ];

    this.blocks = [];
    this.selectedIndex = 0;
    this.sortedCount = 0;
    this.currentRule = 'color'; // 'color' | 'shape' | 'size'
    this.hasMidRoundSwitch = false;
    this.switchAtCount = 3;
    this.didSwitchYet = false;
    this.nextRuleAfterSwitch = 'shape';

    this.isGameActive = false;
    this.currentChallenge = null;
    this.onCompleteCallback = null;
  }

  startChallenge(challenge, onComplete) {
    this.currentChallenge = challenge;
    this.onCompleteCallback = onComplete;
    this.isGameActive = true;
    this.sortedCount = 0;
    this.didSwitchYet = false;

    const roundIdx = (this.engine && this.engine.currentChallengeIndex) ? this.engine.currentChallengeIndex : 1;

    if (roundIdx === 1) {
      this.currentRule = 'color';
      this.hasMidRoundSwitch = false;
    } else if (roundIdx === 2) {
      this.currentRule = 'shape';
      this.hasMidRoundSwitch = false;
    } else {
      // Round 3+: Sudden mid-round cognitive rule switch!
      const rules = ['color', 'shape', 'size'].sort(() => Math.random() - 0.5);
      this.currentRule = rules[0];
      this.nextRuleAfterSwitch = rules[1];
      this.hasMidRoundSwitch = true;
      this.switchAtCount = 3;
    }

    this.generateBlocks(6);
    this.selectedIndex = 0;
    this.engine.startChallenge();
    this.renderStage();
    this.announceRule(false);
  }

  generateBlocks(count = 6) {
    const blocks = [];
    for (let i = 0; i < count; i++) {
      const color = this.colors[Math.floor(Math.random() * this.colors.length)];
      const shape = this.shapes[Math.floor(Math.random() * this.shapes.length)];
      const size = this.sizes[i % 2]; // Mix big and small evenly
      blocks.push({
        id: 'blk_' + i + '_' + Math.floor(Math.random() * 1000),
        color,
        shape,
        size,
        sorted: false
      });
    }
    // Shuffle
    this.blocks = blocks.sort(() => Math.random() - 0.5);
  }

  getRuleDisplay(rule) {
    if (rule === 'color') return { icon: '🎨', text: '依「顏色」分類', short: '顏色' };
    if (rule === 'shape') return { icon: '🔷', text: '依「形狀」分類', short: '形狀' };
    return { icon: '📏', text: '依「大小」分類', short: '大小' };
  }

  announceRule(isSurprise) {
    const info = this.getRuleDisplay(this.currentRule);
    if (isSurprise) {
      MiniGameEngine.speakMandarin(`注意看！規則變了！現在改${info.text}喔！`);
    } else {
      MiniGameEngine.speakMandarin(`這一關請${info.text}，把積木放進對的籃子！`);
    }
  }

  renderBlockSvg(block, pxSize = 66) {
    const fill = block.color.hex;
    const scale = block.size.scale;
    const s = Math.round(pxSize * scale);
    let shapeSvg = '';

    if (block.shape.id === 'circle') {
      shapeSvg = `<circle cx="32" cy="32" r="26" fill="${fill}" stroke="#FFFFFF" stroke-width="4"/>`;
    } else if (block.shape.id === 'square') {
      shapeSvg = `<rect x="8" y="8" width="48" height="48" rx="8" fill="${fill}" stroke="#FFFFFF" stroke-width="4"/>`;
    } else if (block.shape.id === 'triangle') {
      shapeSvg = `<polygon points="32,6 58,54 6,54" fill="${fill}" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>`;
    } else {
      shapeSvg = `<polygon points="32,4 40,22 59,22 44,34 49,54 32,42 15,54 20,34 5,22 24,22" fill="${fill}" stroke="#FFFFFF" stroke-width="3.5" stroke-linejoin="round"/>`;
    }

    return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" style="display:block; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.16));">${shapeSvg}</svg>`;
  }

  renderStage() {
    this.stageEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'sorting-stage';

    // Top Rule & Progress Banner
    const topBar = document.createElement('div');
    topBar.className = 'sorting-topbar';

    const roundPrefix = (this.engine && this.engine.sessionTotalChallenges > 1)
      ? `第 ${this.engine.currentChallengeIndex}/${this.engine.sessionTotalChallenges} 關 · `
      : '';

    const ruleInfo = this.getRuleDisplay(this.currentRule);
    const ruleBanner = document.createElement('div');
    ruleBanner.className = 'sorting-rule-banner';
    ruleBanner.id = 'sorting-rule-banner';
    ruleBanner.innerHTML = `${roundPrefix}${ruleInfo.icon} <strong>${ruleInfo.text}</strong>`;

    const progressBadge = document.createElement('div');
    progressBadge.className = 'sorting-progress-badge';
    progressBadge.id = 'sorting-progress-badge';
    progressBadge.textContent = `🧩 ${this.sortedCount} / ${this.blocks.length}`;

    topBar.appendChild(ruleBanner);
    topBar.appendChild(progressBadge);
    container.appendChild(topBar);

    // Helper Message
    const msgBar = document.createElement('div');
    msgBar.className = 'sorting-msg-bar';
    msgBar.id = 'sorting-msg-bar';
    msgBar.textContent = '👆 點選籃子（或拖曳積木），把發光的積木放進正確的籃子裡！';
    container.appendChild(msgBar);

    // Blocks Tray
    const tray = document.createElement('div');
    tray.className = 'sorting-tray';
    tray.id = 'sorting-tray';

    this.blocks.forEach((blk, idx) => {
      const slot = document.createElement('div');
      slot.className = `sorting-block-item ${blk.sorted ? 'sorted' : ''} ${idx === this.selectedIndex && !blk.sorted ? 'active' : ''}`;
      slot.setAttribute('data-idx', String(idx));
      slot.innerHTML = this.renderBlockSvg(blk);

      slot.addEventListener('click', () => {
        if (!this.isGameActive || blk.sorted) return;
        if (this.audio) this.audio.playClick();
        this.selectedIndex = idx;
        this.refreshTrayActive();
      });

      this.bindDragBlock(slot, idx);
      tray.appendChild(slot);
    });
    container.appendChild(tray);

    // Baskets Container
    const basketsRow = document.createElement('div');
    basketsRow.className = 'sorting-baskets-row';
    basketsRow.id = 'sorting-baskets-row';
    container.appendChild(basketsRow);

    this.stageEl.appendChild(container);
    this.renderBaskets();
  }

  renderBaskets() {
    const basketsRow = document.getElementById('sorting-baskets-row');
    if (!basketsRow) return;
    basketsRow.innerHTML = '';

    let categories = [];
    if (this.currentRule === 'color') {
      categories = this.colors.map(c => ({
        key: c.id,
        label: c.label,
        badgeHtml: `<span class="sorting-basket-dot" style="background:${c.hex};"></span>`,
        border: c.hex,
        bg: c.bg
      }));
    } else if (this.currentRule === 'shape') {
      categories = this.shapes.map(s => ({
        key: s.id,
        label: s.label,
        badgeHtml: `<span class="sorting-basket-shape">${s.icon}</span>`,
        border: '#6366F1',
        bg: '#EEF2FF'
      }));
    } else {
      categories = [
        { key: 'big', label: '大積木', badgeHtml: `<span style="font-size:2.3rem;">🐘</span>`, border: '#F59E0B', bg: '#FEF3C7' },
        { key: 'small', label: '小積木', badgeHtml: `<span style="font-size:1.5rem;">🐭</span>`, border: '#10B981', bg: '#D1FAE5' }
      ];
    }

    categories.forEach((cat) => {
      const basket = document.createElement('button');
      basket.className = 'sorting-basket';
      basket.setAttribute('data-cat', cat.key);
      basket.style.borderColor = cat.border;
      basket.style.background = `linear-gradient(180deg, #FFFFFF 0%, ${cat.bg} 100%)`;
      basket.innerHTML = `
        <div class="sorting-basket-icon">${cat.badgeHtml}</div>
        <div class="sorting-basket-label">${cat.label}</div>
      `;

      basket.addEventListener('click', () => {
        if (!this.isGameActive) return;
        this.trySortSelectedTo(cat.key, basket);
      });

      basketsRow.appendChild(basket);
    });
  }

  refreshTrayActive() {
    const tray = document.getElementById('sorting-tray');
    if (!tray) return;
    tray.querySelectorAll('.sorting-block-item').forEach((el, idx) => {
      const blk = this.blocks[idx];
      el.classList.toggle('sorted', blk.sorted);
      el.classList.toggle('active', idx === this.selectedIndex && !blk.sorted);
    });
  }

  bindDragBlock(slotEl, idx) {
    let startX = 0;
    let startY = 0;
    let dragging = false;

    const onStart = (cx, cy) => {
      if (!this.isGameActive || this.blocks[idx].sorted) return;
      dragging = true;
      startX = cx;
      startY = cy;
      this.selectedIndex = idx;
      this.refreshTrayActive();
      slotEl.style.zIndex = '50';
    };

    const onMove = (cx, cy) => {
      if (!dragging) return;
      slotEl.style.transform = `translate(${cx - startX}px, ${cy - startY}px) scale(1.12)`;
    };

    const onEnd = (cx, cy) => {
      if (!dragging) return;
      dragging = false;
      slotEl.style.transform = '';
      slotEl.style.zIndex = '';

      // Hit test against baskets
      const baskets = this.stageEl.querySelectorAll('.sorting-basket');
      baskets.forEach((bEl) => {
        const rect = bEl.getBoundingClientRect();
        if (cx >= rect.left && cx <= rect.right && cy >= rect.top && cy <= rect.bottom) {
          this.trySortSelectedTo(bEl.getAttribute('data-cat'), bEl);
        }
      });
    };

    slotEl.addEventListener('touchstart', (e) => {
      if (e.touches[0]) onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    slotEl.addEventListener('touchmove', (e) => {
      if (dragging && e.cancelable) e.preventDefault();
      if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });

    slotEl.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0];
      if (t) onEnd(t.clientX, t.clientY);
    });
  }

  getBlockCategory(block, rule) {
    if (rule === 'color') return block.color.id;
    if (rule === 'shape') return block.shape.id;
    return block.size.id;
  }

  trySortSelectedTo(chosenCategoryKey, basketEl) {
    const blk = this.blocks[this.selectedIndex];
    if (!blk || blk.sorted) return;

    const expectedKey = this.getBlockCategory(blk, this.currentRule);
    const msgBar = document.getElementById('sorting-msg-bar');

    if (chosenCategoryKey === expectedKey) {
      blk.sorted = true;
      this.sortedCount++;
      if (this.audio) this.audio.playCorrect();

      basketEl.classList.remove('basket-pop');
      void basketEl.offsetWidth;
      basketEl.classList.add('basket-pop');

      const progressBadge = document.getElementById('sorting-progress-badge');
      if (progressBadge) progressBadge.textContent = `🧩 ${this.sortedCount} / ${this.blocks.length}`;

      if (msgBar) msgBar.textContent = '🎉 放對了！好專心喔！';

      // Move spotlight to next unsorted block
      const nextIdx = this.blocks.findIndex(b => !b.sorted);
      if (nextIdx !== -1) {
        this.selectedIndex = nextIdx;
      }
      this.refreshTrayActive();

      // Check Victory
      if (this.sortedCount >= this.blocks.length) {
        this.handleRoundComplete();
        return;
      }

      // Check Sudden Mid-Round Rule Switch!
      if (this.hasMidRoundSwitch && !this.didSwitchYet && this.sortedCount >= this.switchAtCount) {
        this.didSwitchYet = true;
        this.currentRule = this.nextRuleAfterSwitch;
        this.triggerRuleSwitchUI();
      }
    } else {
      if (this.audio) this.audio.playIncorrect();
      basketEl.classList.remove('spot-shake');
      void basketEl.offsetWidth;
      basketEl.classList.add('spot-shake');

      const info = this.getRuleDisplay(this.currentRule);
      if (msgBar) msgBar.textContent = `💡 仔細看喔！現在是${info.text}！`;
      MiniGameEngine.speakMandarin(`再看一次，現在要${info.text}喔！`);
    }
  }

  triggerRuleSwitchUI() {
    const ruleBanner = document.getElementById('sorting-rule-banner');
    const msgBar = document.getElementById('sorting-msg-bar');
    const info = this.getRuleDisplay(this.currentRule);
    const roundPrefix = (this.engine && this.engine.sessionTotalChallenges > 1)
      ? `第 ${this.engine.currentChallengeIndex}/${this.engine.sessionTotalChallenges} 關 · `
      : '';

    if (ruleBanner) {
      ruleBanner.innerHTML = `⚡ 規則變了！${roundPrefix}${info.icon} <strong>${info.text}</strong>`;
      ruleBanner.classList.remove('rule-flash');
      void ruleBanner.offsetWidth;
      ruleBanner.classList.add('rule-flash');
    }

    if (msgBar) {
      msgBar.textContent = `⚡ 注意！魔法變變變，現在改${info.text}囉！`;
    }

    this.renderBaskets();
    this.announceRule(true);
  }

  handleRoundComplete() {
    this.isGameActive = false;
    if (this.audio) this.audio.playComplete();
    MiniGameEngine.speakMandarin('太厲害了！你是最棒的分類小達人！');
    this.engine.recordAttempt(this.currentChallenge || { id: 'sorting_master', skillId: 'sorting_master', difficulty: 1 }, true, 1);

    setTimeout(() => {
      if (this.onCompleteCallback) this.onCompleteCallback(true);
    }, 1000);
  }

  destroy() {
    this.isGameActive = false;
    if (this.stageEl) this.stageEl.innerHTML = '';
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SortingMasterGame };
}
