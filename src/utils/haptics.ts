/**
 * Subtle tactile feedback helper for mobile browsers supporting the Vibration API.
 * Safely no-ops on desktop or unsupported devices.
 */
export function triggerHaptic(ms: number | number[] = 15): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(ms);
  } catch {
    // Ignore vibration permission or hardware errors
  }
}
