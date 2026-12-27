using UnityEngine;
using static UnityEngine.Mathf;
namespace OriginOrbit
{
    public sealed partial class BrokerGame
    {
        [System.Serializable] class Deck {public string key;public float x,y,w,h;public float[] rest,open;}
        [System.Serializable] class Fleet {public Deck[] pieces;}
        Fleet art;
        static readonly Color violet=new Color(.76f,.57f,1);
        void LoadFleet(){
            art=JsonUtility.FromJson<Fleet>(Resources.Load<TextAsset>("Fleet").text);
            foreach(var q in art.pieces){
                string id="deck-"+q.key;
                var tex=new Texture2D(2,2,TextureFormat.RGBA32,true);
                if(!tex.LoadImage(Resources.Load<TextAsset>(id).bytes,true))throw new System.Exception(id);
                images[id]=tex;
            }
            foreach(char id in Voyage.Codes)images[id.ToString()]=Resources.Load<Texture2D>(id.ToString());
            images["max"]=Resources.Load<Texture2D>("broker-refits");
        }
        void Hangar(){
            string id=Voyage.Codes[cursor].ToString();
            var ship=System.Array.Find(catalog.ships,t=>t.id==id);
            string[] notes={
                "Shift 돌파 후 0.9초간 방어 강화 · 5초 안에 표식 폭파",
                "0.42초간 누르면 정면의 표적들이 동시에 공명합니다.",
                "세 번 명중한 뒤 다시 누르면 광선으로 전환합니다.",
                "적에게 접근해 파쇄탄 아홉 발을 한곳에 집중하세요.",
                "구체가 터지면 주변 적도 함께 피해를 입습니다.",
                "가속하면서 양 날개의 탄을 한 표적에 맞히세요.",
                "장거리 광선 명중 후 3초간 근접 방어가 강화됩니다.",
                "포위되면 16갈래 파동으로 가까운 적에게 추가 피해를 주세요.",
                "두 돛에서 출발한 광선이 교차하는 곳을 노리세요.",
                "세 발을 같은 표적에 맞히면 마지막 탄이 강화됩니다.",
                "광편 네 개가 기수 앞의 중형함을 우선 추적합니다."};
            if(book.rank==2){
                notes[5]="양 날개로 한 적을 맞힌 뒤 속도를 유지하면 피해가 줄어듭니다.";
                notes[6]="장거리 주포 명중 시 3초 안에 받는 첫 타격을 완화합니다.";
                notes[10]="같은 표적에 유도 광편 3발을 집중하면 방어가 강화됩니다.";
            }
            ScreenBase("slo-nebula","HANGAR    /    "+(cursor+1).ToString("00")+"    +    11",id+"     "+Voyage.Names[cursor]);
            Label(0,138,Voyage.Guns[cursor],24,cyan);
            Label(0,176,notes[cursor],17,ice);
            Label(0,209,"H    "+Voyage.Skills[cursor]+"    /    "+Voyage.Effects[cursor],15,gold);
            for(int j=0;j<3;j++){
                float value=j==0?Voyage.BaseArmor(ship):j==1?ship.speed:ship.accel;
                Label(0,244+j*43,new[]{"선체","최고 속도","추력"}[j],16,gray);
                Bar(X+123*u,Y+(252+j*43)*u,270*u,value/(j==0?145:1.36f),j==0?gold:cyan);
                Label(428,242+j*43,j==0?value.ToString("0"):(value*100).ToString("F0")+"%",17,ice);
            }
            var p=new Vector2(X+855*u,Y+206*u);
            Bloom(p,292*u,Fade(cyan,.32f));
            Ring(p,212*u,Fade(cyan,.28f));
            for(int j=0;j<72;j++){
                var v=Voyage.Axis(j*PI/36);
                Line(p+v*216*u,p+v*(j%6==0?226:219)*u,Fade(gray,.66f),1);
            }
            Sprite(id,p,343*u,23+2*Sin(elapsed));
            Stripe(370,"E      기체 배정     /     의뢰 확인",gold);
            Label(0,437,"A   D     기체 변경       ·       Esc    정거장",16,gray);
            for(int j=0;j<11;j++){
                var v=new Vector2(X+(j*101+49)*u,Y+511*u);
                Panel(v.x-46*u,v.y-36*u,92*u,75*u,j==cursor?gold:gray);
                Sprite(Voyage.Codes[j].ToString(),v+Vector2.right*9*u,51*u,22);
                Text(v.x-39*u,v.y-18*u,Voyage.Codes[j].ToString(),15,j==cursor?gold:gray);
            }
        }
        Vector2 NodePos(Passage.Node n){
            return new Vector2(X+u*(32+1048f*n.depth/(g.route.Total+1)),Y+u*(230+(n.index-(g.route.layers[n.depth].Count-1)*.5f)*83));
        }
        void Route(){
            var r=g.route;
            ScreenBase("slo-nebula","NAV    /    "+g.Important+"     ·     "+g.hull.id+"     /     "+Voyage.Guns[g.craft],
                "항로 선택     "+(r.current.depth+1).ToString("00")+"   /   "+r.Total.ToString("00"),false);
            Panel(X+556*u,Y+8*u,556*u,87*u,cyan);
            Label(578,15,"선체   "+Ceil(g.hp)+" / "+g.HullMax+"       화력   +"+r.Power+"%       방어   +"+r.Guard,18,ice);
            string bonus=r.CombatChain?"3연전    ·    반격 시 장갑 관통 강화":r.Has("dock")?(r.reserve>0?"선체 60% 미만 시 예비 수리 +"+r.reserve:"예비 수리 소진"):"첫 3구역 연속 전투 시 최종형";
            Label(578,54,"개조   "+r.level+" / 3      ·      "+bonus,16,gold);
            foreach(var layer in r.layers)foreach(var n in layer)foreach(var m in n.next){
                bool planned=n==r.current&&m==r.Choice;
                var p=NodePos(n);var q=NodePos(m);
                Color c=planned?gold:n.visited&&m.visited?cyan:Fade(gray,n.reachable?.43f:.16f);
                Line(p,q,c,planned?3:1.4f);
                if(planned)Bloom(Vector2.Lerp(p,q,Repeat(g.clock*.66f,1)),13*u,gold);
            }
            foreach(var layer in r.layers)foreach(var n in layer){
                var p=NodePos(n);
                var c=n==r.Choice?gold:n.visited?cyan:n.visible?ice:gray;
                if(n==r.current){Sprite(g.hull.id,p,48*u,90);continue;}
                Ring(p,13*u,navy);Ring(p,11*u,c);
                if(n.visible){Bloom(p,15*u,c);Ring(p,5*u,c);}
                if(n==r.Choice)Ring(p,(20+Sin(g.clock*4)*2)*u,gold);
                if(n.visible)Text(p.x-60*u,p.y+23*u,n.id=="goal"?g.Important:n.title,14,c,120*u,TextAnchor.MiddleCenter);
            }
            var list=r.current.next;
            for(int j=0;j<list.Count;j++){
                float width=1112f/list.Count,x=j*width;
                var n=list[j];var c=j==r.selected?gold:gray;
                Panel(X+x*u,Y+370*u,(width-10)*u,122*u,c);
                Label(x+18,375,(j==r.selected?"◆   ":"◇   ")+n.title,21,c);
                Label(x+18,419,n.gift,17,ice);
                Label(x+18,454,n.Description+"     /     수리 +"+n.heal,15,cyan);
            }
            Label(0,516,"A   D     항로 변경       /       E     구역 진입",17,gold);
            var choice=r.Choice;
            string hint="구역 통과 후 청록색 출구로 이동하면 항로가 열립니다.";
            if(choice.id=="flag")hint=g.FlagshipHint;
            else if(choice.id=="dock")hint="선체 즉시 수리 +"+choice.heal+"    ·    60% 미만일 때 한 번 더 +"+Ceil(g.HullMax*OriginOrbit.Passage.ReserveFraction);
            else if(choice.depth<=3&&!r.Has("dock"))hint="3연전 보너스    화력 +"+r.ChainPower+"%    방어 +"+r.ChainGuard+"    반격 관통 "+RoundToInt(r.ChainPierce*100)+"%";
            Label(565,516,hint,16,ice);
        }
        static readonly int[,] spans={{8,0,352,361},{356,5,731,345},{736,0,1079,343},{1086,0,1448,340},{24,349,329,704},{330,349,754,691},{741,349,1078,704},{1086,340,1448,698},{0,705,360,1074},{360,703,710,1077},{720,704,1118,1077}};
        void Hull(Vector2 p,Vector2 d){
            float a=Atan2(d.y,d.x)+PI*.5f;
            var axis=Voyage.Axis(a);
            float power=Clamp01(g.speed.magnitude/8);
            for(int i=-1;i<=1;i+=2){
                var start=p-d*scale*.69f+i*axis*scale*.32f;
                var end=start-d*scale*(.22f+power*.55f+(g.dash>0?2:0)+.06f*Cos(g.time*57));
                Line(start,end,Fade(cyan,.36f),8);Line(start,end,ice,2);
                Bloom(start,.45f*scale,cyan);
            }
            if(g.active>0){Bloom(p,scale*2,Fade(gold,.26f));Ring(p,scale*1.43f,Fade(gold,.8f),1,CeilToInt(40*g.active/g.hull.active));}
            if(g.guard>0)for(int k=-11;k<11;k++){var v=p+d*scale*1.32f;Line(v+axis*k*.085f*scale-d*scale*k*k*.003f,v+axis*(k+1)*.085f*scale-d*scale*(k+1)*(k+1)*.003f,cyan,4);}
            if(g.dash>0){
                var trail=Map(g.dashStart);
                for(int wing=-1;wing<=1;wing+=2){var v=axis*wing*scale*.58f;Line(trail,p+v,Fade(cyan,.34f),12);Line(trail+v,p+v,ice,2);}
            }
            if(!g.FinalForm){Sprite(g.hull.id,p,scale*1.74f,a*Rad2Deg);return;}
            int j=g.craft;
            float w=spans[j,2]-spans[j,0],h=spans[j,3]-spans[j,1];
            var uv=new Rect(spans[j,0]/1448f,1-spans[j,3]/1086f,w/1448,h/1086);
            var right=axis*scale*2.42f*w/h;
            var down=-d*scale*2.42f;
            Tile(images["max"],p-(right+down)*.5f,right,down,Color.white,uv);
        }
        void AdmiralView(Voyage.Target t){
            var p=Map(t.p);int j=g.route.design;
            float r=scale*t.scale;
            var c=j==0?cyan:j==1?gold:violet;
            float a=j==2?g.clock*.17f:PI+.09f*Sin(g.clock);
            float f=SmoothStep(0,1,Clamp01(g.warning*1.5f));
            if(t.tell>0||t.open>0){
                Color danger=t.tell<.26f?red:gold;
                if(j==1){
                    Ring(p,7*scale,danger);
                    for(int i=0;i<48;i++){
                        var v=Voyage.Axis(i*PI/24);
                        Line(p+v*7*scale,p+v*(g.Inner(t)?6.6f:7.4f)*scale,danger,2);
                    }
                    Ring(p,(g.Inner(t)?7.55f:6.45f)*scale,cyan);
                }else{
                    Color edge=j==2?cyan:danger;
                    for(int i=-1;i<=1;i+=2){
                        var v=Voyage.Axis(-g.aperture+i*g.Opening);
                        Line(p,p+v*W,Fade(edge,.28f),8);Line(p,p+v*W,edge,2);
                    }
                    for(int i=-8;i<=8;i++){
                        var v=Voyage.Axis(-g.aperture+i*g.Opening/8);
                        float k=3+Repeat(g.clock*6,7);
                        Line(p+v*k*scale,p+v*(k+.22f)*scale,Fade(edge,.7f),3);
                    }
                }
            }
            Bloom(p,r*1.88f,Fade(c,.54f));
            if(j!=2)for(int i=-1;i<=1;i+=2){
                var exhaust=p+new Vector2(.87f,i*.41f)*r;
                Bloom(exhaust,r*.44f,c);
                for(int k=0;k<12;k++){
                    var jet=Vector2.right*r*(.67f+.1f*Sin(g.time*51+i))*.0833f;
                    Line(exhaust+k*jet,exhaust+(k+1)*jet,Fade(c,(12-k)/13f),14-k);
                    if(k<7)Line(exhaust+k*jet,exhaust+(k+1)*jet,Fade(ice,.78f),7-k);
                }
            }
            foreach(var q in art.pieces){
                if(q.key[0]-'A'!=j)continue;
                var rot=Lerp(q.rest[2],q.open[2],f);
                var local=new Vector2(Lerp(q.rest[0],q.open[0],f),Lerp(q.rest[1],q.open[1],f))*.01f;
                var center=p+r*(Voyage.Axis(a)*local.x+Voyage.Axis(a+PI/2)*local.y+Voyage.Axis(a+rot)*q.x+Voyage.Axis(a+rot+PI/2)*q.y);
                Sprite("deck-"+q.key,center,q.w*r,(rot+a)*Rad2Deg,-1,t.flash>.064f?new Color(1,.79f,.68f):Color.white);
            }
            Bloom(p,r*(.15f+.44f*f),Fade(c,.84f));
            if(t.tell>0&&j==0){
                var v=Voyage.Axis(-g.aperture)*r;
                Bloom(p+v*.48f,r*f*.67f,red);Bloom(p+v*.48f,r*f*.25f,ice);
                for(int k=0;k<9;k++){
                    var tip=p+v*.48f;
                    var dir=Voyage.Axis(k*.69813f+g.clock)*r;
                    float dist=Repeat(g.clock*-1.5f+k*.24f,1);
                    Line(tip+dir*(dist*.62f),tip+dir*(dist*.62f+.09f),Fade(gold,f*(1-dist)),2);
                }
            }
            if(t.flash>0)Bloom(p,r*.62f,Fade(ice,t.flash*4));
        }
        void SpaceFx(Voyage.Effect shot){
            float life=shot.life/(shot.type==10&&shot.material>=3?1.05f:.3f);
            var p=Map(shot.pos);var end=Map(shot.end);
            if(shot.type==13){for(int j=0;j<16;j++){var v=Voyage.Axis(j*PI/8+life*.3f)*scale;Line(p+v*(1-life),p+v*(2-life),Fade(gold,life),2);}return;}
            if(shot.type==14){Bloom(p,scale*2.4f,Fade(red,life));Ring(p,scale*2.18f,Fade(gold,life));return;}
            if(shot.type==8||shot.type==9){
                var c=shot.type==9?gold:shot.material==2?violet:cyan;
                Line(p,end,Fade(c,.24f*life),21*life);Line(p,end,Fade(c,life),7*life);
                Line(p,end,Fade(ice,life),2.6f);Bloom(p,42*u*life,c);return;
            }
            if(shot.type==12){
                if(shot.material==2||shot.material==3)Ring(p,scale*7,Fade(red,life));
                else if(shot.material<2){
                    float a=Atan2(end.y-p.y,end.x-p.x);
                    for(int i=-12;i<=12;i++){
                        var v=Voyage.Axis(a+i*.0483f)*scale;
                        Line(p+v*2,p+v*26,Fade(red,.35f*life),14*life);
                        Line(p+v*2,p+v*(3+14*(1-life)),Fade(gold,.9f*life),1.7f);
                    }
                }
                return;
            }
            int size=shot.type==10?shot.material+1:3;
            var tint=shot.type==11?violet:gold;
            if(shot.type==10&&size==5){
                for(int i=0;i<28;i++){
                    float age=Clamp01((1-life)*1.6f-(i%7)*.092f);
                    var v=Voyage.Axis(i*2.39f)*scale;
                    var spot=p+v*(.38f+i%6*.32f+age*age*3.7f);
                    float radius=scale*(1.6f+.18f*(i%3))*Sin(age*PI);
                    if(radius<1)continue;
                    Bloom(spot,radius*1.4f,Fade(red,1-age));Bloom(spot,radius*.67f,gold);
                    Line(spot,spot+v*(.08f+age*.52f),Fade(ice,1-age),2.5f);
                }
            }
            if(shot.type==10&&size>=4){for(int i=0;i<8;i++){
                var hot=p+Voyage.Axis(i*2.41f)*scale*(i%3+1)*.8f;
                float q=Clamp01(life*1.7f-i*.09f);Bloom(hot,scale*2.5f*q,red);Bloom(hot,scale*1.4f*q,ice);
            }Line(p-Vector2.right*scale*5,p+Vector2.right*scale*5,Fade(gold,life*.65f),8*life);}
            Bloom(p,scale*life*(2+size),tint);
            for(int k=0;k<12*size;k++){
                var v=Voyage.Axis(k*2.39f+shot.material)*scale*(1+size*.41f)*(1+k%5*.25f);
                var start=p+v*(1-life);
                Line(start,start+v*.18f,Fade(k%3==1?ice:tint,life),2.2f);
                if(k%5==0)Bloom(start,28*u*life,tint);
            }
        }
        void OrbitStatus(){
            var t=g.Admiral;
            string head=t==null?g.route.current.title+"    /    "+g.leg+"  ·  "+g.route.Total:
                g.route.BossName+"    /    "+(t.hp>t.max*.5f?"01":t.hp>t.max*.25f?"02":"최종 공세");
            Color c=t!=null?red:gold;
            Panel(W*.5f-195*u,22*u,390*u,90*u,c);
            Text(W*.5f-177*u,30*u,head,17,ice);
            if(t!=null){
                Bar(W*.5f-177*u,61*u,354*u,t.hp/t.max,red);
                string action=g.route.design==1?(g.Inner(t)?"외곽으로 이탈":"안쪽으로 이동"):g.Tactic;
                string tactic=g.route.design==1&&g.exposure>0?"근접 약점 노출    "+g.exposure.ToString("F1")+" s":g.Tactic;
                Text(W*.5f-177*u,75*u,t.tell>0?action+"     "+t.tell.ToString("F1")+" s":tactic,14,cyan);
            }else Text(W*.5f-177*u,65*u,(g.route.earned?"획득    ":"보상    ")+g.route.current.gift,16,g.route.earned?cyan:gray);
            string mode=g.counter>0?"반격":g.FinalForm?"최종형":"";
            if(g.BreakthroughRemaining>0)mode=(g.counter>0?"반격 · ":"")+"돌파 방어 "+g.BreakthroughRemaining.ToString("F1")+"s";
            if(g.FocusRemaining>0)mode=(g.counter>0?"반격 · ":"")+"근접 방어 "+g.FocusRemaining.ToString("F1")+"s";
            if(g.HunterGuardRemaining>0){
                string buff=g.craft==5?(g.HunterGuardActive?"쌍익 방어":"가속 필요"):g.craft==6?"방어 1회":"광편 방어";
                mode=(g.counter>0?"반격 · ":"")+buff+" "+g.HunterGuardRemaining.ToString("F1")+"s";
            }
            if(t!=null&&g.ManeuverRemaining>0){
                string buff=g.ManeuverActive?g.ManeuverName:"가속 필요";
                mode=(g.counter>0?"반격 · ":"")+buff+" "+g.ManeuverRemaining.ToString("F1")+"s";
            }
            string status=t!=null&&g.ManeuverRemaining>0?mode:Voyage.Guns[g.craft]+(mode==""?"":"   /   "+mode);
            Text(W-368*u,H-88*u,status,16,g.counter>0?gold:cyan);
            Text(W-140*u,H-88*u,"DPS   "+g.dps.ToString("F1"),16,gold);
        }
    }
}
