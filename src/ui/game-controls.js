import {levelNumber} from '../level-catalog.js';
import {objectives,formatRate,starLabel} from './objectives.js';

const pad=n=>String(n).padStart(2,'0');
function text(el,value){
  const next=String(value);
  if(el.textContent!==next)el.textContent=next;
}

export function roundFeedback({level,result,settling,pendingCount,message}){
  if(result.tenths===1000)return '已全部拆除';
  if(message)return message;
  if(!result.shots)return '点击积木发射 · 滑动旋转';
  if(result.deep)return result.quick?'三星达成 · 继续拆除可提高得分':'重试时在 '+level.par+' 发内通关可集齐三星';
  if(result.passed){
    const deepLeft=level.deepShots-result.shots;
    return deepLeft>0?'已通关 · 再拆 '+formatRate(level.deep*10-result.tenths)+' 可点亮 '+level.deepShots+' 发内 '+level.deep+'%（还剩 '+deepLeft+' 发）':
      '已通关 · 重试时 '+level.deepShots+' 发内拆到 '+level.deep+'% 可获第三颗星';
  }
  const left=level.par-result.shots;
  if((settling||pendingCount)&&left===0)return '连锁中 · 等积木落稳再补射';
  if(pendingCount)return '积木松动中 · 稳定脱位后计分';
  const gap='再拆 '+formatRate(level.goal*10-result.tenths)+' 过关';
  return left>0?gap+' · '+level.par+' 发内通关还剩 '+left+' 发':gap+' · 不限发数';
}

export function mountGameControls(root,{onRetry,onOpenLevels}){
  const header=document.createElement('header');
  header.className='hud';
  header.innerHTML=`
    <div class="challenge-hud">
      <div class="score-row">
        <div class="score-cell shot-count"><span class="metric-label"><i class="metric-icon metric-shot" aria-hidden="true"></i>发射</span><b id="shots">0</b></div>
        <div class="score-cell collapse-rate"><span class="metric-label"><i class="metric-icon metric-layers" aria-hidden="true"></i>已拆</span><b id="collapse">0</b></div>
        <div class="score-cell current-score"><span class="metric-label"><i class="metric-icon metric-crown" aria-hidden="true"></i><span id="score-label">本局得分</span></span><b id="score">0</b></div>
      </div>
      <div class="objectives" role="group" aria-label="本关星级目标">
        <span id="objective-0" role="img"></span>
        <span id="objective-1" role="img"></span>
        <span id="objective-2" role="img"></span>
      </div>
    </div>
    <span id="goal" class="sr-only" role="status" aria-live="polite"></span>
    <div id="round-status" class="round-status" hidden>
      <span id="status-message" role="status" aria-live="polite"></span>
      <button type="button" id="dismiss-status" aria-label="收起提示">×</button>
    </div>`;
  const footer=document.createElement('footer');
  footer.className='game-footer';
  const laurel='<span class="laurel" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  footer.innerHTML=`
    <button type="button" id="restart" class="nav-control restart-control" aria-label="重新挑战"><span class="restart-icon" aria-hidden="true"></span></button>
    <div class="building-caption"><span class="caption-line"></span>${laurel}<span id="levelTitle"></span>${laurel}<span class="caption-line"></span></div>
    <button type="button" id="switch-build" class="nav-control level-control" aria-label="查看关卡列表" aria-haspopup="dialog" aria-expanded="false">
      <span class="menu-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span id="levelNo"></span>
    </button>`;
  root.append(header,footer);
  const el=id=>root.querySelector('#'+id);
  const menuButton=el('switch-build'), restart=el('restart'), notice=el('notice');
  const title=el('levelTitle'), number=el('levelNo'), shots=el('shots'), rate=el('collapse');
  const score=el('score'), scoreLabel=el('score-label'), goal=el('goal');
  const stars=[el('objective-0'),el('objective-1'),el('objective-2')];
  const status=el('round-status'), statusText=el('status-message'), dismiss=el('dismiss-status');
  let dismissed=false, lastStatus='';
  restart.addEventListener('click',onRetry);
  menuButton.addEventListener('click',onOpenLevels);
  dismiss.addEventListener('click',()=>{
    dismissed=true;
    status.hidden=true;
    menuButton.focus({preventScroll:true});
  });
  return {
    menuButton,
    update(state){
      const {level,result,sceneReady,rebuilding,buildError,persistent,recordBroken,timedOut}=state;
      text(number,'第'+pad(levelNumber(level))+'关');
      text(title,level.name);
      title.classList.toggle('long-title',level.name.length>5);
      text(shots,String(result.shots));
      text(rate,result.tenths?formatRate(result.tenths):'0');
      text(score,result.score);
      text(scoreLabel,recordBroken&&persistent?'新纪录':'本局得分');
      score.classList.toggle('is-record',!!(recordBroken&&persistent));
      const goals=objectives(level,result);
      goals.forEach((star,i)=>{
        text(stars[i],star.label);
        stars[i].classList.toggle('lit',star.lit);
        const label=starLabel(star);
        if(stars[i].getAttribute('aria-label')!==label)stars[i].setAttribute('aria-label',label);
      });
      text(goal,goals.filter(star=>star.lit).map(star=>star.label+'已达成').join('，'));
      text(notice,roundFeedback(state));
      notice.classList.toggle('is-guide',!result.shots);
      restart.disabled=menuButton.disabled=!!rebuilding||!sceneReady;
      // Keep floating messages outside the measured HUD so the camera never
      // changes its fit during the round.
      const note=buildError||(rebuilding&&sceneReady?'正在重建积木…':
        timedOut?'仍在落稳 · 暂计 '+result.score+' 分':
        !persistent&&result.shots?'本次成绩仅在当前页面保留':'');
      const statusKind=timedOut?'timeout':note;
      if(statusKind!==lastStatus){lastStatus=statusKind;dismissed=false;}
      text(statusText,note);
      status.hidden=!note||dismissed;
      dismiss.hidden=!!buildError||!!rebuilding;
    },
    setDialogOpen(open){header.inert=open;footer.inert=open;},
    setMenuOpen(open){menuButton.setAttribute('aria-expanded',String(open));header.inert=open;footer.inert=open;}
  };
}
