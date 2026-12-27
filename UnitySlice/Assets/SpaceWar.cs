using UnityEngine;
using static UnityEngine.Mathf;

namespace OriginOrbit
{
    public sealed partial class Voyage
    {
        public const string Codes="ABCDFGHIJKL";
        public static readonly string[] Names={"경량 고속선","신호 관측선","다목적 생활선","잔해 인양선","초고대 함선","밤제비","이음","둥지","나비돛","홍련","자개"};
        public static readonly string[] Guns={"시차 폭파","다중 공명","연사 · 과충전","확산 파쇄","붕괴 구체","쌍익 속사","장거리 섬광","방사 파동","교차 광선","삼연격","유도 광편"};
        public readonly int craft;
        public readonly Passage route;
        public bool FinalForm=>story&&(route.level>=3||rail==3);
        public Target Admiral=>foes.Find(t=>t.admiral);
        public float Boost=>route.Has("jet")?1.22f:1;
        public Vector2 dashStart;
        public float counter,holdTime,earnedTime,dps,warning,aperture,exposure;
        public int secondSalvos,lastSalvos;
        // Tuning changes neither the telegraph clock nor the original volley layout.
        readonly struct FlagshipProfile {
            public readonly int hull,contact,ring,followUp;
            public FlagshipProfile(int hull,int contact,int ring,int followUp){
                this.hull=hull;this.contact=contact;this.ring=ring;this.followUp=followUp;
            }
        }
        static readonly FlagshipProfile[] Flagships={
            new FlagshipProfile(536,18,13,17), // Eclipse
            new FlagshipProfile(470,18,8,9),   // Citadel
            new FlagshipProfile(470,16,10,11)  // Observatory
        };
        FlagshipProfile Flagship=>Flagships[route.design];
        public float plate=48;
        float lastImpact,tracking,wingGuard,focusGuard,flybyUntil;
        float hunterGuardUntil;
        float maneuverUntil,maneuverReady;
        public float ManeuverRemaining=>Max(0,maneuverUntil-time);
        public bool ManeuverActive=>ManeuverRemaining>0&&((craft!=5&&craft!=8)||speed.sqrMagnitude>9);
        public string ManeuverName {
            get {
                switch(craft){
                    case 1:return "공명막";
                    case 2:return "과충전막";
                    case 4:return "구체 방어";
                    case 5:return "쌍익 방어";
                    case 6:return "진입 방어";
                    case 7:return "파동 방어";
                    case 8:return "교차 방어";
                    case 9:return "삼연 방어";
                    default:return "";
                }
            }
        }
        public string FlagshipHint {
            get {
                if(craft==2)return "과충전 광선 명중 시 다음 충돌이나 탄환 피해 감소";
                if(route.design==0){
                    switch(craft){
                        case 1:return "포격 예고 중이나 회피 직후 공명 명중 시 1회 방어";
                        case 5:return "쌍익 속사로 연속 명중 후 속도를 유지해 충돌 피해 완화";
                        case 8:return "두 광선을 동시에 맞히고 속도를 유지해 충돌 피해 완화";
                        case 9:return "삼연격을 완성하면 다음 충돌이나 탄환 피해 감소";
                    }
                }
                if(craft==4&&route.design==1)return "예고 중 구체 명중 시 측면 회피 재충전 · 피격 완화";
                if(craft==4&&route.design==2)return "틈으로 회피 후 구체 명중 시 반격 강화 · 충돌 완화";
                if(craft==6&&route.design==1)return "내곽 포격 예고 중 장거리 섬광 명중 시 진입 방어";
                if(craft==10)return "같은 적에게 0.6초 안에 유도 광편 3발 명중 시 방어";
                if(craft==7&&route.design==2)return "예고 중 근접 파동 명중 시 측면 회피 재충전 · 충돌 완화";
                return Tactic;
            }
        }
        // The rotating bow, the inner/outer barrage and the moving gap call for
        // different exits. Only a hit against the flagship arms this extra response.
        void ArmManeuver(Target t){
            if(!t.admiral||t.hp<=0)return;
            if(craft==4&&route.design==2&&t.tell<=0&&exposure>0){
                maneuverUntil=Max(maneuverUntil,time+exposure);return;
            }
            if(time<maneuverReady)return;
            bool bow=route.design==0;
            switch(craft){
                case 1: // Resonance during a flank pass catches one hit.
                    if(!bow||!(t.tell>0||exposure>0))return;
                    maneuverUntil=time+1.35f;maneuverReady=time+2.4f;break;
                case 2: // Once per overcharge, not per beam tick.
                    maneuverUntil=time+1.25f;maneuverReady=time+1.7f;break;
                case 4: // Collapse impact frees the lateral thruster.
                    if(bow||t.tell<=0)return;
                    cdSlide=0;maneuverUntil=time+1.8f;maneuverReady=time+2;break;
                case 5: // Paired wing hits stabilize the high-speed pass.
                    if(!bow)return;
                    maneuverUntil=time+1.25f;break;
                case 6: // Hold distance for the inner barrage, then close for the outer one.
                    if(route.design!=1||t.tell<=0||!Inner(t))return;
                    // Cover the remaining tell, the longest interval and the next outer salvo.
                    maneuverUntil=time+t.tell+1.85f+1.42f+.6f;maneuverReady=time+t.tell;break;
                case 7: // Pulse from inside a narrowing gap.
                    if(route.design!=2||t.tell<=0)return;
                    cdSlide=0;maneuverUntil=time+1.65f;maneuverReady=time+2;break;
                case 8: // Both beams must cross on the same pass.
                    if(!bow)return;
                    maneuverUntil=time+1.15f;break;
                case 9:
                    if(!bow)return;
                    maneuverUntil=time+1.4f;maneuverReady=time+2.2f;break;
            }
        }
        float ManeuverDamage(float damage,HitSource source){
            if(!ManeuverActive||(source!=HitSource.Shot&&source!=HitSource.Collision))return damage;
            bool contact=source==HitSource.Collision;
            switch(craft){
                case 1:maneuverUntil=0;return damage*.55f;
                case 2:maneuverUntil=0;return damage*(route.design==2?.78f:.68f);
                case 4:return damage*(contact?.62f:.84f);
                case 5:return damage*(contact?.56f:.88f);
                case 6:return damage*(contact?.70f:.80f);
                case 7:return contact?damage*.70f:damage;
                case 8:return damage*(contact?.54f:.89f);
                case 9:maneuverUntil=0;return damage*.60f;
                default:return damage;
            }
        }
        public float HunterGuardRemaining=>Max(0,hunterGuardUntil-time);
        public bool HunterGuardActive=>HunterGuardRemaining>0&&(craft!=5||speed.sqrMagnitude>16);
        // This layer applies after a successful weapon action. Field hazards always require movement.
        float HunterHit(float damage){
            if(!HunterGuardActive)return damage;
            switch(craft){
                case 5:return damage*.84f;
                case 6:hunterGuardUntil=0;return damage*.68f;
                case 10:return damage*.88f;
                default:return damage;
            }
        }
        int pass;bool inPass;
        float breakthroughUntil;
        public float BreakthroughRemaining=>Max(0,breakthroughUntil-time);
        public bool reactive,missiles;
        public float FocusRemaining=>Max(0,focusGuard-time);
        public string Tactic=>route.design==0?"정면 이탈 후 측면 타격":route.design==1?"포격 회피 후 근접 사격":"청록색 틈으로 이동";
        float resonance,auxiliary,burstTimer,beam,damageSum,meter;
        int burst,hits;
        bool pressed;
        static Vector2 Side(Vector2 v)=>new Vector2(-v.y,v.x);
        public static Vector2 Axis(float rad)=>new Vector2(Cos(rad),Sin(rad));
        static float Bearing(Vector2 v)=>Atan2(v.y,v.x);
        void SelectPath(Orders k){
            int count=route.current.next.Count;
            if(k.Pair||k.Beacon){
                route.selected=(route.selected+(k.Pair?count-1:1))%count;
                Sound?.Invoke(33);
            }
            if(!k.Use)return;
            route.Enter();leg=route.current.depth;
            Change(Stage.Orbit,new Vector2(-11,0));
            facing=Vector2.right;
            earnedTime=beam=holdTime=warning=counter=cdShot=cdDash=hit=auxiliary=0;
            exposure=maneuverUntil=maneuverReady=0;
            hunterGuardUntil=breakthroughUntil=0;guard=active=slide=0;pressed=false;hits=burst=0;resonance=0;
            scroll=0;
            float lane=route.current.index-(route.layers[leg].Count-1)*.5f;
            approachX=leg==1?36:leg==2?21:leg==3?42:leg==4?34:Min(66,185f/(route.Total-4));
            approachY=lane*5;
            travelling=true;
            Scatter();
        }
        bool travelling;
        public bool Travelling=>stage==Stage.Orbit&&travelling;
        public float scroll,approachX,approachY;
        public Vector2 Waypoint=>new Vector2(approachX-scroll,approachY);
        public int Readings {get;private set;}
        void TransitLane(){
            if(pos.x>-5&&approachX-scroll> -4){
                float advance=Min(pos.x+5,approachX-scroll+4);
                scroll+=advance;pos.x-=advance;previousPos.x-=advance;
                foreach(var d in field){
                    d.p.x-=advance;
                    if(d.p.x< -16)d.p.x+=32;
                }
                foreach(var shot in shots)shot.p.x-=advance;
            }
            if(!Close(Waypoint,2.45f))return;
            travelling=false;
            if(leg<=2){Readings++;Sound?.Invoke(33);}
            field.RemoveAll(d=>(d.p-pos).sqrMagnitude<4||route.Final&&d.p.x> -2&&d.p.x<6);
            if(route.Final)shots.RemoveAll(s=>s.p.x> -2);
            var patrol=route.current.patrol;
            for(int i=0;i<patrol.Length;i++){
                int kind=patrol[i];
                bool boss=kind==4;
                Vector2 origin=boss?new Vector2(2,0):new Vector2(3+Sin(i*2.45f+Path+leg)*4+i*1.33f,(i%2==0?-1:1)*(2+Abs(Sin(i*1.44f+leg))*3.5f));
                if(risk&&i==0&&!boss)origin.x=-6;
                float life=boss?Flagship.hull+mission*45:kind==3?62:14+kind*2;
                Spawn(origin,Min(2,kind),life,.8f+i*.24f);
                var t=foes[i];t.admiral=boss;t.flagship=kind==3;
                if(t.flagship)t.scale=1.42f;
                if(boss)t.scale=2.85f;
            }
        }
        void CollectLeg(){
            // Pick a reachable mouth away from the current drift line and moving debris.
            float best=float.NegativeInfinity;
            for(int i=0;i<48;i++){
                var axis=Axis(i*PI/24);
                var p=pos+axis*(9-Abs(axis.y)*2);
                if(Abs(p.x)>12.4f||Abs(p.y)>5.4f)continue;
                float rating=axis.x-Max(0,Vector2.Dot(speed.normalized,axis))*1.45f;
                foreach(var rock in field){
                    var nearest=pos+axis*Clamp(Vector2.Dot(rock.p-pos,axis),0,(p-pos).magnitude);
                    rating-=Max(0,rock.size+1.4f-(nearest-rock.p).magnitude);
                    rating-=Max(0,rock.size+2.5f-(p-rock.p).magnitude)*2;
                }
                if(rating>best){gate=p;best=rating;}
            }
            route.Collect();earnedTime=3.2f;
            hp=Min(HullMax,hp+route.current.heal);
            if(route.current.id=="dock"){repair=true;route.reserve=Ceil(HullMax*Passage.ReserveFraction);}
            if(route.current.gift=="유도 미사일")missiles=true;
            if(route.current.gift=="반응 장갑")reactive=true;
            overdrive=route.CombatChain;
            if(route.Final)fragments+=10;
            shots.Clear();Sound?.Invoke(33);
        }
        float Resistance(){
            bool moving=speed.magnitude>4;
            if(craft==0&&(moving||cdDash>1.3f))return 40;
            if(craft==1&&resonance>0)return 60;
            if(craft==8&&moving)return 29;
            if(craft==5&&moving)return wingGuard>time&&FinalForm?70:44;
            if(craft==9&&(burst>0||guard>0))return 45;
            if(craft==10&&tracking>time)return 34;
            if(craft==6&&focusGuard>time)return foes.Exists(t=>t.hp>0&&Close(t.p,8))?72:30;
            if(craft==6&&foes.TrueForAll(t=>!Close(t.p,7)))return 30;
            return 0;
        }
        void Parry(){
            if(counter<=0){Fx(pos,dashStart,9);Sound?.Invoke(29);}
            parries++;counter=1.2f;cdDash=Min(cdDash,.52f);
        }
        void Impact(Target t,float damage){
            float old=t.hp;
            damage*= (1+.01f*route.Power+.095f*rail)*(counter>0?1.5f:1);
            if(t.admiral){
                bool exposed=route.design==0?Abs(pos.y-t.p.y)>3||pos.x>t.p.x:route.design==1?Close(t.p,7):exposure>0;
                damage*=exposed?1:craft==6&&focusGuard>time?.71f:.48f;
                // Diving back under the Citadel after clearing its field exposes its core.
                if(route.design==1&&exposure>0&&exposed)damage*=1.25f;
                // Frontal plating punishes sustained head-on fire, not a close pass or counter.
                if(route.design==0&&!exposed&&counter<=0&&!Close(t.p,5))damage*=.72f;
                // Shared armour budget, including linked weapons on the same tick.
                plate=Min(48,plate+Max(0,time-lastImpact)*22);
                float direct=Min(plate,damage);
                lastImpact=time;plate-=direct;
                // A successful counter on the three-battle path partially pierces shared plates.
                float spill=route.CombatChain&&counter>0?route.ChainPierce:.08f;
                damage=direct+(damage-direct)*spill;
                float floor=secondSalvos==0?.5f:lastSalvos==0?.25f:0;
                t.hp=Max(t.max*floor,t.hp-damage);
            }else t.hp-=damage;
            damageSum+=Min(old,old-t.hp);
            if(t.hp<=0){Fx(t.p,t.p+speed.normalized,10,t.admiral?4:t.flagship?3:t.kind);Sound?.Invoke(t.flagship||t.admiral?30:31);}
            else if(time>nextContact){Sound?.Invoke(34);nextContact=time+.17f;}
        }
        void HitRound(Target t,Round s){
            float d=s.damage;
            if(s.style==4&&active>0&&t.series!=pellets){t.series=pellets;d+=1;}
            if(s.style==5){
                if(t.admiral&&route.design==2&&exposure>0)d*=1.12f;
                ArmManeuver(t);
                Fx(t.p,t.p,11);
                foreach(var other in foes)if(other!=t&&(other.p-t.p).magnitude<(s.boosted?6.6f:FinalForm?5:3.6f))Strike(other,d*.68f,false,(other.p-t.p).normalized);
            }
            if(s.style==11&&s.seek==t){
                tracking=time+.92f;
                if(t.hp>0){
                    // Each lock target counts its own returning shards within one short volley.
                    if(t.series==0||time>=t.mark){t.series=0;t.mark=time+.6f;}
                    if(++t.series==3){hunterGuardUntil=time+1.5f;t.series=0;}
                }
            }
            if(s.style==3)hits=Min(3,hits+1);
            if(s.style==6&&t.mark>time)d+=active>0?(speed.magnitude>3?3:1):speed.magnitude>3?1:0;
            if(s.style==6){
                if(t.mark>time){
                    cdSlide=Max(0,cdSlide-.33f);
                    wingGuard=time+1.25f;
                    ArmManeuver(t);
                    if(rank==2)hunterGuardUntil=wingGuard;
                }
                t.mark=time+.12f;
            }
            if(s.style==10){t.series=t.mark>time?t.series+1:1;t.mark=time+.23f;if(t.series==3){ArmManeuver(t);d*=s.boosted?3:2.3f;cdGuard=0;guard=Max(guard,.47f);}}
            Strike(t,d,false,s.v.normalized);
        }
        void Bolt(Vector2 from,Vector2 v,float value,int type,Target lockOn=null){
            Fire(from,v,false,value);var r=shots[shots.Count-1];r.boosted=active>0;r.style=type;r.seek=lockOn;
            if(type==4)r.life=.39f;
            if(type==8)r.life=.47f;
        }
        void CutDebris(Vector2 origin,Vector2 dir,float width){
            for(int i=field.Count-1;i>=0;i--){
                Vector2 diff=field[i].p-origin;
                if(Vector2.Dot(diff,dir)>0&&Abs(Vector2.Dot(diff,Side(dir)))<field[i].size+width&&--field[i].durability<=0)Break(i,true);
            }
        }
        Target Ray(Vector2 from,Vector2 v,float strength,float width,int tint=0,bool focusShot=false){
            Target flagship=null;
            Fx(from,from+v*32,8,tint);
            CutDebris(from,v,width);
            foreach(var t in foes){
                var gap=t.p-from;float x=Vector2.Dot(v,gap);
                if(x>0&&Abs(Vector2.Dot(Side(v),gap))<t.scale+width){
                    if(t.admiral&&t.hp>0)flagship=t;
                    bool charged=rank==2&&focusShot&&x>8&&t.hp>0;
                    Strike(t,strength*(craft==6&&x>8?(active>0?2.55f:1.7f):1),false,v);
                    if(craft==6&&x>8)focusGuard=time+3;
                    if(charged)hunterGuardUntil=focusGuard;
                    if(craft==6&&focusShot&&x>8)ArmManeuver(t);
                    if(craft==6&&active>0&&x<=8)cdActive-=.3f;
                }
            }
            return flagship;
        }
        int pellets;
        void Weapons(Orders k,float dt){
            resonance-=dt;counter-=dt;earnedTime-=dt;auxiliary-=dt;burstTimer-=dt;beam-=dt;
            meter+=dt;if(meter>=1){dps=damageSum/meter;meter=damageSum=0;}
            var nose=pos+facing*.68f;var side=Side(facing);
            bool max=FinalForm;
            if(dash>0&&!inPass)pass++;
            inPass=dash>0;
            Target main=null;float score=-100;
            foreach(var t in foes){
                float v=Vector2.Dot((t.p-pos).normalized,facing)*6-(pos-t.p).magnitude*.16f+(t.flagship?2:0);
                if(v>score&&(craft!=10||Vector2.Dot(facing,(t.p-pos).normalized)>(active>0?-.35f:.08f))){score=v;main=t;}
                if(craft==0&&dash>0&&Close(t.p,t.scale+(active>0?2.6f:1.95f))&&t.mark<time&&t.lastPass!=pass){
                    t.lastPass=pass;
                    // Only a boost that marks an enemy protects the exit, never a sideways slip.
                    if(slide<=0)breakthroughUntil=time+dash+.9f;
                    t.mark=time+5;t.series=active>0?2:1;Fx(dashStart,pos+speed.normalized*2,9);Strike(t,5,false,speed.normalized);
                }
            }
            Salvo(k,main);
            if(auxiliary<=0&&main!=null){

                if(route.Has("array"))Ray(pos,(main.p-pos).normalized,3,.2f,1);
                auxiliary=2.6f;
            }
            bool tap=k.Fire&&!pressed;pressed=k.Fire;
            holdTime=k.Fire?holdTime+dt:0;
            if(craft==2&&tap&&hits==3){beam=.65f;hits=0;Sound?.Invoke(32);}
            if(beam>0&&cdShot<=0){
                var target=Ray(nose,facing,1.35f,.4f,1);
                if(target!=null)ArmManeuver(target);
                cdShot=.065f;return;
            }
            if(burst>0&&burstTimer<=0){Bolt(nose,facing*32,2.3f,10);burst--;burstTimer=.09f;Sound?.Invoke(27);}
            if(!k.Fire||cdShot>0||craft==1&&holdTime<.42f)return;
            cdShot=hull.delay*(active>0&&craft==2?.55f:1);Sound?.Invoke(18+craft);
            switch(craft){
                case 0:
                    foreach(var t in foes)if(t.mark>time){t.mark=0;Fx(t.p,t.p,11);Strike(t,(max?23:16)*t.series,false,facing);}
                    Ray(nose,facing,5.4f,.5f);break;
                case 1:
                    int linked=0;
                    CutDebris(nose,facing,1.3f);
                    if(main==null)Fx(nose,nose+facing*12,8,2);
                    foreach(var t in foes)if(Vector2.Dot(facing,(t.p-pos).normalized)>(active>0?-.25f:.45f)){
                        linked++;ArmManeuver(t);Fx(nose,t.p,8,2);Strike(t,t==main?4.5f:max?2.2f:1.4f,false,facing);}
                    if(linked>1||main!=null&&main.admiral)resonance=2.2f;
                    holdTime=0;break;
                case 2:
                    Bolt(nose,facing*29,1.4f,3);
                    if(max)Bolt(nose+side*.35f,facing*29,.66f,3);break;
                case 3:
                    pellets++;
                    for(int i=-4;i<=4;i++)Bolt(nose,(facing+side*i*(max?.105f:.135f)).normalized*27,1.6f,4);break;
                case 4:Bolt(nose,facing*17,active>0?8.5f:6.4f,5);break;
                case 5:for(int i=-1;i<=1;i+=2)Bolt(nose+side*i*.48f,(facing-side*i*.05f)*33,1.38f,6);break;
                case 6:Ray(nose+side*.36f,facing,6.9f,max?.53f:.23f,1,focusShot:true);break;
                case 7:
                    int rays=active>0?20:16;
                    for(int i=0;i<rays;i++)Bolt(pos,Axis(Bearing(facing)+i*PI*2/rays)*19,2.35f,8);
                    foreach(var t in foes)if(Close(t.p,active>0?7:max?6:4)){
                        ArmManeuver(t);Strike(t,2,false,facing);
                    }
                    break;
                case 8:if(active>0)for(int i=-1;i<=1;i+=2)Ray(pos+side*i*1.2f,(facing-side*i*.22f).normalized,1,.16f,1);
                    Target left=Ray(pos-side*.94f,(facing+side*.14f).normalized,3.8f,.08f,2);
                    Target right=Ray(pos+side*.94f,(facing-side*.14f).normalized,3.8f,.08f,2);
                    if(left!=null&&left==right)ArmManeuver(left);
                    break;
                case 9:burst=3;burstTimer=0;break;
                default:if(active>0)Bolt(nose,facing*20,2.6f,11,main);
                    for(int i=-3;i<=3;i+=2)Bolt(nose,(facing+side*i*.56f).normalized*17,max?2.6f:2,11,main);break;
            }
        }
        public bool Inner(Target t)=>t.volley%2==0;
        public float Opening=>route.design==0?.58f:.66f;
        public bool Danger(Target t,Vector2 at){
            var v=at-t.p;
            if(route.design==1)return Inner(t)?v.magnitude<7:v.magnitude>=7;
            var dot=Vector2.Dot(v.normalized,Axis(aperture));
            return route.design==0?dot>Cos(Opening):dot<Cos(Opening);
        }
        void Command(Target t,float dt){
            bool phase2=t.hp<=t.max*.5f,rage=t.hp<=t.max*.25f;
            exposure-=dt;
            // A close boost pass softens the glancing collision on exit, never the marked field.
            if(dash>0&&Close(t.p,t.scale+1.95f))flybyUntil=time+.65f;
            if(Close(t.p,t.scale+.16f)){
                int impact=Flagship.contact;
                if(route.design==0)impact+=rank==2?5:rank==1?2:0;
                Hurt(impact*(flybyUntil>time?.45f:1),HitSource.Collision);
                pos=Push(pos,t.p,t.scale+.18f);
                var normal=(pos-t.p).normalized;speed-=normal*Min(0,Vector2.Dot(normal,speed))*1.4f;
            }
            if(t.tell<=0){
                Vector2 anchor=route.design==0?new Vector2(2+Cos(clock*.72f)*2.4f,Sin(clock*.92f)*2.7f):route.design==1?new Vector2(1,Sin(clock*.6f)*1.6f):new Vector2(2,0);
                t.p=Vector2.MoveTowards(t.p,anchor,dt*(phase2?2.8f:1.8f));
                warning=Max(0,warning-dt*2);
                if((t.timer-=dt)>0)return;
                t.aim=pos;
                aperture=Bearing(pos-t.p);
                if(route.design==2)aperture=PI+Sin(t.volley*1.94f)*1.22f;
                t.tell=route.design==2?2.55f:1.42f;
                Sound?.Invoke(33);
                return;
            }
            warning=1-Clamp01(t.tell/(route.design==2?2.55f:1.42f));
            if((t.tell-=dt)>0)return;
            if(Danger(t,pos)){
                if(route.design==2&&phase2)misses=Min(3,misses+1);
                FieldHit((rage?24:17)*Max(1,misses));
            }else {exposure=2.4f;misses=0;}
            if(craft==6&&route.design==1&&!Inner(t))maneuverUntil=Min(maneuverUntil,time+.6f);
            if(phase2)secondSalvos++;if(rage)lastSalvos++;
            int n=rage?24:phase2?18:12;
            for(int i=0;i<n;i++){
                var v=Axis(i*PI*2/n+t.volley*.26f);
                if(route.design==2&&Vector2.Dot(v,Axis(aperture))>Cos(.48f))continue;
                if(route.design==0&&i%2==0&&!phase2)continue;
                Fire(t.p+v*2,v*(rage?7:5),true,Flagship.ring);
            }
            if(phase2&&route.design==0){
                for(int i=-1;i<=1;i+=2)for(int k=0;k<4;k++)Fire(t.p+Vector2.up*(i*2),Axis(aperture+i*(.08f+k*.16f))*10,true,Flagship.followUp);
            }else if(phase2&&route.design==2){
                for(int i=-1;i<=1;i+=2)Fire(t.p+Axis(aperture+i*.56f)*2,Axis(aperture+i*.56f)*8,true,Flagship.followUp);
            }else if(phase2){
                var d=(pos+Vector2.ClampMagnitude(speed*.45f,3)-t.p).normalized;
                for(int i=-1;i<=1;i++)Fire(t.p,(d+Side(d)*i*.22f)*8,true,Flagship.followUp);
            }
            Fx(t.p,t.p+Axis(aperture)*20,12,route.design*2+t.volley%2);
            t.volley++;t.timer=rage?.75f:phase2?1.22f:1.85f;t.open=.58f;
            Sound?.Invoke(35);
        }
    }
}
