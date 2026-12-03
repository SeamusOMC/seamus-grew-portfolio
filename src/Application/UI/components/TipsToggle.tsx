import React, { useState } from 'react';
import { motion } from 'framer-motion';
import UIEventBus from '../EventBus';

/**
 * The "?" button that opens and closes the tips box
 */
const TipsToggle: React.FC = () => {
    const [isHovering, setIsHovering] = useState(false);
    const [isActive, setIsActive] = useState(false);

    return (
        <div
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
            onMouseDown={(event) => {
                setIsActive(true);
                event.preventDefault();
                // Same as pressing H
                UIEventBus.dispatch('shortcut', 'h');
            }}
            onMouseUp={() => setIsActive(false)}
            style={styles.container}
            className="icon-control-container"
            id="prevent-click"
            title="Tips and controls (H)"
        >
            <motion.span
                style={styles.mark}
                animate={{
                    opacity: isActive ? 0.5 : isHovering ? 0.8 : 1,
                    scale: isActive ? 0.8 : 1,
                }}
                transition={{ duration: 0.1, ease: 'easeOut' }}
            >
                ?
            </motion.span>
        </div>
    );
};

const styles: StyleSheetCSS = {
    container: {
        background: 'black',
        display: 'flex',
        boxSizing: 'border-box',
        justifyContent: 'center',
        alignItems: 'center',
        cursor: 'pointer',
    },
    mark: {
        // Clicks go to the button around it
        pointerEvents: 'none',
        fontFamily: 'monospace',
        fontWeight: 'bold',
        fontSize: 15,
        color: '#fff',
    },
};

export default TipsToggle;
