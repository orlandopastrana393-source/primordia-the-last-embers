// Biblioteca original provisional para Las campanas sumergidas.
// La simulación escribe en la reserva. Las dos pasadas de dibujo solo la leen.
import { glow, random } from './assets.mjs'
import { poseFor } from './actors.mjs'
import { atlas } from '../art/poses.mjs'

const TAU=2*Math.PI
const ink='#200e29'
const unit=t=>Math.max(0,Math.min(1,t))
const ease=t=>t*(2-t)
const factor=(v,fallback=1,min=.25)=>Number.isFinite(v)?Math.max(min,Math.min(3,v)):fallback

export const PALETTES={
  ember: ['#d73219','#ff9327','#fff4c7'],
  solar: ['#db5719','#ffc637','#fffde4'],
  tide:  ['#1362bc','#42e2f3','#e7fffe'],
  violet:['#5825a3','#c69aff','#fff2ff'],
  danger:['#ab083e','#ff4662','#fff0cf'],
  mist:  ['#493551','#b28379','#ffe0b6'],
}
const {ember,solar,tide,violet,danger}=PALETTES

function recipe(label,description,palette,rate=0) {
  return {label,description,continuous:rate>0,rate,params:{scale:1,amount:1,speed:1,life:1,spin:1,palette}}
}
export const CATALOG={
  rotor:recipe('Ondas rotatorias','Tres crestas se abren en espiral. Invierte el giro para cambiar su sentido.','ember',3),
  orbit:recipe('Órbita de Iria','Fragmentos con cola cruzan delante y detrás de un foco común.','tide',9),
  embers:recipe('Brasas al viento','Ascuas de distinto peso ascienden y oscilan con el calor.','ember',20),
  burst:recipe('Impacto','Un destello breve lanza astillas que vuelven a caer.','ember'),
  blades:recipe('Media luna','Los filos de luz se separan y dejan una segunda estela fina.','solar'),
  ripple:recipe('Eco de campana','Anillos rasantes se expanden sobre la superficie.','tide'),
  heal:recipe('Agua viva','Gotas luminosas ascienden en dos corrientes.','tide'),
  dash:recipe('Impulso','Trazos afilados se estiran a espaldas de Ignis.','ember'),
  dust:recipe('Polvo de piedra','Los apoyos desprenden motas que describen pequeñas parábolas.','mist'),
  parry:recipe('Parada perfecta','Una estrella marca el contacto y abre un abanico de chispas.','tide'),
  transform:recipe('Corona solar','Una doble espiral levanta fragmentos de luz desde el suelo.','solar'),
}

const budgets={low:56,normal:120,high:200,ultra:320}
const density={low:.65,normal:1,high:1.25,ultra:1.5}
export class VFX {
  constructor() {
    this.pool=[]
    this.emitters=new Set()
    this.clear()
    this.configure({quality:'normal',reduced:false})
  }

  clear() {
    this.count=0
    this.trail=0
    this.emitters.clear()
    this.random=random(756)
  }

  configure({quality=this.quality,reduced=this.reduced}={}) {
    if(!Object.hasOwn(budgets,quality)) quality='normal'
    if(quality!==this.quality || reduced!==this.reduced) {
      this.level=0
      this.samples=0
    }
    this.quality=quality
    this.reduced=!!reduced
    this.#limits()
  }

