using UnityEngine;
using static UnityEngine.Mathf;
namespace OriginOrbit
{
    public sealed partial class BrokerGame
    {
        void Marker(Vector2 target,string text,Color tint){
            // The interaction strip already names a node within reach.
            if(g.Ground&&(g.Close(target,2.25f)||g.cleared&&!g.secured&&g.effects.Exists(f=>f.type==4)))return;
            Vector2 p=Map(target);
            p.x=Clamp(p.x,125*u,W-125*u);p.y=Clamp(p.y,175*u,H-112*u);
            float y=p.y-57*u;
            if(g.Ground&&Abs(p.x-W*.5f)<155*u&&Abs(y-H*.48f)<122*u)y=H*.48f-145*u;
            Ring(p,20*u,tint,g.Ground?.6f:1);
            Box(p.x-94*u,y,188*u,29*u,ink);
            Text(p.x-94*u,y+1*u,text,15,tint,188*u,TextAnchor.MiddleCenter);
            Line(new Vector2(p.x,y+28*u),p+Vector2.down*18*u,tint,1);
        }
        void Ability(float x,string key,string title,float active,float cooldown,float fill,Color tint){
            float y=H-87*u;
            string status=active>0?active.ToString("F1")+" s":key=="U"&&fill<1?Floor(fill*100)+"%":Ready(0,cooldown);
            Color c=active>0?tint:fill<1?gray:ice;
            Panel(x,y,164*u,64*u,c);
            var p=new Vector2(x+32*u,y+31*u);
            Ring(p,20*u,Fade(tint,.26f));
            Ring(p,20*u,tint,1,RoundToInt(40*Clamp01(fill)));
            Text(p.x-17*u,p.y-14*u,key,18,c,34*u,TextAnchor.MiddleCenter);
            Text(x+63*u,y+5*u,title,16,ice);
            Text(x+63*u,y+31*u,status,14,tint);
        }
        void Battle(){
            if(g.Flying){
                Backdrop("slo-nebula",.28f);
                for(int i=0;i<160;i++){
                    float z=(i%3+1)*.25f;
                    float x=Repeat(i*173.17f-g.time*6*z-(g.pos.x+g.scroll)*15*z,W);
                    float y=Repeat(i*i*73.2f+g.pos.y*10*z,H);
                    Box(x,y,2*z*u,2*z*u,Fade(ice,z));
                }
                if(g.stage==Stage.Survey)Survey();
                else if(g.Travelling){
                    var wp=g.Waypoint;wp.x=Min(13,wp.x);
                    var v=Map(wp);var delta=v-Map(g.pos);
                    for(int h=2;h<delta.magnitude/(26*u);h++)Bloom(v-delta.normalized*h*26*u,3*u,Fade(cyan,.85f));
                    if(g.Waypoint.x<14)Ring(v,scale*2.45f,Fade(cyan,.65f));
                    Marker(wp,g.route.current.title+"   "+Ceil((g.Waypoint-g.pos).magnitude*32)+" km",cyan);
                }
                else if(g.foes.Count==0){
                    Ring(Map(g.gate),scale*(g.stage==Stage.Orbit&&g.story?1.72f:2.3f),cyan);
                    Ring(Map(g.gate),scale*(1.3f+.28f*Sin(g.time*3)),Fade(cyan,.5f));
                    Marker(g.gate,g.DockLabel,gold);
                }
                foreach(var scrap in g.field){
                    float a=scrap.rotation*Deg2Rad;
                    var dx=new Vector2(Cos(a),Sin(a))*scale*scrap.size*2.35f;
                    var dy=new Vector2(-dx.y,dx.x);
                    var uv=new Rect((scrap.cell%3)/3f+.005f,(2-scrap.cell/3)/3f+.005f,.323f,.323f);
                    Tile(images["slo-scrap"],Map(scrap.p)-(dx+dy)*.5f,dx,dy,scrap.flash>0?gold:Color.white,uv);
                }
                var d=new Vector2(g.facing.x,-g.facing.y);var p=Map(g.pos);
                Bloom(p-d*scale,scale*(1.05f+g.speed.magnitude*.07f),cyan);
                Hull(p,d);
            }else{

                if(!g.Fighting){
                    if(!g.sample&&(g.minerals>0||g.Close(g.spring,5)||g.inspect<.5f))Marker(g.spring,g.Specimen,cyan);
                    if(g.minerals==0&&g.Close(g.ore,6))Marker(g.ore,"석영 광맥",gold);
                    if(g.started&&!g.secured||g.sample)Marker(g.Goal,!g.cleared?"석영 능선":!g.secured?"관측 모듈":g.sold?"착륙선":!g.analyzed?"선내 분석실":g.Client+"   /   "+g.StationName,gold);
                }
                var feet=Map(g.pos);
                Ring(feet,Clamp(222/eye.orthographicSize,26,53)*u,Fade(cyan,.59f*g.focus),Sin(Shore.Pitch(g)*Deg2Rad));
                var muzzle=shore.muzzlePixel;
                if(g.cdShot>.11f){
                    Bloom(muzzle,35*u,Fade(ice,Clamp01((g.cdShot-.11f)*12)));
                    var forward=(Map(g.pos+g.facing)-Map(g.pos)).normalized;
                    Line(muzzle,muzzle+forward*33*u,ice,4);
                    Line(muzzle,muzzle+forward*52*u,Fade(cyan,.57f),2);
                }
                FootDust();
                if(g.work>0){
                    var node=g.Close(g.ore)?g.ore:g.Close(g.spring)?g.spring:g.ship;
                    for(int i=0;i<12;i++){
                        float f=Repeat(g.time*1.3f+i*.0833f,1);
                        var spot=Map(Vector2.Lerp(node,g.pos,f),.22f+Sin(f*PI)*.74f+.5f*f);
                        Bloom(spot,10*u,g.Close(g.ore)?gold:cyan);
                    }
                }
                if(g.Drones>0)for(int i=0;i<g.Drones;i++)Bloom(Map(g.Drone(i),1.63f),18*u,cyan);
            }
            foreach(var t in g.foes){
                var p=Map(t.p,g.Flying?0:.7f);
                if(g.Flying){
                    if(t.admiral){AdmiralView(t);continue;}
                    if(t.mark>g.time&&g.craft==0)Ring(p,t.scale*1.54f*scale,gold);
                    Sprite("slo-fleet",p,scale*(t.flagship?3.85f:1.96f),Atan2(g.pos.x-t.p.x,g.pos.y-t.p.y)*Rad2Deg,t.flagship?3:t.kind,t.flash>0?new Color(1,.6f,.45f):Color.white);
                }
                if(t.tell>0){
                    Color c=t.tell<.18f?red:gold;
                    if(t.Boss&&g.Region==1){
                        var end=Map(g.RushEnd(t));Line(Map(t.p),end,Fade(c,.35f),66);Line(Map(t.p),end,c,3);Ring(end,23*u,c,.67f);
                    }else if(t.Boss){
                        var origin=Map(t.p);
                        int n=t.hp<=t.max*.5f?16:10;
                        for(int j=0;j<n;j++){
                            float angle=g.PatternAngle(t,j,n);
                            var v=new Vector2(Cos(angle),Sin(angle));
                            var a=Map(t.p+v*1.65f);
                            var b=Map(t.p+v*(2.2f+(1.15f-t.tell)*2.7f));
                            Line(a,b,Fade(navy,.7f),5);
                            Line(a,b,Fade(c,.98f),2.6f);
                            Bloom(b,9*u,c);
                        }
                        Ring(origin,H/eye.orthographicSize,c,.78f);
                    }
                    else{
                        if(g.Flying&&t.kind==2&&!t.flagship&&g.story){
                            var aim=Map(t.aim);Ring(aim,scale*2.18f,c);Ring(aim,scale*2.18f*Clamp01(t.tell/.85f),Fade(c,.55f));
                            Bloom(aim,scale*2.18f,Fade(red,.25f));Line(p,aim,Fade(c,.5f),1);continue;
                        }
                        if(t.flagship||g.Flying&&t.kind==1){var delta=Map(t.aim)-p;int span=t.flagship?(t.hp<t.max*.5f?3:2):1;for(int j=-span;j<=span;j++)Line(p,p+delta+new Vector2(-delta.y,delta.x)*j*(t.flagship?.25f:.2f),Fade(c,.67f),1.6f);}
                        Line(p,Map(t.aim,g.Ground&&t.kind!=0?.68f:0),Fade(navy,.56f),4);
                        Line(p,Map(t.aim,g.Ground&&t.kind!=0?.68f:0),Fade(c,.93f),2);
                        if(g.Ground&&t.kind==0)Ring(Map(t.aim),1.6f*H/(2*eye.orthographicSize),c,.78f);
                    }
                }
                if(t.flash>0)Bloom(p,36*u,ice);
                if(!t.Boss&&t.hp<t.max)Bar(p.x-17*u,p.y-32*u,34*u,t.hp/t.max,red);
            }
            foreach(var s in g.shots){
                Vector2 p=Map(s.p,.68f);var c=s.hostile?red:cyan;
                if(g.Flying&&s.style==12){var end=Map(s.p-s.v*.07f);Line(p,end,Fade(gold,.48f),6);Line(p,Vector2.Lerp(p,end,.36f),ice,4);Bloom(end,18*u,red);continue;}
                if(g.Flying&&!s.hostile){c=s.style==5||s.style==11?violet:s.style==4||s.style==10?gold:cyan;Line(p,Map(s.p-s.v*.065f),Fade(c,.45f),4);if(s.style==5)Bloom(p,36*u,c);}
                if(g.Ground&&s.hostile){
                    var tail=Map(s.p-s.v*.13f,.68f);
                    Line(tail,p,Fade(new Color(.5f,.037f,.024f),.75f),7);
                    Line((tail+p)*.5f,p,gold,3);
                    Bloom(p,25*u,red);
                    Ring(p,6*u,Fade(navy,.84f));
                    Ring(p,4.7f*u,gold);
                }
                if(!g.Flying&&!s.hostile){Line(p,Map(s.p-s.v*.047f,.68f),Fade(cyan,.34f),10);Line(p,Map(s.p-s.v*.044f,.68f),ice,3);}
                Bloom(p,16*u,c);Line(p,Map(s.p-s.v*.033f,.68f),c,5);Box(p.x-2*u,p.y-2*u,4*u,4*u,ice);
            }
            foreach(var f in g.effects){
                var p=Map(f.pos,.78f);float life=f.life/.3f;
                if(f.type>=8){SpaceFx(f);continue;}
                if(f.type==5||f.type==6){Contact(f);continue;}
                if(f.type==4){
                    float age=1-f.life/.58f;
                    for(int i=0;i<32;i++){
                        var v=new Vector2(Cos(i*23),Sin(i*23)*.79f)*u;
                        Bloom(p+v*(36+age*(94+i%5*15)),(16+age*38)*u,Fade(gold,.88f*(1-age)));
                    }
                    Ring(p,(36+age*126)*u,Fade(gold,1-age),.78f);
                    continue;
                }
                if(f.type==7){
                    var last=Map(f.end);
                    Line(p,last,Fade(red,.18f*life),27*life);
                    Line(p,last,Fade(new Color(1,.45f,.05f),.87f*life),12*life);
                    Line(p,last,Fade(ice,life),5*life);Bloom(p,80*u*life,gold);continue;
                }
                if(f.type==2){
                    Line(Map(f.pos,1.63f),Map(f.end,.8f),Fade(cyan,.36f),6);
                    Line(Map(f.pos,1.63f),Map(f.end,.8f),ice,1.5f);
                    Bloom(Map(f.end,.8f),31*u,cyan);continue;
                }
                if(f.type==3){Sweep(f);continue;}
                Bloom(p,(f.type==1?86:30)*u*life,gold);
                if(f.type==1)for(int j=0;j<18;j++){
                    var d=new Vector2(Sin(j*17),Cos(j*17))*u*(42+j*2);
                    Line(p+d*(1-life),p+d*(1-life*.7f),Fade(j%2==0?gold:ice,life),2.5f);
                }
            }
            if(g.hit>0){
                float a=Clamp01(g.hit*2);
                Box(0,0,W,6*u,Fade(red,a));Box(0,H-6*u,W,6*u,Fade(red,a));
                Ring(Map(g.pos,.8f),(38+19*(1-a))*u,Fade(g.shield>0?cyan:red,a),1);
                Bloom(Map(g.pos,.8f),54*u,Fade(g.shield>0?cyan:red,a*.48f));
            }
            Panel(24*u,22*u,337*u,92*u,gold);
            Text(41*u,32*u,g.Flying?"ORBIT   /   "+g.hull.id+"   "+Voyage.Names[g.craft]:g.world.name+"   /   "+g.world.site+"     "+g.world.temperature+" K    V  시점",15,gold);
            Text(41*u,65*u,g.Objective,17,ice);
            Panel(W-230*u,22*u,206*u,92*u,cyan);
            Text(W-211*u,32*u,"격파  "+g.kills+"     /     "+Floor(g.time/60)+":"+((int)g.time%60).ToString("00"),17,ice);
            Text(W-211*u,66*u,g.Flying?(g.stage==Stage.Survey?"측정    "+g.measure+"  /  2":"관측  "+g.Readings+" / 2     적기  "+g.foes.Count):"시료 "+(g.sample?1:0)+"   석영 "+g.minerals+"   파편 "+g.fragments,15,cyan);
            var boss=g.Boss;
            if(boss!=null){
                Panel(W/2-212*u,22*u,424*u,72*u,red);
                Text(W/2-190*u,30*u,g.world.boss+"     /     "+(boss.open>0?"핵 노출":boss.hp>boss.max/2?"외피 방어":g.Region==0?"2단계  ·  격류":g.Region==1?"빙하 돌진":"압력 파동"),18,ice);
                Bar(W/2-190*u,71*u,380*u,boss.hp/boss.max,red);
            }
            float bottom=H-94*u;
            Panel(24*u,bottom,247*u,72*u,cyan);
            Text(40*u,bottom+7*u,g.Flying?"선체   "+Ceil(g.hp)+"  /  "+g.HullMax:"모라     실드 "+Ceil(g.shield)+"   내구 "+Ceil(g.armor),16,ice);
            Bar(40*u,bottom+41*u,210*u,g.Flying?g.hp/g.HullMax:g.shield/100,cyan);
            if(!g.Flying)Bar(40*u,bottom+53*u,210*u,g.armor/100,gold);
            if(g.Flying){
                Panel(280*u,bottom,W-304*u,72*u,gray);
                Text(302*u,bottom+7*u,"WASD 추진    우클릭 감속    마우스 조준    좌클릭 발사    Shift 부스트",16,ice);
                Text(302*u,bottom+36*u,""+(g.speed.magnitude*32).ToString("F0")+" km/s    "+(g.stage==Stage.Orbit&&g.story?"F 열선 "+Ready(0,g.lance)+"    Z X 회피 "+Ready(g.slide,g.cdSlide)+"    C 방어 "+Ready(g.guard,g.cdGuard)+"    H "+Voyage.Skills[g.craft]+" "+Ready(g.active,g.cdActive)+(g.missiles?"    Q 미사일 "+Ready(0,g.missileReload)+"    Y "+(g.MissileManual?"수동":"자동"):""):"")+"     Esc 정지",15,cyan);
                if(g.story&&g.stage==Stage.Orbit)OrbitStatus();
            }else{
                for(int i=1;i<10;i++)Box((39+i*21)*u,bottom+41*u,2*u,17*u,ink);
                float x=W/2-259*u;
                Ability(x,"1","쌍성 편대",g.pair,g.cdPair,g.pair>0?g.pair/6:1-g.cdPair/g.pilot.cooldown,cyan);
                Ability(x+177*u,"2","유도 표지",g.beacon,g.cdBeacon,g.beacon>0?g.beacon/5:1-g.cdBeacon/9,new Color(.48f,.76f,1));
                Ability(x+354*u,"U","군집 지휘",g.swarm,0,g.swarm>0?g.swarm/7:g.charge/100,gold);
                Panel(W-328*u,bottom,304*u,72*u,gold);
                Text(W-311*u,bottom+7*u,g.Fighting?"좌클릭   사격    /    우클릭   기계팔":"WASD   이동    /    E   상호작용",15,ice);
                Text(W-311*u,bottom+37*u,"Shift   회피 "+Ready(g.dash,g.cdDash)+"    ·    시료 충전 "+Max(0,100-g.Supports*50)+"%",14,gold);
            }
            if(g.Prompt!=""&&!(g.inspect>.5f&&g.Prompt.StartsWith("분석에"))){
                Panel(W/2-202*u,H-165*u,404*u,53*u,cyan);
                Text(W/2-200*u,H-156*u,automatic?g.Prompt.Replace("E 홀드",latched?"E 중단":"E 자동"):g.Prompt,18,ice,400*u,TextAnchor.MiddleCenter);
                Bar(W/2-200*u,H-119*u,400*u,g.stage==Stage.Survey?g.lockTime/1.6f:g.work,cyan);
            }
        }
        string Ready(float t,float cd)=>t>0?"가동":cd>0?Ceil(cd)+"초":"준비";
    }
}
