// Keep the same order and meaning in the HUD, results and level list.
// Stars are listed from easiest to hardest: clear at all, clear within par
// shots, clear the deep target inside its own shot window. A slow clear only
// keeps the first star and its confirmed demolition points.
export function objectives(level,result){
  return [
    {label:'通关 '+level.goal+'%', lit:result.passed},
    {label:level.par+' 发内 '+level.goal+'%', lit:result.quick},
    {label:level.deepShots+' 发内 '+level.deep+'%', lit:result.deep}
  ];
}

export function formatRate(tenths){
  return (tenths/10).toFixed(1)+'%';
}

export function starLabel(star){
  return star.label+(star.lit?'，已获得':'，未获得');
}
