#if SLICE_QA
using UnityEngine;
namespace OriginOrbit
{
    // Operate the ordinary menus, including visiting Earth as the very first ending.
    public sealed partial class BrokerGame
    {
        string screen;
        int shown;
        bool complete;
        readonly bool fleetFilm=System.Environment.GetEnvironmentVariable("ORIGIN_ORBIT_FILM")=="1";
        float aftermath;
        void EarthPilot(SliceCheck pilot){
            string key=page==Page.Live?g.stage.ToString():page+"."+leaf;
            if(screen!=key){screen=key;shown=0;Debug.Log("EARTH "+screen+" / "+book.serial);}
            shown++;
            VoyageFilm.SetTick(0);
            if(fleetFilm&&page!=Page.Live){
                if(page==Page.Hangar){
                    if(shown==36||shown==68)Choose(Key.Left);
                    if(shown==168)Choose(Key.Accept);
                }else if(shown>=(page==Page.Contract?92:8))Choose(Key.Accept);
                return;
            }
            if(page!=Page.Live){
                switch(page){
                    case Page.Title: if(shown>=91)Choose(Key.Accept);break;
                    case Page.Prologue: if(shown>=145)Choose(Key.Accept);break;
                    case Page.Difficulty:
                        if(shown==42)Choose(Key.Left);
                        if(shown==103)Choose(Key.Accept);
                        break;
                    case Page.Station:
                        if(shown==74&&book.charts>book.research)Choose(Key.Accept);
                        if(shown==147&&book.ore>=3)Choose(book.charts==2?Key.Second:Key.First);
                        if(shown==(book.charts==0?108:224))Choose(Key.Accept);
                        break;
                    case Page.Hangar: if(shown==98)Choose(Key.Accept);break;
                    case Page.Contract:
                        if(book.charts==3&&shown==84)Choose(Key.Right);
                        if(shown==(book.charts==3?206:152))Choose(Key.Accept);
                        break;
                    case Page.Epilogue:
                        if(shown>=150){
                            if(leaf<2)Choose(Key.Accept);
                            else complete=true;
                        }
                        break;
                }
                return;
            }
            if(g.stage==Stage.Settled){
                if(shown>=113)Finish();
                return;
            }
            pilot.assault=fleetFilm||g.mission==1||g.Arrival;
            for(int i=0;i<2;i++){
                var k=VoyageFilm.Input(pilot,g,i);
                if(g.stage==Stage.Fork){
                    if(g.clock<(fleetFilm?1.05f:3.65f))k=default;
                    if(fleetFilm&&g.clock<2.38f)k.Use=false;
                }
                if(fleetFilm&&g.stage==Stage.Orbit&&g.route.Final&&g.route.earned){
                    k=new Orders{Brake=true};aftermath+=1f/60;
                    if(aftermath>=2.5f)complete=true;
                }
                Advance(k,1f/60);
            }
        }
        void WriteEarth(){
            int view=page==Page.Live?(int)g.stage:32+(int)page;
            int meta=view|(g.mission<<8)|(leaf<<10)|(book.charts<<12)|(book.research<<14)|
                (book.endings<<16)|(g.Arrival?1<<18:0)|(g.measure<<19)|(g.leg<<26)|(book.rail<<22)|(book.plating<<24);
            bool fault=g.stage==Stage.Lost||g.time>=480||shown>4800;
            if(fleetFilm){
                int detail=(g.Admiral==null?0:g.Admiral.hp>g.Admiral.max*.5f?1:g.Admiral.hp>g.Admiral.max*.25f?2:3);
                meta=view|(g.craft<<8)|(detail<<12)|(g.route.design<<14)|(g.route.earned?1<<16:0)|(g.FinalForm?1<<17:0)|(g.Travelling?1<<18:0)|(g.leg<<26);
                if(complete)Debug.Log("FLIGHT "+g.hull.id+" rank "+g.rank+" legs "+g.leg+" skills "+g.activations+" parries "+g.parries+" hull "+g.hp);
                VoyageFilm.Write(g,meta,complete||fault,complete&&g.craft==0&&g.route.Final&&g.route.earned&&g.lastSalvos>0&&g.activations>0);
            }else VoyageFilm.Write(g,meta,complete||fault,complete&&book.endings==2&&book.serial==4);
        }
    }
}
#endif
