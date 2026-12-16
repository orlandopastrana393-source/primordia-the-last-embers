import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'

test('al reasignar un botón ocupado se intercambian las teclas sin perder acciones',async()=>{
  assert.ok(existsSync('brasas/src/controls.mjs'))
  const {DEFAULTS,assign,preferences}=await import('../brasas/src/controls.mjs')
  const a=preferences(null)
  assign(a.bindings,'attack','Space')
  assert.equal(a.bindings.jump,'KeyF')
  assert.equal(a.bindings.attack,'Space')
  assert.equal(DEFAULTS.attack,'KeyF')
  assert.equal(assign(a.bindings,'attack','Escape'),false)
  assert.equal(a.bindings.attack,'Space')
})
test('cargar ajustes incompletos mantiene los controles utilizables',async()=>{
  assert.ok(existsSync('brasas/src/controls.mjs'))
  const {preferences}=await import('../brasas/src/controls.mjs')
  const opts=preferences({bindings:{attack:'<b>',jump:'Space'},volume:-4,scale:100,opacity:0})
  assert.equal(opts.bindings.attack,'KeyF')
  assert.equal(opts.bindings.jump,'Space')
  assert.ok(opts.scale<=1.4 && opts.opacity>=.3 && opts.volume>=0)
})

test('mandos y tacto cubren combate y se conserva el perfil al recargar',async()=>{
  const {preferences,readPad}=await import('../brasas/src/controls.mjs')
  const o=preferences({quality:'ultra',ambient:.28,offset:15})
  assert.equal(o.quality,'ultra')
  assert.equal(o.offset,15)
  assert.equal(o.ambient,.28)
  const sample=readPad({axes:[.7,-.9],buttons:[{pressed:true}]})
  assert.ok(sample.up && sample.axis>.5 && sample.jump)
})
