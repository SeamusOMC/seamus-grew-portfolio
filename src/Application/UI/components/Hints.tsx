import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import UIEventBus from '../EventBus';

/**
 * Hints for visitors once they have started exploring:
 *  - a bar of controls along the bottom of the screen
 *  - tips that are typed out now and then, each one skipped if the visitor has
 *    already done what it says
 *  - a strip along the top while they are sitting at the monitor, since the
 *    bottom of the screen is taken up by the monitor itself
 */

// Where a tip is shown, which is also where the visitor has to be to see it
type Place = 'room' | 'monitor';

type Tip = {
    text: string;
    // A scene event that means the visitor has already done this
    doneOn?: string;
    // About the desktop, so only shown while sitting at the monitor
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
        text: 'The medal is from the 2026 Belfast City Marathon, run in aid of Air Ambulance NI.',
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

// Times in milliseconds
const FIRST_TIP_DELAY = 14000;
const TIP_DURATION = 9000;
const TIP_GAP = 20000;
// How soon after changing place the next tip for that place can appear
const ROOM_TIP_DELAY = 6000;
const MONITOR_TIP_DELAY = 2500;

const Hints: React.FC = () => {
    const [started, setStarted] = useState(false);
    const [inMonitor, setInMonitor] = useState(false);
    const [seenMonitor, setSeenMonitor] = useState(false);
    const [locked, setLocked] = useState(false);
    const [tip, setTip] = useState('');
    const [tipVisible, setTipVisible] = useState(false);
    const [tipPlace, setTipPlace] = useState<Place>('room');
    const [wide, setWide] = useState(window.innerWidth >= 768);

    const done = useRef(new Set<string>());
    const monitorRef = useRef(false);
    // Lets the tip timer know when the visitor sits down or stands up
    const relocate = useRef<() => void>(() => {});

    useEffect(() => {
        const onResize = () => setWide(window.innerWidth >= 768);
        window.addEventListener('resize', onResize);

        const onFirstClick = () => {
            setStarted(true);
            document.removeEventListener('mousedown', onFirstClick);
        };
        document.addEventListener('mousedown', onFirstClick);

        UIEventBus.on('enterMonitor', () => {
            monitorRef.current = true;
            done.current.add('enterMonitor');
            setInMonitor(true);
            setSeenMonitor(true);
            relocate.current();
        });
        UIEventBus.on('leftMonitor', () => {
            monitorRef.current = false;
            setInMonitor(false);
            relocate.current();
        });
        UIEventBus.on('viewLock', (value: boolean) => {
            done.current.add('viewLock');
            setLocked(value);
        });
        for (const event of ['darkMode', 'monitorPower', 'freeCamToggle']) {
            UIEventBus.on(event, () => done.current.add(event));
        }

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
        // The tip on screen right now, if any
        let current: { index: number; place: Place } | undefined;
        const shown = new Set<number>();

        const placeNow = (): Place => (monitorRef.current ? 'monitor' : 'room');
        const placeOf = (t: Tip): Place => (t.needsMonitor ? 'monitor' : 'room');

        const wait = (ms: number, then: () => void) => {
            window.clearTimeout(timer);
            timer = window.setTimeout(then, ms);
        };

        const type = (index: number) => {
            const t = TIPS[index];
            current = { index, place: placeOf(t) };
            setTipPlace(current.place);
            setTip('');
            setTipVisible(true);
            let count = 0;
            const step = () => {
                if (cancelled) return;
                count++;
                setTip(t.text.slice(0, count));
                // The same keyboard click that types out "Click anywhere to begin"
                if (count % 2 === 0) {
                    window.postMessage(
                        { type: 'keydown', key: `_AUTO_${t.text[count - 1]}` },
                        '*'
                    );
                }
                if (count < t.text.length) {
                    wait(28 + Math.random() * 30, step);
                } else {
                    wait(TIP_DURATION, () => {
                        current = undefined;
                        setTipVisible(false);
                        wait(TIP_GAP, next);
                    });
                }
            };
            step();
        };

        const next = () => {
            if (cancelled) return;
            const left = TIPS.map((t, index) => ({ t, index })).filter(
                ({ t, index }) =>
                    !shown.has(index) && !(t.doneOn && done.current.has(t.doneOn))
            );
            if (left.length === 0) return;
            // Only a tip for the place the visitor is in right now
            const here = left.filter(({ t }) => placeOf(t) === placeNow());
            if (here.length === 0) {
                wait(4000, next);
                return;
            }
            shown.add(here[0].index);
            type(here[0].index);
        };

        relocate.current = () => {
            if (cancelled) return;
            if (current) {
                if (current.place === placeNow()) return;
                // That tip was for the other place. Put it away and keep it
                // for when the visitor is back.
                shown.delete(current.index);
                current = undefined;
                setTipVisible(false);
            }
            wait(placeNow() === 'monitor' ? MONITOR_TIP_DELAY : ROOM_TIP_DELAY, next);
        };

        timer = window.setTimeout(next, FIRST_TIP_DELAY);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [started]);

    const controls = [
        { keys: 'Click', label: 'Move in / out' },
        { keys: 'Hover monitor', label: 'Sit down' },
        { keys: 'L', label: 'Lights' },
        { keys: 'P', label: 'Monitor power' },
        // Added once the visitor has first sat down at the monitor
        ...(seenMonitor
            ? [{ keys: 'Space', label: locked ? 'Unlock view' : 'Lock view' }]
            : []),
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
                    animate={inRoom && tipVisible && tipPlace === 'room' ? 'visible' : 'hide'}
                    variants={tipVars}
                    style={styles.tip}
                >
                    <span className="key-chip">TIP</span>
                    <span style={styles.text}>{tip}</span>
                    <span className="blinking-cursor" style={styles.cursor} />
                </motion.div>
                {wide && (
                    <div style={styles.bar}>
                        {controls.map((control) => (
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
                    animate={atMonitor && tipVisible && tipPlace === 'monitor' ? 'visible' : 'hide'}
                    variants={tipVars}
                    style={styles.smallTip}
                >
                    <span className="key-chip">TIP</span>
                    <span style={styles.text}>{tip}</span>
                    <span className="blinking-cursor" style={styles.cursor} />
                </motion.div>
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
};

export default Hints;
