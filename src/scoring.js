// One tenth of one percentage point is the smallest displayed and scored unit.
// Only confirmed progress is supplied here. Stars belong to the same attempt.
export const RULE_VERSION = 4;
export const STAR_BONUS = 1500;
export const POINTS_PER_TENTH = 7;

export function assess(level, {shots=0, tenths=0, quickTenths=0, deepTenths=0, passShot=0}={}){
  if (!shots) tenths=quickTenths=deepTenths=passShot=0;
  const passed = tenths >= level.goal*10;
  const quick = passed && quickTenths >= level.goal*10;
  const deep = deepTenths >= level.deep*10;
  const stars = Number(passed) + Number(quick) + Number(deep);
  const score = tenths*POINTS_PER_TENTH + (Number(quick)+Number(deep))*STAR_BONUS;
  return {shots,tenths,quickTenths,deepTenths,passShot,rate:tenths/10,score,
    passed,quick,deep,stars,miracle:passed && passShot===1};
}

export function betterAttempt(next, previous){
  if (!previous || next.score!==previous.score) return !previous || next.score>previous.score;
  if (next.passShot!==previous.passShot) return next.passShot<previous.passShot;
  return next.shots<previous.shots;
}
