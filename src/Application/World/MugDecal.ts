import * as THREE from 'three';
import { MUG } from './SetupConfig';

// How far around the mug the print reaches, in radians, and how tall it is
const ARC = 2.3;
const PRINT_HEIGHT = 300;
// Where the middle of the print sits above the mug's base
const PRINT_MIDDLE = 255;

const NAVY = '#14274e';
const RED = '#d3202d';

/**
 * A football boot seen from the side, toe pointing right, drawn in a box
 * 200 wide and 105 tall
 */
const drawBoot = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    flip: boolean,
    tilt: number
) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(flip ? -size : size, size);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Studs under the sole
    ctx.fillStyle = '#3c3f46';
    for (const sx of [24, 58, 118, 150, 182]) {
        ctx.beginPath();
        ctx.moveTo(sx - 7, 88);
        ctx.lineTo(sx + 7, 88);
        ctx.lineTo(sx + 4, 104);
        ctx.lineTo(sx - 4, 104);
        ctx.closePath();
        ctx.fill();
    }

    // Upper
    ctx.beginPath();
    ctx.moveTo(8, 22);
    ctx.bezierCurveTo(8, 10, 30, 8, 48, 17);
    ctx.lineTo(70, 36);
    ctx.bezierCurveTo(100, 44, 150, 44, 182, 56);
    ctx.bezierCurveTo(199, 62, 201, 78, 193, 84);
    ctx.lineTo(8, 84);
    ctx.closePath();
    ctx.fillStyle = NAVY;
    ctx.fill();

    // Sole
    ctx.beginPath();
    ctx.moveTo(10, 80);
    ctx.lineTo(194, 80);
    ctx.quadraticCurveTo(204, 80, 200, 90);
    ctx.lineTo(6, 90);
    ctx.quadraticCurveTo(0, 90, 2, 80);
    ctx.closePath();
    ctx.fillStyle = '#e8e8ea';
    ctx.fill();
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Red stripe along the side
    ctx.beginPath();
    ctx.moveTo(30, 66);
    ctx.bezierCurveTo(70, 52, 120, 60, 170, 74);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 9;
    ctx.stroke();

    // Opening for the foot
    ctx.beginPath();
    ctx.ellipse(30, 16, 22, 7, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#0a1228';
    ctx.fill();

    // Laces
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(74 + i * 20, 36 + i * 2.5);
        ctx.lineTo(86 + i * 20, 52 + i * 3);
        ctx.stroke();
    }

    ctx.restore();
};

const createPrint = () => {
    const width = 1024;
    const height = Math.round((width * PRINT_HEIGHT) / (MUG.radius * ARC));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = RED;
        ctx.font = 'bold 56px Arial, Helvetica, sans-serif';
        ctx.fillText('★  ★  ★', width / 2, height * 0.1);

        const [first, second] = MUG.lines;
        ctx.fillStyle = NAVY;
        ctx.font = '900 190px Impact, "Arial Black", Arial, sans-serif';
        ctx.fillText(first, width / 2, height * 0.27);
        ctx.fillStyle = RED;
        ctx.font = '900 112px Impact, "Arial Black", Arial, sans-serif';
        ctx.fillText(second, width / 2, height * 0.46);

        // A pair of boots, one facing each way
        drawBoot(ctx, width * 0.5 - 20, height * 0.6, 2.1, true, 0.08);
        drawBoot(ctx, width * 0.5 + 20, height * 0.6, 2.1, false, -0.08);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 8;
    return texture;
};

/**
 * The "Coach of the Year" print on the side of the mug: a curved strip that
 * follows the mug's wall just outside it
 */
export default function createMugDecal() {
    const radius = MUG.radius + 3;
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(
            radius,
            radius,
            PRINT_HEIGHT,
            48,
            1,
            true,
            -ARC / 2,
            ARC
        ),
        new THREE.MeshBasicMaterial({
            map: createPrint(),
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
        })
    );
    mesh.position.set(
        MUG.position.x,
        MUG.position.y + PRINT_MIDDLE,
        MUG.position.z
    );
    return mesh;
}
