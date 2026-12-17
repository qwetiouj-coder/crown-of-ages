// Run rules and permanent upgrades. Keys are stable identifiers in saved profiles.
const RULES = {
  firstWave: 75, rest: 30, warning: 5, maxWave: 30,
  hireBase: 8, skillCost: 4, specialistCost: [0, 0, 0, 8, 12],
  diamonds: { participation: 1, wave: 2, enemiesPerGem: 6, victory: 10 },
  mage: { range: 6, pursuit: 10, cooldown: 1.2, speed: 2.5 },
  startStock: [60, 40, 10, 0, 0],
};
const ELEMENTS = [
  ['fire', 'Огонь', 'flame'], ['water', 'Вода', 'el0'],
  ['air', 'Воздух', 'el1'], ['earth', 'Земля', 'el2'],
  ['dark', 'Тьма', 'el3'], ['light', 'Свет', 'el4'],
];
const INCOME = ['food', 'wood', 'stone', 'gold', 'souls'];
const PERKS = {};
function perk(key, group, title, icon, effect, step, cost, cap = 10) {
  PERKS[key] = {key, group, title, icon, effect, step, cost, cap};
}
perk('hp',0,'Здоровье','veg','+10 к максимуму HP',10,3);
perk('staff',0,'Удар посоха','build','+2 к урону с руки',2,3);
perk('regen',0,'Регенерация','el1','+0,25 HP в секунду',0.25,5);
perk('armor',0,'Броня','shield','−4% урона по шаману',0.04,5);
perk('speed',0,'Быстрый шаг','folk','+5% к скорости',0.05,4,6);
perk('tent',0,'Прочная палатка',37,'+50 HP на любом уровне',50,4);
perk('mage',0,'Наставник','p4_0','+2 к урону магов',2,4);
for (const [key, title, icon] of ELEMENTS) {
  perk(key,1,title,icon,'+10% к урону стихии',0.1,3);
}
perk('food',2,'Еда','veg','+1 за цикл и ручной сбор',1,3);
perk('wood',2,'Дерево','log','+1 за цикл и ручной сбор',1,3);
perk('stone',2,'Камень','ore','+1 за цикл и ручной сбор',1,3);
perk('gold',2,'Золото','coin','+1 за цикл торговца',1,5);
perk('souls',2,'Души','soul','+1 за каждого врага',1,6,5);
