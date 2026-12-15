import { STEP, clamp, tick } from './motion.mjs'

export const MOVES = {
  cut:   {duration:.245, start:.084, end:.17, damage:19, reach:68},
  back:  {duration:.265, start:.090, end:.19, damage:23, reach:73},
  heavy: {duration:.395, start:.135, end:.25, damage:38, reach:89},
  air:   {duration:.285, start:.065, end:.20, damage:23, reach:79},
  blaze: {duration:.410, start:.115, end:.26, damage:49, reach:100},
  cast:  {duration:.290, start:.095, end:.12, damage:0, reach:0},
}
const combo=['cut','back','heavy']

export function damageEnemy(g,e,damage,dir) {
  if(e.hp<=0 || e.guard>0) return
  const p=g.hero
  const amount = Math.round(damage * (p.form>0 ? 1.72 : g.progress.bells.length ? 1.1 : 1))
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
  if(move!=='cast') g.emit('slash',{move})
}

function fire(g,move) {
  const p=g.hero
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

export function actions(g,input,pressed) {
  const p=g.hero
  p.comboTime=tick(p.comboTime)
  p.queue=tick(p.queue)
  p.spellCool=tick(p.spellCool)
  p.mana=Math.min(100,p.mana+STEP*5)
  p.form=tick(p.form)
  if(p.stun || p.dash || !p.hp) return
  if(pressed.heal && p.vials && p.hp<p.maxHp) {
    p.hp=Math.min(p.maxHp,p.hp+46)
    p.vials--
    g.emit('heal')
  }
  if(pressed.form && !p.form && g.progress.bells.includes('aire')) {
    if(p.power>=100) {
      p.form=9
      p.inv=1
      p.power=0
      p.mana=100
      g.emit('form')
    } else g.emit('notice',{text:'Golpea para llenar el círculo solar'})
  }
  if(pressed.magic && !p.spellCool && !p.attack) {
    const cost=g.progress.relic?19:32
    if(p.mana>=cost) {
      p.mana-=cost
      p.spellCool=.4
      p.charging=0
      begin(g,'cast')
    } else g.emit('notice',{text:'Falta esencia · Ataca para recuperarla'})
  }
  if(pressed.attack) p.queue=.2
  if(input.attack) {
    const before=p.charging
    p.charging+=STEP
    if(before<.56 && p.charging>=.56) g.emit('charged')
  } else {
    if(p.charging>=.56) begin(g,'blaze')
    p.charging=0
  }
  if(!p.attack && p.queue) {
    if(p.ground) {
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
      const dx=(e.x-p.x)*p.face
      const dy=e.y-e.h*.5-(p.y-24)
      if(dx>=-e.w*.45-8 && dx<=a.reach+e.w*.44 && Math.abs(dy)<e.h*.48+(a.move==='air'?50:35)) {
        a.hit.add(e.id)
        damageEnemy(g,e,a.damage,p.face)
      }
    }
  }
  if(a.t>=a.duration) p.attack=null
}

export function advanceShots(g) {
  const p=g.hero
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
    } else if(Math.abs(s.x-p.x)<s.r+10 && Math.abs(s.y-p.y+23)<(s.kind==='pillar'?69:s.r+18)) {
      g.hurt(s.damage, Math.sign(s.vx)||Math.sign(p.x-s.x)||1)
      if(s.kind!=='pillar') s.life=0
    }
  }
  g.shots=g.shots.filter(s=>s.life>0 && s.x>0 && s.x<g.room.width && s.y<500)
}
