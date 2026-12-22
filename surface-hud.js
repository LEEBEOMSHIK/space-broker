// Shared planetary instruments for touchdown, on-foot exploration and defence.
const SurfaceHud=(()=>{
  const $=id=>document.getElementById(id);
  const icons={
    aftershock:'M5 10l8-7 10 10-8 7zM16 18l-8 9-3-3 8-9M18 25l4-6 1 5 6-3-4 7M4 14l-2 5 5-1',
    fork:'M18 2 7 18h8l-2 12 11-17h-8z M7 7H3v5m22 8h4v6M3 7l6 6m14 7 6 6',
    sync:'M4 16h6m12 0h6M16 4v6m0 12v6M7 12l2-4 4-2m6 0 4 2 2 4m0 8-2 4-4 2m-6 0-4-2-2-4M13 16l3-3 3 3-3 3z',
    pulse:'M3 19 14 6l-2 6h9L10 25l2-6z M23 10h5m-7 6h8m-12 6h8',
    edge:'M5 24 23 6l4-1-1 5-16 16z M6 17l10 10M3 29l5-5M4 13Q8 6 16 4',
    ward:'M16 3q5 4 11 4v8q-1 9-11 14Q6 24 5 15V7q6 0 11-4z M16 10v11m-5-5h10',
    flux:'M16 3C13 10 7 14 7 19a9 9 0 0 0 18 0C25 14 19 10 16 3z M16 14v9m-4-4h8',
    pull:'M6 6v13a10 10 0 0 0 20 0V6h-6v13a4 4 0 0 1-8 0V6z M6 12h6m8 0h6M16 2v9',
    recycle:'M8 10H23V23H8z M23 14h3v5h-3 M12 16h7m-3-3v6M4 12Q11-3 25 6l-1-4m1 4-5 1M28 21Q21 35 7 26l1 4m-1-4 5-1',
    temp:'M12 18V7a4 4 0 0 1 8 0v11a7 7 0 1 1-8 0 M16 12v13m7-15h5m-5 5h3',
    air:'M4 23a13 13 0 1 1 24 0Z M16 20l7-9M8 16h2m5-8v2',
  };
  const icon=id=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+((id==='master'||id==='specialize')?CrewArt.paths[specialty.id]:icons[id])+'"/></svg>';
  const text=(ko,en,ja,zh)=>({en,ja,'zh-Hans':zh}[document.documentElement.lang]||ko);
  // The strip describes the active receiver. Parts stay fitted after a weapon swap.
  function syncInfo(b,id){
    const row={
      pulse:[text('관통 펄스','Piercing pulse','貫通パルス','穿透脉冲'),text('양쪽으로 관통탄 2발 추가','Adds two flanking shots','左右に貫通弾を追加','两侧追加穿透弹'),text('추격 레일','Rail chase','追撃加速','追击轨炮'),text('0.18초 뒤 정면으로 8체 관통탄 발사','Pierces 8 in a line after 0.18s','0.18秒後に正面の8体を貫通','0.18秒后向前发射贯穿8个目标的炮弹')],
      scatter:[text('산탄 펄스','Scatter pulse','散弾パルス','散射脉冲'),text('산탄 5발 → 7발','5 → 7 pellets','散弾5発 → 7発','弹丸5发 → 7发'),text('파열 부채','Breach fan','突破扇','破阵扇'),text('산탄 7발이 각각 최대 3체 관통','Each pellet pierces 3 targets','7発が各3体を貫通','7发弹丸各贯穿3个目标')],
      heavy:[text('집속 펄스','Focused pulse','集束パルス','聚焦脉冲'),text('연쇄 방전 2체 → 3체','Arcs to 3 instead of 2','連鎖放電2体 → 3体','连锁放电2个 → 3个'),text('전격 그물','Arc lattice','雷電網','电弧网'),text('반경 5.2 m 안의 4체까지 연쇄 방전','Arcs to 4 within 5.2 m','半径5.2 mで4体まで放電','向5.2米内最多4个目标放电')],
      echo:[text('잔향 산탄','Echo scatter','残響散弾','回响霰弹'),text('후속 산탄 3발 → 5발','Echo fan of 5 instead of 3','追撃3発 → 5発','回响弹丸3发 → 5发'),text('삼중 잔향','Triple echo','三重残響','三重回响'),text('0.5초 뒤 중앙으로 세 번째 탄막 발사','Third burst down the centre at 0.5s','0.5秒後に中央へ第3射','0.5秒后向中央发射第三轮')],
      prism:[text('빙결 프리즘','Frost prism','凍結プリズム','冰霜棱镜'),text('얼음탄 5발 · 빙결 반경 2.8 m','5 shards · 2.8 m frost','氷弾5発・凍結半径2.8 m','冰弹5发 · 冻结半径2.8米'),text('빙하 파쇄','Glacier burst','氷河粉砕','冰川破裂'),text('빙결 지대가 1.15초 뒤 깨지며 추가 타격','Ice fractures after 1.15s for an extra hit','1.15秒後に凍結面が砕けて追撃','冰面在1.15秒后碎裂并造成追加伤害')],
      nova:[text('성운 투사기','Nebula launcher','星雲投射器','星云发射器'),text('폭발 반경 2.8 → 3.65 m','Blast radius 2.8 → 3.65 m','爆発半径2.8 → 3.65 m','爆炸半径2.8 → 3.65米'),text('쌍성 폭발','Twin nova','双星爆発','双星爆炸'),text('첫 폭발 0.42초 뒤 같은 자리에 재폭발','Detonates again after 0.42s','0.42秒後に同じ場所で再爆発','0.42秒后在原处再次爆炸')]
    }[id];
    const rule=FieldRun.receivers[id],n=FieldRun.interval(b,id);
    if(b.swarm.personal)return {
      part:rule.part,gun:PersonalArms.slot(b,1),
      base:text(n+'회 발사마다 위력 +1','+1 power every '+n+' shots',n+'射ごとに威力＋1','每发射'+n+'次威力+1'),
      name:linkInfo(b.swarm.crew.major).name,
      effect:text('고유 기술 후 6초 내 강화 공격에 연계 추가','Link a powered shot within 6s of a skill','固有技から6秒以内の強化弾に連携追加','技能后6秒内的强化攻击触发联动')
    };
    return {part:rule.part,gun:row[0],base:text(n+'회 발사마다','Every '+n+' shots',n+'射ごとに','每发射'+n+'次')+' · '+row[1],name:row[2],effect:row[3]};
  }
  function linkInfo(id){
    const row={
      rush:[['역주 베기','Backcut','返し斬り','回斩'],['돌파 경로를 거꾸로 벤 뒤 사격 방향으로 한 번 더 벤다','Retrace the dash, then cut along the shot','突進経路を逆に斬り、射線に追撃','逆向斩过突进路线，再沿射线斩击']],
      gun:[['이중 조준','Double sight','二重照準','双重瞄准'],['같은 사선을 두 번 관통한다. 두 번째는 폭이 좁다','Two piercing passes, narrower on the second','同じ射線を2回貫通。2回目は細くなる','沿射线贯穿两次，第二次更窄']],
      bot:[['교차 요격','Crossfire','交差迎撃','交叉拦截'],['두 드론이 주 표적 주변의 다른 적을 나눠 맞힌다','Both drones intercept separate nearby targets','僚機2機が周囲の別の敵を迎撃','两架无人机分头拦截附近目标']],
      matter:[['결정핵','Crystal seed','結晶核','晶核'],['표적 주변을 얼린 뒤 파쇄한다. 석영 상전이 시 위력 증가','Freeze and fracture the target area. Quartz hits harder','凍結後に粉砕。石英なら威力上昇','冻结后粉碎目标区域，石英增强威力']],
      well:[['압축탄','Gravity round','圧縮弾','引力弹'],['조준 지점으로 소형 적을 끌어당긴 뒤 붕괴시킨다','Pull small foes to the aim point, then implode','照準点に小型の敵を引き寄せて崩壊','将小型敌人拉至瞄准点后引爆']],
      life:[['순환 고리','Life circuit','循環の輪','循环链'],['일반 적 최대 3체 연결 · 첫 적중에 보호막 +1','Link up to 3 non-bosses, +1 shield on first hit','通常敵を最大3体つなぎ、初撃でシールド+1','连接最多3个普通敌人，首次命中护盾+1']],
      wall:[['방벽 전진','Shield drive','前進障壁','推进屏障'],['소형 적을 밀어내고 적중마다 장벽 충전 1 획득','Push small foes back, +1 barrier charge per hit','小型の敵を押し戻し、命中ごとに障壁+1','推开小型敌人，每次命中屏障充能+1']],
      time:[['시간차 사격','Afterimage','残像射撃','延时射击'],['잔상이 0.42초 뒤 같은 방향으로 발사 · 사선 0.2초 유지','Anchor fires after 0.42s · trail lasts 0.2s','0.42秒後に残像から射撃・射線が0.2秒残る','残影在0.42秒后开火，弹道持续0.2秒']]
    }[id];
    return {name:text(...row[0]),desc:text(...row[1])};
  }
  function evolutionStrip(info,run){
    const link=linkInfo(specialty.id);
    const cue=text('고유 기술 후 6초 내 첫 진화탄','First evolved shot within 6s of skill','固有技から6秒以内の最初の進化弾','技能后6秒内首枚进化弹');
    const ready=run.picks.includes('sync')&&run.picks.includes(info.part);
    return '<div class="evolutionStrip" data-ready="'+ready+'"><strong>'+info.gun+'</strong>　'+
      (ready?text('진화 완료','Evolved','進化完了','进化完成'):text('원거리 동조','Ranged link','射撃同調','远程同步')+' ＋ '+details(info.part)[0])+
      '　→　<b>'+info.name+'</b><span>'+info.effect+'</span><span class="linkRecipe">'+cue+'　<b>'+link.name+'</b> · '+link.desc+'</span></div>';
  }
  let specialty;
  function details(id,b){
    if(b?.swarm?.personal){
      if(id==='aftershock'){
        const n=['bot','life'].includes(b.swarm.crew.major)?1:2;
        return [text('근접 여진','Aftershock','余震','余震'),
          text('근접 '+n+'체 적중 시 0.4초 뒤 여진 · 쿨타임 7초','Hit '+n+' in melee for an echo after 0.4s. 7s cooldown','近接で'+n+'体に命中、0.4秒後に余震。再使用7秒','近战命中'+n+'个敌人0.4秒后余震，冷却7秒')];
      }
      if(id==='edge')return [text('관성 보조','Momentum','慣性補助','惯性辅助'),text('근접 후 대기 시간 −0.11초','Melee recovery −0.11s','近接硬直 −0.11秒','近战后摇 −0.11秒')];
    }
    if(id==='master')return [specialty.skill+' ✦',specialty.mastery];
    if(id==='specialize')return {
      rush:[text('재돌파','Breakthrough','再突撃','再突进'),text('돌파로 2체 이상 적중 시\n대기 시간 2초 단축','Dash through 2+ targets to cut cooldown by 2s','突撃で2体以上命中時、待ち時間−2秒','突进命中至少2名敌人时冷却−2秒')],
      gun:[text('회수 탄도','Reclaim','回収弾道','回收弹道'),text('삼중 관통 한 줄에 2체 적중 시\n전지 +2 · 발동당 1회','Pierce 2 with one beam to recover 2 cells once per cast','貫通光線1本で2体命中時、電池＋2。発動毎に1回','一束光贯穿2个敌人时回收2电池，每次技能限一次')],
      bot:[text('집중 요격','Rapid wing','集中迎撃','集中拦截'),text('쌍성 편대 공격 간격\n1.82초 → 1.3초','Drone salvo interval 1.82s → 1.3s','ドローン攻撃間隔 1.82秒 → 1.3秒','无人机攻击间隔 1.82秒 → 1.3秒')],
      matter:[text('결정 잔류','Shard bloom','残留結晶','晶体残留'),text('상전이 0.65초 뒤\n반경 3.6 m에 결정 폭발','Crystals burst in 3.6 m after 0.65s','相転移の0.65秒後に半径3.6 mで結晶爆発','相变0.65秒后在半径3.6米内晶爆')],
      well:[text('이중 붕괴','Double collapse','二重崩壊','双重坍缩'),text('우물 붕괴 1초 뒤\n반경 4.5 m에 추가 붕괴','Well collapses again after 1s in a 4.5 m radius','崩壊の1秒後に半径4.5 mで再崩壊','引力井坍缩1秒后在半径4.5米内再次坍缩')],
      life:[text('공생막','Symbiosis','共生膜','共生膜'),text('생명 고리로 3체 이상 적중 시\n보호막 추가 회복 +1','Link 3+ targets to gain 1 extra shield','生命の輪が3体以上に命中でシールド追加＋1','生命链命中至少3个敌人时额外恢复1护盾')],
      wall:[text('예비 축전','Reserve cell','予備蓄電','备用蓄能'),text('반발 장벽 방출 직후\n충전 +6 · 완충 또는 반격','Gain 6 charge after barrier release for a buffer or riposte','反発障壁の放出後に充電＋6','释放反弹屏障后充能＋6')],
      time:[text('초침 가속','Fast echo','秒針加速','秒针加速'),text('시간 잔상 공격 간격\n1초 → 0.72초','Echo interval 1s → 0.72s','残像の攻撃間隔 1秒 → 0.72秒','残影攻击间隔 1秒 → 0.72秒')]
    }[specialty.id];
    const labels={
      sync:[text('원거리 동조','Ranged link','射撃同調','远程同步'),text('장착한 원거리 무기에 맞춰 강화탄 발사','Special shots adapt to your firearm','装備に合わせて強化弾を発射','按装备的武器发射强化弹')],
      aftershock:[text('망치 여진','Aftershock','余震','余震'),text('망치로 2체 적중 시\n0.4초 뒤 여진 · 쿨타임 7초','Hit 2 with a hammer for an echo after 0.4s. 7s cooldown','ハンマーで2体に命中、0.4秒後に余震。再使用7秒','重锤命中2个敌人0.4秒后余震，冷却7秒')],
      fork:[text('분기 방전','Forked arc','分岐放電','分叉放电'),text('봉이나 검으로 2체 적중 시\n주변 2체에 방전 · 쿨타임 8초','Hit 2 with baton or blade to arc to 2 others. 8s cooldown','棒か剣で2体命中時、周囲2体に放電。再使用8秒','棍或剑命中2个敌人时向周围2个敌人放电，冷却8秒')],
      pulse:[text('속사 회로','Rapid cycle','速射回路','速射回路'),text('원거리 발사 간격 −15%','Shot interval −15%','発射間隔 −15%','射击间隔 −15%')],
      edge:[text('관성 보조','Momentum','慣性補助','惯性辅助'),text('근접 재사용 시간 −18%','Melee cooldown −18%','近接待機時間 −18%','近战冷却 −18%')],
      ward:[text('반사 장갑','Deflection','反射装甲','反射装甲'),text('방어 성공 시 보호막 +3\n한 번의 방어에 1회','Block to restore 3 shield once per guard','防御成功でシールド +3（防御ごとに1回）','每次防御首次格挡时护盾 +3')],
      flux:[text('시료 변환','Conversion','試料変換','样本转化'),text('자원 한 묶음 회수 시 보호막 +2','+2 shield per pickup','資源回収ごとにシールド +2','每回收一份资源护盾 +2')],
      pull:[text('자기장 확장','Wide field','磁場拡張','磁场扩展'),text('회수 자석 반경 +2 m','Pickup radius +2 m','回収範囲 +2 m','回收半径 +2 m')],
      recycle:[text('충격 발전','Kinetic cell','衝撃発電','冲击发电'),text('근접으로 3마리 격파할 때마다 전지 +1','+1 cell per 3 melee kills','近接で3体倒すごとに電池 +1','每近战击败3个敌人电池 +1')]
    };
    return labels[id];
  }
  // A small orthographic atlas portrait. Terrain, rim light and etched marks are
  // generated once per world. No actual resource or exploration coordinates.
  const portraits=new Map();
  function portrait(region){
    if(portraits.has(region))return portraits.get(region);
    const c=document.createElement('canvas');c.width=c.height=192;
    const g=c.getContext('2d'),image=g.createImageData(192,192);
    const palette=region.temperature<100?[144,211,241]:region.pressure>200?[156,175,105]:[236,130,69];
    const noise=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
    function layer(x,y){
      const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
      return (noise(a,b)*(1-u)+noise(a+1,b)*u)*(1-v)+(noise(a,b+1)*(1-u)+noise(a+1,b+1)*u)*v;
    }
    for(let i=0;i<192*192;i++){
      const x=(i%192-96)/72,y=(Math.floor(i/192)-96)/72,r=x*x+y*y;
      if(r>1)continue;
      const z=Math.sqrt(1-r),a=Math.atan2(x,z)+region.temperature,b=Math.asin(y)+x*.32;
      const h=layer(a*4,b*6)+.56*layer(a*11,b*17)+.28*layer(a*30,b*41);
      const cloud=Math.max(0,layer(a*3,b*22+h*3)-.62)*1.8;
      const light=.11+1.06*Math.max(0,-.65*x-.59*y+.5*z);
      const base=h<.74?[28,110,140]:palette;
      for(let j=0;j<3;j++)image.data[4*i+j]=[4,13,26][j]+light*((1-cloud)*base[j]*(.34+h*.55)+cloud*238)+Math.pow(1-z,3)*[75,157,212][j];
      image.data[4*i+3]=255;
    }
    g.putImageData(image,0,0);g.translate(96,96);
    g.strokeStyle='#e5bd80';g.lineWidth=2;
    g.beginPath();g.arc(0,0,82,0,Math.PI*2);g.stroke();
    for(let n=0;n<48;n++){
      g.rotate(Math.PI/24);g.beginPath();g.moveTo(0,85);g.lineTo(0,n%6?89:96);g.stroke();
    }
    g.rotate(-.36);g.beginPath();g.ellipse(0,0,96,21,0,0,Math.PI);g.stroke();
    const url=c.toDataURL();portraits.set(region,url);return url;
  }
  function face(node,region,mods,title,footer){
    const risk=FieldEnvironment.hazards(region,mods).length;
    const stamp=[region.name,title,risk,footer].join('|');
    if(node.dataset.stamp===stamp)return;
    node.dataset.stamp=stamp;
    node.innerHTML='<div class="worldFace"><img alt="" src="'+portrait(region)+'"><div><b>'+title+'</b><div class="climate">'+icon('temp')+Math.round(region.temperature-273.15)+'°C <i></i>'+icon('air')+region.pressure+' kPa</div></div></div>'+
      (risk?'<div class="planetRisk">'+FieldEnvironment.hazards(region,mods).join(' · ')+'</div>':'')+footer;
  }
  function location(info){
    const panel=$('planetPlate');
    panel.hidden=!info;
    panel.parentElement.classList.toggle('touchdown',!!info?.parked);
    if(!info)return;
    const {region,mods,parked,hull,heading,position,home}=info;
    const footer=parked?text('선체','Hull','船体','船体')+' '+Math.ceil(hull)+'%　·　'+$('gearText').textContent:'<span id="fieldBearing"></span>';
    face(panel,region,mods,region.name+'　<span>'+region.site+'</span>','<div class="plateFoot">'+footer+'</div>');
    if(!parked){
      const bearing=(Math.round(heading*180/Math.PI)+450)%360;
      const d=Math.round(Math.hypot(home.x-position.x,home.y-position.y));
      const value=['N','NE','E','SE','S','SW','W','NW'][Math.round(bearing/45)%8]+'　'+String(bearing).padStart(3,'0')+'°　 ·　'+text('모선','Ship','母船','母舰')+' '+d+' m';
      if($('fieldBearing').textContent!==value)$('fieldBearing').textContent=value;
    }
  }
  function wave(b){
    if(b.swarm?.crew)specialty=FieldCrew.roster[b.swarm.crew.major];
    const panel=$('wavePlanet'),slots=$('runSlots');
    const active=!!b.swarm&&!b.practice;
    panel.hidden=!active;
    const picks=b.swarm?.run?.picks||[];
    slots.hidden=!active||b.mode==='ready';
    const name=$('gearName');
    if(!active||!picks.includes('sync'))delete name.dataset.nextShot;
    if(!active)return;
    SurfaceDials.update(b);
    const title=document.querySelector('.gas-mission small').textContent.replace(/\s*\/\s*/,' · ');
    face(panel,b.kit.region,b.kit.mods,title,'');
    const gun=picks.includes('sync')?FieldRun.receiver(b):null;
    const stamp=[document.documentElement.lang,b.swarm.crew?.major,gun,...picks].join();
    if(slots.dataset.ids!==stamp){
      slots.dataset.ids=stamp;
      if(specialty)slots.style.setProperty('--specialty',specialty.color);
      slots.innerHTML='<span>'+text('출격 개조','Run mods','出撃改造','本局改装')+'</span>'+[0,1,2].map(i=>{
        const id=picks[i];
        return id?'<i data-mod="'+id+'" title="'+details(id,b).join(' · ')+'">'+icon(id)+'</i>':'<i>✧</i>';
      }).join('');
    }
    if(gun){
      const badge=slots.children[picks.indexOf('sync')+1],rule=FieldRun.receivers[gun];
      const count=b.swarm.run.charges?.[gun]||0;
      const link=b.swarm.crew.arts?.link;
      const left=link?.gun===gun?Math.max(0,Math.ceil(link.until-b.time)):0;
      if(badge.dataset.charge!==String(count)||badge.dataset.left!==String(left)){
        badge.dataset.left=left;
        const info=syncInfo(b,gun),evolved=picks.includes(rule.part);
        badge.title=info.gun+' · '+info.base+' / '+(evolved?info.name+' · '+info.effect:details(info.part)[0]+' → '+info.name);
        badge.dataset.charge=count;
        badge.dataset.evolved=evolved;
        badge.dataset.primed=count===FieldRun.interval(b,gun)-1;
        badge.style.setProperty('--charge',count/FieldRun.interval(b,gun)*360+'deg');
        if(left){
          name.dataset.nextShot='✦ '+linkInfo(specialty.id).name+'  '+left+'s  ·  '+(FieldRun.interval(b,gun)-count)+text('발',' shots','発','发');
        }else if(badge.dataset.primed==='true'){
          name.dataset.nextShot='✦ '+(evolved?info.name:text('강화탄','Charged','強化弾','强化弹'));
        }else delete name.dataset.nextShot;
      }
    }
    const weapon=picks.findIndex(id=>id==='aftershock'||id==='fork');
    if(weapon>=0){
      const badge=slots.children[weapon+1];
      const usable=(picks[weapon]==='aftershock')===(b.kit.meleeId==='gravity');
      const countdown=Math.max(0,Math.ceil((b.swarm.run.procAt||0)-b.time));
      const state=!usable?'off':countdown?String(countdown):'ready';
      if(badge.dataset.state!==state)badge.dataset.state=state;
    }
  }
  let active;
  function open(b,choose){
    if(b.swarm.crew)specialty=FieldCrew.roster[b.swarm.crew.major];
    const panel=$('fieldDraft'),run=b.swarm.run;
    if(specialty)panel.style.setProperty('--specialty',specialty.color);
    active={run,choose};
    const info=run.options.includes('sync')||run.picks.includes('sync')?syncInfo(b,FieldRun.receiver(b)):null;
    panel.classList.toggle('wide-deck',run.options.length===4);
    panel.innerHTML='<div class="modDeck"><div class="modKicker">◆　'+b.kit.region.name+'　 /　 '+(b.slo?b.slo.active.name+'  ·  봉쇄 해제 보상':'WAVE 0'+(b.swarm.wave+1))+'　◆</div>'+
      '<h2 id="draftHeading">'+text('관측 자료로 장비 개조','Adapt your equipment','観測データで装備を改造','使用观测数据改装装备')+'</h2>'+
      '<p>'+text('이번 출격이 끝날 때까지 적용됩니다.','Applies for this landing only.','今回の出撃のみ有効です。','仅本次出击有效。')+'</p>'+
      (run.picks.length?'<div class="modInstalled">'+run.picks.map(id=>icon(id)+details(id,b)[0]).join('　·　')+'</div>':'')+
      '<div class="modRow">'+run.options.map((id,i)=>{
        const [name,description]=details(id,b);
        const desc=id==='sync'?info.base:description;
        const evolves=info&&((id==='sync'&&run.picks.includes(info.part))||(id===info.part&&run.picks.includes('sync')));
        const tag=evolves?text('상위 진화','Evolve','上位進化','进化'):id==='sync'?info.gun:id==='specialize'?specialty.name+' · '+text('특화','Specialty','特化','专精'):id==='master'?text('주전공 강화','Mastery','専攻強化','主修强化'):id==='fork'||id==='aftershock'?text('무기 연계','Weapon link','武器連携','武器联动'):'';
        return '<button type="button" data-mod="'+id+'" data-evolve="'+!!evolves+'"><kbd>'+(i+1)+'</kbd>'+(tag?'<small>'+tag+'</small>':'')+'<i>'+icon(id)+'</i><b>'+name+'</b><span>'+desc+'</span></button>';
      }).join('')+'</div>'+(info?evolutionStrip(info,run):'')+'<div id="modHint"></div></div>';
    panel.querySelectorAll('button').forEach((button,i)=>{
      button.onclick=()=>choose(i);
      button.onpointerenter=()=>highlight(i);
      button.onfocus=()=>highlight(i);
    });
    panel.hidden=false;highlight(run.index);hints();
  }
  function hints(){
    const hint=$('modHint');
    const digits=active.run.options.map((_,i)=>i+1).join('  ');
    const value=(PilotInput.pad?'◀ LS ▶　 /　'+PilotInput.buttons[0]:digits+'　 /　 ◀ ▶　 Enter')+'　'+text('선택','Select','選択','选择');
    if(hint.textContent!==value)hint.textContent=value;
    $('fieldDraft').classList.toggle('with-pad',PilotInput.pad);
  }
  function highlight(i){
    active.run.index=i;
    $('fieldDraft').querySelectorAll('button').forEach((btn,j)=>btn.setAttribute('aria-pressed',String(j===i)));
  }
  function key(k){
    const {run,choose}=active;
    const n=run.options.length;
    if(/^[1-4]$/.test(k)&&Number(k)<=n){choose(Number(k)-1);return}
    if(['Enter','e'].includes(k))choose(run.index);
    if(['ArrowLeft','a'].includes(k))highlight((run.index+n-1)%n);
    if(['ArrowRight','d'].includes(k))highlight((run.index+1)%n);
  }
  function close(){
    active=null;$('fieldDraft').hidden=true;$('fieldDraft').replaceChildren();
  }
  return {location,wave,open,key,hints,close};
})();
