/**
 * MiniGameHub - Controller for Mini Game Hub, Navigation, and Session Lifecycle
 */
document.addEventListener('DOMContentLoaded', () => {
  // Audio Controller Proxy
  const audioController = (typeof audio !== 'undefined') ? audio : {
    playClick: () => {},
    playCorrect: () => {},
    playIncorrect: () => {},
    playComplete: () => {}
  };

  const engine = new MiniGameEngine();

  // Elements
  const viewHub = document.getElementById('view-hub');
  const viewGame = document.getElementById('view-game-stage');
  const viewResult = document.getElementById('view-result');
  const stageContainer = document.getElementById('stage-container');
  const headerTotalStars = document.getElementById('header-total-stars');
  const btnHeaderHub = document.getElementById('btn-header-hub');

  let activeGameInstance = null;
  let spotSceneQueue = [];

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

  // Handle Game Card Selection in Hub
  document.querySelectorAll('.game-card').forEach(card => {
    card.addEventListener('click', () => {
      const gameId = card.getAttribute('data-game');
      audioController.playClick();
      startMiniGameSession(gameId);
    });
  });

  function startMiniGameSession(gameId) {
    let totalRounds = 3;
    if (gameId === 'coloring') totalRounds = 1;
    if (gameId === 'spot_diff') {
      totalRounds = 5;
      spotSceneQueue = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, totalRounds);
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
    } else if (engine.currentGameId === 'spot_diff') {
      const sceneIndex = spotSceneQueue[engine.currentChallengeIndex - 1] ?? (engine.currentChallengeIndex - 1);
      challenge = { id: 'spot_' + sceneIndex, skillId: 'spot_diff', difficulty: 1, sceneIndex };
    } else {
      let mode = 'counting';
      if (engine.currentChallengeIndex >= 2) mode = 'addition';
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

  // Result Actions
  document.getElementById('btn-result-replay')?.addEventListener('click', () => {
    audioController.playClick();
    startMiniGameSession(engine.currentGameId || 'catch_fruit');
  });

  document.getElementById('btn-result-hub')?.addEventListener('click', () => {
    audioController.playClick();
    showView('view-hub');
  });

  updateStarsUI();

  // Support optional direct launch via hash (#coloring, #spot_diff, etc.)
  const hashGame = window.location.hash.replace('#', '');
  if (['coloring', 'spot_diff', 'catch_fruit', 'feed_monster', 'treasure_box'].includes(hashGame)) {
    startMiniGameSession(hashGame);
  }
});
