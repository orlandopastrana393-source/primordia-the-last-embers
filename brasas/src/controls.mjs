import {clamp} from './motion.mjs'

export const DEFAULTS = Object.freeze({
  left:'KeyA',right:'KeyD',down:'KeyS',walk:'ControlLeft',jump:'Space',dash:'ShiftLeft',
  attack:'KeyF',magic:'KeyQ',heal:'KeyH',form:'KeyR',interact:'KeyE',inventory:'KeyI',map:'KeyM',
})
export const ACTIONS = {
  left:'Izquierda',right:'Derecha',down:'Descender',walk:'Caminar',jump:'Salto',dash:'Impulso',
  attack:'Ataque / carga',magic:'Hechizo',heal:'Restaurar',form:'Forma solar',interact:'Interactuar',
  inventory:'Inventario',map:'Mapa',
}

export function keyName(code) {
  const names={Space:'Espacio',ShiftLeft:'Mayús',ShiftRight:'Mayús D',ControlLeft:'Ctrl',ControlRight:'Ctrl D'}
  return names[code] || code.replace(/^(Key|Digit)/,'')
}

export function assign(bindings,action,code) {
  if(!Object.hasOwn(DEFAULTS,action) || !/^(Key[A-Z]|Digit[0-9]|Space|(Shift|Control)(Right|Left))$/.test(code)) return false
  const collision=Object.keys(bindings).find(k=>bindings[k]===code)
  if(collision) bindings[collision]=bindings[action]
  bindings[action]=code
  return true
}

export function preferences(raw) {
  const opts={
    bindings:{...DEFAULTS},touch:'auto',volume:.7,music:.48,muted:false,scale:1,opacity:.84,mirror:false,
    reduced:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false,
    guide:true,aim:true,quality:'normal',numbers:true,
  }
  if(!raw) return opts
  for(const k of Object.keys(DEFAULTS)){
    if(typeof raw.bindings?.[k]==='string') assign(opts.bindings,k,raw.bindings[k])
  }
  for(const k of ['muted','mirror','reduced','guide','aim','numbers']) if(typeof raw[k]==='boolean') opts[k]=raw[k]
  for(const [k,a,b] of [['volume',0,1],['music',0,1],['scale',.75,1.25],['opacity',.35,1]]) {
    if(Number.isFinite(raw[k])) opts[k]=clamp(raw[k],a,b)
  }
  if(['auto','on','off'].includes(raw.touch)) opts.touch=raw.touch
  if(['normal','low'].includes(raw.quality)) opts.quality=raw.quality
  return opts
}

export class Controls {
  constructor(opts,command) {
    this.opts=opts
    this.keys=new Set()
    this.pointers=new Map()
    this.edge=new Set()
    this.stick=document.querySelector('#stick')
    this.command=command
    this.live=false
    this.refresh()
    window.addEventListener('keydown',ev=>{
      if(ev.altKey || ev.metaKey || ev.repeat || ev.isComposing) return
      if(command(ev.code,ev)) {ev.preventDefault();return}
      if(!this.live) return
      const act=this.action(ev.code)
      if(act) {
        ev.preventDefault()
        this.keys.add(ev.code)
        this.edge.add(act)
      }
    })
    window.addEventListener('keyup',ev=>this.keys.delete(ev.code))
    for(const el of document.querySelectorAll('[data-action]')) {
      el.addEventListener('pointerdown',ev=>{
        if(!this.live) return
        ev.preventDefault()
        el.setPointerCapture(ev.pointerId)
        this.pointers.set(ev.pointerId,el.dataset.action)
        this.edge.add(el.dataset.action)
        el.classList.add('held')
      })
      const release=ev=>{
        this.pointers.delete(ev.pointerId)
        if(![...this.pointers.values()].includes(el.dataset.action)) el.classList.remove('held')
      }
      for(const type of ['lostpointercapture','pointerup','pointercancel']) el.addEventListener(type,release)
      el.addEventListener('contextmenu',e=>e.preventDefault())
    }
    const move=ev=>{
      if(this.stickID!==ev.pointerId) return
      const rect=this.stick.getBoundingClientRect()
      const dx=ev.clientX-rect.x-rect.width/2,dy=ev.clientY-rect.y-rect.height/2
      const r=rect.width*.31, scale=Math.max(r,Math.hypot(dx,dy))
      this.axis=clamp(dx/scale*1.15,-1,1)
      if(Math.abs(this.axis)<.16) this.axis=0
      this.down=dy/scale>.65
      this.stick.firstElementChild.style.transform='translate('+Math.round(dx*r/scale*(this.opts.mirror?-1:1))+'px,'+Math.round(dy*r/scale)+'px)'
    }
    this.stick.addEventListener('pointerdown',ev=>{
      if(!this.live || this.stickID!=null) return
      ev.preventDefault()
      this.stickID=ev.pointerId
      this.stick.setPointerCapture(ev.pointerId)
      move(ev)
    })
    this.stick.addEventListener('pointermove',move)
    for(const type of ['lostpointercapture','pointerup','pointercancel']) this.stick.addEventListener(type,e=>{
      if(e.pointerId===this.stickID) this.center()
    })
    this.center()
  }

  action(code) {
    const b=this.opts.bindings
    return ({ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'jump'})[code] ||
      Object.keys(b).find(k=>b[k]===code)
  }
  refresh() {
    const el=document.querySelector('#touch'),o=this.opts
    this.mobile=o.touch==='on'||o.touch==='auto'&&(matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0)
    el.hidden=!this.mobile
    el.style.setProperty('--scale',o.scale)
    el.style.opacity=o.opacity
    el.classList.toggle('mirror',o.mirror)
    document.body.classList.toggle('mobile',this.mobile)
  }
  center() {
    this.stickID=null
    this.axis=0
    this.down=false
    this.stick.firstElementChild.style.transform=''
  }
  reset() {
    this.keys.clear()
    this.edge.clear()
    this.pointers.clear()
    this.center()
    for(const el of document.querySelectorAll('.held')) el.classList.remove('held')
  }
  read() {
    const state={down:this.down}
    for(const code of this.keys) state[this.action(code)]=true
    for(const action of this.pointers.values()) state[action]=true
    for(const action of this.edge) state[action]=true
    this.edge.clear()
    state.axis=(Number(!!state.right)-Number(!!state.left))||this.axis
    return state
  }
}
