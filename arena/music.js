// Original scores. One character per eighth note. Digits are zero-based scale
// degrees (7 is the octave), dots are rests and dashes tie the previous pitch.
// The figure counts diatonic steps from each bar's chord rather than the tonic.
const major = [0, 2, 4, 5, 7, 9, 11];
const minor = [0, 2, 3, 5, 7, 8, 10];
const scores = [
  {
    title: '順風出發', tonic: 62, scale: major, bpm: 87, roots: '03542034',
    melody: '2-414- 5--42- 0-214- 3-21-- 2-467- 4--2-1 0-235- 4--1--',
    figure: '024.42', rhythm: 'd....s', voices: ['flute', 'harp', 'strings'],
  },
  {
    title: '松果小步舞曲', tonic: 60, scale: [0, 2, 3, 5, 7, 9, 10], bpm: 116, roots: '06340310',
    melody: '0.427. 6-41.. 3.517. 8--6.. 7.402. 3-57.. 8.53.1 2--0..',
    figure: '0.2.4.', rhythm: 'w..ww.', voices: ['clarinet', 'pizz', 'flute'],
  },
  {
    title: '水晶迴廊', tonic: 65, scale: [0, 2, 4, 6, 7, 9, 11], bpm: 78, roots: '01452041',
    melody: '4---2.3-4- 5-----8-7- 6---41.2-- 0-----.... 2---67.9-- 7---4.2-1- 4-6---8--6 5-----3---',
    figure: '0..4.7..9.', rhythm: 's.....w...', voices: ['glass', 'harp', 'oo'],
  },
  {
    title: '流沙中的密令', tonic: 62, scale: [0, 1, 4, 5, 7, 8, 10], bpm: 98, roots: '01036140',
    melody: '4--32-10- 1--35--31 0-124--.. 5-434--2- 3--16--54 3-121--.. 4-546-421 0-----...',
    figure: '0.424.2.4', rhythm: 'd..wt.d.w', voices: ['reed', 'lute', 'strings'],
  },
  {
    title: '穿越雷雲', tonic: 59, scale: minor, bpm: 121, roots: '05630546',
    melody: '0--4.54- 3---2-0- 1--34-6- 5---3... 2--47-9- 7---5-3- 4-26.8-4 6---1---',
    figure: '040.742.', rhythm: 'D..dt.d.', voices: ['horn', 'pizz', 'strings'],
  },
  {
    title: '齒輪城行進曲', tonic: 60, scale: [0, 2, 4, 5, 7, 9, 10], bpm: 111, roots: '06306014',
    melody: '0.244.7 6--31-6 5.3.205 4--2... 6.813-6 7--49.7 8.513.5 4--1-..',
    figure: '0.4.274', rhythm: 'd.k.dtK', voices: ['horn', 'hammer', 'clarinet'],
  },
  {
    title: '永霜聖歌', tonic: 64, scale: minor, bpm: 70, roots: '02536140',
    melody: '7---46 9---8- 7--5-3 5----- 6---31 3---5- 4--2-1 0-----',
    figure: '0.47.4', rhythm: 's.....', voices: ['strings', 'glass', 'oo'],
  },
  {
    title: '午夜假面舞會', tonic: 62, scale: [0, 2, 3, 5, 7, 8, 11], bpm: 106, roots: '04340540',
    melody: '4.27-6 4-168. 7.535- 6-41.. 0.2479 8-75-3 4.616- 7--2..',
    figure: '0.24.7', rhythm: 'd.w.t.', voices: ['organ', 'lute', 'strings'],
  },
  {
    title: '星軌加冕', tonic: 60, scale: major, bpm: 111, roots: '53046134',
    melody: '0--2--4-2-0- 5-----3--5-- 7--4-29--7-- 6-----4----- 8--6--41-3-- 5-----8--7-- 7--5-34--3-- 4-----1-----',
    figure: '0.424.7.942.', rhythm: 'D..s..d.t.s.', voices: ['horn', 'harp', 'ah'],
  },
  {
    title: '焚世王座', tonic: 62, scale: [0, 1, 3, 5, 7, 8, 10], bpm: 117, roots: '01035610',
    melody: '0--.4.42 1--35--- 4.207--- 5--73-5- 7--.3.52 6--83--- 1.538-75 4--10---',
    figure: '0.404.70', rhythm: 'D.ddD.td', voices: ['ah', 'horn', 'organ'],
  },
  {
    title: '黑日加冕', tonic: 60, scale: [0, 1, 3, 5, 7, 8, 11], bpm: 140, roots: '01543014',
    melody: '7--4.57- 8--.7-4- 5-428-75 4--.1--- 3-504-37 7-428-64 1--3.421 4-6-7---',
    figure: '047.0474', rhythm: 'D.tdD.dt', voices: ['horn', 'hammer', 'ah'],
  },
];
export const trackNames = scores.map(s => s.title);

