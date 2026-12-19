// Physical indices and IDs are stable across changes to the player's itinerary.
// par = shots allowed for the quick star (G%); deepShots = shots allowed for the deep star (H%).
export const LEVEL_PLAN = [
  {id:'arc-triomphe', module:'arc-de-triomphe', name:'凯旋门', goal:75, par:3, deep:80, deepShots:4, difficulty:2},
  {id:'parthenon', module:'parthenon', name:'帕特农神庙', goal:75, par:3, deep:80, deepShots:3, difficulty:2},
  {id:'colosseum', module:'colosseum', name:'古罗马斗兽场', goal:70, par:4, deep:85, deepShots:5, difficulty:1},
  {id:'angkor-wat', module:'angkor', name:'吴哥窟', goal:75, par:5, deep:85, deepShots:6, difficulty:3},
  {id:'tower-bridge', module:'tower-bridge', name:'伦敦塔桥', goal:70, par:3, deep:85, deepShots:4, difficulty:1},
  {id:'himeji', module:'himeji', name:'姬路城', goal:75, par:4, deep:82, deepShots:5, difficulty:2},
  {id:'taj-mahal', module:'taj-mahal', name:'泰姬陵', goal:70, par:4, deep:85, deepShots:5, difficulty:1},
  {id:'neuschwanstein', module:'neuschwanstein', name:'新天鹅堡', goal:75, par:5, deep:82, deepShots:5, difficulty:3},
  {id:'saint-basil', module:'saint-basil', name:'圣瓦西里大教堂', goal:75, par:5, deep:82, deepShots:5, difficulty:3},
  {id:'notre-dame', module:'notre-dame', name:'巴黎圣母院', goal:75, par:4, deep:85, deepShots:5, difficulty:2}
].map(level=>({...level,implemented:true}));
export const LEVELS = LEVEL_PLAN.filter(level=>level.implemented);

const itinerary = ['tower-bridge','taj-mahal','colosseum','arc-triomphe','notre-dame',
  'parthenon','himeji','angkor-wat','neuschwanstein','saint-basil'];
export const PLAY_ORDER = itinerary.map(id=>LEVELS.find(level=>level.id===id)).filter(Boolean);
export const levelNumber = level=>PLAY_ORDER.findIndex(item=>item.id===level.id)+1;
export const FIRST_LEVEL = LEVELS.indexOf(PLAY_ORDER[0]);
export function nextLevelIndex(index){
  const next = PLAY_ORDER[PLAY_ORDER.indexOf(LEVELS[index])+1];
  return LEVELS[index] && next ? LEVELS.indexOf(next) : null;
}
