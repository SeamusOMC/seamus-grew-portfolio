import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import UIEventBus from '../EventBus';

/**
 * Hints for visitors:
 *  - a bar of controls along the bottom of the screen
 *  - tips typed out now and then, each one skipped if the visitor has already
 *    done what it says. They appear along the bottom, or along the top while
 *    the visitor is sitting at the monitor, where the bottom of the screen is
 *    taken up by the monitor itself.
 *  - a tips box with everything in one place, opened with H or the ? button
 */

type Tip = {
    text: string;
    // A scene event that means the visitor has already done this
    doneOn?: string;
    // About the desktop, so only worth showing once the visitor has sat down
    // at the monitor at least once
    needsMonitor?: boolean;
};

const TIPS: Tip[] = [
    {
        text: "Pull the lamp's cord, or press L, to turn the lights off.",
        doneOn: 'darkMode',
    },
    {
        text: 'Hover over the monitor to sit down at the computer.',
        doneOn: 'enterMonitor',
    },
    {
        text: "The power button on the monitor's chin does just what you'd hope. (Or hitting \"P\")",
        doneOn: 'monitorPower',
    },
    {
        text: 'Use the camera button, top left, to look around the whole desk.',
        doneOn: 'freeCamToggle',
    },
    {
        text: 'Hover over things on the desk to find out more about them.',
        doneOn: 'hoverInfo',
    },
    {
        text: 'Press Space to lock the view, so the camera stays put when the mouse moves.',
        doneOn: 'viewLock',
        needsMonitor: true,
    },
    {
        text: "Open the Command Prompt on the desktop and type 'help'.",
        needsMonitor: true,
    },
    {
        text: "There's a .env file on the desktop. Go on, have a look.",
        needsMonitor: true,
    },
];

// The tip that is shown first when the visitor first sits down at the monitor
const LOCK_TIP = TIPS.findIndex((tip) => tip.doneOn === 'viewLock');

// Every control, for the tips box
const CONTROLS = [
    { keys: 'Click', label: 'Move in / out' },
    { keys: 'Hover monitor', label: 'Sit down' },
    { keys: 'L', label: 'Lights' },
    { keys: 'P', label: 'Monitor power' },
    { keys: 'Space', label: 'Lock / unlock the view' },
    { keys: 'H', label: 'This box' },
];

// Times in milliseconds
const FIRST_TIP_DELAY = 14000;
const TIP_DURATION = 9000;
const TIP_GAP = 20000;
// How long after first sitting down at the monitor the lock tip appears
const SIT_DOWN_TIP_DELAY = 2500;

