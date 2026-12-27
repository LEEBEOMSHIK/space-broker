using UnityEngine;
using static UnityEngine.Mathf;

namespace OriginOrbit
{
    public sealed partial class Voyage
    {
        public static byte[] masks;
        public static readonly string[] Skills={"시차 가속","광역 교란","고속 급탄","중력 견인","특이점","쌍익 가속","초점 수렴","과밀 파동","겹돛 전개","홍련 종결","오색 추적"};
        public static readonly string[] Effects={"재돌진 · 새 표식 위력 두 배","조준 차단 · 포착 범위 확대","연사 간격 단축","함선 견인 · 파편 인양","붕괴 구체의 폭발 반경 확대","교차 명중 가속 보너스","장거리 피해 +50%","20방향 방사","보조 광선 두 줄","세 번째 탄 강화","광편 다섯 개 · 추적 강화"};
        public float active,cdActive,guard,cdGuard,cdSlide,slide,missileReload;
        public int misses,activations,parries;
        public bool MissileManual;
        Vector2 previousPos;
        public bool HullContact(Vector2 p,float r=0){
            Vector2 delta=p-pos;
            if(delta.sqrMagnitude>(r+1.9f)*(r+1.9f))return false;
            float x=64-40*Vector2.Dot(delta,Side(facing));
            float y=64-40*Vector2.Dot(delta,facing);
            int offset=(craft+(FinalForm?11:0))*16384;
            float radius=r*40;
            int last=Min(127,FloorToInt(y+radius));
            for(int j=Max(0,FloorToInt(y-radius));j<=last;j++){
                float h=Max(0,Abs(y-j-.5f)-.5f);
                float w=Sqrt(Max(0,radius*radius-h*h));
                int stop=Min(127,FloorToInt(x+w));
                for(int i=Max(0,FloorToInt(x-w));i<=stop;i++)
                    if(masks[offset+128*j+i]!=0)return true;
            }
            return false;
        }
        bool SweptContact(Vector2 end,Vector2 step,float radius){
            Vector2 rel=step-(pos-previousPos);
            if((end-pos).magnitude>1.9f+radius+rel.magnitude)return false;
            int n=Max(1,CeilToInt(rel.magnitude/(radius+.015f)));
            for(int i=0;i<=n;i++)if(HullContact(end-rel*(i/(float)n),radius))return true;
            return false;
        }
        void Maneuver(Orders k,float dt){
            active-=dt;cdActive-=dt;guard-=dt;cdGuard-=dt;cdSlide-=dt;slide-=dt;missileReload-=dt;
            if(k.Manual)MissileManual=!MissileManual;
            if(k.Skill&&cdActive<=0&&foes.Count>0){
                active=hull.active;cdActive=hull.cycle;activations++;
                Sound?.Invoke(35);Fx(pos,pos+facing,13,craft);
                if(craft==0){cdDash=0;dashStart=pos;dash=.21f;speed=(k.Move.sqrMagnitude>.01f?k.Move.normalized:facing)*21;cdDash=1.65f;}
                if(craft==1){
                    resonance=2.2f;
                    foreach(var t in foes)if(!t.admiral&&t.kind!=2){t.tell=0;t.timer=Max(t.timer,2.2f);}
                }
            }
            if(k.Guard&&cdGuard<=0){
                guard=.27f;cdGuard=craft==9?.9f:1.35f;dashStart=pos;Sound?.Invoke(33);
            }
            if(k.Slip!=0&&cdSlide<=0&&dash<=0){
                dashStart=pos;slide=dash=.155f;speed=Side(facing)*k.Slip*20;
                cdSlide=1.32f;Sound?.Invoke(5);
            }
            if(craft==3&&active>0){
                foreach(var t in foes)if(!t.flagship&&!t.admiral&&Close(t.p,9)&&!Close(t.p,2))
                    t.p=Vector2.MoveTowards(t.p,pos,dt*4.6f);
                for(int i=field.Count-1;i>=0;i--)if(Close(field[i].p,7)){
                    field[i].p=Vector2.MoveTowards(field[i].p,pos,dt*6);
                    if(Close(field[i].p,1.44f))Break(i,true);
                }
            }
        }
        void Salvo(Orders k,Target main){
            if(!missiles||missileReload>0||main==null||MissileManual&&!k.Missile)return;
            Target lockOn=main;
            if(k.Missile){
                float best=9;lockOn=null;
                foreach(var t in foes){
                    float dist=(t.p-pos-k.Aim).sqrMagnitude;
                    if(dist<best){lockOn=t;best=dist;}
                }
                if(lockOn==null)return;
            }
            missileReload=3.7f;
            for(int i=-1;i<=1;i+=2)Bolt(pos,Side(facing)*i*15+facing*8,4.1f,12,lockOn);
            Sound?.Invoke(30);
        }
        void FieldHit(float damage){
            // A marked field must be vacated. Neither a slide nor a frontal block cancels it.
            float oldDash=dash;dash=0;hit=0;Hurt(damage,HitSource.Field);dash=oldDash;
        }
    }
}
