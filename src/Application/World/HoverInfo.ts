import * as THREE from 'three';
import Application from '../Application';
import { CameraKey } from '../Camera/Camera';
import UIEventBus from '../UI/EventBus';

export type Info = { title: string; text: string };

// How often to look under the mouse, in milliseconds
const INTERVAL = 90;

/**
 * Finds what the mouse is over and tells the page, which shows a box about it.
 *
 * An object has something to say if it, or something it is part of, has an
 * `info` entry in its userData. Whatever is in front under the mouse decides:
 * if that has nothing to say, nothing is shown, even if something that does is
 * hidden behind it. Things that cannot be seen (the glow, the shadow catcher)
 * are marked `noHit` and are looked straight through.
 */
export default class HoverInfo {
    application: Application;
    raycaster: THREE.Raycaster;
    pointer: THREE.Vector2;
    elapsed: number;
    current: Info | undefined;

    constructor() {
        this.application = new Application();
        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this.elapsed = 0;
    }

    update(delta: number) {
        this.elapsed += delta;
        if (this.elapsed < INTERVAL) return;
        this.elapsed = 0;

        const info = this.find();
        if (info === this.current) return;
        this.current = info;
        UIEventBus.dispatch('hoverInfo', info || null);
    }

    find(): Info | undefined {
        const { camera, mouse, sizes, scene } = this.application;

        // Only when looking at the room: not on the loading screen, and not
        // while sitting at the monitor or with the mouse over its screen
        const view = camera.currentKeyframe;
        if (view === CameraKey.LOADING || view === CameraKey.MONITOR) return;
        if (camera.targetKeyframe === CameraKey.MONITOR) return;
        if (mouse.inComputer) return;

        this.pointer.set(
            (mouse.x / sizes.width) * 2 - 1,
            -(mouse.y / sizes.height) * 2 + 1
        );
        this.raycaster.setFromCamera(this.pointer, camera.instance);

        for (const hit of this.raycaster.intersectObjects(scene.children, true)) {
            let info: Info | undefined;
            let seeThrough = false;
            for (let node: THREE.Object3D | null = hit.object; node; node = node.parent) {
                if (!node.visible || node.userData.noHit) seeThrough = true;
                if (!info && node.userData.info) info = node.userData.info;
            }
            if (seeThrough) continue;
            return info;
        }
        return undefined;
    }
}
