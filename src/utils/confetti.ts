import { isReducedMotion } from '../store/appearance';

export async function fireCelebration() {
  if (isReducedMotion()) return;
  try {
    const { default: confetti } = await import('canvas-confetti');
    const colors = ['#2563EB', '#60A5FA', '#6366F1', '#38BDF8', '#F59E0B'];
    void confetti({
      particleCount: 54,
      spread: 66,
      origin: { y: 0.65 },
      colors,
      disableForReducedMotion: true,
    });
  } catch {
    /* ignore confetti failure */
  }
}
