// Keep the same order and meaning in the HUD, results and level list.
// The deep-clear star needs H% inside its own shot window; a slow clear only
// keeps the pass star and its confirmed demolition points.
export function objectives(level,result){
  return [
    {label:'通关 '+level.goal+'%', lit:result.passed},
    {label:'巧拆 '+level.par+' 发内', lit:result.quick},
    {label:'深拆 '+level.deepShots+' 发内·'+level.deep+'%', lit:result.deep}
  ];
}

export function formatRate(tenths){
  return (tenths/10).toFixed(1)+'%';
}

export function starLabel(star){
  return star.label+(star.lit?'，已获得':'，未获得');
}
