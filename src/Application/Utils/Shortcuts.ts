import UIEventBus from '../UI/EventBus';

/**
 * Keyboard shortcuts for the room: L for the lamp, P for the monitor's power
 * button, Space to lock the camera in place, and H (or Escape) for the tips
 * box.
 *
 * A key can arrive two ways: typed on this page, or typed on the desktop on
 * the monitor, which is a separate page that passes shortcut keys on. Either
 * way it is announced as a 'shortcut' event, so each part of the room only has
 * to listen for its own key. Keys typed into a text field on the desktop are
 * never passed on, so typing in the Command Prompt does not trigger anything.
 */
const KEYS = ['l', 'p', ' ', 'h', 'escape'];

const announce = (key: string) => {
    const lower = key.toLowerCase();
    if (KEYS.includes(lower)) UIEventBus.dispatch('shortcut', lower);
};

export default function setupShortcuts() {
    document.addEventListener('keydown', (event) => {
        // Keys from the desktop are replayed here as events marked inComputer
        // (so they can make typing sounds). They are announced separately,
        // through the message below.
        if ((event as any).inComputer || event.repeat) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        announce(event.key);
    });

    window.addEventListener('message', (event) => {
        const data = event.data;
        if (data && data.type === 'shortcut' && typeof data.key === 'string') {
            announce(data.key);
        }
    });
}
