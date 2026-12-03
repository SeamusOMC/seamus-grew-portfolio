import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import UIEventBus from '../EventBus';

/**
 * Hints along the bottom of the screen once a visitor has started exploring:
 * a bar of controls that is always there, and tips that are typed out now
 * and then, each one skipped if the visitor has already done what it says.
 */

type Tip = {
    text: string;
    // A scene event that means the visitor has already done this
    doneOn?: string;
    // Only worth showing once the visitor has sat down at the computer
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
        text: "The power button on the monitor's chin does just what you'd hope.",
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
        text: 'The little pixel display on the left is keeping an eye on you.',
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

const CONTROLS = [
    { keys: 'Click', label: 'Move in / out' },
    { keys: 'Hover monitor', label: 'Sit down' },
    { keys: 'L', label: 'Lights' },
    { keys: 'P', label: 'Monitor power' },
];

// Times in milliseconds
const FIRST_TIP_DELAY = 14000;
const TIP_DURATION = 9000;
const TIP_GAP = 20000;

const Hints: React.FC = () => {
    const [started, setStarted] = useState(false);
    const [inMonitor, setInMonitor] = useState(false);
    const [tip, setTip] = useState('');
    const [tipVisible, setTipVisible] = useState(false);
    const [wide, setWide] = useState(window.innerWidth >= 768);

    const done = useRef(new Set<string>());
    const shown = useRef(new Set<number>());
    const entered = useRef(false);
    const monitorRef = useRef(false);

    useEffect(() => {
        const onResize = () => setWide(window.innerWidth >= 768);
        window.addEventListener('resize', onResize);

        const onFirstClick = () => {
            setStarted(true);
            document.removeEventListener('mousedown', onFirstClick);
        };
        document.addEventListener('mousedown', onFirstClick);

        UIEventBus.on('enterMonitor', () => {
            entered.current = true;
            monitorRef.current = true;
            done.current.add('enterMonitor');
            setInMonitor(true);
        });
        UIEventBus.on('leftMonitor', () => {
            monitorRef.current = false;
            setInMonitor(false);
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
        let timer: number;
        let cancelled = false;

        const pending = () =>
            TIPS.map((t, i) => ({ t, i })).filter(
                ({ t, i }) =>
                    !shown.current.has(i) && !(t.doneOn && done.current.has(t.doneOn))
            );

        const type = (text: string) => {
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
                    timer = window.setTimeout(step, 28 + Math.random() * 30);
                } else {
                    timer = window.setTimeout(() => {
                        setTipVisible(false);
                        timer = window.setTimeout(next, TIP_GAP);
                    }, TIP_DURATION);
                }
            };
            step();
        };

        const next = () => {
            if (cancelled) return;
            const left = pending();
            if (left.length === 0) return;
            // Wait while the visitor is at the monitor, and for tips about
            // things they haven't reached yet
            const eligible = left.filter(
                ({ t }) => !t.needsMonitor || entered.current
            );
            if (monitorRef.current || eligible.length === 0) {
                timer = window.setTimeout(next, 4000);
                return;
            }
            shown.current.add(eligible[0].i);
            type(eligible[0].t.text);
        };

        timer = window.setTimeout(next, FIRST_TIP_DELAY);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [started]);

    const visible = started && !inMonitor;

    return (
        <motion.div
            initial="hide"
            animate={visible ? 'visible' : 'hide'}
            variants={vars}
            style={styles.wrapper}
        >
            <motion.div
                animate={visible && tipVisible ? 'visible' : 'hide'}
                variants={vars}
                style={styles.tip}
            >
                <span className="key-chip">TIP</span>
                <span style={styles.text}>{tip}</span>
                <span className="blinking-cursor" style={styles.cursor} />
            </motion.div>
            {wide && (
                <div style={styles.bar}>
                    {CONTROLS.map((control) => (
                        <div key={control.keys} style={styles.control}>
                            <span className="key-chip">{control.keys}</span>
                            <span style={styles.text}>{control.label}</span>
                        </div>
                    ))}
                </div>
            )}
        </motion.div>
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

const styles: StyleSheetCSS = {
    wrapper: {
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
    tip: {
        background: 'black',
        padding: '6px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        maxWidth: '90%',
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
