// Compare input conditions, or two builds with the same imperfect pilot.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const home=path.join(__dirname,'..')
const craft=[...'ABCDFGHIJKL'],ranks=['항해자','정보상','추적자']
const polish=process.argv[2]==='--polish'
const compare=polish||process.argv[2]==='--duel'
const output=polish?'SLO-BALANCE':compare?'DUEL-BALANCE':'REACTION-MATCHUPS'
const bosses=['이클립스','시타델','고대 관측기'],modes=compare?['조정 전','조정 후']:['즉시 반응','반응 지연','지연 + 회피 실수']
function read(key){
    assert.match(key,/^[a-zA-Z0-9_-]+$/)
    const [head,...lines]=fs.readFileSync(path.join(home,'Library',key+'.csv'),'utf8').trim().split(/\r?\n/)
    const fields=head.split(',')
    return lines.map(line=>{
        const row=line.split(',')
        assert.equal(fields.length,row.length)
        return Object.fromEntries(fields.map((f,i)=>[f,isNaN(row[i])?row[i]:Number(row[i])]))
    })
}
const base=process.argv[2]||'hunterWings'
const runs=(compare?[process.argv[3],process.argv[4]]:[base,'pilotDelayed','pilotLapses']).map(prefix=>read(prefix).concat(read(prefix+'2')))
const instant=runs[0],trial=runs.at(-1)
const changed=polish?[[4,2],[6,1]]:[[1,0],[2,0],[2,1],[2,2],[4,1],[4,2],[5,0],[7,2],[8,0],[9,0]]
const routeChanged=t=>polish&&(t.rank===0||(t.rank===1&&t.ship==='L'))
const affected=t=>routeChanged(t)||changed.some(([s,b])=>craft[s]===t.ship&&b===t.boss)
for(const [mode,rows] of runs.entries()){
    assert.equal(rows.length,3168)
    const keys=new Set()
    for(const [i,t] of rows.entries()){
        const id=[t.seed,t.rank,t.ship,t.dock].join('-')
        assert(!keys.has(id));keys.add(id)
        for(const k of ['seed','ship','rank','dock','boss','length','planned','pattern'])
            assert.equal(t[k],instant[i][k],id+' '+k)
        assert.equal(t.planned,t.pattern.split('/').filter(Boolean).reduce((n,part)=>n+part.split(':')[1].length,0))
        if(t.win)assert(t.kills===t.planned&&t.bossEntry>=0)
        if(compare){
            if(!routeChanged(t))assert.equal(t.bossEntry,instant[i].bossEntry,id+" entry")
            if(!affected(t))assert.deepEqual(t,instant[i],id+" unexpected change")
        }else if(mode===0)continue
        assert.equal(t.response,!compare&&mode===1?'Delayed':'Lapses')
        assert(t.decisions>0&&t.delayTicks>=12*t.decisions&&t.delayTicks<=20*t.decisions)
        assert(t.impacts<=t.warnings&&t.lateImpacts<=t.impacts&&t.lateImpacts<=t.lateWarnings)
        assert(t.lateWarnings<=t.warnings&&t.missedGroups<=t.groups)
        if(!compare&&mode===1)assert.equal(t.lateWarnings+t.missedGroups,0)
    }
}
const sum=(a,k)=>a.reduce((s,t)=>s+t[k],0)
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'–'
const share=(n,d)=>n+' / '+d+' ('+pct(n,d)+')'
const success=a=>share(sum(a,'win'),a.length)
const reached=a=>a.filter(t=>t.bossEntry>=0)
const sub=(a,r,b,s)=>a.filter(t=>t.rank===r&&(b==null||t.boss===b)&&(s==null||t.ship===s))
const mean=(a,k)=>a.length?(sum(a,k)/a.length).toFixed(1):'–'
const table=(cols,rows)=>[cols,cols.map((_,i)=>i?'---:':'---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n')
const player=a=>a.filter(t=>t.kills===t.planned)
const bossWins=a=>player(reached(a)).length
const duel=a=>bossWins(a)+' / '+reached(a).length
const report=[]
if(!compare){
report.push(
    '# Unity 2D 우주전 · 조작 반응과 기체별 보스 상성',
    '슬로 첫 출항에서 영구 강화와 위험 계약 없이 기체 11종을 시험했다. 각 입력 조건에서 48개 시드 × 2개 경로 × 3개 난이도 × 11종으로 총 3,168회다. 즉시 반응은 직전 G·H·L 조정판의 기록을 썼다. 모든 조합에서 시드, 기체, 난이도, 경로, 구역 순서와 적 편성을 대조했다.',
    '## 항로 전체 성공률',
    '출항부터 기함 격파 후 대기권 진입까지의 결과다. 중간에 파괴된 항해도 분모에 포함했다. 기함을 격파했지만 진입에 실패한 항해는 '+runs.map((a,i)=>modes[i]+' '+(bossWins(a)-sum(a,'win'))+'회').join(', ')+'다.',
    table(['난이도',...modes],ranks.map((r,i)=>[r,...runs.map(a=>success(sub(a,i)))])),
    '## 기체별 항로 성공 횟수',
    '각 칸은 96회 중 즉시 반응 → 반응 지연 → 지연과 실수를 모두 적용한 순서다.',
    table(['기체',...ranks],craft.map(s=>[s,...ranks.map((_,i)=>runs.map(a=>sum(sub(a,i,null,s),'win')).join(' → '))])),
    '## 기함에 도달한 뒤의 상성',
    '각 조합의 출항은 32회다. 표의 수치는 기함 격파 횟수 / 기함 조우 횟수다. 조우 전 실패는 제외했다. 기함마다 7~10구역의 서로 다른 항로 16개를 배정하고 각 항로에서 정비소와 연속 전투를 각각 선택했다. 기함과 진입 당시 선체 상태의 영향이 모두 포함된다.'
)
for(const [i,name] of ranks.entries()){
    for(const b of bosses.keys())for(const s of craft)assert.equal(sub(trial,i,b,s).length,32)
    report.push('### '+name+' · 지연과 회피 실수 적용',
        table(['기체',...bosses,'조우 전 실패'],[...craft,null].map(s=>{
            const own=sub(trial,i,null,s)
            return [s||'합계',...bosses.map((_,b)=>duel(sub(own,i,b))),own.length-reached(own).length]
        })),
        table(['기함','즉시 반응','지연','지연 + 실수','평균 진입 선체','범위 피격 / 발동'],bosses.map((boss,b)=>{
            const own=reached(sub(trial,i,b))
            return [boss,...runs.map(a=>{const rows=reached(sub(a,i,b));return pct(bossWins(rows),rows.length)}),
                mean(own,'bossEntry')+'%',share(sum(own,'impacts'),sum(own,'warnings'))]
        })))
}
report.push('## 추적자 · 이클립스와의 선체 충돌',
    'G형과 J형은 이클립스전에서 범위 공격 피격은 드물었지만, 입력 지연을 적용하자 선체 충돌 피해가 늘었다. 수치는 보스전에 진입한 항해당 평균 피해량이다. 조종 방식과 보스의 이동 경로가 모두 영향을 주므로 기체 방어력만으로 설명하기 어렵다.',
    table(['기체','즉시 반응','지연','지연 + 실수'],['G','J'].map(s=>[s,...runs.map(a=>mean(reached(sub(a,2,0,s)),'contact'))])),
    '## 추적자 · 기체별로 성공률이 가장 낮은 상대',
    '피해량은 기함에 도달한 항해당 평균 선체 손실량이다. 접촉, 범위 공격, 탄막을 나눠 집계했다. 파편과 수리는 제외했고 선체가 0에 도달하면 초과 피해는 기록되지 않는다. 각 조합의 전투 길이와 시작 내구도가 달라 수치만으로 난이도의 원인을 단정할 수 없다.',
    table(['기체','상대','격파 / 조우','조우 시 선체','충돌','범위','탄막'],craft.map(s=>{
        const rows=bosses.map((_,i)=>reached(sub(trial,2,i,s)))
        const rates=rows.map(a=>bossWins(a)/a.length)
        const idx=rates.indexOf(Math.min(...rates)),a=rows[idx]
        return [s,bosses[idx],duel(a),mean(a,'bossEntry')+'%',...['contact','area','shots'].map(key=>mean(a,key))]
    })),
    '## 회피 실수와 피격의 차이',
    '시뮬레이션은 초당 60회 진행된다. 첫 교전과 접근 탄막, 기함 예고마다 기본 지연을 12~20프레임에서 뽑았다. 연속 탄막은 6프레임 이상 위협이 사라질 때까지 묶었다. 실수 조건에서는 탄막 방어나 측면 회피를 묶음별 10% 확률로 생략하고 기함 예고별 10% 확률로 마지막 약 0.20초에 방향 전환을 시작했다. 늦게 대응해도 이미 안전한 위치에 있으면 피격되지 않는다.',
    table(['기함','늦은 대응 / 발동','보통 대응 시 피격','늦은 대응 시 피격'],bosses.map((name,b)=>{
        const a=trial.filter(t=>t.boss===b),late=sum(a,'lateWarnings'),miss=sum(a,'lateImpacts')
        return [name,share(late,sum(a,'warnings')),share(sum(a,'impacts')-miss,sum(a,'warnings')-late),share(miss,late)]
    })),
    '기본 지연의 추출 평균은 '+Math.round(sum(trial,'delayTicks')/sum(trial,'decisions')*1000/60)+'ms다. 탄막 대응 생략은 '+share(sum(trial,'missedGroups'),sum(trial,'groups'))+'였다. 범위 피격은 기함이 위험 구역 판정을 실제로 끝내고 선체 피해가 발생한 경우만 센다. 시전 중 사망하거나 격파된 경우는 발동 수에 포함하지 않는다.',
    '시타델은 대응이 늦었던 공격에서 오히려 범위 피격률이 낮았다. 내·외곽을 번갈아 공격하는 패턴에서 예고가 시작될 때 이미 안전한 위치에 있을 수 있다. 늦은 반응이 유리하다는 결론을 내리려면 위치와 공격 순서를 맞춰 따로 시험해야 한다.',
    '## 해석 범위',
    '이는 입력을 일부 늦추거나 생략한 자동 조종 시험이다. 반응시간과 실수 확률은 가정값이다. 평소의 조준, 이동, 공격 및 기체 기술은 기존 자동 조종을 사용했다. 한 시드를 두 경로에서 공유하고 기체별로 같은 반응 난수를 사용하므로 모든 결과가 독립 표본은 아니다. 32회 중 한 번의 차이는 약 3.1%p다.',
    '적 편성과 예고 시간은 그대로 유지했다. 일반 편대와 중형함 0.85초, 이클립스와 시타델 1.42초, 고대 관측기 2.55초를 시험 중 검사했다.',
    '시드 '+[...new Set(trial.map(t=>t.seed))].join(', ')+'.')
}
else makeComparison()
fs.writeFileSync(path.join(home,output+'.md'),report.join('\n\n')+'\n')
console.log(report.filter(t=>t.startsWith('|')).join('\n'))

function makeComparison(){
    const paired=(f)=>runs.map(f).join(' → ')
    assert.equal(new Set(trial.map(t=>t.seed)).size,48)
    for(const s of craft)for(const r of ranks.keys())for(const b of bosses.keys()){
        const a=sub(trial,r,b,s)
        assert.equal(a.length,32)
        assert.equal(new Set(a.map(t=>t.seed)).size,16)
        assert.equal(sum(a,'dock'),16)
    }
    report.push(polish?'# Unity 2D 우주전 · 항해자와 F·H·L형 조정':'# Unity 2D 우주전 · 기체별 보스 대응 조정',
        '[기체별 상성 비교표]('+output+'.html)에서 조정 전후의 격파 횟수를 전환할 수 있다.',
        '슬로 첫 출항을 영구 강화와 위험 계약 없이 48개 시드에서 정비소 경유와 연속 전투 두 경로로 시험했다. 조정 전후 각각 3,168회다. 기체, 난이도, 시드, 경로, 구역 순서, 적 구성과 수, 기함, '+(polish?'항로가 조정되지 않은 조합의 ':'')+'진입 선체(0.1% 단위)를 대조했다. 조정 대상 밖의 '+trial.filter(t=>!affected(t)).length.toLocaleString('en-US')+'건은 모든 기록이 일치했다.',
        '일반 편대와 중형함 예고는 0.85초, 이클립스와 시타델은 1.42초, 고대 관측기는 2.55초다. 예고가 시작될 때 지속 시간을 검사했다.',
        '## 항로 전체 성공률',
        '성공 기준은 기함 격파 후 대기권 진입이다. 마지막 두 열은 같은 출항의 결과가 바뀐 횟수다.',
        table(['난이도',...modes,'실패 → 성공','성공 → 실패'],ranks.map((r,i)=>{
            const [a,b]=runs.map(t=>sub(t,i))
            return [r,success(a),success(b),b.filter((t,k)=>t.win&&!a[k].win).length,b.filter((t,k)=>!t.win&&a[k].win).length]
        })),
        '기체별로 난이도마다 96회 중 성공한 횟수를 조정 전 → 후 순서로 표시했다.',
        table(['기체',...ranks],craft.map(s=>[s,...ranks.map((_,r)=>paired(a=>sum(sub(a,r,null,s),'win')))])),
        '## 추적자에서 조정한 조합',
        '피해는 기함에 도달한 항해당 평균이다. 마지막 일격은 남은 선체까지만 피해로 집계하며 더 오래 살아남으면 추가 공격도 받는다.',
        table(['기체','기함','격파 / 조우','충돌 피해','탄막 피해','범위 피해'],changed.map(([c,b])=>{
            const own=a=>reached(sub(a,2,b,craft[c]))
            return [craft[c],bosses[b],paired(a=>duel(own(a))),...['contact','shots','area'].map(k=>paired(a=>mean(own(a),k)))]
        })),
        '## 11종 × 3기함 × 3난이도',
        '보스 칸은 조정 전 → 후의 격파 횟수 / 실제 조우 횟수다. 각 칸의 출항은 32회다. 마지막 두 열은 조우 전 파괴와 격파 후 진입 실패를 따로 센다.')
    if(polish)report.splice(2,0,'항해자의 우주전 피해 배율을 82%에서 90%로, 적 선체를 94%에서 96%로 올렸다. F형은 고대 관측기 회피 성공 후 붕괴 구체로 반격하고 H형은 시타델의 안쪽 공격 예고 중 장거리 사격으로 재진입에 대비한다. L형은 추적자에서 사용하던 광편 방어를 낮은 두 난이도에서도 쓸 수 있다.',
        table(['정보상 L형','진입 선체 평균','격파 / 조우'],bosses.map((boss,b)=>[boss,paired(a=>mean(reached(sub(a,1,b,'L')),'bossEntry')+'%'),paired(a=>duel(sub(a,1,b,'L')))])))
    for(const [r,name] of ranks.entries()){
        report.push('### '+name,table(['기체',...bosses,'조우 전 파괴','격파 후 실패'],[...craft,null].map(s=>{
            const own=a=>sub(a,r,null,s)
            return [s||'전체',...bosses.map((_,b)=>paired(a=>duel(sub(a,r,b,s)))),polish?paired(a=>own(a).length-reached(own(a)).length):own(trial).length-reached(own(trial)).length,paired(a=>bossWins(own(a))-sum(own(a),'win'))]
        })))
    }
    report.push('## 입력과 한계',
        '60Hz 자동 조종에서 첫 교전, 접근 탄막, 기함 예고에 12~20프레임(200~333ms)의 지연을 주었다. 접근 탄막 묶음별 10% 확률로 방어 또는 측면 회피를 생략하고 기함 예고별 10% 확률로 약 0.2초를 남기고 움직이기 시작한다. 안전한 곳에 있으면 피격되지 않는다.',
        table(['조건','평균 반응 지연','탄막 대응 생략','기함 대응 지연 / 발동','범위 피격 / 발동'],runs.map((a,i)=>[modes[i],Math.round(sum(a,'delayTicks')*1000/60/sum(a,'decisions'))+'ms',share(sum(a,'missedGroups'),sum(a,'groups')),share(sum(a,'lateWarnings'),sum(a,'warnings')),share(sum(a,'impacts'),sum(a,'warnings'))])),
        '조준과 평상시 이동은 기존 조종기를 유지했다. 기함전에서는 측면 회피 키를 누르지 않아 F·I의 재사용 효과는 별도 입력 시험으로 검사했다. 이 표의 승률에는 그 수동 활용 이점이 빠져 있다.',
        '반응 지연과 실수 빈도는 시험용 가정이다. 실제 사용자 성공률은 별도 플레이 테스트가 필요하다. 조합당 16개 시드를 두 경로에서 공유하고 기함별로 항로가 달라 작은 차이에 의미를 부여하기 어렵다.',
        '시드 '+[...new Set(trial.map(t=>t.seed))].join(', ')+'.')
}

// Standalone local comparison. No network resources or game state are needed.
const shipNames=['경량 고속선','신호 관측선','다목적 생활선','잔해 인양선','초고대 함선','밤제비','이음','둥지','나비돛','홍련','자개']
const matrix=(rows,i)=>{
    function cell(r,b,s){
        const a=reached(sub(rows,r,b,s)),n=bossWins(a)
        const rate=n/a.length
        const delta=compare&&i===1?n-bossWins(sub(instant,r,b,s)):0
        const change=delta?'<sup style="color:#ffda97"> '+(delta>0?'+':'')+delta+'</sup>':''
        const type=rate<.4?'low':rate<.65?'mid':rate<.85?'high':'top'
        return '<td class="'+type+'">'+n+'<small> / '+a.length+'</small>'+change+'</td>'
    }
    const head=ranks.map((name,r)=>'<th colspan="3" scope="colgroup">'+name+'<small> · '+pct(sum(sub(rows,r),'win'),sub(rows,r).length)+'</small></th>').join('')
    const labels=ranks.map(()=>bosses.map(b=>'<th scope="col">'+b+'</th>').join('')).join('')
    const body=craft.map((s,index)=>'<tr><th scope="row"><b>'+s+'</b>'+shipNames[index]+'</th>'+
        ranks.map((_,r)=>bosses.map((_,b)=>cell(r,b,s)).join('')).join('')+'</tr>').join('')
    return '<section class="case'+i+'"><table aria-label="'+modes[i]+'"><thead><tr><th rowspan="2">기체</th>'+head+'</tr><tr>'+labels+'</tr></thead><tbody>'+body+'</tbody></table></section>'
}
const styles=`
*{box-sizing:border-box}body{margin:0;background:#07121c;color:#edf4f8;font:15px/1.5 "Malgun Gothic",sans-serif}
main{max-width:1230px;margin:auto;padding:30px 3%}header{border-top:3px solid #64dbc7;padding-top:14px}
header span{font:700 12px monospace;color:#82dfcd;letter-spacing:2px}h1{font-size:clamp(22px,3vw,33px);margin:6px 0}
p,footer{color:#bed1df;font-size:14px;margin:8px 0 18px}input{position:absolute;opacity:0}
label{display:inline-block;padding:8px 14px;color:#b3c8d5;background:#152636;margin:0 3px 12px 0;cursor:pointer;border-radius:5px;font-weight:bold}
input:checked+label{background:#6ce0ca;color:#081924}input:focus-visible+label{outline:3px solid #ffca74}
section{display:none;overflow:auto}#m0:checked~.case0,#m1:checked~.case1,#m2:checked~.case2{display:block}
table{width:100%;min-width:880px;border-spacing:3px;white-space:nowrap;font-variant-numeric:tabular-nums}
th,td{padding:7px 5px;text-align:center;border-radius:3px}th{background:#152636;font-size:13px}
thead tr:first-child th{font-size:16px;color:#ffda97}tbody th,thead th:first-child[rowspan]{position:sticky;left:0;text-align:left;padding-left:12px}
b{font:700 17px monospace;color:#80e4d3;display:inline-block;width:25px}td{font-size:17px;font-weight:bold;min-width:68px}
td:nth-child(3n+2),thead tr+tr th:nth-child(3n+1){border-left:3px solid #607887}small{font-size:13px;opacity:.8;font-weight:400}
tr:hover td,tr:hover th{outline:1px solid #faffff}.low{background:#803c45}.mid{background:#614629}.high{background:#1c4357}.top{background:#15504d}
footer{margin-top:14px}em{display:inline-block;padding:3px 10px;margin:0 4px 6px 0;color:white;font-style:normal;border-radius:3px}
@media(max-width:620px){label{font-size:12px;padding:8px}main{padding:16px 10px}}
@media print{body{print-color-adjust:exact}main{max-width:none;padding:0}table{min-width:0}td{min-width:0}}
`
const tabs=modes.map((name,i)=>'<input type="radio" name="mode" id="m'+i+'" '+(i===runs.length-1?'checked':'')+'><label for="m'+i+'">'+name+'</label>').join('')
fs.writeFileSync(path.join(home,output+'.html'),`<!doctype html>
<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>우주 정보상 · 기체별 보스 상성</title><style>${styles}</style>
<main><header><span>SPACE BROKER　 /　 SLO　 /　 2D</span><h1>기체별 보스 상성${polish?" · 항해자와 F·H·L형":compare?" · 조정 전후":""}</h1></header>
<p>칸마다 <strong>격파 횟수 / 조우 횟수</strong>를 표시합니다.${compare?" 작은 금색 숫자는 조정 전과 비교한 격파 횟수 차이입니다.":""} 난이도 옆은 출항부터 대기권 진입까지의 전체 성공률입니다.</p>
${tabs}${runs.map(matrix).join('')}
<footer><em class="low">40% 미만</em><em class="mid">40~65% 미만</em><em class="high">65~85% 미만</em><em class="top">85% 이상</em>
<p>${compare?"조정 전후 각각":"입력 조건마다"} 3,168회 · 조합당 32회 출항 · 영구 강화 및 위험 계약 없음<br>
반응 지연은 200~333ms로 두었습니다. 실수 조건에서는 약 10%의 기함 예고에 늦게 반응하며, 접근 탄막에 대한 방어와 측면 회피도 약 10% 생략합니다. 자동 조종 시험이므로 실제 이용자의 성공률과 다를 수 있습니다.</p></footer></main></html>`)
