import { atlas } from '../art/poses.mjs'
import { images } from './assets.mjs'

// Frame clocks are expressed in seconds. Cut timings line up with the
// simulation's anticipation, active window and follow-through.
function sequence(count,duration,loop=false,starts) {
  return {count,duration,loop,starts:starts || Array.from({length:count},(_,i)=>duration*i/count)}
}

const timing={
  idle:[1.2,true], walk:[.41,true], run:[.42,true], rise:[.34], double:[.26],
  fall:[.42,true], land:[.108], dash:[.155], hurt:[.19], death:[.58],
  cut:[.245,false,[0,.043,.084,.115,.156,.195]],
  back:[.265,false,[0,.05,.09,.129,.167,.21]],
  heavy:[.395,false,[0,.05,.10,.135,.18,.235,.31]],
  air:[.285,false,[0,.065,.105,.159,.216]], charge:[.36,true],
  blaze:[.41,false,[0,.055,.115,.182,.28]], cast:[.29,false,[0,.055,.095,.185]],
  flame:[.55,true],block:[.36,true],upper:[.31],dive:[.36],spin:[.43],counter:[.32],ultimate:[.66],
  crouch:[.7,true],slide:[.30],ledge:[.48,true],climb:[.24],wall:[.3,true],brake:[.125],interact:[.3],transform:[.4],
}
export const heroClips=Object.fromEntries(Object.entries(atlas.clips)
  .map(([key,v])=>[key,sequence(v.length,...timing[key])]))

export function clipIndex(clip,time) {
  const t=clip.loop && time>=clip.duration ? time%clip.duration : time
  for(let i=1;i<clip.count;i++) if(t<clip.starts[i]) return i-1
  return clip.count-1
}

function state(p,time) {
  if(p.hp<=0) return ['death',p.death??.58]
  if(p.stun>0) return ['hurt',.19-p.stun]
  if(p.dash>0) return ['dash',.155-p.dash]
  if(p.slide) return ['slide',.3-p.slide]
  if(p.climb) return ['climb',.24-p.climb]
  if(p.ledge) return ['ledge',time]
  if(p.wall) return ['wall',time]
  if(p.attack) {
    const a=p.attack, clip=heroClips[a.move]
    if(clip) return [a.move,a.t*clip.duration/a.duration]
  }
  if(p.transform) return ['transform',.4-p.transform]
  if(p.revert) return ['transform',p.revert*4/3]
  if(p.block) return ['block',time]
  if(p.interaction) return ['interact',.3-p.interaction]
  if(p.charging>.24) return ['charge',p.charging-.24]
  if(!p.ground) {
    if(p.airSpin>0) return ['double',.26-p.airSpin]
    if(p.vy<0) return ['rise',(480+p.vy)/1280]
    return ['fall',time]
  }
  if(p.crouch) return ['crouch',time]
  if(p.brake) return ['brake',.125-p.brake]
  if(p.hardLand) return ['land',(.17-p.hardLand)*.63]
  if(p.land>0) return ['land',.108-p.land]
  const speed=Math.abs(p.vx)
  if(speed>16) {
    // The pose advances with ground covered rather than display refresh.
    const run=speed>135, key=run?'run':'walk'
    return [key,(p.stride%(run?96:40))/(run?96:40)*heroClips[key].duration]
  }
  return ['idle',time]
}

export function poseFor(g,time=g.time) {
  const [key,t]=state(g.hero,time)
  const index=clipIndex(heroClips[key],t)
  const stage=g.hero.stage ? g.hero.stage-1 : g.hero.form>0 ? 2 : g.progress.bells.length ? 1 : 0
  return {key,index,frame:atlas.clips[key][index],stage}
}

const skins=['poses','poses1','poses2']
export function drawPose(ctx,key,index,stage=0,time=0,x=0,y=0,face=1) {
  const {W,H,OX,OY,clips}=atlas
  const [sx,sy,hx,hy]=clips[key][index]
  const sheet=images[skins[stage]]
  ctx.save()
  ctx.imageSmoothingEnabled=false
  ctx.translate(Math.round(x),Math.round(y))
  if(face<0) ctx.scale(-1,1)
  if(key!=='flame' && !(key==='death' && index===3)) {
    const [fx,fy]=clips.flame[clipIndex(heroClips.flame,time*(stage===2?1.4:1))]
    ctx.drawImage(sheet,fx,fy,W,H,hx-2*OX,hy-2*OY,W,H)
  }
  ctx.drawImage(sheet,sx,sy,W,H,-OX,-OY,W,H)
  ctx.restore()
}

export function drawHero(ctx,g,time=g.time) {
  const p=g.hero,{key,index,stage}=poseFor(g,time)
  drawPose(ctx,key,index,stage,time,p.x,p.y,p.face)
}

// Boss drawings face left. Preserve the four separate cells and their
// proportions, including the extra room for the gauntlets on either side.

const species=['salamandra','polilla','ascua','custodio','nara']
export const beastClips=Object.fromEntries(species.map(type=>[type,{actions:sequence(6,1.1,true)}]))
beastClips.vigia={actions:sequence(4,2.4,true)}
export function drawBeastPose(ctx,type,key,index,x=0,y=0,face=-1) {
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  if(type==='vigia'){
    if(face>0)ctx.scale(-1,1)
    const cell=images.vigia.width/2
    ctx.drawImage(images.vigia,index%2*cell,Math.floor(index/2)*cell,cell,cell,-81,-158,162,162)
  }else{
    if(face<0)ctx.scale(-1,1)
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(images.beasts,index*128,species.indexOf(type)*112,128,112,-64,-105,128,112)
  }
  ctx.restore()
}

export function drawEnemy(ctx,e,time=e.t) {
  const active=e.wind>0 || e.rush>0
  const frame=e.boss ? (e.rush?2:e.wind?1:e.cd>.9 && e.active?3:0)
    : active ? (e.rush || e.wind<.13?5:4) : Math.floor(time*(e.elite?5:10))%4
  drawBeastPose(ctx,e.type,'actions',frame,e.x,e.y,e.face)
}
export function drawNPC(ctx,o,time) {
  drawBeastPose(ctx,o.id,'actions',Math.floor(time*4)%6,o.x,o.y,1)
}
