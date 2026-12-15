import {images, surface, random, glow, shade, prop} from './assets.mjs'
import {clamp} from './motion.mjs'

export class Camera {
  constructor(width,opts) { this.width=width; this.opts=opts }
  reset(g) {
    this.lead=0
    this.x=clamp(g.hero.x-this.width/2,0,g.room.width-this.width)
    this.zoom=1
    this.shake=this.pulse=this.clock=0
  }
  kick(n) { if(!this.opts.reduced) this.shake=Math.max(n,this.shake) }
  update(g,dt) {
    this.clock+=dt
    const p=g.hero, simple=this.opts.reduced
    const boss=g.enemies.find(e=>e.boss && e.active)
    const lead=simple?0:clamp(p.vx*.34,-88,88)
    this.lead+=(lead-this.lead)*(1-Math.exp(-dt*4))
    if(boss && !this.seen) { this.seen=true; this.pulse=1.5 }
    this.shake=simple?0:Math.max(0,this.shake-dt*21)
    this.pulse=Math.max(0,this.pulse-dt)
    this.zoom=simple?1:1+.057*Math.sin(this.pulse*Math.PI/1.5)
    const aim=boss ? p.x+clamp((boss.x-p.x)*.44,-208,208) : p.x+this.lead
    const target=clamp(aim-this.width/2,0,g.room.width-this.width)
    this.x+=(target-this.x)*(1-Math.exp(-dt*8))
  }
  apply(c) {
    const dx=this.shake*Math.sin(this.clock*172),dy=this.shake*Math.cos(this.clock*151)*.6
    c.translate(Math.round(-this.x*this.zoom+this.width*.5*(1-this.zoom)+dx),Math.round(225*(1-this.zoom)+dy))
    c.scale(this.zoom,this.zoom)
  }
}

// The distant landscape, ruins and playable surfaces each have their own depth.
function masonry(c,[l,r,y,thin],rand) {
  const w=r-l
  if(!thin) {
    const parts=Math.max(1,Math.round(w/545)),unit=w/parts
    for(let i=0;i<parts;i++) {
      c.drawImage(images.puente,0,0,2172,724,l+i*unit-2,y-60,unit+4,181)
    }
    for(const x of [l,r-21]) {
      c.fillStyle='#19162c'
      c.fillRect(x,y+8,21,450-y)
      for(let j=0;j<10;j++){
        c.fillStyle=j%2?'#34314d':'#24213c'
        c.fillRect(x+2,y+10+j*12,17,10)
        c.fillStyle='#676186'
        c.fillRect(x+2,y+10+j*12,16,1)
      }
    }
  }else {
    // Shallow arches signal that Ignis can pass through from below.
    c.drawImage(images.puente,560,223,1040,335,l,y-3,w,Math.min(47,w*.29))
    c.fillStyle='#191224'
    c.fillRect(l,y+4,w,4)
    for(const x of [l+8,r-8]){
      c.drawImage(images.reliquias,1190,373,150,123,x-8,y+1,16,15)
      c.fillStyle='#a37557';c.fillRect(x-1,y+12,2,8)
      for(let i=0;i<5;i++) {
        c.fillStyle=['#470e31','#841234','#cb2f44'][i%3]
        c.fillRect(x-4+Math.floor(rand()*7),y+7+i*3,3,5)
      }
    }
  }
  for(let x=l;x<r;){
    const n=Math.min(16+Math.floor(rand()*19),r-x)
    c.fillStyle='#26233e';c.fillRect(x,y,n,4)
    c.fillStyle=rand()>.5?'#8787ac':'#716787';c.fillRect(x,y,n-1,2)
    c.fillStyle=thin?'#ffe1b4':'#dae0ff';c.fillRect(x,y,n-2,1)
    x+=n
  }
}

