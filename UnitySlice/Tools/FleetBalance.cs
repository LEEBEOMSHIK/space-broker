using System;
using System.Collections.Generic;
using System.Linq;
using System.IO;
using System.Globalization;
using System.Threading.Tasks;
using Newtonsoft.Json;
using OriginOrbit;

namespace OriginOrbit {
    public sealed partial class Voyage {
        // Focused rule checks only. All measured flights still start at the berth.
        internal static void VerifyFlightBonuses(OrbitCatalog db){
            foreach(int rank in new[]{0,1,2}){
                var g=new Voyage(db,new Logbook{rank=rank,craft=0});
                var r=g.route;
                r.chain=2;
                if(r.Guard!=9||r.Power!=23)throw new Exception("Two-fight reward changed");
                r.chain=3;
                if(r.Guard!=(rank==2?24:16)||r.Power!=(rank==2?60:52)||r.ChainPierce!=(rank==2?.23f:.18f))
                    throw new Exception("Wrong difficulty for chain bonus");
            }
            foreach(bool slip in new[]{false,true})foreach(bool near in new[]{false,true}){
                var g=new Voyage(db,new Logbook{rank=1,craft=0});
                g.Change(Stage.Orbit,UnityEngine.Vector2.zero);
                g.time=2;
                g.Spawn(UnityEngine.Vector2.right*(near?1:10),0,100,1);
                g.dash=.19f;
                g.slide=slip?.19f:0;
                g.Weapons(default,1f/60);
                g.time+=g.dash;
                g.dash=g.slide=0;
                bool tagged=near&&!slip;
                if(Math.Abs(g.BreakthroughRemaining-(tagged?.9f:0))>.001f)
                    throw new Exception("Unexpected exit protection");
                float hp=g.hp;
                g.Hurt(10,HitSource.Shot);
                if(Math.Abs(hp-g.hp-(tagged?6.5f:10))>.001f)throw new Exception("Wrong shot damage");
                hp=g.hp;
                g.FieldHit(10);
                if(Math.Abs(hp-g.hp-10)>.001f)throw new Exception("Field damage bypassed");
                g.time+=.91f;
                if(g.BreakthroughRemaining>0)throw new Exception("Exit protection persists");
            }
            Console.WriteLine("Flight bonuses: boost, miss, slip, field, expiry and all chain tiers passed");
            foreach(int craft in new[]{5,6,10})
                foreach(int rank in new[]{0,1,2})CheckHunterGuard(db,craft,rank);
            Console.WriteLine("G/H/L: weapon triggers, ranks, movement, lock, field, expiry and charge checks passed");
            foreach(int c in new[]{1,2,4,5,6,7,8,9})for(int b=0;b<3;b++)CheckMatchup(db,c,b);
            Console.WriteLine("Flight bonuses: 24 boss combinations, field, speed, expiry and manual slip passed");
        }
        static void CheckMatchup(OrbitCatalog db,int c,int boss){
            int seed=100;while(new Passage(seed).design!=boss)seed++;
            var g=new Voyage(db,new Logbook{craft=c,rank=1},false,false,seed);
            var dir=UnityEngine.Vector2.right;
            g.Change(Stage.Orbit,UnityEngine.Vector2.zero);
            g.time=2;g.facing=dir;g.speed=dir*5;g.cdSlide=1;
            g.Spawn(dir*(c==6?11:3.5f),2,500,1);
            var t=g.foes[0];t.admiral=true;t.scale=2.85f;t.tell=1;t.volley=0;
            if(c==4||c==5||c==9){
                var shot=new Round{style=c+1,damage=1,v=dir};
                int count=c==4?1:c==5?2:3;
                for(int j=0;j<count;j++){
                    if(g.ManeuverActive)throw new Exception("Early defense "+Codes[c]);
                    g.HitRound(t,shot);
                }
            }else{
                g.holdTime=.5f;g.hits=3;g.Weapons(new Orders{Fire=true},1f/60);
            }
            bool expected=c==2||(c==4?boss!=0:c==6?boss==1:c==7?boss==2:boss==0);
            if(g.ManeuverActive!=expected)throw new Exception("Wrong matchup "+Codes[c]+boss);
            if(!expected)return;
            if(g.ManeuverDamage(10,HitSource.Field)!=10||g.ManeuverDamage(10,HitSource.Other)!=10)throw new Exception("Invalid mitigation");
            if(c==5||c==8){
                g.speed=dir*2;
                if(g.ManeuverDamage(10,HitSource.Collision)!=10)throw new Exception("Speed requirement");
                g.speed=dir*5;
            }
            if(g.ManeuverDamage(10,HitSource.Collision)>=10)throw new Exception("No contact protection");
            if((c==1||c==2||c==9)&&g.ManeuverActive)throw new Exception("Extra charge");
            if(c==4||c==7){
                g.Maneuver(new Orders{Slip=1},1f/60);
                if(g.slide<=0||g.cdSlide<=1)throw new Exception("Slip was not rearmed");
            }
            if(c==6&&Math.Abs(g.ManeuverRemaining-4.87f)>.001f)throw new Exception("H entry duration");
            g.time+=c==6?4.88f:2;
            if(g.ManeuverActive)throw new Exception("Defense persisted");
            if(c==4&&boss==2){
                t.tell=0;g.exposure=1.25f;g.cdSlide=.6f;
                float hp=t.hp;
                g.HitRound(t,new Round{style=5,damage=4,v=dir});
                if(Math.Abs(hp-t.hp-4.48f)>.001f||Math.Abs(g.ManeuverRemaining-1.25f)>.001f||g.cdSlide!=.6f)
                    throw new Exception("F did not convert a safe gap into a timed counter");
            }
            if(c==6){
                g.time+=1;t.volley=1;
                g.Ray(dir,dir,1,.1f,1,true);
                if(g.ManeuverActive)throw new Exception("H activated on outer barrage");
                t.volley=2;
                g.Ray(dir*5,dir,1,.1f,1,true);
                g.Ray(dir,dir,1,.1f,1,false);
                if(g.ManeuverActive)throw new Exception("H activated from auxiliary or close hit");
            }
        }
        static void CheckHunterGuard(OrbitCatalog db,int craft,int rank){
            var g=new Voyage(db,new Logbook{rank=rank,craft=craft});
            var dir=UnityEngine.Vector2.right;
            g.Change(Stage.Orbit,UnityEngine.Vector2.zero);
            g.time=2;
            g.Spawn(dir*11,0,500,1);
            g.Spawn(-dir*11,0,500,1);
            var t=g.foes[0];
            var other=g.foes[1];
            var round=new Round{style=craft+1,seek=t,damage=1,v=dir};
            if(craft==5){
                g.speed=dir*6;
                g.HitRound(t,round);
                g.HitRound(other,round);
                if(g.HunterGuardActive)throw new Exception("G split hits");
                g.HitRound(t,round);
                g.speed=dir*2;
                if(g.HunterGuardActive)throw new Exception("G speed cutoff");
                g.speed=dir*6;
            }else if(craft==6){
                g.Ray(dir*5,dir,1,.2f,1,true);
                g.Ray(dir,dir,1,.2f,1);
                if(g.HunterGuardActive)throw new Exception("H short or auxiliary beam");
                g.Ray(dir,dir,1,.2f,1,true);
            }else{
                g.HitRound(t,round);
                g.HitRound(t,round);
                g.HitRound(other,round);
                if(g.HunterGuardActive)throw new Exception("L target mismatch");
                g.time+=.61f;
                g.HitRound(t,round);
                if(g.HunterGuardActive)throw new Exception("L stale shard");
                g.HitRound(t,round);
                g.HitRound(t,round);
            }
            if(g.HunterGuardActive!=(rank==2||craft==10))throw new Exception("Hunter guard rank or trigger "+craft);
            if(rank!=2&&craft!=10)return;
            float scale=g.orbitDamage*100/(100+g.Resistance()),before=g.hp;
            g.FieldHit(10);
            if(!g.HunterGuardActive||Math.Abs(before-g.hp-10*scale)>.001f)throw new Exception("Hunter field damage");
            g.hit=0;before=g.hp;
            g.Hurt(10,HitSource.Shot);
            float expected=10*scale*(craft==5?.84f:craft==6?.68f:.88f);
            if(Math.Abs(before-g.hp-expected)>.001f||g.HunterGuardActive!=(craft!=6))throw new Exception("Hunter physical damage");
            g.time+=4;
            if(g.HunterGuardActive)throw new Exception("Hunter guard expiry");
        }
        partial void TracePatrolWarning(float duration){
            if(duration!=.85f)throw new Exception("Changed patrol telegraph duration");
        }
        internal float contactLoss,areaLoss,shotLoss,closeLoss,farLoss;
        partial void TraceHull(float applied,HitSource source){
            var boss=Admiral;
            if(boss==null)return;
            if(source==HitSource.Field)areaLoss+=applied;
            if(source==HitSource.Collision)contactLoss+=applied;
            if(source==HitSource.Shot)shotLoss+=applied;
            if(Close(boss.p,8))closeLoss+=applied;else farLoss+=applied;
        }
    }
}

