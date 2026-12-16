// Original score. Each phrase spans eight eighth notes. Notes are MIDI pitches.
const tracks={
  title:[[50,45,46,48],[74,0,81,77,0,76,69,0,72,0,69,0,65,0,62,0]],
  vespera:[[50,46,53,48,50,46,45,45],[74,69,0,65,72,0,69,0,70,65,0,69,77,0,76,0,74,0,81,77,76,0,72,0,69,0,65,0,64,0,69,0]],
  cripta:[[43,46,50,45],[74,0,0,69,70,0,67,0,65,0,62,0,60,0,0,0]],
  jardin:[[53,55,50,48],[81,79,77,0,74,0,76,0,79,0,77,81,86,0,84,0]],
  elite:[[38,41,43,45],[62,65,0,69,70,0,69,65,67,0,65,69,64,61,0,0]],
  cima:[[38,39,46,45,38,41,39,45],[62,69,74,0,77,76,74,69,63,70,75,0,79,77,75,70,70,74,77,0,81,77,74,70,69,64,61,64,69,73,76,0]],
  ending:[[50,53,55,58],[74,0,77,0,81,0,86,0,84,0,81,79,77,0,74,0]],
}
const sounds={
  jump:[270,480,.13],double:[530,1040,.2],wallJump:[310,570,.15],dash:[210,68,.16],
  slide:[131,61,.23],ledge:[177,153,.06],climb:[124,208,.15],charged:[420,730,.28],
  cast:[760,208,.24],wave:[155,48,.28],impact:[195,45,.1],hurt:[230,46,.22],
  counter:[420,86,.22],upper:[280,570,.17],dive:[439,72,.19],spin:[150,530,.33],
  ultimate:[198,32,.9],parry:[1240,1840,.23],block:[550,240,.08],guardBreak:[230,45,.28],
  heal:[480,760,.34],pickup:[990,1320,.15],warning:[187,243,.22],launch:[240,79,.2],
  phase:[65,95,.65],defeat:[103,38,.47],death:[293,65,1.25],revert:[510,140,.47],
  erupt:[132,38,.33],room:[73,98,.75],rest:[218,440,.45],upgrade:[530,660,.45],
}
const freq=n=>440*2**((n-69)/12)
export class Sound {
  constructor(opts){this.opts=opts}
  start(){
    if(this.ctx) {if(this.ctx.state==='suspended')this.ctx.resume();return}
    if(!globalThis.AudioContext)return
    const c=this.ctx=new AudioContext()
    const comp=c.createDynamicsCompressor()
    this.master=c.createGain()
    comp.connect(this.master).connect(c.destination)
    this.bus={}
    for(const name of ['volume','music','ambient','voices','ui']){
      const bus=this.bus[name]=c.createGain()
      bus.connect(comp)
    }
    const delay=c.createDelay(),wet=c.createGain()
    delay.delayTime.value=.31;wet.gain.value=.23
    this.bus.music.connect(delay).connect(wet).connect(comp)
    wet.connect(delay)
    this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
    const data=this.noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    this.wind=c.createBiquadFilter()
    this.wind.type='lowpass';this.wind.frequency.value=366
    const wind=c.createBufferSource(),gain=c.createGain()
    gain.gain.value=.14
    wind.buffer=this.noise;wind.loop=true
    wind.connect(this.wind).connect(gain).connect(this.bus.ambient)
    wind.start()
    this.configure()
  }
  configure(){
    const c=this.ctx
    if(!c)return
    this.master.gain.setTargetAtTime(this.opts.muted?0:.88,c.currentTime,.018)
    for(const [k,bus] of Object.entries(this.bus))bus.gain.setTargetAtTime(this.opts[k],c.currentTime,.025)
  }
  note(a,b,d,vol=.085,type='sine',bus='volume',offset=0,attack=.009){
    const c=this.ctx
    if(!c || this.opts.muted)return
    const t=c.currentTime+offset,osc=c.createOscillator(),v=c.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(a,t)
    osc.frequency.exponentialRampToValueAtTime(b,t+d)
    v.gain.setValueAtTime(.0001,t)
    v.gain.exponentialRampToValueAtTime(vol,t+attack)
    v.gain.exponentialRampToValueAtTime(.0001,t+d)
    osc.connect(v).connect(this.bus[bus])
    osc.start(t);osc.stop(t+d+.01)
  }
  rustle(hz,d,volume){
    const c=this.ctx,noise=c.createBufferSource(),v=c.createGain(),f=c.createBiquadFilter()
    const t=c.currentTime
    f.type='bandpass';f.frequency.value=hz
    noise.buffer=this.noise
    v.gain.value=volume
    v.gain.exponentialRampToValueAtTime(.0001,t+d)
    noise.connect(f).connect(v).connect(this.bus.volume)
    noise.start(t,Math.random());noise.stop(t+d)
  }
  ui(back=false){this.note(back?528:440,back?353:660,.1,.07,'sine','ui')}
  event(ev){
    if(!this.ctx || this.opts.muted)return
    const k=ev.type
    if(sounds[k]) this.note(...sounds[k],.12,['pickup','heal','rest','upgrade'].includes(k)?'sine':'triangle')
    if(k==='slash')this.rustle(ev.move==='heavy'?960:1900,.22,.39)
    if(['step','land','hardLand','brake','dash','impact','slide'].includes(k))this.rustle(560+Math.random()*260,k==='step'?.08:.18,k==='step'?.12:.46)
    if(k==='story') [293,349,330].forEach((f,j)=>this.note(f,f*.94,.16,.052,'triangle','voices',j*.108))
    if(['bell','form','ending','ultimate'].includes(k)){
      const f=k==='bell'?(ev.id==='agua'?196:294):220
      ;[1,1.5,2,3.01,4.16,6].forEach((n,j)=>this.note(f*n,f*n,3.8-j*.43,.21/(j+1),'sine','volume',k==='bell'?0:j*.08))
    }
  }
  update(g,paused){
    const c=this.ctx
    if(!c || c.state!=='running')return
    const boss=g?.enemies.find(e=>e.active&&e.elite)
    const id=!g?'title':g.progress.finished?'ending':boss?(boss.boss?'cima':'elite'):g.progress.room==='jardin'?'jardin':g.room.scene
    if(this.track!==id) {
      this.track=id;this.beat=0;this.next=c.currentTime
      this.wind.frequency.setTargetAtTime(id==='cripta'?1630:id==='cima'?600:345,c.currentTime,.62)
    }
    if(this.next>c.currentTime+.055)return
    const [bass,melody]=tracks[id],i=this.beat++,n=bass[Math.floor(i/8)%bass.length]
    const step=(id==='cima'?.217:id==='elite'?.26:id==='cripta'?.5:.385)*(boss?.phase===2?.84:1)
    const offset=Math.max(0,this.next-c.currentTime),level=paused?.42:1
    const play=(pitch,length,gain,delay=0,attack=.02,wave='sine')=>this.note(freq(pitch),freq(pitch),length,gain*level,wave,'music',offset+delay,attack)
    if(!(i%8)) {
      play(n-12,step*10,.21,0,.28,'triangle')
      play(n,step*12,.12,0,.65)
      play(n+7,step*9,.08,.11,.46)
    }
    if(melody[i%melody.length]){
      play(melody[i%melody.length],1.53,.1)
      play(melody[i%melody.length]+12,.58,.031,.019,.006,'triangle')
    }
    if(i%4===2)play(n+12,.84,.065,0,.07,'triangle')
    if(['cima','elite'].includes(id) && i%2===0)this.note(117,36,.32,.31*level,'sine','music',offset)
    this.next=Math.max(this.next,c.currentTime)+step
  }
}
