// Pixel art source for Las campanas sumergidas. All silhouettes are built
// offline from the key drawings in poses.mjs. Runtime uses only atlas blits.
import { Sprite } from './pixels.mjs'
import { poses } from './poses.mjs'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const OX=64, OY=78
const W=128,H=104
const ink='100e20',shade='221930',steel='443047',lit='806075',silver='d9bac0',
  deep='43132b',maroon='861b35',red='d22d36',coral='ff6851',bronze='a5543c',
  gold='f09a51',ivory='fff4d9',hot='ffb32a',ember='ff5217', white='fffdef'

function mask(s,x,y,tilt) {
  const {p,l,dot}=s.pen(x,y)
  // Black under-mask, two horn guards and a flared jaw.
  p(ink,-10,-4,-10,-15,-5,-10,0,-10,6,-8,7,-14,10,-8,11,0,9,6,7,10,-3,8,-10,3)
  p(steel,6,-8,7,-12,9,-8,9,-4)
  l(silver,1,7,-11,8,-8)
  p(shade,-10,-6,-9,-12,-4,-6,-5,3,-9,1)
  p(silver,-9,-12,-6,-8,-2,-8,1,-9,6,-7,9,-4,10,0,8,6,7,8,0,6,-5,2,-6,-3)
  p(ivory,-6,-8,-2,-8,0,-9,5,-7,8,-4,10,0,8,6,7,7,2,4,-1,-2)
  p(white,-4,-8,0,-9,5,-7,8,-4,9,-1,7,-3,3,-5)
  l('b991a5',1,-9,-12,-8,-9,-6,-6,-3,-5)
  p(ink,-13,-8,-7,-5,-4,-5,-3,0,-8,-1,-11,-3)
  p(steel,-11,-6,-5,-4,-4,-1,-8,-2)
  l(bronze,1,-10,-5,-8,-3,-6,-3)
  dot(gold,-7,-3)
  l(bronze,1,-9,1,-5,4,-2,4,0,6,5,8)
  dot(gold,-7,2)
  l(ink,1,1,5,3,7)
  const eye=s.pen(x+1,y+tilt)
  eye.p(ink,-3,-4,1,-3,4,0,5,4,2,4,-1,3,-3,0)
  eye.p('942624',-1,-2,2,-1,3,1,3,3,0,2,-1,0)
  eye.p(hot,0,-1,1,-1,2,1,2,2,0,1)
  eye.l(white,1,1,0,1,1)
  eye.p(ink,7,-1,9,-4,9,0,7,3)
  eye.dot(hot,8,0)
  dot(white,6,-4)
}

const tails=[
  [-16,2,-28,9,-35,15,-31,14,-29,18,-23,15,-20,16,-12,9],
  [-16,0,-25,6,-36,6,-31,10,-34,14,-25,13,-20,15,-10,8],
  [-13,-2,-24,2,-37,1,-32,5,-39,9,-29,8,-24,12,-11,7],
  [-14,-4,-24,-1,-33,-3,-30,1,-38,4,-26,8,-21,7,-10,9],
  [-15,-3,-21,0,-33,-1,-29,4,-36,7,-29,7,-23,10,-12,6],
  [-16,1,-28,3,-36,11,-30,10,-34,16,-26,14,-22,15,-12,8],
  [-16,-2,-26,-6,-43,-6,-38,-2,-48,0,-33,3,-24,7,-14,5],
  [-17,-4,-31,-8,-46,-4,-38,-4,-49,3,-32,1,-25,6,-12,5],
  [-17,-1,-32,-4,-47,-1,-40,1,-50,7,-35,4,-29,6,-17,8],
  [-17,0,-27,-3,-44,-1,-38,1,-48,4,-30,3,-25,7,-15,6],
  [-16,-4,-23,-10,-32,-14,-28,-8,-36,-8,-26,-1,-22,3,-14,5],
  [-14,-5,-21,-13,-32,-17,-27,-12,-35,-13,-27,-4,-23,0,-15,4],
  [-15,-6,-23,-12,-34,-10,-29,-8,-39,-6,-28,-4,-24,1,-13,5],
]
function scarf(s,x,y,f) {
  const {p,l}=s.pen(x,y), a=tails[f]
  p(ink,0,-2,...a,1,4)
  p(deep,-2,-1,...a.slice(0,14),-12,6,-3,4)
  p(maroon,0,0,a[0],a[1],a[2],a[3],a[4]+2,a[5],a[6],a[7],a[2],a[3]+5,-12,5,-5,3)
  p(red,-4,0,a[0],a[1],a[2],a[3],a[4]+3,a[5],a[2],a[3]+2,a[0],a[1]+3)
  l(coral,1,-6,0,a[0],a[1],a[2],a[3])
}

