using UnityEngine;
using static UnityEngine.Mathf;

namespace OriginOrbit
{
    public sealed partial class BrokerGame
    {
        float X=>W*.5f-556*u;
        float Y=>H*.5f-254*u;
        void Label(float dx,float dy,string text,float size,Color color)=>Text(X+dx*u,Y+dy*u,text,size,color);
        void Stripe(float y,string s,Color c){
            float x=X;
            Box(x,Y+y*u,529*u,52*u,c);
            for(int i=0;i<3;i++)Box(x+(533+i*7)*u,Y+y*u,4*u,52*u,Fade(c,.75f-i*.24f));
            Label(20,y+11,s,18,navy);
        }
        void ScreenBase(string art,string tag,string header,bool panel=true){
            Backdrop(art,.28f);
            if(panel)Panel(X-32*u,Y-28*u,656*u,559*u,cyan);
            Label(0,0,"O    /    O       +       "+tag,16,gold);
            Label(0,46,header,36,ice);
            Box(X,Y+117*u,545*u,1,Fade(gray,.5f));
        }
        void Constellation(bool centerDot=false){
            var p=new Vector2(X+872*u,Y+245*u);
            float t=Time.unscaledTime;
            for(int i=0;i<3;i++){
                float r=(113+54*i)*u,a=t*(.13f+i*.026f)+i*2.37f;
                Ring(p,r,Fade(ice,.26f));
                var q=p+new Vector2(Cos(a),Sin(a))*r;
                Color c=book.charts>i?cyan:gold;
                Line(p,q,Fade(c,.22f),1);
                Ring(q,10*u,c);Bloom(q,27*u,c);
                Text(q.x+14*u,q.y-29*u,Logbook.Names[i],15,ice);
            }
            for(int i=0;i<80;i++){
                var v=new Vector2(Cos(i*PI/40),Sin(i*PI/40));
                Line(p+v*233*u,p+v*(i%10==0?246:236)*u,Fade(ice,.56f),1);
            }
            if(centerDot){Bloom(p,63*u,cyan);Ring(p,7*u,ice);}
            else Sprite(Voyage.Codes[book.craft].ToString(),p,148*u,-18+3*Sin(t*.4f));
        }
        void ConsolePage(){
            switch(page){
                case Page.Title:
                    Backdrop("slo-limb",.26f);
                    for(int i=0;i<64;i++)Box(W*i/64,0,W/64+1,H,Fade(navy,.83f*(1-i/64f)));
                    Constellation(true);
                    Label(0,43,"O R I G I N     O R B I T      /      0 1",20,gold);
                    Label(-6,95,"원점 궤도",79,ice);
                    Label(3,226,"우주 정보상     ·     세 개의 기록과 하나의 푸른 점",20,cyan);
                    Stripe(351,book.opened?"E       이어하기      /      원점 정거장":"E       첫 항해",cyan);
                    Label(0,436,"O    설정       Esc    종료"+(book.opened?"       R    새 항해 기록":""),16,ice);
                    break;
                case Page.Prologue:
                case Page.Epilogue:Story();break;
                case Page.Station:Station();break;
                case Page.Hangar:Hangar();break;
                case Page.Contract:Contract();break;
                case Page.Archive:
                    ScreenBase("slo-nebula","SIGNAL ARCHIVE","선내 기록실");
                    Constellation(true);
                    for(int i=0;i<3;i++){
                        var planet=Logbook.Planet(catalog,i);
                        Label(0,136+i*86,planet.name+"    /    "+(i<book.charts?planet.chart:"미수신"),18,i<book.charts?cyan:gray);
                        if(i<book.charts)Label(0,171+i*86,Logbook.Discovery[i],16,ice);
                    }
                    Label(0,412,((book.endings&1)>0?"1   판매 결말 다시 보기    ":"")+((book.endings&2)>0?"2   도달 결말 다시 보기":""),16,gold);
                    Label(0,469,"Esc    정거장",16,gray);break;
                case Page.Restart:
                    ScreenBase("berth","LOGBOOK","새 항해 기록");
                    Label(0,168,"새 난이도를 확정하면 기존 진행 상황을 덮어씁니다.",18,ice);
                    Stripe(395,"R      처음부터 시작",gold);
                    Label(0,472,"Esc    취소",16,gray);break;
                case Page.Options:
                    ScreenBase("berth","SYSTEM","설정");
                    Label(0,163,"1     전체 음향               "+(muted?"꺼짐":"켜짐"),20,ice);
                    Label(0,219,"2     채집 방식               "+(automatic?"한 번 누르기":"길게 누르기"),20,ice);
                    Label(0,275,"3     화면                     "+(Screen.fullScreen?"전체 화면":"창 모드"),20,ice);
                    Label(0,351,"자동 채집 중에는 이동하거나 E를 다시 누르면 중단됩니다.",16,gray);
                    Stripe(427,"E      적용하고 돌아가기",cyan);break;
                case Page.Difficulty:
                    ScreenBase("berth","PASSAGE   /   01","항해 난이도");
                    Constellation();
                    for(int i=0;i<3;i++){
                        Color col=i==cursor?gold:gray;
                        Label(0,149+67*i,(i==cursor?"◆    ":"◇    ")+new[]{"항해자","정보상","추적자"}[i],20,col);
                        Label(159,153+67*i,new[]{"우주전 피격 "+Voyage.NavigatorDamagePercent+"%    /    적 선체 "+Voyage.NavigatorHullPercent+"%","기준 전투    /    정보료 +10","받는 피해 125%    /    정보료 +25"}[i],16,col);
                    }
                    Label(0,367,"A   D     난이도 변경       ·       정거장에서 다시 선택 가능",16,ice);
                    Stripe(427,"E      "+new[]{"항해자","정보상","추적자"}[cursor]+"로 결정",cyan);break;
            }
            if(noticeTime>0)Text(0,Y+546*u,notice,17,gold,W,TextAnchor.MiddleCenter);
        }
        void Station(){
            ScreenBase("berth","DOCK   /   "+book.Difficulty+"       ·       자동 저장","원점 정거장");
            Constellation(book.charts==3);
            Label(0,139,"아크   "+book.funds+"        석영   "+book.ore+"        파편   "+book.parts,20,cyan);
            Label(0,196,"1   무장  +"+book.rail+"    화력 9.5%       2   장갑  +"+book.plating+"    선체 12  /  감피 5.5%",16,ice);
            Label(0,232,"개조당 석영 3개     ·     R   파편 10개로 석영 3개 추출",16,gray);
            bool pending=book.charts>book.research;
            Label(0,294,"지구 단서    "+book.charts+" / 3       "+(book.charts==0?"첫 의뢰 대기 중":Logbook.Discovery[book.charts-1]),16,gold);
            Label(0,336,book.research==0?"기초 분석기 가동 중":Logbook.Tech[book.research-1]+" 장착 완료",16,cyan);
            Stripe(389,"E       "+(pending?Logbook.Tech[book.research]+" 연구       "+book.Cost(catalog)+" 아크":book.charts<3?Logbook.Names[book.charts]+" 기체 선택":book.endings==3?"기록실 열기":"최종 항해 기체 선택"),gold);
            Label(0,473,"Tab    기록실       3    난이도       O    설정       Esc    타이틀",15,ice);
        }
        void Contract(){
            int i=book.charts;
            if(i==3){
                ScreenBase("slo-nebula","EARTH   /   03 + 01","창백한 푸른 점");
                Constellation(true);
                Label(0,151,"모라    “지금까지 별을 몇 개나 팔았더라.”",18,ice);
                Label(0,197,"“한 번만이라도 직접 가 보고 싶은 건 여기가 처음이야.”",17,ice);
                Label(0,270,visit?"지구행    /    두 지점에서 신호를 관측한 뒤 직접 진입":"슬로행    /    착륙 후 루안에게 지구 좌표 판매",18,gold);
                Label(0,323,book.endings==0?"A   D     목적지 변경     ·     두 결말은 별도 항해로 기록됩니다.":"이전 결말을 보존하고 다른 선택을 체험합니다.",16,gray);
                Stripe(395,visit?"E      지구로 출항":"E      슬로로 출항    /    제시가 640 아크",cyan);
            }else{
                var p=Logbook.Planet(catalog,i);
                ScreenBase("berth","CONTRACT   /   0"+(i+1),p.name+"    /    "+p.guild);
                if(i==0)Sprite("ruan-call",new Vector2(X+864*u,Y+244*u),450*u);
                else Constellation();
                Label(0,145,new[]{"루안    “강이 말라 가요. 물을 구할 곳을 알려 주세요.”","“빙하 아래서 소리가 들려요. 관측소를 옮겨야 할까요?”","“압력 때문에 수송선이 갇혔어요. 안전한 출발 시간이 필요해요.”"}[i],17,ice);
                Label(0,196,new[]{"물 채취","질소 분출구 조사","고압 대기 측정"}[i]+"    /    "+p.chart,17,cyan);
                Label(0,238,"기본 보수    "+(p.value+p.bonus)+" 아크      ·      "+p.tip,15,ice);
                Label(0,300,"1     측면 기습 계약     "+(risk?"수락":"해제"),19,risk?gold:gray);
                Label(0,340,"적기 측면 배치    ·    받는 피해 +18%    ·    보수 +35 아크",16,gray);
                Stripe(395,"E      의뢰 수락 후 출항     /     모라    ·    "+Voyage.Codes[book.craft]+"형",cyan);
            }
            Label(0,472,"Esc    격납고",16,gray);
        }
        void Story(){
            bool start=page==Page.Prologue;
            string[] titles=start?new[]{"아르켄의 밤","늦게 온 좌표","우주 정보상"}:visit?new[]{"신호 지연","푸른 점","첫 번째 답신"}:new[]{"나루의 밤","같은 주파수","장부에 없는 것"};
            string[] lines=start?new[]{
                "밤마다 벽 너머에서 공기 정화기가 울렸다.","어린 나는 그 소리를 들으며 잠들었다.",
                "광물이 떨어져 정화기가 멈춘 밤, 부모님을 잃었다.","몇 년 뒤 알았다. 가까운 위성에 그 광물이 있었다는 걸.",
                "누군가에겐 좌표 한 줄이 내일을 만든다.","그래서 나는 별을 찾아 정보를 판다. 내 이름은 모라."}:visit?new[]{
                "수신 목록에는 바람 소리와 파도 소리뿐이었다.","둘 다 내가 팔아 온 관측 자료에 있던 소리였다.",
                "어디선가 개가 짖었다. 누군가 웃으며 이름을 불렀다.","나는 그 소리를 한 번 더 들으려고 엔진을 껐다.",
                "“지구입니다. 방문 목적을 알려 주세요.”","장부를 닫고 대답했다. “그냥, 한번 와 보고 싶었어요.”"}:new[]{
                "루안이 좌표를 들고 떠났다.","나루에서 가장 먼저 도착한 소식은 아이들의 음성이었다.",
                "“우리 별이랑 같은 색이야?”","답장을 쓰려다 관측창을 열었다.",
                "별은 여전히 작은 점 하나였다.","그곳의 바다가 무슨 색인지는 이제 아이들이 먼저 알게 될 것이다."};
            Backdrop(start?(leaf==0?"slo-limb":"berth"):"slo-nebula",.42f);
            if(!start){
                var p=new Vector2(W*.68f,H*.35f);
                Bloom(p,(65+5*Sin(elapsed))*u,new Color(.27f,.62f,.99f));Bloom(p,12*u,ice);
                Line(p-new Vector2(130,0)*u,p+Vector2.right*130*u,Fade(cyan,.27f),1);
            }
            Box(0,Y+219*u,W,H-Y-219*u,Fade(navy,.92f));
            Label(0,252,"0"+(leaf+1)+"    /    03      +      "+(start?"PROLOGUE":visit?"EARTH":"ARCHIVE"),16,cyan);
            Label(0,291,titles[leaf],34,ice);
            Label(0,366,lines[leaf*2],20,ice);Label(0,405,lines[leaf*2+1],20,ice);
            Label(0,475,leaf==2?(start?"E   항해 준비":"E   정거장으로"):"E   다음",16,gold);
        }
    }
}
