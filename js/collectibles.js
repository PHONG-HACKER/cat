import * as THREE from 'three';

export class CollectibleManager {
    constructor(scene) {
        this.scene = scene;
        this.collectibles = [];
        this.pool = [];
        this.poolSize = 30;
        this.particles = [];

        // Lane positions (narrower)
        this.lanes = [-2.5, 0, 2.5];

        // Spawn settings
        this.spawnDistance = -80;
        this.despawnDistance = 10;
        this.spawnInterval = 0.5;
        this.timeSinceLastSpawn = 0;

        // Initialize pool
        this.initPool();
    }

    initPool() {
        for (let i = 0; i < this.poolSize; i++) {
            const coin = this.createCoin();
            coin.mesh.visible = false;
            this.pool.push(coin);
            this.scene.add(coin.mesh);
        }
    }

    createCoin() {
        const group = new THREE.Group();

        // Main coin body (torus for ring shape)
        const ringGeometry = new THREE.TorusGeometry(0.4, 0.15, 8, 16);
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.9
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.y = Math.PI / 2;
        group.add(ring);

        // Inner glow
        const innerGeometry = new THREE.SphereGeometry(0.25, 8, 8);
        const innerMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffaa,
            transparent: true,
            opacity: 0.6
        });
        const inner = new THREE.Mesh(innerGeometry, innerMaterial);
        group.add(inner);

        // Outer glow (larger transparent sphere)
        const glowGeometry = new THREE.SphereGeometry(0.6, 8, 8);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.2
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        group.add(glow);

        return {
            mesh: group,
            active: false,
            collisionBox: new THREE.Box3(),
            rotationSpeed: 2 + Math.random()
        };
    }

    getFromPool() {
        for (const coin of this.pool) {
            if (!coin.active) {
                return coin;
            }
        }

        // Create new if pool exhausted
        const coin = this.createCoin();
        this.pool.push(coin);
        this.scene.add(coin.mesh);
        return coin;
    }

    returnToPool(coin) {
        coin.active = false;
        coin.mesh.visible = false;
    }

    spawn(laneIndex = null, zOffset = 0) {
        const coin = this.getFromPool();

        if (laneIndex === null) {
            laneIndex = Math.floor(Math.random() * 3);
        }

        coin.mesh.position.set(
            this.lanes[laneIndex],
            1.5 + Math.random() * 0.5, // Varying heights
            this.spawnDistance + zOffset
        );
        coin.mesh.visible = true;
        coin.active = true;
        coin.lane = laneIndex;

        this.collectibles.push(coin);
    }

    spawnRow() {
        // Spawn a row of coins in a random pattern
        const patterns = [
            [0, 1, 2],      // All three lanes
            [0, 1],         // Left and center
            [1, 2],         // Center and right
            [0, 2],         // Left and right
            [1],            // Center only
            [0],            // Left only
            [2]             // Right only
        ];

        const pattern = patterns[Math.floor(Math.random() * patterns.length)];

        // Spawn coins in a line
        const numCoins = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < numCoins; i++) {
            const lane = pattern[Math.floor(Math.random() * pattern.length)];
            this.spawn(lane, -i * 2);
        }
    }

    spawnOnTrain(train) {
        // Spawn a line of coins on top of a train
        if (!train || !train.active) return;

        const trainX = train.mesh.position.x;
        const trainTopY = train.topY + 0.8; // Slightly above train surface
        const trainZ = train.mesh.position.z;
        const trainLength = train.totalLength;

        // Spawn coins along the train length
        const coinSpacing = 3;
        const numCoins = Math.floor(trainLength / coinSpacing);

        for (let i = 0; i < numCoins; i++) {
            const coin = this.getFromPool();

            const zPos = trainZ - i * coinSpacing + train.carLength / 2;

            coin.mesh.position.set(
                trainX,
                trainTopY,
                zPos
            );
            coin.mesh.visible = true;
            coin.active = true;
            coin.onTrain = true; // Mark as train coin
            coin.baseY = trainTopY; // Store base height for floating animation

            this.collectibles.push(coin);
        }
    }

    createCollectParticles(position) {
        const particleCount = 10;

        for (let i = 0; i < particleCount; i++) {
            const geometry = new THREE.SphereGeometry(0.1, 4, 4);
            const material = new THREE.MeshBasicMaterial({
                color: 0xffff00,
                transparent: true,
                opacity: 1
            });
            const particle = new THREE.Mesh(geometry, material);

            particle.position.copy(position);

            // Random velocity
            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 8,
                Math.random() * 6 + 2,
                (Math.random() - 0.5) * 8
            );

            this.particles.push({
                mesh: particle,
                velocity,
                life: 1
            });

            this.scene.add(particle);
        }
    }

    update(deltaTime, speed) {
        // Spawn new collectibles
        this.timeSinceLastSpawn += deltaTime;
        if (this.timeSinceLastSpawn >= this.spawnInterval) {
            if (Math.random() < 0.6) { // 60% chance to spawn
                this.spawnRow();
            }
            this.timeSinceLastSpawn = 0;
            this.spawnInterval = 0.8 + Math.random() * 1.2;
        }

        // Update collectibles
        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const coin = this.collectibles[i];

            // Move towards player
            coin.mesh.position.z += speed * deltaTime;

            // Rotation animation
            coin.mesh.rotation.y += coin.rotationSpeed * deltaTime;

            // Floating animation (use baseY for train coins)
            const baseY = coin.baseY || 1.5;
            coin.mesh.position.y = baseY + Math.sin(Date.now() * 0.005 + i) * 0.2;

            // Update collision box
            coin.collisionBox.set(
                new THREE.Vector3(
                    coin.mesh.position.x - 0.5,
                    coin.mesh.position.y - 0.5,
                    coin.mesh.position.z - 0.5
                ),
                new THREE.Vector3(
                    coin.mesh.position.x + 0.5,
                    coin.mesh.position.y + 0.5,
                    coin.mesh.position.z + 0.5
                )
            );

            // Remove if passed player
            if (coin.mesh.position.z > this.despawnDistance) {
                this.returnToPool(coin);
                this.collectibles.splice(i, 1);
            }
        }

        // Update particles
        this.updateParticles(deltaTime);
    }

    updateParticles(deltaTime) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];

            // Apply velocity
            particle.mesh.position.add(
                particle.velocity.clone().multiplyScalar(deltaTime)
            );

            // Apply gravity
            particle.velocity.y -= 15 * deltaTime;

            // Fade out
            particle.life -= deltaTime * 2;
            particle.mesh.material.opacity = particle.life;

            // Remove dead particles
            if (particle.life <= 0) {
                this.scene.remove(particle.mesh);
                particle.mesh.geometry.dispose();
                particle.mesh.material.dispose();
                this.particles.splice(i, 1);
            }
        }
    }

    checkCollection(playerBox) {
        let collected = 0;

        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const coin = this.collectibles[i];

            if (coin.active && coin.collisionBox.intersectsBox(playerBox)) {
                // Create particles at collection point
                this.createCollectParticles(coin.mesh.position.clone());

                // Return to pool
                this.returnToPool(coin);
                this.collectibles.splice(i, 1);
                collected++;
            }
        }

        return collected;
    }

    reset() {
        // Return all collectibles to pool
        for (const coin of this.collectibles) {
            this.returnToPool(coin);
        }
        this.collectibles = [];

        // Remove all particles
        for (const particle of this.particles) {
            this.scene.remove(particle.mesh);
            particle.mesh.geometry.dispose();
            particle.mesh.material.dispose();
        }
        this.particles = [];

        this.timeSinceLastSpawn = 0;
    }
}
