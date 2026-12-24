const test=require('node:test')
const assert=require('node:assert/strict')
function load(page, cut, names) {
 const html=require('node:fs').readFileSync(__dirname+'/docs/'+page+'.html','utf8')
 const script=html.split('<script>')[1].split(cut)[0]
 const document={getElementById:()=>({})}
 return require('node:vm').runInNewContext(script+';({'+names+'})',{document})
}
const {evaluateLot,historyRows}=load('stopguard','function render()', 'evaluateLot,historyRows')
test('An added lot has different reward and risk at a common stop',()=>{
 const lot=stop=>evaluateLot(50,105,stop,115,50,1,0,0)
 assert.equal(lot(95).risk,500)
 assert.equal(lot(102).risk,150)
 assert.equal(lot(95).ratio,1)
 assert.equal(lot(102).ratio,10/3)
 assert.equal(evaluateLot(10,90,95,80,10,-1,1,1).risk,70)
 assert.throws(()=>evaluateLot(2,90,95,80,3,-1,0,0))
})
test('Coverage time does not extend past last observation',()=>{
 const rows=historyRows('utc,position,covered\n2026-02-01T10:00:00Z,150,100\n2026-02-01T10:10:00Z,150,?')
 assert.equal(rows[0][2],'10')
 assert.equal(rows[1][1],'Unknown')
})
const {bridge}=load('balancebridge','function render()', 'bridge')
test('Transfers stay separate by asset and exact decimal totals are preserved',()=>{
 const a=bridge('account,asset,opening,closing\na,X,1,0.7\nb,X,0,0.3','ref,account,asset,type,amount\n1,a,X,transfer,-0.3\n1,b,X,transfer,0.3')
 assert.equal(a.issues.length,0)
 assert.equal(a.accounts[0].gap,'0')
})
test('Duplicate entries quarantined and orphan leg retained',()=>{
 const a=bridge('account,asset,opening,closing\na,X,1,2','ref,account,asset,type,amount\n1,a,X,transfer,-0.3\n2,a,X,fee,-1\n2,a,X,fee,-1')
 assert.equal(a.issues.length,3)
 assert.equal(a.accounts[0].gap,'1.3')
})
const {replay,candles,sample,finer}=load('pathlens','function render()', 'replay,candles,sample,finer')
test('Same trading period gives two possible coarse exits and one finer exit',()=>{
 const a=replay(candles(sample),1,3,5,20,0)
 assert.equal(a.low,-60);assert.equal(a.high,100)
 assert.equal(replay(candles(finer),1,3,5,20,0).low,100)
})
test('Short stop gap and invalid candles',()=>{
 assert.equal(replay([{o:100,h:101,l:100},{o:105,h:106,l:100}],-1,2,4,1,1).low,-6)
 assert.throws(()=>candles(sample.replace('102','90')))
})
const {parse,reconstruct}=load('fillcheck','let report', 'parse,reconstruct')
const feed=rows=>parse('fill_id,symbol,side,qty,price,fee,utc\n'+rows.map(([i,q,p])=>i+',X,buy,'+q+','+p+',0,2026-01-01T00:00:00Z').join('\n'))
test('Exact aggregate, multiple explanations, and shared fills',()=>{
 const a=feed([['1',2,10],['2',3,20]])
 const b=feed([['x',5,16]])
 assert.equal(reconstruct(a,b,1,0).matched,1)
 assert.equal(reconstruct(a,feed([['x',5,16],['y',5,16]]),1,0).matched,0)
 assert.match(reconstruct(feed([['1',2,10],['2',3,20],['3',5,16]]),b,0,0).rows[0][1],/Ambiguous/)
})

