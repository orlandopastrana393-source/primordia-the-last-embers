const art=['vespera','ignis','puente','reliquias','poses','poses1','poses2','vigia','beasts','cripta','cima']
export const files=art.map(key=>'art/'+key+'.png')
export const images={}
const loading=new Map()
export async function loadAssets(keys=art){
  await Promise.all(keys.map(key=>{
    if(!loading.has(key)) loading.set(key,(async()=>{
      const img=new Image()
      img.src=new URL('../art/'+key+'.png',import.meta.url)
      try{await img.decode()}catch{loading.delete(key); throw new Error('No se pudo cargar '+key)}
      images[key]=img
    })())
    return loading.get(key)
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
