/* Surface buyers, their local demand, and transmissions from the port network. */
const Markets=(()=>{
  const ports={
    slo:{name:'루안',port:'슬로 나루 시장',role:'항로 정보 매입상',color:[174,111,61],hello:'급수선이 곧 출항해요. 길에서 무엇을 확인하셨나요?',rates:{intelF:1,intelG:1.4,intelH:1,intelI:1.5,intelJ:1,intelK:1.3,intelL:.95,intelA:1.35,intelB:.95,intelC:1.1,intelD:1,water:1.2}},
    neve:{name:'이렌',port:'네브 저온 관측소',role:'관측대 정보 매입상',color:[72,132,161],hello:'밖은 춥지요. 어느 지점에서 직접 측정했는지 들려주세요.',rates:{intelF:1.4,intelG:1,intelH:1.4,intelI:.9,intelJ:1.3,intelK:1,intelL:1.5,intelA:.85,intelB:1.5,intelC:1.3,intelD:.9,liquidNitrogen:.7,nitrogen:.8,reportSold:1.4,fieldSold:.8}},
    tal:{name:'바루',port:'탈 분지 정비항',role:'정비항 정보 매입상',color:[108,137,87],hello:'여기는 정비선들이 보급받는 항구입니다. 어떤 소식을 가져오셨나요?',rates:{intelF:1.1,intelG:.9,intelH:.85,intelI:1.15,intelJ:1.2,intelK:1.45,intelL:1,intelA:1.1,intelB:1.15,intelC:.9,intelD:1.45,air:1.2,carbon:.8,sold:1.2,reportSold:.8}}
  };
  const messages={
    talPassed:{port:'tal',from:'탈 수송 길드 → 정비항',text:'네브의 액체질소 좌표는 다른 곳에 독점 판매됐습니다. 이번 항해에서 헤른을 보낼 수 없습니다.'},
    neveNeed:{port:'neve',from:'네브 관측 연합 → 탐사선',text:'시료관을 비울 질소가 부족합니다. 분출구에서 확인한 기체 질소 좌표를 이렌에게 가져오세요. 액체질소 좌표는 탈에서도 찾고 있습니다.'},
    neveLimit:{port:'neve',from:'네브 저온 관측소',text:'시료관 두 곳을 닫습니다. 기체 질소 좌표에 긴급 수당 10%를 지급합니다.'},
    neveLast:{port:'neve',from:'이렌 → 현지 정보상',text:'마지막 시료관만 남았어요. 가동 중단 전까지 질소 분출구 정보에 25%를 더 드릴게요.'},
    neveOffline:{port:'neve',from:'네브 관측 연합',text:'시료관 가동 중단. 긴급 예산은 소진됐지만 이렌에게 분출구 위치를 전하면 재가동할 수 있습니다.'},
    neveInbound:{port:'neve',from:'네브 채집반 → 이렌',text:'기체 질소 분출구를 확인했습니다. 60초 뒤 시료관에 공급합니다.'},
    neveSafe:{port:'neve',from:'이렌 → 관측 연합',text:'질소 공급이 안정됐어요. 시료관을 비우고 다음 관측을 시작합니다.'},
    talLimit:{port:'tal',from:'탈 수송 길드',text:'검출기 출력을 절반으로 낮춥니다. 액체질소 좌표에 긴급 수당 10%를 지급합니다.'},
    talLast:{port:'tal',from:'바루 → 입항선',text:'검출기가 과열되고 있습니다. 가동 중단 전까지 액체질소 좌표에 25% 더 지급합니다.'},
    talOffline:{port:'tal',from:'탈 수송 길드',text:'검출기 가동 중단. 긴급 수당 지급을 종료합니다. 바루는 복구용 액체질소 좌표를 계속 매입합니다.'},
    neveCamp:{port:'neve',from:'이렌 → 입항선',text:'슬로에서 온 가족들이 관측소 서쪽에 자리를 잡았습니다. 물통에 나루 문양이 보이면 거기예요. 헤루가 당신을 찾습니다.'},
    sloRelay:{port:'slo',from:'나루 시장 · 비상 기록기',text:'마지막 철수선 출항. 정수막은 해체하지 못했다. 북쪽 저수조 아래 보관함에 회수용 도면을 남긴다.'},
    sloVault:{port:'slo',from:'선내 AI · 신규 정보',text:'슬로 정수막의 저온 재가동 절차와 회수 좌표를 복원했습니다. 네브 관측소 이렌이 매입을 요청했습니다.'},
    neveFilters:{port:'neve',from:'헤루 → 나루 사람들',text:'회수팀에 절차를 전했습니다. 정수막이 오면 서쪽 숙소 옆 취수장을 다시 돌릴 수 있어요.'},
    neveWater:{port:'neve',from:'헤루 → 나루 사람들',text:'첫 물이 나옵니다! 서쪽 취수장에 푸른 불이 켜졌어요. 이제 가까운 쪽에서 물을 받으세요.'},
    sloRations:{port:'slo',from:'슬로 나루 → 정거장',text:'급수량을 절반으로 줄였습니다. 루안이 급수선 항로와 취수 지점 정보를 10% 더 주고 삽니다.'},
    sloCritical:{port:'slo',from:'루안 → 정보상',text:'저수조 바닥이 보여요. 항로와 취수 지점 추가금은 25%입니다. 멸망도 100%에 이르면 시장을 닫고 철수합니다.'},
    sloLast:{port:'slo',from:'슬로 관제 → 전 선박',text:'마지막 대피선이 대기 중입니다. 아직 나루에서 루안에게 항로 정보를 전할 수 있습니다.'},
    sloLost:{port:'slo',from:'슬로 관제 · 최종 교신',text:'주민 철수 완료. 슬로 정착지의 운영을 종료합니다. 나루 시장 폐쇄로 미결 의뢰와 현지 거래는 만료됐습니다.'},
    sloIntake:{port:'slo',from:'나루 정수장 → 루안',text:'알려 주신 취수 지점에서 원수를 끌어옵니다. 비축수 소모가 절반으로 줄었어요. 급수선 항로는 여전히 필요합니다.'},
    sloInbound:{port:'slo',from:'급수선 → 슬로 나루',text:'파편 관측값을 확인했습니다. 안전한 항로로 출발합니다. 90초 뒤 하역을 마칩니다.'},
    sloSafe:{port:'slo',from:'루안 → 급수선',text:'저수조에 물이 찼어요. 오늘은 물통을 몇 개씩 가져와도 됩니다. 급수 제한을 해제합니다.'},
    surveyTow:{port:'slo',from:'슬로 예인선 → 나루 시장',text:'옛 측량선 신호가 다시 들립니다. 안쪽에는 회전하는 잔해가 있어요. 좌표를 직접 확인한 배는 나루에서 루안을 찾아주세요.'},
    riverWater:{port:'slo',from:'슬로 나루 → 급수선',text:'급수선, 이쪽은 나루입니다. 강둑에서 원수를 받을 만한 곳을 찾고 있어요. 수질과 좌표는 시장에서 루안이 직접 확인합니다.'},
    shortage:{port:'tal',from:'탈 분광 관측소 → 분지 정비항',text:'예비 냉각통도 바닥입니다. 액체질소를 뜰 수 있는 좌표가 들어오면 바루에게 넘겨주세요. 수송선은 대기 중입니다.'},
    dispatched:{port:'tal',from:'탈 분지 정비항 → 수송선 헤른',text:'바루가 확인한 채취 좌표를 보냅니다. 단열 탱크를 싣고 출항하세요.'},
    supplied:{port:'tal',from:'수송선 헤른 → 탈 분광 관측소',text:'냉각통 하역을 마쳤습니다. 검출기 온도가 안정됐습니다. 추가 좌표 수배를 종료합니다.'}
  };
  // Elapsed play seconds at the nominal rate, independent of save timestamps.
  // A port without a configured emergency remains at its normal market rates.
  const emergencies={
    slo:{initial:20,deadline:2400,transit:90,route:'sold',source:'slo/liquid',
      relief:'sloInbound',intake:'sloIntake',restored:'sloSafe',
      events:{60:'sloRations',80:'sloCritical',95:'sloLast',100:'sloLost'}},
    neve:{initial:25,deadline:3000,transit:60,assay:'neve/vent',
      relief:'neveInbound',restored:'neveSafe',events:{60:'neveLimit',80:'neveLast',100:'neveOffline'}},
    tal:{initial:30,deadline:3900,transit:90,assay:'neve/liquid',
      relief:'dispatched',restored:'supplied',events:{60:'talLimit',80:'talLast',100:'talOffline'}}
  };
  // Facilities can restart after a shutdown. Only Slo evacuates its market.
  const exhausted=cfg=>cfg.assay?'offline':'lost';
  function riskFor(port,c){
    const cfg=emergencies[port];
    if(!cfg||c.phase==='safe')return 0;
    if(c.phase==='lost')return 100;
    const level=cfg.initial+(100-cfg.initial)*c.strain/cfg.deadline;
    return level*(1-c.transit/cfg.transit);
  }
  function restoreCrises(saved,ledger){
    const result={};
    for(const [port,cfg] of Object.entries(emergencies)){
      if(cfg.assay&&!ledger.voyage?.journey)continue;
      const row=saved?.[port];
      const limited=(n,max)=>Number.isFinite(n)?Math.min(max,Math.max(0,n)):0;
      const strain=limited(row?.strain,cfg.deadline);
      const diverted=!!cfg.source&&ledger.assays.some(r=>r.sold&&r.key===cfg.source&&(!r.buyer||r.buyer===port));
      const delivered=cfg.assay?ledger.assays.some(r=>r.sold&&r.key===cfg.assay&&r.buyer===port):
        ledger[cfg.route]&&(!ledger.buyers?.[cfg.route]||ledger.buyers[cfg.route]===port);
      // Older completed trades already paid for relief. Never retroactively time out a save.
      const legacy=port==='tal'&&ledger.radio?.some(e=>e.id==='dispatched')&&!ledger.radio.some(e=>e.id==='supplied');
      const transit=delivered?limited(row?row.transit:legacy?ledger.deliveryTime:cfg.transit,cfg.transit):0;
      const phase=delivered?(transit===cfg.transit?'safe':'inbound'):strain>=cfg.deadline?exhausted(cfg):'shortage';
      result[port]={strain,transit,diverted,phase};
    }
    return result;
  }
  function crisisStatus(crises,port){
    const c=crises?.[port],cfg=emergencies[port];
    if(!c||!cfg)return {phase:'normal',risk:0,seconds:0,bonus:0};
    const risk=c.phase==='inbound'?Math.max(1,Math.ceil(riskFor(port,c))):
      c.phase==='shortage'?Math.min(99,Math.floor(riskFor(port,c)+1e-9)):riskFor(port,c);
    const seconds=c.phase==='inbound'?cfg.transit-c.transit:c.phase==='shortage'?
      (cfg.deadline-c.strain)*(c.diverted?2:1):0;
    return {phase:c.phase,risk,seconds:Math.ceil(seconds),diverted:c.diverted,
      bonus:c.phase!=='shortage'?0:risk>=80?25:risk>=60?10:0};
  }
  function advanceCrises(crises,dt,urgent){
    const events=[];
    if(!Number.isFinite(dt)||dt<=0)return events;
    for(const [port,cfg] of Object.entries(emergencies)){
      const c=crises?.[port];
      if(!c)continue;
      if(c.phase==='inbound'){
        c.transit=Math.min(cfg.transit,c.transit+dt);
        if(c.transit>=cfg.transit-1e-7){
          c.transit=cfg.transit;c.phase='safe';events.push(cfg.restored);
        }
      }else if(c.phase==='shortage'){
        const previous=crisisStatus(crises,port).risk;
        c.strain+=dt*(port===urgent?1.15:1)*(c.diverted ? .5 : 1);
        if(c.strain>=cfg.deadline-1e-7){c.strain=cfg.deadline;c.phase=exhausted(cfg)}
        const current=crisisStatus(crises,port).risk;
        for(const [at,id] of Object.entries(cfg.events))if(previous<at&&current>=at)events.push(id);
      }
    }
    return events;
  }
  function supply(crises,port,item){
    const c=crises?.[port],cfg=emergencies[port];
    if(!c||!['shortage','offline'].includes(c.phase))return;
    if(cfg.assay?item.assay?.key===cfg.assay:item.sold===cfg.route){c.phase='inbound';return cfg.relief}
    if(cfg.source&&item.assay?.key===cfg.source&&!c.diverted){c.diverted=true;return cfg.intake}
  }
  function quote(port,id,base,resolved){
    if(port==='tal'&&id==='liquidNitrogen'&&!resolved)return {price:Math.round(base*1.75),reason:'관측소 냉각재 부족',reply:'검출기가 멈췄어요. 이 좌표면 대기 중인 수송선을 보낼 수 있습니다.'};
    const rate=ports[port].rates[id]??1;
    const reason={reportSold:port==='neve'?'관측대 후속 촬영 수요':'현지 관측 수요가 낮음',fieldSold:'슬로 취수지 이용 선박이 적음',sold:'정비선 파편대 운항 증가'}[id];
    return {price:Math.round(base*rate),reason:rate===1?'통상 매입가':reason||(rate<1?'현지 조달이 쉬움':'현지 보급 수요가 높음')};
  }
  return {ports,messages,quote,restoreCrises,crisisStatus,advanceCrises,supply};
})();
