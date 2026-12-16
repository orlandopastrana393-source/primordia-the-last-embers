import { STEP, clamp, tick, heroBox } from './motion.mjs'

export const MOVES = {
  cut:   {duration:.245, start:.084, end:.17, damage:19, reach:68},
  back:  {duration:.265, start:.090, end:.19, damage:23, reach:73},
  heavy: {duration:.395, start:.135, end:.25, damage:38, reach:89},
  air:   {duration:.285, start:.065, end:.20, damage:23, reach:79},
  upper: {duration:.310, start:.075, end:.20, damage:26, reach:116},
  dive:  {duration:.360, start:.050, end:.26, damage:34, reach:74},
  spin:  {duration:.430, start:.090, end:.32, damage:34, reach:93, cost:24},
  counter: {duration:.320, start:.058, end:.19, damage:52, reach:106},
  ultimate:{duration:.660, start:.195, end:.20, damage:96, reach:252},
  blaze: {duration:.410, start:.115, end:.26, damage:49, reach:100},
  cast:  {duration:.290, start:.095, end:.12, damage:0, reach:0},
}
const combo=['cut','back','heavy']

export function damageEnemy(g,e,damage,dir) {
  if(e.hp<=0 || e.guard>0) return
  const p=g.hero
  const amount = Math.round(damage * (p.stage===3 ? 1.72 : p.stage===2 ? 1.1 : 1))
  e.hp=Math.max(0,e.hp-amount)
  e.flash=.108
  e.x=clamp(e.x+dir*(e.elite?2:11),e.left,e.right)
  if(!e.elite && !e.wind) e.stagger=.16
  p.mana=Math.min(100,p.mana+6)
  if(!p.form) p.power=Math.min(100,p.power+Math.ceil(amount*.52))
  g.freeze=amount>=35?.052:.028
  g.emit('impact',{x:e.x,y:e.y-e.h*.52,amount,dir})
  if(e.hp) return
  g.progress.slain.push(e.id)
  p.mana=Math.min(100,p.mana+15)
  g.emit('defeat',{x:e.x,y:e.y-e.h*.5,elite:e.elite,name:e.name})
  if(e.elite) {
    g.shots=g.shots.filter(s=>s.friendly)
    g.emit('notice',{text:e.boss?'El faro espera tu llama': 'La campana del agua está libre'})
    p.hp=Math.min(p.maxHp,p.hp+25)
    g.freeze=.105
  }
  g.emit('save')
}

function begin(g,move) {
  const p=g.hero
  p.attack={move,t:0,hit:new Set(),fired:false,...MOVES[move]}
  p.queue=0
  p.crouch=false
  if(move==='dive') p.vy=625
  if(move==='ultimate') p.inv=Math.max(p.inv,MOVES.ultimate.duration)
  if(move!=='cast') g.emit('slash',{move,dir:p.face})
}

function fire(g,move) {
  const p=g.hero
  if(['upper','dive','spin','counter','ultimate'].includes(move)) {
    g.emit(move,{move,dir:p.face})
  }
  if(move==='cast') {
    let best=440, target
    for(const e of g.enemies) {
      const d=Math.hypot(e.x-p.x,e.y-e.h*.5-p.y+24)
      if(d<best && e.hp>0 && (g.manualAim ? (e.x-p.x)*p.face>0 : true)) {
        best=d
        target=e
      }
    }
    if(target) p.face=Math.sign(target.x-p.x)||p.face
    const a=target ? Math.atan2(target.y-target.h*.5-p.y+24,target.x-p.x) : p.face>0?0:Math.PI
    for(const offset of p.form?[-.16,0,.16]:[0]) {
      g.shots.push({x:p.x+12*p.face,y:p.y-24,vx:Math.cos(a+offset)*580,
        vy:Math.sin(a+offset)*580,kind:'bolt',r:9,friendly:true,life:1.15,damage:35})
    }
    g.emit('cast')
  }
  if(move==='blaze' || (move==='heavy' && p.form)) {
    g.shots.push({x:p.x+20*p.face,y:p.y-27,vx:p.face*470,vy:0,kind:'wave',
      r:26,friendly:true,life:.84,damage:32,hit:new Set()})
    g.emit('wave')
  }
}

function inReach(p,a,e) {
  const dx=(e.x-p.x)*p.face, dy=e.y-e.h*.5-(p.y-24)
  const w=e.w*.44, h=e.h*.48
  switch(a.move) {
    case 'upper': return Math.abs(dx)<w+40 && dy>=-a.reach-h && dy<h+10
    case 'dive': return Math.abs(dx)<w+32 && dy<=a.reach+h && dy>-h-10
    case 'spin':
    case 'ultimate':
      return Math.hypot(Math.max(0,Math.abs(dx)-w),Math.max(0,Math.abs(dy)-h))<=a.reach
    default: return dx>=-w-8 && dx<=a.reach+w && Math.abs(dy)<h+(a.move==='air'?50:35)
  }
}

function revert(g) {
  const p=g.hero
  p.transform=p.form=0
  p.stage=g.progress.bells.includes('agua')?2:1
  p.revert=.30
  g.emit('revert',{stage:p.stage})
}

