import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, STEP } from '../brasas/src/game.mjs'
function play(g,seconds,input={}) {
  for(let i=0; i<Math.round(seconds/STEP);i++) g.step(input)
}
function closeCombat(){
  const g=new Game()
  g.enter('cripta')
  g.enemies=g.enemies.filter(e=>e.type==='custodio')
  const e=g.enemies[0]
  g.hero.x=e.x-46
  return [g,e]
}

test('cada corte hace daño una sola vez y el tercero remata',()=>{
  const [g,e]=closeCombat()
  const hp=e.hp
  play(g,.08,{attack:true})
  assert.equal(e.hp,hp)
  play(g,.17)
  const first=hp-e.hp
  assert.ok(first>=15 && first<30)
  play(g,.12,{attack:true})
  play(g,.22)
  assert.ok(e.hp<hp-first)
  play(g,.13,{attack:true})
  play(g,.32)
  assert.deepEqual(g.events.filter(e=>e.type==='slash').map(e=>e.move),['cut','back','heavy'])
  assert.equal(g.events.filter(e=>e.type==='impact').length,3)
})
test('ataque desde el aire, carga sostenida y liberación a distancia',()=>{
  const g=new Game()
  play(g,.12,{jump:true})
  g.step({jump:true,attack:true})
  assert.equal(g.hero.attack?.move,'air')
  play(g,1)
  play(g,.8,{attack:true})
  assert.ok(g.hero.charging>.55)
  play(g,.2)
  assert.ok(g.shots.some(s=>s.kind==='wave' && s.friendly))
  assert.equal(g.hero.charging,0)
})
test('magia apunta a voladores, consume esencia y no se dispara sin ella',()=>{
  const g=new Game()
  g.enemies=g.enemies.filter(e=>e.type==='polilla')
  const e=g.enemies[0]
  g.hero.x=1000
  const hp=e.hp
  play(g,.06,{magic:true})
  play(g,.65)
  assert.ok(g.hero.mana<85 && e.hp < hp)
  g.hero.mana=0
  play(g,.2,{magic:true})
  assert.equal(g.events.filter(e=>e.type==='cast').length,1)
})
test('la curación tiene cargas y la forma suprema se agota',()=>{
  const g=new Game()
  g.step({heal:true,form:true})
  assert.equal(g.hero.vials,2)
  assert.equal(g.hero.form,0)
  g.hero.hp=30
  play(g,.1)
  g.step({heal:true})
  assert.ok(g.hero.hp>60 && g.hero.vials===1)
  g.progress.bells=['agua','aire']
  g.hero.power=100
  g.step({form:true})
  assert.ok(g.hero.form>5 && g.hero.power===0)
  play(g,11)
  assert.equal(g.hero.form,0)
})
test('el guardián avisa, cambia de fase y puede matar a Ignis',()=>{
  const g=new Game()
  g.enter('cima')
  const e=g.enemies[0]
  g.hero.x=410
  play(g,1.6)
  assert.ok(g.events.some(x=>x.type==='warning'))
  assert.equal(g.hero.hp,100)
  e.hp=90
  play(g,3)
  assert.ok(e.phase>1)
  play(g,60)
  assert.equal(g.status,'dead')
  assert.equal(g.progress.deaths,1)
  assert.equal(g.hero.hp,0)
})
test('un enemigo derrotado no vuelve al cargar el guardado',()=>{
  const [g,e]=closeCombat()
  e.hp=1
  e.phase=2
  play(g,.18,{attack:true})
  assert.ok(!g.enemies.includes(e))
  assert.ok(!new Game(g.progress).enemies.some(a=>a.id===e.id))
})

test('el Custodio bloquea el daño al entrar en su segunda fase y después es vulnerable',()=>{
  const [g,e]=closeCombat()
  e.hp=80
  play(g,.18,{attack:true})
  assert.equal(e.phase,2)
  assert.equal(e.hp,80)
  play(g,.55)
  play(g,.18,{attack:true})
  assert.ok(e.hp<80)
})

test('el ascendente alcanza a la polilla por encima y el picado golpea al caer',()=>{
  const g=new Game(), p=g.hero
  const moth=g.enemies.find(e=>e.type==='polilla')
  p.x=moth.x
  g.step({up:true,attack:true})
  assert.equal(p.attack?.move,'upper')
  play(g,.2)
  assert.ok(moth.hp<moth.maxHp)
  assert.equal(g.events.filter(e=>e.type==='upper').length,1)
  play(g,.3)
  const lizard=g.enemies.find(e=>e.type==='salamandra')
  Object.assign(p,{x:lizard.x,y:lizard.y-100,ground:null,vy:-140})
  g.step({down:true,attack:true})
  assert.equal(p.attack?.move,'dive')
  assert.ok(p.vy>400)
  play(g,.29)
  assert.ok(lizard.hp<lizard.maxHp && p.ground)
  assert.equal(g.events.filter(e=>e.type==='dive').length,1)
})

