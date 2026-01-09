import * as THREE from 'three';

export class Player {
    constructor(scene) {
        this.scene = scene;

        // Lane positions (narrower lanes)
        this.lanes = [-2.5, 0, 2.5];
        this.currentLane = 1; // Start in center
        this.targetLane = 1;

        // Position and movement
        this.position = new THREE.Vector3(0, 0, 0);
        this.targetX = 0;
        this.laneChangeSpeed = 12;

        // Jump properties - variable height based on hold
        this.isJumping = false;
        this.isFalling = false;
        this.jumpVelocity = 0;
        this.minJumpForce = 18;  // Tap jump (2x higher)
        this.maxJumpForce = 40;  // Full hold jump (2x higher)
        this.jumpChargeRate = 70; // How fast jump charges (adjusted for higher jumps)
        this.currentJumpCharge = 0;
        this.isChargingJump = false;
        this.gravity = 65;
        this.groundY = 0;
        this.currentGroundY = 0; // Can change when on train

        // Train riding
        this.isOnTrain = false;
        this.currentTrain = null;

        // Animation
        this.runCycle = 0;
        this.runSpeed = 15;

        // Create the cat
        this.mesh = this.createRealisticCat();
        this.mesh.rotation.y = Math.PI; // Rotate to face away from camera (back visible)
        this.mesh.position.copy(this.position);
        scene.add(this.mesh);

        // Collision box
        this.collisionBox = new THREE.Box3();
        this.feetBox = new THREE.Box3(); // For landing on trains
        this.updateCollisionBox();
    }

