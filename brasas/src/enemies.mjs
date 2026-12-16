import { STEP, tick, clamp, approach, heroBox } from './motion.mjs'

export const SPECIES={
  salamandra:{name:'Salamandra de hollín',hp:48,w:77,h:36},
  polilla:{name:'Polilla de ámbar',hp:40,w:64,h:46,flight:true},
  ascua:{name:'Fuego fatuo',hp:52,w:54,h:48,flight:true},
  custodio:{name:'Custodio del agua',hp:210,w:108,h:85,elite:true},
  vigia:{name:'El Vigía del silencio',hp:640,w:125,h:124,elite:true,boss:true},
}

export function spawnEnemy(spawn,id) {
  const stats=SPECIES[spawn.type]
  return {...spawn,...stats,id,maxHp:stats.hp,t:0,origin:spawn.y,flash:0,stagger:0,
    move:'',face:-1,wind:0,cd:stats.boss?1.14:.82,cycle:0,rush:0,phase:1,guard:0,active:false}
}

function warn(g,e,move,wind) {
  e.wind=e.duration=wind
  e.move=move
  e.face=Math.sign(g.hero.x-e.x)||e.face
  e.target=g.hero.x
  e.aim=g.hero.y-24
  g.emit('warning',{id:e.id,x:e.x,y:e.y-e.h,move,dir:e.face,duration:wind,target:e.target,aim:e.aim})
}

function bolt(g,e,angle,speed,kind='coal') {
  g.shots.push({kind,x:e.x,y:e.y-e.h*.48,vx:speed*Math.cos(angle),
    vy:speed*Math.sin(angle),life:3.6,r:e.elite?9:7,damage:e.elite?16:10})
}

function release(g,e) {
  const a=Math.atan2(e.aim-e.y+e.h*.48,e.target-e.x)
  const hard=e.phase>1
  switch(e.move) {
    case 'charge':
      e.rush=e.elite?.58:.32
      break
    case 'fan': {
      const n=!e.elite?1:hard?3:2
      for(let i=-n;i<=n;i++) bolt(g,e,a+i*.24,hard?248:210,'echo')
      break
    }
    case 'pillars':
      for(let i=-2;i<=2;i++){
        const x=e.target+i*(hard?102:124)
        if(x<18 || x>g.room.width-18) continue
        const delay=.63+.085*Math.abs(i)
        g.shots.push({x,y:e.origin-50,vx:0,vy:0,r:19,damage:19,kind:'pillar',delay,life:delay+.26})
      }
      break
    case 'sweep':
      for(const dir of [-1,1]) {
        g.shots.push({x:e.x,y:e.origin-15,vx:dir*287,vy:0,r:15,damage:18,life:3,kind:'ground'})
      }
      break
    default: bolt(g,e,a,195)
  }
  g.emit('launch',{id:e.id,x:e.x,y:e.y-e.h*.5,move:e.move,dir:e.face})
  e.cd=e.elite?(hard?.95:1.27):e.type==='salamandra'?1.42:1.88
}

function guardian(g,e,dx) {
  if(e.guard) return
  e.face=Math.sign(dx)||e.face
  e.x=approach(e.x,clamp(g.hero.x-e.face*75,e.left,e.right),STEP*(e.phase===1?56:87))
  if(e.cd) return
  const plan=e.boss ?
    (e.phase===1 ? ['fan','sweep','charge','pillars'] : ['pillars','charge','sweep','fan','pillars','fan']) :
    ['sweep','charge','fan']
  const move=plan[e.cycle++%plan.length]
  warn(g,e,move,move==='charge'?.69:.61)
}

export function updateEnemies(g) {
  const p=g.hero
  for(const e of g.enemies) {
    if(!e.hp) continue
    const dx=p.x-e.x, dist=Math.abs(dx)
    e.t+=STEP
    e.flash=tick(e.flash)
    e.stagger=tick(e.stagger)
    e.guard=tick(e.guard)
    if(e.elite && e.hp<e.maxHp*.5 && e.phase===1) {
      e.phase=2
      e.guard=.64
      e.cd=.72
      e.cycle=e.rush=e.wind=e.stagger=0
      g.emit('phase',{id:e.id,x:e.x,y:e.y-e.h*.5})
    }
    if(e.stagger) continue
    if(e.wind>0) {
      e.wind=tick(e.wind)
      if(!e.wind) release(g,e)
      continue
    }
    if(e.rush>0) {
      e.rush=tick(e.rush)
      const speed=e.elite?545:363
      e.x=clamp(e.x+e.face*speed*STEP,e.left,e.right)
      const box=heroBox(p)
      if(Math.abs(p.x-e.x)<e.w*.4+box.w/2 && p.y>e.y-e.h*.72 && box.y<e.y) {
        if(g.hurt(e.elite?20:12,e.face)==='parry') {
          e.rush=0
          e.stagger=.42
        }
      }
      if(e.x===e.left || e.x===e.right) e.rush=0
      continue
    }
    if(e.flight) e.y=e.origin+Math.sin(2.4*e.t)*14
    if(!e.active) {
      if(dist<(e.boss?565:e.elite?260:315) || e.hp<e.maxHp) e.active=true
      else {
        e.x=clamp(e.x+e.face*STEP*30,e.left,e.right)
        if(e.x===e.left || e.x===e.right) e.face*=-1
        continue
      }
    }
    e.cd=tick(e.cd)
    if(e.elite) { guardian(g,e,dx); continue }
    if(dist>440) {e.active=false; e.cd=.7; continue}
    e.face=Math.sign(dx)||e.face
    if(e.flight) {
      const distance=e.type==='polilla'?142:87
      const goal=clamp(p.x-e.face*distance,e.left,e.right)
      e.x=approach(e.x,goal,STEP*65)
      e.origin=approach(e.origin,clamp(p.y-78,95,310),STEP*47)
      if(!e.cd) {
        if(e.type==='ascua' && e.cycle++%2===0) warn(g,e,'fan',.82)
        else warn(g,e,'shot',.67)
      }
    } else {
      if(dist>63) e.x=approach(e.x,clamp(p.x,e.left,e.right),STEP*76)
      if(!e.cd) warn(g,e,dist<128 && Math.abs(p.y-e.y)<48?'charge':'shot',.56)
    }
  }
}