export function actions(g,input,pressed) {
  const p=g.hero
  for(const key of ['comboTime','queue','spellCool','transform','revert','counter']) p[key]=tick(p[key])
  p.mana=Math.min(100,p.mana+STEP*5)
  if(p.form && p.attack?.move!=='ultimate') {
    p.form=tick(p.form)
    if(!p.form) revert(g)
  }
  p.stage=p.form?3:g.progress.bells.includes('agua')?2:1
  const disabled=p.stun || p.dash || p.slide || p.ledge || !p.hp
  const counter=p.counter && pressed.attack && !p.attack
  p.block=!!(input.block && !disabled && !p.attack && !counter)
  p.parry=p.block ? (pressed.block?.16:tick(p.parry)) : 0
  if(disabled || p.block) {
    p.charging=p.queue=0
    return
  }
  if(pressed.heal && p.vials && p.hp<p.maxHp) {
    p.hp=Math.min(p.maxHp,p.hp+46)
    p.vials--
    g.emit('heal')
  }
  if(pressed.form && !p.form && g.progress.bells.includes('aire')) {
    if(p.power>=100) {
      p.form=9
      p.stage=3
      p.transform=.4
      p.revert=0
      p.inv=1
      p.power=0
      p.mana=100
      g.emit('form')
      g.emit('transform',{stage:3})
    } else g.emit('notice',{text:'Golpea para llenar el círculo solar'})
  }
  if(counter) {
    p.counter=p.charging=0
    begin(g,'counter')
  } else if(pressed.ultimate && !p.attack) {
    if(p.form) {
      p.charging=0
      begin(g,'ultimate')
    } else g.emit('notice',{text:'Activa la forma solar para usar la definitiva'})
  } else if(!p.attack && (pressed.spin || pressed.magic && !p.spellCool)) {
    const cost=pressed.spin?MOVES.spin.cost:g.progress.relic?19:32
    if(p.mana>=cost) {
      p.mana-=cost
      if(!pressed.spin) p.spellCool=.4
      p.charging=0
      begin(g,pressed.spin?'spin':'cast')
    } else g.emit('notice',{text:'Falta esencia · Ataca para recuperarla'})
  }
  if(pressed.attack && !counter) {
    p.queue=.2
    p.queuedMove=input.up?'upper':input.down && !p.ground?'dive':null
  }
  if(input.attack && !counter && !p.queuedMove) {
    const before=p.charging
    p.charging+=STEP
    if(before<.56 && p.charging>=.56) g.emit('charged')
  } else {
    if(p.charging>=.56) begin(g,'blaze')
    p.charging=0
  }
  if(!p.attack && p.queue) {
    if(p.queuedMove==='upper' || p.queuedMove==='dive' && !p.ground) begin(g,p.queuedMove)
    else if(p.ground) {
      if(!p.comboTime) p.combo=0
      begin(g,combo[p.combo])
      p.combo=(p.combo+1)%3
      p.comboTime=.56
    } else begin(g,'air')
  }
  const a=p.attack
  if(!a) return
  a.t+=STEP
  if(a.t>=a.start && !a.fired) {
    a.fired=true
    fire(g,a.move)
  }
  if(a.t>=a.start && a.t<=a.end && a.damage) {
    for(const e of g.enemies) {
      if(a.hit.has(e.id) || e.hp<=0) continue
      if(inReach(p,a,e)) {
        a.hit.add(e.id)
        damageEnemy(g,e,a.damage,Math.sign(e.x-p.x)||p.face)
      }
    }
    if(a.move==='ultimate') revert(g)
  }
  if(a.t>=a.duration) p.attack=null
}

export function advanceShots(g) {
  const p=g.hero
  const box=heroBox(p)
  for(const s of g.shots) {
    s.life-=STEP
    if(s.life<=0) continue
    if(s.delay>0) {
      s.delay-=STEP
      if(s.delay<=0) g.emit('erupt',{x:s.x,y:s.y})
      continue
    }
    s.x+=s.vx*STEP
    s.y+=s.vy*STEP
    if(s.friendly) {
      for(const e of g.enemies) {
        if(!e.hp || s.hit?.has(e.id)) continue
        if(Math.abs(e.x-s.x)>e.w*.44+s.r || Math.abs(e.y-e.h*.5-s.y)>e.h*.49+s.r) continue
        damageEnemy(g,e,s.damage,Math.sign(s.vx))
        if(s.hit) s.hit.add(e.id)
        else {s.life=0; break}
      }
    } else if(Math.abs(s.x-p.x)<s.r+box.w/2 &&
        Math.abs(s.y-box.y-box.h/2)<box.h/2+(s.kind==='pillar'?50:s.r)) {
      g.hurt(s.damage, Math.sign(s.vx)||Math.sign(p.x-s.x)||1)
      if(s.kind!=='pillar') s.life=0
    }
  }
  g.shots=g.shots.filter(s=>s.life>0 && s.x>0 && s.x<g.room.width && s.y<500)
}
