import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { useAppearanceStore } from '../../store/useAppearanceStore';
import { getAppearanceByEmotion, updateAppearanceCache } from '../../utils/appearanceUtils';
import type { CharacterComponentProps } from '../../types/canvasTypes';

const CharacterComponent: React.FC<CharacterComponentProps> = ({ 
  x, 
  y, 
  scale, 
  resetKey,
  editingMode
}) => {
  const dragControls = useDragControls();

  const emotion = useAppearanceStore((state) => state.emotion);
  const action = useAppearanceStore((state) => state.action);
  
  // Use useState to maintain the current appearance
  const [currentAppearance, setCurrentAppearance] = useState(() => getAppearanceByEmotion("cloth-1", emotion));

  // Update appearance when emotion changes
  const [prevEmotion, setPrevEmotion] = useState(emotion);
  
  useEffect(() => {
    if (emotion !== prevEmotion) {
      // Update cache to clear any previous emotion appearance
      updateAppearanceCache("cloth-1", prevEmotion, emotion);
      // When emotion changes, update the appearance
      const newAppearance = getAppearanceByEmotion("cloth-1", emotion);
      setCurrentAppearance(newAppearance);
      setPrevEmotion(emotion);
    }
  }, [emotion, prevEmotion]);

  // Define animation properties based on action
  const getActionAnimation = () => {
    switch (action) {
      case "jump up and down":
        return {
          y: [0, -20, 0, -20, 0],
          transition: {
            duration: 0.6,
            repeat: 0,
            ease: "easeInOut" as const
          }
        };
      case "sway left and right":
        return {
          x: [0, 12, -12, 12, 0],
          transition: {
            duration: 0.4,
            repeat: 0,
            ease: "easeInOut" as const
          }
        };
      case "remain still":
      default:
        return {};
    }
  };

  const actionAnimation = getActionAnimation();

  // Combine scale animation with action animation
  const combinedAnimation = {
    scale: scale,
    ...actionAnimation
  };

  return (
    <AnimatePresence mode="popLayout">
      <motion.div
        key={`character-${resetKey}`} // Key to force remount on reset
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          x,
          y,
          zIndex: 2, // Above the background
          width: 'auto',
          height: 'auto',
        }}
        animate={combinedAnimation}
        transition={{ 
          duration: 0.1,
          ease: "easeOut" as const
        }}
      >
        <motion.img
          src={currentAppearance}
          alt="Anime Character"
          className={editingMode ? "cursor-move" : "pointer-events-none"}
          drag={editingMode}
          dragControls={dragControls}
          dragMomentum={false}
          dragElastic={0.1}
          whileDrag={{ cursor: "grabbing" }}
          style={{
            maxWidth: '30%', // Limit character size to prevent overflow
            maxHeight: '30%',
            objectFit: 'contain',
            display: 'block',
          }}
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
          }}
          transition={{
            ease: "easeInOut",
          }}
          exit={{
            opacity: 0,
            transition: { duration: 0.01 },
          }}
        />
      </motion.div>
    </AnimatePresence>
  );
};

export default CharacterComponent;