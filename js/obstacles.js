import * as THREE from 'three';

export class ObstacleManager {
    constructor(scene) {
        this.scene = scene;
        this.obstacles = [];
        this.trains = [];
        this.trainObstacles = []; // Obstacles on top of trains
        this.pool = [];
        this.trainPool = [];
        this.poolSize = 15;
        this.trainPoolSize = 10;

        // Lane positions (narrower - must match player lanes)
        this.lanes = [-2.5, 0, 2.5];

        // Spawn settings
        this.spawnDistance = -100;
        this.despawnDistance = 15;
        this.minSpawnInterval = 1.0;
        this.maxSpawnInterval = 2.5;
        this.nextSpawnTime = 1.5;
        this.timeSinceLastSpawn = 0;

        // Train spawn settings
        this.trainSpawnChance = 0.35;
        this.lastTrainTime = 0;
        this.minTrainInterval = 3;

        // Initialize object pools
        this.initPool();
        this.initTrainPool();
    }

    initPool() {
        for (let i = 0; i < this.poolSize; i++) {
            const obstacle = this.createObstacle();
            obstacle.mesh.visible = false;
            this.pool.push(obstacle);
            this.scene.add(obstacle.mesh);
        }
    }

    initTrainPool() {
        for (let i = 0; i < this.trainPoolSize; i++) {
            const train = this.createTrain(3); // Default 3 cars
            train.mesh.visible = false;
            this.trainPool.push(train);
            this.scene.add(train.mesh);
        }
    }

    createObstacle(type = null) {
        if (!type) {
            const types = ['low', 'tall'];
            type = types[Math.floor(Math.random() * types.length)];
        }

        let mesh;
        let height;
        let width = 0.75; // Default half-width for collision

        if (type === 'low') {
            mesh = this.createDoNotEnterSign(false);
            height = 1.2;
        } else if (type === 'tall') {
            mesh = this.createDoNotEnterSign(true);
            height = 3;
        } else if (type === 'wide') {
            mesh = this.createWideBarricade();
            height = 1.2;
            width = 3.5; // Spans all lanes
        }

        return {
            mesh,
            type,
            height,
            width,
            active: false,
            collisionBox: new THREE.Box3()
        };
    }

