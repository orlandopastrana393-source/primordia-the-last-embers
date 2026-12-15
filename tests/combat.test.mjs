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
