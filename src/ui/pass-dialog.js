import {LEVELS,levelNumber,nextLevelIndex} from '../level-catalog.js';
import {POINTS_PER_TENTH,STAR_BONUS} from '../scoring.js';
import {objectives,formatRate,starLabel} from './objectives.js';

export function passSummary(index,result,best,persistent=true){
  const level=LEVELS[index];
  if(!level||!result?.passed)return null;
  const goals=objectives(level,result);
  const breakdown=['拆除 '+result.tenths*POINTS_PER_TENTH];
  if(result.quick)breakdown.push(level.par+' 发内 '+level.goal+'% +'+STAR_BONUS);
  if(result.deep)breakdown.push(level.deepShots+' 发内 '+level.deep+'% +'+STAR_BONUS);
  const deepLeft=level.deepShots-result.shots;
  const rule=result.deep&&result.quick?(result.tenths===1000?'全部拆除 · 满分达成':'三星达成 · 继续拆除还能提高得分'):
    !result.deep&&deepLeft>0?'再拆 '+formatRate(level.deep*10-result.tenths)+' 可点亮 '+level.deepShots+' 发内 '+level.deep+'% 并加 '+STAR_BONUS+' 分（还剩 '+deepLeft+' 发）':
    !result.deep&&!result.quick?'重试时 '+level.par+' 发内通关并拆到 '+level.deep+'% 可集齐三星':
    !result.deep?'重试时 '+level.deepShots+' 发内拆到 '+level.deep+'% 可获第三颗星并加 '+STAR_BONUS+' 分':
    '重试时 '+level.par+' 发内通关可集齐三星';
  const action=result.deep&&result.quick?'再挑战':
    !result.deep&&deepLeft>0?'继续拆到 '+level.deep+'%':
    !result.quick?'重试 · '+level.par+' 发内通关':'重试挑战';
  return {...result,name:level.name,number:levelNumber(level),goals,action,rule,retry:result.deep||deepLeft<=0,
    breakdown:breakdown.join(' · '),best:Math.max(result.score,best?.score||0),persistent,
    next:nextLevelIndex(index)};
}
const STAR_ART=`
<svg class="pass-defs" width="0" height="0" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="pass-star-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffec8e"/><stop offset=".46" stop-color="#ffc232"/><stop offset="1" stop-color="#ee930e"/></linearGradient>
<linearGradient id="pass-star-gold-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e39a19"/><stop offset="1" stop-color="#b56708"/></linearGradient>
<linearGradient id="pass-star-pale" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffef8"/><stop offset=".5" stop-color="#f7eedb"/><stop offset="1" stop-color="#e8d4ae"/></linearGradient>
<linearGradient id="pass-star-pale-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2c489"/><stop offset="1" stop-color="#c5a166"/></linearGradient>
<symbol id="pass-star-lit" viewBox="0 0 100 100">
<path d="M50 11 61.8 36.8 89 40.3 69 60.2 74.1 87.2 50 74 25.9 87.2 31 60.2 11 40.3 38.2 36.8Z" fill="url(#pass-star-gold)" stroke="url(#pass-star-gold-edge)" stroke-width="9" stroke-linejoin="round" paint-order="stroke"/>
<path d="M50 19 58.6 38.3 79.6 40.8 64.2 56 68.6 76.6 50 66.4 31.4 76.6 35.8 56 20.4 40.8 41.4 38.3Z" fill="#ffe36e" opacity=".5"/>
<path d="M36.5 38.5Q41 30.5 51 27.5Q46.5 34.5 45.5 43.5Z" fill="#fff" opacity=".72"/>
<circle cx="34.5" cy="47" r="2.4" fill="#fff" opacity=".65"/>
</symbol>
<symbol id="pass-star-dim" viewBox="0 0 100 100">
<path d="M50 11 61.8 36.8 89 40.3 69 60.2 74.1 87.2 50 74 25.9 87.2 31 60.2 11 40.3 38.2 36.8Z" fill="url(#pass-star-pale)" stroke="url(#pass-star-pale-edge)" stroke-width="9" stroke-linejoin="round" paint-order="stroke"/>
<path d="M36.5 38.5Q41 30.5 51 27.5Q46.5 34.5 45.5 43.5Z" fill="#fff" opacity=".8"/>
</symbol>
<symbol id="pass-sprig" viewBox="0 0 64 44">
<path d="M6 38Q22 36 38 22T60 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
<g fill="currentColor">
<path d="M13 35Q7 27 16 24Q19 31 13 35Z"/>
<path d="M21 31Q20 22 29 21Q30 28 21 31Z"/>
<path d="M30 25Q31 16 40 16Q40 23 30 25Z"/>
<path d="M40 18Q43 9 52 11Q50 18 40 18Z"/>
<path d="M19 37Q28 41 34 34Q27 31 19 37Z" opacity=".8"/>
<path d="M29 31Q38 34 44 26Q36 24 29 31Z" opacity=".8"/>
<path d="M39 23Q48 25 54 17Q46 16 39 23Z" opacity=".8"/>
</g>
</symbol>
</defs>
</svg>`;
const CROWN_IC='<svg class="pass-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 8.4 7.6 12 12 4.8 16.4 12 21 8.4 19.1 18H4.9L3 8.4Z" fill="currentColor"/><rect x="4.6" y="19" width="14.8" height="2.4" rx="1.2" fill="currentColor"/><circle cx="3" cy="6.8" r="1.5" fill="currentColor"/><circle cx="12" cy="3.4" r="1.6" fill="currentColor"/><circle cx="21" cy="6.8" r="1.5" fill="currentColor"/></svg>';
const SHOT_IC='<svg class="pass-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2.3"/><circle cx="11" cy="13" r="4.2" fill="none" stroke="currentColor" stroke-width="2.1"/><circle cx="11" cy="13" r="1.5" fill="currentColor"/><path d="M11 13 19.4 4.6M15.2 4.6h4.2v4.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const RATE_IC='<svg class="pass-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3 21 7.8 12 12.6 3 7.8 12 3Z" fill="currentColor"/><path d="M4.6 11.5 12 15.4l7.4-3.9M4.6 15.3 12 19.2l7.4-3.9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SPRIG='<svg class="pass-sprig" viewBox="0 0 64 44" aria-hidden="true" focusable="false"><use href="#pass-sprig"></use></svg>';