// Partial amplitudes, attack, release and mix level. Plucked instruments
// decay from their attack, sustained instruments hold until key release.
const voices = {
  flute:    [[1, .16, .08, .02],                    .075, .34, .106],
  clarinet: [[1, .05, .34, .03, .12, .03, .035],    .046, .15, .099],
  reed:     [[1, .55, .25, .32, .13, .05],          .039, .22, .086],
  horn:     [[1, .62, .52, .26, .14, .05, .025],    .097, .26, .119],
  strings:  [[1, .54, .39, .24, .17, .11, .07, .03],.154, .42, .108],
  bass:     [[1, .49, .22, .16, .09, .055],         .044, .28, .116],
  organ:    [[1, .66, .16, .36, .06, .16, 0, .12],  .039, .39, .092],
  ah:       [null,                                  .086, .31, .158],
  oo:       [null,                                  .16,  .51, .118],
  harp:     [[1, .28, .12, .03],                    .011, .86, .088, true],
  lute:     [[1, .40, .27, .15, .10, .05],          .009, .51, .084, true],
  pizz:     [[1, .55, .31, .09],                    .012, .30, .106, true],
  hammer:   [[1, .13, .30, .07, .05, .03],          .008, .42, .086, true],
  glass:    [[1, .08, .018, .12],                   .013, 1.5, .069, true],
};

// Fix the resonances in Hz, so the vowels stay recognizable across pitches.
function vowel(name, hz) {
  const peaks = name === 'ah'
    ? [[720, 125, 1], [1140, 155, .62], [2480, 210, .18]]
    : [[340, 108, 1], [800, 120, .41], [2240, 180, .06]];
  return Array.from({length: Math.ceil(3100/hz)}, (_, i) => (i%4>1 ? -1 : 1) *
    peaks.reduce((sum,[center, width, strength]) =>
      sum + strength * Math.exp(-.5 * (((i+1)*hz-center)/width)**2), .36/(i+1)));
}

function makeStudio(ctx) {
  const mix = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -17;
  compressor.ratio.value = 3;
  compressor.release.value = .28;
  const output = ctx.createGain();
  output.gain.value = .70;
  mix.connect(compressor).connect(output).connect(ctx.destination);

  // A soft stereo hall, synthesized once. No samples, downloads or audio files.
  const hall = ctx.createConvolver();
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate*1.75), ctx.sampleRate);
  for (let channel=0; channel<2; channel++) {
    const samples = impulse.getChannelData(channel);
    let last=0;
    for (let i=Math.floor(ctx.sampleRate*.025); i<samples.length; i++) {
      last = last*.67 + (Math.random()*2-1)*.33;
      samples[i] = last * (1-i/samples.length)**4;
    }
  }
  hall.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = .22;
  mix.connect(hall).connect(wet).connect(compressor);
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i=0; i<samples.length; i++) samples[i]=Math.random()*2-1;

  const waves = new Map();
  function wave(name, hz) {
    const partials = voices[name][0];
    const key = partials ? name : name+hz;
    if (!waves.has(key)) {
      const amplitudes = Float32Array.of(0, ...(partials ?? vowel(name,hz)));
      waves.set(key, ctx.createPeriodicWave(new Float32Array(amplitudes.length), amplitudes));
    }
    return waves.get(key);
  }
  return { mix, noise, wave };
}