test('el giro exige esencia e impacta una vez a ambos lados',()=>{
  const g=new Game(), p=g.hero
  const targets=g.enemies.filter(e=>e.type==='salamandra')
  for(const [i,e] of targets.entries()) {
    Object.assign(e,{x:p.x+(i?68:-68),left:35,right:290})
  }
  p.mana=10
  g.step({spin:true})
  assert.ok(!p.attack)
  g.step({})
  p.mana=100
  g.step({spin:true})
  assert.equal(p.attack?.move,'spin')
  assert.equal(p.mana,76)
  play(g,.56,{spin:true})
  assert.ok(targets.every(e=>e.hp<e.maxHp))
  assert.equal(g.events.filter(e=>e.type==='spin').length,1)
  assert.equal(g.events.filter(e=>e.type==='impact').length,2)
})

test('una parada frontal permite un solo contraataque y la guardia tardía amortigua',()=>{
  const [g,e]=closeCombat()
  const p=g.hero
  g.step({block:true})
  assert.ok(p.block && p.parry>0)
  g.hurt(20,-1)
  assert.equal(p.hp,p.maxHp)
  assert.ok(p.counter>0)
  g.step({block:true,attack:true})
  assert.equal(p.attack?.move,'counter')
  assert.equal(p.counter,0)
  play(g,.48)
  assert.ok(e.maxHp-e.hp>40)
  assert.deepEqual(g.events.filter(e=>['parry','counter'].includes(e.type)).map(e=>e.type),['parry','counter'])
  play(g,.28,{block:true})
  g.hurt(20,-1)
  assert.ok(p.hp>80 && p.hp<100 && !p.counter)
  assert.ok(g.events.some(e=>e.type==='block'))
})

test('la guardia deja expuesta la espalda y el contraataque expira',()=>{
  const g=new Game(), p=g.hero
  g.step({block:true})
  g.hurt(20,1)
  assert.equal(p.hp,80)
  play(g,1.2)
  g.step({block:true})
  g.hurt(20,-1)
  assert.ok(p.counter)
  play(g,.8)
  g.step({attack:true})
  assert.equal(p.attack?.move,'cut')
})

test('agacharse permite esquivar un proyectil alto',()=>{
  for(const down of [true,false]) {
    const g=new Game(), p=g.hero
    g.shots.push({x:p.x+14,y:p.y-41,vx:-115,vy:0,kind:'coal',r:6,damage:10,life:.4})
    play(g,.24,{down})
    assert.equal(p.hp,down?100:90)
  }
})

test('la etapa del agua aumenta el daño y la forma solar se agota con la definitiva',()=>{
  const [g,e]=closeCombat()
  const p=g.hero
  assert.equal(p.stage,1)
  g.step({ultimate:true})
  assert.ok(!p.attack)
  g.step({})
  g.progress.bells=['agua']
  play(g,.15,{attack:true})
  assert.equal(p.stage,2)
  assert.ok(e.hp<e.maxHp-19)
  play(g,.35)
  g.progress.bells.push('aire')
  p.power=100
  g.step({form:true})
  assert.equal(p.stage,3)
  assert.ok(p.transform)
  g.step({ultimate:true})
  assert.equal(p.attack?.move,'ultimate')
  const hp=e.hp
  play(g,.42)
  assert.ok(hp-e.hp>100)
  assert.equal(p.form,0)
  assert.equal(p.stage,2)
  assert.ok(p.revert)
  assert.deepEqual(g.events.filter(e=>['transform','ultimate','revert'].includes(e.type)).map(e=>e.type),['transform','ultimate','revert'])
})

test('la parada interrumpe la carrera de la salamandra',()=>{
  const g=new Game(), e=g.enemies[0]
  g.hero.x=e.x-60
  play(g,1.33)
  assert.equal(e.move,'charge')
  assert.ok(e.wind>0)
  play(g,.2,{block:true})
  assert.ok(g.hero.counter>0 && !e.rush && e.stagger>0)
})

test('los voladores fijan su blanco al avisar y distinguen el abanico del tiro simple',()=>{
  const g=new Game()
  g.enter('osario')
  g.hero.x=410
  play(g,1)
  const warnings=g.events.filter(e=>e.type==='warning')
  assert.deepEqual(warnings.map(w=>w.move),['fan','shot'])
  assert.ok(warnings.every(w=>w.target===410 && w.duration>.5 && w.dir===-1))
  g.hero.x=790
  play(g,.7)
  assert.equal(g.shots.length,4)
  assert.ok(g.shots.every(s=>s.vx<0))
})

test('cambiar de fase cancela el ataque pendiente antes de la nueva señal',()=>{
  const [g,e]=closeCombat()
  play(g,1.15)
  assert.ok(e.wind>0)
  e.hp=99
  g.step()
  assert.ok(e.guard>0 && !e.wind && e.phase===2)
  play(g,.52)
  assert.equal(g.shots.length,0)
  assert.equal(g.events.filter(e=>e.type==='launch').length,0)
})
