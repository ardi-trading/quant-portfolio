const test=require('node:test')
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync(__dirname+'/docs/fillcheck.html','utf8')
const source=html.split('<script>')[1].split('let report')[0]
const {parse,reconcile}=require('node:vm').runInNewContext(source+';({parse,reconcile})')
const csv='fill_id,symbol,side,qty,price\n'
const row='001,"SIM,USD",BUY,1,123.45678901234567891'
test('decimal normalization preserves long prices',()=>{
 const a=parse(csv+row)
 assert.equal(reconcile(a,parse(csv+row+'0')).matched,1)
 assert.equal(reconcile(a,parse(csv+row+'1')).rows[0][1],'price')
})
test('no guessing on repeated IDs',()=>{
 assert.equal(reconcile(parse(csv+row+'\n'+row),parse(csv+row)).rows[0][1],'Duplicate')
})
test('absences in either direction',()=>{
 assert.equal(reconcile(parse(csv+row),parse(csv+row.replace('001','1'))).rows.length,2)
})
test('reject invalid fields',()=>{
 assert.throws(()=>parse(csv+row.replace('BUY','invalid')))
 assert.throws(()=>parse(csv+row.replace(',1,',',0,')))
})

test('custom header order, semicolons and quoted delimiters',()=>{
 const fields=['qty','symbol','fill_id','price','side']
 const parsed=parse('Units;Asset;Ref;Rate;Action\n1;"A;B";001;100;BUY',fields,';')
 assert.equal(parsed.records.get('001')[0].symbol,'A;B')
 assert.throws(()=>parse('x;y\n1;2',['qty','qty'],';'))
})
