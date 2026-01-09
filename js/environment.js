import * as THREE from 'three';

export class Environment {
    constructor(scene) {
        this.scene = scene;
        this.streetSegments = [];
        this.buildings = [];
        this.segmentLength = 100;
        this.numSegments = 5;
        this.scrollSpeed = 0;

        this.createLighting();
        this.createSkybox();
        this.createStreet();
        this.createBuildings();
        this.createStreetProps();
    }

    createLighting() {
        // Bright daytime ambient light
        const ambient = new THREE.AmbientLight(0xffffff, 0.7);
        this.scene.add(ambient);

        // Bright sun light
        const sunLight = new THREE.DirectionalLight(0xfffaf0, 1.2);
        sunLight.position.set(10, 30, 20);
        sunLight.castShadow = true;
        this.scene.add(sunLight);

        // Secondary fill light
        const fillLight = new THREE.DirectionalLight(0x87ceeb, 0.4);
        fillLight.position.set(-10, 15, -10);
        this.scene.add(fillLight);

        // Subtle warm light from ground reflection
        const bounceLight = new THREE.HemisphereLight(0x87ceeb, 0xf5deb3, 0.5);
        this.scene.add(bounceLight);

        this.sunLight = sunLight;
    }

    createSkybox() {
        // Bright blue daytime sky with gradient
        const skyGeometry = new THREE.SphereGeometry(500, 32, 32);
        const skyMaterial = new THREE.ShaderMaterial({
            uniforms: {
                topColor: { value: new THREE.Color(0x0088ff) },    // Bright blue
                bottomColor: { value: new THREE.Color(0x87ceeb) }, // Light sky blue
                sunColor: { value: new THREE.Color(0xffffee) },
                sunPosition: { value: new THREE.Vector3(100, 200, -50) },
                offset: { value: 10 },
                exponent: { value: 0.4 }
            },
            vertexShader: `
                varying vec3 vWorldPosition;
                void main() {
                    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                    vWorldPosition = worldPosition.xyz;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 topColor;
                uniform vec3 bottomColor;
                uniform vec3 sunColor;
                uniform vec3 sunPosition;
                uniform float offset;
                uniform float exponent;
                varying vec3 vWorldPosition;
                void main() {
                    float h = normalize(vWorldPosition + offset).y;
                    vec3 skyColor = mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0));

                    // Add sun glow
                    vec3 sunDir = normalize(sunPosition);
                    vec3 viewDir = normalize(vWorldPosition);
                    float sunDot = dot(viewDir, sunDir);
                    float sunGlow = pow(max(sunDot, 0.0), 64.0);
                    vec3 finalColor = mix(skyColor, sunColor, sunGlow * 0.7);

                    gl_FragColor = vec4(finalColor, 1.0);
                }
            `,
            side: THREE.BackSide
        });
        const sky = new THREE.Mesh(skyGeometry, skyMaterial);
        this.scene.add(sky);

        // Add fluffy clouds
        this.createClouds();
    }

