import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'

test('las poses tienen siluetas distintas, ancla para el fuego y margen de corte', async()=>{
  assert.ok(existsSync('tools/ignis.mjs'),'falta la fuente de poses')
  const {build} = await import('../tools/ignis.mjs')
  const sheets=build()
  for (const key of ['idle','walk','run','rise','double','fall','land','dash','air','cut','back','heavy','charge','blaze','cast','hurt','death','flame']){
    const frames=sheets[key]
    assert.ok(frames?.length>=2,key)
    const visible=new Set()
    for(const {pixels,head,width,height} of frames) {
      visible.add(Buffer.from(pixels).toString('base64'))
      const at=(x,y)=>pixels[(y*width+x)*4+3]
      assert.ok(pixels.some(v=>v>0))
      if(key!=='flame') {
        assert.ok(at(...head)>0,key)
        for(let x=0;x<width;x++) assert.ok(!at(x,0) && !at(x,height-1),key)
        for(let y=0;y<height;y++) assert.ok(!at(0,y) && !at(width-1,y),key)
      }
    }
    assert.equal(visible.size,frames.length,key)
  }
})

test('los apoyos alternan y el ataque de remate extiende la silueta hacia delante', async()=>{
  assert.ok(existsSync('tools/ignis.mjs'))
  const {build,OX,OY} = await import('../tools/ignis.mjs')
  const s=build()
  for(const k of ['walk','run']) {
    assert.ok(s[k].some(f=>f.pixels.slice(f.width*OY*4).some(v=>v>0)),k)
    assert.ok(new Set(s[k].map(f=>f.head[1])).size>=3,k)
  }
  assert.ok(s.heavy.some(f=>f.hand[0]>OX+10))
  assert.ok(s.idle.every(f=>f.hand[0]<OX))
})

test('el manto y la corona de la forma solar cambian el contorno y no invaden el suelo en derrota',async()=>{
  const {build,OY}=await import('../tools/ignis.mjs')
  const base=build(), solar=build(2)
  const blocks=s=>s.pixels.reduce((n,v,i)=>n+Number(i%4===3 && v===255),0)
  assert.ok(blocks(solar.idle[0])>blocks(base.idle[0])+90)
  for(const frame of base.death) assert.ok(!frame.pixels.slice((OY+3)*frame.width*4).some(v=>v))
})
