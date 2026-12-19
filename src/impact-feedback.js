import {Color} from 'three';

const intact=new Color(1,1,1), moving=new Color(1.4,1.08,.64);
const flash=new Color(1.7,1.6,1.12), scored=new Color(.78,.8,.82);
const hint=new Color(1.18,1.5,1.3);

// Only tint the instance for this piece, including its own cladding.
// Persistently tinting shared materials would recolor untouched neighbours.
export class ImpactFeedback {
  constructor(){
    this.expires=0;
    this.text='';
    this.hintUntil=0;
    this.lastGainShot=0;
    this.lastHintShot=0;
  }
  onFire(){
    this.hintUntil=this.expires=0;
  }
  progress(now,previous,result,level){
    if(result.score>previous.score){
      this.lastGainShot=result.shots;
      this.hintUntil=0;
    }
    if(result.stars>previous.stars){
      this.text=result.miracle&&!previous.passed?'一击奇迹！':
        result.stars===3?'三星达成！':
        result.deep&&level?'获得 '+level.deepShots+' 发内 '+level.deep+'%！':
        result.quick&&level?level.par+' 发内 '+level.goal+'%！':'已通关！';
      this.expires=now+1.6;
    }else if(result.score>previous.score && now>=this.expires){
      this.text='拆除 +'+(result.score-previous.score)+' 分';
      this.expires=now+.6;
    }
  }
  settled(now,result){
    if(result.tenths<1000&&result.shots-this.lastGainShot>=2&&result.shots!==this.lastHintShot){
      this.lastHintShot=result.shots;
      this.text='转动圆盘，试试亮起的积木';
      this.expires=this.hintUntil=now+2.2;
    }
  }
  message(now){return now<this.expires?this.text:'';}
  render(now,parts,batch){
    let changed=false;
    for(const p of parts){
      const color=p.state===2?(now<p.flashUntil?flash:scored):
        p.state===1?moving:now<this.hintUntil?hint:intact;
      if(p.tint===color)continue;
      batch.tint(p,color);
      p.tint=color;
      changed=true;
    }
    return changed;
  }
}
