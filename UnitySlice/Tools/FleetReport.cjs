// Compare repeated first-voyage trials without confusing survived encounters with planned enemy counts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const [before,after,validation]=process.argv.slice(2)
function load(key){
    assert.match(key,/^[A-Za-z0-9_-]+$/)
    const lines=fs.readFileSync(path.join(__dirname,'../Library',key+'.csv'),'utf8').trim().split(/\r?\n/)
    const fields=lines.shift().split(',')
    return lines.map(l=>Object.fromEntries(l.split(',').map((v,i)=>[fields[i],isNaN(v)?v:+v])))
}
const boost=before==='--boost'
const hunter=before==='--hunter'
if(before==='--boss'||boost||hunter){
    const [,left,right,nextLeft,nextRight]=process.argv.slice(2)
    const baseline=load(left).concat(load(right)), current=load(nextLeft).concat(load(nextRight))
    const names=['항해자','정보상','추적자'],bosses=['이클립스','시타델','고대 관측기']
    const ships=[...'ABCDFGHIJKL'],keys=new Set()
    assert.equal(baseline.length,current.length)
    const seeds=[...new Set(current.map(t=>t.seed))]
    assert.equal(current.length,66*seeds.length)
    for(const [i,t] of current.entries()){
        const prev=baseline[i]
        for(const k of ['seed','rank','ship','dock','length','boss','planned','pattern'])
            assert.equal(t[k],prev[k],k+' at row '+i)
        assert(ships.includes(t.ship)&&names[t.rank]&&bosses[t.boss]&&[0,1].includes(t.dock))
        const key=[t.seed,t.rank,t.ship,t.dock].join('/')
        assert(!keys.has(key));keys.add(key)
        if(t.win)assert.equal(t.kills,t.planned)
        if(hunter&&(t.rank!==2||!'GHL'.includes(t.ship)))
            assert.deepEqual(t,prev,'Unexpected change in '+key)
    }
    const wins=rows=>rows.reduce((a,t)=>a+t.win,0)
    const rate=rows=>wins(rows)*100/rows.length
    const pct=rows=>rate(rows).toFixed(1)+'%'
    const sub=(rows,r,b)=>rows.filter(t=>t.rank===r&&(b===undefined||t.boss===b))
    const byBoss=(rows,r)=>bosses.map((_,b)=>sub(rows,r,b))
    const gap=arr=>(Math.max(...arr.map(rate))-Math.min(...arr.map(rate))).toFixed(1)+'%p'
    const table=[hunter?'# Unity 2D 우주전 · 추적자 G·H·L형 생존 검증':boost?'# Unity 2D 우주전 · A형 돌파와 항로 보상 검증':'# Unity 2D 우주전 · 기함과 H형 재검증','',
        '기체 11종 × 난이도 3개 × 항로 '+seeds.length+'개 × 연속 전투와 정비소 2가지. 조정 전후 각각 '+current.length+'회다. 모든 조합의 구역 순서와 적 편성이 일치했다.',
        '', '슬로 첫 출항에서 영구 강화와 위험 계약 없이 출발한다. 기체별 60Hz 자동 조종으로 기함을 격파하고 대기권 진입까지 성공한 횟수를 센다. 기함을 만나기 전의 패배도 포함한다. 게임 로직의 회귀 검증이며, 이용자의 실제 성공률과 다를 수 있다.',
        '', '## 배정된 기함별 성공률','','기함 하나당 난이도별 '+current.length/9+'회. 화살표는 조정 전과 후를 나타낸다.','','|난이도|이클립스|시타델|고대 관측기|최고와 최저의 차이|','|---|---:|---:|---:|---:|']
    for(const [i,name] of names.entries()){
        const a=byBoss(baseline,i),b=byBoss(current,i)
        b.forEach(rows=>assert.equal(rows.length,current.length/9))
        table.push('|'+[name,...a.map((rows,j)=>pct(rows)+' → '+pct(b[j])),gap(a)+' → '+gap(b)].join('|')+'|')
    }
    if(hunter){
        table.push('','## 추적자에서 바뀐 세 기체','','각 기함당 '+current.length/99+'회 중 성공한 횟수다. 최저 선체는 항해별 최솟값의 평균으로, 파괴된 기체는 0%로 포함했다.',
            '','|기체|이클립스|시타델|고대 관측기|추적자 성공률|최저 선체|','|---|---:|---:|---:|---:|---:|')
        for(const ship of 'GHL'){
            const compare=fn=>[baseline,current].map(rows=>fn(sub(rows,2).filter(t=>t.ship===ship))).join(' → ')
            const low=rows=>(rows.reduce((s,t)=>s+t.minHp,0)/rows.length).toFixed(1)+'%'
            table.push('|'+[ship,...bosses.map((_,i)=>compare(rows=>wins(rows.filter(t=>t.boss===i)))),compare(pct),compare(low)].join('|')+'|')
        }
        const improved=current.filter((t,i)=>t.win&&!baseline[i].win).length
        const regressed=current.filter((t,i)=>!t.win&&baseline[i].win).length
        table.push('','같은 시드와 경로에서 실패가 성공으로 바뀐 항해는 '+improved+'회, 성공이 실패로 바뀐 항해는 '+regressed+'회다.')
        const matchups=[]
        for(const ship of 'GHL')for(const [i,boss] of bosses.entries()){
            const games=rows=>sub(rows,2,i).filter(t=>t.ship===ship)
            const a=games(baseline),b=games(current)
            matchups.push({ship,boss,old:wins(a),now:wins(b),n:b.length})
        }
        const weak=matchups.sort((a,b)=>a.now-b.now)[0]
        table.push('', '세 기체 중 성공 횟수가 가장 적은 조합은 '+weak.ship+'형과 '+weak.boss+'다. '+weak.n+'회 중 조정 전 '+weak.old+'회, 조정 후 '+weak.now+'회 성공했다. 기체별 자동 조종 방식도 이 결과에 영향을 준다.')
        table.push('','항해자와 정보상 전 기체, 추적자의 나머지 8종 등 '+seeds.length*60+'회는 조정 전후 측정값이 모두 일치했다. 일반 편대와 중형함의 예고 시간은 공격 준비가 시작될 때마다 0.85초인지 검사했다.')
    }
    table.push('','## 기체별 성공 횟수','','난이도별 '+seeds.length*2+'회 중 성공한 횟수다.','','|기체|항해자|정보상|추적자|전체 성공률|','|---|---:|---:|---:|---:|')
    for(const ship of ships){
        const a=baseline.filter(t=>t.ship===ship),b=current.filter(t=>t.ship===ship)
        table.push('|'+[ship,...names.map((_,i)=>wins(sub(a,i))+' → '+wins(sub(b,i))),pct(a)+' → '+pct(b)].join('|')+'|')
    }
    if(!hunter){
        table.push('',boost?'## A형 경량 고속선':'## H형 이음','','각 조합당 '+current.length/99+'회 중 성공 횟수다.','','|난이도|이클립스|시타델|고대 관측기|','|---|---:|---:|---:|')
        for(const [i,name] of names.entries()){
            const h=rows=>wins(rows.filter(t=>t.ship===(boost?'A':'H')))
            table.push('|'+[name,...bosses.map((_,j)=>h(sub(baseline,i,j))+' → '+h(sub(current,i,j)))].join('|')+'|')
        }
    }
    table.push('','## 경로별 성공률','','|난이도|연속 전투|정비소|','|---|---:|---:|')
    for(const [i,name] of names.entries()){
        const route=(rows,n)=>pct(sub(rows,i).filter(t=>t.dock===n))
        table.push('|'+[name,...[0,1].map(n=>route(baseline,n)+' → '+route(current,n))].join('|')+'|')
    }
    if(boost){
        table.push('','## 생존 여유','','최저 선체는 각 항해에서 가장 낮았던 내구도 비율의 평균이다. 파괴는 0%로 포함했다.','','|난이도|전체 성공률|최저 선체|A형 최저 선체|','|---|---:|---:|---:|')
        const low=a=>(a.reduce((sum,t)=>sum+t.minHp,0)/a.length).toFixed(1)+'%'
        for(const [i,name] of names.entries()){
            const compare=fn=>[baseline,current].map(rows=>fn(sub(rows,i))).join(' → ')
            table.push('|'+[name,compare(pct),compare(low),compare(a=>low(a.filter(t=>t.ship==='A')))].join('|')+'|')
        }
    }
    if(boost||hunter){
        table.push('','## 추적자 항로별 결과','','항로별 '+seeds.length+'회 중 성공 횟수다. 정비소는 연전 구역을 대체하므로 원래부터 적 4기가 적다. 같은 경로의 조정 전후 적 수는 동일하다.','','|기체|연속 전투|정비소|','|---|---:|---:|')
        for(const ship of ships){
            const compare=n=>[baseline,current].map(rows=>wins(rows.filter(t=>t.rank===2&&t.ship===ship&&t.dock===n))).join(' → ')
            table.push('|'+[ship,compare(0),compare(1)].join('|')+'|')
        }
        if(boost)table.push('','일반 편대와 중형함은 공격 예고를 시작할 때마다 0.85초인지 검사했다. A형은 돌파 성공, 빗나감, 측면 회피, 범위 피격, 방어 만료를 별도로 시험했다.')
    }
    table.push('','## 기함까지 도달한 항해','','전투 전에 파괴된 기체를 제외한 수치다. 각 칸은 격파 후 대기권까지 진입한 횟수 / 기함을 만난 횟수다.','','|난이도|이클립스|시타델|고대 관측기|','|---|---:|---:|---:|')
    for(const [i,name] of names.entries()){
        const reached=rows=>rows.filter(t=>t.bossEntry>=0)
        const pair=rows=>wins(rows)+' / '+reached(rows).length
        table.push('|'+[name,...bosses.map((_,j)=>pair(sub(baseline,i,j))+' → '+pair(sub(current,i,j)))].join('|')+'|')
    }
    table.push('','## 재현 조건','','적 수와 보스별 예고 시간을 고정했다. 이클립스와 시타델은 1.42초, 고대 관측기는 2.55초다. 최종 시험에서 예고가 시작될 때마다 시간을 검증했다. 통과한 항해는 예정된 편대 전체 처치, 2단계 공격 두 번 이상, 최종 공세 한 번 이상을 확인했다.','','항로 시드 '+seeds.join(', ')+'.','')
    fs.writeFileSync(path.join(__dirname,hunter?'../HUNTER-BALANCE.md':boost?'../BOOST-BALANCE.md':'../BOSS-BALANCE.md'),table.join('\n'))
    console.log(table.slice(10,15).join('\n'))
    process.exit(0)
}
const old=load(before), now=load(after), extra=validation?load(validation):[]
assert.equal(old.length,now.length)
const seeds=new Set(now.map(t=>t.seed))
assert.equal(now.length,66*seeds.size)
const all=now.concat(extra)
assert(extra.every(t=>!seeds.has(t.seed)))
for(let i=0;i<all.length;i++){
    const t=all[i],p=old[i]
    if(p)for(const key of ['seed','rank','ship','dock','boss','length','planned','pattern'])
        assert.equal(t[key],p[key],key+' at row '+i)
    if(t.win)assert.equal(t.planned,t.kills)
    if(i%2){
        const a=all[i-1]
        for(const key of ['seed','rank','ship','boss','length'])assert.equal(a[key],t[key])
        assert.equal(a.dock,0);assert.equal(t.dock,1)
        const split=t.pattern.split('/')
        const change=a.pattern.split('/').filter((s,k)=>s!==split[k])
        assert.equal(change.length,1)
        assert.match(change[0],/^(jet|array):[012]{4}$/)
        assert(t.pattern.includes('dock:/'))
    }
}
const wins=rows=>rows.filter(t=>t.win).length
const rate=rows=>(100*wins(rows)/rows.length).toFixed(1)+'%'
const names=['항해자','정보상','추적자']
const mode=(rows,rank,dock)=>rows.filter(t=>t.rank===rank&&t.dock===dock)
const report=['# Unity 2D 우주전 밸런스 검증','',
'슬로 첫 출항, 영구 개조 0단계, 위험 계약 해제. 각 난이도와 기체에서 같은 '+seeds.size+'개 항로를 두 방식으로 진행했다. 조정 전후 각각 '+now.length+'회다. 성공은 기함을 격파하고 출구를 통과해 대기권 진입 상태에 도달한 경우다.','',
'60Hz 자동 조종으로 기체마다 사거리와 기술 사용을 달리했다. 같은 시드에서 정비소 대신 집광탑이나 분사 회랑을 경유하면 원래부터 적 4기가 더 등장한다. 분기 전후의 경로는 동일하다. 조정 전후 비교에서 모든 구역의 편대 구성과 적 수가 일치했다.','',
'## 난이도별 성공률','','|난이도|항로|조정 전|조정 후|성공 시 평균 소요|','|---|---|---:|---:|---:|']
for(let i=0;i<3;i++)for(let d=0;d<2;d++){
    const a=mode(old,i,d),b=mode(now,i,d)
    const seconds=b.filter(t=>t.win).reduce((s,t)=>s+t.time,0)/wins(b)
    report.push('|'+[names[i],d?'정비소':'연속 전투',rate(a),rate(b)+' ('+wins(b)+'/'+b.length+')',seconds.toFixed(1)+'초'].join('|')+'|')
}
report.push('','## 기체별 대기권 진입 횟수','','난이도별 순서는 연속 전투와 정비소이며 각각 '+seeds.size+'회 중 성공 횟수다. 합계는 기체당 '+(seeds.size*6)+'회 기준이다.','',
'|기체|항해자|정보상|추적자|조정 전 합계|조정 후 합계|','|---|---:|---:|---:|---:|---:|')
for(const ship of 'ABCDFGHIJKL'){
    const a=old.filter(t=>t.ship===ship),b=now.filter(t=>t.ship===ship)
    report.push('|'+[ship,...names.map((_,i)=>[0,1].map(d=>wins(mode(b,i,d))).join(' / ')),wins(a),wins(b)].join('|')+'|')
}
report.push('','## 보스별 대기권 진입 횟수','','보스가 배정된 모든 출항을 포함하므로 중도 격파도 실패에 포함한다.','',
'|기함|항해자|정보상|추적자|','|---|---:|---:|---:|')
for(const [i,name] of ['이클립스','시타델','고대 관측기'].entries()){
    const a=now.filter(t=>t.boss===i)
    report.push('|'+[name,...names.map((_,rank)=>{const b=a.filter(t=>t.rank===rank);return wins(b)+' / '+b.length})].join('|')+'|')
}
if(extra.length){
    const unseen=new Set(extra.map(t=>t.seed))
    assert.equal(extra.length,66*unseen.size)
    report.push('','## 별도 검증 항로','','조정 과정에 쓰지 않은 항로 '+unseen.size+'개에서 '+extra.length+'회 추가 검증했다. 이 표는 조정 후 결과이며, 앞의 조정 전후 비교에는 포함하지 않았다.','',
        '|기체|항해자|정보상|추적자|성공 합계|','|---|---:|---:|---:|---:|')
    for(const ship of [...'ABCDFGHIJKL','전체']){
        const b=extra.filter(t=>ship==='전체'||t.ship===ship)
        report.push('|'+[ship,...names.map((_,i)=>[0,1].map(d=>{
            const trials=mode(b,i,d)
            assert.equal(trials.length,unseen.size*(ship==='전체'?11:1))
            return ship==='전체'?rate(trials):wins(trials)
        }).join(' / ')),wins(b)+' / '+b.length].join('|')+'|')
    }
    report.push('','추가 시드 '+[...unseen].join(', ')+'.')
}
report.push('','## 재현 조건','','시드 '+[...seeds].join(', ')+'. 각 보스에 7~10구역을 고르게 배정했다. 같은 입력 정책을 공유한 결과이므로 실제 이용자 성공률을 추정하는 용도로는 한계가 있다.','')
fs.writeFileSync(path.join(__dirname,'../FLIGHT-BALANCE.md'),report.join('\n'))
console.log(report.slice(10,16).join('\n'))