function starsMarkup(goals){
  return goals.map((star,i)=>{
    const name=star.lit?'lit':'dim';
    return '<span class="pass-star '+(i===1?'is-center ':'')+'is-'+name+'"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="#pass-star-'+name+'"></use></svg></span>';
  }).join('');
}

// The score is committed before presenting this dialog. The close button
// always keeps the current building, including after three stars.
export function mountPassDialog(root,{menuButton,onVisibility,onNext,onRetry}){
  const overlay=document.createElement('div');
  overlay.className='pass-overlay hidden';
  overlay.innerHTML=STAR_ART+`
    <section class="pass-panel" role="dialog" aria-modal="true" aria-labelledby="pass-title" aria-describedby="pass-name pass-objectives pass-rule pass-storage" tabindex="-1">
      <div class="pass-stage">
        <i class="pass-burst" aria-hidden="true"></i><i class="pass-spark s1" aria-hidden="true"></i><i class="pass-spark s2" aria-hidden="true"></i><i class="pass-spark s3" aria-hidden="true"></i>
        <div class="pass-stars" id="pass-stars" aria-hidden="true"></div>
        <div class="pass-ribbon">
          <i class="pass-ribbon-tail left" aria-hidden="true"></i><i class="pass-ribbon-tail right" aria-hidden="true"></i>
          <div class="pass-ribbon-band">${SPRIG}<h2 id="pass-title">挑战成功</h2>${SPRIG}</div>
        </div>
      </div>
      <button type="button" id="pass-close" class="pass-close" aria-label="关闭成绩，继续拆除">×</button>
      <p id="pass-name" class="pass-name"></p>
      <div class="pass-score">
        <span class="pass-score-tab">本局得分</span>
        <div class="pass-score-main"><i class="pass-branch left">${SPRIG}</i><strong id="pass-score"></strong><i class="pass-branch right">${SPRIG}</i></div>
        <small class="pass-target-pill" id="pass-target"></small>
      </div>
      <div id="pass-objectives" class="objectives pass-objectives" role="group" aria-label="本局星级">
        <span id="pass-objective-0" role="img"></span>
        <span id="pass-objective-1" role="img"></span>
        <span id="pass-objective-2" role="img"></span>
      </div>
      <div class="pass-stats">
        <div><span class="pass-stat-label">${CROWN_IC}历史最高</span><b id="pass-best"></b></div>
        <div><span class="pass-stat-label">${SHOT_IC}发射</span><b id="pass-shots"></b></div>
        <div><span class="pass-stat-label">${RATE_IC}拆除率</span><b id="pass-rate"></b></div>
      </div>
      <p id="pass-rule" class="pass-rule"></p>
      <p id="pass-storage" hidden></p>
      <div class="pass-actions">
        <button type="button" class="wood" id="pass-continue"></button>
        <button type="button" class="blue" id="pass-next">下一关</button>
      </div>
    </section>`;
  root.append(overlay);
  const panel=overlay.querySelector('.pass-panel'), el=id=>overlay.querySelector('#pass-'+id);
  const stay=el('continue'),next=el('next'),close=el('close');
  let open=false,summary=null,animation=null,guideTimer=null;

  function clearGuide(){
    clearTimeout(guideTimer);
    menuButton.classList.remove('level-guide');
  }
  function reset(){
    const wasOpen=open;
    open=false;
    summary=null;
    animation?.cancel();
    animation=null;
    clearGuide();
    overlay.classList.remove('flying');
    overlay.classList.add('hidden');
    panel.inert=false;
    if(wasOpen){
      onVisibility(false);
      menuButton.focus({preventScroll:true});
    }
  }
  function show(data){
    if(open||!data)return false;
    clearGuide();
    render(data);
    overlay.classList.remove('hidden');
    open=true;
    onVisibility(true);
    stay.focus({preventScroll:true});
    return true;
  }
  function render(data){
    if(!data||animation)return;
    if(summary&&summary.score===data.score&&summary.best===data.best&&summary.number===data.number&&
      summary.shots===data.shots&&summary.quick===data.quick&&summary.miracle===data.miracle&&summary.persistent===data.persistent)return;
    if(!summary||summary.stars!==data.stars||summary.quick!==data.quick){
      el('stars').innerHTML=starsMarkup(data.goals);
    }
    summary=data;
    el('name').textContent='第'+String(data.number).padStart(2,'0')+'关 · '+data.name;
    el('title').textContent=data.miracle?'一击奇迹':data.stars===3?'拆解大师':'挑战成功';
    el('score').textContent=data.score;
    el('target').textContent=data.breakdown;
    el('best').textContent=data.best;
    el('shots').textContent=data.shots+' 次';
    el('rate').textContent=formatRate(data.tenths);
    el('rule').textContent=data.rule;
    el('storage').hidden=data.persistent;
    el('storage').textContent=data.persistent?'':'本次成绩仅在当前页面保留';
    data.goals.forEach((star,i)=>{
      const node=el('objective-'+i);
      node.textContent=star.label;
      node.classList.toggle('lit',star.lit);
      node.setAttribute('aria-label',starLabel(star));
    });
    stay.textContent=data.action;
    next.textContent=data.next===null?'选择关卡':'下一关';
    next.setAttribute('data-next',data.next===null?'0':'1');
  }
  function continuePlaying(){
    if(!open||animation)return;
    const a=panel.getBoundingClientRect(),b=menuButton.getBoundingClientRect();
    const guide=()=>{
      reset();
      menuButton.classList.add('level-guide');
      guideTimer=setTimeout(clearGuide,2800);
    };
    if(!panel.animate||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||!a.width||!b.width){
      guide();
      return;
    }
    // Stay modal until the card has left the screen, including during fast taps.
    overlay.classList.add('flying');
    panel.inert=true;
    const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2;
    const scale=Math.min(.18,b.width/a.width,b.height/a.height);
    const flight=panel.animate([
      {transform:'translate(0,0) scale(1)',opacity:1},
      {transform:'translate('+dx*.62+'px,'+dy*.55+'px) scale(.48)',opacity:.94,offset:.62},
      {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',opacity:0}
    ],{duration:480,easing:'cubic-bezier(.22,.75,.27,1)',fill:'forwards'});
    animation=flight;
    const finish=()=>{if(flight===animation)guide();};
    flight.finished.then(finish,finish);
  }
  close.addEventListener('click',continuePlaying);
  stay.addEventListener('click',()=>{
    if(!open||animation)return;
    if(!summary.retry)return continuePlaying();
    reset();
    onRetry();
  });
  next.addEventListener('click',()=>{
    if(!open||animation)return;
    const index=summary.next;
    reset();
    onNext(index);
  });
  overlay.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();continuePlaying();}
    if(e.key==='Tab'&&((e.shiftKey&&document.activeElement===close)||(!e.shiftKey&&document.activeElement===next))){
      e.preventDefault();
      (e.shiftKey?next:close).focus();
    }
  });
  return {show,reset,clearGuide,refresh(data){if(open)render(data);},get isOpen(){return open;}};
}
