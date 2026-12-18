function people() {
  menu('Жители', '<p>'+price([g.r[0]],0)+' · '+img('folk')+g.p.length+'/'+cap()+'</p>' + (g.guest ? btn('Подойти к гостю', 'callGuest()') : '') + g.p.map(p => btn(p.name + ' · ' + jobs[p.j], 'person(' + p.id + ')', (p.state || 'На месте') + ' · ' + Math.ceil(p.hp) + ' HP')).join('') + btn('Строительство', 'build()'));
}

function callGuest() {
  if (!g.guest) return;
  if (!$('modal').hidden) closeMenu();
  if (inReach(g.guest)) return guest();
  approach(g.guest);
  if (paused && !place && g.started) toggle();
}

function guest() {
  let a = g.guest;
  if (!a || !inReach(a)) return;
  walk = null;
  let options = a.skill.map((v, i) => v ? i : -1).filter(i => i >= 0);
  let rows = options.map(i => '<div class="stat">' + img(toolsArt[i]) + '<span>' + tasks[i] + '</span><b>' + a.skill[i] + '</b></div>').join('');
  let squares = options.map(i => '<button aria-label="' + tasks[i] + '" aria-pressed="' + (a.role === i) + '" class="job" onclick="pickRole(' + i + ')">' + img(toolsArt[i]) + '</button>').join('');
  menu(rankText(a), '<div class="bio"><div class="face">' + img('p' + a.j + '_0') + '<strong>' + a.name + '</strong></div><div>' + rows + '</div></div><div class="row jobs">' + squares + '</div><div class="chosen">' + jobs[a.role] + (g.r[0] < hirePrice(a) ? ' · не хватает ' + (hirePrice(a) - g.r[0]) + ' еды' : '') + '</div>' + (!housing() ? '<div class="nohome">Нет свободных мест. <button onclick="plan(\'home\')" ' + (g.r[1] < 10 ? 'disabled' : '') + '>Палатка '+price([0,10])+'</button></div>' : '') + '<div class="row choices">' + btn('Взять · ' + hirePrice(a) + ' ' + img('veg'), 'recruit()', '', !housing() || g.r[0] < hirePrice(a), 'primary') + btn('Прогнать', 'confirmRefusal()') + '</div>');
}

function confirmRefusal(){
  if(!g.guest)return;
  menu('Отправить гостя домой?',btn('Вернуться','guest()')+btn('Да, прогнать','refuseGuest()'));
}

function pickRole(i) {
  if (g.guest?.skill[i]) {
    g.guest.role = i;
    guest();
  }
}

function person(id) {
  let p = obj(id);
  if (!p) return;
  menu(p.name + ' · ' + jobs[p.j], '<p>Жильё · '+(obj(p.home)?'ур. '+obj(p.home).lv:'нет')+' · '+(obj(p.site)?defs[obj(p.site).k][0]:p.j===4?'Охрана':p.j===3?'Торговля':'нет рабочего места')+'</p>'+ '<p>'+rankText(p)+' · Здоровье ' + Math.ceil(p.hp) + ' / ' + p.m + ' · ' + (p.state || 'На месте') + '</p>' + p.skill.map((n, j) => n ? btn(img(toolsArt[j]) + tasks[j], 'change(' + id + ',' + j + ')', '' + n, p.j === j) : '').join('') + btn('Все жители', 'people()'));
}

const occupants=id=>g.p.filter(p=>p.home===id);
const destinations=p=>g.b.filter(b=>b.k==='home'&&b.id!==p.home&&occupants(b.id).length<b.lv);
function tentPanel(b,u,danger){
  const id=b.id, residents=occupants(id);
  let s='<div class="tentStats"><b>Ур. '+b.lv+'</b><span>'+img('folk')+residents.length+'/'+b.lv+'</span><span>'+img('shield')+Math.ceil(b.hp)+'/'+b.m+'</span><span>'+img('build')+(6-b.lv)+' с</span></div>';
  for(const p of residents){
    s+='<details class="tenant"><summary>'+img('p'+p.j+'_0')+'<b>'+p.name+'</b><span>· '+jobs[p.j]+' · '+p.skill[p.j]+'</span><span>'+img('heart')+Math.ceil(p.hp)+'/'+p.m+'</span></summary><div class="pair">'+
      btn('Прогнать','expel('+p.id+')')+btn('Перевести','relocate('+p.id+')')+'</div></details>';
  }
  if(!residents.length)s+='<p>Свободная палатка</p>';
  if(b.hp<b.m)s+=btn('Ремонт +50','fix('+id+')',fight()?'После боя':price(repair(b)),fight()||!can(repair(b)));
  const hint=danger?'Под угрозой':u?price(u[0]):b.lv===4?'Максимум':'Палатка шамана · ур. '+(b.lv+1);
  s+='<div class="pair">'+btn('Улучшить','improve('+id+')',hint,!u||danger||!can(u[0]),'primary')+
    btn('Снести','removeB('+id+')',fight()||danger?'Под угрозой':'',fight()||danger)+'</div>';
  menu('Жилая палатка №'+tentNumber(b),s);
}
function tentNumber(b){return g.b.filter(t=>t.k==='home').indexOf(b)+1;}
function expel(id,confirm=false){
  const p=g.p.find(p=>p.id===id);
  if(!p)return people();
  if(!confirm)return menu('Прогнать жителя?', '<p>'+p.name+' · '+jobs[p.j]+'</p>'+btn('Прогнать','expel('+id+',true)')+btn('Отмена','info('+p.home+')'));
  if(preferred===p)preferred=null;
  g.p=g.p.filter(a=>a!==p);
  assign();save();hud();info(p.home);
}
function relocate(id,target){
  const p=g.p.find(a=>a.id===id);
  if(!p)return people();
  const options=destinations(p),to=options.find(t=>t.id===target);
  if(to){
    p.home=to.id;
    p.next=null;
    p.hidden=false;
    p.state="В пути";
    assign();save();info(to.id);return;
  }
  let s=options.map(t=>btn(img(36)+' №'+tentNumber(t)+' · Ур. '+t.lv,'relocate('+id+','+t.id+')',img('folk')+occupants(t.id).length+'/'+t.lv)).join('');
  if(!s)s='<p>Нет свободных мест. Улучшите палатку или постройте ещё одну.</p>'+btn('Строительство','build()');
  menu('Перевести · '+p.name,s+btn('Назад','info('+p.home+')'));
}