// Select only pairs that rejoin on the same lane. Do not change the generated graph or the encounters.
static class FleetBalance {
    sealed class Pair {
        public int seed;
        public string[] combat,service;
    }
    static Pair Match(int seed,Passage r,bool jet){
        var dock=r.layers.SelectMany(row=>row).Single(n=>n.id=="dock");
        var alternate=r.layers[dock.depth].Single(n=>n.id==(jet?"jet":"array"));
        var split=r.layers[dock.depth-1].FirstOrDefault(n=>n.next.Contains(dock)&&n.next.Contains(alternate));
        var merge=dock.next.FirstOrDefault(n=>alternate.next.Contains(n));
        if(split==null||merge==null)return null;
        var list=new List<string>();
        while(!r.Final){
            var options=r.current.next;
            int d=r.current.depth+1;
            var target=d==dock.depth?alternate:d==split.depth?split:d==merge.depth?merge:
                d<split.depth?options.First(n=>n.next.Contains(split)):
                options.FirstOrDefault(n=>n.id=="elite"||n.id=="rack"||n.id=="wreck"||n.id=="raiders")??options[0];
            r.selected=options.IndexOf(target);
            r.Enter();list.Add(target.id);
        }
        var p=new Pair{seed=seed,combat=list.ToArray(),service=list.ToArray()};
        p.service[dock.depth-1]="dock";
        return p;
    }
    static string Flight(OrbitCatalog db,Pair p,int rank,int craft,bool service,string response){
        var g=new Voyage(db,new Logbook{rank=rank,craft=craft},false,false,p.seed);
        var filter=response=="Instant"?null:new ReactionPilot(p.seed,response=="Lapses");
        var bot=new PilotDriver{assault=!service};
        var plan=service?p.service:p.combat;
        int actual=0,expected=0;float start=-1,entry=-1,low=100,damage=0,healed=0;
        string pattern="";
        for(int i=0;i<plan.Length;i++){
            var n=g.route.layers[i+1].Single(node=>node.id==plan[i]);
            expected+=n.patrol.Length;pattern+=n.id+":"+string.Join("",n.patrol)+"/";
        }
        while(g.stage!=Stage.Approach&&g.stage!=Stage.Lost&&g.time<360){
            var before=g.stage;float hp=g.hp;
            var k=bot.Pilot(g);
            if(before==Stage.Fork){
                if(!g.route.current.next.Exists(n=>n.id==plan[g.leg]))throw new Exception("Disconnected path");
                k.Use=g.clock>.6f&&g.route.Choice.id==plan[g.leg];
                k.Beacon=g.clock>.6f&&!k.Use;
            }
            var admiral=g.Admiral;
            bool windingUp=admiral!=null&&admiral.tell>0;
            int volley=admiral==null?0:admiral.volley;
            float loss=g.areaLoss;
            if(filter!=null)k=filter.Filter(g,admiral,k);
            g.Step(k,1f/60);
            if(filter!=null)filter.Observe(windingUp&&admiral.volley>volley,g.areaLoss>loss);
            if(admiral!=null&&!windingUp&&admiral.tell>0&&admiral.tell!=(g.route.design==2?2.55f:1.42f))
                throw new Exception("Changed flagship telegraph duration");
            if(before==Stage.Fork&&g.stage==Stage.Orbit)actual+=g.route.current.patrol.Length;
            if(g.Admiral!=null&&start<0){start=g.time;entry=g.hp/g.HullMax*100;}
            if(g.hp<hp)damage+=hp-g.hp;
            if(g.hp>hp)healed+=g.hp-hp;
            low=Math.Min(low,g.hp/g.HullMax*100);
        }
        bool won=g.stage==Stage.Approach;
        if(!won&&g.stage!=Stage.Lost)throw new Exception("Stalled "+p.seed+" "+g.hull.id+" "+g.leg);
        if(won&&(g.route.CombatChain==service||g.repair!=service||g.kills!=expected||actual!=expected||g.route.rewards.Count!=plan.Length||
            g.lastSalvos<1||g.secondSalvos<2||g.Readings!=2||g.activations==0))throw new Exception("Invalid finish");
        string result=string.Format(CultureInfo.InvariantCulture,
            "{0},{1},{2},{3},{4},{5},{6},{7},{8},{9},{10:F1},{11:F1},{12:F1},{13:F1},{14:F1},{15:F1},{16:F1},{17},{18:F2},{19:F2},{20:F2},{21:F2},{22:F2}",
            p.seed,rank,g.hull.id,service?1:0,g.route.design,plan.Length,expected,g.kills,g.leg,won?1:0,
            g.time,entry,start<0?0:g.time-start,low,g.hp/g.HullMax*100,damage,healed,pattern,g.contactLoss,g.areaLoss,g.shotLoss,g.closeLoss,g.farLoss);
        if(filter==null)return result;
        return result+","+response+","+string.Join(",",new[]{filter.warnings,filter.lateWarnings,filter.impacts,filter.lateImpacts,
            filter.groups,filter.missedGroups,filter.delayTicks,filter.decisions});
    }
    public static void Run(OrbitCatalog db,string name,int samples,int firstSeed,string response){
        var selected=new List<Pair>();
        int[] taken=new int[12];
        for(int seed=firstSeed;selected.Count<samples*12&&seed<100000;seed++){
            var r=new Passage(seed);
            int slot=4*r.design+r.Total-7;
            if(taken[slot]>=samples)continue;
            var p=Match(seed,r,(taken[slot]+slot)%2==1);
            if(p==null)continue;
            selected.Add(p);taken[slot]++;
        }
        if(selected.Count!=samples*12)throw new Exception("Missing route stratum");
        var rows=new string[selected.Count*66];
        Parallel.For(0,rows.Length,new ParallelOptions{MaxDegreeOfParallelism=4},i=>{
            rows[i]=Flight(db,selected[i/66],i/22%3,i/2%11,i%2==1,response);
        });
        string file="Library/"+name+".csv";
        string header="seed,rank,ship,dock,boss,length,planned,kills,leg,win,time,bossEntry,bossTime,minHp,hp,damage,healed,pattern,contact,area,shots,near,far";
        if(response!="Instant")header+=",response,warnings,lateWarnings,impacts,lateImpacts,groups,missedGroups,delayTicks,decisions";
        File.WriteAllLines(file,new[]{header}.Concat(rows));
        Console.WriteLine("Paired flights {0}, {1} different seeds => {2}",rows.Length,selected.Count,file);
    }
}
