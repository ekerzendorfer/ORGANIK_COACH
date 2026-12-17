export function vibrate(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore browsers that block vibration without interaction
    }
  }
}

export const haptics = {
  tap: () => vibrate(10),
  success: () => vibrate([18, 35, 22]),
  error: () => vibrate([45, 30, 45]),
  warning: () => vibrate(28),
};

export const hapticTap = haptics.tap;
export const hapticSuccess = haptics.success;
export const hapticError = haptics.error;
