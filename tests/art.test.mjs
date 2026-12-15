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

test('la selección de dibujos prioriza estados de juego y conserva los apoyos con frecuencia de pantalla variable',async()=>{
  assert.ok(existsSync('brasas/src/actors.mjs'))
  const {poseFor}=await import('../brasas/src/actors.mjs')
  const {Game}=await import('../brasas/src/game.mjs')
  const g=new Game()
  const p=g.hero
  p.respawn=0
  assert.equal(poseFor(g,0).key,'idle')
  p.vx=200
  p.stride=48
  assert.equal(poseFor(g,0).key,'run')
  assert.equal(poseFor(g,0).index,4)
  assert.deepEqual(poseFor(g,1),poseFor(g,1.999))
  p.attack={move:'cut',duration:.245,t:.125}
  assert.equal(poseFor(g,4).key,'cut')
  assert.ok(poseFor(g,4).frame[6]>92)
  p.dash=.075
  assert.equal(poseFor(g,4).key,'dash')
  p.stun=.125
  assert.equal(poseFor(g,4).key,'hurt')
  p.hp=0
  p.death=2
  assert.equal(poseFor(g,4).key,'death')
  assert.equal(poseFor(g,4).index,3)
})

test('el reloj artístico separa acciones de una sola toma de ciclos continuos',async()=>{
  assert.ok(existsSync('brasas/src/actors.mjs'))
  const {heroClips,clipIndex}=await import('../brasas/src/actors.mjs')
  const {atlas}=await import('../brasas/art/poses.mjs')
  for(const [key,frames] of Object.entries(atlas.clips)) {
    const clip=heroClips[key]
    assert.equal(clip.count,frames.length,key)
    assert.ok(clip.duration>0)
    const visible=new Set()
    for(let i=0;i<120;i++) visible.add(clipIndex(clip,clip.duration*i/120))
    assert.equal(visible.size,frames.length,key)
  }
  assert.equal(clipIndex(heroClips.idle,heroClips.idle.duration),0)
  assert.equal(clipIndex(heroClips.cut,2),heroClips.cut.count-1)
})

test('los estados avanzados tienen ciclos dibujados y anclas válidas', async()=>{
  const {build}=await import('../tools/ignis.mjs')
  const a=build()
  for(const k of ['slide','crouch','ledge','wall','climb','brake','block','upper','dive','spin','counter','ultimate','transform','interact']) {
    assert.ok(a[k]?.length>=2,k)
    for(const f of a[k])assert.ok(f.tip[0]>0 && f.tip[0]<f.width && f.tip[1]>0 && f.tip[1]<f.height,k)
  }
})
test('cada habitante de Véspera tiene poses de contorno distinto',async()=>{
  assert.ok(existsSync('tools/beasts.mjs'))
  const {frames}=await import('../tools/beasts.mjs')
  for(const k of ['salamandra','polilla','ascua','custodio','nara']) {
    const unique=new Set(frames[k].map(f=>Buffer.from(f.pixels.filter((_,i)=>i%4===3)).toString('base64')))
    assert.ok(unique.size>=4,k)
  }
})
