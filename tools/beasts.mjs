// Bestiario de Véspera. Dibujos por capas en una rejilla de un píxel.
import { Sprite } from './pixels.mjs'
import {pathToFileURL} from 'node:url'
const black='100c23',blue='273057',indigo='483461',light='9585b4',scarlet='a12c32',red='eb4225',orange='ff9022',amber='ffcb5b',white='fff2c1'
function lizard(i){
  const s=new Sprite(128,112,64,105)
  const {l,p,dot}=s.pen()
  const y=[-14,-12,-13,-15,-11,-17][i],t=[-7,-9,-11,-13,-16,-10][i]
  l(black,6,-6,y,-20,y-1,-29,-8,-36,-9,-38,t-4)
  l(scarlet,3,-10,y,-20,y-2,-29,-10,-36,-10,-38,t-5)
  l(orange,1,-10,y,-20,y-3,-29,-11,-36,-11,-38,t-6)
  p(red,-40,t-3,-45,t-10,-41,t-8,-42,t-14,-35,t-6,-36,t-3)
  p(amber,-39,t-4,-42,t-9,-37,t-6)
  const foot=(x,a,b,near)=>{
    l(black,7,x,y,x-4,y+6,x+a,b-3)
    l(near?indigo:blue,4,x,y,x-4,y+6,x+a,b-3)
    l(near?orange:scarlet,1,x-2,y+3,x-4,y+5,x+a,b-3)
    p(black,x+a-3,b,x+a-3,b-5,x+a+5,b-2,x+a+6,b)
    l(amber,1,x+a+2,b-2,x+a+5,b-1)
  }
  const move=[-6,0,5,2,-2,5][i]
  foot(-10,move,0,false);foot(11,-move,i===2?-4:0,false)
  const b=s.pen(0,y)
  b.p(black,-21,0,-12,-9,0,-10,11,-7,23,-4,21,3,9,7,-10,5)
  b.p(indigo,-19,0,-11,-7,-1,-9,13,-5,8,2,-9,3)
  for(let n=-13;n<=9;n+=6){
    const h=Math.round(Math.cos(n*.12)*5)
    b.p(black,n-2,-1,n-6,-11-h,n,-8-h,n+5,-2)
    b.p(scarlet,n-3,-10-h,n+1,-7-h,n+3,-4)
    b.l(orange,1,n-3,-10-h,n+1,-7-h)
    b.l(red,2,n,-4,n+2,1,n+5,-1)
    b.dot(amber,n+2,0)
  }
  foot(-10,-move,i===3?-4:0,true); foot(12,move,i===0?-3:0,true)
  const h=s.pen(19,y-4)
  h.p(black,-10,-10,0,-7,7,-5,16,1,14,6,0,6,-10,2,-4,0)
  h.p(scarlet,-7,-8,5,-4,14,1,2,1,-4,-2)
  h.l(orange,1,-6,-9,2,-6,9,-3,15,1)
  h.p(black,-2,-4,7,-2,9,1,2,0)
  h.l(amber,2,2,-2,6,-1);h.dot(white,5,-1)
  h.p(red,2,4,13,2,12,i===5?9:4)
  if(i===5) h.p(black,0,4,13,9,12,11,0,7)
  h.l(amber,1,6,3,7,4);h.dot(amber,11,3)
  return s
}
function moth(i){
  const s=new Sprite(128,112,64,82)
  for(const d of [-1,1]){
    const {l,p,dot}=s.pen(0,0,d)
    const [x,y,k]=[[19,-33,16],[30,-26,25],[35,-9,27],[26,3,20],[15,-4,14],[31,-35,30]][i]
    p(black,0,-5,x-9,y+1,x+2,y-2,x-2,y+13,k,6,k+1,16,k-6,20,5,12,8,24,0,14)
    p(scarlet,2,-4,x-9,y+3,x,y,x-4,y+12,k-4,7,3,6)
    p(orange,3,-3,x-10,y+6,x-2,y+2,x-5,y+11,5,4)
    l(white,1,3,-5,x-9,y+3,x,y)
    l(black,1,5,1,x-3,y+6)
    p(red,4,6,k-3,9,k-4,18,10,13)
    l(amber,1,5,6,k-5,10,k-4,16)
    l(black,3,2,-5,4,-15,9,-19)
    dot(white,9,-19)
    l(black,5,x-8,y+9,x-7,y+9)
    l(amber,2,x-8,y+9,x-7,y+9)
    dot(white,k-7,12)
  }
  s.poly(black,-4,-11,3,-11,5,7,0,16,-4,8)
  s.line(orange,2,0,-4,0,7);s.line(white,1,-3,-8,-1,-7);s.point(white,2,-7)
  return s
}
function spirit(i){
  const s=new Sprite(128,112,64,87),{p,l,dot}=s.pen()
  const j=[0,-3,2,5,-5,7][i]
  p(scarlet,-16,8,-19,-6,-10,-17,-12,-10,0,-24,1,-35,7,-24,9,-7,18,-19,16,-1,9,11,0,16)
  p(orange,-16,3,-12,-11,-9,-7,-1,-14,2,-24+j,5,-18,4,-8,14,-13,13,3,0,13)
  p(black,-13,2,-8,-8,-5,-5,5,-10,4,-4,11,-5,11,4,5,10,-4,11)
  p(amber,-10,-1,-4,2,-3,6,-8,4)
  p(amber,8,-1,3,2,2,6,6,4)
  dot(white,-6,3);dot(white,5,3)
  for(const d of [-1,1]){
    const u=s.pen(0,j*d,d)
    u.p(red,14,12,21,3,20,-6,25,2,22,9)
    u.l(amber,2,16,11,22,5,23,0)
    u.dot(orange,20,-12)
  }
  l(white,1,-5,-9,1,-15,3,-21+j)
  return s
}
function sentinel(i){
  const s=new Sprite(128,112,64,105)
  const teal='247693',sea='67faf0',brass='b87442',h=[0,-2,0,2,-6,5][i]
  for(const d of [-1,1]){
    const a=[-6,0,6,0,-5,7][i]*d
    const {p,l,dot}=s.pen(0,0,d)
    l(black,13,9,-28,19,-17,16+a,-6)
    l(blue,9,9,-28,19,-17,16+a,-6)
    p(black,9+a,0,11+a,-9,21+a,-8,28+a,0)
    l(brass,2,11+a,-6,20+a,-7,26+a,-2)
    l(teal,2,15,-19,21,-17,19+a,-10)
    const f=i===4?-42:i===5?-13:-18+h+2*d
    l(black,15,22,-50+h,37,-40+h,44,f)
    l(blue,9,22,-50+h,37,-40+h,44,f)
    const fist=s.pen(43*d,f,d)
    fist.p(black,-11,-12,-2,-20,13,-26,11,-11,17,-4,11,12,-7,10,-12,5)
    fist.p(indigo,-9,-10,10,-21,6,-9,13,-4,8,9,-5,7)
    fist.l(brass,2,-9,-9,7,-18,4,-9,11,-4,6,7)
    fist.l(sea,2,-6,-6,0,-9,3,-5)
    for(let x=-5;x<9;x+=4)fist.l(black,2,x,3,x-1,9)
    p(black,0,-17,0,-65+h,24,-78+h,24,-67+h,40,-75+h,37,-59+h,46,-54+h,30,-35+h,22,-39+h,20,-19,7,-11)
    p(blue,0,-20,0,-61+h,20,-70+h,19,-60+h,36,-70+h,32,-55+h,41,-53+h,29,-40+h,21,-46+h,18,-22)
    l(light,1,0,-60+h,18,-68+h,16,-56+h,35,-68+h)
    l(brass,3,2,-47+h,26,-60+h,25,-50+h,36,-54+h)
    l(teal,2,3,-26,17,-34,19,-47+h)
    l(amber,1,5,-19,15,-23,17,-31)
    dot(white,23,-55+h)
  }
  const {p,l}=s.pen(0,-63+h)
  p(black,-17,-13,-7,-11,0,-25,8,-11,17,-13,13,7,0,18,-13,7)
  p(indigo,-13,-10,-4,-8,0,-21,5,-8,13,-9,11,4,0,14,-10,5)
  l(brass,2,-12,-10,-4,-6,0,-18,5,-6,12,-10)
  p(black,-10,-4,0,0,10,-4,8,5,0,11,-8,5)
  l(sea,2,-7,0,-2,3);l(sea,2,7,0,2,3)
  p(black,-10,24,0,13,10,24,0,38);p(brass,-8,24,0,15,8,24,0,35)
  p(teal,-6,24,0,18,6,24,0,32);p(sea,-3,24,0,20,3,24,0,30);l(white,2,0,22,0,26)
  return s
}
function child(i){
  const s=new Sprite(128,112,64,105)
  const h=[0,-1,-2,0,-1,-2][i],a=[1,2,3,4,6,5][i]
  const {p,l,dot}=s.pen(0,h)
  p(black,-13,-2,-8,-20,-12,-30,-9,-41,1,-50,9,-43,12,-30,8,-21,15,-3,6,-4,4,-h,-6,-h)
  p('216179',-10,-5,-6,-24,6,-25,11,-5,4,-8,-4,-3)
  l('67ccbd',1,-9,-7,-3,-12,3,-9,9,-10)
  p('448b9d',-10,-31,-6,-40,0,-47,9,-39,10,-28,3,-21,-6,-24)
  p(black,-5,-34,4,-39,9,-33,8,-28,2,-24,-5,-26)
  l(amber,1,-8,-32,3,-41,9,-37);dot(white,2,-31);dot(white,7,-32)
  l(black,4,3,-20,11,-15-a,16,-17-a)
  l(amber,1,3,-22,11,-17-a,17,-18-a)
  l(amber,1,16,-18-a,16,-12-a)
  l(black,8,17,-11-a,17,-8-a);l(orange,5,17,-11-a,17,-8-a)
  l(white,2,17,-11-a,17,-9-a)
  return s
}
export const frames=Object.fromEntries(Object.entries({salamandra:lizard,polilla:moth,ascua:spirit,custodio:sentinel,nara:child}).map(([k,draw])=>[k,Array.from({length:6},(_,i)=>draw(i))]))
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const sheet=new Sprite(768,560)
  Object.values(frames).forEach((row,j)=>row.forEach((s,i)=>sheet.paste(s,i*128,j*112)))
  sheet.write('brasas/art/beasts.png')
}