const Hints: React.FC = () => {
    const [started, setStarted] = useState(false);
    const [inMonitor, setInMonitor] = useState(false);
    const [seenMonitor, setSeenMonitor] = useState(false);
    const [locked, setLocked] = useState(false);
    const [boxOpen, setBoxOpen] = useState(false);
    const [tip, setTip] = useState('');
    const [tipVisible, setTipVisible] = useState(false);
    const [wide, setWide] = useState(window.innerWidth >= 768);

    const done = useRef(new Set<string>());
    const seenRef = useRef(false);
    // Lets the tip timer know the visitor has sat down at the monitor
    const sitDown = useRef<() => void>(() => {});

    useEffect(() => {
        const onResize = () => setWide(window.innerWidth >= 768);
        window.addEventListener('resize', onResize);

        const onFirstClick = () => {
            setStarted(true);
            document.removeEventListener('mousedown', onFirstClick);
        };
        document.addEventListener('mousedown', onFirstClick);

        UIEventBus.on('enterMonitor', () => {
            done.current.add('enterMonitor');
            setInMonitor(true);
            setSeenMonitor(true);
            if (!seenRef.current) {
                seenRef.current = true;
                sitDown.current();
            }
        });
        UIEventBus.on('leftMonitor', () => setInMonitor(false));
        UIEventBus.on('viewLock', (value: boolean) => {
            done.current.add('viewLock');
            setLocked(value);
        });
        for (const event of ['darkMode', 'monitorPower', 'freeCamToggle']) {
            UIEventBus.on(event, () => done.current.add(event));
        }
        UIEventBus.on('hoverInfo', (info: unknown) => {
            if (info) done.current.add('hoverInfo');
        });
        UIEventBus.on('shortcut', (key: string) => {
            if (key === 'h') setBoxOpen((open) => !open);
            if (key === 'escape') setBoxOpen(false);
        });

        return () => {
            window.removeEventListener('resize', onResize);
            document.removeEventListener('mousedown', onFirstClick);
        };
    }, []);

    // The tips: wait a while, type one out, hold it, hide it, repeat
    useEffect(() => {
        if (!started) return;
        let timer = 0;
        let cancelled = false;
        // True from when a tip starts typing until it has been put away
        let busy = false;
        // True if the visitor sat down while a tip was showing
        let lockPending = false;
        const shown = new Set<number>();

        const wait = (ms: number, then: () => void) => {
            window.clearTimeout(timer);
            timer = window.setTimeout(then, ms);
        };

        const type = (index: number) => {
            const text = TIPS[index].text;
            busy = true;
            setTip('');
            setTipVisible(true);
            let count = 0;
            const step = () => {
                if (cancelled) return;
                count++;
                setTip(text.slice(0, count));
                // The same keyboard click that types out "Click anywhere to begin"
                if (count % 2 === 0) {
                    window.postMessage(
                        { type: 'keydown', key: `_AUTO_${text[count - 1]}` },
                        '*'
                    );
                }
                if (count < text.length) {
                    wait(28 + Math.random() * 30, step);
                } else {
                    wait(TIP_DURATION, () => {
                        busy = false;
                        setTipVisible(false);
                        // If the visitor sat down while that tip was showing,
                        // the lock tip follows it soon rather than after a gap
                        const soon = lockPending;
                        lockPending = false;
                        wait(soon ? SIT_DOWN_TIP_DELAY : TIP_GAP, () =>
                            next(soon ? LOCK_TIP : undefined)
                        );
                    });
                }
            };
            step();
        };

        const next = (preferred?: number) => {
            if (cancelled) return;
            const remaining = TIPS.map((t, index) => ({ t, index })).filter(
                ({ t, index }) =>
                    !shown.has(index) && !(t.doneOn && done.current.has(t.doneOn))
            );
            if (remaining.length === 0) return;
            const ready = remaining.filter(
                ({ t }) => !t.needsMonitor || seenRef.current
            );
            // Tips about the desktop are waiting for the visitor to sit down
            if (ready.length === 0) {
                wait(4000, () => next());
                return;
            }
            const pick = ready.find(({ index }) => index === preferred) || ready[0];
            shown.add(pick.index);
            type(pick.index);
        };

        sitDown.current = () => {
            if (cancelled) return;
            if (busy) {
                lockPending = true;
                return;
            }
            wait(SIT_DOWN_TIP_DELAY, () => next(LOCK_TIP));
        };

        timer = window.setTimeout(() => next(), FIRST_TIP_DELAY);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [started]);

    const barControls = [
        { keys: 'Click', label: 'Move in / out' },
        { keys: 'Hover monitor', label: 'Sit down' },
        { keys: 'L', label: 'Lights' },
        { keys: 'P', label: 'Monitor power' },
        // Added once the visitor has first sat down at the monitor
        ...(seenMonitor
            ? [{ keys: 'Space', label: locked ? 'Unlock view' : 'Lock view' }]
            : []),
        { keys: 'H', label: 'Tips' },
    ];

    const inRoom = started && !inMonitor;
    const atMonitor = started && inMonitor;

    return (
        <>
            <motion.div
                initial="hide"
                animate={inRoom ? 'visible' : 'hide'}
                variants={vars}
                style={styles.bottom}
            >
                <motion.div
                    animate={inRoom && tipVisible ? 'visible' : 'hide'}
                    variants={tipVars}
                    style={styles.tip}
                >
                    <span className="key-chip">TIP</span>
                    <span style={styles.text}>{tip}</span>
                    <span className="blinking-cursor" style={styles.cursor} />
                </motion.div>
                {wide && (
                    <div style={styles.bar}>
                        {barControls.map((control) => (
                            <div key={control.keys} style={styles.control}>
                                <span className="key-chip">{control.keys}</span>
                                <span style={styles.text}>{control.label}</span>
                            </div>
                        ))}
                    </div>
                )}
            </motion.div>

            <motion.div
                initial="hide"
                animate={atMonitor ? 'visible' : 'hide'}
                variants={vars}
                style={styles.top}
            >
                {locked && (
                    <div style={styles.small}>
                        <span className="key-chip">Space</span>
                        <span style={styles.text}>View locked</span>
                    </div>
                )}
                <motion.div
                    animate={atMonitor && tipVisible ? 'visible' : 'hide'}
                    variants={tipVars}
                    style={styles.smallTip}
                >
                    <span className="key-chip">TIP</span>
                    <span style={styles.text}>{tip}</span>
                    <span className="blinking-cursor" style={styles.cursor} />
                </motion.div>
            </motion.div>

            <motion.div
                initial="hide"
                animate={boxOpen ? 'visible' : 'hide'}
                variants={boxVars}
                style={styles.boxWrapper}
            >
                <div style={styles.box}>
                    <div style={styles.boxTitle}>
                        <span className="key-chip">TIPS &amp; CONTROLS</span>
                    </div>
                    {wide && (
                        <div style={styles.boxControls}>
                            {CONTROLS.map((control) => (
                                <div key={control.keys} style={styles.control}>
                                    <span className="key-chip">{control.keys}</span>
                                    <span style={styles.text}>{control.label}</span>
                                </div>
                            ))}
                        </div>
                    )}
                    <div style={styles.boxList}>
                        {TIPS.map((t) => (
                            <div key={t.text} style={styles.boxTip}>
                                <span style={styles.text}>&gt;</span>
                                <span style={styles.text}>{t.text}</span>
                            </div>
                        ))}
                    </div>
                    <span style={styles.boxFooter}>
                        {wide ? 'Press H or Esc to close' : 'Tap the ? to close'}
                    </span>
                </div>
            </motion.div>
        </>
    );
};

const vars = {
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, ease: 'easeOut' },
    },
    hide: {
        opacity: 0,
        y: 10,
        transition: { duration: 0.3, ease: 'easeOut' },
    },
};

