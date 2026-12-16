export const STEP = 1/120
export const clamp = (n,a,b) => Math.max(a,Math.min(n,b))
export const tick = n => Math.max(0,n-STEP)
export const approach = (v,target,d) => v + clamp(target-v,-d,d)

export function heroBox(p) {
  const h=p.slide ? 21 : p.crouch ? 26 : 46
  return {x:p.x-10,y:p.y-h,w:20,h}
}

function wallJump(g,side) {
  const p=g.hero
  p.buffer=p.coyote=p.wall=p.climb=0
  p.ledge=null
  p.face=-side
  p.vx=p.face*236
  p.vy=-476
  g.emit('wallJump',{dir:p.face})
}

function onLedge(g,input) {
  const p=g.hero
  const {floor,side}=p.ledge
  if(input.down) {
    p.ledge=null
    p.climb=p.buffer=0
    return false
  }
  if(p.buffer) {
    wallJump(g,side)
    return false
  }
  if(input.up && !p.climb) {
    p.climb=.24
    g.emit('climb',{dir:side})
  }
  if(p.climb) {
    p.climb=tick(p.climb)
    const t=1-p.climb/.24, edge=side>0?floor[0]:floor[1]
    p.y=floor[2]+34*Math.max(0,1-2*t)
    p.x=edge+side*(-10+26*Math.max(0,2*t-1))
    if(!p.climb) {
      p.ledge=null
      p.ground=floor
      p.extra=false
      p.safe=[p.x,p.y]
    }
  }
  return true
}

function collideSides(g,axis,input) {
  const p=g.hero, old=p.wall
  p.wall=0
  if(p.ground) return
  for(const floor of g.room.floor) {
    const [left,right,y,thin]=floor
    if(thin || p.y<=y) continue
    const side=p.x<left ? 1 : -1
    const edge=side>0 ? left : right
    if((edge-p.x)*side>10 || (edge-p.x)*side<0 || p.vx*side<0) continue
    p.x=edge-10*side
    p.vx=0
    if(axis*side<=0 || p.vy<0 || p.stun || p.dash || p.attack) return
    p.face=side
    p.coyote=p.airSpin=0
    if(!input.down && p.y-y<=34) {
      p.ledge={floor,side}
      p.y=y+34
      p.vy=0
      g.emit('ledge',{dir:side})
    } else {
      p.wall=side
      p.vy=Math.min(104,p.vy)
      if(old!==side) g.emit('wall',{dir:side})
    }
    return
  }
}

export function moveHero(g, input, pressed) {
  const p = g.hero
  const axis = clamp(input.axis||0,-1,1)
  for (const k of ['stun','inv','dash','cool','land','airSpin','buffer','drop',
    'brake','slide','hardLand','interaction']) p[k]=tick(p[k])
  if (p.ground) p.coyote=.105
  else p.coyote=tick(p.coyote)
  if (pressed.jump) p.buffer=.12
  if(p.ledge && onLedge(g,input)) return
  if (!p.stun && !p.dash) {
    if(axis && !p.attack && !p.slide && !p.wall) p.face=Math.sign(axis)
    if(pressed.dash && !p.cool) {
      const slide=input.down && p.ground
      if(slide) p.slide=.30
      else p.dash=.155
      p.cool=.64
      p.inv=Math.max(p.inv,.215)
      p.attack=null
      p.charging=0
      p.queue=0
      p.airSpin=0
      p.face=Math.sign(axis)||p.face
      g.emit(slide?'slide':'dash',{dir:p.face})
    } else if (p.buffer) {
      if(p.wall) wallJump(g,p.wall)
      else if (input.down && p.ground?.[3]) {
        p.drop=.16
        p.y+=3
        p.ground=null
        p.buffer=p.coyote=0
      } else if(p.coyote || (!p.extra && g.progress.bells.includes('agua'))) {
        const second = !p.coyote
        p.ground=null
        p.buffer=p.coyote=p.land=p.hardLand=p.slide=0
        p.vy=second?-466:-480
        p.extra=second
        p.airSpin=second?.26:0
        g.emit(second?'double':'jump')
      }
    }
  }
  p.crouch=!!(input.down && p.ground && !p.stun && !p.dash && !p.slide && !p.attack)
  if(p.dash) {
    p.vx=660*p.face
    p.vy=0
  } else {
    if(p.slide) p.vx=p.face*(240+800*p.slide)
    else if(!p.stun) {
      p.vx=clamp(p.vx,-240,240)
      if(p.ground && !p.brake && axis*p.vx < -140) {
        p.brake=.125
        g.emit('brake',{dir:Math.sign(p.vx)})
      }
      const speed = p.crouch ? 62 : input.walk ? 98 : p.attack && p.ground ? 110 : p.charging>.28 ? 138 : 228
      p.vx=approach(p.vx,axis*speed,(p.ground?2050:1340)*STEP)
    }
    if(!input.jump && p.vy < -220) p.vy=-220
    p.vy=Math.min(710,p.vy+1280*STEP)
  }
  p.x=clamp(p.x+p.vx*STEP,14,g.room.width-14)
  const from=p.y
  p.y+=p.vy*STEP
  const ground=p.ground
  p.ground=null
  if(p.vy>=0) {
    for (const f of g.room.floor) {
      const [left,right,y]=f
      if (p.x<left-6 || p.x>right+6 || from>y+.001 || p.y<y) continue
      if(!ground && p.vy>150) {
        if(p.vy>565) p.hardLand=.17
        g.emit(p.hardLand?'hardLand':'land',{y})
        p.land=.108
      }
      p.ground=f
      p.extra=false
      p.y=y
      p.vy=0
      if(p.x>left+14 && p.x<right-14 && !p.dash) p.safe=[p.x,p.y]
      break
    }
  }
  if(!p.ground) {
    p.slide=0
    p.crouch=false
  }
  collideSides(g,axis,input)
  if(p.ground && !p.dash && !p.slide && Math.abs(p.vx)>20) {
    const old=Math.floor(p.stride/48)
    p.stride+=Math.abs(p.vx)*STEP
    if(old!==Math.floor(p.stride/48)) g.emit('step')
  }
  if(p.y>506) {
    ;[p.x,p.y]=p.safe
    p.vx=p.vy=p.dash=p.wall=p.inv=0
    g.hurt(12,0)
  }
}
