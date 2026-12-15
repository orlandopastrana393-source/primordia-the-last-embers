import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../brasas/src/game.mjs'
import {Camera} from '../brasas/src/scene.mjs'

test('cámara anticipa y respeta límites de sala en ambos extremos',()=>{
  const g=new Game(),cam=new Camera(800,{})
  cam.reset(g)
  assert.equal(cam.x,0)
  g.hero.x=1020;g.hero.vx=220
  for(let i=0;i<120;i++)cam.update(g,1/60)
  assert.ok(cam.x>650 && cam.x<780)
  g.hero.x=2010
  for(let i=0;i<120;i++)cam.update(g,1/60)
  assert.ok(Math.abs(cam.x-1220)<1)
  cam.opts.reduced=true
  cam.kick(6)
  cam.update(g,.03)
  assert.equal(cam.zoom,1)
  assert.equal(cam.shake,0)
})