function orchestra(ctx, studio, volume) {
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0,ctx.currentTime);
  bus.gain.linearRampToValueAtTime(volume,ctx.currentTime+.093);
  bus.connect(studio.mix);
  const sources = new Set();
  let retired = false;
  function start(source, dest, at, end) {
    sources.add(source);
    source.connect(dest);
    source.onended = () => {
      source.disconnect();
      sources.delete(source);
      if (retired && !sources.size) bus.disconnect();
    };
    source.start(at);
    source.stop(end);
  }

  function note(name, midi, at, length, strength=1) {
    const [,rise,release,mix,pluck] = voices[name];
    const hz = 440 * 2**((midi-69)/12);
    const attack = Math.min(length*.44, rise);
    const end = at + (pluck ? Math.min(1.5,length+.14) : length) + release;
    const singer = name==='oo' || name==='ah';
    const offsets = singer ? [-13,11] : ['strings','horn'].includes(name) ? [-5,5] : [0];
    const amplitude = strength * mix * (singer ? .46 : offsets.length===2 ? .61 : 1);
    const env = ctx.createGain();
    env.connect(bus);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(amplitude,at+attack);
    if (!pluck) env.gain.linearRampToValueAtTime(amplitude*.82,at+length);
    env.gain.exponentialRampToValueAtTime(.00001,end);
    for (const offset of offsets) {
      const voice = ctx.createOscillator();
      voice.setPeriodicWave(studio.wave(name,hz));
      voice.frequency.value = hz;
      if (!pluck) {
        // Voices drift into pitch at slightly different times.
        voice.detune.setValueAtTime(singer ? -55 : offset-9, at);
        voice.detune.linearRampToValueAtTime(offset, at+attack);
        if (length > .53) {
          const vibrato = Float32Array.from({length: Math.ceil(length*40)}, (_,i) =>
            offset + (singer ? 12 : 4)*Math.sin(i*(.77+offset*.004)) * Math.min(1, i/7));
          voice.detune.setValueCurveAtTime(vibrato, at+attack+.01, length);
        }
      }
      start(voice,env,at+(singer && offset>0 ? .026 : 0),end);
    }
  }

  function noiseHit(at, hz, strength, duration) {
    const noise = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    noise.buffer = studio.noise;
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = .95;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(strength, at+.006);
    env.gain.exponentialRampToValueAtTime(.00001,at+duration);
    filter.connect(env).connect(bus);
    start(noise,filter,at,at+duration);
  }
  function drum(type, at, strength=1) {
    if (type==='s') return noiseHit(at,4300,.04*strength,.64);
    if (type==='k' || type==='K') {
      noiseHit(at,2350,.07*strength,.14);
      return note('hammer',type==='K'?84:79,at,.13,.38*strength);
    }
    const [hz, decay, level] = {
      D: [59, .87, .22], d: [82, .48, .127], t: [129, .32, .093], w: [473, .094, .083],
    }[type];
    const tone = ctx.createOscillator();
    const env = ctx.createGain();
    tone.frequency.setValueAtTime(hz*2.3,at);
    tone.frequency.exponentialRampToValueAtTime(hz,at+.052);
    tone.frequency.exponentialRampToValueAtTime(hz*.86,at+decay);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(level*strength,at+.007);
    env.gain.exponentialRampToValueAtTime(.00001,at+decay);
    env.connect(bus);
    start(tone,env,at,at+decay);
    noiseHit(at,type==='w'?1930:540,level*strength*.84,decay*.87);
  }
  function fade() {
    retired=true;
    const now=ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0,now,.055);
    if (!sources.size) bus.disconnect();
    // Also cancel notes which were already queued but have yet to sound.
    for (const source of sources) source.stop(now+.32);
  }
  return {note,drum,noiseHit,fade};
}

// A one-shot introduction over the same orchestra as the second battle.
// Use the normal lookahead clock so skipping/replaying drops all future cues.
export const cinematicTiming={blackout:2.75,summoning:4.6,refill:5.2,charged:9.4,ready:10.6};
function awakeningCues({note, drum, noiseHit}, beat) {
  const cues=[];
  const cue=(time,play)=>cues.push({time,play});
  const {blackout,summoning,refill,charged}=cinematicTiming;

  // A complete major cadence before the false ending. Stop the sustained
  // chord just before the screen goes black, then leave room for silence.
  for(const [time,key,length] of [
    [.04,67,.16],[.24,72,.24],[.54,72,.12],[.69,76,.13],
    [.84,79,.32],[1.24,74,.23],[1.54,76,.12],[1.69,79,.13],[1.84,84,.82],
  ]){
    cue(time,at=>{
      note('horn',key-12,at,length,1.38);
      note('harp',key,at,length,.95);
    });
  }
  for(const [time,bass,third,fifth,length] of [
    [.24,48,64,67,.9],[1.24,43,59,62,.5],[1.84,48,64,67,.82],
  ]){
    cue(time,at=>{
      drum('d',at,.94);
      drum('s',at,1.08);
      note('bass',bass,at,length);
      note('strings',third,at,length,.81);
      note('strings',fifth,at,length,.87);
    });
  }
  for(const [time,weight] of [[blackout+.6,.77],[blackout+1.23,1.04]]){
    cue(time,at=>{
      drum('D',at,weight);
      drum('d',at+.145,weight*.83);
      note('bass',43,at+.01,.058,weight*.75);
    });
  }

  // The score already strikes a low drum on its downbeat. Add a metallic
  // crash, then climb through the first three chords (Cm, Db, Ab).
  cue(summoning,at=>{
    noiseHit(at,1160,.23,.79);
    note('hammer',48,at,.34,1.35);
    note('glass',72,at,.72,1.2);
  });
  const pickup=Math.ceil((refill-summoning)/beat);
  for(const [i,key] of [60,63,67,68,73,77,80,84,87,92].entries()){
    cue(summoning+(pickup+2*i)*beat,at=>{
      note('glass',key,at,.21,.74+.052*i);
    });
  }
  cue(charged,at=>{
    drum('D',at,1.19);
    note('organ',44,at,.32,1.04);
    for(const [i,key] of [68,75,84,92].entries()){
      note('glass',key,at+i*.048,.30,1.35-i*.12);
    }
  });
  return cues.sort((a,b)=>a.time-b.time);
}