function leg(s,x,y,kx,ky,bx,by,front) {
  const {l}=s.pen()
  const hi=front?lit:steel, low=front?steel:shade
  l(ink,7,x,y,kx,ky,bx,by-3)
  l(low,5,x,y,kx,ky,bx,by-3)
  l(hi,2,kx+1,ky,bx+1,by-4)
  const k=s.pen(kx,ky)
  k.p(ink,-3,-2,1,-4,4,-2,3,1,0,3,-3,1)
  k.p(hi,-2,-1,1,-3,3,-2,2,0,0,2)
  k.l(front?gold:bronze,1,0,2,3,-1)
  k.dot(front?silver:lit,1,-2)
  const boot=s.pen(bx,by)
  boot.p(ink,-4,0,-3,-4,2,-5,3,-3,6,-2,6,0)
  boot.p(low,-3,-1,-2,-4,1,-4,4,-2,4,-1)
  boot.l(hi,1,-2,-2,0,-3,4,-2)
  boot.dot(front?silver:lit,1,-3)
  boot.l(bronze,1,2,-4,3,-3)
}

function cuirass(s,x,y,hx,hy) {
  const {p,l}=s.pen()
  const cx=hx-2,cy=hy+10
  p(ink,cx-8,cy,cx+7,cy,x+6,y,x+9,y+6,x+2,y+3,x-5,y+6,x-12,y+7,x-7,y)
  p(steel,cx-7,cy,cx+5,cy,x+4,y,x-6,y)
  l(lit,2,cx-4,cy+2,x-3,y-2)
  p(shade,cx-5,cy+1,cx+7,cy,x+5,y+2,x-4,y-2)
  l(bronze,1,cx-5,cy+3,x+2,y-1,x+5,y-3)
  const skirt=s.pen(x,y)
  skirt.p(steel,-6,-2,0,0,-4,4,-10,6)
  skirt.p(lit,-6,-1,-2,0,-9,5)
  skirt.l(gold,1,-8,1,-5,-2,-2,-1)
  skirt.p(maroon,0,0,5,-1,5,5,2,3)
  skirt.l(bronze,1,1,0,5,3)
  skirt.l(silver,1,-5,2,-7,3)
  const {p:gem,dot}=s.pen(cx+4,cy+6)
  gem(ink,-4,0,0,-6,4,0,0,5)
  gem(gold,-3,0,0,-4,3,0,0,4)
  gem(ember,-2,0,0,-3,2,0,0,3)
  gem(ivory,-1,0,0,-2,1,0,0,2)
  dot(white,0,0)
}

function arm(s,x,y,ex,ey,bx,by,front) {
  const {l}=s.pen()
  l(ink,6,x,y,ex,ey,bx,by)
  l(front?steel:shade,4,x,y,ex,ey,bx,by)
  l(front?lit:steel,1,ex-1,ey-1,bx-1,by-1)
  const {p,l:edge}=s.pen(x,y)
  p(ink,-5,-2,1,-5,5,0,2,3,-6,4)
  p(front?steel:shade,-4,-2,1,-4,4,0,0,2,-5,3)
  edge(front?silver:lit,1,-4,-1,-1,-3,1,-3)
  edge(bronze,1,-5,3,1,1,3,-1)
  const glove=s.pen(bx,by)
  glove.box(ink,-3,-3,7,6)
  glove.box(steel,-2,-2,5,4)
  glove.l(gold,1,-2,-2,0,-3,2,-2)
  glove.dot(silver,-1,0)
}

function blade(s,x,y,a,b) {
  const len=Math.hypot(a-x,b-y), dx=(a-x)/len,dy=(b-y)/len
  const v=(along,w)=>[Math.round(x+dx*along-dy*w),Math.round(y+dy*along+dx*w)]
  const {p,l}=s.pen()
  l(ink,4,...v(-6,0),...v(7,0))
  l(bronze,2,...v(-6,0),...v(7,0))
  l(gold,2,...v(-6,-1),...v(-6,1))
  p(ink,...v(4,-4),...v(15,-3),a,b,...v(15,3),...v(4,4))
  p(ember,...v(5,-3),...v(17,-2),a,b,...v(14,2),...v(5,3))
  p(hot,...v(8,-2),a,b,...v(10,1))
  p(ivory,...v(6,-2),...v(11,-2),a,b,...v(9,0))
  l(bronze,1,...v(5,0),...v(13,1))
  l(ink,3,...v(6,-6),...v(4,-4),...v(6,0),...v(4,4),...v(6,6))
  l(gold,1,...v(6,-6),...v(4,-4),...v(6,0),...v(4,4),...v(6,6))
  l(ivory,2,...v(6,0),...v(8,0))
}

