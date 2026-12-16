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
  assert.equal(g.hero.stage,2)
  assert.ok(g.hero.transform>0)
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

test('Nara responde a las campanas y a la perla recuperada',()=>{
  const g=new Game()
  g.enter('nave')
  const talk=()=>{
    use(g,'npc','nara')
    const {note}=g.events.findLast(e=>e.type==='story')
    assert.match(note[0],/Nara/)
    return note[1]
  }
  const start=talk()
  assert.match(start,/cripta/i)
  g.progress.bells.push('agua')
  assert.match(talk(),/jardín/i)
  g.progress.bells.push('aire')
  assert.match(talk(),/faro/i)
  g.progress.relic=true
  assert.match(talk(),/perla/i)
})

test('las mejoras del octavo y vigésimo hallazgos sobreviven a descansar y recargar',()=>{
  const g=new Game()
  for(const room of ['puente','nave','cripta']) {
    g.enter(room)
    for(const ember of [...g.embers]) {
      stand(g,ember.x,ember.y+24)
      const n=g.progress.taken.length
      const capacity=n<8?2:n<20?3:4
      assert.equal(g.hero.maxVials,capacity)
      assert.equal(g.hero.vials,capacity)
    }
  }
  assert.equal(g.events.filter(e=>e.type==='upgrade').length,2)
  g.hero.vials=0
  use(g,'fire')
  assert.ok(g.hero.interaction>0)
  for(let i=0;i<.4/STEP;i++) g.step()
  assert.equal(g.hero.interaction,0)
  assert.equal(g.hero.vials,4)
  const again=new Game(JSON.parse(JSON.stringify(g.progress)))
  assert.equal(again.hero.maxVials,4)
  assert.equal(again.hero.vials,4)
  assert.equal(again.embers.length,0)
})

test('al cruzar un arco se mantiene la forma solar hasta que expira',()=>{
  const g=new Game()
  g.progress.bells=['agua','aire']
  g.hero.power=100
  g.step({form:true})
  use(g,'door','nave')
  assert.equal(g.hero.stage,3)
  assert.ok(g.hero.form>8 && g.hero.form<9)
  for(let i=0;i<10/STEP;i++)g.step()
  assert.equal(g.hero.stage,2)
  assert.equal(g.events.filter(e=>e.type==='revert').length,1)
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
