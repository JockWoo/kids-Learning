/**
 * MiniGameHub - Controller for Mini Game Hub, Navigation, and Session Lifecycle
 */
document.addEventListener('DOMContentLoaded', () => {
  const audioController = (typeof audio !== 'undefined') ? audio : {
    playClick: () => {},
    playCorrect: () => {},
    playIncorrect: () => {},
    playComplete: () => {}
  };

  const engine = new MiniGameEngine();

  const viewHub = document.getElementById('view-hub');
  const viewGame = document.getElementById('view-game-stage');
  const viewResult = document.getElementById('view-result');
  const stageContainer = document.getElementById('stage-container');
  const headerTotalStars = document.getElementById('header-total-stars');
  const btnHeaderHub = document.getElementById('btn-header-hub');
  const roundsBar = document.getElementById('mg-rounds-bar');

  let activeGameInstance = null;
  let spotSceneQueue = [];
  let selectedRounds = 5;

  function updateStarsUI() {
    if (typeof StorageEngine !== 'undefined' && headerTotalStars) {
      const stats = StorageEngine.getStats();
      headerTotalStars.textContent = stats.totalStars || 0;
    }
  }

  function showView(viewId) {
    [viewHub, viewGame, viewResult].forEach(v => {
      if (v) v.classList.remove('active');
    });
    const target = document.getElementById(viewId);
    if (target) target.classList.add('active');
    if (btnHeaderHub) {
      btnHeaderHub.style.display = (viewId === 'view-game-stage') ? 'inline-flex' : 'none';
    }
    updateStarsUI();
  }

  if (roundsBar) {
    roundsBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.mg-round-btn');
      if (!btn) return;
      const val = parseInt(btn.getAttribute('data-rounds'), 10);
      if (!Number.isNaN(val)) {
        selectedRounds = val;
        roundsBar.querySelectorAll('.mg-round-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        audioController.playClick();
      }
    });
  }

  if (btnHeaderHub) {
    btnHeaderHub.addEventListener('click', () => {
      audioController.playClick();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (activeGameInstance) {
        activeGameInstance.destroy();
        activeGameInstance = null;
      }
      showView('view-hub');
    });
  }

  document.querySelectorAll('.game-card').forEach(card => {
    card.addEventListener('click', () => {
      const gameId = card.getAttribute('data-game');
      audioController.playClick();
      startMiniGameSession(gameId);
    });
  });

  function startMiniGameSession(gameId) {
    const totalRounds = (gameId === 'coloring' || gameId === 'memory_match') ? 1 : selectedRounds;
    if (gameId === 'spot_diff') {
      const themeIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
      spotSceneQueue = themeIndices.slice(0, totalRounds);
    }
    engine.startSession(gameId, totalRounds);
    showView('view-game-stage');
    nextChallenge();
  }

  function nextChallenge() {
    if (engine.currentChallengeIndex >= engine.sessionTotalChallenges) {
      finishSession();
      return;
    }

    engine.currentChallengeIndex++;

    let challenge;
    if (engine.currentGameId === 'coloring') {
      challenge = { id: 'coloring_session', skillId: 'coloring', difficulty: 1 };
    } else if (engine.currentGameId === 'memory_match') {
      challenge = { id: 'memory_' + Date.now(), skillId: 'memory_match', difficulty: 1 };
    } else if (engine.currentGameId === 'sorting_master') {
      challenge = { id: 'sorting_' + Date.now() + '_' + engine.currentChallengeIndex, skillId: 'sorting_master', difficulty: 1 };
    } else if (engine.currentGameId === 'dot_copy') {
      const tiers = ['easy', 'medium', 'medium', 'hard', 'hard'];
      const tier = tiers[(engine.currentChallengeIndex - 1) % tiers.length];
      challenge = { id: 'dotcopy_' + Date.now() + '_' + engine.currentChallengeIndex, skillId: 'dot_copy', difficulty: 1, difficultyTier: tier };
    } else if (engine.currentGameId === 'maze') {
      const tiers = ['easy', 'easy', 'medium', 'medium', 'hard'];
      const tier = tiers[(engine.currentChallengeIndex - 1) % tiers.length];
      challenge = { id: 'maze_' + Date.now() + '_' + engine.currentChallengeIndex, skillId: 'maze', difficulty: 1, difficultyTier: tier };
    } else if (engine.currentGameId === 'spot_diff') {
      const sceneIndex = spotSceneQueue[engine.currentChallengeIndex - 1];
      challenge = {
        id: 'spot_' + Date.now() + '_' + engine.currentChallengeIndex,
        skillId: 'spot_diff',
        difficulty: 1,
        sceneIndex: (typeof sceneIndex === 'number') ? sceneIndex : null
      };
    } else {
      const modes = ['counting', 'addition', 'subtraction'];
      const mode = modes[Math.floor(Math.random() * modes.length)];
      challenge = GameAdapter.createChallenge(mode, 10);
    }

    if (activeGameInstance) {
      activeGameInstance.destroy();
    }

    if (engine.currentGameId === 'catch_fruit') {
      activeGameInstance = new CatchFruitGame(stageContainer, engine, audioController);
    } else if (engine.currentGameId === 'feed_monster') {
      activeGameInstance = new FeedMonsterGame(stageContainer, engine, audioController);
    } else if (engine.currentGameId === 'treasure_box') {
      activeGameInstance = new TreasureBoxGame(stageContainer, engine, audioController);
    } else if (engine.currentGameId === 'coloring') {
      activeGameInstance = new ColoringGame(stageContainer, engine, audioController);
    } else if (engine.currentGameId === 'spot_diff') {
      activeGameInstance = new SpotDiffGame(stageContainer, engine, audioController);
    } else if (engine.currentGameId === 'maze') {
      activeGameInstance = new MazeGame(stageContainer, engine, audioController);
    } else if (engine.currentGameId === 'memory_match') {
      activeGameInstance = new MemoryMatchGame(stageContainer, engine, audioController);
    } else if (engine.currentGameId === 'sorting_master') {
      activeGameInstance = new SortingMasterGame(stageContainer, engine, audioController);
    } else if (engine.currentGameId === 'dot_copy') {
      activeGameInstance = new DotCopyGame(stageContainer, engine, audioController);
    }

    if (activeGameInstance) {
      activeGameInstance.startChallenge(challenge, () => {
        setTimeout(() => {
          nextChallenge();
        }, 500);
      });
    }
  }

  function finishSession() {
    if (activeGameInstance) {
      activeGameInstance.destroy();
      activeGameInstance = null;
    }

    const summary = engine.completeSession();
    showView('view-result');

    audioController.playComplete();

    document.getElementById('result-stars').textContent = '⭐'.repeat(summary.stars);
    if (engine.currentGameId === 'coloring') {
      document.getElementById('result-message').textContent = `太有創意了！作品完成獲得 ${summary.stars} 顆星！`;
    } else {
      document.getElementById('result-message').textContent = `太棒了！答對 ${summary.correct} / ${summary.total} 關！獲得 ${summary.stars} 顆星！`;
    }

    if (typeof launchConfetti === 'function') {
      launchConfetti();
    }
  }

  document.getElementById('btn-result-replay')?.addEventListener('click', () => {
    audioController.playClick();
    startMiniGameSession(engine.currentGameId || 'catch_fruit');
  });

  document.getElementById('btn-result-hub')?.addEventListener('click', () => {
    audioController.playClick();
    showView('view-hub');
  });

  updateStarsUI();

  const hashGame = window.location.hash.replace('#', '');
  if (['coloring', 'spot_diff', 'maze', 'memory_match', 'sorting_master', 'dot_copy', 'catch_fruit', 'feed_monster', 'treasure_box'].includes(hashGame)) {
    startMiniGameSession(hashGame);
  }
});
