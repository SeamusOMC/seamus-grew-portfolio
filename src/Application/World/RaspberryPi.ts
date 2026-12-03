import * as THREE from 'three';
// @ts-ignore
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PI } from './SetupConfig';

/**
 * A Raspberry Pi 4 out on the desk and halfway through a project: the bare
 * board with its ports and GPIO header, an ethernet cable and a power cable,
 * a mini breadboard with an LED and a resistor wired to the header with
 * jumper wires, a screwdriver, a few loose screws and a spare SD card.
 *
 * It is modelled in millimetres and scaled up as a whole. The board lies with
 * its length along x, the GPIO header on the side facing the viewer (+z) and
 * the ethernet and USB ports at the +x end.
 */

// Top surface of the circuit board
const BOARD_TOP = 1.8;
const HEADER_HEIGHT = 8.5;

export default class RaspberryPi {
    group: THREE.Group;
    activityLed: THREE.MeshStandardMaterial;
    testLed: THREE.MeshStandardMaterial;

    metal: THREE.MeshStandardMaterial;
    black: THREE.MeshStandardMaterial;

    constructor() {
        this.group = new THREE.Group();
        this.group.position.copy(PI.position);
        this.group.rotation.y = PI.rotationY;
        this.group.scale.setScalar(PI.scale);

        this.metal = new THREE.MeshStandardMaterial({
            color: 0xc9ccd1,
            roughness: 0.35,
            metalness: 0.8,
        });
        this.black = new THREE.MeshStandardMaterial({
            color: 0x15161a,
            roughness: 0.55,
            metalness: 0.1,
        });

        this.createBoard();
        this.createPorts();
        this.createHeader();
        this.createCables();
        this.createBreadboard();
        this.createTools();
    }

    box(
        size: [number, number, number],
        position: [number, number, number],
        material: THREE.Material,
        radius = 0
    ) {
        const geometry =
            radius > 0
                ? new RoundedBoxGeometry(size[0], size[1], size[2], 2, radius)
                : new THREE.BoxGeometry(size[0], size[1], size[2]);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(position[0], position[1], position[2]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.group.add(mesh);
        return mesh;
    }

    cylinder(
        radius: number,
        length: number,
        position: [number, number, number],
        material: THREE.Material,
        axis: 'x' | 'y' | 'z' = 'y'
    ) {
        const mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(radius, radius, length, 16),
            material
        );
        if (axis === 'x') mesh.rotation.z = Math.PI / 2;
        if (axis === 'z') mesh.rotation.x = Math.PI / 2;
        mesh.position.set(position[0], position[1], position[2]);
        mesh.castShadow = true;
        this.group.add(mesh);
        return mesh;
    }

