import test from 'node:test';
import assert from 'node:assert/strict';
import { createMusic, trackNames, cinematicTiming } from '../arena/music.js';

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

const premiere={restart:true,cinematic:true};
const startsAt=(ctx,time,key)=>ctx.starts.some(([at,hz])=>
  Math.abs(at-time)<.001 && Math.abs(hz-440*2**((key-69)/12))<.001);

test('victory cadence, silence, two heartbeats, downbeat, rising bells and crown share one clock',async t=>{
  const {contexts,timers}=soundstage(t);
  const music=createMusic();
  assert.ok(await music.play(11,premiere));
  const ctx=contexts[0];
  const {blackout,summoning,refill,charged,ready}=cinematicTiming;
  while(ctx.currentTime<ready+1){
    ctx.advance(.09);
    assert.ok(ctx.active.size<65);
    assert.equal(timers.size,1);
  }
  assert.ok(startsAt(ctx,.24,64)); // E natural in the C-major victory
  assert.ok(startsAt(ctx,1.84,84));
  assert.ok(!ctx.starts.some(([at])=>at>=blackout && at<3.35));
  assert.ok(startsAt(ctx,3.36,43));
  assert.ok(startsAt(ctx,3.99,43));
  assert.ok(startsAt(ctx,summoning,36)); // first bass of the unmodified score
  const bells=ctx.starts.filter(([at,hz])=>at>=refill && at<charged && hz>800);
  assert.ok(bells.length>=3);
  assert.ok(startsAt(ctx,charged,44));
  assert.ok(startsAt(ctx,charged+.144,92));
  music.destroy();
});

test('a hidden or muted reveal resumes in phase, and skip drops even future crown cues',async t=>{
  const {contexts,timers,hide}=soundstage(t);
  const music=createMusic();
  hide(true);
  assert.ok(await music.play(11,premiere));
  assert.equal(contexts.length,0);
  hide(false);
  await Promise.resolve();
  const ctx=contexts[0];
  assert.ok(startsAt(ctx,.04,55));
  ctx.advance(.2);
  hide(true);
  ctx.advance(5);
  hide(false);
  await Promise.resolve();
  assert.equal(ctx.currentTime,.2);
  assert.equal(timers.size,1);
  music.pause();
  ctx.starts=[];
  await music.play(11,{...premiere,elapsedSeconds:3.15});
  assert.ok(startsAt(ctx,.41,43));
  assert.ok(!startsAt(ctx,.24,55));
  for(let i=0;i<30;i++)ctx.advance(.09);
  assert.ok(startsAt(ctx,1.65,36));
  const old=[...ctx.active];
  ctx.starts=[];
  const skip=ctx.currentTime;
  await music.play(11,{restart:true});
  assert.ok(startsAt(ctx,skip+.048,36));
  for(let i=0;i<60;i++)ctx.advance(.09);
  assert.ok(old.every(source=>!ctx.active.has(source)));
  assert.ok(!startsAt(ctx,6.45,44));
  assert.equal(timers.size,1);
  music.destroy();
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
