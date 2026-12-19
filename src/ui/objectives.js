// Keep the same order and meaning in the HUD, results and level list.
// Stars are listed from easiest to hardest: clear at all, clear within par
// shots, clear the deep target inside its own shot window. Each label shows
// the live demolition rate counted for that star (0% before the first shot);
// the windowed rates freeze once their shot windows close.
export function objectives(level,result){
  return [
    {label:'通关 '+percent(result?.tenths), lit:!!result?.passed},
    {label:level.par+' 发内 '+percent(result?.quickTenths), lit:!!result?.quick},
    {label:level.deepShots+' 发内 '+percent(result?.deepTenths), lit:!!result?.deep}
  ];
}

export function formatRate(tenths){
  return (tenths/10).toFixed(1)+'%';
}

function percent(tenths){
  const value=Number.isFinite(tenths)?tenths:0;
  return Math.floor(value/10)+'%';
}

export function starLabel(star){
  return star.label+(star.lit?'，已获得':'，未获得');
}
