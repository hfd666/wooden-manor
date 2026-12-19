import {assess,betterAttempt,RULE_VERSION} from './scoring.js';

export const RECORD_KEY='wooden-manor:records:v4';
export const PREVIOUS_RECORD_KEY='wooden-manor:records:v2';
export const LEGACY_RECORD_KEY='wooden-manor:records:v1';

// Reconstruct only the old achievements. A v2 peak cannot tell us which pieces
// were earned by the first P shots, so it can never be submitted as a v3 score.
const previousGoals={
  'arc-triomphe':3300,parthenon:3000,colosseum:4000,'angkor-wat':3500,
  'tower-bridge':3600,himeji:3500,'taj-mahal':3500,neuschwanstein:3600,
  'saint-basil':3400,'notre-dame':3800
};
const positive = n => Number.isSafeInteger(n) && n>0;
function legacyAttempt(level,value){
  if(!positive(value?.shots)||!Number.isInteger(value.rate)||value.rate<=0||value.rate>100)return null;
  const {shots,rate}=value,target=previousGoals[level.id];
  const score=Math.round(10000*(rate/100)**2*(1/(1+.25*(shots-1))));
  const stars=score>=target*1.5?3:score>=target*1.25?2:score>=target?1:0;
  return {shots,rate,score,passed:stars>0,stars};
}

function readAttempt(level,value){
  if(!positive(value?.shots)||!positive(value.tenths)||value.tenths>1000)return null;
  const {shots,tenths,quickTenths,deepTenths,passShot}=value;
  if(!Number.isInteger(quickTenths)||!Number.isInteger(deepTenths)||quickTenths<0||quickTenths>deepTenths||deepTenths>tenths)return null;
  if(shots<=level.par && quickTenths!==tenths)return null;
  if(shots<=level.deepShots && deepTenths!==tenths)return null;
  if(!Number.isSafeInteger(passShot)||passShot<0||passShot>shots)return null;
  const result=assess(level,value);
  if(result.passed!==(passShot>0)||result.quick!==(passShot>0&&passShot<=level.par)||result.deep!==(deepTenths>=level.deep*10))return null;
  return result;
}
function merge(best,attempt,fewest=0){
  const winner=betterAttempt(attempt,best)?attempt:best;
  const candidates=[best?.fewestShots,attempt.passShot,fewest].filter(positive);
  return {...winner,version:RULE_VERSION,fewestShots:candidates.length?Math.min(...candidates):0};
}
function read(storage,key){
  const json=storage.getItem(key);
  if(!json)return {};
  try{return JSON.parse(json) || {};}catch{return {};}
}

export class Records {
  constructor(levels,storage){
    this.levels=levels;
    this.storage=storage;
    this.persistent=!!storage;
    this.data={};
    this.legacy={};
    this.refresh();
  }
  refresh(){
    if(!this.storage)return;
    try{
      const stored=read(this.storage,RECORD_KEY);
      const old=[read(this.storage,LEGACY_RECORD_KEY),read(this.storage,PREVIOUS_RECORD_KEY)];
      for(const level of this.levels){
        const id=level.id;
        for(const file of old){
          const legacy=legacyAttempt(level,file[id]);
          if(legacy && legacy.score>(this.legacy[id]?.score??0))this.legacy[id]=legacy;
        }
        const value=stored[id];
        if(value?.version!==RULE_VERSION)continue;
        const result=readAttempt(level,value);
        if(result)this.data[id]=merge(this.data[id],result,result.passed?value.fewestShots:0);
      }
    }catch{this.persistent=false;}
  }
  get(level){
    const best=this.data[level.id],legacy=this.legacy[level.id];
    if(!legacy)return best??null;
    return {...(best??{...assess(level),fewestShots:0}),legacy};
  }
  save(level,checkpoint){
    const attempt=readAttempt(level,checkpoint);
    if(!attempt)return false;
    this.refresh();
    const previous=this.data[level.id],next=merge(previous,attempt);
    const broken=betterAttempt(attempt,previous);
    if(!broken && next.fewestShots===previous.fewestShots && this.persistent)return false;
    this.data[level.id]=next;
    if(this.storage){
      try{
        this.storage.setItem(RECORD_KEY,JSON.stringify(this.data));
        this.persistent=true;
      }catch{this.persistent=false;}
    }
    return broken;
  }
}
