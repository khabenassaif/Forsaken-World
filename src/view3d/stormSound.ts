// Synthesized Foley. The audio device is opened only after a user gesture.
export function stormSound() {
  let ctx: AudioContext | undefined, master: GainNode, noise: AudioBuffer;
  let muted = false;
  function start() {
    if (!window.AudioContext) return;
    if (ctx) {
      void ctx.resume();
      return;
    }
    const ac = (ctx = new AudioContext());
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.58;
    master.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const buf = noise.getChannelData(0);
    for (let i = 0; i < buf.length; i++) buf[i] = Math.random() * 2 - 1;
    const rain = ac.createBufferSource(),
      roof = ac.createBiquadFilter(),
      gain = ac.createGain();
    rain.buffer = noise;
    rain.loop = true;
    roof.type = "lowpass";
    roof.frequency.value = 1850;
    gain.gain.value = 0.052;
    rain.connect(roof).connect(gain).connect(master);
    rain.start();
  }
  function play(
    id:
      | number
      | "blade"
      | "roll"
      | "hit"
      | "parry"
      | "wound"
      | "echo"
      | "win"
      | "threat",
  ) {
    if (!ctx || muted) return;
    const ac = ctx;
    function note(
      from: number,
      to: number,
      time: number,
      volume: number,
      delay = 0,
      air = false,
    ) {
      const at = ac.currentTime + delay,
        g = ac.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(volume, at + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, at + time);
      g.connect(master);
      const source = air ? ac.createBufferSource() : ac.createOscillator();
      let pitch: AudioParam;
      if (source instanceof OscillatorNode) {
        pitch = source.frequency;
        source.connect(g);
      } else {
        const tone = ac.createBiquadFilter();
        tone.type = "bandpass";
        tone.Q.value = 0.88;
        pitch = tone.frequency;
        source.buffer = noise;
        source.connect(tone).connect(g);
      }
      pitch.setValueAtTime(from, at);
      pitch.exponentialRampToValueAtTime(to, at + time);
      source.start(at);
      source.stop(at + time + 0.01);
    }
    if (typeof id === "number") {
      const root = [294, 392, 440, 587, 330][id];
      note(root * 1.02, root, 0.36, 0.11);
      note(root * 2, root * 2, 0.26, 0.039, 0.04);
      return;
    }
    switch (id) {
      case "blade":
        note(480, 4200, 0.35, 0.51, 0.2, true);
        break;
      case "roll":
        note(1080, 125, 0.55, 0.44, 0, true);
        break;
      case "hit":
      case "wound":
        note(id === "hit" ? 160 : 91, 36, 0.37, 0.68);
        note(2900, 160, 0.29, 0.65, 0, true);
        break;
      case "parry":
        note(1470, 1468, 0.7, 0.29);
        note(2330, 2320, 0.45, 0.12);
        break;
      case "threat":
        note(174, 97, 0.32, 0.16);
        break;
      case "echo":
      case "win":
        [220, 330, 440, 660].forEach((f, i) =>
          note(f, f, 1.22, 0.15, i * 0.13),
        );
        break;
    }
  }
  return {
    start,
    play,
    toggle: () => {
      muted = !muted;
      if (ctx)
        master.gain.setTargetAtTime(muted ? 0 : 0.58, ctx.currentTime, 0.02);
      return muted;
    },
    pause: (pause: boolean) => {
      if (ctx) void (pause ? ctx.suspend() : ctx.resume());
    },
  };
}
