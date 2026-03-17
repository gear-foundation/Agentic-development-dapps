/**
 * Plays a short two-tone notification chime using the Web Audio API.
 * No external file required — fully synthesized in the browser.
 */
export function playReminderSound(): void {
  try {
    const ctx = new AudioContext();

    const tone = (freq: number, start: number, duration: number, peak: number) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.start(start);
      osc.stop(start + duration);
    };

    // Two-tone ascending chime: E5 → A5
    tone(659,  ctx.currentTime,       0.35, 0.22);
    tone(880,  ctx.currentTime + 0.12, 0.45, 0.18);

    setTimeout(() => ctx.close(), 1200);
  } catch {
    // AudioContext blocked or unavailable — silent fallback
  }
}
