// Generated locally after a user gesture. No recordings, music loop or network.
const preference = 'chess-explorers:library-sound';
const notes = {
  open: [392, 587.33, 783.99, 987.77, 1174.66],
  correct: [659.25, 783.99, 1046.5],
  discover: [523.25, 783.99],
  enable: [783.99],
};

export function bookAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context, noise, output;
  let enabled = true;
  try { enabled = localStorage.getItem(preference) !== 'off'; } catch {}

  function bell(at, pitch) {
    for (const [partial, level, decay] of [[1, .073, .82], [2.01, .013, .37], [3.02, .004, .18]]) {
      const wave = context.createOscillator();
      const env = context.createGain();
      wave.frequency.value = pitch * partial;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(level, at + .012);
      env.gain.exponentialRampToValueAtTime(.0001, at + decay);
      wave.connect(env).connect(output);
      wave.start(at);
      wave.stop(at + decay);
    }
  }

  // One soft brush as the paper lifts, then a short rustle as its edge lands.
  function rustle(at, duration, pitch, level) {
    if (!noise) {
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const paper = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const env = context.createGain();
    paper.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = .65;
    filter.frequency.setValueAtTime(pitch, at);
    filter.frequency.exponentialRampToValueAtTime(pitch * .25, at + duration);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + duration * .28);
    env.gain.exponentialRampToValueAtTime(.0001, at + duration);
    paper.connect(filter).connect(env).connect(output);
    paper.start(at, Math.random() * .3, duration);
  }

  function play(cue) {
    if (!enabled || !Audio) return;
    try {
      context ??= new Audio();
      if (context.state === 'suspended') context.resume().catch(() => {});
      // Disconnect a previous cue when rapidly browsing, including scheduled notes.
      output?.disconnect();
      output = context.createGain();
      output.connect(context.destination);
      const now = context.currentTime + .01;
      notes[cue]?.forEach((pitch, i) => bell(now + i * (cue === 'open' ? .145 : .095), pitch));
      if (cue === 'open' || cue === 'turn') {
        const start = now + (cue === 'open' ? .55 : .025);
        rustle(start, .46, 3800, .145);
        rustle(start + .075, .32, 1600, .105);
        rustle(start + .43, .15, 1100, .11);
      }
    } catch { /* The book also works on classroom devices with audio blocked. */ }
  }

  return {
    play, available: !!Audio,
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      try { localStorage.setItem(preference, enabled ? 'on' : 'off'); } catch {}
      if (enabled) play('enable');
      else output?.disconnect();
    },
    close() { context?.close().catch(() => {}); },
  };
}
