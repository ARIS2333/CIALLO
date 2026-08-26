/**
 * Emotion appearance mapping configuration
 * Defines which images to use for different emotions
 */

interface EmotionAppearanceMapping {
  [clothType: string]: {
    [emotion: string]: string[];
  };
}

const emotion_appearance_mapping: EmotionAppearanceMapping = {
  "cloth-1": {
    neutral: [
      "/resource/appearance/cloth-1/neutral.png"
    ],
    laugh: [
      "/resource/appearance/cloth-1/laugh.png",
    ],
    happy: [
      "/resource/appearance/cloth-1/happy.png",
    ],
    curious: [
      "/resource/appearance/cloth-1/curious.png",
    ],
    surprised: [
      "/resource/appearance/cloth-1/surprised.png",
    ],
    sigh: [
      "/resource/appearance/cloth-1/sigh.png"
    ],
    smile: [
      "/resource/appearance/cloth-1/smile01.png",
      "/resource/appearance/cloth-1/smile02.png",
    ],
    sad: [
      "/resource/appearance/cloth-1/sad01.png",
      "/resource/appearance/cloth-1/sad02.png",
    ],
    angry: [
      "/resource/appearance/cloth-1/angry.png",
    ],
    shy: [
      "/resource/appearance/cloth-1/shy.png",
    ],
  },
  "cloth-2": {
  },
  "cloth-3": {
  },
};

export default emotion_appearance_mapping;
