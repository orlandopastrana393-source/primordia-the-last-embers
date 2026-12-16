import {restore} from './world.mjs'
const key='primordia.vespera.'
export function read(name) {
  try{return JSON.parse(localStorage.getItem(key+name))}catch{return null}
}
export function write(name,data) {
  try{localStorage.setItem(key+name,JSON.stringify(data));return true}catch{return false}
}
export function resume() {
  const save=read('checkpoint')
  return save?.version===1 && Array.isArray(save.visited)?restore(save):null
}
