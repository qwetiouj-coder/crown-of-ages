import {createMap} from './render/map.js'
import {loadData} from './core/data.js'
import {generate} from './sim/world.js'
const data=await loadData(),state=generate('800',data)
const map=await createMap(document.querySelector('#map'),data,id=>document.title=state.provinces[id]?.name||'Корона веков')
map.draw(state)
let n=0
document.querySelector('#hud').innerHTML='<button>Карта</button>'
document.querySelector('button').onclick=()=>map.setMode(++n%3)
function frame(){map.frame();requestAnimationFrame(frame)}
frame()
