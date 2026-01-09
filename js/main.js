import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

import { Environment } from './environment.js';
import { Player } from './player.js';
import { ObstacleManager } from './obstacles.js';
import { CollectibleManager } from './collectibles.js';
import { UI } from './ui.js';
import { AudioManager } from './audio.js';

class Game {
    constructor() {
        // Game state
        this.state = 'menu'; // menu, playing, gameover
        this.score = 0;
        this.coins = 0;
        this.highScore = this.loadHighScore();
        this.distance = 0;

        // Speed settings
        this.baseSpeed = 30;
        this.currentSpeed = this.baseSpeed;
        this.maxSpeed = 60;
        this.speedIncreaseRate = 0.5;

        // Time tracking
        this.clock = new THREE.Clock();
        this.gameTime = 0;

        // Initialize everything
        this.initRenderer();
        this.initScene();
        this.initCamera();
        this.initPostProcessing();
        this.initGameObjects();
        this.initControls();
        this.initUI();
        this.initAudio();

        // Start render loop
        this.animate();

        // Handle window resize
        window.addEventListener('resize', () => this.onResize());
    }

    initRenderer() {
        this.canvas = document.getElementById('game-canvas');
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x87ceeb); // Light sky blue for daytime
    }

    initScene() {
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x87ceeb, 50, 150); // Light blue fog for daytime
    }

    initCamera() {
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(0, 5, 8);
        this.camera.lookAt(0, 2, -10);
    }

    initPostProcessing() {
        this.composer = new EffectComposer(this.renderer);

        const renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(renderPass);

        const bloomPass = new UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight),
            0.8,  // Strength
            0.4,  // Radius
            0.85  // Threshold
        );
        this.composer.addPass(bloomPass);
        this.bloomPass = bloomPass;
    }

    initGameObjects() {
        this.environment = new Environment(this.scene);
        this.player = new Player(this.scene);
        this.obstacles = new ObstacleManager(this.scene);
        this.collectibles = new CollectibleManager(this.scene);

        // Track trains for coin spawning
        this.lastTrainCount = 0;
    }

    initControls() {
        // Keyboard controls
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));

        // Touch controls
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.touchStartTime = 0;
        this.isTouchJumping = false;

        this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
        this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: false });
        this.canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    }

    handleKeyDown(e) {
        if (this.state !== 'playing') return;

        switch (e.code) {
            case 'ArrowLeft':
            case 'KeyA':
                this.player.moveLeft();
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.player.moveRight();
                break;
            case 'ArrowUp':
            case 'Space':
            case 'KeyW':
                e.preventDefault();
                if (!e.repeat) { // Only on initial press, not repeat
                    if (!this.player.isJumping) {
                        this.audio.playJump();
                    }
                    this.player.startJump();
                }
                break;
        }
    }

    handleKeyUp(e) {
        if (this.state !== 'playing') return;

        switch (e.code) {
            case 'ArrowUp':
            case 'Space':
            case 'KeyW':
                this.player.releaseJump();
                break;
        }
    }

    handleTouchStart(e) {
        if (this.state !== 'playing') return;
        e.preventDefault();

        const touch = e.touches[0];
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;
        this.touchStartTime = Date.now();

        // Start charging jump on touch (upper half of screen)
        if (touch.clientY < window.innerHeight / 2) {
            this.isTouchJumping = true;
            if (!this.player.isJumping) {
                this.audio.playJump();
            }
            this.player.startJump();
        }
    }

    handleTouchEnd(e) {
        if (this.state !== 'playing') return;
        e.preventDefault();

        const touch = e.changedTouches[0];
        const deltaX = touch.clientX - this.touchStartX;
        const deltaY = touch.clientY - this.touchStartY;
        const deltaTime = Date.now() - this.touchStartTime;

        // Release jump if was charging
        if (this.isTouchJumping) {
            this.player.releaseJump();
            this.isTouchJumping = false;
            return;
        }

        // Minimum swipe distance and maximum time
        const minSwipeDistance = 30;
        const maxSwipeTime = 300;

        if (deltaTime < maxSwipeTime) {
            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                // Horizontal swipe
                if (deltaX > minSwipeDistance) {
                    this.player.moveRight();
                } else if (deltaX < -minSwipeDistance) {
                    this.player.moveLeft();
                }
            }
        }
    }

    initUI() {
        this.ui = new UI();

        this.ui.onStart = () => this.startGame();
        this.ui.onRestart = () => this.restartGame();

        this.ui.showStartScreen();
    }

    initAudio() {
        this.audio = new AudioManager();
        // Audio will be initialized on first user interaction
    }

    startGame() {
        this.state = 'playing';
        this.score = 0;
        this.coins = 0;
        this.distance = 0;
        this.currentSpeed = this.baseSpeed;
        this.gameTime = 0;
        this.clock.start();

        // Initialize and start audio
        this.audio.init();
        this.audio.startCityAmbience();

        this.ui.hideStartScreen();
        this.ui.updateScore(0);
        this.ui.updateCoins(0);
    }

    restartGame() {
        // Reset all game objects
        this.player.reset();
        this.obstacles.reset();
        this.collectibles.reset();
        this.lastTrainCount = 0;

        this.ui.hideGameOver();
        this.startGame();
    }

    gameOver() {
        this.state = 'gameover';

        // Play game over sound and stop city ambience
        this.audio.playGameOver();
        this.audio.stopCityAmbience();
        this.audio.cleanup();

        // Calculate final score
        const finalScore = this.score + this.coins * 10;

        // Update high score
        if (finalScore > this.highScore) {
            this.highScore = finalScore;
            this.saveHighScore(this.highScore);
        }

        // Show game over screen
        this.ui.showGameOver(finalScore, this.coins, this.highScore);

        // Screen shake effect
        this.screenShake(0.5);
    }

    updateTrainSounds() {
        // Track active train IDs and update/create sounds
        const activeTrainIds = new Set();

        for (const train of this.obstacles.trains) {
            if (!train.active) continue;

            const trainId = train.id || train.mesh.uuid;
            activeTrainIds.add(trainId);

            // Calculate distance from player to train
            const distance = Math.abs(train.mesh.position.z - this.player.mesh.position.z);

            // Start rumble if close enough
            if (distance < 60) {
                this.audio.startTrainRumble(trainId);
                this.audio.updateTrainVolume(trainId, distance, 60);
            }
        }

        // Stop sounds for trains that are no longer active
        if (this.audio.trainSounds) {
            for (const trainId of this.audio.trainSounds.keys()) {
                if (!activeTrainIds.has(trainId)) {
                    this.audio.stopTrainRumble(trainId);
                }
            }
        }
    }

    screenShake(duration) {
        const originalPosition = this.camera.position.clone();
        const startTime = Date.now();
        const intensity = 0.5;

        const shake = () => {
            const elapsed = (Date.now() - startTime) / 1000;
            if (elapsed < duration) {
                const decay = 1 - elapsed / duration;
                this.camera.position.x = originalPosition.x + (Math.random() - 0.5) * intensity * decay;
                this.camera.position.y = originalPosition.y + (Math.random() - 0.5) * intensity * decay;
                requestAnimationFrame(shake);
            } else {
                this.camera.position.copy(originalPosition);
            }
        };
        shake();
    }

    loadHighScore() {
        const saved = localStorage.getItem('neonCatRunnerHighScore');
        return saved ? parseInt(saved) : 0;
    }

    saveHighScore(score) {
        localStorage.setItem('neonCatRunnerHighScore', Math.floor(score).toString());
    }

    update(deltaTime) {
        if (this.state !== 'playing') return;

        this.gameTime += deltaTime;

        // Increase speed over time
        this.currentSpeed = Math.min(
            this.maxSpeed,
            this.baseSpeed + this.gameTime * this.speedIncreaseRate
        );

        // Calculate difficulty level (0-10)
        const difficulty = Math.min(10, this.gameTime / 10);

        // Update game objects
        this.environment.update(deltaTime, this.currentSpeed);
        this.player.update(deltaTime, this.currentSpeed);
        this.obstacles.update(deltaTime, this.currentSpeed, difficulty, this.gameTime);
        this.collectibles.update(deltaTime, this.currentSpeed);

        // Spawn coins on new trains and play train sound
        const currentTrainCount = this.obstacles.trains.length;
        if (currentTrainCount > this.lastTrainCount) {
            // New trains were added - spawn coins on them and play horn
            for (let i = this.lastTrainCount; i < currentTrainCount; i++) {
                const train = this.obstacles.trains[i];
                if (train && train.active) {
                    this.collectibles.spawnOnTrain(train);
                    // Play train horn for new trains
                    this.audio.playTrainApproach();
                }
            }
        }
        this.lastTrainCount = currentTrainCount;

        // Check regular obstacle collisions
        const obstacleResult = this.obstacles.checkCollision(this.player.collisionBox);
        if (obstacleResult.hit) {
            this.gameOver();
            return;
        }

        // Check train collisions and interactions
        const trainResult = this.obstacles.checkTrainCollision(
            this.player.collisionBox,
            this.player.feetBox,
            this.player.position.y,
            this.player.isJumping,
            this.player.isFalling,
            this.player.jumpVelocity
        );

        if (trainResult.hit) {
            // Player hit by train
            this.gameOver();
            return;
        } else if (trainResult.type === 'land' && trainResult.train) {
            // Player lands on train
            if (!this.player.isOnTrain || this.player.currentTrain !== trainResult.train) {
                this.player.landOnTrain(trainResult.train);
            }
        }

        // Check if player fell off train
        if (this.player.isOnTrain && this.player.currentTrain) {
            const stillOnTrain = this.obstacles.isStillOnTrain(
                this.player.position.x,
                this.player.mesh.position.z,
                this.player.currentTrain
            );

            if (!stillOnTrain) {
                this.player.fallOffTrain();
            }
        }

        // Check coin collection
        const collected = this.collectibles.checkCollection(this.player.collisionBox);
        if (collected > 0) {
            this.coins += collected;
            this.ui.updateCoins(this.coins);
            // Play coin sound for each collected
            for (let i = 0; i < collected; i++) {
                setTimeout(() => this.audio.playCoinCollect(), i * 50);
            }
        }

        // Update train sounds
        this.updateTrainSounds();

        // Update score (based on distance)
        this.distance += this.currentSpeed * deltaTime;
        this.score = this.distance / 10;
        this.ui.updateScore(this.score);

        // Camera follow with height adjustment for train riding
        const targetCameraX = this.player.position.x * 0.3;
        const targetCameraY = 5 + (this.player.isOnTrain ? 2 : 0);
        this.camera.position.x += (targetCameraX - this.camera.position.x) * deltaTime * 5;
        this.camera.position.y += (targetCameraY - this.camera.position.y) * deltaTime * 3;
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const deltaTime = Math.min(this.clock.getDelta(), 0.1); // Cap delta time

        this.update(deltaTime);

        // Render with post-processing
        this.composer.render();
    }

    onResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(width, height);
        this.composer.setSize(width, height);
    }
}

// Start the game when page loads
window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
