'use strict'
// Rotate the entire event calendar through every eligible offset, keeping clustering.
function placebo(rows,events,sign,opts){
    if(!events.length) return null
    const {window:w,radius:r,lag,h,band}=opts
    const n=rows.length-Math.max(r,lag+h)-w
    const near=Array.from({length:n},(_,i)=>measure(rows,i+w,sign,lag,h,r,band).near)
    const score=events.filter(e=>e.near).length
    let atLeast=0
    for(let shift=1;shift<n;shift++){
        const hits=events.reduce((s,e)=>s+Number(near[(e.t-w+shift)%n]),0)
        if(hits>=score) atLeast++
    }
    return {atLeast,total:n-1}
}

const el=id=>document.getElementById(id)
const settings={
    Daily:[126,10,20,5,2],
    Weekly:[26,4,8,2,1],
    Monthly:[6,2,3,1,1]
}
const percent=x=>(100*x).toFixed(1)+'%'
const signed=x=>x>0?'+'+x:String(x)
const money=p=>'$'+p.toLocaleString('en-US',{maximumFractionDigits:2})
let data,events,sign,span,start,focusEvent,cursor,opts
const graph=el('plot')
function calculate(){
    const frame=el('frame').value
    const [w,expiry,r,band,lag]=settings[frame]
    sign=Number(el('side').value)
    const move=Number(el('move').value)
    opts={window:w,expiry,radius:r,band,lag,h:r,cooldown:r,move}
    const sample=el("exclude").checked?snapshot.filter(r=>r[0]!=="2021-05-03"):snapshot
    data=aggregate(sample.map(row=>({d:row[0],x:row[1]/100,p:row[+el('asset').value]})),frame)
    const result=study(data,opts)[sign]
    events=result.events
    const {stats:s,base,coverage}=result
    const target=sign===1?'low':'high'
    const rate=base.near/base.n
    el('score').innerHTML=s.n?s.near+' <span>of '+s.n+'</span>':'—'
    el('caption').textContent=s.n?'confirmed moves fell within ±'+band+' bars of the local '+target+'.':'No completed moves to score.'
    const bar=(y,label,x)=>'<text x="0" y="'+(y+2)+'">'+label+'</text><rect x="0" y="'+(y+9)+'" width="310" height="8" fill="#e0dfd6"/>'+
        '<rect x="0" y="'+(y+9)+'" width="'+(310*x)+'" height="8" fill="'+(y===12?'#086865':'#81877c')+'"/>'+
        '<text x="310" y="'+(y+2)+'" text-anchor="end">'+percent(x)+'</text>'
    el('ruler').innerHTML='<g font-family="monospace" font-size="13">'+(s.n?bar(12,'Credit turns',s.near/s.n):'')+bar(56,'All eligible dates',rate)+'</g>'
    el('verdict').textContent=s.n?'The '+target+' came before confirmation in '+s.prior+' of '+s.n+' cases. '+(s.prior>s.n/2?'Most of those turns were already behind us.':'Timing alone cannot tell us whether a trade would work.'):'No completed cases. Try a smaller move.'
    const test=placebo(data,events,sign,opts)
    el('chance').textContent=test?'Slide the entire alert calendar by one bar at a time, wrapping at the end. '+percent(test.atLeast/test.total)+' of '+test.total+' shifts did as well or better. This is a timing check, not a probability of future success.':'There are too few cases for the calendar check.'
    el('coverage').textContent='Looking from the other direction, '+coverage.caught+' of '+coverage.total+' unique local '+target+'s had a nearby alert. This counts price turns even when credit stayed quiet.'
    el('episodes').innerHTML=events.map((e,i)=>'<button class="'+(e.near?'near':'')+'" data-i="'+i+'">'+e.date+'　'+signed(e.offset)+'</button>').join('')
    el('episodes').querySelectorAll('button').forEach(b=>b.onclick=()=>inspect(+b.dataset.i))
    el('matrix').innerHTML=[5,10,15,20,25].map(m=>{
        const a=m===move?s:study(data,{...opts,move:m})[sign].stats
        return '<tr class="'+(m===move?'rust':'')+'"><td>'+m+' bp</td><td>'+(a.n?a.near+'/'+a.n:'—')+'</td><td>'+(a.n?a.prior+'/'+a.n:'—')+'</td></tr>'
    }).join('')
    el('sample').textContent=data.length+' shared bars · '+base.n+' eligible dates · '+result.pending+' incomplete alerts excluded.'
    el('protocol').textContent='Use the last shared observation per period. Watch when the spread moves into the outer 10% relative to the previous '+w+' bars. Track the extreme and wait for a '+move+' bp '+(sign===1?'drop from a peak':'rise from a trough')+' within '+expiry+' bars. After either signal, skip the next '+(r-1)+' bars.'
    el('method').textContent='Find the '+target+'est price in the '+(2*r+1)+' bars centered on confirmation. Endpoints count. The future half is visible only in hindsight. Reserve '+lag+' additional bars for the delayed return check. Windows overlap and actual publication times may differ.'
    reset()
}
function reset(){
    start=0
    span=data.length
    focusEvent=null
    cursor=span-1
    el('detail').textContent=events.length?'Pick any date above to see the spread extreme, confirmation and price turn in order.':'No completed alerts under this rule.'
    el('episodes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'))
    draw()
}
function inspect(i){
    focusEvent=events[i]
    const {peak,t,offset,entry,forward}=focusEvent
    cursor=t
    span=Math.min(data.length,opts.radius*3+1)
    start=Math.max(0,Math.min(data.length-span,t-Math.floor(span/2)))
    el('episodes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===i)))
    const steps=[[peak,'Spread extreme'],[t,'Confirmation'],[t+offset,sign===1?'Price low':'Price high']]
    el('detail').innerHTML='<div class="mono">'+steps.sort((a,b)=>a[0]-b[0]).map(([j,name])=>data[j].d+' '+name).join(' → ')+'</div><p>Price turned '+(offset===0?'on confirmation.':Math.abs(offset)+' bars '+(offset<0?'before':'after')+' confirmation.')+' From '+entry+', after waiting '+opts.lag+' bars, the price moved '+signed(+forward.toFixed(2))+'% over the next '+opts.h+' bars.</p><small>Historical price change before costs. The price extreme was identified later.</small>'
    draw()
    if(graph.getBoundingClientRect().top<0) graph.parentElement.scrollIntoView({block:'center'})
}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const right=()=>graph.clientWidth-72
const xpos=i=>8+(right()-8)*(i-start)/(span-1)
function show(index){
    cursor=clamp(index,start,start+span-1)
    const d=data[cursor]
    el('read').textContent=d.d+'　·　'+money(d.p)+'　/　'+Math.round(d.x*100)+' bp'
    el('guide').setAttribute('transform','translate('+xpos(cursor)+' 0)')
}
function draw(){
    const height=graph.clientHeight,width=right()
    const last=start+span-1
    const view=data.slice(start,last+1)
    const mid=height*.56
    const ink='#1b3437',teal='#086865',red='#a3391d'
    const line=(x,y,x2,y2,c)=>'<path d="M'+x+' '+y+'L'+x2+' '+y2+'" stroke="'+c+'"/>'
    const text=(x,y,label,c=ink,anchor='start')=>'<text fill="'+c+'" x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+label+'</text>'
    let svg=''
    for(const e of events){
        if(e.t<start||e.t>last)continue
        const x=xpos(e.t)
        svg+=line(x,22,x,height-26,e===focusEvent?ink:'#bdc9c3')
        svg+='<circle cx="'+x+'" cy="'+mid+'" r="3.5" fill="'+(e.near?teal:'#99998f')+'"/>'
    }
    function panel(values,top,bottom,colour,label,fmt){
        const low=Math.min(...values),high=Math.max(...values)
        const y=v=>bottom-(v-low)/(high-low||1)*(bottom-top)
        svg+=text(8,top-10,label,colour)
        for(let k=0;k<3;k++){
            const v=low+k*(high-low)/2
            svg+=line(8,y(v),width,y(v),'#deded2')+text(width+6,y(v)+4,fmt(v),colour)
            if(high===low)break
        }
        const pts=values.map((v,i)=>xpos(start+i).toFixed(1)+','+y(v).toFixed(1)).join(' ')
        svg+='<polyline fill="none" stroke="'+colour+'" stroke-width="1.55" points="'+pts+'"/>'
        return y
    }
    const priceY=panel(view.map(r=>Math.log(r.p)),26,mid-16,teal,'USD  /  LOG',v=>'$'+Math.round(Math.exp(v)).toLocaleString('en-US'))
    panel(view.map(r=>r.x*100),mid+34,height-30,red,'30-DAY SPREAD  /  BP',Math.round)
    if(focusEvent){
        const j=focusEvent.t+focusEvent.offset
        if(j>=start&&j<=last)svg+='<rect width="10" height="10" x="-5" y="-5" fill="'+red+'" transform="translate('+xpos(j)+' '+priceY(Math.log(data[j].p))+') rotate(45)"/>'
    }
    const count=Math.max(1,Math.floor(width/130))
    for(let k=0;k<=count;k++){
        const i=start+Math.round(k*(span-1)/count)
        svg+=text(xpos(i),height-6,data[i].d,ink,k===0?'start':'middle')
    }
    graph.innerHTML='<g font-family="monospace" font-size="11">'+svg+'<g id="guide" stroke-dasharray="4 3">'+line(0,20,0,height-24,ink)+'</g></g>'
    el('range').textContent=data[start].d+' — '+data[last].d
    el('timeline').max=data.length-span
    el('timeline').disabled=span===data.length
    el('timeline').value=start
    show(cursor)
}
function zoom(scale){
    const center=start+(span-1)/2
    span=clamp(Math.round(span*scale),12,data.length)
    start=clamp(Math.round(center-(span-1)/2),0,data.length-span)
    draw()
}
graph.onpointermove=graph.onpointerdown=e=>{
    const x=e.clientX-graph.getBoundingClientRect().left
    show(start+Math.round((x-8)/(right()-8)*(span-1)))
}
graph.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault()
        show(cursor+(e.key==='ArrowLeft'?-1:1))
    }
}
el('timeline').oninput=e=>{start=+e.target.value;draw()}
el('plus').onclick=()=>zoom(.55)
el('minus').onclick=()=>zoom(1/.55)
el('reset').onclick=reset
document.querySelectorAll('select,#exclude').forEach(s=>s.onchange=calculate)
calculate()
new ResizeObserver(draw).observe(graph)
