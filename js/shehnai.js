/* ──────────────────────────────────────────────────────────────
   Wedding music player: plays assets/audio/shehnai.mp3 on a loop
   with gentle fades. Swap the file to change the music.
   Track: "Shehnai Alap", made with Suno (95-second loop).
   ────────────────────────────────────────────────────────────── */
window.Shehnai = (() => {
  const audio = new Audio("assets/audio/shehnai.mp3");
  audio.loop = true;
  audio.preload = "none";
  audio.volume = 0;
  const TARGET = 0.7;
  let playing = false, fadeRaf;

  function fadeTo(target, ms, done) {
    cancelAnimationFrame(fadeRaf);
    const from = audio.volume, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      audio.volume = from + (target - from) * (k * k * (3 - 2 * k));
      if (k < 1) fadeRaf = requestAnimationFrame(step);
      else done && done();
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function start() {
    playing = true;
    audio.play().then(() => fadeTo(TARGET, 2500)).catch(() => { playing = false; document.dispatchEvent(new Event("shehnai:blocked")); });
  }
  function stop() {
    playing = false;
    fadeTo(0, 900, () => !playing && audio.pause());
  }

  document.addEventListener("visibilitychange", () => {
    if (!playing) return;
    document.hidden ? audio.pause() : audio.play().catch(() => {});
  });

  return {
    toggle() { playing ? stop() : start(); return playing; },
    get playing() { return playing; },
  };
})();
