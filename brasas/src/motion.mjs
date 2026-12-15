export const STEP = 1/120
export const clamp = (n,a,b) => Math.max(a,Math.min(n,b))
export const tick = n => Math.max(0,n-STEP)
export const approach = (v,target,d) => v + clamp(target-v,-d,d)

export function moveHero(g, input, pressed) {
  const p = g.hero
  const axis = clamp(input.axis||0,-1,1)
  for (const k of ['stun','inv','dash','cool','land','airSpin','buffer','drop']) p[k]=tick(p[k])
  if (p.ground) p.coyote=.105
  else p.coyote=tick(p.coyote)
  if (pressed.jump) p.buffer=.12
  if (!p.stun && !p.dash) {
    if(axis && !p.attack) p.face=Math.sign(axis)
    if(pressed.dash && !p.cool) {
      p.dash=.155
      p.cool=.64
      p.inv=Math.max(p.inv,.215)
      p.attack=null
      p.charging=0
      p.queue=0
      p.airSpin=0
      p.face=Math.sign(axis)||p.face
      g.emit('dash')
    } else if (p.buffer) {
      if (input.down && p.ground?.[3]) {
        p.drop=.16
        p.y+=3
        p.ground=null
        p.buffer=p.coyote=0
      } else if(p.coyote || (!p.extra && g.progress.bells.includes('agua'))) {
        const second = !p.coyote
        p.ground=null
        p.buffer=p.coyote=p.land=0
        p.vy=second?-466:-480
        p.extra=second
        p.airSpin=second?.26:0
        g.emit(second?'double':'jump')
      }
    }
  }
  if(p.dash) {
    p.vx=660*p.face
    p.vy=0
  } else {
    if(!p.stun) {
      p.vx=clamp(p.vx,-240,240)
      const speed = input.walk ? 98 : p.attack && p.ground ? 110 : p.charging>.28 ? 138 : 228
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
      const [left,right,y,thin]=f
      if (thin && p.drop || p.x<left-6 || p.x>right+6 || from>y+.001 || p.y<y) continue
      if(!ground && p.vy>150) {
        g.emit('land')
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
  if(p.ground && !p.dash && Math.abs(p.vx)>20) {
    const old=Math.floor(p.stride/48)
    p.stride+=Math.abs(p.vx)*STEP
    if(old!==Math.floor(p.stride/48)) g.emit('step')
  }
  if(p.y>506) {
    ;[p.x,p.y]=p.safe
    p.vx=p.vy=p.dash=p.inv=0
    g.hurt(12,0)
  }
}
