// The terminal reads the same unlock tables and tuning steps as combat.
const StationLab=(()=>{
  const copy={
    lab:'연구실|Research|研究室|研究室',
    weapons:'전용 무기|Weapons|専用武器|专属武器',
    flight:'기체 운용|Flight systems|機体運用|舰船操作',
    crew:'대원 훈련|Crew training|乗員訓練|队员训练',
    arsenal:'무기 공학|Weapon engineering|武器工学|武器工程',
    data:'연구 자료|Research data|研究資料|研究资料',
    rules:'정보 판매 1건당 자료 1개. 정보를 팔면 남은 항해 시간으로 예약 연구까지 진행하고 최대 60초를 이월합니다. 판매하지 않으면 첫 과제 완료 후 다음 출항부터 이어집니다.|One data per sale. Prepay one project. After the first finishes, the next starts on your next trip. Sell intel to use this trip’s surplus too and carry up to 60s more.|情報1件につき資料1個。予約は先の研究完了後の次の航海から。情報を売ると今回の余り時間も予約に適用し、さらに最大60秒繰り越せます。|每笔情报获得一份资料。前项完成后预约项目从下次出发开始。若出售情报，本次剩余航行时间也可用于预约，之后最多结转60秒。',
    reserve:'연구 예약|Queue research|研究を予約|预约研究',
    queued:'예약됨|Queued|予約済み|已预约',
    refund:'예약 취소 · 전액 반환|Cancel & refund|予約取消・全額返金|取消并全额退还',
    refunded:'예약 비용과 자료 반환 완료|Funds and data returned|費用と資料を返還しました|已退还费用和资料',
    sale:'판매 시 진행|Sell intel to advance|情報売却で進行|出售情报后推进',
    plating:'슬로 수호자는 +2부터 장갑이 강화됩니다. 핵이 열렸을 때 후속타를 집중하세요.|Slo guardians gain armour from +2. Time follow-ups for the exposed core.|+2からスロの守護者の装甲が強化。コア露出中に追撃を集中。|从+2起斯洛守护者护甲增强。核心暴露时集中追击。',
    recharge:'후속타 적중 시 보호막|Shield on follow-up|追撃時シールド|追击命中恢复护盾',
    credit:'이월|Carried|繰越|结转',
    begin:'연구 시작|Start research|研究開始|开始研究',
    pending:'연구 중|In progress|研究中|研究中',
    waiting:'예약한 연구를 먼저 취소하세요|Cancel the queued project first|先に予約を取り消してください|请先取消已有预约',
    ready:'귀환 시 완료|Ready on return|帰還時に完了|返航时完成',
    complete:'연구 완료|Research complete|研究完了|研究完成',
    needs:'필요 연구|Requires|必要研究|需要研究',
    open:'개방|Available|解放済み|已解锁',
    cap:'전용 무기 강화 한도|Weapon level cap|武器強化上限|武器强化上限',
    melee:'근접|Melee|近接|近战',
    ranged:'원거리|Ranged|遠距離|远程',
    cycle:'동작 시간|Swing time|動作時間|动作时间',
    gap:'발사 간격|Shot interval|発射間隔|发射间隔',
    enhance:'강화|Upgrade|強化|强化',
    arc:'베기 반각|Half arc|斬撃半角|斩击半角',
    spread:'탄 퍼짐|Spread|拡散|散布',
    stab:'찌르기 사거리|Thrust reach|刺突距離|突刺距离',
    pierce:'관통 수|Pierce count|貫通数|穿透数',
    hook:'견인 거리|Hook reach|牽引距離|牵引距离',
    drone:'드론 속도|Drone speed|ドローン速度|无人机速度',
    reach:'공격 거리|Reach|攻撃距離|攻击距离',
    cone:'분사 반각|Half cone|噴射半角|喷射半角',
    slam:'분쇄 반경|Slam radius|粉砕半径|粉碎半径',
    well:'인력 반경|Gravity radius|重力半径|引力半径',
    pod:'포자 반경|Spore radius|胞子半径|孢子半径',
    guard:'방어 시간|Guard window|防御時間|防御时间',
    echo:'잔상 반경|Echo radius|残像半径|残影半径',
    return:'회수 속도|Return speed|回収速度|回收速度'
  };
  const styles={
    rush:[
      ['반대편 추가 참격|Offhand slash|逆手追撃|副手追斩','교차 베기|Crosscut|交差斬り|交叉斩'],
      ['교대 이중 사격|Alternating pairs|交互二連射|交替双发','세 갈래 연사|Triple burst|三方向連射|三向连射']],
    gun:[
      ['관통 찌르기|Piercing thrust|貫通突き|贯穿突刺','칼끝 파열|Tip detonation|切先破裂|刃尖爆裂'],
      ['평행 보조 광선|Parallel rails|平行光線|平行光束','역류 광선|Return rail|反転光線|回流光束']],
    bot:[
      ['양측 집게 견인|Pincer pull|挟み込み|双钳牵引','압착 폭발|Crushing burst|圧壊|挤压爆炸'],
      ['측면 지원 사격|Flanking fire|側面射撃|侧翼射击','표적 폭격|Target strike|標的爆撃|目标轰炸']],
    matter:[
      ['빙결 횡단파|Frost sweep|氷結波|冰冻横扫','빙정 연쇄 파열|Crystal chain|氷晶連鎖|冰晶连爆'],
      ['중앙 빙결창|Ice lance|氷槍|冰枪','서리 폭발|Frost burst|霜爆発|霜爆']],
    well:[
      ['전방 지반 균열|Forward fault|前方亀裂|前方断层','양측 견인 후 분쇄|Converging crush|挟撃圧壊|聚拢粉碎'],
      ['쌍둥이 인력장|Twin wells|双重力場|双引力场','중심부 지연 붕괴|Delayed collapse|遅延崩壊|延迟坍缩']],
    life:[
      ['덩굴 견인|Vine snare|蔓の拘束|藤蔓牵引','양쪽 포자 폭발|Twin blooms|双胞子爆発|双孢爆发'],
      ['포자 분열|Split spores|胞子分裂|孢子分裂','중심 포자 재폭발|Second bloom|再開花|中心再爆']],
    wall:[
      ['전방 밀어내기|Shield wave|盾波|盾波击退','부채꼴 추가 파동|Fan shock|扇状波|扇形冲击'],
      ['교대 보조탄|Alternating rounds|交互副弾|交替副弹','4발마다 충격파|Shock every 4 shots|4発ごとに衝撃波|每4发冲击波']],
    time:[
      ['지연 참격|Delayed slash|遅延斬り|延迟斩','회귀 참격|Recall cut|回帰斬り|回溯斩'],
      ['쌍방향 분신환|Twin echoes|双幻輪|双影轮','회수 시 견인|Recall pull|回収牽引|回收牵引']]
  };
  const local=s=>s.split('|')[Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language))];
  const label=k=>local(copy[k]);
  const A=StationAccount;
  const title=(track,n)=>label(track)+' '+['','I','II'][n];
  const requirement=id=>label('needs')+' · '+title(A.access.flight.flat().includes(id)?'flight':'crew',A.accessLevel(id));
  const time=n=>Origin.time(Math.ceil(n));
  function status(v,account,sales=v.receipt?.sales??v.journey?.trades?.length??0){
    try{
      const a=account||A.read();
      const last=a.history[0];
      const lines=[];
      if(v.completed&&last?.completed){
        const finished=last.finished??[{track:last.completed,rank:a.research[last.completed]}];
        lines.push(label('complete')+' · '+finished.map(j=>title(j.track,j.rank)).join(' + ')+
          (a.research.credit?' · '+label('credit')+' '+time(a.research.credit):''));
      }
      const job=A.progress(a,v,v.seconds,sales);
      if(job){
        lines.push(title(job.track,job.rank)+' · '+(job.remaining?label('pending')+' '+time(job.remaining):label('ready')));
        const q=job.next;
        if(q)lines.push(title(q.track,q.rank)+' · '+(!q.remaining?label('ready'):
          (!job.remaining&&!sales?label('sale'):q.remaining<q.seconds?label('pending'):label('queued'))+' '+time(q.remaining)));
      }
      return lines.join(' → ');
    }catch{return ''}
  }
  const crewName=id=>VoyageLoadout.profile(id)[0];
  const reward=(track,rank)=>track==='arsenal'?label('cap')+' +'+(rank+1):
    A.access[track][rank].map(id=>track==='crew'?crewName(id):id).join(' · ');
  function armStat(id,slot,n,showName=true){
    const [k,step]=PersonalArms.tuning[id][slot];
    const unit={arc:'°',cone:'°',spread:'%',guard:' s',pierce:'',drone:' m/s',return:' m/s'}[k]??' m';
    return (showName?label(k)+' ':'')+(n?k==='spread'?'−':'+':'')+Number((step*n).toFixed(2))+unit;
  }
  function terminal(v,button,arc,text){
    let track='flight',pilot=v.crew?.major||'rush',slot=0;
    function select(cmd){
      if(Object.hasOwn(A.programs,cmd))track=cmd;
      if(FieldCrew.ids.includes(cmd))pilot=cmd;
      if(cmd==='ranged'||cmd==='melee')slot=Number(cmd==='ranged');
    }
    function transaction(page,a){
      if(page!=='lab')return A.upgrade(pilot,slot,A.weaponLevel(a,pilot,slot));
      const lab=a.research;
      if(!lab.job)return A.study(track,lab[track]);
      if(lab.queue)return A.cancelReservation(track,lab.queue.rank);
      return A.reserve(track,A.nextRank(lab,track),A.key(lab.job));
    }
    const focus=page=>page==='lab'?track:slot?'ranged':'melee';
    function body(page,a,confirm,msg){
      const lab=a.research,job=lab.job;
      const action=(cost,block,info,caption)=>'<footer><div aria-live="polite"><small>'+info+'</small><b>'+
        (confirm?arc(a.balance)+' → '+arc(a.balance-cost):msg||block||'')+'</b></div>'+
        (confirm?button('cancel',text('cancel'))+button('confirm',text('confirm')):
          button('buy',caption||label('enhance')+(cost?'　−'+arc(cost):''),false,!!block))+'</footer>';
      if(page==='lab'){
        const q=lab.queue,cancel=q?.track===track,rank=A.nextRank(lab,track);
        const plan=A.programs[track][rank-1],cost=cancel?-q.price:plan?.[0];
        const block=cancel?'':q?label('waiting'):!plan?label(job?.track===track?'pending':'complete'):lab.data<plan[1]?label('data')+' '+(plan[1]-lab.data)+' '+text('short'):
          cost>a.balance?arc(cost-a.balance)+' '+text('short'):'';
        const cards=Object.keys(A.programs).map((key,i)=>{
          const rows=A.programs[key].map(([price,data,seconds],j)=>{
            const active=job?.track===key&&job.rank===j+1;
            const applied=!job&&lab[key]===j?lab.credit||0:0;
            const queued=q?.track===key&&q.rank===j+1;
            const state=lab[key]>j?label('complete'):active?label('pending')+' '+time(job.remaining):
              queued?label('queued')+' · '+time(seconds):arc(price)+' · '+label('data')+' ×'+data+' · '+time(seconds-applied);
            return '<span class="tier"><small>'+title(key,j+1)+'</small><b>'+reward(key,j+1)+'</b><span>'+state+'</span></span>';
          }).join('');
          return button(key,'<small>0'+(i+1)+'　/　'+key.toUpperCase()+'</small><strong>'+label(key)+'</strong>'+rows,track===key);
        }).join('');
        return '<div class="labTop"><strong>'+label('data')+' × '+lab.data+'</strong><p>'+label('rules')+'</p></div>'+
          '<div class="labBranches">'+cards+'</div>'+
          (job?'<div class="labJob">'+title(job.track,job.rank)+'　'+time(job.remaining)+'<progress max="'+job.seconds+'" value="'+(job.seconds-job.remaining)+'"></progress>'+
            (q?'<b>→ '+label('queued')+' · '+title(q.track,q.rank)+'　'+time(q.seconds)+'</b>':'')+'</div>':'')+
          action(cost,block,plan?title(track,rank)+'　'+(cancel?'+':'')+arc(Math.abs(cost))+' · '+label('data')+' ×'+plan[1]+
            (lab.credit?' · '+label('credit')+' −'+time(lab.credit):''):label(track),label(cancel?'refund':job?'reserve':'begin'));
      }
      const profile=VoyageLoadout.profile(pilot),n=A.weaponLevel(a,pilot,slot),cost=A.weaponPrices[n];
      const block=!A.unlocked(a,pilot)?requirement(pilot):!cost?text('max'):n>lab.arsenal?label('needs')+' · '+title('arsenal',n):
        cost>a.balance?arc(cost-a.balance)+' '+text('short'):'';
      const heads=FieldCrew.ids.map(id=>button(id,VoyageLoadout.bust(id)+crewName(id)+(A.unlocked(a,id)?'':' ◇'),id===pilot)).join('');
      const arms=['melee','ranged'].map((key,i)=>{
        const rank=A.weaponLevel(a,pilot,i),next=Math.min(3,rank+1);
        return button(key,'<small>'+label(key)+'　/　LV '+rank+'　'+('◆'.repeat(rank))+('◇'.repeat(3-rank))+'</small>'+
          '<strong>'+profile[3+i]+'</strong><span>'+armStat(pilot,i,rank)+(rank<3?' → '+armStat(pilot,i,next,false):'')+'</span>'+
          '<span>'+label(i?'gap':'cycle')+' '+(rank?'−':'')+rank*3+'%'+(rank<3?' → −'+next*3+'%':'')+'</span>'+
          styles[pilot][i].map((desc,j)=>'<small class="armPath '+(rank>=j+2?'learned':'')+'">+'+(j+2)+'　'+local(desc)+'</small>').join(''),slot===i);
      }).join('');
      const recovery=({gun:5,well:8,wall:2})[pilot];
      const perk=recovery?'　·　+3 '+label('recharge')+' +'+recovery+' / 3.5 s':'';
      return '<div class="labHeads">'+heads+'</div><div class="labArms">'+arms+'</div>'+
        '<p class="labAdvice">'+label('plating')+perk+'</p>'+
        action(cost,block,profile[0]+'　/　'+profile[3+slot]+'　·　'+label('cap')+' +'+(lab.arsenal+1));
    }
    return {body,select,transaction,focus};
  }
  return {label,terminal,status,requirement};
})();
