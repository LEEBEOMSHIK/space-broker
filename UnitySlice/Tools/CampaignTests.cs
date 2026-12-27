using UnityEngine;
using System;
using OriginOrbit;
using Newtonsoft.Json;
static class CampaignTests {
    static void Require(bool b,string s){if(!b)throw new Exception(s);}
    public static void Run(OrbitCatalog db){
        // Sweep the graph separately from the piloted cases to catch orphaned forks.
        var seen=new System.Collections.Generic.HashSet<string>();
        var shapes=new System.Collections.Generic.HashSet<int>();
        for(int seed=0;seed<1024;seed++){
            var graph=new Passage(seed);
            Require(graph.Total>=7&&graph.Total<=10,"invalid length");
            shapes.Add(10*graph.Total+graph.design);
            for(int i=1;i<=graph.Total;i++){
                foreach(var node in graph.layers[i]){
                    Require(graph.layers[i-1].Exists(p=>p.next.Contains(node))&&node.next.Count>0,"orphan");
                    Require(node.id!="gate"||node.patrol.Length==4,"blockade");
                    Require(node.id!="flag"||i==graph.Total&&node.patrol[0]==4,"flagship");
                    seen.Add(node.id);
                }
                graph.selected=(i+seed)%graph.current.next.Count;
                Require(graph.Choice.visible,"unmarked option");
                graph.Enter();graph.Collect();
                bool blocked=false;
                try{graph.Collect();}catch(InvalidOperationException){blocked=true;}
                Require(blocked&&graph.rewards.Count==i,"duplicate reward");
            }
        }
        Require(seen.Count==19&&shapes.Count==12,"missing route content");
        Console.WriteLine("Graph 1024 seeds, 19 rewards, 12 length/boss pairs");
        // Mask orientation follows the same nose and lateral axes as the flight renderer.
        for(int i=0;i<22;i++){
            var sim=new Voyage(db,new Logbook{craft=i%11,rail=i/11*3});
            foreach(var dir in new[]{Vector2.right,Vector2.up,new Vector2(-.6f,.8f)}){
                sim.facing=dir;
                for(int x=0;x<128;x+=3)for(int y=0;y<128;y+=3){
                    var delta=(dir*(63.5f-y)+new Vector2(-dir.y,dir.x)*(63.5f-x))/40;
                    Require(sim.HullContact(sim.pos+delta)==(Voyage.masks[i*16384+y*128+x]==1),"misaligned hull");
                }
            }
        }
        Console.WriteLine("Masks 22 silhouettes x 3 headings");
        int passed=0,total=0;
        var check=new Logbook{rank=0};
        for(int i=0;i<5;i++){
            int seed=100+i;
            while(new Passage(seed).design!=i%3)seed++;
            var pilot=new PilotDriver{assault=check.charts%2==1};
            var v=new Voyage(db,check,check.charts==2,i==4,seed);
            while(v.time<480&&v.stage!=Stage.Lost&&!v.paid)v.Step(pilot.Pilot(v),1f/60);
            Console.WriteLine("QA {0} {1} {2} {3:F1}s HP {4:F1}",seed,v.stage,v.route.design,v.time,v.hp);
            Require(check.Settle(v),"qa route");
            check.Fit(true);check.Research(db);
        }
        var sortie=new Voyage(db,new Logbook{rank=1,craft=0},false,false,102);
        var ace=new PilotDriver{assault=true};
        float arrival=0;
        while(sortie.time<300&&(sortie.stage==Stage.Orbit||sortie.stage==Stage.Berth||sortie.stage==Stage.Fork)){
            var input=ace.Pilot(sortie);
            if(sortie.stage==Stage.Fork){
                if(sortie.clock<1.05f)input=default;
                if(sortie.clock<2.38f)input.Use=false;
            }
            if(sortie.Admiral!=null&&arrival==0)arrival=sortie.time;
            sortie.Step(input,1f/60);
            if(sortie.route.Final&&sortie.route.earned)break;
        }
        Console.WriteLine("Flight A demo {0} hull {1:F1} boss {2:F1}s salvos {3} finale {4} skills {5}",sortie.stage,sortie.hp,sortie.time-arrival,sortie.secondSalvos,sortie.lastSalvos,sortie.activations);
        Require(sortie.hp>0&&sortie.route.Final&&sortie.route.earned&&sortie.secondSalvos>=3&&sortie.lastSalvos>=1&&sortie.time-arrival>10,"A bypassed boss attacks or failed to exit");
        bool full=Environment.GetEnvironmentVariable("ORIGIN_MATRIX")=="1";
        for(int difficulty=full?0:1;difficulty<=(full?2:1);difficulty++)for(int mode=full?1:0;mode<=(full?2:0);mode++){
        int runs=0,win=0,repair=0;
        for(int c=0;c<11;c++)for(int design=0;design<3;design++){
            int seed=100+design;
            while(true){
                var route=new Passage(seed);
                var next=route.layers[1].Find(n=>n.id=="belt").next;
                if(route.design==design&&(mode==0||next.Exists(n=>n.id=="dock")&&next.Exists(n=>n.id=="array")))break;
                seed++;
            }
            var g=new Voyage(db,new Logbook{craft=c,rank=difficulty},false,false,seed);
            var pilot=new PilotDriver{assault=mode!=2};
            int count=0;bool ability=false;
            while(g.time<360&&g.stage!=Stage.Lost&&g.stage!=Stage.Approach){
                var before=g.stage;
                g.Step(pilot.Pilot(g),1f/60);
                if(g.active>0)ability=true;
                if(before==Stage.Fork&&g.stage==Stage.Orbit)count+=g.route.current.patrol.Length;
                if(before==Stage.Orbit&&g.stage!=Stage.Orbit&&g.stage!=Stage.Lost)Require(g.route.rewards.Count==g.leg,"reward");
            }
            runs++;
            if(g.repair)repair++;
            if(mode==1)Require(!g.repair,"unexpected repair");
            if(mode==2&&g.leg>2)Require(g.repair,"repair was skipped");
            Console.WriteLine("Fleet {0} vs {1}: {2} {3:F1}s, HP {4:F0}, phase II {5}, finale {6}",g.hull.id,design,g.stage,g.time,g.hp,g.secondSalvos,g.lastSalvos);
            Require(g.stage==Stage.Approach||g.stage==Stage.Lost,"stalled flight "+g.hull.id);
            if(g.stage==Stage.Approach){
                Require(ability&&g.activations>0,"missing H ability");
                Require(g.kills==count&&g.Readings==2&&g.route.Total==g.leg&&g.secondSalvos>=2&&g.lastSalvos>=1,"skipped patrol or phase");
                win++;
            }
        }
        Console.WriteLine("Fleet wins {0}/{1} rank {2} mode {3} repairs {4}",win,runs,difficulty,mode,repair);
        }
        for(int rank=0;rank<3;rank++)for(int branch=0;branch<2;branch++){
            int retry=0;
            var log=new Logbook{opened=true,rank=rank};
            for(int leg=0;leg<4;leg++){
                var game=new Voyage(db,log,branch==1,leg==3&&branch==1,leg*13+branch+retry*27);
                Require(game.risk==(branch==1&&leg<3),"contract not available on last leg");
                var bot=new PilotDriver{assault=branch==1};
                bool fork=false,doubleRush=false,echo=false;
                while(game.time<480&&game.stage!=Stage.Lost&&!game.paid){
                    var orders=bot.Pilot(game);
                    game.Step(orders,1f/60);
                    fork|=game.stage==Stage.Fork;
                    doubleRush|=game.Boss!=null&&game.Boss.rushing>0;
                    echo|=game.Boss!=null&&game.Boss.echo>0;
                }
                total++;
                if(game.stage==Stage.Lost&&game.Admiral!=null)Console.WriteLine("Lost to {0} HP left {1:F1} phase {2}",game.route.BossName,game.Admiral.hp,game.secondSalvos);
                Console.WriteLine("Route {0}/{1} step {2} {3} {4} t={5:F1}s shield={6:F0} armor={7:F0} hull={8:F0} pos={9:F1},{10:F1}",rank,branch,leg,game.stage,game.Objective,game.time,game.shield,game.armor,game.hp,game.pos.x,game.pos.y);
                if(!game.paid){Require(game.stage==Stage.Lost&&retry++<3&&!log.Settle(game),"stalled campaign");leg--;continue;}
                Require(fork&&(leg!=1||doubleRush)&&(leg!=2||echo),"missing pattern");
                Require(log.Settle(game)&&!log.Settle(game),"settlement");
                if(leg<3){
                    Require(log.Research(db)&&!log.Research(db),"research");
                    Require(log.Fit(branch==1),"upgrade");
                    Require(log.Valid,"invalid log");
                }else Require(log.endings==branch+1,"ending");
                log=JsonConvert.DeserializeObject<Logbook>(JsonConvert.SerializeObject(log));
                retry=0;passed++;
            }
        }
        Console.WriteLine("Campaign sorties {0}/{1}",passed,total);
    }
}