  #limits() {
    const ratio=[1,.72,.5][this.level]*(this.reduced?.42:1)
    this.budget=Math.round(budgets[this.quality]*ratio)
    this.density=density[this.quality]*ratio
    this.count=Math.min(this.count,this.budget)
  }

  // Dos segundos lentos para recortar, cinco estables para recuperar un nivel.
  adapt(fps) {
    if(!Number.isFinite(fps) || fps<=0) return
    if(fps<46) this.samples=Math.min(0,this.samples)-1
    else if(fps>=56) this.samples=Math.max(0,this.samples)+1
    else this.samples=0
    if(this.samples<=-2 || this.samples>=5) {
      this.level=Math.max(0,Math.min(2,this.level+(this.samples<0?1:-1)))
      this.samples=0
      this.#limits()
    }
  }

  emit(id,x,y,options={}) {
    if(!Object.hasOwn(CATALOG,id) || !Number.isFinite(x) || !Number.isFinite(y)) return null
    const recipe=CATALOG[id]
    if(recipe.continuous && this.emitters.size>=24) return null
    const e={id,x,y,rate:recipe.rate,carry:0,dir:options.dir<0?-1:1,
      scale:factor(options.scale),amount:factor(options.amount),speed:factor(options.speed),
      life:factor(options.life),spin:factor(options.spin,1,-3),
      colors:PALETTES[Object.hasOwn(PALETTES,options.palette)?options.palette:recipe.params.palette]}
    if(recipe.continuous) this.emitters.add(e)
    this.#release(e,true)
    return e
  }

  stop(emitter) {
    return this.emitters.delete(emitter)
  }

  #particle(e,kind,seconds,angle=0) {
    // Las posiciones iniciales se conservan para calcular la curva a cualquier edad.
    const i=this.count++
    const p=this.pool[i]??={}
    p.kind=kind
    p.colors=e.colors
    p.x=e.x
    p.y=e.y
    p.angle=angle
    p.scale=e.scale
    p.speed=e.speed
    p.spin=e.spin
    p.age=0
    p.life=seconds*e.life
    p.variant=this.random()
    p.front=kind!=='dash' && kind!=='rotor' && kind!=='dust' && kind!=='ripple'
    p.vx=p.vy=p.gravity=0
    return p
  }

  #release(e,initial) {
    const rnd=this.random
    const add=(kind,life,angle)=>this.#particle(e,kind,life,angle)
    const amount=n=>Math.min(this.budget-this.count,Math.max(1,Math.round(n*e.amount*this.density)))
    if(this.count>=this.budget) return
    switch(e.id) {
      case 'rotor':
        add('rotor',1.15,rnd()*TAU)
        break
      case 'orbit':
      case 'embers':
        for(let i=0,n=initial?amount(e.id==='orbit'?5:9):1;i<n;i++) {
          const p=add(e.id,1.35+rnd()*.55,(i+rnd())*TAU/n)
          p.x+=e.id==='orbit'?0:(rnd()-.5)*36*e.scale
          p.vy=-35-rnd()*32
          p.front=p.variant>.6
        }
        break
      case 'blades':
      case 'ripple':
        for(let i=0,n=amount(3);i<n;i++) {
          add(e.id,.41+.33*i/n,TAU*i/n)
        }
        break
      case 'heal':
      case 'transform':
        if(e.id==='transform') {
          for(let i=0,n=amount(2);i<n;i++) add('rotor',.55+i/n*.3,Math.PI*i/n)
        }
        for(let i=0,n=amount(e.id==='heal'?12:23);i<n;i++) {
          const p=add('heal',.58+rnd()*.48,TAU*i/n)
          p.y+=e.scale*(rnd()*12+12)
          p.vy=-55-rnd()*45
        }
        break
      case 'dash':
      case 'dust':
        for(let i=0,n=amount(10);i<n;i++) {
          const dash=e.id==='dash'
          const p=add(e.id,.17+rnd()*.16,TAU*rnd())
          p.vx=dash?-e.dir*(72+rnd()*130):Math.cos(p.angle)*(46+rnd()*74)
          p.vy=dash?12*(rnd()-.5):-16-rnd()*66
          p.gravity=dash?0:320
          p.y+=dash?(rnd()-.5)*25*e.scale:-1
        }
        break
      case 'parry':
      case 'burst': {
        const guard=e.id==='parry'
        add('star',guard?.28:.15,.2)
        for(let i=0,n=amount(guard?12:16);i<n;i++) {
          const a=guard?(e.dir<0?Math.PI:0)+2.75*(rnd()-.5):TAU*(i+rnd())/n
          const p=add('spark',.18+rnd()*.31,a)
          const speed=84+rnd()*162
          p.vx=Math.cos(a)*speed
          p.vy=Math.sin(a)*speed-35
          p.gravity=365
        }
      }
    }
  }

  update(dt,g={}) {
    if(!Number.isFinite(dt) || dt<=0) return
    for(let i=this.count-1;i>=0;i--) {
      const p=this.pool[i]
      p.age+=dt
      if(p.age>=p.life) {
        // Borrado en tiempo constante. La última partícula ya avanzó en este paso.
        this.pool[i]=this.pool[--this.count]
        this.pool[this.count]=p
      }
    }
    for(const e of this.emitters) {
      e.carry+=dt*e.rate*e.amount*this.density
      const n=Math.floor(e.carry+1e-9)
      e.carry-=n
      for(let i=0;i<n && this.count<this.budget;i++) this.#release(e,false)
    }

    const h=g.hero
    if(!h || h.hp<=0) return
    const moving=h.dash>0 || h.slide>0
    const a=h.attack
    const active=a && a.move!=='cast' && a.t>=a.start && a.t<=a.end
    const rate=moving?65:active?48:h.form>0?13:0
    if(!rate) { this.trail=0; return }
    this.trail+=rate*dt*this.density
    const n=Math.floor(this.trail)
    this.trail-=n
    if(!n || this.count===this.budget) return
    const x=h.x,y=h.y,dir=h.face
    const e={x,y,scale:1,life:1,speed:1,spin:1,colors:h.form>0?solar:ember}
    if(active) {
      const {frame}=poseFor(g)
      e.x+=dir*(frame[6]-atlas.OX)
      e.y+=frame[7]-atlas.OY
    }
    for(let i=0;i<n && this.count<this.budget;i++) {
      const p=this.#particle(e,moving?'dash':'embers',moving?.19:active?.25:.56,this.random()*TAU)
      p.vy=-24-this.random()*38
      if(moving) {
        p.x-=dir*6
        p.y-=h.slide?2+9*this.random():8+22*this.random()
        p.vx=-dir*112
        p.vy*=.18
      } else if(!active) {
        p.x+=38*(this.random()-.5)
        p.y-=this.random()*42
        p.front=false
      }
    }
  }

  event(ev,g={}) {
    const h=g.hero
    const x=ev.x??h?.x,y=ev.y??h?.y,dir=ev.dir||h?.face||1
    const fire=h?.form>0?'solar':'ember'
    switch(ev.type) {
      case 'room':this.clear();break
      case 'step':this.emit('dust',x-6*dir,y,{amount:.25,scale:.46});break
      case 'jump':
      case 'land':this.emit('dust',x,y,{amount:.7,scale:.7});break
      case 'hardLand':
        this.emit('dust',x,y,{amount:1.5,scale:1.4})
        this.emit('ripple',x,y,{palette:'mist',scale:.8,amount:.33})
        break
      case 'double':this.emit('ripple',x,y,{scale:.68,amount:.65});break
      case 'slide':
      case 'brake':this.emit('dust',x-9*dir,y,{amount:.7});break
      case 'ledge':
      case 'climb':
      case 'wall':this.emit('dust',x+10*dir,y-(ev.type==='wall'?9:33),{amount:.4,scale:.6});break
      case 'wallJump':this.emit('dust',x-10*dir,y-4);break
      case 'dash':this.emit('dash',x,y-17,{palette:fire,dir});break
      case 'cast':this.emit('burst',x+15*dir,y-24,{scale:.52,amount:.45,palette:'tide'});break
      case 'charged':this.emit('burst',x-18*dir,y-14,{scale:.65,palette:'solar'});break
      case 'impact':this.emit('burst',x,y,{scale:ev.amount>=35?1.12:.76,palette:fire});break
      case 'parry':this.emit('parry',x,y,{dir});break
      case 'block':this.emit('parry',x,y,{dir,amount:.38,scale:.48,life:.72,palette:'mist'});break
      case 'guardBreak':this.emit('burst',x,y,{palette:'violet'});break
      case 'counter':this.emit('dash',x,y-23,{dir,palette:'tide'});break
      case 'ultimate':this.emit('blades',x,y-27,{scale:1.5,palette:'solar'});break
      case 'heal':
      case 'rest':this.emit('heal',x,y-17);break
      case 'pickup':this.emit('burst',x,y,{amount:.4,scale:.4,palette:'solar'});break
      case 'bell':this.emit('ripple',x,y,{scale:1.8,palette:ev.id==='agua'?'tide':'solar'});break
      case 'upgrade':
      case 'awaken':
      case 'transform':this.emit('transform',x,y-24,{palette:ev.type==='upgrade'?'tide':'solar'});break
      case 'form':this.emit('ripple',x,y,{palette:'solar'});break
      case 'revert':this.emit('heal',x,y-22,{palette:'ember',scale:.74,amount:.65,spin:-1});break
      case 'hurt':this.emit('burst',x,y-23,{palette:'danger',scale:.74});break
      case 'death':this.emit('heal',x,y-16,{palette:'ember',life:2});break
      case 'defeat':this.emit('burst',x,y,{palette:'violet',amount:ev.elite?2:1,scale:ev.elite?1.5:1});break
      case 'phase':this.emit('transform',x,y,{palette:'violet',scale:1.32});break
      case 'erupt':this.emit('burst',x,y+37,{palette:'danger',scale:.65,amount:.5});break
    }
  }

  draw(c,g={},time=g.time??0,front=false) {
    c.save()
    c.lineJoin='round'
    const clock=this.reduced?0:time
    if(!front && g.hero?.hp>0) drawAura(c,g.hero,clock)
    for(let i=0;i<this.count;i++) {
      const p=this.pool[i]
      if(p.kind!=='orbit' && p.front!==front) continue
      drawParticle(c,p,front,this.reduced)
    }
    if(front) {
      if(g.hero?.hp>0) drawHeroFX(c,g,time,this.reduced)
      // Estas señales se calculan siempre desde la simulación, incluso con la reserva llena.
      for(const e of g.enemies??[]) {
        if(e.hp>0 && (e.wind>0 || e.rush>0 || e.guard>0)) signal(c,e)
      }
      for(const s of g.shots??[]) drawShot(c,s,clock)
    }
    c.restore()
  }
}

