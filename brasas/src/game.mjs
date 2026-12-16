import { ROOMS, NOTES, restore, naraNote, vialCapacity } from './world.mjs'
import { actions, advanceShots } from './combat.mjs'
import { spawnEnemy, updateEnemies } from './enemies.mjs'
import { STEP, moveHero } from './motion.mjs'
export { STEP }

export class Game {
  constructor(save) {
    this.progress=restore(save)
    this.events=[]
    this.previous={}
    this.time=0
    this.status='playing'
    this.enter(this.progress.room,this.progress.spawn)
  }

  enter(id,spawn='inicio') {
    const r=this.room=ROOMS[id], s=this.progress
    s.room=id
    if(!s.visited.includes(id)) s.visited.push(id)
    const marker=r.things.find(o=>o.kind==='fire' && spawn==='fire' || o.kind==='door' && o.id===spawn)
    s.spawn=marker ? spawn : 'inicio'
    const [x,y]=marker ? [marker.x,marker.y] : r.start
    const maxHp=100+s.memories.length*10
    const maxVials=vialCapacity(s.taken.length)
    const form=this.hero?.form??0
    this.hero={
      x,y,maxHp,hp:this.hero?.hp??maxHp, maxVials,vials:this.hero?.vials??maxVials, safe:[x,y],
      mana:this.hero?.mana??100, power:this.hero?.power??0, form,
      stage:form?3:s.bells.includes('agua')?2:1,transform:0,revert:0,
      block:false,parry:0,counter:0,interaction:0,
      ground:r.floor.find(f=>x>=f[0] && x<=f[1] && y===f[2]),
      face:x>r.width*.7?-1:1,vx:0,vy:0,extra:false,buffer:0,coyote:0,
      dash:0,cool:0,drop:0,land:0,airSpin:0,stun:0,inv:0,stride:0,
      crouch:false,slide:0,brake:0,hardLand:0,ledge:null,wall:0,climb:0,
      attack:null,queue:0,queuedMove:null,charging:0,combo:0,comboTime:0,spellCool:0,
    }
    this.enemies=r.spawns.map((enemy,i)=>spawnEnemy(enemy,id+i)).filter(e=>!s.slain.includes(e.id))
    this.embers=r.embers.map(([x,y],i)=>({x,y,id:id+i})).filter(e=>!s.taken.includes(e.id))
    this.shots=[]
    this.freeze=0
    this.emit('room')
    this.emit('save')
  }

  emit(type,details={}) {
    this.events.push({type,x:this.hero.x,y:this.hero.y,...details})
  }

  hurt(damage,dir) {
    const p=this.hero
    if(p.inv || p.hp<=0) return
    if(p.block && dir===-p.face) {
      const contact={x:p.x+14*p.face,y:p.y-24,dir:p.face}
      if(p.parry) {
        p.parry=0
        p.counter=.65
        p.inv=.24
        this.emit('parry',contact)
        return 'parry'
      }
      damage=Math.ceil(damage*.25)
      this.emit('block',{...contact,damage})
      if(p.hp>damage) {
        p.hp-=damage
        p.inv=.42
        return
      }
    }
    p.hp=Math.max(0,p.hp-damage)
    p.inv=1.05
    p.stun=.19
    p.vx=dir*162
    p.vy=dir?-132:0
    p.charging=p.queue=0
    p.slide=p.wall=p.climb=0
    p.ledge=null
    p.crouch=false
    p.block=false
    p.parry=p.counter=0
    p.attack=null
    this.emit('hurt',{damage})
    if(!p.hp) {
      this.status='dead'
      this.progress.deaths++
      this.emit('death')
      this.emit('save')
    }
  }

  visible(o) {
    const s=this.progress
    if(o.kind==='memory') return !s.memories.includes(o.id)
    if(o.kind==='relic') return !s.relic
    if(o.kind==='end') return !this.enemies.length
    if(o.id==='retorno') return s.bells.includes(s.room==='cripta'?'agua':'aire')
    return true
  }

  prompt() {
    const p=this.hero
    if(!p.ground || p.dash || p.stun || this.status!=='playing') return null
    return this.room.things.find(o=>this.visible(o) && Math.abs(o.x-p.x)<40 && Math.abs(o.y-p.y)<16 &&
      !(o.kind==='bell' && this.progress.bells.includes(o.id))) || null
  }

  interact(o) {
    const s=this.progress, p=this.hero
    p.interaction=.3
    const notice = text=>this.emit('notice',{text})
    switch(o.kind) {
      case 'fire':
        p.hp=p.maxHp
        p.mana=100
        p.vials=p.maxVials
        s.spawn='fire'
        this.emit('rest')
        notice('Brasero encendido · Vitalidad restaurada')
        break
      case 'stone':
        this.emit('story',{note:NOTES[o.id]})
        return
      case 'npc':
        this.emit('story',{note:naraNote(s)})
        return
      case 'memory':
        s.memories.push(o.id)
        p.maxHp+=10
        p.hp+=10
        this.emit('story',{note:NOTES[o.id],reward:'Vitalidad máxima +10'})
        break
      case 'bell':
        if (this.enemies.some(e=>e.type==='custodio')) return notice('El Custodio aún guarda esta campana')
        s.bells.push(o.id)
        this.emit('bell',{id:o.id})
        if(o.id==='agua') {
          p.stage=2
          p.transform=.4
          this.emit('transform',{stage:2})
        }
        if(o.id==='aire') p.power=100
        break
      case 'relic':
        s.relic=true
        this.emit('story',{note:['Perla de Iria','En su interior se oye la voz de una mujer. La llama se vuelve azul por un instante.'],reward:'Los hechizos cuestan menos esencia'})
        break
      case 'door': {
        if(o.id==='cima' && s.bells.length!==2) return notice('El sello requiere las dos campanas')
        if(o.id==='jardin' && !s.bells.includes('agua')) return notice('Busca primero la campana del agua')
        const target=o.id==='retorno'?'nave':o.id
        this.enter(target,s.room)
        return
      }
      case 'end':
        s.finished=true
        this.status='finished'
        this.emit('ending')
        break
    }
    this.emit('save')
  }

  step(input={}) {
    if(this.status!=='playing') return
    if(this.freeze>0) {
      this.freeze-=STEP
      this.buffered={...this.buffered,...input}
      return
    }
    if(this.buffered) {
      input={...input,...this.buffered}
      this.buffered=null
    }
    const pressed={}
    for(const key in input) if(input[key] && !this.previous[key]) pressed[key]=true
    this.previous={...input}
    this.time+=STEP
    this.progress.time+=STEP
    moveHero(this,input,pressed)
    const p=this.hero
    if(!p.hp) return
    actions(this,input,pressed)
    updateEnemies(this)
    advanceShots(this)
    this.enemies=this.enemies.filter(e=>e.hp>0)
    if(!p.hp) return
    if(pressed.interact) {
      const o=this.prompt()
      if(o) { this.interact(o); return }
    }
    for(const orb of this.embers) {
      if(Math.hypot(orb.x-p.x,orb.y-p.y+24)>30) continue
      this.progress.taken.push(orb.id)
      this.embers.splice(this.embers.indexOf(orb),1)
      this.emit('pickup',{x:orb.x,y:orb.y})
      if(vialCapacity(this.progress.taken.length)>p.maxVials) {
        p.maxVials++
        p.vials++
        this.emit('upgrade',{maxVials:p.maxVials})
        this.emit('notice',{text:'Ascuas reunidas · Un vial adicional'})
      }
      this.emit('save')
    }
  }
}
