using System;
using System.Collections.Generic;
using UnityEngine;

namespace OriginOrbit
{
    public enum Stage { Berth, Orbit, Approach, Shore, Offer, Receipt, Ascent, Inbound, Settled, Lost, Fork, Survey, Crossing }

    public struct Orders
    {
        public Vector2 Move, Aim;
        public int Slip;
        public bool Guard,Skill,Missile,Manual;
        public bool Zoom, Use, Hold, Fire, Bash, Burst, Pair, Beacon, Swarm, Back, Brake;
    }

    public sealed partial class Voyage
    {
        public sealed class Target
        {
            public Vector2 p, aim, vel, force;
            public float stagger, staggerLength;
            public float hp, max, timer, tell, flash, open, scale;
            public int volley, kind;
            public bool flagship,admiral;
            public float mark;
            public int series,lastPass;
            public Vector2 rushFrom,rushTo;
            public float rushing,echo;
            public bool Boss => kind==3;
        }
        public sealed class Round
        {
            public Vector2 p, v;
            public float life=2, damage;
            public bool hostile, drone, boosted;
            public int style;
            public Target seek;
        }
        public struct Effect
        {
            public Vector2 pos, end;
            public int type, material;
            public float life;
        }
        public readonly List<Target> foes=new List<Target>();
        public readonly List<Round> shots=new List<Round>();
        public readonly List<Vector2> loot=new List<Vector2>();
        public readonly List<Effect> effects=new List<Effect>();
        public readonly OrbitCatalog.Ship hull;
        public readonly OrbitCatalog.Pilot pilot;
        public readonly OrbitCatalog.Planet world;
        public readonly int coreHP;
        public readonly Vector2 ship=new Vector2(-14,-5), spring=new Vector2(-8,5), ore=new Vector2(-12,1),
            post=new Vector2(14,4), arena=new Vector2(4,0);
        public Vector2 gate=new Vector2(11,2);
        public readonly Vector2[] rocks={new Vector2(-5,-4),new Vector2(0,4),new Vector2(9,-4),new Vector2(6,4)};
        public Stage stage {get;private set;}
        public Vector2 pos, speed, facing=Vector2.right, reward;
        public float inspect, buffered, walk, gait, aimWeight, focus, halt, blockTime, shotAge=1, bashAge=2;
        public Vector2 travel=Vector2.right, knock;
        public bool detail;
        bool winding;
        float nextContact;
        public float climb, touchdown, bank, thrust, time, clock, armor=100, shield=100, hp, height, descent, work, hit, dash, cdDash, cdShot, cdBash,
            pair, cdPair, beacon, cdBeacon, swarm, charge, safe, waveDelay, stride;
        public int phase, kills, fragments, minerals;
        public bool sample, analyzed, started, cleared, secured, sold, dense, paid;
        public int Earnings => sold ? Sale?world.earthBid:world.value+world.bonus+Bonus : 0;
        public int Supports => (pair>0?1:0)+(beacon>0?1:0)+(swarm>0?1:0);
        public int Drones => (pair>0?2:0)+(beacon>0?1:0)+(swarm>0?4:0);
        public bool Fighting => started && !cleared;
        public bool Transit => stage==Stage.Approach || stage==Stage.Ascent;
        public bool Ground => stage==Stage.Shore || stage==Stage.Offer || stage==Stage.Receipt;
        public bool Flying => stage==Stage.Orbit || stage==Stage.Inbound || stage==Stage.Survey;
        public Target Boss => foes.Find(t=>t.Boss);
        public Action<int> Sound;
        float droneTick;
        int droneSlot;
        public Voyage(OrbitCatalog data,Logbook book=null,bool dangerous=false,bool visit=false,int routeSeed=0)
        {
            craft=book?.craft??2;
            hull=Array.Find(data.ships,s=>s.id==Codes[craft].ToString());
            route=new Passage(routeSeed,book?.rank??1);
            story=book!=null;
            book=book??new Logbook();
            mission=book.charts;rank=book.rank;ticket=book.serial;rail=book.rail;plating=book.plating;
            risk=dangerous&&mission<3;Arrival=visit&&mission==3;seed=routeSeed;
            var difficulty=Array.Find(data.difficulties,d=>d.id==new[]{"easy","normal","hard"}[rank]);
            float riskMultiplier=risk?1.18f:1;
            incoming=difficulty.damage*riskMultiplier;healthFactor=difficulty.hp;
            orbitDamage=story&&rank==0?NavigatorDamagePercent*.01f*riskMultiplier:incoming;
            world=Logbook.Planet(data,Region);
            if(Region==1){rocks[1]=new Vector2(1.4f,4);rocks[3]=new Vector2(8,3.9f);spring=new Vector2(-15,4);ore=new Vector2(-9,1);}
            if(Region==2){rocks[2]=new Vector2(7,-5);rocks[3]=new Vector2(9,3);spring=new Vector2(-5,4);ore=new Vector2(-16,1);}
            pilot=Array.Find(data.crew,p=>p.id=="bot");
            coreHP=Array.Find(data.encounters,e=>e.planet==world.id).hp[3];
            hp=HullMax;
        }
        public bool Close(Vector2 p,float r=2) => (p-pos).sqrMagnitude<=r*r;
        public Vector2 Goal => stage==Stage.Survey?Signal:Travelling?Waypoint:Flying?gate:Sale&&!sold?post:!sample?spring:!cleared?arena:!secured?reward:!analyzed?ship:!sold?post:ship;
        public string Objective {
            get {
                if(stage==Stage.Inbound)return "귀환 항로   /   정거장에 접근해 정박";
                if(stage==Stage.Survey)return measure<2?"관측점 "+(measure+1)+"   /   감속 후 E 홀드":"기수를 오른쪽으로 맞춰 웜홀 진입";
                if(Travelling)return leg<=2?"신호를 통과해 관측 자료 수집":"신호를 따라 구역 진입";
                if(stage==Stage.Orbit)return foes.Count>0?(Admiral!=null?Tactic:"요격대 격파"):DockLabel+" 신호에 접근";
                if(Sale&&!sold)return "나루 급수 조합에서 루안 만나기";
                if(!sample && !started)return Specimen+" 채취";
                if(!started)return "동쪽 석영 능선 조사";
                if(!cleared)return phase==3?world.boss+"   /   "+(Region==1?"연속 돌진":"핵 노출"):"능선 방어   /   "+phase+"차 군집";
                if(!secured)return "관측 모듈 회수로 봉쇄 해제";
                if(!sample)return "강둑에서 물 시료 채취";
                if(!analyzed)return "착륙선에서 관측 자료 분석";
                return sold?"착륙선으로 돌아가 이륙":StationName+"에서 "+Client+" 만나기";
            }
        }
        public string Prompt {
            get {
                if(stage==Stage.Survey)return measure<2?(speed.magnitude>=1.45f?"우클릭   관측을 위해 감속":"신호 안에서 E 홀드"):(Window<3?"개방까지 "+Mathf.Ceil(3-Window)+"초":CanJump?"E   웜홀 진입":"개방 중   /   오른쪽 조준 후 신호 접근");
                if(Travelling)return "";
                if(stage==Stage.Orbit&&story)return "";
                if(Flying)return Close(gate,2.6f)&&foes.Count==0?"E   "+DockLabel:"";
                if(!Ground||Fighting)return "";
                if(cleared&&!secured&&Close(reward))return "E   관측 모듈 회수";
                if(started&&!secured)return "";
                if(Close(ore)&&minerals==0)return "E 홀드   석영 채굴";
                if(Close(spring)&&!sample)return "E 홀드   "+Specimen+" 채취";
                if(Close(ship,3))return sold?"E   정거장으로 출발":analyzed?"분석 완료":sample&&secured?"E 홀드   선내 분석":"시료와 관측 모듈 필요";
                if(Close(post,2.8f))return sold?Client+"   /   거래 완료":analyzed?"E   "+Client+" 대화":"분석한 자료를 가져오세요";
                return "";
            }
        }
        void Change(Stage to,Vector2 p){
            stage=to;pos=p;speed=Vector2.zero;clock=work=dash=0;
            field.Clear();shots.Clear();effects.Clear();Sound?.Invoke(11);
        }
        void Spawn(Vector2 p,int kind,float health,float delay){
            health*=story&&stage==Stage.Orbit&&rank==0?NavigatorHullPercent*.01f:healthFactor;
            foes.Add(new Target{p=p,kind=kind,hp=health,max=health,timer=delay,scale=kind==3?1.7f:kind==2?.81f:.66f});
        }
        public void Step(Orders k,float dt){
            clock+=dt;time+=dt;
            if(stage==Stage.Berth){
                if(k.Use)Patrol();
                return;
            }
            if(stage==Stage.Fork){SelectPath(k);return;}
            if(stage==Stage.Crossing){if(clock>=5){paid=true;Change(Stage.Settled,pos);}return;}
            if(stage==Stage.Settled||stage==Stage.Lost)return;
            if(stage==Stage.Offer){
                if(k.Back) Change(Stage.Shore,pos);
                else if(k.Use && analyzed && !sold){sold=true; Change(Stage.Receipt,pos);}
                return;
            }
            if(stage==Stage.Receipt){if(k.Use)Change(Stage.Shore,pos);return;}
            if(touchdown>0){touchdown=Mathf.Max(0,touchdown-dt);return;}
            if(Transit){
                bank=Mathf.Lerp(bank,k.Move.x,dt*4);
                pos.x=Mathf.Clamp(pos.x+k.Move.x*dt*5,-11,11);
            }
            if(stage==Stage.Approach){
                thrust=Mathf.Lerp(thrust,k.Brake?1:.16f,dt*6);
                if(clock<9){
                    float t=1-clock/9;
                    height=75*Mathf.Exp(7.5f*Mathf.Pow(t,1.23f));
                    descent=height*1.025f*Mathf.Pow(t,.23f);
                    return;
                }
                if(height>75){height=75;descent=10;}
                descent=Mathf.Clamp(descent+(k.Brake?-8:2.6f)*dt,1,14);

                height-=dt*descent;
                if(height<=0){
                    hp-=Mathf.Max(0,descent-4)*2+Mathf.Max(0,Mathf.Abs(pos.x)-3)*3;
                    Change(hp<=0?Stage.Lost:Stage.Shore,ship+Vector2.right*2.5f);
                    if(Sale&&hp>0)sample=analyzed=secured=cleared=started=true;
                    cdShot=cdDash=height=bank=0;touchdown=1.65f;
                }
                return;
            }
            if(stage==Stage.Ascent){
                thrust=Mathf.MoveTowards(thrust,k.Move.y>0?1:0,dt*1.9f);
                climb+=thrust*dt;
                height=9*(Mathf.Exp(.81f*climb)-1-.81f*climb);
                descent=7.29f*(Mathf.Exp(.81f*climb)-1)*thrust;
                if(height>=136000){gate=new Vector2(11,2);Change(Stage.Inbound,new Vector2(-12,-2));}
                return;
            }
            hit-=dt;dash-=dt;cdDash-=dt;cdShot-=dt;cdBash-=dt;
            pair-=dt;beacon-=dt;swarm-=dt;cdPair-=dt;cdBeacon-=dt;safe+=dt;
            for(int i=effects.Count-1;i>=0;i--){
                var f=effects[i];f.life-=dt;if(f.life<=0)effects.RemoveAt(i);else effects[i]=f;
            }
            if(k.Zoom&&Ground)detail=!detail;
            inspect=Mathf.MoveTowards(inspect,detail?1:0,dt*1.9f);
            if(k.Aim.sqrMagnitude>.01f){
                if(Flying)facing=k.Aim.normalized;
                else if(!winding){
                    float from=Mathf.Atan2(facing.y,facing.x)*Mathf.Rad2Deg;
                    float to=Mathf.Atan2(k.Aim.y,k.Aim.x)*Mathf.Rad2Deg;
                    float angle=Mathf.MoveTowardsAngle(from,to,dt*900)*Mathf.Deg2Rad;
                    facing=new Vector2(Mathf.Cos(angle),Mathf.Sin(angle));
                }
            }
            var move=Vector2.ClampMagnitude(k.Move,1);
            previousPos=pos;
            if(story&&stage==Stage.Orbit)Maneuver(k,dt);
            if(k.Burst&&cdDash<=0){dashStart=pos;dash=.19f;cdDash=Flying?2.2f:1.75f;speed=(move.sqrMagnitude>.1f?move.normalized:facing)*18;Sound?.Invoke(5);}
            if(dash<=0){
                speed=Flying?Vector2.ClampMagnitude(speed+move*dt*14*hull.accel*Boost,8*hull.speed*Boost):Vector2.MoveTowards(speed,move*5.6f,dt*(move.sqrMagnitude<.1f?48:36));
                if(Flying&&k.Brake)speed=Vector2.MoveTowards(speed,Vector2.zero,dt*24);
            }
            pos+=speed*dt;stride+=speed.magnitude*dt*2.75f;
            if(Flying){
                pos.x=Mathf.Clamp(pos.x,-14,14);pos.y=Mathf.Clamp(pos.y,-6.6f,6.6f);
                if(stage==Stage.Survey){Navigate(k,dt);return;}
                if(!Travelling&&foes.Count==0&&Close(gate,stage==Stage.Orbit&&story?1.72f:2.6f)&&(k.Use||stage==Stage.Orbit&&story&&route.earned)){
                    if(stage==Stage.Inbound){paid=true;Change(Stage.Settled,pos);}
                    else if(story&&!route.Final)Change(Stage.Fork,pos);
                    else if(Arrival)Change(Stage.Survey,new Vector2(-11,-2));
                    else {Change(Stage.Approach,new Vector2(-6,0));height=135603;descent=0;}
                    return;
                }
                if(stage==Stage.Inbound)return;
                if(story){if(Travelling)TransitLane();Drift(k,dt);if(hp<=0){Change(Stage.Lost,pos);return;}}
            } else {
                float step=Mathf.Clamp01(speed.magnitude/5.6f);
                if(step>.15f)travel=Vector2.Lerp(travel,speed.normalized,Mathf.Clamp01(dt*21)).normalized;
                if(step<walk-.21f)halt=Mathf.Max(halt,walk);
                halt=Mathf.Max(0,halt-5*dt);
                walk=Mathf.MoveTowards(walk,step,dt*7);
                gait+=dt*step*1.63f;
                aimWeight=Mathf.MoveTowards(aimWeight,k.Fire||shotAge<.31f?1:0,dt*9);
                focus=Mathf.MoveTowards(focus,Fighting?1:0,dt*1.25f);
                shotAge+=dt;bashAge+=dt;blockTime+=dt;
                pos.x=Mathf.Clamp(pos.x,-20,20);pos.y=Mathf.Clamp(pos.y,-9,5.4f);
                foreach(var r in rocks)pos=Push(pos,r,1);
                pos=Push(pos,ship,2.2f);
                if(!started&&Close(arena,5)){started=true;NextWave();}
                if(started&&!secured)pos=arena+Vector2.ClampMagnitude(pos-arena,8.4f);
                if(!Fighting){
                    if(cleared&&!secured){
                        if(Close(reward)&&k.Use){secured=true;Sound?.Invoke(11);}
                    } else if(Close(ore)&&minerals==0&&Gather(k,dt))minerals=3;
                    else if(Close(spring)&&!sample&&Gather(k,dt))sample=true;
                    else if(Close(ship,3)){
                        if(sold&&k.Use){Change(Stage.Ascent,Vector2.zero);thrust=0;return;}
                        if(sample&&secured&&!analyzed&&Gather(k,dt))analyzed=true;
                    } else if(Close(post,2.8f)&&analyzed&&!sold&&k.Use){Change(Stage.Offer,pos);return;}
                    if(!k.Hold||move.sqrMagnitude>0||!(Close(ore)||Close(spring)||Close(ship,3)))work=0;
                }
                if(k.Pair&&cdPair<=0){pair=6;cdPair=pilot.cooldown;Sound?.Invoke(10);}
                if(k.Beacon&&cdBeacon<=0){beacon=5;cdBeacon=9;Sound?.Invoke(10);}
                if(k.Swarm&&swarm>0)dense=!dense;
                else if(k.Swarm&&charge>=100){swarm=7;charge=0;Sound?.Invoke(12);}
                bool aligned=k.Aim.sqrMagnitude<.01f||Vector2.Dot(facing,k.Aim.normalized)>.96f;
                if(k.Bash)buffered=.22f;else buffered-=dt;
                if(buffered>0&&cdBash<=0&&aligned){
                    buffered=0;
                    cdBash=.84f;bashAge=0;winding=true;Sound?.Invoke(15);
                }
                if(winding&&bashAge>=.115f){
                    winding=false;Fx(pos,pos+facing*2.6f,3);
                    foreach(var t in foes)if(Close(t.p,2.6f+t.scale)&&Vector2.Dot(facing,(t.p-pos).normalized)>.05f)Strike(t,4,false,facing);
                }
                if(Drones>0&&(droneTick-=dt)<=0){
                    droneTick=.34f/Drones;
                    var from=Drone(droneSlot++%Drones);Target best=null;float d=144;
                    foreach(var t in foes){
                        if(t.hp<=0||t.Boss&&t.open<=0||beacon<=0&&swarm<=0&&Vector2.Dot(facing,t.p-pos)<0)continue;
                        float dist=(t.p-from).sqrMagnitude;
                        if(dist<d){best=t;d=dist;}
                    }
                    if(best!=null){Fx(from,best.p,2);Strike(best,.65f,true,(best.p-from).normalized);}
                }
                for(int i=loot.Count-1;i>=0;i--){
                    if(!Close(loot[i],3.9f))continue;
                    loot[i]=Vector2.MoveTowards(loot[i],pos,dt*10);
                    if(!Close(loot[i],.5f))continue;
                    fragments++;loot.RemoveAt(i);Sound?.Invoke(0);
                    if(shield<(repair?65:35)&&safe>1.4f)shield=Mathf.Min(repair?65:35,shield+3*Mathf.Max(0,1-Supports*.5f));
                }
            }
            if(story&&Flying)Weapons(k,dt);
            else if(k.Fire&&cdShot<=0&&(Flying||!winding&&(k.Aim.sqrMagnitude<.01f||Vector2.Dot(facing,k.Aim.normalized)>.96f))){
                cdShot=Flying?hull.delay:.19f;
                Fire(pos+facing*.72f,facing*25,false,Flying?1.4f:1.6f);shotAge=0;Sound?.Invoke(Flying?7:14);
            }
            if(Fighting)Track(dt);
            AdvanceEnemies(dt);
            if(hp<=0||armor<=0){Change(Stage.Lost,pos);return;}
            if(story&&!Travelling&&stage==Stage.Orbit&&foes.Count==0&&!route.earned)CollectLeg();
            if(Fighting&&foes.Count==0){
                if(phase==3){cleared=true;shots.Clear();Sound?.Invoke(11);}
                else if((waveDelay-=dt)<=0)NextWave();
            }
        }
        bool Gather(Orders k,float dt){
            if(!k.Hold||k.Move.sqrMagnitude>0)return false;
            work+=dt/1.55f;if(work<1)return false;
            work=0;Sound?.Invoke(11);return true;
        }
        static Vector2 Push(Vector2 p,Vector2 c,float r){
            var v=p-c;return v.sqrMagnitude<r*r?c+(v.sqrMagnitude>.00001f?v.normalized:Vector2.right)*r:p;
        }
        public Vector2 Drone(int i){
            float a=time*1.8f+i*6.283185f/Mathf.Max(Drones,1);
            return pos+new Vector2(Mathf.Cos(a),Mathf.Sin(a))*(dense?1.05f:1.8f);
        }
        void NextWave(){
            phase++;waveDelay=1.8f;Sound?.Invoke(12);
            int n=phase==1?8:phase==2?12:6;
            for(int i=0;i<n;i++){
                float a=6.283185f*i/n;
                var p=arena+new Vector2(Mathf.Cos(a)*7,Mathf.Sin(a)*5);
                Spawn(p,i%2,phase==1?4:6,1+i*.15f);
            }
            if(phase==3)Spawn(arena+Vector2.up*3,3,coreHP*2,1.2f);
        }
        void Fx(Vector2 start,Vector2 end,int kind,int material=0){
            effects.Add(new Effect{pos=start,end=end,type=kind,material=material,life=kind==10&&material>=3?1.05f:kind==5?.56f:kind==6?.34f:kind==2?.09f:kind==4?.58f:.3f});
        }
        void Fire(Vector2 p,Vector2 v,bool hostile,float damage){
            shots.Add(new Round{p=p,v=v,hostile=hostile,damage=damage,life=hostile?4:1.35f});
        }
        void Strike(Target t,float damage,bool drone,Vector2 direction){
            if(t.hp<=0)return;
            if(Flying&&story)Impact(t,damage);
            else t.hp-=damage*(1+rail*.095f+(overdrive?.18f:0))*(t.Boss&&t.open<=0?.34f:1);
            t.flash=.1f;
            if(Ground){
                bool heavy=damage>2;
                var impulse=(direction+(t.p-pos).normalized*(heavy?.77f:.13f)).normalized;
                if(!drone||t.stagger<=0){
                    t.force=impulse;
                    t.stagger=t.staggerLength=heavy?.28f:drone?.085f:.17f;
                }
                if(!t.Boss)t.vel+=impulse*(drone?.9f:heavy?8:3.35f);
                Fx(t.p,t.p+impulse,6,t.kind);
                if(t.hp<=0)Fx(t.p,t.p+impulse,5,t.kind);
                if(!drone&&time>=nextContact){
                    nextContact=time+.065f;
                    Sound?.Invoke(heavy?16:t.Boss&&t.open<=0?2:t.kind==0?0:17);
                }
            }
            if(!drone&&Ground&&swarm<=0)charge=Mathf.Min(100,charge+damage*2.3f);
            if(t.hp>0){if(!drone&&Flying)Fx(t.p,t.p,0);return;}
            kills++;if(Flying)Fx(t.p,t.p,1);Sound?.Invoke(Ground&&t.kind==0?3:4);
            if(Ground){loot.Add(t.p);if(t.Boss){reward=t.p;Fx(t.p,t.p,4);Sound?.Invoke(12);}}
        }
        // The offline fleet test implements this hook. Player builds omit the call.
        partial void TraceHull(float applied,HitSource source);
        enum HitSource { Other, Collision, Field, Shot }
        public const int NavigatorDamagePercent=90,NavigatorHullPercent=96;
        readonly float orbitDamage;
        partial void TracePatrolWarning(float duration);
        void Hurt(float n,HitSource source=HitSource.Other){
            if(hit>0||dash>0)return;
            if(story&&Fighting)n*=rank==2?1.35f:rank==1?1.08f:1;
            if(story&&stage==Stage.Orbit&&source!=HitSource.Field){
                if(BreakthroughRemaining>0)n*=.65f;
                if(rank==2||craft==10)n=HunterHit(n);
                n=ManeuverDamage(n,source);
            }
            n*=(stage==Stage.Orbit?orbitDamage:incoming)*(Flying?1:1-plating*.055f);
            hit=.46f;safe=0;blockTime=0;knock=-facing;Sound?.Invoke(13);
            if(Flying){float previous=hp;hp=Mathf.Max(0,hp-n*(story?100/(100+Resistance()+route.Guard+(reactive?22:0)):1));
                TraceHull(previous-hp,source);
                if(hp>0&&hp<HullMax*.6f&&route.reserve>0){hp=Mathf.Min(HullMax,hp+route.reserve);route.reserve=0;Sound?.Invoke(11);}}
            else {armor=Mathf.Max(0,armor-Mathf.Max(0,n-shield));shield=Mathf.Max(0,shield-n);}
        }
        void AdvanceEnemies(float dt){
            foreach(var t in foes){
                if(t.hp<=0)continue;
                t.flash-=dt;t.open-=dt;t.stagger-=dt;
                if(Ground&&t.vel.sqrMagnitude>.001f){
                    t.p+=t.vel*dt;t.vel*=Mathf.Exp(-9*dt);
                }
                if(t.Boss&&FollowUp(t,dt))continue;
                if(t.admiral){Command(t,dt);continue;}
                var dir=(pos-t.p).normalized;
                if(t.tell>0){
                    t.tell-=dt;
                    if(t.tell<=0){
                        if(t.Boss){
                            bool rage=t.hp<=t.max*.5f;
                            Fx(t.p,t.p,4);Sound?.Invoke(6);
                            BossAttack(t,rage);
                        } else if(Flying||t.kind==1){
                            if(story&&Flying&&t.kind==2&&!t.flagship){
                                Fx(t.aim,t.aim,14);Sound?.Invoke(30);
                                if(Close(t.aim,2.18f))FieldHit(12);
                            }else if(story&&Flying&&t.kind==1&&!t.flagship){
                                var axis=(t.aim-t.p).normalized;
                                for(int i=-1;i<=1;i++)Fire(t.p,(axis+Side(axis)*i*.2f).normalized*8,true,8);
                            }else if(t.flagship){
                                var axis=(t.aim-t.p).normalized;
                                int span=t.hp<=t.max*.5f?3:2;
                                for(int i=-span;i<=span;i++)Fire(t.p,(axis+new Vector2(-axis.y,axis.x)*i*.25f).normalized*7,true,9);
                            }else Fire(t.p,(t.aim-t.p).normalized*(Flying?7:5),true,10);t.timer=Flying?2.5f:3.1f;
                        } else {
                            if(Close(t.aim,1.6f))Hurt(rank==2?17:12);Fx(t.aim,t.aim,1);t.timer=1.6f;
                        }
                        t.volley++;
                    }
                    continue;
                }
                t.timer-=dt;
                float desired=Flying?(story&&t.kind==1?8:6):t.Boss?(Region==1?9:3):t.kind==1?4:1.1f;
                float sp=Flying?2:t.Boss?1.35f:2.15f;
                if(!Close(t.p,desired))t.p+=dir*dt*sp;
                if(Flying){
                    if(story&&t.kind==0&&t.volley%2==1)t.p+=dir*dt*3.2f;
                    if(story&&t.kind==1&&Vector2.Dot(-dir,facing)>.98f)t.p+=Side(dir)*dt*(-2.4f);
                    t.p+=new Vector2(-dir.y,dir.x)*(t.kind==1?-1:1)*dt*1.7f;
                    t.p.x=Mathf.Clamp(t.p.x,-14,14);t.p.y=Mathf.Clamp(t.p.y,-6.5f,6.5f);
                }
                foreach(var other in foes)if(t!=other)t.p=Push(t.p,other.p,(t.scale+other.scale)*.77f);
                if(Ground){
                    foreach(var rock in rocks)t.p=Push(t.p,rock,t.scale+.4f);
                    t.p.y=Mathf.Clamp(t.p.y,-8.8f,5.5f);
                }
                if(Close(t.p,t.scale+.16f))Hurt(t.Boss?18:8);
                if(t.timer<=0&&Close(t.p,desired+1.1f)&&!(Flying&&craft==1&&active>0&&t.kind!=2)){
                    t.aim=story&&Flying&&t.kind==1?pos+Vector2.ClampMagnitude(speed*.58f,4):Lead(t);t.tell=t.Boss?1.15f:.85f;
                    if(stage==Stage.Orbit)TracePatrolWarning(t.tell);
                }
            }
            for(int i=shots.Count-1;i>=0;i--){
                var s=shots[i];if(s.seek!=null&&s.seek.hp>0)s.v=Vector2.MoveTowards(s.v,(s.seek.p-s.p).normalized*(s.style==12?28:23),dt*(s.boosted?135:89));
                s.p+=s.v*dt;s.life-=dt;
                if(Ground)foreach(var r in rocks)if((s.p-r).sqrMagnitude<.5f)s.life=0;
                if(Flying&&Intercept(s))s.life=0;
                if(s.life>0){
                    if(s.hostile){
                        if(Flying&&dash>0&&Close(s.p,.94f)){Parry();s.life=0;}
                        else if(Flying&&guard>0&&Close(s.p,1.26f)&&Vector2.Dot(facing,-s.v.normalized)>.48f){guard=0;Parry();s.life=0;}
                        else if(Flying?(story?SweptContact(s.p,s.v*dt,.067f):HullContact(s.p)):Close(s.p,.53f)){Hurt(s.damage,HitSource.Shot);s.life=0;}
                    } else foreach(var t in foes){
                        if(t.hp<=0||(s.p-t.p).magnitude>t.scale+.12f)continue;
                        if(Flying&&story)HitRound(t,s);else Strike(t,s.damage,false,s.v.normalized);s.life=0;break;
                    }
                }
                if(s.life<=0)shots.RemoveAt(i);
            }
            foes.RemoveAll(t=>t.hp<=0);
        }
    }
}
