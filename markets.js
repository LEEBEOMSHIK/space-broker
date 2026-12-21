/* Surface buyers, their local demand, and transmissions from the port network. */
const Markets=(()=>{
  const ports={
    slo:{name:'루안',port:'슬로 나루 시장',role:'항로 정보 매입상',color:[174,111,61],hello:'급수선이 곧 출항해요. 길에서 무엇을 확인하셨나요?',rates:{intelF:1,intelG:1.4,intelH:1,intelI:1.5,intelJ:1,intelK:1.3,intelL:.95,intelA:1.35,intelB:.95,intelC:1.1,intelD:1,water:1.2}},
    neve:{name:'이렌',port:'네브 저온 관측소',role:'관측대 정보 매입상',color:[72,132,161],hello:'밖은 춥지요. 어느 지점에서 직접 측정했는지 들려주세요.',rates:{intelF:1.4,intelG:1,intelH:1.4,intelI:.9,intelJ:1.3,intelK:1,intelL:1.5,intelA:.85,intelB:1.5,intelC:1.3,intelD:.9,liquidNitrogen:.7,nitrogen:.8,reportSold:1.4,fieldSold:.8}},
    tal:{name:'바루',port:'탈 분지 정비항',role:'정비항 정보 매입상',color:[108,137,87],hello:'여기는 정비선들이 보급받는 항구입니다. 어떤 소식을 가져오셨나요?',rates:{intelF:1.1,intelG:.9,intelH:.85,intelI:1.15,intelJ:1.2,intelK:1.45,intelL:1,intelA:1.1,intelB:1.15,intelC:.9,intelD:1.45,air:1.2,carbon:.8,sold:1.2,reportSold:.8}}
  };
  const messages={
    surveyTow:{port:'slo',from:'슬로 예인선 → 나루 시장',text:'옛 측량선 신호가 다시 들립니다. 안쪽에는 회전하는 잔해가 있어요. 좌표를 직접 확인한 배는 나루에서 루안을 찾아주세요.'},
    riverWater:{port:'slo',from:'슬로 나루 → 급수선',text:'급수선, 이쪽은 나루입니다. 강둑에서 원수를 받을 만한 곳을 찾고 있어요. 수질과 좌표는 시장에서 루안이 직접 확인합니다.'},
    shortage:{port:'tal',from:'탈 분광 관측소 → 분지 정비항',text:'예비 냉각통도 바닥입니다. 액체질소를 뜰 수 있는 좌표가 들어오면 바루에게 넘겨주세요. 수송선은 대기 중입니다.'},
    dispatched:{port:'tal',from:'탈 분지 정비항 → 수송선 헤른',text:'바루가 확인한 채취 좌표를 보냅니다. 단열 탱크를 싣고 출항하세요.'},
    supplied:{port:'tal',from:'수송선 헤른 → 탈 분광 관측소',text:'냉각통 하역을 마쳤습니다. 검출기 온도가 안정됐습니다. 추가 좌표 수배를 종료합니다.'}
  };
  function quote(port,id,base,resolved){
    if(port==='tal'&&id==='liquidNitrogen'&&!resolved)return {price:Math.round(base*1.75),reason:'관측소 냉각재 부족',reply:'검출기가 멈췄어요. 이 좌표면 대기 중인 수송선을 보낼 수 있습니다.'};
    const rate=ports[port].rates[id]??1;
    const reason={reportSold:port==='neve'?'관측대 후속 촬영 수요':'현지 관측 수요가 낮음',fieldSold:'슬로 취수지 이용 선박이 적음',sold:'정비선 파편대 운항 증가'}[id];
    return {price:Math.round(base*rate),reason:rate===1?'통상 매입가':reason||(rate<1?'현지 조달이 쉬움':'현지 보급 수요가 높음')};
  }
  return {ports,messages,quote};
})();
