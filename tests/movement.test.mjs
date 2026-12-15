import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, STEP } from '../brasas/src/game.mjs'

function run(g, seconds, input = {}) {
  for(let i = 0; i < Math.round(seconds / STEP); i++) g.step(input)
}

test('arranca en firme, corre, camina y frena sin patinar', () => {
  const g = new Game(), p = g.hero
  const start = p.x
  assert.ok(p.ground)
  run(g, .6, { axis:1 })
  assert.ok(p.x > start+100)
  const speed = p.vx
  run(g, .3, { axis:1, walk:true })
  assert.ok(p.vx > 50 && p.vx < speed*.65)
  const stop = p.x
  run(g, .2)
  assert.equal(p.vx, 0)
  assert.ok(p.x-stop < 10)
})

test('el salto responde al soltar y no se repite al mantener', () => {
  const g = new Game(), p = g.hero, y = p.y
  run(g, .33, {jump:true})
  assert.ok(p.y < y-78 && p.y > y-100)
  run(g, .55, {jump:true})
  assert.equal(p.y, y)
  run(g, .05)
  run(g, .05, {jump:true})
  run(g, .28)
  assert.ok(p.y > y-60)
})

test('salto anticipado al aterrizar y margen tras dejar la cornisa', () => {
  const g = new Game(), p = g.hero
  p.x = g.room.floor[0][1]-2
  run(g, .09, {axis:1})
  assert.ok(!p.ground)
  run(g, .04, {jump:true})
  assert.ok(p.vy < -300)
  p.x = 150
  while(p.vy < 0 || p.y < g.room.floor[0][2]-18) g.step({})
  run(g, .1, {jump:true})
  assert.ok(p.vy < -280)
})

test('la primera campana concede un único salto extra por vuelo', () => {
  const g = new Game(), p = g.hero
  run(g,.31,{jump:true})
  run(g,.03)
  g.step({jump:true})
  assert.ok(p.vy > -100)
  run(g,.6)
  g.progress.bells = ['agua']
  run(g,.31,{jump:true})
  run(g,.03)
  g.step({jump:true})
  assert.ok(p.vy < -350)
  run(g,.18)
  const vy = p.vy
  g.step({jump:true})
  assert.ok(p.vy > vy)
})

test('el impulso atraviesa sin recibir daño y tiene recuperación', () => {
  const g = new Game(), p = g.hero, x = p.x
  run(g, .08, {dash:true})
  g.hurt(24,1)
  assert.equal(p.hp, p.maxHp)
  run(g, .14)
  assert.ok(p.x-x >= 94 && p.x-x < 135)
  g.step({dash:true})
  assert.equal(p.dash,0)
  run(g,.6)
  g.step({axis:-1,dash:true})
  assert.ok(p.dash > 0 && p.face === -1)
})

test('caer al vacío devuelve a tierra sin encadenar caídas', () => {
  const g = new Game(), p = g.hero
  p.x = g.room.floor[0][1]+30
  p.y = 480
  run(g,.4)
  assert.ok(p.ground && p.hp < p.maxHp && p.hp > 0)
  const hp=p.hp
  run(g,1)
  assert.equal(p.hp,hp)
})
