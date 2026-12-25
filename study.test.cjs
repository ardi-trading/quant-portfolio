const test=require('node:test'),assert=require('node:assert/strict')
const read=name=>require('fs').readFileSync(__dirname+'/docs/'+name,'utf8')
const {study,aggregate,measure}=require('./docs/timing.js')
const rows=JSON.parse(read('observations.js').split('const snapshot = ')[1])
const data=rows.map(([d,bp,p])=>({d,x:bp/100,p}))
test('Native and standalone statistical engines agree byte for byte',()=>{
    assert.equal(read('timing.js').trim(),read('credit-lab.html').split('<script>')[1].split('const $ =')[0].trim())
})
test('Snapshot has ordered shared dates, finite costs and positive prices',()=>{
    assert.equal(rows.length,1914)
    rows.forEach(([d,x,p,q],i)=>{
        assert(!i||rows[i-1][0]<d)
        assert([x,p,q].every(Number.isFinite)&&p>0&&q>0)
        assert(![0,6].includes(new Date(d).getUTCDay()))
    })
    assert.deepEqual(rows.filter(r=>r[1]<0).map(r=>r.slice(0,2)),[['2021-05-03',-119]])
})
test('BTC full sample and omission sensitivity',()=>{
    for(const sample of [data,data.filter(r=>r.d!=='2021-05-03')]){
        const {stats:s,base:b}=study(sample)[1]
        assert.deepEqual([s.near,s.n,s.prior],[3,13,7])
        if(sample===data)assert.deepEqual([b.near,b.n],[297,1766])
    }
})
test('Cyclic shift with one price low and one alert excludes original alignment',()=>{
    const placebo=Function('measure',read('research.js').split('const el=')[0]+';return placebo')(measure)
    const prices=[4,3,1,2,3,4].map(p=>({p}))
    const opts={window:1,radius:1,h:1,lag:0,band:0}
    assert.deepEqual(placebo(prices,[{t:2,near:true}],1,opts),{atLeast:0,total:3})
    assert.equal(placebo(prices,[],1,opts),null)
})
test('Sparse monthly case has no qualifying complete highs for the 25 bp rule',()=>{
    const monthly=aggregate(data,'Monthly')
    assert.equal(study(monthly,{window:6,radius:3,h:3,lag:1,band:1,cooldown:3,expiry:2,move:25})[-1].stats.n,0)
})
