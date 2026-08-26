import emotionConfig from '../config/emotion-appearance.ts';

// Define configuration file data structure
interface EmotionAppearanceConfig {
  [clothType: string]: {
    [emotion: string]: string[];
  };
}

// 将导入的配置文件转换为正确的类型
const typedEmotionConfig = emotionConfig as EmotionAppearanceConfig;

// Cache to store selected appearance for each clothType-emotion combination
const appearanceCache = new Map<string, string>();

/**
 * 从一个表情对应的多种外貌中随机挑选一个返回，但对同一 clothType-emotion 组合保持一致
 * @param appearance 外貌的地址列表，如 ["happy_1.png", "happy_2.png"]
 * @param clothType 服装类型 (例如: "cloth-1")
 * @param emotion 情绪类型 (例如: "happy")
 * @returns 一个外貌图片地址，如 "happy_1.png"
 */
function getRandomAppearanceFromList(appearance: string[], clothType: string, emotion: string): string {
  if (!appearance || appearance.length === 0) return '';
  
  const cacheKey = `${clothType}-${emotion}`;
  
  // Check if we already have a cached appearance for this combination
  if (appearanceCache.has(cacheKey)) {
    return appearanceCache.get(cacheKey)!;
  }
  
  // If not, select a random appearance and cache it
  const selectedAppearance = appearance[Math.floor(Math.random() * appearance.length)];
  appearanceCache.set(cacheKey, selectedAppearance);
  
  return selectedAppearance;
}

/**
 * 根据服装类型和情绪获取一个随机外观图片路径（对相同情绪保持一致）
 * @param clothType 服装类型 (例如: "cloth-1")
 * @param emotion 情绪类型 (例如: "happy")
 * @returns 一个外观图片地址，如 "happy_1.png"
 */
export function getAppearanceByEmotion(
  clothType: string,
  emotion: string
): string {
  const clothConfig = typedEmotionConfig[clothType];

  if (!clothConfig) {
    console.warn(`No appearance config found for clothType: "${clothType}"`);
    return '';
  }

  const appearanceList =
    clothConfig[emotion] ?? clothConfig['neutral'] ?? [];

  if (appearanceList.length === 0) {
    console.warn(
      `No appearance found for emotion: "${emotion}" in clothType: "${clothType}"`
    );
    return '';
  }

  return getRandomAppearanceFromList(appearanceList, clothType, emotion);
}

/**
 * 更新外观缓存，当情绪改变时重新选择外观
 * @param clothType 服装类型
 * @param oldEmotion 旧情绪
 * @param newEmotion 新情绪
 */
export function updateAppearanceCache(clothType: string, oldEmotion: string, newEmotion: string): void {
  if (oldEmotion !== newEmotion) {
    // Clear the cache for old emotion and let it be reselected when needed
    const oldCacheKey = `${clothType}-${oldEmotion}`;
    appearanceCache.delete(oldCacheKey);
  }
}

/**
 * 根据服装类型和动作获取一个随机外观图片路径 (currently uses same images as emotion-based)
 * @param clothType 服装类型 (例如: "cloth-1")
 * @param action 动作类型 (例如: "jump up and down")
 * @returns 一个外观图片地址
 */
export function getAppearanceByAction(
  clothType: string,
  action: string
): string {
  // For now, we'll use the same images regardless of action
  // In the future, this could use action-specific images
  console.warn(`Action-based appearance not yet implemented for action: "${action}"`);
  return getAppearanceByEmotion(clothType, "neutral");
}