#if SLICE_QA
using UnityEngine;
using System.IO;
using OriginOrbit;
using System.Collections.Generic;

// Enabled only in a separate automated player. No state injections, wallet writes or time scaling.
[DefaultExecutionOrder(-100)]
public class SliceCheck:MonoBehaviour
{
    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    static void Attach(){AudioListener.volume=0;Application.runInBackground=true;Directory.CreateDirectory(Dir);VoyageFilm.Open();new GameObject("QA").AddComponent<SliceCheck>();}
    readonly HashSet<string> frames=new HashSet<string>();
    static string Dir=>Path.GetFullPath(Path.Combine(Application.dataPath,"../../../../playtest/unity-check"));
    static void Note(string text)=>File.AppendAllText(Path.Combine(Dir,"cycle.txt"),text+"\n");
    void Snap(string name,Voyage g){
        if(VoyageFilm.Active)return;
        if(!frames.Add(name))return;
        Note($"{name} {g.time:F1}s kills={g.kills} hull={g.hp} armor={g.armor} drones={g.Drones} sale={g.Earnings}");
        pending=name;
    }
    public void Proof(string name,Voyage state){Snap(name,state);}
    static string pending;
    public static void Capture(){
        if(pending==null)return;
        var image=new Texture2D(Screen.width,Screen.height,TextureFormat.RGB24,false);
        image.ReadPixels(new Rect(0,0,Screen.width,Screen.height),0,0);
        image.Apply();
        File.WriteAllBytes(Path.Combine(Dir,pending+"-view.png"),image.EncodeToPNG());
        Destroy(image);
        pending=null;
    }
    public bool assault;
    public Orders Pilot(Voyage g){
        var k=new Orders();
        if(g.clock>.26f)Snap(g.stage.ToString(),g);
        if(g.stage==Stage.Settled||g.stage==Stage.Lost||g.time>480){
            if(g.clock>1){Note("finished "+g.stage);Application.Quit(g.paid?0:2);}
            return k;
        }
        if(g.stage==Stage.Fork){if(g.clock>.6f){var r=g.route;int pick=r.current.next.FindIndex(n=>n.id=="belt"||n.id=="rack"||n.id=="elite"||n.id=="wreck"||n.id=="array"&&assault||n.id=="dock"&&!assault||n.gift=="유도 미사일");k.Use=r.selected==Mathf.Max(pick,0);k.Beacon=!k.Use;}return k;}
        if(g.stage==Stage.Survey){
            Vector2 offset=g.Signal-g.pos;
            k.Move=offset.magnitude>1.7f?offset.normalized:Vector2.zero;
            k.Brake=offset.magnitude<2.4f;k.Aim=Vector2.right;k.Hold=true;k.Use=g.CanJump;
            return k;
        }
        if(g.stage==Stage.Approach){k.Move.x=g.pos.x<-.1f?1:0;k.Brake=g.height<22;return k;}
        if(g.stage==Stage.Ascent){k.Move=new Vector2(g.clock>4&&g.clock<5.3f?1:0,1);return k;}
        if(!g.Flying&&g.stage!=Stage.Shore){k.Use=g.clock>.9f;return k;}
        if(g.stage==Stage.Shore){
            bool watch=!g.started||g.Fighting&&(g.phase==1||g.phase==3&&g.foes.Count<=2);
            k.Zoom=g.detail!=watch;
        }
        if(g.foes.Count>0){
            Voyage.Target best=null;
            foreach(var t in g.foes)if(best==null||(t.p-g.pos).sqrMagnitude<(best.p-g.pos).sqrMagnitude)best=t;
            var d=best.p-g.pos;
            k.Aim=d;k.Fire=true;k.Bash=d.magnitude<2.7f;
            if(g.Ground){
                k.Pair=g.cdPair<=0;k.Beacon=g.cdBeacon<=0;k.Swarm=g.charge>=100&&g.Boss!=null;
                if(g.phase==2&&g.foes.Count<11)Snap("Fight",g);
                if(g.Boss!=null) Snap("Boss",g);
                if(g.swarm>0&&g.swarm<6)Snap("Swarm",g);
                if(g.Boss!=null&&g.Boss.open>0)Snap("Exposed",g);
                var radial=(g.pos-g.arena);
                k.Move=new Vector2(radial.y,-radial.x).normalized*.78f+radial.normalized*(3-radial.magnitude);
            }else {
                k.Bash=g.story&&g.lance<=0&&d.magnitude<11;
                if(!g.story){k.Move=new Vector2(0,Mathf.Sin(g.time*2)*.64f);k.Brake=Mathf.Abs(g.pos.y)>3;}
                else{
                    Vector2 offset=best.p-g.pos;
                    k.Skill=g.cdActive<=0&&offset.magnitude<(g.craft==0?6.4f:10)&&(!best.admiral||best.tell<=0||g.craft!=0);
                    foreach(var shot in g.shots)if(shot.hostile&&g.Close(shot.p,2)&&Vector2.Dot(shot.v,g.pos-shot.p)>0){
                        if(g.cdGuard<=0&&Vector2.Dot(g.facing,-shot.v.normalized)>.55f)k.Guard=true;
                        else if(g.cdSlide<=0&&!best.admiral)k.Slip=g.pos.y>0?-1:1;
                        break;
                    }
                    k.Aim=offset+Vector2.ClampMagnitude(new Vector2(offset.y,-offset.x)*.055f,.5f)*(best.admiral?0:best.kind==1?-1:1);
                    float range=g.craft==6?9:g.craft==3||g.craft==7?4.3f:6;
                    var goalV=offset.normalized*(offset.magnitude-range)*2+new Vector2(0,4*Mathf.Cos(g.clock*1.4f)-g.pos.y);
                    if(best.admiral){
                        var r=g.route;
                        float a=g.clock*.74f+2;
                        if(r.design==2&&best.tell>0)a=g.aperture;
                        if(r.design==0&&best.tell>0){a=g.aperture+1.44f;range=6.3f;}
                        if(r.design==1&&best.tell>0)range=g.Inner(best)?8.8f:4.8f;
                        var spot=best.p+Voyage.Axis(a)*range;
                        spot.y=Mathf.Clamp(spot.y,-5.9f,5.9f);
                        goalV=(spot-g.pos)*2.8f;
                        k.Burst=best.tell>0&&best.tell<.58f&&g.Danger(best,g.pos)&&goalV.magnitude>5;
                    }
                    if(g.craft==0&&best.admiral&&best.tell<=0&&offset.magnitude<6.6f&&g.cdDash<=0){goalV=(offset.normalized+new Vector2(offset.y,-offset.x).normalized*.86f)*16;k.Burst=true;}
                    if(g.craft==0&&!best.admiral&&offset.magnitude<5.5f&&g.cdDash<=0){goalV=offset.normalized*30;k.Burst=true;}
                    k.Move=Vector2.ClampMagnitude((goalV-g.speed)*.62f,1);
                    if(g.craft==2&&g.clock%.92f<.05f)k.Fire=false;
                }
            }
        }else{
            Vector2 goal=g.Ground&&g.minerals==0?g.ore:g.Goal;
            var d=goal-g.pos;
            k.Aim=d;
            if(g.Flying){k.Move=(d*2-g.speed).normalized;k.Use=d.magnitude<2.4f;
                if(g.Travelling&&d.x>3){
                    k.Move=new Vector2(1,Mathf.Clamp(d.y*1.6f-g.speed.y,-1,1));
                    k.Aim=new Vector2(1,d.y*.12f);
                    k.Fire=g.field.Exists(rock=>rock.p.x>g.pos.x&&rock.p.x<g.pos.x+9&&Mathf.Abs(rock.p.y-g.pos.y)<1.8f);
                    k.Burst=d.x>16&&g.cdDash<=0&&Mathf.Abs(d.y)<2;
                }}
            else if(!g.Fighting){
                if(d.magnitude>(goal==g.ship?2.75f:1.65f)){
                    k.Move=d.normalized;
                    foreach(var r in g.rocks)if(g.Close(r,1.4f)&&Vector2.Dot(r-g.pos,d)>0)k.Move=new Vector2(-k.Move.y,k.Move.x);
                }else{k.Use=true;k.Hold=true;}
                if(g.sample)Snap("Sample",g);
                if(g.analyzed)Snap("Analyzed",g);
            }
        }
        return k;
    }
}
#endif