    createRealisticCat() {
        const cat = new THREE.Group();

        // Cute cartoon cat colors - soft orange/ginger
        const furColor = 0xFFB347; // Soft orange
        const furLightColor = 0xFFE4B5; // Moccasin/cream
        const bellyColor = 0xFFFAF0; // Floral white
        const noseColor = 0xFFB6C1; // Light pink
        const cheekBlushColor = 0xFFB6C1; // Pink blush
        const eyeColor = 0x4169E1; // Royal blue - big cute eyes

        // Materials - smooth cartoon style
        const furMaterial = new THREE.MeshStandardMaterial({
            color: furColor,
            roughness: 0.7,
            metalness: 0.0
        });

        const furLightMaterial = new THREE.MeshStandardMaterial({
            color: furLightColor,
            roughness: 0.7,
            metalness: 0.0
        });

        const bellyMaterial = new THREE.MeshStandardMaterial({
            color: bellyColor,
            roughness: 0.7,
            metalness: 0.0
        });

        // Body - Round and chubby for cute look
        const bodyGeometry = new THREE.SphereGeometry(0.45, 16, 16);
        const body = new THREE.Mesh(bodyGeometry, furMaterial);
        body.scale.set(0.8, 1, 0.9);
        body.position.set(0, 1.3, 0);
        cat.add(body);

        // Belly patch (lighter, heart-shaped area)
        const bellyGeometry = new THREE.SphereGeometry(0.35, 16, 16);
        const belly = new THREE.Mesh(bellyGeometry, bellyMaterial);
        belly.scale.set(0.6, 0.8, 0.5);
        belly.position.set(0, 1.25, 0.25);
        cat.add(belly);

        // Head - Big and round for cute proportions
        const headGeometry = new THREE.SphereGeometry(0.5, 16, 16);
        const head = new THREE.Mesh(headGeometry, furMaterial);
        head.position.set(0, 2.1, 0.1);
        head.scale.set(1, 0.95, 0.9);
        cat.add(head);
        this.head = head;

        // Face patch (lighter area around muzzle)
        const faceGeometry = new THREE.SphereGeometry(0.35, 16, 16);
        const face = new THREE.Mesh(faceGeometry, furLightMaterial);
        face.position.set(0, 2.0, 0.35);
        face.scale.set(0.9, 0.7, 0.5);
        cat.add(face);

        // Cute chubby cheeks
        const cheekGeometry = new THREE.SphereGeometry(0.18, 12, 12);
        const leftCheek = new THREE.Mesh(cheekGeometry, furLightMaterial);
        leftCheek.position.set(-0.28, 1.95, 0.3);
        leftCheek.scale.set(1, 0.8, 0.6);
        cat.add(leftCheek);

        const rightCheek = new THREE.Mesh(cheekGeometry, furLightMaterial);
        rightCheek.position.set(0.28, 1.95, 0.3);
        rightCheek.scale.set(1, 0.8, 0.6);
        cat.add(rightCheek);

        // Blush marks (pink circles on cheeks)
        const blushGeometry = new THREE.SphereGeometry(0.08, 8, 8);
        const blushMaterial = new THREE.MeshBasicMaterial({
            color: cheekBlushColor,
            transparent: true,
            opacity: 0.6
        });

        const leftBlush = new THREE.Mesh(blushGeometry, blushMaterial);
        leftBlush.position.set(-0.35, 1.9, 0.4);
        leftBlush.scale.set(1.2, 0.8, 0.3);
        cat.add(leftBlush);

        const rightBlush = new THREE.Mesh(blushGeometry, blushMaterial);
        rightBlush.position.set(0.35, 1.9, 0.4);
        rightBlush.scale.set(1.2, 0.8, 0.3);
        cat.add(rightBlush);

        // Muzzle - small and cute
        const muzzleGeometry = new THREE.SphereGeometry(0.12, 12, 12);
        const muzzle = new THREE.Mesh(muzzleGeometry, furLightMaterial);
        muzzle.position.set(0, 1.95, 0.5);
        muzzle.scale.set(1, 0.7, 0.8);
        cat.add(muzzle);

        // Ears - Rounded triangular, cute style
        const earGeometry = new THREE.ConeGeometry(0.2, 0.35, 32);

        const leftEar = new THREE.Mesh(earGeometry, furMaterial);
        leftEar.position.set(-0.32, 2.55, 0.05);
        leftEar.rotation.z = -0.25;
        leftEar.rotation.x = 0.1;
        cat.add(leftEar);

        const rightEar = new THREE.Mesh(earGeometry, furMaterial);
        rightEar.position.set(0.32, 2.55, 0.05);
        rightEar.rotation.z = 0.25;
        rightEar.rotation.x = 0.1;
        cat.add(rightEar);

        // Inner ears (pink)
        const innerEarGeometry = new THREE.ConeGeometry(0.12, 0.22, 32);
        const innerEarMaterial = new THREE.MeshStandardMaterial({ color: noseColor, roughness: 0.6 });

        const leftInnerEar = new THREE.Mesh(innerEarGeometry, innerEarMaterial);
        leftInnerEar.position.set(-0.32, 2.5, 0.12);
        leftInnerEar.rotation.z = -0.25;
        leftInnerEar.rotation.x = 0.15;
        cat.add(leftInnerEar);

        const rightInnerEar = new THREE.Mesh(innerEarGeometry, innerEarMaterial);
        rightInnerEar.position.set(0.32, 2.5, 0.12);
        rightInnerEar.rotation.z = 0.25;
        rightInnerEar.rotation.x = 0.15;
        cat.add(rightInnerEar);

        // BIG cute eyes - cartoon style
        const eyeWhiteGeometry = new THREE.SphereGeometry(0.16, 16, 16);
        const eyeWhiteMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

        const leftEyeWhite = new THREE.Mesh(eyeWhiteGeometry, eyeWhiteMaterial);
        leftEyeWhite.position.set(-0.18, 2.15, 0.4);
        leftEyeWhite.scale.set(0.9, 1.1, 0.5);
        cat.add(leftEyeWhite);

        const rightEyeWhite = new THREE.Mesh(eyeWhiteGeometry, eyeWhiteMaterial);
        rightEyeWhite.position.set(0.18, 2.15, 0.4);
        rightEyeWhite.scale.set(0.9, 1.1, 0.5);
        cat.add(rightEyeWhite);

        // Big irises (cute blue)
        const irisGeometry = new THREE.SphereGeometry(0.12, 16, 16);
        const irisMaterial = new THREE.MeshBasicMaterial({ color: eyeColor });

        const leftIris = new THREE.Mesh(irisGeometry, irisMaterial);
        leftIris.position.set(-0.18, 2.15, 0.48);
        leftIris.scale.set(0.9, 1.1, 0.5);
        cat.add(leftIris);

        const rightIris = new THREE.Mesh(irisGeometry, irisMaterial);
        rightIris.position.set(0.18, 2.15, 0.48);
        rightIris.scale.set(0.9, 1.1, 0.5);
        cat.add(rightIris);

        // Pupils (round for cute look)
        const pupilGeometry = new THREE.SphereGeometry(0.06, 12, 12);
        const pupilMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });

        const leftPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
        leftPupil.position.set(-0.18, 2.15, 0.52);
        leftPupil.scale.set(0.9, 1.1, 0.5);
        cat.add(leftPupil);

        const rightPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
        rightPupil.position.set(0.18, 2.15, 0.52);
        rightPupil.scale.set(0.9, 1.1, 0.5);
        cat.add(rightPupil);

        // Eye shine (white sparkle for cute effect)
        const shineGeometry = new THREE.SphereGeometry(0.03, 8, 8);
        const shineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

        const leftShine = new THREE.Mesh(shineGeometry, shineMaterial);
        leftShine.position.set(-0.22, 2.2, 0.54);
        cat.add(leftShine);

        const rightShine = new THREE.Mesh(shineGeometry, shineMaterial);
        rightShine.position.set(0.14, 2.2, 0.54);
        cat.add(rightShine);

        // Small secondary shine
        const leftShine2 = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), shineMaterial);
        leftShine2.position.set(-0.14, 2.1, 0.54);
        cat.add(leftShine2);

        const rightShine2 = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), shineMaterial);
        rightShine2.position.set(0.22, 2.1, 0.54);
        cat.add(rightShine2);

        // Cute little nose (triangle/heart shape)
        const noseGeometry = new THREE.SphereGeometry(0.06, 8, 8);
        const noseMaterial = new THREE.MeshStandardMaterial({ color: noseColor, roughness: 0.3 });
        const nose = new THREE.Mesh(noseGeometry, noseMaterial);
        nose.position.set(0, 1.98, 0.55);
        nose.scale.set(1.3, 0.9, 0.8);
        cat.add(nose);

        // Cute "w" shaped mouth
        const mouthMaterial = new THREE.MeshBasicMaterial({ color: 0x4a3030 });

        // Left side of mouth
        const leftMouthCurve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(-0.08, 1.92, 0.52),
            new THREE.Vector3(-0.04, 1.88, 0.55),
            new THREE.Vector3(0, 1.9, 0.54)
        );
        const leftMouthGeom = new THREE.TubeGeometry(leftMouthCurve, 8, 0.012, 8, false);
        const leftMouth = new THREE.Mesh(leftMouthGeom, mouthMaterial);
        cat.add(leftMouth);

        // Right side of mouth
        const rightMouthCurve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(0, 1.9, 0.54),
            new THREE.Vector3(0.04, 1.88, 0.55),
            new THREE.Vector3(0.08, 1.92, 0.52)
        );
        const rightMouthGeom = new THREE.TubeGeometry(rightMouthCurve, 8, 0.012, 8, false);
        const rightMouth = new THREE.Mesh(rightMouthGeom, mouthMaterial);
        cat.add(rightMouth);

        // Whiskers - cute thin ones
        const whiskerMaterial = new THREE.LineBasicMaterial({ color: 0x888888, linewidth: 1 });
        const whiskerPositions = [
            { x: -0.25, y: 1.95, z: 0.45, angle: -0.15 },
            { x: -0.27, y: 1.98, z: 0.45, angle: 0 },
            { x: -0.25, y: 2.01, z: 0.45, angle: 0.15 },
            { x: 0.25, y: 1.95, z: 0.45, angle: -0.15 },
            { x: 0.27, y: 1.98, z: 0.45, angle: 0 },
            { x: 0.25, y: 2.01, z: 0.45, angle: 0.15 },
        ];

        whiskerPositions.forEach((pos, i) => {
            const dir = i < 3 ? -1 : 1;
            const points = [
                new THREE.Vector3(pos.x, pos.y, pos.z),
                new THREE.Vector3(pos.x + dir * 0.35, pos.y + pos.angle * 0.2, pos.z + 0.05)
            ];
            const whiskerGeom = new THREE.BufferGeometry().setFromPoints(points);
            const whisker = new THREE.Line(whiskerGeom, whiskerMaterial);
            cat.add(whisker);
        });

        // Fluffy tail - cute and curved
        const tailGroup = new THREE.Group();
        this.tailSegments = [];
        const tailLength = 10;

        for (let i = 0; i < tailLength; i++) {
            const t = i / tailLength;
            const radius = 0.14 - t * 0.03;
            const tailPieceGeom = new THREE.SphereGeometry(radius, 8, 8);
            const tailPiece = new THREE.Mesh(tailPieceGeom, furMaterial);
            // Curved tail position
            const angle = t * 1.2;
            tailPiece.position.set(0, Math.sin(angle) * 0.3, -i * 0.12);
            tailGroup.add(tailPiece);
            this.tailSegments.push(tailPiece);
        }

        // Tail tip (lighter color)
        const tailTipGeom = new THREE.SphereGeometry(0.12, 8, 8);
        const tailTip = new THREE.Mesh(tailTipGeom, furLightMaterial);
        tailTip.position.set(0, 0.35, -1.1);
        tailGroup.add(tailTip);

        tailGroup.position.set(0, 1.2, -0.35);
        tailGroup.rotation.x = 0.3;
        cat.add(tailGroup);
        this.tail = tailGroup;

        // Stubby cute legs
        this.legs = [];
        this.paws = [];

        const legPositions = [
            { x: -0.2, z: 0.15, front: true },   // Front left
            { x: 0.2, z: 0.15, front: true },    // Front right
            { x: -0.22, z: -0.25, front: false }, // Back left
            { x: 0.22, z: -0.25, front: false }   // Back right
        ];

        legPositions.forEach((pos) => {
            const legGroup = new THREE.Group();

            // Short stubby leg
            const legGeom = new THREE.CapsuleGeometry(0.1, 0.25, 8, 8);
            const leg = new THREE.Mesh(legGeom, furMaterial);
            leg.position.y = 0.35;
            legGroup.add(leg);

            // Cute round paw
            const pawGeom = new THREE.SphereGeometry(0.13, 12, 12);
            const paw = new THREE.Mesh(pawGeom, furLightMaterial);
            paw.position.set(0, 0.08, 0.02);
            paw.scale.set(0.9, 0.6, 1.1);
            legGroup.add(paw);
            this.paws.push(paw);

            // Toe beans! (pink paw pads)
            const padMaterial = new THREE.MeshStandardMaterial({ color: noseColor, roughness: 0.5 });

            // Main pad
            const mainPadGeom = new THREE.SphereGeometry(0.05, 8, 8);
            const mainPad = new THREE.Mesh(mainPadGeom, padMaterial);
            mainPad.position.set(0, 0.05, 0.1);
            mainPad.scale.set(1.2, 0.5, 1);
            legGroup.add(mainPad);

            // Small toe beans
            for (let t = 0; t < 3; t++) {
                const toeGeom = new THREE.SphereGeometry(0.025, 6, 6);
                const toe = new THREE.Mesh(toeGeom, padMaterial);
                toe.position.set(-0.04 + t * 0.04, 0.05, 0.14);
                legGroup.add(toe);
            }

            legGroup.position.set(pos.x, 0.65, pos.z);
            cat.add(legGroup);
            this.legs.push(legGroup);
        });

        // Cute red collar with bell
        const collarGeometry = new THREE.TorusGeometry(0.32, 0.035, 8, 24);
        const collarMaterial = new THREE.MeshStandardMaterial({
            color: 0xff4444,
            roughness: 0.5,
            metalness: 0.2
        });
        const collar = new THREE.Mesh(collarGeometry, collarMaterial);
        collar.position.set(0, 1.75, 0.1);
        collar.rotation.x = Math.PI / 2;
        cat.add(collar);

        // Bell on collar
        const bellGeometry = new THREE.SphereGeometry(0.08, 12, 12);
        const bellMaterial = new THREE.MeshStandardMaterial({
            color: 0xffd700,
            roughness: 0.2,
            metalness: 0.8
        });
        const bell = new THREE.Mesh(bellGeometry, bellMaterial);
        bell.position.set(0, 1.68, 0.38);
        cat.add(bell);

        // Bell slit
        const bellSlitGeom = new THREE.BoxGeometry(0.06, 0.04, 0.02);
        const bellSlitMat = new THREE.MeshBasicMaterial({ color: 0x333333 });
        const bellSlit = new THREE.Mesh(bellSlitGeom, bellSlitMat);
        bellSlit.position.set(0, 1.65, 0.42);
        cat.add(bellSlit);

        return cat;
    }

    moveLeft() {
        if (this.targetLane > 0) {
            this.targetLane--;
            this.targetX = this.lanes[this.targetLane];
        }
    }

    moveRight() {
        if (this.targetLane < 2) {
            this.targetLane++;
            this.targetX = this.lanes[this.targetLane];
        }
    }

    startJump() {
        // Start jump immediately on key press, continue charging while held
        if (!this.isJumping && !this.isChargingJump) {
            this.isChargingJump = true;
            this.isJumping = true;
            this.isOnTrain = false;
            this.currentTrain = null;
            this.jumpVelocity = this.minJumpForce;
            this.currentJumpCharge = this.minJumpForce;
            this.currentGroundY = 0;
        }
    }

    releaseJump() {
        // Stop charging when key released (jump already in progress)
        if (this.isChargingJump) {
            this.isChargingJump = false;
            this.currentJumpCharge = 0;
        }
    }

    jump() {
        // Instant jump (for tap or compatibility)
        if (!this.isJumping || this.isOnTrain) {
            this.isJumping = true;
            this.isOnTrain = false;
            this.currentTrain = null;
            this.jumpVelocity = this.minJumpForce;
            this.currentGroundY = 0;
        }
    }

    landOnTrain(train) {
        this.isOnTrain = true;
        this.isJumping = false;
        this.isFalling = false;
        this.currentTrain = train;
        this.jumpVelocity = 0;
        this.currentGroundY = train.topY;
        this.position.y = train.topY;
    }

    fallOffTrain() {
        this.isOnTrain = false;
        this.currentTrain = null;
        this.isFalling = true;
        this.currentGroundY = 0;
    }

    update(deltaTime, gameSpeed) {
        // Lane movement (smooth lerp)
        const dx = this.targetX - this.position.x;
        if (Math.abs(dx) > 0.01) {
            this.position.x += dx * this.laneChangeSpeed * deltaTime;
        } else {
            this.position.x = this.targetX;
            this.currentLane = this.targetLane;
        }

        // Add upward force while holding jump (during initial part of jump)
        if (this.isChargingJump && this.isJumping && this.jumpVelocity > 0) {
            // Add extra upward force while key is held
            const extraForce = this.jumpChargeRate * deltaTime;
            this.jumpVelocity = Math.min(this.maxJumpForce, this.jumpVelocity + extraForce);
        }

        // Jump/fall physics
        if (this.isJumping || this.isFalling) {
            this.jumpVelocity -= this.gravity * deltaTime;
            this.position.y += this.jumpVelocity * deltaTime;

            if (this.position.y <= this.currentGroundY) {
                this.position.y = this.currentGroundY;
                this.isJumping = false;
                this.isFalling = false;
                this.jumpVelocity = 0;
            }
        } else if (this.isOnTrain && this.currentTrain) {
            // Stay on train surface
            this.position.y = this.currentTrain.topY;
        }

        // Update mesh position
        this.mesh.position.x = this.position.x;
        this.mesh.position.y = this.position.y;

        // Running animation
        this.runCycle += deltaTime * this.runSpeed * (gameSpeed / 30);
        this.animateRunning();

        // Tail wave animation
        this.animateTail(deltaTime);

        // Update collision boxes
        this.updateCollisionBox();
    }

    animateRunning() {
        if (this.isJumping || this.isFalling) {
            // Legs tucked during jump
            this.legs.forEach((leg) => {
                leg.rotation.x = -0.6;
            });
            // Tail streams behind
            if (this.tail) {
                this.tail.rotation.x = -0.4;
            }
        } else {
            // Running cycle
            const frontPhase = Math.sin(this.runCycle);
            const backPhase = Math.sin(this.runCycle + Math.PI);

            // Front legs
            this.legs[0].rotation.x = frontPhase * 0.5;
            this.legs[1].rotation.x = backPhase * 0.5;

            // Back legs (opposite phase, larger range)
            this.legs[2].rotation.x = backPhase * 0.6;
            this.legs[3].rotation.x = frontPhase * 0.6;

            // Slight body bob
            const bob = Math.abs(Math.sin(this.runCycle * 2)) * 0.08;
            this.mesh.position.y = this.position.y + bob;
        }

        // Head slight movement
        if (this.head) {
            this.head.rotation.x = Math.sin(this.runCycle * 2) * 0.03;
            this.head.rotation.y = Math.sin(this.runCycle) * 0.02;
        }
    }

    animateTail(deltaTime) {
        if (this.tail && this.tailSegments) {
            const time = Date.now() * 0.003;

            // Base tail movement
            this.tail.rotation.x = Math.sin(time) * 0.3 + 0.2;
            this.tail.rotation.y = Math.sin(time * 1.3) * 0.4;

            // Individual segment wave
            this.tailSegments.forEach((segment, i) => {
                const wave = Math.sin(time * 2 + i * 0.5) * 0.1;
                segment.position.y = wave;
                segment.position.x = Math.sin(time * 1.5 + i * 0.3) * 0.05;
            });
        }
    }

    updateCollisionBox() {
        // Main collision box (for obstacle hits)
        const min = new THREE.Vector3(
            this.mesh.position.x - 0.35,
            this.mesh.position.y + 0.3,
            this.mesh.position.z - 0.25
        );
        const max = new THREE.Vector3(
            this.mesh.position.x + 0.35,
            this.mesh.position.y + 2.2,
            this.mesh.position.z + 0.25
        );
        this.collisionBox.set(min, max);

        // Feet box (for landing on trains)
        const feetMin = new THREE.Vector3(
            this.mesh.position.x - 0.3,
            this.mesh.position.y,
            this.mesh.position.z - 0.3
        );
        const feetMax = new THREE.Vector3(
            this.mesh.position.x + 0.3,
            this.mesh.position.y + 0.3,
            this.mesh.position.z + 0.3
        );
        this.feetBox.set(feetMin, feetMax);
    }

    reset() {
        this.currentLane = 1;
        this.targetLane = 1;
        this.position.set(0, 0, 0);
        this.targetX = 0;
        this.isJumping = false;
        this.isFalling = false;
        this.isOnTrain = false;
        this.currentTrain = null;
        this.jumpVelocity = 0;
        this.currentGroundY = 0;
        this.mesh.position.copy(this.position);
        this.runCycle = 0;
    }
}
