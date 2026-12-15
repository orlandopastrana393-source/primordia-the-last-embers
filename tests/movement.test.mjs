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

test('la silueta baja al agacharse y al deslizarse sin perder el apoyo', async()=>{
  const motion=await import('../brasas/src/motion.mjs')
  const g=new Game(), p=g.hero
  const y=p.y
  run(g,.08,{down:true})
  assert.equal(p.crouch,true)
  const low=motion.heroBox(p)
  assert.equal(low.y+low.h,y)
  run(g,.08)
  assert.equal(p.crouch,false)
  assert.ok(motion.heroBox(p).h>low.h+8)
  const x=p.x
  run(g,.15,{down:true,dash:true})
  assert.ok(p.slide>0 && !p.dash)
  assert.equal(p.y,y)
  assert.ok(p.x-x>48)
  assert.ok(motion.heroBox(p).h<=low.h)
  run(g,.1,{jump:true})
  assert.equal(p.slide,0)
  assert.ok(p.y<y-25)
  assert.equal(g.events.filter(e=>e.type==='slide').length,1)
})

test('girarse frena una sola vez y el impulso no puede repetirse deslizándose',()=>{
  const g=new Game(), p=g.hero
  run(g,.2,{axis:1})
  run(g,.05,{axis:-1})
  assert.ok(p.brake>0)
  run(g,.2,{axis:-1})
  assert.equal(p.face,-1)
  assert.ok(p.vx<-100)
  assert.equal(g.events.filter(e=>e.type==='brake').length,1)
  run(g,.2,{dash:true})
  run(g,.025)
  run(g,.1,{down:true,dash:true})
  assert.equal(p.slide,0)
})

test('al agarrarse se puede trepar y volver a saltar desde la cornisa',()=>{
  const g=new Game(), p=g.hero
  Object.assign(p,{x:928,y:365,ground:null,vx:228,vy:180})
  run(g,.05,{axis:1})
  assert.ok(p.ledge && !p.ground)
  assert.ok(p.x<946 && p.y>354)
  run(g,.15)
  assert.ok(p.ledge)
  run(g,.08,{up:true})
  assert.ok(p.climb>0)
  run(g,.21)
  assert.ok(!p.ledge && p.ground)
  assert.ok(p.x>946 && p.y===354)
  g.step({jump:true})
  assert.ok(p.vy<-300)
})

test('soltar la cornisa permite descender, saltar de pared y volver a tierra',()=>{
  const g=new Game(),p=g.hero
  Object.assign(p,{x:926,y:370,ground:null,vx:228,vy:110})
  run(g,.07,{axis:1})
  assert.ok(p.ledge)
  run(g,.04,{down:true})
  assert.equal(p.ledge,null)
  run(g,.2,{axis:1})
  assert.equal(p.wall,1)
  assert.ok(p.vy>0 && p.vy<=106)
  g.step({jump:true})
  assert.ok(p.vx<-170 && p.vy<-400)
  run(g,.78,{axis:-1,jump:true})
  assert.ok(p.ground && p.x<860)
})

test('un aterrizaje largo emite un único impacto y no bloquea el salto',()=>{
  const g=new Game(),p=g.hero
  Object.assign(p,{y:170,vy:220,ground:null})
  run(g,.42)
  assert.ok(p.ground)
  assert.ok(p.hardLand>0)
  assert.equal(g.events.filter(e=>e.type==='hardLand').length,1)
  run(g,.05,{jump:true})
  assert.ok(p.vy<-300 && !p.hardLand)
})

test('el descenso atraviesa solo el soporte fino actual',()=>{
  const g=new Game()
  g.enter('nave')
  const p=g.hero
  Object.assign(p,{x:720,y:211,ground:g.room.floor[4]})
  run(g,.45,{down:true,jump:true})
  assert.equal(p.y,288)
  assert.ok(p.ground)
  run(g,.08)
  run(g,.45,{down:true,jump:true})
  assert.equal(p.y,360)
})

test('la otra orilla también sujeta al héroe y permite impulsarse en sentido contrario',()=>{
  const g=new Game(), p=g.hero
  Object.assign(p,{x:880,y:367,ground:null,vx:-228,vy:100})
  run(g,.1,{axis:-1})
  assert.ok(p.ledge)
  assert.equal(p.face,-1)
  g.step({jump:true})
  assert.ok(!p.ledge && p.vx>170 && p.vy<-400)
  assert.equal(g.events.filter(e=>e.type==='wallJump').length,1)
})

test('un golpe suelta la cornisa y cancela la escalada',()=>{
  const g=new Game(), p=g.hero
  Object.assign(p,{x:928,y:365,ground:null,vx:228,vy:180})
  run(g,.05,{axis:1})
  run(g,.05,{up:true})
  assert.ok(p.climb>0)
  const x=p.x
  g.hurt(10,-1)
  run(g,.08)
  assert.ok(p.stun && !p.ledge && !p.climb && p.x<x)
})