function outline(c,color,width=1.5) {
  c.strokeStyle=ink
  c.lineWidth=width+2
  c.stroke()
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

function diamond(c,x,y,w,h,fill) {
  c.beginPath()
  c.moveTo(x-w,y)
  c.lineTo(x,y-h)
  c.lineTo(x+w,y)
  c.lineTo(x,y+h)
  c.closePath()
  c.fillStyle=fill
  c.fill()
}

// Cresta de radio r. Una curva interior estrecha la banda hacia los extremos.
function crescent(c,r,span,thickness,pal) {
  const cos=Math.cos(span),sin=Math.sin(span), k=r*Math.tan(span/4)*4/3
  const x=r*cos,y=-r*sin,d=r-thickness
  const grad=c.createLinearGradient(x,y,r,0)
  grad.addColorStop(0,pal[0]+'33')
  grad.addColorStop(.42,pal[0]+'cc')
  grad.addColorStop(.84,pal[1])
  grad.addColorStop(1,pal[2])
  c.beginPath()
  c.arc(0,0,r,-span,0)
  c.bezierCurveTo(d,-k,d*cos+k*sin,-d*sin+k*cos,x,y)
  c.fillStyle=grad
  c.fill()
  c.beginPath()
  c.arc(0,0,r,-span*.78,0)
  c.lineWidth=2.8
  c.strokeStyle=pal[0]
  c.stroke()
  c.lineWidth=1.2
  c.strokeStyle=pal[2]
  c.stroke()
  c.beginPath()
  c.arc(0,0,r+4,-span*.9,-span*.37)
  c.lineWidth=1
  c.strokeStyle=pal[1]
  c.stroke()
}

function drawParticle(c,p,front,reduced) {
  const u=p.age/p.life, left=1-u, v=p.variant
  const t=p.age*p.speed*(reduced?.55:1),spin=p.spin*(reduced?.22:1)
  const a=p.angle+spin*t*3
  if(p.kind==='orbit' && (Math.sin(a)>0)!==front) return
  const pal=p.colors
  c.save()
  c.globalAlpha*=(1-u*u)*(reduced?.77:1)
  c.translate(p.x,p.y)
  c.scale(p.scale,p.scale)
  switch(p.kind) {
    case 'rotor':
    case 'blades': {
      const wave=p.kind==='rotor'
      const r=(wave?12:26)+ease(u)*(wave?75:42)*p.speed
      c.rotate(a)
      if(spin<0) c.scale(1,-1)
      for(let i=0;i<(wave?3:1);i++) {
        crescent(c,r,wave?1.82:2.4,(wave?11:19)*(.48+.52*left),pal)
        if(wave) diamond(c,r,0,2.2,3.8,pal[2])
        c.rotate(TAU/3)
      }
      break
    }
    case 'orbit': {
      const r=(32+v*35)*(.72+.28*Math.sin(u*Math.PI))
      c.scale(1,.48)
      c.rotate(a)
      if(spin<0) c.scale(1,-1)
      c.beginPath()
      c.arc(0,0,r,-.72,0)
      c.strokeStyle=pal[0]
      c.lineWidth=3
      c.stroke()
      c.beginPath()
      c.arc(0,0,r,-.4,0)
      c.strokeStyle=pal[1]
      c.lineWidth=2
      c.stroke()
      diamond(c,r,0,3.6,10,pal[1])
      diamond(c,r,0,1.8,6,pal[2])
      break
    }
    case 'embers':
    case 'heal': {
      const heal=p.kind==='heal'
      const x=heal?Math.cos(a)*(11+v*13):Math.sin(a)*t*14
      const y=p.vy*t+(heal?Math.sin(a)*5:0)
      const w=(heal?2.3:1.5)*(.6+v)
      diamond(c,x,y,w,w*(heal?2.4:1.55),pal[1])
      if(v>.35) diamond(c,x,y,w*.65,w,pal[2])
      break
    }
    case 'star': {
      const r=left*25*p.speed
      c.rotate(a)
      if(!reduced) glow(c,0,0,r*2.1,pal[0],.65)
      diamond(c,0,0,r*.28,r,pal[1])
      diamond(c,0,0,r*1.5,r*.17,pal[2])
      diamond(c,0,0,r*.13,r*.9,pal[2])
      break
    }
    case 'ripple': {
      const r=9+ease(u)*56*p.speed
      c.beginPath()
      c.ellipse(0,0,r,r*.17,0,0,TAU)
      c.strokeStyle=pal[1]
      c.lineWidth=left*2+.4
      c.stroke()
      c.beginPath()
      c.ellipse(0,0,r,r*.17,0,a,a+1.7)
      c.strokeStyle=pal[2]
      c.lineWidth=2
      c.stroke()
      break
    }
    case 'dust':
    case 'dash':
    case 'spark': {
      const dust=p.kind==='dust', dash=p.kind==='dash'
      const x=p.vx*t*(1-.4*u)
      const y=p.vy*t+.5*p.gravity*t*t
      c.translate(x,dust?Math.min(y,0):y)
      c.rotate(dust?a:Math.atan2(p.vy+p.gravity*t,p.vx)+spin*t*.4)
      const r=dust?1.4+v*2:(dash?27:11)*(.42+v)*left
      diamond(c,0,0,r,dust?r*.7:.9+v,dust?pal[1]:pal[0])
      if(!dust) diamond(c,r*.4,0,.62*r,1,v>.46?pal[2]:pal[1])
      break
    }
  }
  c.restore()
}

function drawAura(c,h,t) {
  if(!h.form && h.stage<2 && h.charging<=.24) return
  c.save()
  c.translate(h.x,h.y-25)
  if(h.stage===2 || h.form) {
    const pal=h.form?solar:tide
    const n=h.form?8:3
    for(let i=0;i<n;i++) {
      const a=i*TAU/n+t*1.65
      diamond(c,Math.cos(a)*32,Math.sin(a)*13,1.5,3.5,pal[1])
    }
    if(h.form) {
      c.globalAlpha*=.62
      c.beginPath()
      c.arc(0,-4,36,.8*Math.PI,2.2*Math.PI)
      c.strokeStyle=solar[1]
      c.lineWidth=1
      c.stroke()
      for(let i=-3;i<=3;i++) {
        const a=i*.46
        diamond(c,39*Math.sin(a),-4-39*Math.cos(a),1.8,i?3:6,solar[2])
      }
    }
  }
  if(h.charging>.24) {
    const f=unit((h.charging-.24)/.32)
    c.translate(-22*h.face,11)
    glow(c,0,0,18+19*f,solar[0],.45+.3*f)
    c.beginPath()
    c.arc(0,0,17-6*f,-Math.PI/2,-Math.PI/2+TAU*f)
    outline(c,f<1?solar[1]:solar[2],2)
  }
  c.restore()
}

function drawHeroFX(c,g,time,reduced) {
  const h=g.hero
  if(!h.attack && !h.block && !h.counter) return
  c.save()
  c.translate(h.x,h.y-24)
  c.scale(h.face,1)
  if(h.block || h.counter) {
    const color=h.counter?solar[1]:h.parry?tide[2]:tide[1]
    if(h.block) {
      c.beginPath()
      c.moveTo(13,-23)
      c.lineTo(24,-16)
      c.lineTo(24,5)
      c.lineTo(13,19)
      c.fillStyle=tide[0]+'53'
      c.fill()
      outline(c,color,h.parry?2.5:1.4)
    }
    diamond(c,24,0,5,9,ink)
    diamond(c,24,0,3,6,color)
  }
  const a=h.attack
  if(a && a.move!=='cast' && a.t>=a.start-.016) {
    const {frame}=poseFor(g,time)
    const x=frame[6]-atlas.OX,y=frame[7]-atlas.OY+24
    const pal=a.move==='counter'?tide:h.form || a.move==='ultimate'?solar:ember
    const q=unit((a.t-a.start)/Math.max(.01,a.end-a.start))
    const finish=a.move==='ultimate'?.32:.072
    const fade=unit((a.end+finish-a.t)/finish)
    const r=a.reach
    c.globalAlpha*=fade*(reduced?.72:1)
    if(!reduced) glow(c,x,y,17,pal[1],.53)
    if(a.move==='spin' || a.move==='ultimate') {
      const ultimate=a.move==='ultimate'
      const radius=ultimate?r*(.32+.68*ease(unit((a.t-a.start)/.14))):r
      c.rotate(reduced?0:ultimate?12*a.t:TAU*q)
      for(let i=0;i<3;i++) {
        c.rotate(TAU/3)
        crescent(c,radius,1.98,ultimate?24:15,pal)
      }
    } else {
      // Orientación de la punta del dibujo real. La elipse respeta el alcance del golpe.
      const lift=a.move==='upper', drop=a.move==='dive'
      const reverse=lift || a.move==='back'
      const rx=lift?42:drop?35:r
      const ry=lift || drop?r:a.move==='air'?54:39
      let angle=Math.atan2(y/ry,x/rx)
      if(lift) angle=-.25-q*1.55
      if(drop) angle=.89+.95*q
      if(a.move==='blaze') angle=.9
      c.scale(rx/r,ry/r)
      c.rotate(angle+(reverse?-.18:.18))
      if(reverse) c.scale(1,-1)
      crescent(c,r,1.45+.88*q,a.move==='heavy'?24:17,pal)
    }
  }
  c.restore()
}

function arrow(c,x,y,size,color) {
  c.beginPath()
  c.moveTo(x-size,y-size)
  c.lineTo(x,y)
  c.lineTo(x-size,y+size)
  outline(c,color,1.8)
}

function track(c,x,y,dir,length,progress) {
  c.save()
  c.translate(x,y)
  c.scale(dir,1)
  c.beginPath()
  c.moveTo(0,0)
  c.lineTo(length,0)
  outline(c,danger[1],1.6)
  const at=length*(.3+.55*progress)
  arrow(c,at,0,5,danger[2])
  arrow(c,at+9,0,5,danger[2])
  c.restore()
}

function signal(c,e) {
  const x=e.x,y=e.y-e.h*.48
  if(e.guard>0) {
    c.beginPath()
    c.ellipse(x,y,e.w*.58,e.h*.54,0,0,TAU)
    c.fillStyle=violet[0]+'42'
    c.fill()
    outline(c,violet[1],2)
    diamond(c,x,y-e.h*.54,8,11,ink)
    diamond(c,x,y-e.h*.54,5,8,violet[2])
  }
  if(e.rush>0) {
    c.save()
    c.translate(x,y+e.h*.12)
    c.scale(e.face,1)
    for(let i=-1;i<=1;i++) diamond(c,-e.w*.53,i*10,38,1.8,danger[1])
    c.beginPath()
    c.ellipse(0,0,e.w*.46,e.h*.37,0,-1.11,1.11)
    outline(c,danger[1],3)
    arrow(c,e.w*.46+7,0,7,danger[2])
    c.restore()
  }
  if(!(e.wind>0)) return
  const q=unit(1-e.wind/(e.duration||e.wind))
  const high=e.y-e.h-18
  // Aviso con contorno propio y cuenta atrás. No depende de destellos ni solo del color.
  c.beginPath()
  c.arc(x,high,10,0,TAU)
  c.fillStyle=ink
  c.fill()
  c.beginPath()
  c.arc(x,high,10,-Math.PI/2,-Math.PI/2+TAU*q)
  outline(c,danger[1],2.5)
  diamond(c,x,high-2,2,5,danger[2])
  diamond(c,x,high+5,1.8,1.8,danger[2])
  if(e.move==='charge') {
    const stop=e.face>0?e.right:e.left
    const max=e.elite?316:116
    track(c,x,e.y-6,e.face,Math.min(max,Math.abs((stop??x+max)-x)),q)
  } else if(e.move==='sweep') {
    track(c,x,e.y-15,1,107,q)
    track(c,x,e.y-15,-1,107,q)
  } else if(e.move==='pillars') {
    for(let i=-2;i<=2;i++) {
      const at=e.target+i*(e.phase>1?102:124)
      diamond(c,at,e.origin-5,12,4,ink)
      diamond(c,at,e.origin-5,10,2,danger[1])
    }
  } else {
    const aim=Math.atan2(e.aim-y,e.target-x)
    const n=e.move==='fan'?e.phase>1?3:2:0
    const r=e.w*.38
    c.save()
    c.translate(x,y)
    c.rotate(aim-n*.24)
    for(let i=-n;i<=n;i++) {
      c.beginPath()
      c.moveTo(r,0)
      c.lineTo(r+8+q*18,0)
      outline(c,danger[1],2)
      diamond(c,r+10+q*18,0,5,2.1,danger[2])
      c.rotate(.24)
    }
    c.restore()
  }
}

// Los pilares ocupan 100 px de alto. El aviso conserva toda la anchura de colisión.
function pillar(c,s) {
  const r=s.r
  if(s.delay>0) {
    const q=unit(1-s.delay/.8)
    c.fillStyle=danger[0]+'42'
    c.fillRect(-r,-50,2*r,100)
    c.beginPath()
    c.moveTo(-r,-50)
    c.lineTo(-r,48)
    c.lineTo(r,48)
    c.lineTo(r,-50)
    outline(c,danger[1],1.8)
    c.save()
    c.rotate(-Math.PI/2)
    arrow(c,-37+62*q,0,8,danger[2])
    arrow(c,-23+62*q,0,8,danger[2])
    c.restore()
    return
  }
  const beam=c.createLinearGradient(-r,0,r,0)
  beam.addColorStop(0,danger[0]+'aa')
  beam.addColorStop(.25,danger[1])
  beam.addColorStop(.5,danger[2])
  beam.addColorStop(.75,danger[1])
  beam.addColorStop(1,danger[0]+'aa')
  c.beginPath()
  c.moveTo(-r,50)
  c.lineTo(-r,-42)
  c.lineTo(-r*.48,-30)
  c.lineTo(0,-50)
  c.lineTo(r*.48,-33)
  c.lineTo(r,-42)
  c.lineTo(r,50)
  c.closePath()
  c.fillStyle=beam
  c.fill()
  outline(c,danger[1])
}

function drawShot(c,s,time) {
  c.save()
  c.translate(s.x,s.y)
  if(s.kind==='pillar') pillar(c,s)
  else {
    const r=s.r
    const pal=s.friendly?s.kind==='wave'?solar:tide:danger
    c.rotate(Math.atan2(s.vy,s.vx))
    glow(c,0,0,r*2.7,pal[0],.58)
    if(s.kind==='wave') {
      c.translate(-r*.65,0)
      c.rotate(1.23)
      crescent(c,r,2.46,17,pal)
    } else {
      const tail=s.friendly?4.5:2.8
      diamond(c,-r*tail*.45,0,r*tail*.6,r*.57,pal[0]+'cf')
      diamond(c,-r*tail*.38,0,r*tail*.56,r*.24,pal[1])
      if(s.friendly) {
        diamond(c,0,0,r*1.42,r,ink)
        diamond(c,0,0,r*1.2,r*.78,pal[1])
        diamond(c,0,0,r*.88,r*.48,pal[2])
      } else {
        c.beginPath()
        c.arc(0,0,r,0,TAU)
        c.fillStyle=ink
        c.fill()
        outline(c,pal[1],2.4)
        if(s.kind==='ground') c.rotate(time*7)
        const sides=s.kind==='echo'?3:4
        for(let i=0;i<sides;i++) {
          diamond(c,r,0,r*.49,2.5,pal[1])
          c.rotate(TAU/sides)
        }
        diamond(c,0,0,r*.53,r*.7,pal[2])
      }
    }
  }
  c.restore()
}