function arrange(level, orchestra, cinematic) {
  const {tonic,scale,bpm,roots,melody,figure,rhythm,voices} = scores[level-1];
  const [lead,accent,pad] = voices;
  const lines = melody.split(' ');
  const {note,drum,noiseHit} = orchestra;
  const beat = 30/bpm;
  const meter = figure.length;
  const pitch = i => tonic + scale[i%7] + 12*Math.floor(i/7);
  const boss = level>=10;
  const weight = boss ? .92 : level===7 ? .52 : level>4 ? .79 : .58;
  const highArpeggio = level===1 || level===7;

  // Thirty-two bars: statement, answering solo, instrumental bridge, tutti.
  // Reorder whole bars in the bridge, keeping every phrase with its harmony.
  function step(index, at) {
    const pulse = index%meter;
    const bar = Math.floor(index/meter)%32;
    const section = Math.floor(bar/8);
    const phrase = section===2 ? [2,3,0,1,5,4,6,7][bar%8] : bar%8;
    const root = Number(roots[phrase]);
    const length = meter*beat;
    const bridge = section===2;
    const final = section===3;
    const answer = section===1 && phrase%4<2;
    if (pulse===0) {
      note('bass',pitch(root)-24,at,length*.86,bridge ? .67 : level===4 || level===7 ? .80 : 1);
      for (const degree of [0,2,4]) {
        const voice = pitch(root+degree);
        const midi = voice - (voice>77 ? 24 : 12);
        note(pad,midi,at+degree*.012,length*.88,(final ? .55 : .42)*weight);
      }
      if (final || boss) {
        if (!boss) note('strings',pitch(root)-12,at,length*.75,.69);
        if (bar%4===0) drum('s',at,1.8);
      }
      if (boss) note('organ',pitch(root)-24,at,length*.58,.81);
    }

    // Leave the last quarter note of the third bar to the crown strike.
    // On later loops, restore the usual choir and percussion.
    if(cinematic && index>=22 && index<24)return;
    const line = lines[phrase];
    if (!bridge && /[0-9]/.test(line[pulse])) {
      let count = 1;
      while (line[pulse+count]==='-') count++;
      const tune = pitch(Number(line[pulse]));
      const hold = count*beat*.91;
      note(answer ? pad : lead,tune-(boss ? 12 : 0),at,hold,boss ? 1.82 : final ? 1.17 : 1);
      if (boss) {
        note('ah',tune,at+.041,hold,.72);
        note('oo',tune-24,at+.016,hold*.87,1.24);
        noiseHit(at,1550,.054,.13);
      } else if (final && count>=2) note('strings',tune-12,at+.027,hold,.59);
    }
    if (figure[pulse]!=='.') {
      const key = pitch(root+Number(figure[pulse]))-12;
      note(accent,key+(bridge || highArpeggio ? 12 : 0),at,beat*.92,bridge ? .91 : highArpeggio ? .84 : .56);
    }
    // Tom pickup into the next section and a heavier downbeat at the throne.
    const hit = rhythm[pulse];
    if (bar%8===7 && pulse>=meter-2 && level>=5) {
      drum('t',at,.68);
      if (boss || final) drum('t',at+beat*.5,.49);
    } else if (hit!=='.' && (!bridge || pulse===0)) drum(hit,at,level===1 ? .36 : weight);
    if (boss && pulse%4===3) drum('d',at+beat*.48,.85);
    if (boss && hit==='D') {
      drum('t',at+.033,1.48);
      noiseHit(at+.02,130,.96,.92);
      drum('s',at+.035,1.75);
    }
  }

  function effect(type, at) {
    if(type==='awaken'){
      drum('D',at,1.2);
      for(const [i,degree] of [0,4,7,9,11].entries()){
        note('glass',pitch(degree),at+.48+i*.14,.85,1.1);
      }
      drum('D',at+1.3,1.55);
      note('organ',pitch(0)-12,at+1.3,1.3,1);
      return;
    }
    if(type==='knock'){
      for(const delay of [0,.17,.45])drum('w',at+delay,1.9);
      return;
    }
    if(type==='chimes'){
      note('glass',pitch(0),at,1.6,1.6);
      for(let i=0;i<10;i++)note('glass',pitch([4,7,9,11,14][i%5]),at+.15+i*.147,.52,.65);
      return;
    }
    if (type==='move' || type==='capture') {
      drum('w',at,1.55);
      if (type==='capture') {
        drum('t',at+.059,1.4);
        noiseHit(at,2300,.20,.18);
      }
      return;
    }
    const cue = {
      select: ['harp', [4,7], .06],
      start: ['horn', [0,4,7], .125],
      check: ['hammer', [8,7], .122],
      win: ['horn', [0,2,4,7,9,7], .126],
      loss: ['strings', [5,4,1,0], .22],
      draw: ['glass', [4,2,0,4], .173],
    }[type];
    if (!Array.isArray(cue)) return;
    const [voice,steps,delay] = cue;
    steps.forEach((degree,i) => {
      const end = i===steps.length-1;
      note(voice,pitch(degree),at+i*delay,end ? .45 : delay, type==='select' ? .9 : 1.64);
      if (end && type==='win') note('glass',pitch(degree)+12,at+i*delay,.6,1.35);
    });
  }
  return {step,beat,effect,fade:orchestra.fade};
}

