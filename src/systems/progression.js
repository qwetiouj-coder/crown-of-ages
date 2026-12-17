// Keep the profile and the resumable run in a single storage transaction.
const SAVE_KEY = 'shaman-village.4';
let profile = { diamonds: 0, levels: {} };
let storageOK = true;
function persist(run){writeArchive(run);}
function restoreProfile(){loadArchive();}
function save() {
  if (!g.started || screenMode) return;
  persist(g.end ? null : g);
}
function perkPrice(key, level) {
  return Math.ceil(PERKS[key].cost * (1 + level * 0.6 + level * level * 0.12));
}
function buyPerk(key) {
  const item = PERKS[key];
  if (!item || screenMode !== 'shop') return;
  const level = profile.levels[key] || 0;
  const cost = perkPrice(key,level);
  if (level >= item.cap || profile.diamonds < cost) return;
  profile.diamonds -= cost;
  profile.levels[key] = level + 1;
  persist(saved);
  shop(shopTab);
}
function bonus(key) {
  return (g.levels[key] || 0) * PERKS[key].step;
}
function elementalPower(element) {
  return power() * (1 + bonus(element));
}
function income(index) {
  return bonus(INCOME[index]);
}
function hirePrice(candidate) {
  const sum = candidate.skill.reduce((n,value) => n + value, 0);
  return (candidate.rank||0)*6 + (candidate.talent?4:0)+RULES.hireBase + RULES.skillCost * sum + RULES.specialistCost[candidate.j];
}
function reward(run) {
  const rates = RULES.diamonds;
  return (run.wave ? rates.participation : 0) + run.cleared * rates.wave
    + Math.floor(run.kills / rates.enemiesPerGem)
    + (run.cleared === RULES.maxWave ? rates.victory : 0);
}
function finishRun(reason) {
  if (g.end) return;
  g.end = reason;
  g.earned = reward(g);
  profile.diamonds += g.earned;
  saved = null;
  persist(null);
  tone(g.cleared===30?880:110);
  result();
}
