using System;
using UnityEngine;

namespace OriginOrbit
{
    // Only station decisions and completed voyages cross the save boundary.
    [Serializable]
    public sealed class Logbook
    {
        public int craft=2,version=1,rank=1,charts,research,funds,ore,parts,rail,plating,endings,serial;
        public bool opened;
        public string Difficulty=>new[]{"항해자","정보상","추적자"}[rank];
        public bool Valid=>craft>=0&&craft<11&&version==1&&rank>=0&&rank<=2&&charts>=0&&charts<=3&&research>=0&&research<=charts&&charts<=research+1&&funds>=0&&ore>=0&&parts>=0&&rail>=0&&rail<=3&&plating>=0&&plating<=3&&endings>=0&&endings<=3&&(endings==0||research==3)&&serial>=charts;
        public static readonly string[] Names={"슬로","네브","탈"};
        public static readonly string[] Tech={"성도 복원","간섭 렌즈","도약 기관"};
        public static readonly string[] Discovery={"수원 기록 뒤에 남은 푸른 점","두 관측점에서 같은 별빛의 변위 확인","지구의 위치와 웜홀 개방 주기 복원"};
        public static OrbitCatalog.Planet Planet(OrbitCatalog db,int i)=>Array.Find(db.planets,p=>p.id==new[]{"slo","neve","tal"}[i]);
        public int Cost(OrbitCatalog db)=>research>=3?0:Array.Find(db.technologies,t=>t.id==new[]{"atlas","lens","jump"}[research]).price;
        public bool Research(OrbitCatalog db){
            if(charts<=research||funds<Cost(db))return false;
            funds-=Cost(db);research++;return true;
        }
        public bool Fit(bool gun){
            if(ore<3||(gun?rail:plating)>=3)return false;
            ore-=3;if(gun)rail++;else plating++;return true;
        }
        public bool Salvage(){
            if(parts<10)return false;
            parts-=10;ore+=3;return true;
        }
        public bool Settle(Voyage v){
            if(!v.paid||v.stage!=Stage.Settled||v.ticket!=serial||v.mission!=charts||(!v.sold&&!v.Arrival))return false;
            if(charts==3&&(endings&(v.Arrival?2:1))!=0)return false;
            if(charts<3)charts++;
            else endings|=v.Arrival?2:1;
            funds+=v.Earnings;ore+=v.minerals;parts+=v.fragments;serial++;
            return true;
        }
    }

