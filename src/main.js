import {createMap} from './render/map.js'
import {loadData} from './core/data.js'
import {newGame,play} from './sim/game.js'
import {hud,$} from './ui/hud.js'
const data=await loadData()
let ui,game
const map=await createMap($('map'),data,id=>ui?.select(id))
function start(s){
  game=play(s,data)
  map.draw(s)
  ui=hud(game,map,data,()=>game.setSpeed(0))
}
const s=newGame('ages',data)
play(s,data).issueCommand({type:'choose',id:s.offers[0]})
start(s)
let last=performance.now()
function frame(now){
  game?.advance(Math.min(.5,(now-last)/1000))
  last=now;map.frame();requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
