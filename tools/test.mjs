import assert from 'node:assert/strict'
import '../flight.js'

function simulate(seed, policy, seconds=80, power=1){
  const events=[]
  const f=new Flight(power,seed,key=>events.push(key))
  let prev=0
  for(let n=0; n<120*seconds && f.mode!=='land'; n++){
    policy(f,n)
    f.step(1/120)
    assert(f.meters>=prev)
    assert(Number.isFinite(f.y)&&f.y>=0)
    assert(f.pickups.length<24 && f.litter.length<12)
    assert(f.hearts<=3 && f.hearts>=0)
    prev=f.meters
  }
  assert.equal(f.frenzies,events.filter(e=>e==='fever').length)
  assert.equal(f.hits,events.filter(e=>e==='hit'||e==='crash').length)
  assert(f.perfects<=f.hits)
  assert(f.bestCombo>=f.combo)
  return f
}
const idle=()=>{}
const spam=f=>f.dive()
const skill=(f,n)=>{if(f.perfect || (f.mode==='call' && n%24===0)) f.dive()}
const decline=f=>{if(f.perfect)f.dive()}
for(let seed=1;seed<=24;seed++){
  const a=simulate(seed,idle)
  assert.equal(a.mode,'land')
  assert.equal(a.hits,0)
  assert.equal(a.hearts,0)
  assert.equal(simulate(seed,spam).mode,'land')
  const b=simulate(seed,skill,60,seed/24)
  assert.equal(b.hearts,3)
  assert(b.meters>5000 && b.calls>=3 && b.rejects>=2)
  assert(b.bosses>0 && b.stage===2 && b.frenzies>2)
  const c=simulate(seed,decline,105)
  assert(c.mode==='land' && c.calls>=3 && c.rejects===0)
}
assert(simulate(42,idle,1,1).meters>simulate(42,idle,1,0).meters)
assert.deepEqual(simulate(804,skill,16).meters,simulate(804,skill,16).meters)
console.log('100 simulation runs passed')