    public sealed partial class Voyage
    {
        public readonly int mission,ticket,rank,rail,plating;
        public readonly bool risk,Arrival,story;
        public readonly float incoming,healthFactor;
        public int leg,measure;
        public bool repair,overdrive;
        public float lockTime;
        public int Region=>mission%3;
        public bool Sale=>mission==3&&!Arrival;
        public static float BaseArmor(OrbitCatalog.Ship frame){
            // Unity-specific armour calibration. The shared web catalog remains unchanged.
            switch(frame.id){
                case "C":return frame.armor-8;
                case "D":return frame.armor-18;
                case "G":return frame.armor+4;
                case "I":return frame.armor-10;
                case "K":return frame.armor+5;
                case "L":return frame.armor+5;
                default:return frame.armor;
            }
        }
        public float HullMax=>(story?BaseArmor(hull):hull.armor)+12*plating;
        public int Bonus=>story&&mission<3?(rank==0?0:rank==1?10:25)+(risk?35:0)+(overdrive?24:0):0;
        public string StationName=>world.guild;
        public string Client=>Region==0?"루안":Region==1?"관측소장":"수송선장";
        public string Specimen=>Region==0?"물 시료":Region==1?"질소 분출 시료":"고압 대기 시료";
        public string Reading=>Region==0?"H₂O   /   286 K":Region==1?"N₂   /   91 K":"CO₂   /   310 kPa";
        public string Record=>Sale?"지구 위치와 접근 좌표":world.chart;
        public string Important=>Arrival?"웜홀 관측":Sale?"루안과 최종 거래":world.name+" 진입";
        public string DockLabel=>stage==Stage.Inbound?"원점 정거장":story&&!route.Final?"항로 분기":Arrival?"도약 신호":world.name+" 대기권";
        public int Path=>1+(int)((uint)(ticket*37+mission*17+rank*11+seed)%4);
        readonly int seed;
        public Vector2 Signal=>measure==0?new Vector2(-5,4):measure==1?new Vector2(4,-4):new Vector2(10,2);
        public float Window=>Mathf.Repeat(clock,9);
        public bool Aligned=>Vector2.Dot(facing,Vector2.right)>.91f;
        public bool CanJump=>measure==2&&Close(Signal,2.15f)&&Window>=3&&Aligned;
        float angular,habit;
        void Track(float dt){
            var v=pos-arena;
            float omega=(v.x*speed.y-v.y*speed.x)/Mathf.Max(4,v.sqrMagnitude);
            angular=Mathf.Lerp(angular,omega,dt*5);
            habit=Mathf.MoveTowards(habit,Mathf.Abs(angular)>.52f&&omega*angular>0?1:0,dt*.94f);
        }
        Vector2 Lead(Target t){
            if(!story||rank==0||Flying||habit<.61f||t.Boss&&Region!=1)return pos;
            float lead=t.Boss?1.41f:t.kind==1?1.46f:.85f;
            float a=angular*lead*(rank==2?1:.75f);
            var v=pos-arena;
            return arena+new Vector2(v.x*Mathf.Cos(a)-v.y*Mathf.Sin(a),v.x*Mathf.Sin(a)+v.y*Mathf.Cos(a));
        }
        void Patrol(){
            if(story){Change(Stage.Fork,pos);return;}
            Change(Stage.Orbit,new Vector2(-10,0));
            for(int i=0;i<6;i++)Spawn(new Vector2(1+i*2,(i%2==0?-1:1)*(2+i%3)),i%3,i==5?11:5,1.2f+i*.37f);
        }
        void Navigate(Orders k,float dt){
            if(measure<2){
                if(Close(Signal,2.15f)&&k.Hold&&speed.magnitude<1.45f)lockTime+=dt;
                else lockTime=Mathf.Max(0,lockTime-dt*.6f);
                if(lockTime>=1.6f){measure++;clock=lockTime=0;Sound?.Invoke(12);}
            }else if(CanJump&&k.Use){
                Sound?.Invoke(12);Change(Stage.Crossing,pos);
            }
        }
        public float PatternAngle(Target t,int j,int n){
            if(Region==2)return t.volley*.91f+.54f+j*(6.283185f-1.08f)/(n-1);
            return j*6.283185f/n+t.volley*.31f;
        }
        public Vector2 RushEnd(Target t){
            var end=t.p+(t.aim-t.p).normalized*7;
            return new Vector2(Mathf.Clamp(end.x,arena.x-7,arena.x+7),Mathf.Clamp(end.y,-8,5));
        }
        void BossAttack(Target t,bool rage){
            if(Region==1){
                t.rushFrom=t.p;t.rushTo=RushEnd(t);t.rushing=.47f;
                t.timer=t.volley%2==0?.25f:2.65f;
                return;
            }
            int n=rage?16:10;
            for(int i=0;i<n;i++){
                float a=PatternAngle(t,i,n);
                Fire(t.p,new Vector2(Mathf.Cos(a),Mathf.Sin(a))*(rage?6:5),true,16);
            }
            t.open=2.2f;t.timer=rage?2.3f:3.2f;
            if(Region==2)t.echo=.52f;
        }
        bool FollowUp(Target t,float dt){
            if(t.rushing>0){
                t.rushing=Mathf.Max(0,t.rushing-dt);
                t.p=Vector2.Lerp(t.rushFrom,t.rushTo,1-t.rushing/.47f);
                if(Close(t.p,1.82f))Hurt(23);
                if(t.rushing==0&&t.volley%2==0)t.open=2.2f;
                return true;
            }
            if(t.echo>0&&(t.echo-=dt)<=0){
                int n=t.hp<=t.max*.5f?16:10;
                t.volley--;
                for(int i=0;i<n;i++){
                    float a=PatternAngle(t,i,n);
                    Fire(t.p,new Vector2(Mathf.Cos(a),Mathf.Sin(a))*5,true,13);
                }
                t.volley++;
            }
            return false;
        }
    }
}
