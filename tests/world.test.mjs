import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,STEP} from '../brasas/src/game.mjs'

function stand(g,x,y) {
  Object.assign(g.hero,{x,y,ground:true,vx:0,vy:0})
  g.step({})
}
function use(g,kind,id) {
  const o = g.room.things.find(o=>o.kind===kind && (!id || o.id===id))
  assert.ok(o, kind+' en '+g.room.name)
  stand(g,o.x,o.y)
  assert.equal(g.prompt()?.kind,kind)
  g.step({interact:true})
  g.step({})
}
test('los dos ecos abren el campanario, el primero enseña el salto',()=>{
  const g = new Game()
  g.enter('nave')
  use(g,'door','cima')
  assert.equal(g.progress.room,'nave')
  use(g,'door','cripta')
  assert.equal(g.progress.room,'cripta')
  use(g,'bell','agua')
  assert.deepEqual(g.progress.bells,[])
  g.enemies = []
  use(g,'bell','agua')
  assert.deepEqual(g.progress.bells,['agua'])
  use(g,'door','nave')
  assert.equal(g.progress.room,'nave')
  use(g,'door','cima')
  assert.equal(g.progress.room,'nave')
  g.enter('jardin')
  use(g,'bell','aire')
  assert.equal(g.progress.bells.length,2)
  g.enter('nave')
  use(g,'door','cima')
  assert.equal(g.progress.room,'cima')
  assert.ok(g.enemies.some(e=>e.boss))
})

test('guardar junto al fuego, recoger una memoria y reanudar sin duplicarla',()=>{
  const g=new Game()
  g.hero.hp=10
  g.hero.vials=0
  use(g,'fire')
  assert.equal(g.hero.hp,g.hero.maxHp)
  assert.equal(g.hero.vials,2)
  const x=g.hero.x
  use(g,'memory')
  const resumed=new Game(JSON.parse(JSON.stringify(g.progress)))
  assert.equal(resumed.hero.x,x)
  assert.equal(resumed.progress.memories.length,1)
  const o=resumed.room.things.find(o=>o.kind==='memory')
  stand(resumed,o.x,o.y)
  assert.notEqual(resumed.prompt()?.kind,'memory')
})

test('rechaza datos corruptos y no guarda entradas en el vacío',()=>{
  for(const progress of [null,{}, {room:'constructor'}, {room:'cima',bells:['fake','fake']},
    {room:'puente',start: -200,memories:123}]){
    const g=new Game(progress)
    assert.equal(g.progress.room,'puente')
    assert.ok(Number.isFinite(g.hero.x) && g.hero.x>0)
    for(let i=0;i<1/STEP;i++)g.step({})
    assert.equal(g.hero.hp,g.hero.maxHp)
  }
})
