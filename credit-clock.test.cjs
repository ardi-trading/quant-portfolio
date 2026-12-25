const test=require('node:test'),assert=require('node:assert/strict')
const script=require('fs').readFileSync(__dirname+'/docs/credit-clock.html','utf8').split('<script>')[1].split('const $ =')[0]
const context={module:{}}
require('vm').runInNewContext(script,context)
const {series,align,detect,measure,study,median}=context.module.exports
const fixture=()=>Array.from({length:350},(_,i)=>({x:4,p:100+i,d:String(i)}))
test('Join only observed weekdays, reject repeats and impossible dates',()=>{
 const raw='date,value\n2021-01-01,5\n2021-01-02,3\n2021-01-04,.'
 assert.equal(align(series(raw),series(raw)).length,1)
 assert.throws(()=>series(raw+'\n2021-01-01,6'))
 assert.throws(()=>series(raw+'\n2021-02-29,6'))
})
test('Extremes alone do not confirm. New records extend the clock.',()=>{
 const a=fixture()
 for(let i=126;i<140;i++)a[i].x=i<135?5:5.1
 a[140].x=4.95
 assert.equal(detect(a.slice(0,140)).length,0)
 assert.equal(detect(a)[0].t,140)
 assert.equal(detect(a)[0].peak,135)
})
test('Symmetry and blackout across directions',()=>{
 const a=fixture()
 a[126].x=3;a[129].x=5
 assert.equal(detect(a)[0].sign,-1)
 assert.equal(detect(a).length,1)
 assert.equal(detect(a,{cooldown:1}).length,2)
})
test('A low can predate confirmation while a delayed return remains positive',()=>{
 const a=fixture()
 a[128].p=90
 const r=measure(a,130,1)
 assert.equal(r.offset,-2)
 assert(r.near&&!r.turn)
 assert(Math.abs(r.forward-100*20/232)<1e-9)
 assert.equal(median([-1,4,9,0]),2)
})
test('Do not include unfinished measurements or change past dates on revisions to the future',()=>{
 const a=fixture()
 a[140].x=5;a[340].x=5
 assert.equal(study(a)[1].pending,1)
 assert.equal(study(a)[1].stats.n,1)
 assert.deepEqual(detect(a.slice(0,180)),detect(a).filter(e=>e.t<180))
})
