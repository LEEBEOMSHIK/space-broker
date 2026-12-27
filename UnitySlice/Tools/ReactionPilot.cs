using System;
using OriginOrbit;
using UnityEngine;

// Offline input filter. Reads the live game but can only change the controls passed to Step.
// The first sighting, projectile groups and boss tells use independent streams. Matched
// routes share the first n decisions even when a ship takes longer to finish a fight.
sealed class ReactionPilot {
    readonly int seed;
    readonly bool lapses;
    System.Random threats,fields;
    int leg=-1,tick,seenAt,defendAt,quietUntil,turnAt;
    bool inTell,late;
    Vector2 lastMove;
    public int warnings,lateWarnings,impacts,lateImpacts,groups,missedGroups,delayTicks,decisions;
    public ReactionPilot(int routeSeed,bool lapses){
        seed=routeSeed;
        this.lapses=lapses;
    }
    int Delay(System.Random stream){
        int ticks=stream.Next(12,21);
        decisions++;
        delayTicks+=ticks;
        return ticks;
    }
    bool Lapse(System.Random stream){
        // Consume the same draw in the delay-only control.
        return stream.Next(10)==0&&lapses;
    }
    public Orders Filter(Voyage g,Voyage.Target boss,Orders k){
        if(g.stage!=Stage.Orbit||g.foes.Count==0)return k;
        if(g.leg!=leg){
            leg=g.leg;
            int key=unchecked(seed*65537+leg*7919);
            threats=new System.Random(key);
            fields=new System.Random(key^0x516B7C);
            tick=0;seenAt=Delay(threats);quietUntil=0;defendAt=int.MaxValue;
            inTell=false;lastMove=Vector2.zero;
        }
        bool cue=boss!=null&&boss.tell>0;
        if(cue&&!inTell){
            int delay=Delay(fields);
            late=Lapse(fields);
            turnAt=tick+(late?Math.Max(delay,(int)Math.Ceiling(boss.tell*60)-12):delay);
        }
        inTell=cue;
        // Treat a fan of bullets as one threat, rather than rerolling per frame or per pellet.
        bool incoming=false;
        foreach(var shot in g.shots){
            if(shot.hostile&&g.Close(shot.p,4)&&Vector2.Dot(shot.v,g.pos-shot.p)>0){
                incoming=true;break;
            }
        }
        if(incoming){
            if(tick>=quietUntil){
                groups++;
                defendAt=tick+Delay(threats);
                if(Lapse(threats)){missedGroups++;defendAt=int.MaxValue;}
            }
            quietUntil=tick+6;
        }
        if(tick<seenAt)k=default; // coast until the patrol comes into focus
        if(tick<defendAt){k.Guard=false;k.Slip=0;}
        if(cue&&tick<turnAt){
            // Keep the last steering input briefly, then coast if the cue was missed.
            k.Move=late&&boss.tell<(g.route.design==2?2.55f:1.42f)-.33f?Vector2.zero:lastMove;
            k.Burst=false;
        }
        lastMove=k.Move;tick++;
        return k;
    }
    public void Observe(bool volleyResolved,bool fieldDamage){
        if(!volleyResolved)return; // exclude interrupted warnings on death or kill
        warnings++;
        if(late)lateWarnings++;
        if(fieldDamage){impacts++;if(late)lateImpacts++;}
    }
}
