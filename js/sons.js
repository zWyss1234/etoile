// Sons fabriqués sur place : une gamme qui monte à chaque bonne réponse d'affilée.
const GAMME = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
let ctx = null;
export const reglage = { actif: true };

function note(freq, debut, duree, volume = 0.09, forme = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + debut;
  o.type = forme; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + duree + 0.02);
}
function jouer(f) {
  if (!reglage.actif) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
    f();
  } catch { /* pas de son sur cet appareil */ }
}
export const juste = (suite) => jouer(() => { const f = GAMME[Math.min(suite, GAMME.length - 1)]; note(f, 0, 0.5); note(f * 1.5, 0.07, 0.6, 0.05); });
export const faux = () => jouer(() => { note(196, 0, 0.28, 0.08, 'triangle'); note(164.81, 0.1, 0.4, 0.08, 'triangle'); });
export const indice = () => jouer(() => note(392, 0, 0.18, 0.04));
export const buzz = () => jouer(() => { note(220, 0, 0.16, 0.1, 'square'); note(330, 0.02, 0.22, 0.05, 'square'); });
export const final = () => jouer(() => [0, 2, 4, 5].forEach((n, i) => note(GAMME[n], i * 0.12, 0.9, 0.07)));
