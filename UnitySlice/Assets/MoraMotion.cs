using UnityEngine;
using static UnityEngine.Mathf;

namespace OriginOrbit
{
    public sealed partial class Shore
    {
        readonly float[] capture=new float[38*18];
        float[] pose=new float[18];
        public Vector2 muzzlePixel {get;private set;}
        public Vector2 toolPixel {get;private set;}
        static readonly int Bend=Shader.PropertyToID("_Bend"), Pivot=Shader.PropertyToID("_Pivot");
        void Sample(float phase){
            float f=Repeat(phase,1)*38;
            int first=FloorToInt(f)%38,second=(first+1)%38;
            for(int i=0;i<18;i++)pose[i]=Lerp(capture[18*first+i],capture[18*second+i],f-Floor(f));
        }
        Vector2 Pixel(Vector3 p){
            var v=eye.WorldToScreenPoint(p);
            return new Vector2(v.x,UnityEngine.Screen.height-v.y);
        }
        // Solve in world coordinates. The elbow and knee have independent poles.
        // Skin both sides of the joint in the same buffer, including the occlusion pass.
        Vector3 Chain(bool leg,Vector3 start,Vector3 target,Vector3 pole,Quaternion baseQ){
            float a=leg?.407f:.327f,b=leg?.405f:.322f;
            var axis=(target-start).normalized;
            float dist=Clamp(Vector3.Distance(start,target),.12f,a+b-.001f);
            var span=Vector3.ProjectOnPlane(pole,axis).normalized;
            float along=(a*a-b*b+dist*dist)/(2*dist);
            var joint=start+axis*along+span*Sqrt(Max(0,a*a-along*along));
            var tip=start+axis*dist;
            var upper=Quaternion.FromToRotation(Vector3.down,joint-start)*baseQ;
            var lower=Quaternion.FromToRotation(Vector3.down,tip-joint)*baseQ;
            var delta=Quaternion.Inverse(upper)*lower;
            props.SetFloat(Pivot,a);
            props.SetVector(Bend,new Vector4(delta.x,delta.y,delta.z,delta.w));
            Part(leg?"bot.leg":"bot.sleeve",start,upper);
            props.SetFloat(Pivot,0);
            Part(leg?"kneeHub":"elbowHub",joint,Quaternion.Slerp(upper,lower,.5f)*Quaternion.Euler(0,90,0));
            return tip;
        }
        sealed class AttackTake
        {
            readonly float[] keys;
            readonly int width;
            public readonly float[] sample;
            public AttackTake(string name,int frames,int channels){
                width=channels;keys=new float[frames*channels];sample=new float[channels];
                var bytes=Resources.Load<TextAsset>(name).bytes;
                if(bytes.Length!=keys.Length*4)throw new System.IO.InvalidDataException(name);
                System.Buffer.BlockCopy(bytes,0,keys,0,bytes.Length);
            }
            public float[] At(float frame,float weight){
                int left=Min(FloorToInt(frame),keys.Length/width-2);
                for(int j=0;j<width;j++)
                    sample[j]=(Lerp(keys[width*left+j],keys[width*(left+1)+j],frame-left)-keys[j])*weight;
                return sample;
            }
        }
        readonly AttackTake thrustTake=new AttackTake("moraThrust",81,23);
        readonly AttackTake gunTake=new AttackTake("moraDischarge",23,17);
        void Mora(Voyage g){
            Sample(g.gait);
            float run=g.walk,aim=g.aimWeight;
            float angle=-Atan2(g.facing.y,g.facing.x)*Rad2Deg;
            float travel=-Atan2(g.travel.y,g.travel.x)*Rad2Deg;
            float diff=DeltaAngle(angle,travel);
            // Sidestep or retreat with knees still facing the target.
            float yaw=Sin(diff*Deg2Rad)*38*run;
            var facing=Quaternion.Euler(0,angle,0);

            var forward=facing*Vector3.right;
            var right=facing*Vector3.forward;
            var move=At(g.travel);
            // Recorded prop extension peaks on sample 27. Mirror onto the left socket.
            float age=g.bashAge;
            float frame=age<.115f?27*age/.115f:age<.23f?27+9*(age-.115f)/.115f:36+44*Clamp01((age-.23f)/.38f);
            float torso=1-Ease(.19f,.58f,age);
            var l=thrustTake.At(frame,torso);
            // The actor's long arm becomes the right gun hand. Remove end drift for repeat fire.
            float shot=g.shotAge;
            var r=gunTake.At(shot<.055f?7*shot/.055f:7+15*Clamp01((shot-.055f)/.135f),1-Ease(.106f,.19f,shot));
            float kick=Clamp01(r[10]*7.05f);
            float cut=Clamp01(l[7]*2.45f);
            float brace=Ease(0,.105f,age)*(1-Ease(.235f,.53f,age));
            var pelvis=Quaternion.Euler(0,angle+yaw+pose[2]*Rad2Deg*run+l[0]*21f,0);
            aim=Max(aim,1-Ease(.08f,.31f,shot));
            float work=Ease(0,.12f,g.work)*(1-Ease(.87f,1,g.work));
            float flinch=Ease(0,.04f,g.blockTime)*(1-Ease(.04f,.31f,g.blockTime));
            float lift=pose[0]*run+.008f*Sin(g.time*3.3f)*(1-run);
            var basePos=At(g.pos)+Vector3.up*(-.024f+lift+l[6]*1.35f+r[4]-.063f*g.halt-.14f*work-.048f*flinch);
            var hips=basePos+Vector3.up*.905f+forward*(l[4]*.41f)+right*(l[5]*.22f);
            float lean=Clamp(pose[1]*Rad2Deg,6,20)*run;
            var tilt=Quaternion.AngleAxis(-lean,Vector3.Cross(move,Vector3.up));
            var body=tilt*facing*Quaternion.Euler(
                pose[4]*Rad2Deg*run-l[3]*32-r[1]*35,
                yaw*.28f+pose[3]*Rad2Deg*run*.72f+l[1]*29-r[0]*46+aim*9,
                -l[2]*57-r[2]*18-21*work+9*flinch+7*g.halt);
            var root=hips-body*Vector3.up*.905f-forward*(kick*.042f)+At(g.knock)*(.112f*flinch);
            Part("bot.body",root,body);
            Part("bot.helmet",root+body*new Vector3(.035f,1.644f,0),facing*Quaternion.Euler(0,yaw*.15f,-work*33-4*run-r[3]*29-l[2]*19+flinch*6),1.13f);
            for(int side=-1;side<=1;side+=2){
                int index=side<0?6:12;
                float lateral=Abs(Sin(diff*Deg2Rad));
                float range=pose[index]*Lerp(.78f,.54f,lateral);
                float roll=pose[index+3]*run*(1-.7f*lateral);
                float sole=.117f+run*pose[index+2]*.9f+Max(.065f*Sin(roll),-.167f*Sin(roll));
                var hip=hips+pelvis*Vector3.forward*(side*.147f);
                var foot=At(g.pos,sole)+pelvis*Vector3.forward*(side*(.164f+.024f*run));
                foot+=move*(range*run)+forward*(side*(-.105f-.1f*aim-.075f*cut)*(1-run));
                int footKey=side<0?13:18;
                foot+=forward*Clamp(l[footKey],-.115f,.13f)*(1-run);
                foot+=Vector3.up*Min(.042f,Max(0,l[footKey+1]))*(1-run);
                Vector3 kneePole=pelvis*Vector3.right+right*(side*.11f-l[footKey+3]*.23f);
                var ankle=Chain(true,hip,foot,kneePole,pelvis);
                legs[side<0?0:1]=Vector3.Lerp(hip,ankle,.68f)+kneePole*.055f;
                Part("bot.boot",ankle,pelvis*Quaternion.Euler(0,-side*6,roll*Rad2Deg*Cos(diff*Deg2Rad)));
                var shoulder=root+body*new Vector3(.01f,1.397f,side*.298f);
                float pump=Sin(pose[index+4])*run;
                Vector3 grip,pole;
                Quaternion weapon;
                if(side>0){
                    shoulder+=facing*new Vector3(r[8]*.55f,r[10]*.15f,-r[9]*.11f);
                    grip=shoulder+forward*(.34f+.219f*aim+.103f*pump*(1-aim))+right*.045f;
                    grip-=Vector3.up*(.415f-.314f*aim+.07f*run*pose[index+5]+.08f*work);
                    grip+=facing*new Vector3(r[8]*1.74f,r[10]*.54f,-r[9]*.29f);
                    pole=facing*new Vector3(-.63f+r[5],-.8f+r[7]*1.45f,.43f-r[6]*2);
                    weapon=facing*Quaternion.Euler(0,-3*(1-aim)+r[9]*20,-38*(1-aim)+r[10]*82+run*pump*6-18*work);
                }else{
                    grip=shoulder+facing*new Vector3(.236f+.16f*pump*(1-brace)+.23f*work+.898f*l[7],
                        -.445f+.051f*pump+l[9]*1.18f+.131f*brace,-.115f-l[8]*.67f);
                    pole=facing*new Vector3(-.51f+l[10]*1.7f,-.73f+l[12]*2,-.55f+l[11]*1.2f);
                    weapon=facing*Quaternion.Euler(0,11*(1-brace)+l[8]*64,-48+brace*39+l[9]*39+12*pump*(1-brace)-15*work);
                }
                var hand=Chain(false,shoulder,grip,pole,facing);
                Part("glove",hand,weapon*Quaternion.Euler(0,0,48),1.12f);
                if(side>0){
                    Part("bot.R",hand,weapon);
                    muzzlePixel=Pixel(hand+weapon*new Vector3(.65f,.025f,0));
                }else{
                    Part("bot.M",hand,weapon,.88f);
                    Part("bot.M.claw",hand+weapon*Vector3.right*(.395f+.285f*cut),weapon*Quaternion.Euler(20*cut,0,0),.84f);
                    toolPixel=Pixel(hand+weapon*Vector3.right*(.75f+.285f*cut));
                }
            }
            var belt=Quaternion.Slerp(pelvis,body,.24f);
            Part("fieldBelt",hips-belt*Vector3.up*.905f,belt);
            Drape(g,hips,belt);
        }
    }
}
