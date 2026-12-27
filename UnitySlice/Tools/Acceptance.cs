using System;
using System.IO;
using OriginOrbit;
using UnityEngine;
using Newtonsoft.Json;
class Acceptance
{
    static void Check(bool b,string msg){if(!b)throw new Exception(msg);}
    static void Main(string[] args){
        Voyage.masks=File.ReadAllBytes("Assets/Resources/hullMasks.bytes");
        Check(Voyage.masks.Length==22*128*128,"Hull data missing");
        ClothAcceptance.Run();
        var db=OrbitCatalog.Validate(JsonConvert.DeserializeObject<OrbitCatalog>(File.ReadAllText("Assets/Resources/OrbitCatalog.json")));
        Voyage.VerifyFlightBonuses(db);
        if(args.Length==4){FleetBalance.Run(db,args[0],int.Parse(args[1]),int.Parse(args[2]),args[3]);return;}
        foreach(int rate in new[]{30,60,90,120}){
            var g=new Voyage(db);var bot=new PilotDriver();
            int shots=0,swings=0,contacts=0;
            bool zoomIn=false,zoomOut=false,seenRecoil=false,seenFragment=false;
            g.Sound=id=>{
                if(id==14)shots++;
                if(id==15)swings++;
                if(id==16)contacts++;
            };
            float dt=1f/rate;
            bool upper=false,braking=false,raised=false,hover=false;
            bool sawBoss=false,usedDrones=false,cancel=false;
            for(int n=0;n<200*rate&&!g.paid;n++){
                var k=bot.Pilot(g);
                if(g.stage==Stage.Approach){
                    upper|=g.height>120000;
                    braking|=g.height<20&&k.Brake&&g.descent<4;
                }
                if(g.stage==Stage.Ascent){
                    if(!hover){
                        for(int j=0;j<rate*4;j++)g.Step(new Orders(),dt);
                        Check(g.stage==Stage.Ascent&&g.height==0,"ascent without thrust");
                        hover=true;
                    }
                    raised|=g.height>125000&&k.Move.y>0;
                }
                if(g.stage==Stage.Offer&&!cancel){
                    g.Step(new Orders{Back=true},dt);
                    Check(g.stage==Stage.Shore&&!g.sold,"cancel");
                    cancel=true;continue;
                }
                if(g.stage==Stage.Orbit&&g.foes.Count>0)k.Use=true;
                g.Step(k,dt);
                if(g.stage==Stage.Shore){
                    zoomIn|=g.inspect>.97f;
                    zoomOut|=zoomIn&&g.inspect<.03f;
                    seenRecoil|=g.foes.Exists(t=>t.stagger>0);
                    seenFragment|=g.effects.Exists(f=>f.type==5&&f.life>0);
                    Check(contacts<=swings,"impact before swing");
                }
                sawBoss|=g.Boss!=null;usedDrones|=g.Drones>0;
                Check(!g.sold||g.analyzed&&g.sample&&g.secured&&g.cleared,"premature sale");
                if(g.stage==Stage.Lost)break;
            }
            Console.WriteLine($"{rate} Hz {g.stage} x={g.pos.x} y={g.pos.y} kills={g.kills} shield={g.shield} armor={g.armor} wallet +{g.Earnings}");
            Console.WriteLine($"Mora reports {shots}, swings {swings}, connected {contacts}");
            Check(zoomIn&&zoomOut&&seenRecoil&&seenFragment&&shots>0&&contacts>0,"missing feedback");
            Check(upper&&braking&&hover&&raised,"missing flight phase");
            Check(sawBoss&&usedDrones&&cancel&&g.paid&&g.sold&&g.minerals==3&&g.Earnings==119&&g.kills==33,"incomplete voyage");
            g.Step(new Orders{Use=true},dt);
            Check(g.stage==Stage.Settled,"settlement not terminal");
        }
        CampaignTests.Run(db);
        var loss=new Voyage(db);
        loss.Step(new Orders{Use=true},.016f);
        for(int n=0;n<7200&&loss.stage!=Stage.Lost;n++)loss.Step(new Orders(),1f/60);
        Check(loss.stage==Stage.Lost&&!loss.paid,"idle loss");
        Console.WriteLine("Idle loss, sale cancellation and full voyages passed");
    }
}