function buildRoom(g) {
  const {width:w,scene,lights,things,floor}=g.room
  const rand=random(w)
  const mid=surface(w,450), play=surface(w,450)
  const garden=g.progress.room==='jardin'
  if(scene!=='cima') {
    for(let x=-7;x<w;x+=garden?230:374) {
      const h=Math.round((garden?215:116)+rand()*98)
      mid.globalAlpha=.68
      prop(mid,scene==='vespera' && (x<30 || garden || rand()>.5)?'tree':'column',x,414,h,rand()>.5)
      mid.globalAlpha=.54
      prop(mid,'column',x+54,443,Math.round(125+rand()*88),true)
    }
    mid.globalAlpha=1
  }
  for(const [x,y] of lights) prop(play,'lamp',x,y,93)
  if(g.progress.room==='puente') prop(play,'column',5,354,247)
  if(garden) prop(play,'tree',1083,213,181)
  for(const o of things) {
    if(o.kind==='fire') prop(play,'fire',o.x,o.y,34)
    if(o.kind==='stone') {
      prop(play,'column',o.x,o.y,44)
      play.fillStyle='#ffe1a2'
      for(let i=0;i<3;i++) play.fillRect(o.x-5,o.y-19+i*3,9-i*2,1)
    }
    if(o.kind==='bell') prop(play,'bell',o.x,o.y,127)
    if(o.kind==='door' && o.id!=='retorno') prop(play,'door',o.x,o.y,o.id==='cripta'?78:o.id==='osario'?85:108)
  }
  const tufts=[]
  for(const f of floor) {
    const [l,r,y,thin]=f
    for(let j=0;j<(r-l)/50;j++){
      const x=Math.round(l+rand()*(r-l)), h=Math.round(rand()*10+5)
      for(let k=0;k<14;k++) {
        const b=x+Math.round(rand()*24-12),n=Math.floor(rand()*h)
        play.fillStyle=rand()>.5?'#311735':'#651537'
        play.fillRect(b,y-n,2,n)
        if(k%4===0) tufts.push([b,y-n,k,thin])
      }
    }
    masonry(play,f,rand)
  }
  return {mid:mid.canvas,play:play.canvas,tufts}
}

function diamond(c,x,y,r,color,active=true) {
  x=Math.round(x);y=Math.round(y)
  c.beginPath()
  c.moveTo(x,y-r*1.6);c.lineTo(x+r,y);c.lineTo(x,y+r*1.6);c.lineTo(x-r,y);c.closePath()
  c.fillStyle='#231638';c.fill()
  c.strokeStyle=color;c.stroke()
  if(active) {
    c.fillStyle=color;c.fillRect(x-1,y-r,2,r*2)
    c.fillRect(x-2,y-1,4,2)
    glow(c,x,y,r*4,color,.58)
  }
}
function shadeUnder(c,x,y,w,alpha=.55) {
  c.globalAlpha=alpha;c.fillStyle='#0a071a'
  c.beginPath();c.ellipse(x,y,w,3.2,0,0,Math.PI*2);c.fill()
  c.globalAlpha=1
}
function fire(c,x,y,t) {
  for(let i=0;i<7;i++){
    const h=Math.round(8+Math.sin(i*4+t*9)*6+Math.cos(i-3)*7)
    for(let j=0;j<h;j+=2){
      c.fillStyle=j<6?'#ffec82':j<12?'#ff8e18':'#fa541a'
      c.fillRect(x-11+i*3+Math.round(Math.sin(t*10+i+j*.2)*j*.2),y-j,Math.ceil(5-3*j/h),2)
    }
  }
  glow(c,x,y-6,46+Math.sin(t*11)*4,'#ff5917',.62)
}
const rand=random(711)
const dust=Array.from({length:124},()=>[rand(),rand(),rand(),rand()*6])
export class Scene {
  constructor(ctx,opts={}) {
    this.ctx=ctx
    this.opts=opts
    this.camera=new Camera(ctx.canvas.width,opts)
    this.light=1
    this.parallax=1
  }
  reset(g) {
    this.camera.seen=false
    this.camera.reset(g)
    this.layers=buildRoom(g)
    this.id=g.progress.room
    const w=this.ctx.canvas.width
    const back=surface(Math.max(1013,w+100),450)
    back.drawImage(images[g.room.scene],0,0,back.canvas.width,450)
    if(this.id==='osario') {
      back.fillStyle='#35154370';back.fillRect(0,0,back.canvas.width,450)
    }
    shade(back,0,0,back.canvas.width,450,true,[0,'#0906223d'],[.34,'#11163715'],[.7,'#10103368'],[1,'#0a0b22f9'])
    this.back=back.canvas
    this.fade=.38
  }
  update(g,dt) {
    this.camera.update(g,dt)
    this.fade=Math.max(0,this.fade-dt)
  }
  draw(g,time) {
    const c=this.ctx,cam=this.camera,w=c.canvas.width,t=this.opts.reduced?0:time
    if(this.id!==g.progress.room || w!==cam.width) {cam.width=w;this.reset(g)}
    const {scene,width}=g.room
    const advance=cam.x/Math.max(1,width-w)
    const dx=Math.round((this.back.width-w)*(.5+(advance-.5)*this.parallax*.85))
    c.drawImage(this.back,-dx,0)
    const midX=Math.round(cam.x*(1-.34*this.parallax))
    c.drawImage(this.layers.mid,-midX,0)
    if(this.opts.quality!=='low') {
      glow(c,w*.25+Math.sin(t*.19)*140,334,192,scene==='cripta'?'#2cdace':'#ba789e',.18)
      glow(c,w*.8+Math.cos(t*.33)*99,367,240,'#b9b3ff',.13)
    }
    if(this.opts.contrast) {c.fillStyle='#05031570';c.fillRect(0,0,w,450)}
    c.save()
    cam.apply(c)
    c.drawImage(this.layers.play,0,0)
    for(const [x,y,i,thin] of this.layers.tufts) {
      if(x<cam.x-10 || x>cam.x+w+10) continue
      c.fillStyle=scene==='cripta'?(i%3?'#309394':'#86eed1'):(i%3?'#bd2441':'#fa6964')
      c.fillRect(x+Math.round(Math.sin(2.4*t+x)*1.4),y,thin?3:4,2)
    }
    for(const [x,y] of g.room.lights) {
      if(x>cam.x-70 && x<cam.x+w+70) glow(c,x,y-71,57+Math.sin(t*5+x)*4,'#ff8530',.65*this.light)
    }
    for(const o of g.room.things) {
      const {x,y,kind,id}=o
      if(!g.visible(o) || x<cam.x-70 || x>cam.x+w+70) continue
      const bob=Math.sin(t*3+x)*3
      if(kind==='fire')fire(c,x,y-31,t)
      if(kind==='end') {prop(c,'fire',x,y,61);fire(c,x,y-56,t)}
      if(kind==='door') {
        const locked=id==='cima'&&g.progress.bells.length!==2 || id==='jardin'&&!g.progress.bells.includes('agua')
        if(id==='retorno') prop(c,'door',x,y,77)
        glow(c,x,y-26,28,locked?'#e84150':'#5eebef',.31)
        diamond(c,x,y-36+bob,5,locked?'#ff736a':'#c6ffff',!locked)
      }
      if(kind==='bell'){
        const lit=g.progress.bells.includes(id)
        glow(c,x,y-49,lit?69:25,lit?'#ffca5a':'#52d4fd',.62)
        if(!lit) diamond(c,x,y-99+bob,5,'#fff9ba')
      }
      if(kind==='stone' || kind==='npc') diamond(c,x,y-53+bob,3,'#ffe2aa')
      if(kind==='memory'||kind==='relic') {
        diamond(c,x,y-29+bob,7,'#89fff4')
        c.strokeStyle='#c9fbefb0';c.beginPath();c.arc(x,y-29+bob,14,t,t+4.9);c.stroke()
      }
    }
    for(const e of g.embers) if(e.x>cam.x-12&&e.x<cam.x+w+12) diamond(c,e.x,e.y+Math.sin(t*3+e.x)*3,4,'#ffc85c')
    const p=g.hero
    for(const actor of [p,...g.enemies]) {
      if(actor.x<cam.x-100 || actor.x>cam.x+w+100) continue
      const f=g.room.floor.filter(([l,r,y])=>actor.x>=l && actor.x<=r && y>=actor.y-1).sort((a,b)=>a[2]-b[2])[0]
      if(f) shadeUnder(c,actor.x,f[2],actor===p?20:actor.w*.46,.68*clamp(1-(f[2]-actor.y)/180,0,1))
    }
    glow(c,p.x-10*p.face,p.y-43,p.form?88:53,'#ff681d',this.light*(p.form?.64:.34))
    c.restore()
  }