function mantle(s,x,y,f) {
  const {p,l}=s.pen(x,y)
  const dy=[0,-2,-4,-3,-1,0][f%6]
  p('a9391d',-4,-3,-14,-6,-24,-10+dy,-39,-11+dy,-28,-6,-36,-2,-23,0,-29,4,-18,3,-11,8,-6,6)
  p(hot,-6,-3,-14,-5,-24,-9+dy,-35,-10+dy,-20,-4,-31,-2,-18,0,-23,3,-12,1,-9,6)
  p(ivory,-5,-2,-14,-4,-26,-7+dy,-14,-1,-26,-2,-13,2,-7,4)
  l(white,1,-7,-2,-16,-4,-23,-6+dy)
}
function crown(s,x,y) {
  const {p,l,dot}=s.pen(x,y)
  p(bronze,-10,-5,-13,-19,-7,-12,-4,-15,-4,-23,1,-17,3,-11,9,-17,8,-7,3,-9,0,-6)
  p(gold,-10,-6,-12,-16,-7,-10,-3,-14,-4,-21,0,-16,2,-10,8,-15,7,-8,3,-10,0,-7)
  l(ivory,1,-11,-14,-8,-9,-6,-9,-2,-14,-3,-19,0,-15,1,-10,7,-14)
  p(ink,-5,-10,-2,-15,1,-10,-2,-7)
  p(hot,-4,-10,-2,-13,0,-10,-2,-8)
  dot(white,-2,-11)
  l(gold,1,-10,0,-3,3,-2,6,5,8)
  l(white,1,-9,0,-6,1)
}
function draw([x,y,hx,hy,k1,m1,b1,n1,k2,m2,b2,n2,ex,ey,bx,by,a,b,u,v,f,tilt],stage,key) {
  const s=new Sprite(W,H,OX,OY)
  const cx=hx-2,cy=hy+11
  if(stage===2) mantle(s,cx,cy,f)
  scarf(s,cx,cy,f)
  leg(s,x+2,y,k1,m1,b1,n1,false)
  leg(s,x-2,y,k2,m2,b2,n2,true)
  arm(s,cx+5,cy+2,(cx+u)*.5+4,(cy+v)*.5+2,u,v,false)
  cuirass(s,x,y,hx,hy)
  const collar=s.pen(cx,cy)
  collar.p(ink,-11,-3,-6,-6,7,-2,10,-4,9,2,5,5,-2,3,-10,1)
  collar.p(maroon,-10,-3,-6,-5,7,-1,9,-3,8,2,5,4,-2,2,-9,0)
  collar.l(red,2,-9,-3,-3,-2,5,1,8,0)
  collar.l(coral,1,-10,-3,-6,-5,1,-3)
  collar.l(deep,1,-7,-1,4,3,7,2)
  mask(s,hx,hy,tilt)
  if(stage>0) {
    const {l,p,dot}=s.pen(hx,hy)
    p('382039',-15,-6,-5,-3,-6,1,-10,0)
    l(stage===1?'72d4df':gold,1,-14,-5,-8,-1,-6,-1)
    dot(ivory,-8,-2)
    p(stage===1?'59caff':hot,4,-6,5,-8,6,-5,5,-4)
    dot(white,5,-6)
    if(stage===2) crown(s,hx,hy)
  }
  blade(s,bx,by,a,b)
  arm(s,cx-5,cy+3,ex,ey,bx,by,true)
  if(stage===2) {
    const {l,p,dot}=s.pen(cx-5,cy+3)
    p(bronze,-8,3,-7,-5,-2,-2,1,-4,5,1,-1,2,-6,6)
    p(gold,-7,2,-6,-3,-3,-1,1,-3,4,0,-1,1,-6,4)
    l(ivory,1,-6,2,0,-2,3,0)
    dot(white,-5,-2)
    l(hot,1,b1-cx+3,n1-cy-6,b1-cx+6,n1-cy-7)
    l(gold,1,k2-cx+3,m2-cy-5,k2-cx+5,m2-cy-6,k2-cx+7,m2-cy-4)
  }
  if(key==='death') s.pixels.fill(0,(OY+1)*W*4)
  s.head=[OX+hx,OY+hy]
  s.hand=[OX+bx,OY+by]
  s.tip=[OX+a,OY+b]
  return s
}

