import {LEVELS,PLAY_ORDER,levelNumber} from '../level-catalog.js';
import {objectives,starLabel} from './objectives.js';

export function levelRows(currentId,getRecord){
  return PLAY_ORDER.map(level=>{
    const record=getRecord(level);
    return {
      level,id:level.id,name:level.name,number:levelNumber(level),difficulty:level.difficulty,
      available:!!level.implemented,current:level.id===currentId,score:record?.score||null,
      passed:!!(record?.passed||record?.legacy?.passed),
      stars:record?.stars||0,objectives:objectives(level,record||{}),
      fewestShots:record?.fewestShots||0,legacy:record?.legacy
    };
  });
}

export function levelProgress(rows){
  const passed=rows.filter(r=>r.passed).length;
  const stars=rows.reduce((count,r)=>count+r.stars,0);
  return '已通关 '+passed+' / '+rows.length+'　星星 '+stars+' / '+(rows.length*3);
}

function span(className,text){
  const el=document.createElement('span');
  el.className=className;
  el.textContent=text;
  return el;
}

export function mountLevelPicker(root,{getRecord,onSelect,onVisibility}){
  const overlay=document.createElement('div');
  overlay.className='level-overlay hidden';
  overlay.innerHTML=`
    <section class="level-panel" role="dialog" aria-modal="true" aria-labelledby="level-picker-title" aria-describedby="level-progress">
      <div class="level-panel-header">
        <div>
          <h2 id="level-picker-title">关卡选择</h2>
          <p id="level-progress"></p>
          <p id="old-record-note" hidden>保留旧版通关，星数仅统计新版</p>
        </div>
        <button type="button" class="blue level-close" aria-label="关闭关卡列表">×</button>
      </div>
      <div class="level-list"></div>
    </section>`;
  root.append(overlay);
  const list=overlay.querySelector('.level-list'),closeButton=overlay.querySelector('.level-close');
  let opened=false,currentId=null,returnFocus=null;

  function levelButton(row){
    const b=document.createElement('button');
    b.type='button';
    b.className='level-row'+(row.current?' current':'')+(!row.available?' unavailable':'');
    b.disabled=!row.available;
    b.dataset.levelId=row.id;
    if(row.current)b.setAttribute('aria-current','true');
    const number=span('level-number',String(row.number).padStart(2,'0'));
    const detail=span('level-detail','');
    detail.append(span('level-name',row.name));
    const {goal,par,deep}=row.level;
    detail.append(span('level-targets',goal+'% 通关 · '+par+' 发巧拆 · '+deep+'% 深拆'));
    if(row.fewestShots)detail.append(span('level-award',row.fewestShots===1?'一击奇迹':'最少 '+row.fewestShots+' 发通关'));
    if(row.legacy){
      const old=row.legacy;
      const status=old.passed?'已通关 · '+old.stars+' 星':'未通关';
      detail.append(span('level-legacy','旧版 '+status+' · '+old.score+' 分'));
    }
    const record=span('level-row-score','');
    if(row.stars){
      const marks=span('level-stars',row.objectives.map(star=>star.lit?'★':'☆').join(''));
      marks.setAttribute('role','img');
      marks.setAttribute('aria-label',row.objectives.map(starLabel).join('，'));
      record.append(marks);
    }else{
      const label=document.createElement('small');
      label.textContent=row.available?(row.current?'当前关卡':'最高分'):'尚未开放';
      record.append(label);
    }
    const value=document.createElement('b');
    value.textContent=row.available?(row.score??'—'):'—';
    if(row.score)value.setAttribute('aria-label','本关最高分 '+row.score);
    record.append(value);
    b.append(number,detail,record);
    b.addEventListener('click',()=>{
      close();
      if(!row.current)onSelect(LEVELS.indexOf(row.level));
    });
    return b;
  }

  function render(){
    const rows=levelRows(currentId,getRecord);
    overlay.querySelector('#level-progress').textContent=levelProgress(rows);
    overlay.querySelector('#old-record-note').hidden=!rows.some(row=>row.legacy);
    list.replaceChildren();
    for(const [i,title] of ['入门','进阶','挑战'].entries()){
      const group=document.createElement('div');
      group.className='level-group';
      const heading=document.createElement('h3');
      heading.textContent=title;
      group.append(heading);
      for(const row of rows.filter(r=>r.difficulty===i+1))group.append(levelButton(row));
      list.append(group);
    }
  }
  function open(id){
    if(opened)return;
    currentId=id;
    returnFocus=document.activeElement;
    render();
    opened=true;
    overlay.classList.remove('hidden');
    onVisibility(true);
    closeButton.focus({preventScroll:true});
    list.querySelector('.current')?.scrollIntoView({block:'nearest'});
  }
  function close(){
    if(!opened)return;
    opened=false;
    overlay.classList.add('hidden');
    onVisibility(false);
    returnFocus?.focus({preventScroll:true});
  }
  closeButton.addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  overlay.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();close();}
    if(e.key==='Tab'){
      const buttons=overlay.querySelectorAll('button:not(:disabled)'),last=buttons[buttons.length-1];
      if(e.shiftKey&&document.activeElement===closeButton){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();closeButton.focus();}
    }
  });
  function refresh(){
    if(!opened)return;
    const id=document.activeElement?.dataset.levelId;
    const top=list.scrollTop;
    render();
    list.scrollTop=top;
    if(id)list.querySelector('[data-level-id="'+id+'"]')?.focus({preventScroll:true});
  }
  return {open,close,refresh,get isOpen(){return opened;}};
}
