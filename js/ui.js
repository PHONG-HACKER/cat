export class UI {
    constructor() {
        // Get UI elements
        this.scoreDisplay = document.getElementById('score-display');
        this.currentScoreEl = document.getElementById('current-score');
        this.coinCountEl = document.getElementById('coin-count');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.finalScoreEl = document.getElementById('final-score');
        this.highScoreEl = document.getElementById('high-score');
        this.startButton = document.getElementById('start-button');
        this.restartButton = document.getElementById('restart-button');

        // Callbacks
        this.onStart = null;
        this.onRestart = null;

        // Setup event listeners
        this.setupEventListeners();
    }

    setupEventListeners() {
        this.startButton.addEventListener('click', () => {
            if (this.onStart) this.onStart();
        });

        this.restartButton.addEventListener('click', () => {
            if (this.onRestart) this.onRestart();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' || e.code === 'Enter') {
                if (!this.startScreen.classList.contains('hidden')) {
                    if (this.onStart) this.onStart();
                } else if (!this.gameOverScreen.classList.contains('hidden')) {
                    if (this.onRestart) this.onRestart();
                }
            }
        });
    }

    showStartScreen() {
        this.startScreen.classList.remove('hidden');
        this.gameOverScreen.classList.add('hidden');
        this.scoreDisplay.classList.remove('visible');
    }

    hideStartScreen() {
        this.startScreen.classList.add('hidden');
        this.scoreDisplay.classList.add('visible');
    }

    showGameOver(score, coins, highScore) {
        this.gameOverScreen.classList.remove('hidden');
        this.finalScoreEl.textContent = `Score: ${Math.floor(score)} (${coins} coins)`;
        this.highScoreEl.textContent = `High Score: ${Math.floor(highScore)}`;
    }

    hideGameOver() {
        this.gameOverScreen.classList.add('hidden');
    }

    updateScore(score) {
        this.currentScoreEl.textContent = Math.floor(score);
    }

    updateCoins(coins) {
        this.coinCountEl.textContent = coins;
    }

    reset() {
        this.updateScore(0);
        this.updateCoins(0);
        this.hideGameOver();
    }
}
