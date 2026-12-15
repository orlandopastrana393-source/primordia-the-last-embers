import { images, surface, random, glow, shade, prop } from './assets.mjs'

const rand=random()
const motes=Array.from({length:126},()=>[rand(),rand(),rand(),rand()*6.28])
export class Title {
  constructor(ctx) {this.ctx=ctx}

  compose(w,h) {
    const c=surface(w,h)
    const bh=Math.max(h,w*.45),bw=bh*2.25
    c.drawImage(images.vespera,w-bw,0,bw,bh)
    shade(c,0,0,w,h,true,[0,'#140d2552'],[.32,'#20153700'],[.57,'#280e3724'],[.92,'#080819fc'])
    const ground=h*.805
    const heroH=Math.min(h*.527,w*.345),heroW=heroH*1081/1455
    const heroX=w*.74
    const cliffW=Math.max(w*.79,h*1.4)
    c.drawImage(images.puente,w*.514,ground-cliffW*.111,cliffW,cliffW/3)
    prop(c,'tree',w*1.065,ground+4,Math.round(h*.57),true)
    c.fillStyle='#0c091aaa'
    c.beginPath()
    c.ellipse(heroX,ground,heroW*.31,h*.013,0,0,Math.PI*2)
    c.fill()
    glow(c,heroX-heroW*.38,ground-heroH*.73,heroH*.46,'#ff4518',.36)
    c.drawImage(images.ignis,heroX-heroW*.77,ground-heroH*.945,heroW,heroH)
    glow(c,heroX-heroW*.55,ground-heroH*.095,h*.095,'#ff632e',.32)
    shade(c,0,0,w,h,false,[0,'#080818fc'],[.17,'#0c0a1af6'],[.37,'#0e0a20db'],[.6,'#160b2700'],[.89,'#190a1800'],[1,'#160a1d69'])
    shade(c,0,0,w,h,true,[0,'#08061267'],[.16,'#09081700'],[.76,'#09061900'],[1,'#070616ef'])
    this.back=c.canvas
  }

  draw(time,reduced) {
    const c=this.ctx,{width:w,height:h}=c.canvas
    if(!this.back || this.back.width!==w || this.back.height!==h) this.compose(w,h)
    c.drawImage(this.back,0,0)
    const t=reduced?0:time
    const unit=h/720
    glow(c,w*.285,h*.274,h*.09,'#ff6c16',.12+.05*Math.sin(t*3))
    glow(c,w*.679,h*.444,h*.128,'#ff5216',.09+.06*Math.sin(t*7.4))
    for (const [i,j,size,phase] of motes) {
      const x=(i+1-(t*(size*.018+.008)%1))*w%w+Math.sin(t*.8+phase)*unit*12
      const y=(j+1-(t*(size*.06+.012)%1))*h%h
      const alpha=Math.max(0,Math.sin(phase+t*1.52))*(x<w*.48?.38:.84)*Math.sin(y*Math.PI/h)
      if(alpha<=.04) continue
      c.globalAlpha=alpha
      c.fillStyle=size>.52?'#ffbd53':'#ff6330'
      const r=unit*(1+size*2)
      c.fillRect(x,y,r,r*1.2)
      if(size>.5) glow(c,x,y,r*4,'#ff4518',.54)
    }
    c.globalAlpha=1
  }
}