    createTrain(numCars) {
        const group = new THREE.Group();
        const trainHeight = 1.8; // Subway height
        const carLength = 4;
        const carWidth = 2.2;
        const totalLength = numCars * carLength + (numCars - 1) * 0.2;

        // Subway colors - silver/gray with colored stripe
        const bodyColor = 0xC0C0C0; // Silver
        const stripeColor = 0x2196F3; // Blue stripe
        const windowColor = 0x1a1a2a; // Dark windows
        const trimColor = 0x666666; // Gray trim

        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: bodyColor,
            roughness: 0.3,
            metalness: 0.7
        });

        const stripeMaterial = new THREE.MeshStandardMaterial({
            color: stripeColor,
            roughness: 0.4,
            metalness: 0.3
        });

        const windowMaterial = new THREE.MeshStandardMaterial({
            color: windowColor,
            roughness: 0.1,
            metalness: 0.3
        });

        const trimMaterial = new THREE.MeshStandardMaterial({
            color: trimColor,
            roughness: 0.5,
            metalness: 0.4
        });

        // Create each car
        for (let i = 0; i < numCars; i++) {
            const carGroup = new THREE.Group();
            const zOffset = -i * (carLength + 0.2);

            // Main body - rounded subway shape
            const bodyGeom = new THREE.BoxGeometry(carWidth, trainHeight - 0.3, carLength - 0.1);
            const body = new THREE.Mesh(bodyGeom, bodyMaterial);
            body.position.set(0, trainHeight / 2 + 0.15, zOffset);
            carGroup.add(body);

            // Rounded roof
            const roofGeom = new THREE.CylinderGeometry(carWidth / 2 - 0.05, carWidth / 2 - 0.05, carLength - 0.2, 16, 1, false, 0, Math.PI);
            const roof = new THREE.Mesh(roofGeom, bodyMaterial);
            roof.rotation.x = Math.PI / 2;
            roof.rotation.z = Math.PI / 2;
            roof.position.set(0, trainHeight + 0.2, zOffset);
            carGroup.add(roof);

            // Blue stripe along sides
            const stripeGeom = new THREE.BoxGeometry(0.05, 0.4, carLength - 0.2);
            const leftStripe = new THREE.Mesh(stripeGeom, stripeMaterial);
            leftStripe.position.set(-carWidth / 2 - 0.02, trainHeight / 2 + 0.3, zOffset);
            carGroup.add(leftStripe);

            const rightStripe = new THREE.Mesh(stripeGeom, stripeMaterial);
            rightStripe.position.set(carWidth / 2 + 0.02, trainHeight / 2 + 0.3, zOffset);
            carGroup.add(rightStripe);

            // Windows - larger subway windows
            const windowGeom = new THREE.BoxGeometry(0.08, 0.7, 1.2);
            for (let w = 0; w < 2; w++) {
                const leftWindow = new THREE.Mesh(windowGeom, windowMaterial);
                leftWindow.position.set(-carWidth / 2 - 0.03, trainHeight / 2 + 0.5, zOffset + 0.8 - w * 2);
                carGroup.add(leftWindow);

                const rightWindow = new THREE.Mesh(windowGeom, windowMaterial);
                rightWindow.position.set(carWidth / 2 + 0.03, trainHeight / 2 + 0.5, zOffset + 0.8 - w * 2);
                carGroup.add(rightWindow);
            }

            // Door indents
            if (i < numCars) {
                const doorGeom = new THREE.BoxGeometry(0.08, 1.3, 0.8);
                const leftDoor = new THREE.Mesh(doorGeom, trimMaterial);
                leftDoor.position.set(-carWidth / 2 - 0.03, trainHeight / 2, zOffset);
                carGroup.add(leftDoor);

                const rightDoor = new THREE.Mesh(doorGeom, trimMaterial);
                rightDoor.position.set(carWidth / 2 + 0.03, trainHeight / 2, zOffset);
                carGroup.add(rightDoor);
            }

            // Undercarriage
            const underGeom = new THREE.BoxGeometry(carWidth - 0.4, 0.3, carLength - 0.3);
            const under = new THREE.Mesh(underGeom, trimMaterial);
            under.position.set(0, 0.15, zOffset);
            carGroup.add(under);

            // Wheels/bogies
            const wheelGeom = new THREE.CylinderGeometry(0.25, 0.25, 0.15, 16);
            const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8 });
            const wheelPositions = [
                { x: -carWidth / 2 + 0.3, z: carLength / 2 - 0.6 },
                { x: carWidth / 2 - 0.3, z: carLength / 2 - 0.6 },
                { x: -carWidth / 2 + 0.3, z: -carLength / 2 + 0.6 },
                { x: carWidth / 2 - 0.3, z: -carLength / 2 + 0.6 }
            ];

            wheelPositions.forEach(pos => {
                const wheel = new THREE.Mesh(wheelGeom, wheelMaterial);
                wheel.rotation.z = Math.PI / 2;
                wheel.position.set(pos.x, 0.25, zOffset + pos.z);
                carGroup.add(wheel);
            });

            // Connector between cars (except last)
            if (i < numCars - 1) {
                const connectorGeom = new THREE.BoxGeometry(0.8, 0.6, 0.3);
                const connector = new THREE.Mesh(connectorGeom, trimMaterial);
                connector.position.set(0, trainHeight / 2, zOffset - carLength / 2 - 0.1);
                carGroup.add(connector);
            }

            group.add(carGroup);
        }

        // Front of train - cab window and destination sign
        const cabWindowGeom = new THREE.BoxGeometry(1.2, 0.6, 0.1);
        const cabWindow = new THREE.Mesh(cabWindowGeom, windowMaterial);
        cabWindow.position.set(0, trainHeight / 2 + 0.5, carLength / 2 + 0.05);
        group.add(cabWindow);

        // Destination sign (lit)
        const signGeom = new THREE.BoxGeometry(1.5, 0.3, 0.08);
        const signMaterial = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
        const sign = new THREE.Mesh(signGeom, signMaterial);
        sign.position.set(0, trainHeight + 0.4, carLength / 2 + 0.05);
        group.add(sign);

        // Headlights
        const lightGeom = new THREE.CircleGeometry(0.15, 16);
        const lightMaterial = new THREE.MeshBasicMaterial({ color: 0xffffcc });

        const leftLight = new THREE.Mesh(lightGeom, lightMaterial);
        leftLight.position.set(-0.6, trainHeight / 2 + 0.2, carLength / 2 + 0.06);
        group.add(leftLight);

        const rightLight = new THREE.Mesh(lightGeom, lightMaterial);
        rightLight.position.set(0.6, trainHeight / 2 + 0.2, carLength / 2 + 0.06);
        group.add(rightLight);

        return {
            mesh: group,
            type: 'train',
            numCars,
            carLength,
            totalLength,
            height: trainHeight,
            topY: trainHeight + 0.5, // Surface height for player to stand on
            active: false,
            frontBox: new THREE.Box3(),
            bodyBox: new THREE.Box3(),
            topBox: new THREE.Box3(),
            topObstacles: [] // Track obstacles on this train
        };
    }

    // Create "Do Not Enter" sign obstacle
    createDoNotEnterSign(tall = false) {
        const group = new THREE.Group();
        const postHeight = tall ? 2.5 : 0.8;
        const signY = tall ? 2.0 : 0.7;

        // Metal post
        const postGeom = new THREE.CylinderGeometry(0.06, 0.08, postHeight, 8);
        const postMaterial = new THREE.MeshStandardMaterial({
            color: 0x666666,
            roughness: 0.4,
            metalness: 0.6
        });
        const post = new THREE.Mesh(postGeom, postMaterial);
        post.position.y = postHeight / 2;
        group.add(post);

        // Sign backing (red circle)
        const signGeom = new THREE.CylinderGeometry(0.5, 0.5, 0.08, 32);
        const signMaterial = new THREE.MeshStandardMaterial({
            color: 0xcc0000,
            roughness: 0.5
        });
        const signBack = new THREE.Mesh(signGeom, signMaterial);
        signBack.rotation.x = Math.PI / 2;
        signBack.position.set(0, signY, 0.05);
        group.add(signBack);

        // White border ring
        const borderGeom = new THREE.TorusGeometry(0.48, 0.06, 8, 32);
        const borderMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.5
        });
        const border = new THREE.Mesh(borderGeom, borderMaterial);
        border.position.set(0, signY, 0.1);
        group.add(border);

        // White horizontal bar (do not enter symbol)
        const barGeom = new THREE.BoxGeometry(0.7, 0.18, 0.05);
        const barMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.5
        });
        const bar = new THREE.Mesh(barGeom, barMaterial);
        bar.position.set(0, signY, 0.12);
        group.add(bar);

        // Base plate
        const baseGeom = new THREE.CylinderGeometry(0.2, 0.25, 0.1, 16);
        const base = new THREE.Mesh(baseGeom, postMaterial);
        base.position.y = 0.05;
        group.add(base);

        // For tall signs, add reflective strips on post
        if (tall) {
            const reflectorGeom = new THREE.BoxGeometry(0.12, 0.3, 0.02);
            const reflectorMat = new THREE.MeshStandardMaterial({
                color: 0xff6600,
                roughness: 0.3,
                metalness: 0.2
            });

            for (let i = 0; i < 3; i++) {
                const reflector = new THREE.Mesh(reflectorGeom, reflectorMat);
                reflector.position.set(0, 0.4 + i * 0.5, 0.06);
                group.add(reflector);
            }
        }

        return group;
    }

    // Create wide barricade (spans all lanes)
    createWideBarricade() {
        const group = new THREE.Group();

        // Main barricade body (construction barrier style)
        const barrierGeom = new THREE.BoxGeometry(7, 0.8, 0.4);
        const barrierMaterial = new THREE.MeshStandardMaterial({
            color: 0xff6600, // Orange
            roughness: 0.6
        });
        const barrier = new THREE.Mesh(barrierGeom, barrierMaterial);
        barrier.position.y = 0.6;
        group.add(barrier);

        // White reflective stripes (diagonal)
        const stripeMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.4
        });

        for (let i = 0; i < 6; i++) {
            const stripeGeom = new THREE.BoxGeometry(0.15, 0.7, 0.42);
            const stripe = new THREE.Mesh(stripeGeom, stripeMaterial);
            stripe.position.set(-2.5 + i * 1, 0.6, 0);
            stripe.rotation.z = 0.3;
            group.add(stripe);
        }

        // Support legs
        const legGeom = new THREE.BoxGeometry(0.15, 0.5, 0.3);
        const legMaterial = new THREE.MeshStandardMaterial({
            color: 0x333333,
            roughness: 0.5
        });

        const legPositions = [-3, -1.5, 0, 1.5, 3];
        legPositions.forEach(x => {
            const leg = new THREE.Mesh(legGeom, legMaterial);
            leg.position.set(x, 0.25, 0);
            group.add(leg);
        });

        // Warning lights on ends
        const lightGeom = new THREE.SphereGeometry(0.12, 8, 8);
        const lightMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });

        const leftLight = new THREE.Mesh(lightGeom, lightMaterial);
        leftLight.position.set(-3.3, 1.1, 0);
        group.add(leftLight);

        const rightLight = new THREE.Mesh(lightGeom, lightMaterial);
        rightLight.position.set(3.3, 1.1, 0);
        group.add(rightLight);

        return group;
    }

    // Create small obstacle for train tops
    createTrainTopObstacle() {
        const group = new THREE.Group();

        // Ventilation unit / AC box
        const boxGeom = new THREE.BoxGeometry(0.8, 0.5, 0.8);
        const boxMaterial = new THREE.MeshStandardMaterial({
            color: 0x666666,
            roughness: 0.5,
            metalness: 0.4
        });
        const box = new THREE.Mesh(boxGeom, boxMaterial);
        box.position.y = 0.25;
        group.add(box);

        // Grill on top
        const grillGeom = new THREE.BoxGeometry(0.7, 0.05, 0.7);
        const grillMaterial = new THREE.MeshStandardMaterial({
            color: 0x444444,
            roughness: 0.6
        });
        const grill = new THREE.Mesh(grillGeom, grillMaterial);
        grill.position.y = 0.52;
        group.add(grill);

        return {
            mesh: group,
            active: false,
            collisionBox: new THREE.Box3()
        };
    }

    getFromPool() {
        for (const obstacle of this.pool) {
            if (!obstacle.active) {
                return obstacle;
            }
        }
        const obstacle = this.createObstacle();
        this.pool.push(obstacle);
        this.scene.add(obstacle.mesh);
        return obstacle;
    }

    getTrainFromPool(numCars) {
        // Find a train with matching car count or recreate
        for (const train of this.trainPool) {
            if (!train.active) {
                if (train.numCars !== numCars) {
                    // Recreate with correct car count
                    this.scene.remove(train.mesh);
                    const newTrain = this.createTrain(numCars);
                    train.mesh = newTrain.mesh;
                    train.numCars = numCars;
                    train.totalLength = newTrain.totalLength;
                    train.carLength = newTrain.carLength;
                    train.topY = newTrain.topY;
                    train.topObstacles = [];
                    this.scene.add(train.mesh);
                }
                return train;
            }
        }
        const train = this.createTrain(numCars);
        this.trainPool.push(train);
        this.scene.add(train.mesh);
        return train;
    }

    returnToPool(obstacle) {
        obstacle.active = false;
        obstacle.mesh.visible = false;
    }

    spawn(laneIndex = null, forceType = null) {
        const obstacle = this.getFromPool();

        if (laneIndex === null) {
            laneIndex = Math.floor(Math.random() * 3);
        }

        // Determine type (wide is only spawned explicitly via forceType)
        let targetType = forceType;
        if (!targetType) {
            // Only low or tall for random spawns
            targetType = Math.random() > 0.5 ? 'low' : 'tall';
        }

        // Update obstacle if type changed
        if (obstacle.type !== targetType) {
            this.scene.remove(obstacle.mesh);
            if (targetType === 'low') {
                obstacle.mesh = this.createDoNotEnterSign(false);
                obstacle.height = 1.2;
                obstacle.width = 0.75;
            } else if (targetType === 'tall') {
                obstacle.mesh = this.createDoNotEnterSign(true);
                obstacle.height = 3;
                obstacle.width = 0.75;
            } else if (targetType === 'wide') {
                obstacle.mesh = this.createWideBarricade();
                obstacle.height = 1.2;
                obstacle.width = 3.5;
            }
            obstacle.type = targetType;
            this.scene.add(obstacle.mesh);
        }

        // Wide barriers always spawn in center
        const xPos = targetType === 'wide' ? 0 : this.lanes[laneIndex];

        obstacle.mesh.position.set(
            xPos,
            0,
            this.spawnDistance
        );
        obstacle.mesh.visible = true;
        obstacle.active = true;
        obstacle.lane = targetType === 'wide' ? -1 : laneIndex; // -1 indicates all lanes

        this.obstacles.push(obstacle);
    }

    spawnTrain(laneIndex = null, numCars = null) {
        if (laneIndex === null) {
            laneIndex = Math.floor(Math.random() * 3);
        }

        // Random train length: 8-20 cars (4x longer than before)
        if (numCars === null) {
            numCars = 8 + Math.floor(Math.random() * 13);
        }
        const train = this.getTrainFromPool(numCars);

        train.mesh.position.set(
            this.lanes[laneIndex],
            0,
            this.spawnDistance - train.totalLength / 2
        );
        train.mesh.visible = true;
        train.active = true;
        train.lane = laneIndex;

        this.trains.push(train);
        this.lastTrainTime = 0;

        return train;
    }

    spawnTrainTopObstacles(train) {
        // Clear existing top obstacles
        train.topObstacles.forEach(obs => {
            this.scene.remove(obs.mesh);
        });
        train.topObstacles = [];

        // Spawn obstacles every few cars
        const numObstacles = Math.floor(train.numCars / 4) + 1;

        for (let i = 0; i < numObstacles; i++) {
            const obs = this.createTrainTopObstacle();

            // Position on train car
            const carIndex = Math.floor(Math.random() * train.numCars);
            const zOffset = -carIndex * (train.carLength + 0.2);

            obs.mesh.position.set(
                (Math.random() - 0.5) * 1.2, // Slight x variation
                train.topY,
                zOffset
            );

            obs.active = true;
            train.mesh.add(obs.mesh);
            train.topObstacles.push(obs);
        }
    }

    spawnParallelTrains() {
        // Spawn two trains side by side
        const lanes = [0, 1, 2];
        const firstLane = lanes[Math.floor(Math.random() * lanes.length)];

        // Pick adjacent lane for second train
        let secondLane;
        if (firstLane === 0) {
            secondLane = 1;
        } else if (firstLane === 2) {
            secondLane = 1;
        } else {
            secondLane = Math.random() > 0.5 ? 0 : 2;
        }

        // Similar length trains
        const baseLength = 10 + Math.floor(Math.random() * 8);
        const train1 = this.spawnTrain(firstLane, baseLength);
        const train2 = this.spawnTrain(secondLane, baseLength + Math.floor(Math.random() * 4) - 2);

        return [train1, train2];
    }

    update(deltaTime, speed, difficulty, gameTime) {
        // Update spawn timing based on difficulty
        const spawnInterval = Math.max(
            this.minSpawnInterval,
            this.maxSpawnInterval - difficulty * 0.15
        );

        this.timeSinceLastSpawn += deltaTime;
        this.lastTrainTime += deltaTime;

        // Spawn logic
        if (this.timeSinceLastSpawn >= this.nextSpawnTime) {
            // Decide whether to spawn train or regular obstacle
            const canSpawnTrain = this.lastTrainTime >= this.minTrainInterval;

            if (canSpawnTrain && Math.random() < this.trainSpawnChance) {
                // 40% chance for parallel trains when spawning trains
                if (Math.random() < 0.4) {
                    this.spawnParallelTrains();
                } else {
                    this.spawnTrain();
                }
            } else {
                // Decide obstacle type first
                const roll = Math.random();

                if (roll < 0.4) {
                    // Wide barrier (jump required) - 40% chance - MUST JUMP
                    this.spawn(null, 'wide');
                } else if (roll < 0.7) {
                    // Low barrier - 30% chance - jump or dodge
                    this.spawn(null, 'low');

                    // Sometimes add low barriers in multiple lanes to force jumping
                    if (Math.random() < 0.4 && difficulty > 1) {
                        const lastObstacle = this.obstacles[this.obstacles.length - 1];
                        if (lastObstacle) {
                            // Add low barriers in other lanes
                            const usedLane = lastObstacle.lane;
                            const otherLanes = [0, 1, 2].filter(l => l !== usedLane);
                            // Add 1-2 more low barriers
                            const numExtra = Math.random() < 0.5 ? 1 : 2;
                            for (let i = 0; i < numExtra && i < otherLanes.length; i++) {
                                this.spawn(otherLanes[i], 'low');
                            }
                        }
                    }
                } else {
                    // Tall barrier - 30% chance - must dodge
                    this.spawn(null, 'tall');

                    // Occasionally spawn tall barriers in multiple lanes
                    if (Math.random() < 0.3 && difficulty > 2) {
                        const lastObstacle = this.obstacles[this.obstacles.length - 1];
                        if (lastObstacle) {
                            const secondLane = Math.floor(Math.random() * 3);
                            if (secondLane !== lastObstacle.lane) {
                                this.spawn(secondLane, 'tall');
                            }
                        }
                    }
                }
            }

            this.timeSinceLastSpawn = 0;
            this.nextSpawnTime = spawnInterval + Math.random() * 0.8;
        }

        // Update regular obstacles
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obstacle = this.obstacles[i];
            obstacle.mesh.position.z += speed * deltaTime;

            const halfWidth = obstacle.width || 0.75;
            const halfDepth = 0.4;
            obstacle.collisionBox.set(
                new THREE.Vector3(
                    obstacle.mesh.position.x - halfWidth,
                    0,
                    obstacle.mesh.position.z - halfDepth
                ),
                new THREE.Vector3(
                    obstacle.mesh.position.x + halfWidth,
                    obstacle.height,
                    obstacle.mesh.position.z + halfDepth
                )
            );

            if (obstacle.mesh.position.z > this.despawnDistance) {
                this.returnToPool(obstacle);
                this.obstacles.splice(i, 1);
            }
        }

        // Update trains
        for (let i = this.trains.length - 1; i >= 0; i--) {
            const train = this.trains[i];
            train.mesh.position.z += speed * deltaTime;

            const halfWidth = 1.1;
            const frontZ = train.mesh.position.z + train.carLength / 2;
            const backZ = train.mesh.position.z - train.totalLength + train.carLength / 2;

            // Front collision box (deadly)
            train.frontBox.set(
                new THREE.Vector3(
                    train.mesh.position.x - halfWidth,
                    0,
                    frontZ - 0.5
                ),
                new THREE.Vector3(
                    train.mesh.position.x + halfWidth,
                    train.height + 0.5,
                    frontZ + 0.5
                )
            );

            // Body collision box (sides - deadly)
            train.bodyBox.set(
                new THREE.Vector3(
                    train.mesh.position.x - halfWidth,
                    0,
                    backZ
                ),
                new THREE.Vector3(
                    train.mesh.position.x + halfWidth,
                    train.height - 0.3,
                    frontZ - 0.5
                )
            );

            // Top surface box (for landing)
            train.topBox.set(
                new THREE.Vector3(
                    train.mesh.position.x - halfWidth + 0.2,
                    train.height - 0.5,
                    backZ + 0.5
                ),
                new THREE.Vector3(
                    train.mesh.position.x + halfWidth - 0.2,
                    train.height + 1,
                    frontZ - 0.3
                )
            );

            // Update collision boxes for top obstacles
            train.topObstacles.forEach(obs => {
                if (obs.active) {
                    const worldPos = new THREE.Vector3();
                    obs.mesh.getWorldPosition(worldPos);
                    obs.collisionBox.set(
                        new THREE.Vector3(worldPos.x - 0.4, worldPos.y, worldPos.z - 0.4),
                        new THREE.Vector3(worldPos.x + 0.4, worldPos.y + 0.5, worldPos.z + 0.4)
                    );
                }
            });

            if (train.mesh.position.z > this.despawnDistance + train.totalLength) {
                // Clean up top obstacles
                train.topObstacles.forEach(obs => {
                    train.mesh.remove(obs.mesh);
                });
                train.topObstacles = [];

                this.returnToPool(train);
                this.trains.splice(i, 1);
            }
        }
    }

    checkCollision(playerBox) {
        // Check regular obstacles
        for (const obstacle of this.obstacles) {
            if (obstacle.active && obstacle.collisionBox.intersectsBox(playerBox)) {
                return { hit: true, type: 'obstacle' };
            }
        }
        return { hit: false };
    }

    checkTrainTopCollision(playerBox) {
        // Check collisions with obstacles on train tops
        for (const train of this.trains) {
            if (!train.active) continue;

            for (const obs of train.topObstacles) {
                if (obs.active && obs.collisionBox.intersectsBox(playerBox)) {
                    return { hit: true, type: 'train_obstacle' };
                }
            }
        }
        return { hit: false };
    }

    checkTrainCollision(playerBox, playerFeetBox, playerY, isJumping, isFalling, jumpVelocity) {
        for (const train of this.trains) {
            if (!train.active) continue;

            const trainTopY = train.topY;

            // FIRST: Check if player can land on top (priority over collision)
            // Player must be above train level and moving downward or at apex
            if (playerY >= trainTopY - 1.0) {
                // Player is at or above train top level
                if (playerFeetBox.intersectsBox(train.topBox)) {
                    // Check if falling or at jump apex (velocity <= 0 means coming down)
                    if (isJumping || isFalling) {
                        if (jumpVelocity <= 2) { // Coming down or near apex
                            return { hit: false, type: 'land', train: train };
                        }
                    }
                }
            }

            // SECOND: Check collisions only if player is below train top
            if (playerY < trainTopY - 0.3) {
                // Check if player hits the front of the train
                if (train.frontBox.intersectsBox(playerBox)) {
                    return { hit: true, type: 'train_front', train: null };
                }

                // Check if player hits the side of the train (body collision)
                if (train.bodyBox.intersectsBox(playerBox)) {
                    return { hit: true, type: 'train_side', train: null };
                }
            }
        }
        return { hit: false, type: null, train: null };
    }

    // Check if player is still on their current train
    isStillOnTrain(playerX, playerZ, train) {
        if (!train || !train.active) return false;

        const halfWidth = 0.9;
        const frontZ = train.mesh.position.z + train.carLength / 2;
        const backZ = train.mesh.position.z - train.totalLength + train.carLength / 2;

        return (
            playerX >= train.mesh.position.x - halfWidth &&
            playerX <= train.mesh.position.x + halfWidth &&
            playerZ >= backZ &&
            playerZ <= frontZ
        );
    }

    reset() {
        for (const obstacle of this.obstacles) {
            this.returnToPool(obstacle);
        }
        this.obstacles = [];

        for (const train of this.trains) {
            // Clean up top obstacles
            train.topObstacles.forEach(obs => {
                train.mesh.remove(obs.mesh);
            });
            train.topObstacles = [];
            this.returnToPool(train);
        }
        this.trains = [];

        this.timeSinceLastSpawn = 0;
        this.nextSpawnTime = 1.5;
        this.lastTrainTime = 0;
    }
}
