// Derive objectives from sales and station receipts. Viewing the log never advances a quest.
const VoyageGuide=(()=>{
  const copy={
    tab:'항해 목표|Voyage goals|航海目標|航行目标',
    stored:'정거장 보관|Archived|保管済み|已存档',
    acquired:'귀환 시 보관|Archive on return|帰還時に保管|返航时存档',
    available:'현지 판매 가능|Ready to sell|現地で売却可|可在当地出售',
    find:'미확보|Undiscovered|未取得|尚未获取',
    lost:'다음 항해|Next voyage|次の航海|下次航行',
    left:'주민이 철수했습니다. 다음 항해에서 루안을 찾으세요.|Residents evacuated. Visit Ruan next voyage.|住民は避難しました。次の航海でルアンを訪ねましょう。|居民已撤离。下次航行时去找鲁安。',
    elsewhere:'다른 상인에게 판매했습니다. 다음 항해에서 다시 조사할 수 있습니다.|Sold to another buyer. Survey again next voyage.|他の商人に売却しました。次の航海で再調査できます。|已出售给其他商人。下次航行时可重新调查。',
    equipped:'장착됨|Equipped|装備済み|已安装',
    bankEnding:'결말을 정거장에 기록하려면 귀환하세요. 계속 항해할 수도 있습니다.|Dock to archive your ending, or continue sailing.|帰還すると結末が保存されます。航海の続行も可能です。|返航以记录结局，也可继续航行。',
    bring:'세 관측 자료를 모았습니다. 정거장에 귀환해 기준별을 대조하세요.|All three observations secured. Return to align the stars.|観測資料が揃いました。帰還して基準星を照合しましょう。|三份观测资料已集齐。返航后比对基准星。',
    align:'관측 의뢰에서 기준별을 대조하세요.|Align the stars in Survey jobs.|観測依頼で基準星を照合しましょう。|请在观测委托中比对基准星。',
    next:'다음 항해에서 남은 자료를 모으세요. 확보한 자료는 정산 후 남습니다.|Collect the rest next voyage. Return to archive your observations.|残りは次の航海で。入手済みの資料は帰還時に保管されます。|返航时将保存已取得的资料，下次航行可继续收集。',
    path:'첫 슬로행 기함을 격파한 뒤 착륙 전에 지구행 항로를 선택하세요.|Defeat the first Slo flagship, then choose Earth before landing.|最初のスロ行き旗艦を倒し、着陸前に地球航路を選びましょう。|击败前往斯洛的首艘旗舰后，在着陆前选择地球航线。',
    past:'슬로행 분기점을 지났습니다. 다음 출항에서 기함 격파 후 지구행을 선택하세요.|Past the fork. Choose Earth after defeating the flagship next voyage.|分岐点を通過しました。次の航海で旗艦撃破後に地球へ。|已通过分岔口。下次航行击败旗舰后选择地球。',
    sell:'지구 좌표는 현지 상인에게 직접 제시할 수 있습니다.|You can offer Earth’s coordinates to a local trader.|現地商人に地球の座標を提示できます。|可向当地商人出示地球坐标。',
    gear:'정거장 장거리 항법에서 이 기체에 장착하세요.|Install on this ship at the station in Deep flight.|ステーションの長距離航法でこの機体に装備します。|在空间站的长程导航中为此舰安装。',
    archived:'판매와 직접 방문을 모두 기록했습니다. 항해 이력에서 두 결말을 다시 볼 수 있습니다.|Sale and visit recorded. Replay both endings in Voyage history.|売却と訪問を記録しました。航海履歴で両方の結末を再生できます。|出售和亲访均已记录。可在航行历史中回看两个结局。',
    buyer:'지구 방문을 기록했습니다. 다음 항해에서 루안, 이렌 또는 바루에게 지구 좌표를 제시할 수 있습니다.|Visit recorded. On a future voyage, offer the coordinates to Ruan, Iren or Baru.|訪問を記録しました。次の航海でルアン、イレン、バルに地球の座標を提示できます。|已记录亲访。下次航行可向卢安、伊伦或巴鲁出示地球坐标。',
    fly:'장거리 항법 장비를 갖춘 기체로 출항하세요.|Depart in a ship equipped for deep flight.|長距離装備のある機体で出航しましょう。|驾驶具备长程装备的舰船出发。',
    done:'귀환 정산 후 항해 이력에서 다시 볼 수 있습니다.|Settle at the station to replay from the log.|帰還後に航海履歴で再生できます。|返航结算后可在航行记录中回看。',
    jump:'추가 항로의 기함을 격파하고 도약 지점으로 진입하세요.|Defeat the second flagship and enter the jump point.|追加航路の旗艦を倒し跳躍点へ。|击败第二艘旗舰后进入跃迁点。',
    data:'자료|Data|資料|资料',
    or:'또는|or|または|或'
  };
  const t=id=>copy[id].split('|')[Math.max(0,['ko','en','ja','zh-Hans'].indexOf(Origin.settings.language))];
  function progress(s,account){
    const v=s.voyage,j=v.journey,fit=j.fit||{},a=StationAccount;
    const sent=a.deliveries(v),plates={},rows=[];
    for(const p of Object.keys(a.orders)){
      const key=a.orders[p].key;
      const sale=s.assays.find(item=>item.key===key);
      const stored=account?.board.plates[p]||fit.archived?.includes(p);
      const evacuated=p==='slo'&&s.crises?.slo?.phase==='lost';
      const state=stored?'stored':sent.includes(p)?'acquired':evacuated||sale?.sold?'lost':sale?'available':'find';
      const found=state==='stored'||state==='acquired';
      if(found)plates[p]=true;
      rows.push({p,state,detail:found?StationOrders.t(p+'Clue'):state==='lost'?t(evacuated?'left':'elsewhere'):StationOrders.t(p+'Brief')});
    }
    const count=Object.keys(plates).length,matched=!!(account?.board.matched||fit.earthSale||fit.interstellar?.length||fit.matched);
    const parts=account?a.installed(account,v.craft):fit.interstellar||[];
    const ready=parts.includes('lens')||parts.includes('jump');
    const focus=rows.find(row=>row.state==='available'&&row.p===Voyage.port(v))||
      rows.find(row=>['available','find'].includes(row.state));
    let hint,tab='board';
    if(!matched)hint=count===3?t(account?'align':'bring'):focus?focus.detail:t('next');
    else if(account?.board.endings?.visit){hint=t(account.board.endings.sale?'archived':'buyer');tab='log'}
    else if(j.ending&&!account){hint=t('done');tab='log'}
    else{
      tab='deep';
      const r=j.route;
      if(account)hint=ready?t('fly'):t('gear');
      else if(r.deepLeg)hint=t('jump');
      else if(!ready)hint=t('gear');
      else hint=t(r.destination||j.visits.length||r.mode==='approach'?'past':'path');
      if(account?!account.board.endings.sale:fit.earthSale)hint+=' '+t('sell');
    }
    return {count,plates,matched,rows,parts,ready,tab,hint,focus:focus?.p};
  }
  // Only recommend docking after the missing observation was sold. A fourth
  // leg remains available, and closing an ending never forces a settlement.
  function portPlan(s){
    const v=s?.voyage,j=v?.journey;
    if(!j?.launched||v.completed||v.returning)return '';
    if(j.ending?.seen)return t('bankEnding');
    if(j.fit?.matched)return '';
    const held=new Set([...(j.fit?.archived||[]),...StationAccount.deliveries(v)]);
    return Object.keys(StationAccount.orders).every(port=>held.has(port))?t('bring'):'';
  }
  function render(s,player){
    const g=progress(s),o=StationOrders,r=s.voyage.journey.route;
    if(r.mode==='deep'&&r.deep&&player)g.hint=DeepSpace.readout(r.deep,player).join('　·　');
    const module=id=>{
      const [cash,data]=StationAccount.modules[id];
      return DeepSpace.t(id)+'　·　'+(g.parts.includes(id)?t('equipped'):cash+' ARC / '+t('data')+' '+data);
    };
    const details=g.matched?'<section><b>'+module('atlas')+'</b><p>'+module('lens')+'</p><p>'+t('or')+'　'+module('jump')+'</p></section>':
      g.rows.map(({p,state,detail})=>'<section class="clue-'+state+'"><b>'+o.t(p)+'　·　'+t(state)+'</b><p>'+
        (state==='find'||state==='available'?o.t(p+'Job'):detail)+'</p></section>').join('');
    return '<div class="opMission"><div><small>'+o.t('clues')+'　'+g.count+' / 3</small><h2>'+o.t(g.matched?'earth':'signal')+'</h2>'+
      o.chart(g)+'<p>'+g.hint+'</p></div><div>'+details+'</div></div>';
  }
  return {progress,portPlan,render,t};
})();
