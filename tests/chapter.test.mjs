import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, STEP } from '../brasas/src/game.mjs'

test('Ignis puede atravesar las seis salas y encender el faro usando solo los controles',()=>{
  const g=new Game()
  const where=()=>[g.progress.room,Math.round(g.hero.x),Math.round(g.hero.y),g.status].join(' ')
  function hold(seconds,input={}) {
    for(let i=0;i<Math.round(seconds/STEP);i++) g.step(input)
  }
  function until(done,input={}) {
    for(let i=0;i<20/STEP && g.status==='playing';i++) {
      if(done(g.hero)) return
      g.step(typeof input==='function'?input():input)
    }
    assert.fail(where())
  }
  function arrive(x) {
    const axis=Math.sign(x-g.hero.x)
    until(p=>(x-p.x)*axis<=12,{axis})
    hold(.18)
    until(p=>p.ground)
  }
  function use(x,kind,id) {
    if(x!=null) arrive(x)
    assert.equal(g.prompt()?.kind,kind,where())
    if(id) assert.equal(g.prompt().id,id,where())
    g.step({interact:true})
    g.step()
  }
  function doubleJump(axis) {
    hold(.33,{jump:true,axis})
    hold(.05,{axis})
    hold(.36,{jump:true,axis})
  }
  function cross(edge,twice=false) {
    until(p=>p.x>=edge,{axis:1})
    assert.ok(g.hero.ground,where())
    if(twice) doubleJump(1)
    else hold(.33,{jump:true,axis:1})
    until(p=>p.ground || p.ledge,{axis:1})
    if(g.hero.ledge) hold(.3,{up:true})
  }
  function duel() {
    const foe=g.enemies.find(e=>e.elite)
    assert.ok(foe,where())
    until(()=>!foe.hp,()=>{
      const p=g.hero, dx=foe.x-p.x
      const axis=Math.abs(dx)>79 || p.face*dx<0 ? Math.sign(dx) : 0
      return {axis,attack:Math.abs(dx)<100 && !p.attack,heal:p.hp<58 && !p.stun,
        form:foe.boss && p.power===100 && Math.abs(dx)<150}
    })
    hold(.55)
  }

  cross(823)
  cross(1330)
  use(1920,'door','nave')
  use(305,'npc','nara')
  use(450,'fire')
  use(720,'door','cripta')
  cross(480)
  cross(843)
  use(1040,'fire')
  duel()
  use(1695,'bell','agua')
  use(1780,'door','retorno')

  doubleJump(0)
  until(p=>p.ground)
  cross(799)
  cross(1051)
  use(1325,'door','jardin')
  // El desvío al osario exige saltar desde la primera plataforma del jardín.
  arrive(280)
  hold(.8,{jump:true})
  hold(.05)
  doubleJump(-1)
  use(112,'door','osario')
  use(860,'relic','perla')
  use(60,'door','jardin')
  for(const edge of [464,801,1165,1495]) cross(edge,true)
  use(1915,'bell','aire')
  use(2045,'door','retorno')

  arrive(720)
  doubleJump(0)
  until(p=>p.ground)
  use(null,'door','cima')
  duel()
  use(915,'end')
  assert.equal(g.status,'finished')
  assert.deepEqual(g.progress.visited,['puente','nave','cripta','jardin','osario','cima'])
  assert.ok(g.progress.relic && g.progress.finished && g.progress.deaths===0)
  assert.ok(new Game(g.progress).progress.finished)
})
