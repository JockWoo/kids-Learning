/**
 * GameAdapter - Module to connect Learning Engine / Question Engine with Mini-Games
 * Uses a persistent QuestionEngine instance so recent questions never repeat every 3 rounds.
 */
class GameAdapter {
  static getEngine(maxRange = 10) {
    if (!GameAdapter._engine && typeof QuestionEngine !== 'undefined') {
      GameAdapter._engine = new QuestionEngine({ maxNumber: maxRange });
    }
    if (GameAdapter._engine) {
      GameAdapter._engine.setMaxNumber(maxRange);
    }
    return GameAdapter._engine || null;
  }

  /**
   * Create a normalized challenge payload for mini-games
   * @param {string} mode - 'counting' | 'addition' | 'subtraction' | 'challenge'
   * @param {number} maxRange - 5, 10, or 20
   * @returns {Object} Normalized challenge object
   */
  static createChallenge(mode = 'counting', maxRange = 10) {
    let question = null;
    const engine = GameAdapter.getEngine(maxRange);

    if (engine) {
      try {
        // Ensure answer >= 1 for counting/fruit mini-games
        for (let tries = 0; tries < 5; tries++) {
          const candidate = engine.generateQuestion(mode);
          if (candidate && (candidate.answer >= 1 || mode === 'subtraction')) {
            question = candidate;
            break;
          }
        }
      } catch (e) {
        console.warn('GameAdapter fallback on QuestionEngine error:', e);
      }
    }

    if (!question) {
      question = GameAdapter.fallbackGenerator(mode, maxRange);
    }

    const activeMode = question.type || mode;
    return GameAdapter.normalizePayload(question, activeMode, maxRange);
  }

  /**
   * Convert raw question into normalized mini-game challenge
   */
  static normalizePayload(q, mode, maxRange = 10) {
    const fruits = ['🍎', '🍌', '🍊', '🍓', '🍇', '🍐', '🍉', '🍒', '🍑'];
    const fruitIcon = fruits[Math.floor(Math.random() * fruits.length)];
    const operands = q.operands || [q.answer];

    return {
      id: 'challenge_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
      skillId: mode,
      difficulty: maxRange,
      prompt: q.prompt || `算算看：${q.answer}`,
      visualType: q.visualType || mode,
      targetValue: q.answer,
      operands: operands,
      choices: q.choices || [Math.max(0, q.answer - 1), q.answer, q.answer + 1],
      correctAnswer: q.answer,
      icon: fruitIcon,
      rawQuestion: q
    };
  }

  /**
   * Fallback standalone generator
   */
  static fallbackGenerator(mode, maxRange) {
    if (mode === 'addition') {
      const a = Math.floor(Math.random() * (maxRange / 2)) + 1;
      const b = Math.floor(Math.random() * (maxRange / 2)) + 1;
      const ans = a + b;
      return {
        type: 'addition',
        prompt: `${a} + ${b} = ?`,
        answer: ans,
        operands: [a, b],
        choices: [ans, ans + 1, Math.max(1, ans - 1)].sort(() => Math.random() - 0.5)
      };
    } else if (mode === 'subtraction') {
      const a = Math.floor(Math.random() * Math.max(2, maxRange - 1)) + 2;
      const b = Math.floor(Math.random() * (a - 1)) + 1;
      const ans = a - b;
      return {
        type: 'subtraction',
        prompt: `${a} - ${b} = ?`,
        answer: ans,
        operands: [a, b],
        choices: [ans, ans + 1, Math.max(0, ans - 1)].sort(() => Math.random() - 0.5)
      };
    } else {
      const count = Math.floor(Math.random() * Math.min(8, maxRange)) + 1;
      return {
        type: 'counting',
        prompt: `接到 ${count} 顆水果`,
        answer: count,
        operands: [count],
        choices: [count, count + 1, Math.max(1, count - 1)].sort(() => Math.random() - 0.5)
      };
    }
  }
}

GameAdapter._engine = null;

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GameAdapter };
}