// The flame is drawn behind the mask. Its animation can play while the body holds.
const tongues=[
  [-34,-13,-31,-17,-24,-16,-18,-11,-7,-8,-15,-16,-14,-21,-10,-15,-4,-14,2,-10],
  [-35,-16,-29,-18,-22,-14,-19,-12,-11,-11,-16,-17,-14,-23,-13,-18,-7,-16,1,-10],
  [-34,-19,-31,-16,-26,-15,-20,-11,-9,-10,-13,-15,-10,-21,-9,-18,-4,-15,2,-9],
  [-32,-18,-26,-12,-20,-10,-16,-7,-6,-6,-10,-14,-9,-20,-6,-15,-1,-14,3,-8],
  [-36,-11,-29,-12,-26,-9,-17,-10,-10,-8,-14,-13,-11,-18,-8,-16,-3,-14,1,-9],
  [-36,-8,-29,-10,-22,-7,-16,-8,-10,-7,-17,-13,-16,-18,-13,-15,-5,-13,1,-8],
  [-34,-9,-28,-13,-21,-12,-15,-8,-8,-7,-14,-12,-18,-19,-12,-15,-6,-13,1,-10],
  [-31,-10,-28,-15,-22,-14,-16,-10,-9,-9,-16,-15,-16,-20,-11,-14,-4,-13,1,-8],
]
function flame(t,i) {
  const s=new Sprite(W,H,OX,OY)
  const {p,l,dot}=s.pen()
  const j=[0,2,3,2,0,-2,-3,-2][i]
  p('df321c',...t,3,-2,-3,5,-11,3,-19,5+j,-29,3+j,-24,1+j,-35,-2+j,-25,-4,-20,-3,-25,-7,t[0]+5,t[1]-1)
  p('ff6b1b',...t.slice(2,10),-12,-12,-6,-11,-2,-12,2,-6,-2,2,-10,2,-20,4+j,-16,1,-24,0,-31,-2+j,-22,-3,-17,-2,-20,-6)
  p(hot,-3,3,-11,1,-17,3+j,-15,0,-21,-2,-14,-2,-24,-9+j,-11,-5,-14,-9,-6,-7,-7,-12,1,-6)
  p('ffeb86',-1,-6,-6,-9,-4,-5,-12,-7,-9,-4,-17,-4+j,-10,-1,-15,1,-5,1)
  p(ivory,0,0,-8,0,-12,-3,-6,-2,-7,-5,1,-3)
  l(ember,1,-29,4+j,-34,5+j,-36,8+j)
  dot(hot,-22,-14-j)
  dot(coral,-32,-2-j)
  l('ff7b2f',1,t[0]+3,t[1]-1,t[0]-1,t[1],t[0]-3,t[1]+3,t[0]-2,t[1]+5)
  l(hot,1,t[0]+3,t[1],t[0],t[1]+1,t[0]-1,t[1]+2)
  l('ffad22',1,-12,-1,-18,-4,-23,-5,-28,-4+j)
  l('ff7a26',1,-18,3,-23,5+j,-29,6+j,-32,5+j)
  l('fff6bb',1,-2,1,-9,0,-13,-3,-17,-4)
  dot('ffb233',-36,-3+j)
  return s
}

export function build(stage=0) {
  return {...Object.fromEntries(Object.entries(poses).map(([k,v])=>[k,v.map(pose=>draw(pose,stage,k))])),flame:tongues.map(flame)}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=Object.entries(build())
  const sheet=new Sprite(W*8,H*rows.length)
  const clips={}
  rows.forEach(([key,frames],row)=>{
    clips[key]=frames.map((s,i)=>{
      sheet.paste(s,i*W,row*H)
      return [i*W,row*H,...(s.head||[]),...(s.hand||[]),...(s.tip||[])]
    })
  })
  sheet.write('brasas/art/poses.png')
  for(const stage of [1,2]) {
    Object.values(build(stage)).forEach((frames,row)=>frames.forEach((s,i)=>sheet.paste(s,i*W,row*H)))
    sheet.write('brasas/art/poses'+stage+'.png')
  }
  writeFileSync('brasas/art/poses.mjs','// Generated by tools/ignis.mjs\nexport const atlas = '+JSON.stringify({W,H,OX,OY,clips})+'\n')
  console.log(rows.map(([key,f])=>key+' '+f.length).join(', '))
}