    tube(
        points: [number, number, number][],
        radius: number,
        material: THREE.Material
    ) {
        const curve = new THREE.CatmullRomCurve3(
            points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
        );
        const mesh = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 40, radius, 8, false),
            material
        );
        mesh.castShadow = true;
        this.group.add(mesh);
        return mesh;
    }

    glow(color: number) {
        return new THREE.MeshStandardMaterial({
            color: 0x000000,
            emissive: color,
            roughness: 0.4,
        });
    }

    createBoard() {
        const green = new THREE.MeshStandardMaterial({
            color: 0x0f6b3a,
            roughness: 0.6,
            metalness: 0.1,
        });
        this.box([85, 1.6, 56], [0, 1, 0], green, 3);

        // Processor under its metal lid, memory, and the wireless shield
        this.box([15, 2.4, 15], [-14, BOARD_TOP + 1.2, -2], this.metal);
        this.box([14, 1.2, 10], [4, BOARD_TOP + 0.6, -1], this.black);
        this.box([12, 2.2, 10], [-35, BOARD_TOP + 1.1, 4], this.metal);
        this.box([6, 1, 6], [-22, BOARD_TOP + 0.5, 12], this.black);

        // Status lights near the power port: red steady, green flickering
        this.activityLed = this.glow(0x33ff55);
        this.box([2, 1, 1.4], [-38.5, BOARD_TOP + 0.5, -21], this.glow(0xff2222));
        this.box([2, 1, 1.4], [-38.5, BOARD_TOP + 0.5, -18.2], this.activityLed);
    }

    /**
     * A metal-shelled port with its dark opening on the face that points
     * along `facing`
     */
    port(
        size: [number, number, number],
        position: [number, number, number],
        facing: 'x' | 'z',
        sign: 1 | -1,
        opening: [number, number]
    ) {
        this.box(size, position, this.metal);
        const hole: [number, number, number] =
            facing === 'x' ? [0.5, opening[1], opening[0]] : [opening[0], opening[1], 0.5];
        const at: [number, number, number] =
            facing === 'x'
                ? [position[0] + (sign * size[0]) / 2 + sign * 0.1, position[1], position[2]]
                : [position[0], position[1], position[2] + (sign * size[2]) / 2 + sign * 0.1];
        this.box(hole, at, this.black);
    }

    createPorts() {
        const y = BOARD_TOP;
        // Along the far edge: power, two micro HDMI, audio
        this.port([9, 3.3, 7.5], [-31.3, y + 1.65, -24.6], 'z', -1, [7.4, 1.6]);
        this.port([6.5, 3, 6], [-16.5, y + 1.5, -25], 'z', -1, [5.4, 1.4]);
        this.port([6.5, 3, 6], [-3, y + 1.5, -25], 'z', -1, [5.4, 1.4]);
        this.box([7, 5.5, 14], [11, y + 2.75, -21], this.black, 1);
        this.cylinder(2.4, 2, [11, y + 2.8, -29], this.metal, 'z');

        // At the right-hand end: ethernet, then two USB stacks
        this.port([18, 13.5, 16], [34.5, y + 6.75, 16], 'x', 1, [11.5, 9]);
        this.port([18, 15.5, 13.5], [34.5, y + 7.75, 0], 'x', 1, [10, 12]);
        this.port([18, 15.5, 13.5], [34.5, y + 7.75, -16], 'x', 1, [10, 12]);
        // The blue tongues that mark USB 3
        const blue = new THREE.MeshStandardMaterial({ color: 0x2864d6, roughness: 0.5 });
        this.box([0.6, 2, 8], [43.6, y + 4, 0], blue);
        this.box([0.6, 2, 8], [43.6, y + 4, -16], blue);
    }

    createHeader() {
        // A black housing with two rows of twenty gold pins
        const x0 = -9.9;
        this.box([50.8, HEADER_HEIGHT, 5.1], [x0, BOARD_TOP + HEADER_HEIGHT / 2, 24.4], this.black);
        const gold = new THREE.MeshStandardMaterial({
            color: 0xd8b04a,
            roughness: 0.3,
            metalness: 0.9,
        });
        const pins = new THREE.InstancedMesh(
            new THREE.BoxGeometry(0.64, 6, 0.64),
            gold,
            40
        );
        const matrix = new THREE.Matrix4();
        for (let i = 0; i < 20; i++) {
            for (let row = 0; row < 2; row++) {
                matrix.setPosition(
                    x0 - 25.4 + 1.27 + i * 2.54,
                    BOARD_TOP + HEADER_HEIGHT + 0.5,
                    24.4 + (row === 0 ? 1.27 : -1.27)
                );
                pins.setMatrixAt(i * 2 + row, matrix);
            }
        }
        this.group.add(pins);
    }

    createCables() {
        const y = BOARD_TOP;

        // Ethernet: clear plug, blue boot and a blue cable running off the desk
        const plug = new THREE.MeshStandardMaterial({
            color: 0xaec4d2,
            roughness: 0.2,
            transparent: true,
            opacity: 0.7,
        });
        this.box([19, 8.5, 12], [52.5, y + 6.7, 16], plug);
        this.box([3, 6, 7], [53, y + 6.7, 16], new THREE.MeshStandardMaterial({ color: 0xc8a24a, metalness: 0.8, roughness: 0.3 }));
        const blue = new THREE.MeshStandardMaterial({ color: 0x2b7bc4, roughness: 0.6 });
        this.box([10, 7, 10], [66, y + 6.7, 16], blue, 2);
        this.tube(
            [
                [70, y + 6.5, 16],
                [95, y + 3, 22],
                [120, y + 1.5, 50],
                [150, y + 1.5, 82],
                [185, y + 1.5, 100],
            ],
            2.8,
            blue
        );

        // Power: black USB-C plug and a white cable leading away to the left
        this.box([8, 3, 12], [-31.3, y + 1.65, -34], this.black, 1);
        const white = new THREE.MeshStandardMaterial({ color: 0xeceae4, roughness: 0.6 });
        this.tube(
            [
                [-31.3, y + 1.8, -40],
                [-34, y + 1.5, -55],
                [-70, y + 1.5, -66],
                [-110, y + 1.5, -50],
                [-150, y + 1.5, -40],
            ],
            2.2,
            white
        );
    }

    /**
     * A mini breadboard in front of the Pi, wired to the header
     */
    createBreadboard() {
        const z = 62;
        const top = 8.5;
        this.box([83, top, 55], [0, top / 2, z], new THREE.MeshStandardMaterial({ color: 0xe9e8e1, roughness: 0.7 }), 1);

        // The grid of holes and the coloured power rails
        const canvas = document.createElement('canvas');
        canvas.width = 830;
        canvas.height = 550;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#e9e8e1';
            ctx.fillRect(0, 0, 830, 550);
            // Rails along both long edges, and the channel down the middle
            for (const [y, color] of [[44, '#d3202d'], [76, '#2a56c6'], [474, '#2a56c6'], [506, '#d3202d']] as [number, string][]) {
                ctx.fillStyle = color;
                ctx.fillRect(40, y - 2, 750, 4);
            }
            ctx.fillStyle = '#c9c8bf';
            ctx.fillRect(0, 258, 830, 34);
            ctx.fillStyle = '#6a6a66';
            const dot = (x: number, y: number) => {
                ctx.beginPath();
                ctx.arc(x, y, 3.6, 0, Math.PI * 2);
                ctx.fill();
            };
            for (let c = 0; c < 30; c++) {
                const x = 60 + c * 24.5;
                for (let r = 0; r < 5; r++) {
                    dot(x, 118 + r * 25.4);
                    dot(x, 312 + r * 25.4);
                }
            }
            for (let c = 0; c < 25; c++) {
                const x = 60 + c * 28 + Math.floor(c / 5) * 8;
                for (const y of [26, 56, 494, 524]) dot(x, y);
            }
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.encoding = THREE.sRGBEncoding;
        const face = new THREE.Mesh(
            new THREE.PlaneGeometry(83, 55),
            new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7 })
        );
        face.rotation.x = -Math.PI / 2;
        face.position.set(0, top + 0.05, z);
        this.group.add(face);

        // An LED that blinks, and the resistor in front of it
        const red = new THREE.MeshStandardMaterial({
            color: 0x550000,
            emissive: 0xff1a1a,
            emissiveIntensity: 0.1,
            transparent: true,
            opacity: 0.9,
            roughness: 0.2,
        });
        this.testLed = red;
        this.cylinder(2.6, 5, [6, top + 2.5, z + 6], red);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), red);
        dome.position.set(6, top + 5, z + 6);
        this.group.add(dome);
        this.box([1.2, 0.5, 1.2], [6 - 1.3, top + 0.2, z + 6], this.metal);

        const tan = new THREE.MeshStandardMaterial({ color: 0xd8b87a, roughness: 0.6 });
        this.cylinder(1.5, 8, [-12, top + 3, z + 6], tan, 'x');
        for (const [dx, color] of [[-14, 0x8a4b14], [-12, 0x111111], [-10, 0xd3202d]] as [number, number][]) {
            this.cylinder(1.56, 1, [dx, top + 3, z + 6], new THREE.MeshStandardMaterial({ color }), 'x');
        }
        for (const dx of [-17, -7]) {
            this.cylinder(0.4, 6, [dx, top + 1.5, z + 6], this.metal, 'y');
        }

        // Jumper wires from the header pins to the breadboard
        const header = (i: number, row: 0 | 1): [number, number, number] => [
            -9.9 - 25.4 + 1.27 + i * 2.54,
            BOARD_TOP + HEADER_HEIGHT + 3,
            24.4 + (row === 0 ? 1.27 : -1.27),
        ];
        const wires: [number, number, number][][] = [
            [header(0, 0), [-26, top + 1.5, z - 22]],
            [header(2, 0), [-20, top + 1.5, z - 22]],
            [header(6, 0), [6, top + 1.5, z + 6 + 1.5]],
            [header(9, 0), [-12 + 6, top + 1.5, z + 6 + 2]],
        ];
        const colors = [0xd3202d, 0x1a1a1a, 0xf2c200, 0x2fa84f];
        wires.forEach(([from, to], i) => {
            const peak = 20 + i * 3;
            this.tube(
                [
                    from,
                    [from[0], peak, from[2] + 4],
                    [(from[0] + to[0]) / 2, peak + 2, (from[2] + to[2]) / 2],
                    [to[0], top + 5, to[2] - 3],
                    to,
                ],
                0.9,
                new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.5 })
            );
        });
    }

    /**
     * A screwdriver, some loose screws and a spare SD card
     */
    createTools() {
        // Screwdriver, lying on the desk to the left of the breadboard
        const driver = new THREE.Group();
        const handle = new THREE.Mesh(
            new THREE.CylinderGeometry(5, 5.4, 34, 20),
            new THREE.MeshStandardMaterial({ color: 0xe8702a, roughness: 0.5 })
        );
        handle.rotation.z = Math.PI / 2;
        handle.position.x = 17;
        const grip = new THREE.Mesh(
            new THREE.CylinderGeometry(5.5, 5.5, 14, 20),
            new THREE.MeshStandardMaterial({ color: 0x23242a, roughness: 0.8 })
        );
        grip.rotation.z = Math.PI / 2;
        grip.position.x = 17;
        const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(1.8, 1.8, 46, 12),
            this.metal
        );
        shaft.rotation.z = Math.PI / 2;
        shaft.position.x = -23;
        for (const part of [handle, grip, shaft]) {
            part.castShadow = true;
            driver.add(part);
        }
        driver.position.set(-60, 5.4, 70);
        driver.rotation.y = 0.55;
        this.group.add(driver);

        // Loose screws
        for (const [x, z, angle] of [[-52, 24, 0.4], [-47, 34, 2.2], [-58, 40, 1.1]] as [number, number, number][]) {
            const screw = new THREE.Group();
            const head = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.2, 12), this.metal);
            head.rotation.z = Math.PI / 2;
            const shank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 6, 8), this.metal);
            shank.rotation.z = Math.PI / 2;
            shank.position.x = 3.6;
            screw.add(head, shank);
            screw.position.set(x, 2.2, z);
            screw.rotation.y = angle;
            this.group.add(screw);
        }

        // Spare microSD card
        const card = new THREE.Group();
        card.add(new THREE.Mesh(new THREE.BoxGeometry(15, 0.8, 11), this.black));
        const contacts = new THREE.Mesh(
            new THREE.BoxGeometry(6, 0.2, 9),
            new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.9, roughness: 0.3 })
        );
        contacts.position.set(4, 0.45, 0);
        const label = new THREE.Mesh(
            new THREE.BoxGeometry(6, 0.2, 8),
            new THREE.MeshStandardMaterial({ color: 0xb02030, roughness: 0.7 })
        );
        label.position.set(-3.5, 0.45, 0);
        card.add(contacts, label);
        card.position.set(-48, 0.5, -34);
        card.rotation.y = 0.5;
        card.castShadow = true;
        this.group.add(card);
    }

    update(elapsed: number) {
        // Disk activity flickers; the test LED blinks about once a second
        const busy = Math.sin(elapsed * 0.02) + Math.sin(elapsed * 0.047 + 1) > 0.4;
        this.activityLed.emissiveIntensity = busy ? 1.4 : 0.15;
        this.testLed.emissiveIntensity = Math.floor(elapsed / 600) % 2 === 0 ? 1.6 : 0.1;
    }
}
