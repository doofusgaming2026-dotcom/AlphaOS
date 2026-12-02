// AlphaOS startup sound
// Browsers require a user gesture before Web Audio can play. The chime starts
// on the first user interaction, so it works even on pages that disallow autoplay.
(() => {
  const enabled = localStorage.getItem('alphaos-startup-sound') !== 'off';
  let hasPlayed = false;

  function playStartupChime() {
    if (!enabled || hasPlayed) return;
    hasPlayed = true;

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const context = new AudioContext();
    const notes = [261.63, 329.63, 392.00, 523.25];

    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + index * 0.09;

      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.42);
    });

    setTimeout(() => context.close(), 900);
  }

  document.addEventListener('pointerdown', playStartupChime, { once: true });
  document.addEventListener('keydown', playStartupChime, { once: true });
})();
