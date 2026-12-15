// Tiny lossless sprite exporter. Integer coordinates, no interpolation or antialiasing.
import { crc32, deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

const colors = new Map()
function color(hex) {
  if(!colors.has(hex)) {
    const rgb=parseInt(hex,16)
    colors.set(hex,[rgb>>16,(rgb>>8)&255,rgb&255,255])
  }
  return colors.get(hex)
}

export class Sprite {
  constructor(width,height,ox=0,oy=0) {
    this.width=width
    this.height=height
    this.ox=ox
    this.oy=oy
    this.pixels=new Uint8Array(width*height*4)
  }
  point(c,x,y) {
    x=Math.round(x)+this.ox
    y=Math.round(y)+this.oy
    if(x>=0 && y>=0 && x<this.width && y<this.height) this.pixels.set(color(c),(y*this.width+x)*4)
  }
  rect(c,x,y,w,h) {
    for(let j=0;j<h;j++) for(let i=0;i<w;i++) this.point(c,x+i,y+j)
  }
  line(c,d,...points) {
    for(let i=2;i<points.length;i+=2) {
      const x=points[i-2], y=points[i-1], dx=points[i]-x, dy=points[i+1]-y
      const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),1))
      for(let j=0;j<=n;j++) {
        const u=x+dx*j/n, v=y+dy*j/n
        if(d===1) this.point(c,u,v)
        else this.rect(c,u-Math.floor(d/2),v-Math.floor(d/2),d,d)
      }
    }
  }
  poly(c,...points) {
    const yy=points.filter((_,i)=>i%2)
    for(let y=Math.floor(Math.min(...yy));y<=Math.max(...yy);y++) {
      const cuts=[]
      for(let i=0,j=points.length-2;i<points.length;j=i,i+=2) {
        const a=points[i+1], b=points[j+1]
        if((a<=y && y<b) || (b<=y && y<a)) cuts.push(points[i]+(y-a)*(points[j]-points[i])/(b-a))
      }
      cuts.sort((a,b)=>a-b)
      for(let i=0;i<cuts.length;i+=2) for(let x=Math.ceil(cuts[i]);x<=cuts[i+1];x++) this.point(c,x,y)
    }
    this.line(c,1,...points,points[0],points[1])
  }
  // Translate/mirror authored clusters without resampling them.
  pen(x=0,y=0,facing=1) {
    const tx=a=>a.map((n,i)=>i%2?y+n:x+n*facing)
    return {
      p:(c,...a)=>this.poly(c,...tx(a)), l:(c,d,...a)=>this.line(c,d,...tx(a)),
      dot:(c,a,b)=>this.point(c,x+a*facing,y+b),
      box:(c,a,b,w,h)=>this.rect(c,x+a*facing-(facing<0?w-1:0),y+b,w,h),
    }
  }
  paste(other,x,y) {
    for(let j=0;j<other.height;j++) {
      const start=j*other.width*4
      this.pixels.set(other.pixels.subarray(start,start+other.width*4),((y+j)*this.width+x)*4)
    }
  }
  write(path) {
    const int=n=>{ const v=Buffer.alloc(4); v.writeUInt32BE(n); return v }
    function chunk(key,data) {
      const payload=Buffer.concat([Buffer.from(key),data])
      return Buffer.concat([int(data.length),payload,int(crc32(payload))])
    }
    const stride=this.width*4
    const scan=Buffer.alloc((stride+1)*this.height)
    for(let j=0;j<this.height;j++) scan.set(this.pixels.subarray(j*stride,j*stride+stride),j*(stride+1)+1)
    writeFileSync(path,Buffer.concat([
      Buffer.from('89504e470d0a1a0a','hex'),
      chunk('IHDR',Buffer.concat([int(this.width),int(this.height),Buffer.from([8,6,0,0,0])])),
      chunk('IDAT',deflateSync(scan,{level:9})),chunk('IEND',Buffer.alloc(0)),
    ]))
  }
}
