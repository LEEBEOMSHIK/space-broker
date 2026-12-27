using UnityEngine;
using static UnityEngine.Mathf;

namespace OriginOrbit
{
    public sealed partial class BrokerGame
    {
        void Result(){
            bool offer=g.stage==Stage.Offer,loss=g.stage==Stage.Lost;
            if(offer||g.stage==Stage.Receipt){
                ScreenBase(g.Region==0?"waterline":"slo-nebula",g.world.name+"   /   "+g.StationName,offer?g.Record:"전송 완료");
                if(g.Region==0)Sprite("ruan-call",new Vector2(X+864*u,Y+246*u),460*u);
                else Constellation();
                Label(0,152,g.Client+"    /    "+(offer?"매입 제안":"답신"),18,gold);
                if(offer){
                    Label(0,205,g.Sale?"“이주 후보지를 찾고 있어요. 먼저 지구에 연락할게요.”":g.Reading+"      ·      "+g.world.site,18,ice);
                    Label(0,267,g.Sale?"지구 위치와 접근 좌표를 넘기고 정거장으로 돌아갑니다.":"기본 "+g.world.value+"   의뢰 "+g.world.bonus+"   추가 "+g.Bonus+" 아크",16,cyan);
                    Stripe(382,"E      정보 판매      +"+(g.Sale?g.world.earthBid:g.world.value+g.world.bonus+g.Bonus)+" 아크",gold);
                    Label(0,466,"Esc    거래 보류",16,gray);
                }else{
                    Label(0,205,g.Sale?"“첫 답장이 오면 가장 먼저 알려 드릴게요.”":g.world.reply,15,ice);
                    Label(0,262,"원본 보관   /   귀환 시 "+g.Earnings+" 아크 정산",17,cyan);
                    Stripe(382,"E      대화 마치기",cyan);
                }
                return;
            }
            ScreenBase("berth","VOYAGE    /    "+book.Difficulty,loss?"구조 신호 수신":g.Arrival?"지구 궤도 도달":"정거장 귀환 완료");
            Constellation(g.mission==3);
            Label(0,150,loss?"이번 출항의 미정산 자료를 잃었습니다.":g.Arrival?"웜홀 통과    /    푸른 점에서 발신된 신호 수신":g.Record+"    /    +"+g.Earnings+" 아크",19,ice);
            Label(0,215,"격파  "+g.kills+"      석영  "+g.minerals+"      파편  "+g.fragments,18,cyan);
            Label(0,274,loss?"정거장 연구와 개조는 유지됩니다.":g.mission<3?Logbook.Discovery[g.mission]:"결말을 기록했습니다.",17,gold);
            Label(0,328,"계좌 잔액    "+book.funds+" 아크",16,gray);
            Stripe(408,!loss&&g.mission==3?"E      마지막 교신":"E      정거장",cyan);
        }
        void Passage(){
            Backdrop("slo-nebula",.55f);
            var center=new Vector2(W*.5f,H*.5f);
            for(int i=0;i<190;i++){
                var d=new Vector2(Cos(i*23.7f),Sin(i*23.7f));
                float p=Repeat(i*.067f+g.clock*.59f,1);
                Line(center+d*p*p*H,center+d*p*p*H*1.33f,Fade(i%6==0?ice:cyan,Sin(PI*p)),1+i%3);
            }
            Bloom(center,W*.84f*Clamp01(g.clock*.42f),cyan);
            Sprite(g.hull.id,center,155*u*Clamp01(1-g.clock*.36f));
            Box(0,0,W,H,Fade(navy,Clamp01(g.clock-3)));
            if(g.clock>=3.45f)Text(0,H*.48f,"수신 대기     /     지구",22,ice,W,TextAnchor.MiddleCenter);
        }
        void Survey(){
            var p=Map(g.Signal);
            if(g.measure==2){
                for(int i=0;i<12;i++){
                    float r=Repeat(i*.08333f-g.clock*.42f,1);
                    Ring(p,scale*(1.45f+r),Fade(g.Window<3?gold:cyan,Sin(PI*r)*.58f),.85f);
                }
                Bloom(p,scale*4,Fade(cyan,.54f));
                Line(p,p+Vector2.right*scale*3,cyan,2);
            }else{
                Ring(p,scale*2.15f,cyan);
                Ring(p,scale*(.3f+Repeat(g.clock,1.85f)),Fade(cyan,.58f));
                Bloom(p,scale,ice);
            }
            Marker(g.Signal,g.measure==2?"웜홀   /   "+(g.Window<3?"대기":"개방"):"관측점   0"+(g.measure+1),cyan);
        }
    }
}