    createClouds() {
        const cloudMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.9
        });

        for (let i = 0; i < 20; i++) {
            const cloud = this.createCloud();
            cloud.position.set(
                (Math.random() - 0.5) * 200,
                30 + Math.random() * 40,
                -50 - Math.random() * 300
            );
            cloud.scale.setScalar(2 + Math.random() * 3);
            this.scene.add(cloud);
        }
    }

    createCloud() {
        const group = new THREE.Group();
        const cloudMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.85
        });

        // Create cloud from multiple spheres
        const sphereCount = 5 + Math.floor(Math.random() * 4);
        for (let i = 0; i < sphereCount; i++) {
            const radius = 2 + Math.random() * 2;
            const geometry = new THREE.SphereGeometry(radius, 8, 8);
            const sphere = new THREE.Mesh(geometry, cloudMaterial);
            sphere.position.set(
                (Math.random() - 0.5) * 6,
                (Math.random() - 0.5) * 2,
                (Math.random() - 0.5) * 4
            );
            group.add(sphere);
        }

        return group;
    }

    createStreet() {
        for (let i = 0; i < this.numSegments; i++) {
            const segment = this.createStreetSegment();
            segment.position.z = -i * this.segmentLength;
            this.streetSegments.push(segment);
            this.scene.add(segment);
        }
    }

    createStreetSegment() {
        const group = new THREE.Group();

        // Main road surface - lighter gray asphalt
        const roadGeometry = new THREE.PlaneGeometry(14, this.segmentLength);
        const roadMaterial = new THREE.MeshStandardMaterial({
            color: 0x555555,
            roughness: 0.8
        });
        const road = new THREE.Mesh(roadGeometry, roadMaterial);
        road.rotation.x = -Math.PI / 2;
        road.position.y = -0.01;
        group.add(road);

        // Lane markings - white dashed lines
        const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

        // Center lane dividers
        for (let z = 0; z < this.segmentLength; z += 4) {
            // Left lane divider
            const leftLine = new THREE.Mesh(
                new THREE.PlaneGeometry(0.15, 2),
                lineMaterial
            );
            leftLine.rotation.x = -Math.PI / 2;
            leftLine.position.set(-2.5, 0.01, -z);
            group.add(leftLine);

            // Right lane divider
            const rightLine = new THREE.Mesh(
                new THREE.PlaneGeometry(0.15, 2),
                lineMaterial
            );
            rightLine.rotation.x = -Math.PI / 2;
            rightLine.position.set(2.5, 0.01, -z);
            group.add(rightLine);
        }

        // Road edge lines (solid yellow)
        const yellowMaterial = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
        const leftEdge = new THREE.Mesh(
            new THREE.PlaneGeometry(0.2, this.segmentLength),
            yellowMaterial
        );
        leftEdge.rotation.x = -Math.PI / 2;
        leftEdge.position.set(-6.5, 0.01, -this.segmentLength / 2);
        group.add(leftEdge);

        const rightEdge = new THREE.Mesh(
            new THREE.PlaneGeometry(0.2, this.segmentLength),
            yellowMaterial
        );
        rightEdge.rotation.x = -Math.PI / 2;
        rightEdge.position.set(6.5, 0.01, -this.segmentLength / 2);
        group.add(rightEdge);

        // Sidewalks - lighter concrete color
        const sidewalkMaterial = new THREE.MeshStandardMaterial({
            color: 0xcccccc,
            roughness: 0.7
        });

        const leftSidewalk = new THREE.Mesh(
            new THREE.BoxGeometry(4, 0.2, this.segmentLength),
            sidewalkMaterial
        );
        leftSidewalk.position.set(-9, 0.1, -this.segmentLength / 2);
        group.add(leftSidewalk);

        const rightSidewalk = new THREE.Mesh(
            new THREE.BoxGeometry(4, 0.2, this.segmentLength),
            sidewalkMaterial
        );
        rightSidewalk.position.set(9, 0.1, -this.segmentLength / 2);
        group.add(rightSidewalk);

        // Curbs
        const curbMaterial = new THREE.MeshStandardMaterial({ color: 0x999999 });
        const leftCurb = new THREE.Mesh(
            new THREE.BoxGeometry(0.3, 0.3, this.segmentLength),
            curbMaterial
        );
        leftCurb.position.set(-7, 0.15, -this.segmentLength / 2);
        group.add(leftCurb);

        const rightCurb = new THREE.Mesh(
            new THREE.BoxGeometry(0.3, 0.3, this.segmentLength),
            curbMaterial
        );
        rightCurb.position.set(7, 0.15, -this.segmentLength / 2);
        group.add(rightCurb);

        // Grass strips beyond sidewalks
        const grassMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a9c2d,
            roughness: 0.9
        });

        const leftGrass = new THREE.Mesh(
            new THREE.PlaneGeometry(10, this.segmentLength),
            grassMaterial
        );
        leftGrass.rotation.x = -Math.PI / 2;
        leftGrass.position.set(-16, 0.01, -this.segmentLength / 2);
        group.add(leftGrass);

        const rightGrass = new THREE.Mesh(
            new THREE.PlaneGeometry(10, this.segmentLength),
            grassMaterial
        );
        rightGrass.rotation.x = -Math.PI / 2;
        rightGrass.position.set(16, 0.01, -this.segmentLength / 2);
        group.add(rightGrass);

        return group;
    }

    createBuildings() {
        // Bright daytime building colors
        const buildingColors = [
            0xf5f5dc, // Beige
            0xffe4c4, // Bisque
            0xfafad2, // Light goldenrod
            0xe6e6fa, // Lavender
            0xfff0f5, // Lavender blush
            0xf0fff0, // Honeydew
            0xf5fffa, // Mint cream
            0xfffaf0, // Floral white
            0xffefd5, // Papaya whip
            0xffe4e1  // Misty rose
        ];

        const accentColors = [
            0xcd5c5c, // Indian red
            0x4682b4, // Steel blue
            0x2e8b57, // Sea green
            0xdaa520, // Goldenrod
            0x9370db, // Medium purple
            0x20b2aa  // Light sea green
        ];

        for (let side = -1; side <= 1; side += 2) {
            for (let z = 0; z < 400; z += 15 + Math.random() * 10) {
                const width = 6 + Math.random() * 8;
                const height = 15 + Math.random() * 35;
                const depth = 8 + Math.random() * 6;

                const building = this.createBuilding(
                    width, height, depth,
                    buildingColors[Math.floor(Math.random() * buildingColors.length)],
                    accentColors[Math.floor(Math.random() * accentColors.length)]
                );

                building.position.set(
                    side * (12 + width / 2 + Math.random() * 3),
                    height / 2,
                    -z - Math.random() * 5
                );

                this.scene.add(building);
                this.buildings.push(building);
            }
        }
    }

    createBuilding(width, height, depth, color, accentColor) {
        const group = new THREE.Group();

        // Main building structure
        const buildingGeometry = new THREE.BoxGeometry(width, height, depth);
        const buildingMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.6,
            metalness: 0.1
        });
        const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
        group.add(building);

        // Windows - daytime reflection look
        const windowMaterial = new THREE.MeshStandardMaterial({
            color: 0x87ceeb,
            roughness: 0.1,
            metalness: 0.8,
            transparent: true,
            opacity: 0.7
        });

        const windowRows = Math.floor(height / 3);
        const windowCols = Math.floor(width / 2);

        for (let row = 0; row < windowRows; row++) {
            for (let col = 0; col < windowCols; col++) {
                const windowGeom = new THREE.PlaneGeometry(0.8, 1.2);
                const windowMesh = new THREE.Mesh(windowGeom, windowMaterial);
                windowMesh.position.set(
                    -width / 2 + 1 + col * 2,
                    -height / 2 + 2 + row * 3,
                    depth / 2 + 0.01
                );
                group.add(windowMesh);
            }
        }

        // Awnings and balconies for some buildings
        if (Math.random() > 0.5) {
            const awningGeometry = new THREE.BoxGeometry(width * 0.8, 0.3, 1.5);
            const awningMaterial = new THREE.MeshStandardMaterial({
                color: accentColor,
                roughness: 0.5
            });
            const awning = new THREE.Mesh(awningGeometry, awningMaterial);
            awning.position.set(0, -height * 0.35, depth / 2 + 0.7);
            group.add(awning);
        }

        // Rooftop elements - water tanks, AC units
        if (Math.random() > 0.5) {
            const tankGeometry = new THREE.CylinderGeometry(0.8, 0.8, 2, 8);
            const tankMaterial = new THREE.MeshStandardMaterial({ color: 0x888888 });
            const tank = new THREE.Mesh(tankGeometry, tankMaterial);
            tank.position.set(
                (Math.random() - 0.5) * width * 0.5,
                height / 2 + 1,
                (Math.random() - 0.5) * depth * 0.3
            );
            group.add(tank);
        }

        return group;
    }

    createStreetProps() {
        // Street lamps - daytime style
        for (let z = 0; z < 400; z += 20) {
            for (let side = -1; side <= 1; side += 2) {
                const lamp = this.createStreetLamp();
                lamp.position.set(side * 7.5, 0, -z);
                this.scene.add(lamp);
            }
        }

        // Parked cars with brighter colors
        const carColors = [
            0xff4444, // Bright red
            0x4444ff, // Bright blue
            0x44ff44, // Bright green
            0xffff44, // Yellow
            0xff44ff, // Pink
            0x44ffff, // Cyan
            0xffffff, // White
            0xff8844  // Orange
        ];

        for (let z = 10; z < 400; z += 30 + Math.random() * 20) {
            if (Math.random() > 0.4) {
                const car = this.createParkedCar(
                    carColors[Math.floor(Math.random() * carColors.length)]
                );
                const side = Math.random() > 0.5 ? -1 : 1;
                car.position.set(side * 8.5, 0.4, -z);
                car.rotation.y = side > 0 ? Math.PI : 0;
                this.scene.add(car);
            }
        }

        // Trees along the sidewalk
        for (let z = 15; z < 400; z += 25) {
            for (let side = -1; side <= 1; side += 2) {
                if (Math.random() > 0.4) {
                    const tree = this.createTree();
                    tree.position.set(side * 10.5, 0, -z);
                    this.scene.add(tree);
                }
            }
        }

        // Traffic cones
        for (let z = 50; z < 400; z += 80) {
            if (Math.random() > 0.6) {
                const cone = this.createTrafficCone();
                cone.position.set(-7 + Math.random() * 14, 0, -z);
                this.scene.add(cone);
            }
        }
    }

    createTree() {
        const group = new THREE.Group();

        // Trunk
        const trunkGeometry = new THREE.CylinderGeometry(0.2, 0.3, 2, 8);
        const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.y = 1;
        group.add(trunk);

        // Foliage - multiple spheres for leafy look
        const foliageMaterial = new THREE.MeshStandardMaterial({
            color: 0x228b22,
            roughness: 0.8
        });

        const foliagePositions = [
            { x: 0, y: 3, z: 0, scale: 1.5 },
            { x: 0.6, y: 2.5, z: 0.3, scale: 1 },
            { x: -0.5, y: 2.7, z: -0.4, scale: 1.1 },
            { x: 0.3, y: 3.5, z: -0.2, scale: 0.9 },
            { x: -0.3, y: 2.3, z: 0.5, scale: 0.8 }
        ];

        foliagePositions.forEach(pos => {
            const foliageGeometry = new THREE.SphereGeometry(pos.scale, 8, 8);
            const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
            foliage.position.set(pos.x, pos.y, pos.z);
            group.add(foliage);
        });

        return group;
    }

    createStreetLamp() {
        const group = new THREE.Group();

        // Pole - darker for daytime visibility
        const poleGeometry = new THREE.CylinderGeometry(0.1, 0.15, 6, 8);
        const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x2f2f2f });
        const pole = new THREE.Mesh(poleGeometry, poleMaterial);
        pole.position.y = 3;
        group.add(pole);

        // Lamp arm
        const armGeometry = new THREE.BoxGeometry(1.5, 0.1, 0.1);
        const arm = new THREE.Mesh(armGeometry, poleMaterial);
        arm.position.set(0.75, 5.8, 0);
        group.add(arm);

        // Lamp head - not glowing in daytime
        const lampGeometry = new THREE.CylinderGeometry(0.3, 0.4, 0.5, 8);
        const lampMaterial = new THREE.MeshStandardMaterial({
            color: 0xcccccc,
            roughness: 0.3,
            metalness: 0.5
        });
        const lamp = new THREE.Mesh(lampGeometry, lampMaterial);
        lamp.position.set(1.5, 5.6, 0);
        group.add(lamp);

        return group;
    }

    createParkedCar(color) {
        const group = new THREE.Group();

        // Car body
        const bodyGeometry = new THREE.BoxGeometry(1.8, 0.8, 4);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.3,
            metalness: 0.7
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 0.4;
        group.add(body);

        // Car roof
        const roofGeometry = new THREE.BoxGeometry(1.6, 0.6, 2);
        const roof = new THREE.Mesh(roofGeometry, bodyMaterial);
        roof.position.set(0, 1, -0.3);
        group.add(roof);

        // Windows - reflective in daylight
        const windowMaterial = new THREE.MeshStandardMaterial({
            color: 0x87ceeb,
            roughness: 0.1,
            metalness: 0.9,
            transparent: true,
            opacity: 0.8
        });
        const frontWindow = new THREE.Mesh(
            new THREE.PlaneGeometry(1.4, 0.5),
            windowMaterial
        );
        frontWindow.position.set(0, 0.9, 0.8);
        frontWindow.rotation.x = -0.3;
        group.add(frontWindow);

        // Wheels
        const wheelGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16);
        const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x111111 });

        const wheelPositions = [
            { x: -0.9, z: 1.2 },
            { x: 0.9, z: 1.2 },
            { x: -0.9, z: -1.2 },
            { x: 0.9, z: -1.2 }
        ];

        wheelPositions.forEach(pos => {
            const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(pos.x, 0.3, pos.z);
            group.add(wheel);
        });

        return group;
    }

    createTrafficCone() {
        const group = new THREE.Group();

        const coneGeometry = new THREE.ConeGeometry(0.2, 0.6, 8);
        const coneMaterial = new THREE.MeshStandardMaterial({ color: 0xff6600 });
        const cone = new THREE.Mesh(coneGeometry, coneMaterial);
        cone.position.y = 0.3;
        group.add(cone);

        // White stripes
        const stripeGeometry = new THREE.TorusGeometry(0.15, 0.03, 8, 16);
        const stripeMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const stripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
        stripe.position.y = 0.35;
        stripe.rotation.x = Math.PI / 2;
        group.add(stripe);

        return group;
    }

    update(deltaTime, speed) {
        this.scrollSpeed = speed;

        // Move street segments
        for (const segment of this.streetSegments) {
            segment.position.z += speed * deltaTime;

            if (segment.position.z > this.segmentLength) {
                let minZ = Infinity;
                for (const s of this.streetSegments) {
                    if (s.position.z < minZ) minZ = s.position.z;
                }
                segment.position.z = minZ - this.segmentLength;
            }
        }
    }
}