// For the boxes that tips are typed into: when hidden they take up no room, so
// whatever sits beside them stays centred
const tipVars = {
    visible: { ...vars.visible, display: 'flex' },
    hide: { ...vars.hide, transitionEnd: { display: 'none' } },
};

const boxVars = {
    visible: {
        opacity: 1,
        scale: 1,
        display: 'flex',
        transition: { duration: 0.2, ease: 'easeOut' },
    },
    hide: {
        opacity: 0,
        scale: 0.97,
        transition: { duration: 0.2, ease: 'easeOut' },
        transitionEnd: { display: 'none' },
    },
};

const styles: StyleSheetCSS = {
    bottom: {
        position: 'absolute',
        bottom: 28,
        left: 0,
        right: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
        pointerEvents: 'none',
    },
    // Along the top edge, where there is room above the monitor
    top: {
        position: 'absolute',
        top: 6,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
        pointerEvents: 'none',
    },
    tip: {
        background: 'black',
        padding: '6px 16px',
        display: 'none',
        alignItems: 'center',
        gap: 12,
        maxWidth: '90%',
    },
    small: {
        background: 'black',
        padding: '2px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        maxWidth: '80%',
    },
    smallTip: {
        background: 'black',
        padding: '2px 12px',
        display: 'none',
        alignItems: 'center',
        gap: 10,
        maxWidth: '80%',
    },
    bar: {
        background: 'black',
        padding: '6px 18px',
        display: 'flex',
        alignItems: 'center',
        gap: 28,
    },
    control: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
    },
    text: {
        fontFamily: 'monospace',
        fontSize: 15,
        color: '#fff',
    },
    cursor: {
        flex: 'none',
        alignSelf: 'flex-end',
        marginBottom: 6,
    },
    // The tips box, centred over everything
    boxWrapper: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'none',
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
    },
    box: {
        background: 'black',
        border: '4px solid #fff',
        padding: '20px 28px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        width: '90%',
        maxWidth: 680,
        maxHeight: '86%',
        overflow: 'hidden',
        boxSizing: 'border-box',
    },
    boxTitle: {
        display: 'flex',
    },
    boxControls: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '10px 24px',
    },
    boxList: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
    },
    boxTip: {
        display: 'flex',
        gap: 10,
    },
    boxFooter: {
        fontFamily: 'monospace',
        fontSize: 13,
        color: '#aaa',
    },
};

export default Hints;