  overlay(g,time) {
    const c=this.ctx,cam=this.camera,w=c.canvas.width,t=this.opts.reduced?0:time
    const rain=g.progress.room==='cripta'
    const low=this.opts.quality==='low'
    // Rippled reflections below the broken elevations in the flooded crypt.
    if(rain && !low){
      c.globalAlpha=.23
      for(let i=0;i<42;i+=2)c.drawImage(c.canvas,0,402-i,w,2,Math.round(3*Math.sin(t*4+i)),406+i,w,2)
      c.globalAlpha=1
    }
    const n=low?26:this.opts.quality==='ultra'?124:76
    for(let k=0;k<n;k++){
      const [a,b,s,h]=dust[k]
      const x=Math.round(((a*w-cam.x*(.4+s*.76)-t*(7+s*16))%w+w)%w)
      const y=Math.round((b*450+(rain?t*196:-(t*(9+19*s)))%450+450)%450)
      c.globalAlpha=(.52+Math.sin(h+2.4*t)*.35)*s
      c.fillStyle=rain?'#c2edff':g.progress.room==='jardin'?'#ff6675':'#ffce86'
      c.fillRect(x,y,rain?1:1+Math.round(s*2),rain?8:2)
    }
    c.globalAlpha=1
    shade(c,0,394,w,56,true,[0,'#08061900'],[1,'#07051af2'])
    shade(c,0,0,w,83,true,[0,'#0b081eaa'],[1,'#08061900'])
    if(!low) {
      for(let i=0;i<4;i++) {
        const x=((i*367-cam.x*1.18+2940)%1468)-80
        if(x>-170&&x<w+170)prop(c,'tree',x,525,120,i%2)
      }
    }
    if(this.fade>0) {
      c.fillStyle='rgba(13,8,28,'+this.fade*2.5+')'
      c.fillRect(0,0,w,450)
    }
  }
}
