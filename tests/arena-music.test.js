import test from 'node:test';
import assert from 'node:assert/strict';
import { createMusic, trackNames } from '../arena/music.js';

// Record the score through the public Web Audio boundary without speakers.
function soundstage(t) {
  const timers = new Set();
  t.mock.method(globalThis,'setInterval',f=>{timers.add(f);return f;});
  t.mock.method(globalThis,'clearInterval',f=>timers.delete(f));
  const page = new EventTarget();
  globalThis.document = page;
  const contexts = [];
  t.after(()=>{
    delete globalThis.document;
    delete globalThis.AudioContext;
  });
  function param() {
    function schedule(...values) { assert.ok(values.every(Number.isFinite)); }
    return {
      value:0, setValueAtTime:schedule, linearRampToValueAtTime:schedule,
      exponentialRampToValueAtTime(value,time) { assert.ok(value>0); schedule(value,time); },
      cancelScheduledValues:schedule, setTargetAtTime:schedule,
      setValueCurveAtTime(values,at,length) { schedule(...values,at,length); },
    };
  }
  const node = () => ({connect:dest=>dest,disconnect(){}});
  globalThis.AudioContext = class {
    currentTime=0;
    state='suspended';
    sampleRate=22050;
    destination=node();
    starts=[];
    active=new Set();
    constructor(){contexts.push(this);}
    async resume(){this.state='running';}
    async suspend(){this.state='suspended';}
    async close(){this.state='closed';}
    createGain(){return {...node(),gain:param()};}
    createConvolver(){return node();}
    createBiquadFilter(){return {...node(),frequency:param(),Q:param()};}
    createDynamicsCompressor(){return {...node(),threshold:param(),ratio:param(),release:param()};}
    createBuffer(channels,size){return {getChannelData:()=>new Float32Array(size)};}
    createPeriodicWave(real,imag) {
      assert.equal(real.length,imag.length);
      assert.ok(imag.every(Number.isFinite));
      return imag;
    }
    createOscillator(){
      const source = {
        ...node(),frequency:param(),detune:param(),
        setPeriodicWave(wave){this.wave=wave;},
        start:at=>{
          assert.ok(at>=this.currentTime);
          if (source.wave) {
            assert.ok(source.frequency.value>20 && source.frequency.value<5000);
            this.starts.push([at,source.frequency.value]);
          }
          this.active.add(source);
        },
        stop:end=>{assert.ok(Number.isFinite(end));source.end=end;},
      };
      return source;
    }
    createBufferSource(){return this.createOscillator();}
    advance(seconds) {
      if (this.state!=='running') return;
      this.currentTime+=seconds;
      for (const voice of this.active) {
        if (voice.end<=this.currentTime) {
          voice.onended();
          this.active.delete(voice);
        }
      }
      for (const tick of timers) tick();
    }
  };
  return { timers, contexts, hide(hidden) {
    page.hidden=hidden;
    page.dispatchEvent(new Event('visibilitychange'));
  }};
}

test('ten opponents and the awakened king play distinct scores with one bounded scheduler', async t=>{
  const {contexts,timers}=soundstage(t);
  assert.equal(new Set(trackNames).size,11);
  const player=createMusic();
  assert.equal(contexts.length,0);
  const themes=new Set();
  for (let level=1;level<=11;level++) {
    assert.equal(await player.play(level),true);
    const ctx=contexts[0];
    assert.equal(contexts.length,1);
    assert.equal(timers.size,1);
    assert.ok(ctx.starts.length);
    const initial=ctx.starts.length;
    assert.equal(await player.play(level),true);
    assert.equal(ctx.starts.length,initial);
    for (let tick=0;tick<1200;tick++) {
      ctx.advance(.12);
      assert.ok(ctx.active.size<65);
    }
    themes.add(ctx.starts.slice(0,50).map(pair=>pair[1]).join(','));
    ctx.starts=[];
  }
  assert.equal(themes.size,11);
  player.destroy();
  assert.equal(timers.size,0);
});

test('visibility, sounds, switching under load, mute and disposal follow playback intent', async t=>{
  const {contexts,timers,hide}=soundstage(t);
  const music=createMusic();
  for (const level of [0,12,NaN,'1']) assert.equal(await music.play(level),false);
  music.effect('start');
  assert.equal(contexts.length,0);
  await music.play(1);
  const ctx=contexts[0];
  for (const cue of ['select','start','move','capture','check','win','loss','draw','knock','chimes','awaken']) {
    const before=ctx.active.size;
    music.effect(cue);
    assert.ok(ctx.active.size>before);
  }
  const old=[...ctx.active];
  await music.play(10);
  ctx.advance(.38);
  assert.ok(old.every(voice=>!ctx.active.has(voice)));
  hide(true);
  assert.equal(ctx.state,'suspended');
  assert.equal(timers.size,0);
  const size=ctx.active.size;
  music.effect('move');
  assert.equal(ctx.active.size,size);
  hide(false);
  await Promise.resolve();
  assert.equal(ctx.state,'running');
  assert.equal(timers.size,1);
  music.pause();
  hide(true);
  hide(false);
  assert.equal(ctx.state,'suspended');
  music.effect('check');
  assert.equal(ctx.active.size,size);
  const resuming=music.play(8);
  music.destroy();
  assert.equal(await resuming,false);
  assert.equal(ctx.state,'closed');
  assert.equal(timers.size,0);
  assert.equal(await music.play(2),false);
});

test('replaying the awakening restarts the score after the cue with only one scheduler',async t=>{
  const {contexts,timers}=soundstage(t);
  const music=createMusic();
  for(let i=0;i<3;i++){
    assert.equal(await music.play(11,{restart:true,delay:.69}),true);
    assert.equal(timers.size,1);
    const ctx=contexts[0];
    const before=ctx.starts.length;
    ctx.advance(.4);
    assert.equal(ctx.starts.length,before);
    ctx.advance(.2);
    const opening=ctx.starts.slice(before);
    assert.ok(opening.length);
    assert.ok(opening[0][0]>ctx.currentTime);
    if(i===0)ctx.opening=opening.map(p=>p[1]);
    else assert.deepEqual(opening.map(p=>p[1]),ctx.opening);
    ctx.advance(.31);
  }
  music.destroy();
  assert.equal(timers.size,0);
});

test('lack of Web Audio or denied autoplay leaves the board usable',async t=>{
  const music=createMusic();
  assert.equal(await music.play(1),false);
  const {timers}=soundstage(t);
  globalThis.AudioContext.prototype.resume=async()=>{throw new Error('blocked');};
  assert.equal(await music.play(1),false);
  assert.equal(timers.size,0);
  music.effect('check');
  music.destroy();
});
