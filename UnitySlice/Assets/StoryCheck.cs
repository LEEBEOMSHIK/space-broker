#if SLICE_QA
using UnityEngine;
using System.Collections.Generic;
namespace OriginOrbit
{
    public sealed partial class BrokerGame
    {
        readonly HashSet<string> screens=new HashSet<string>();
        int tickCount;
        bool adjusted;
        void CampaignPilot(SliceCheck driver){
            string current=page==Page.Live?g.stage.ToString():page.ToString();
            string mark=current+"-"+book.serial;
            if(page==Page.Live&&g.stage==Stage.Orbit&&g.Admiral!=null&&g.Admiral.tell>.1f&&g.warning>.44f)mark="Flagship-"+g.route.design+"-"+(g.Admiral.hp>g.Admiral.max*.5f?1:2);
            if(page==Page.Live&&g.stage==Stage.Fork&&g.leg==3)mark="Midroute-"+book.serial;
            if(page==Page.Live&&g.stage==Stage.Orbit&&g.foes.Count>=3&&g.shots.Count>=3)mark="Salvo-"+book.serial;
            if(page==Page.Live&&g.stage==Stage.Orbit&&g.leg==1&&g.Travelling&&g.scroll>12)mark="Transit-"+book.serial;
            if(page==Page.Live&&g.stage==Stage.Survey)mark="Survey-"+g.measure;
            if(page==Page.Live&&g.stage==Stage.Shore){
                if(g.Boss!=null&&g.Boss.tell>.25f&&g.Boss.tell<.84f)mark="Pattern-"+g.mission;
                else if(g.Boss!=null)mark="Crown-"+g.mission;
                else if(g.Fighting)mark="Wave-"+g.mission;
                else if(g.analyzed)mark="Shop-"+g.mission;
            }
            if(page==Page.Epilogue||page==Page.Prologue)mark+="-"+leaf;
            if(screens.Add(mark)){
                Debug.Log("STORY "+mark+" funds="+book.funds+" seals="+book.endings+" hp="+g.hp+" armor="+g.armor);
                if(mark.StartsWith("Flagship")||page==Page.Contract||book.serial==0||page==Page.Epilogue||current=="Survey"||current=="Offer"||mark.StartsWith("Pattern")||mark.StartsWith("Station")||mark.StartsWith("Wave")||mark.StartsWith("Crown"))
                    driver.Proof("story-"+mark,g);
                return;
            }
            if(++tickCount>35000||g.stage==Stage.Lost||g.time>480){Debug.LogError("STORY stalled "+mark);Application.Quit(5);return;}
            if(page!=Page.Live){
                if(page==Page.Station){
                    var loaded=Restore(JsonUtility.ToJson(book));
                    if(loaded==null||JsonUtility.ToJson(loaded)!=JsonUtility.ToJson(book)){Debug.LogError("Save mismatch");Application.Quit(6);return;}
                    book=loaded;
                    if(book.endings==3){Debug.Log("STORY COMPLETE "+book.serial);Application.Quit(book.serial==5?0:4);return;}
                    if(book.ore>=3&&book.rail<3){Choose(Key.First);return;}
                }
                if(page==Page.Contract&&book.charts==2&&!risk){Choose(Key.First);return;}
                if(page==Page.Difficulty&&!adjusted){adjusted=true;Choose(Key.Left);return;}
                Choose(Key.Accept);return;
            }
            if(g.stage==Stage.Settled){Finish();return;}
            driver.assault=book.charts%2==1;
            // Exercise every 60 Hz tick and every decision. Only draw one frame per eighteen ticks.
            for(int j=0;j<18;j++){
                var before=g.stage;
                Advance(driver.Pilot(g),1f/60f);
                if(before!=g.stage)break;
            }
        }
    }
}
#endif
