import test from 'node:test'
import assert from 'node:assert/strict'
import { VFX, CATALOG, PALETTES } from '../brasas/src/vfx.mjs'
import { Game, STEP } from '../brasas/src/game.mjs'

// Registrar los trazos permite comprobar la separación de capas sin depender de un DOM.
function canvas() {
  const calls=[], states=[]
  const c={globalAlpha:1,globalCompositeOperation:'source-over',calls,
    save(){states.push([c.globalAlpha,c.globalCompositeOperation])},
    restore(){[c.globalAlpha,c.globalCompositeOperation]=states.pop()},
    createLinearGradient(){return {addColorStop(){}}},
    createRadialGradient(){return {addColorStop(){}}},
    verify(){
      assert.equal(states.length,0)
      assert.equal(c.globalAlpha,1)
      assert.equal(c.globalCompositeOperation,'source-over')
    },
  }
  for(const op of ['arc','ellipse','moveTo','lineTo','bezierCurveTo','quadraticCurveTo',
    'translate','scale','rotate','beginPath','closePath','fill','fillRect','stroke','drawImage']) {
    c[op]=(...args)=>{
      assert.ok(c.globalAlpha>=0 && c.globalAlpha<=1)
      assert.ok(args.every(n=>typeof n!=='number'||Number.isFinite(n)),op)
      calls.push([op,...args])
    }
  }
  return c
}
function render(fx,g={},time=.36) {
  const c=canvas()
  fx.draw(c,g,time,false)
  c.verify()
  fx.draw(c,g,time,true)
  c.verify()
  return c.calls
}
function advance(fx,n,g={}) {
  for(let i=0;i<n;i++) fx.update(STEP,g)
}

test('cada receta se ve, permite ajustar sus parámetros y se extingue al detenerla',t=>{
  globalThis.document={createElement:()=>({getContext:canvas})}
  t.after(()=>{delete globalThis.document})
  const fx=new VFX()
  assert.ok(CATALOG.rotor.continuous && CATALOG.orbit.continuous)
  for(const [id,recipe] of Object.entries(CATALOG)){
    assert.equal(PALETTES[recipe.params.palette].length,3)
    const e=fx.emit(id,140,96,{spin:-2,scale:.5,speed:1.5,life:2,amount:1.2,palette:'tide'})
    assert.ok(e,id)
    advance(fx,15)
    assert.ok(fx.count>0 && render(fx).some(([op])=>op==='fill'||op==='stroke'),id)
    fx.stop(e)
    advance(fx,1200)
    assert.equal(fx.count,0,id)
  }
})

test('la semilla se repite al limpiar y dibujar dos veces no avanza el reloj',()=>{
  const fx=new VFX()
  const run=()=>{
    fx.emit('rotor',22,45)
    fx.emit('orbit',22,45)
    advance(fx,90)
    return render(fx)
  }
  const first=run()
  assert.deepEqual(render(fx),first)
  fx.clear()
  advance(fx,60)
  assert.equal(fx.count,0)
  assert.deepEqual(run(),first)
  advance(fx,6)
  assert.notDeepEqual(render(fx),first)
})

test('la emisión respeta los cuatro límites, la adaptación y el movimiento reducido',()=>{
  const fx=new VFX()
  let prev=0
  for(const quality of ['low','normal','high','ultra']){
    fx.configure({quality,reduced:false})
    assert.ok(fx.budget>prev)
    prev=fx.budget
    for(let i=0;i<80;i++) fx.emit('burst',0,0,{amount:3})
    assert.equal(fx.count,fx.budget)
  }
  for(let i=0;i<6;i++) fx.adapt(24)
  assert.ok(fx.budget<prev && fx.count<=fx.budget)
  for(let i=0;i<30;i++) fx.adapt(60)
  assert.equal(fx.budget,prev)
  fx.configure({quality:'low',reduced:true})
  assert.ok(fx.count<=fx.budget && fx.budget<prev)
  fx.event({type:'room'})
  assert.equal(fx.count,0)
})

test('el combate conserva alcance, proyectiles y señales aunque se agoten las partículas',t=>{
  globalThis.document={createElement:()=>({getContext:canvas})}
  t.after(()=>{delete globalThis.document})
  const fx=new VFX(), g=new Game()
  g.enter('cima')
  const e=g.enemies[0]
  fx.configure({quality:'low',reduced:true})
  for(let i=0;i<20;i++) fx.emit('dust',0,0)
  assert.equal(fx.count,fx.budget)
  const idle=render(fx,g)
  for(const move of ['shot','fan','charge','sweep','pillars']) {
    Object.assign(e,{move,target:g.hero.x,aim:g.hero.y-24,wind:.45,duration:.63})
    assert.notDeepEqual(render(fx,g),idle,move)
  }
  e.wind=0
  e.guard=.35
  assert.notDeepEqual(render(fx,g),idle)
  e.guard=0
  e.rush=.22
  assert.notDeepEqual(render(fx,g),idle)
  e.rush=0
  for(const kind of ['bolt','wave','echo','coal','ground','pillar']) {
    g.shots=[{x:80,y:200,vx:-140,vy:2,r:9,life:.5,kind,friendly:['bolt','wave'].includes(kind)}]
    const active=render(fx,g)
    assert.notDeepEqual(active,idle,kind)
    if(kind==='pillar') {
      g.shots[0].delay=.4
      assert.notDeepEqual(render(fx,g),active)
    }
  }
  g.shots=[]
  for(const move of ['cut','back','heavy','air','blaze','upper','dive','spin','counter','ultimate']) {
    g.hero.attack={move,t:.14,start:.10,end:.19,duration:.29,reach:68}
    const state=structuredClone({...g})
    assert.notDeepEqual(render(fx,g),idle,move)
    assert.deepEqual({...g},state)
  }
})
