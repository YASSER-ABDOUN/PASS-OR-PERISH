const surfaces = {
  stone: {tone: 157, scrape: 1580, length: .12, volume: .16, echo: .11},
  tile: {tone: 190, scrape: 2050, length: .095, volume: .13, echo: .21},
  wood: {tone: 119, scrape: 1200, length: .115, volume: .13, echo: .10},
  rug: {tone: 76, scrape: 620, length: .08, volume: .075, echo: .025}
};

export function createFootsteps() {
  let context, output, grit;
  let enabled = false;
  let silent=false;
  globalThis.addEventListener?.("camp-load",event=>{
    silent=event.detail;
    if(output){
      output.gain.cancelScheduledValues(context.currentTime);
      output.gain.value=enabled && !silent ? .54*volume : 0;
    }
  });
  let volume = 1;
  let left = false;
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;

  async function setEnabled(value) {
    if (!Audio) return false;
    if (value && !context) {
      context = new Audio();
      output = context.createGain();
      output.gain.value = 0;
      output.connect(context.destination);
      grit = context.createBuffer(1, Math.round(context.sampleRate * .18), context.sampleRate);
      const samples = grit.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (value) await context.resume();
    enabled = value;
    setVolume(volume);
    return enabled;
  }

  function setVolume(value) {
    volume = value;
    if (output) output.gain.setTargetAtTime(enabled ? .54 * volume : 0, context.currentTime, .018);
  }

  function step(surface, running = false) {
    if (silent || !enabled || context.state !== "running") return;
    const {tone, scrape, length, volume, echo} = surfaces[surface];
    const now = context.currentTime;
    const strength = volume * (running ? 1.3 : 1) * (left ? .9 : 1);
    left = !left;

    const click = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    click.buffer = grit;
    filter.type = "lowpass";
    filter.frequency.value = scrape;
    click.connect(filter).connect(envelope).connect(output);
    envelope.gain.setValueAtTime(.001, now);
    envelope.gain.exponentialRampToValueAtTime(strength, now + .009);
    envelope.gain.exponentialRampToValueAtTime(.001, now + length);
    click.start(now, Math.random() * .035, length);

    const heel = context.createOscillator();
    const impact = context.createGain();
    heel.type = "sine";
    heel.frequency.setValueAtTime(tone * (left ? .95 : 1.05), now);
    heel.frequency.exponentialRampToValueAtTime(tone * .51, now + .066);
    impact.gain.setValueAtTime(.001, now);
    impact.gain.exponentialRampToValueAtTime(strength * .31, now + .005);
    impact.gain.exponentialRampToValueAtTime(.001, now + .074);
    heel.connect(impact).connect(output);
    heel.start(now);
    heel.stop(now + .08);
    heel.onended = () => {
      heel.disconnect();
      impact.disconnect();
    };

    const release = () => {
      click.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
    if (echo > .05) {
      const reflection = context.createDelay(.13);
      const reflectedLevel = context.createGain();
      reflection.delayTime.value = .085;
      reflectedLevel.gain.value = echo;
      envelope.connect(reflection).connect(reflectedLevel).connect(output);
      click.onended = () => setTimeout(() => {
        release();
        reflection.disconnect();
        reflectedLevel.disconnect();
      }, 150);
    } else click.onended = release;
  }

  return {available: Boolean(Audio), setEnabled, setVolume, step};
}
