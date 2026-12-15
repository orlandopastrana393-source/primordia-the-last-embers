const beasts=['lizard_0','lizard_1','lizard_2','lizard_3','lizard_4',
  'lizard_attack0','lizard_attack1','lizard_attack2','lizard_attack3',
  'moth_core','moth_left','moth_right','ember_core','ember_orbit1','ember_orbit2',
  'abyss_27']
const art=['vespera','ignis','puente','reliquias','poses','poses1','poses2','vigia','cripta','cima']
export const files = [...art.map(key=>'art/'+key+'.png'), ...beasts.map(key=>'art/bestiario/'+key+'.webp')]
export const images = {}
export async function loadAssets() {
  await Promise.all(files.map(async url=>{
    const key=url.split('/').pop().split('.')[0]
    const img=new Image()
    img.src=url
    try{await img.decode()}catch{throw new Error('No se pudo cargar '+url)}
    images[key]=img
  }))
}
export function surface(w,h,smooth=true) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingEnabled=smooth
  if(smooth) ctx.imageSmoothingQuality='high'
  return ctx
}
export function random(seed=479) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
const glows=new Map()
export function glow(ctx,x,y,r,color,strength=1) {
  if(!glows.has(color)) {
    const pen=surface(192,192)
    const grad=pen.createRadialGradient(96,96,0,96,96,96)
    for(const [at,a] of [[0,'ff'],[.18,'a4'],[.5,'43'],[1,'00']]) grad.addColorStop(at,color+a)
    pen.fillStyle=grad
    pen.fillRect(0,0,192,192)
    glows.set(color,pen.canvas)
  }
  const prev=ctx.globalAlpha, mode=ctx.globalCompositeOperation
  ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=prev*strength
  ctx.drawImage(glows.get(color),Math.round(x-r),Math.round(y-r),Math.round(2*r),Math.round(2*r))
  ctx.globalAlpha=prev
  ctx.globalCompositeOperation=mode
}

const props={
  door:[34,9,470,489],lamp:[709,10,117,488],column:[1152,4,266,497],
  fire:[96,643,346,319],bell:[568,511,400,490],tree:[1000,533,536,446],
}
export function prop(ctx,key,x,y,h,flip=false) {
  const rect=props[key], w=Math.round(h*rect[2]/rect[3])
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  if(flip)ctx.scale(-1,1)
  ctx.drawImage(images.reliquias,...rect,-Math.round(w/2),-h,w,h)
  ctx.restore()
}

export function shade(ctx,x,y,w,h,vertical,...stops) {
  const grad=ctx.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0))
  for(const [pos,c] of stops)grad.addColorStop(pos,c)
  ctx.fillStyle=grad
  ctx.fillRect(x,y,w,h)
}