export function createMusic() {
  let ctx, studio, track, ticker, pending;
  let requested=0, revision=0, dead=false;
  const page = globalThis.document;
  function pump() {
    const now = ctx.currentTime;
    while (track.cues?.length && track.origin + track.cues[0].time < now+.26) {
      const {time,play}=track.cues.shift();
      const at=track.origin+time;
      if(at>=now-.08)play(Math.max(at,now));
    }
    // A stalled UI should not send every missed note to the speaker at once.
    if (track.next < now) track.next = now+.015;
    while (track.next < now+.26) {
      track.step(track.index++,track.next);
      track.next += track.beat;
    }
  }
  function freeze() {
    revision++;
    clearInterval(ticker);
    ticker=undefined;
    // Suspend the audio clock as well as the scheduler. The current measure
    // resumes in time, even if the student leaves the page for several minutes.
    if (ctx && ctx.state!=='closed') ctx.suspend().catch(()=>{});
  }
  function pause() {
    requested=0;
    pending=undefined;
    freeze();
  }
  async function play(level,options={}) {
    const {restart=false,delay=0,cinematic=false,elapsedSeconds=0}=options;
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (dead || !Audio || !Number.isInteger(level) || level<1 || level>scores.length) return false;
    requested=level;
    pending=options;
    if (page?.hidden) return true;
    const request = ++revision;
    try {
      ctx ??= new Audio();
      // Called directly from the sound button or level picker, before any await.
      if (ctx.state!=='running' || !ticker) await ctx.resume();
      if (request!==revision) return !!requested;
      if (ctx.state!=='running') { pause(); return false; }
      pending=undefined;
      studio ??= makeStudio(ctx);
      if (restart || track?.level!==level) {
        track?.fade();
        const section = orchestra(ctx,studio,level>=10 ? .8 : 1);
        const reveal=level===11 && cinematic;
        track = { ...arrange(level,section,reveal),level,index:0,next:ctx.currentTime+.048+delay };
        if(reveal){
          track.origin=ctx.currentTime-elapsedSeconds;
          track.cues=awakeningCues(section,track.beat);
          track.index=Math.max(0,Math.ceil((elapsedSeconds-cinematicTiming.summoning)/track.beat));
          track.next=track.origin+cinematicTiming.summoning+track.index*track.beat;
        }
      }
      pump();
      ticker ??= setInterval(pump,90);
      return true;
    } catch {
      if (request===revision) pause();
      return false;
    }
  }
  function effect(type) {
    if (requested && track && !page?.hidden && ctx.state==='running') {
      track.effect(type,ctx.currentTime+.01);
    }
  }
  function visibility() {
    if (page.hidden) freeze();
    else if (requested) void play(requested,pending);
  }
  page?.addEventListener('visibilitychange',visibility);
  function destroy() {
    if (dead) return;
    dead=true;
    pause();
    page?.removeEventListener('visibilitychange',visibility);
    if (ctx) ctx.close().catch(()=>{});
    ctx=studio=track=null;
  }
  return {play,pause,effect,destroy};
}
