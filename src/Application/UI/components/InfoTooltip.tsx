import React, { useEffect, useRef, useState } from 'react';
import UIEventBus from '../EventBus';

type Info = { title: string; text: string };

// Gap between the mouse pointer and the box
const OFFSET = 22;

/**
 * The box that follows the mouse when it is over something in the room that
 * has more to say about itself
 */
const InfoTooltip: React.FC = () => {
    // The last thing shown is kept while the box fades out
    const [info, setInfo] = useState<Info | null>(null);
    const [visible, setVisible] = useState(false);
    const boxRef = useRef<HTMLDivElement>(null);
    const mouse = useRef({ x: 0, y: 0 });

    const place = () => {
        const box = boxRef.current;
        if (!box) return;
        const { x, y } = mouse.current;
        const width = box.offsetWidth;
        const height = box.offsetHeight;
        // Keep it on screen by flipping to the other side of the pointer
        const left = x + OFFSET + width > window.innerWidth - 8 ? x - OFFSET - width : x + OFFSET;
        const top = y + OFFSET + height > window.innerHeight - 8 ? y - OFFSET - height : y + OFFSET;
        box.style.transform = `translate(${Math.max(8, left)}px, ${Math.max(8, top)}px)`;
    };

    useEffect(() => {
        document.addEventListener('mousemove', (event) => {
            mouse.current = { x: event.clientX, y: event.clientY };
            place();
        });
        UIEventBus.on('hoverInfo', (data: Info | null) => {
            if (data) {
                setInfo(data);
                setVisible(true);
            } else {
                setVisible(false);
            }
        });
    }, []);

    // The box changes size with its text, so find its place again
    useEffect(place, [info, visible]);

    return (
        <div
            ref={boxRef}
            style={Object.assign({}, styles.box, { opacity: visible ? 1 : 0 })}
        >
            {info && (
                <>
                    <span className="key-chip">{info.title}</span>
                    <p style={styles.text}>{info.text}</p>
                </>
            )}
        </div>
    );
};

const styles: StyleSheetCSS = {
    box: {
        position: 'fixed',
        top: 0,
        left: 0,
        width: 'max-content',
        maxWidth: 340,
        background: 'black',
        border: '2px solid #fff',
        padding: '8px 12px',
        pointerEvents: 'none',
        transition: 'opacity 0.15s ease-out',
        zIndex: 5,
    },
    text: {
        fontFamily: 'monospace',
        fontSize: 14,
        lineHeight: 1.45,
        color: '#fff',
        marginTop: 8,
    },
};

export default InfoTooltip;
