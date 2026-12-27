Shader "Orbit/Tidal life"{
 Properties{_Tint("Tint",Color)=(1,1,1,1)}
 SubShader{Tags {"Queue"="Geometry+4" "DisableBatching"="True"}
 Pass{Cull Off ZWrite On Blend SrcAlpha OneMinusSrcAlpha
 CGPROGRAM
 #pragma target 3.0
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 struct V{float4 clip:SV_POSITION; float3 local:TEXCOORD0; float3 n:TEXCOORD1;float4 c:COLOR;};
 float4 _Tint;
 float4 _Fauna; // family (brine, quartz, tide heart), exposure, phase, impact
 float _SloClock,_Province;
 V vert(appdata_full v){
    V o;o.local=v.vertex.xyz;
    if(_Fauna.x<.5){
        float wave=.018*sin(v.vertex.z*8+_SloClock*8+v.vertex.x*3);
        v.vertex.xyz+=v.normal*wave;
    }
    o.clip=UnityObjectToClipPos(v.vertex);o.n=UnityObjectToWorldNormal(v.normal);o.c=v.color;
    return o;
 }
 float hash(float2 p){float3 q=frac(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return frac((q.x+q.y)*q.z);}
 float noise(float2 p){
    float2 f=frac(p),a=f*f*(3-2*f);p=floor(p);
    return lerp(lerp(hash(p),hash(p+float2(1,0)),a.x),lerp(hash(p+float2(0,1)),hash(p+1),a.x),a.y);
 }
 float3 sky(float3 r){
    float h=smoothstep(-.16,.19,r.y);
    return lerp(float3(.4,.15,.08),float3(.22,.51,.81),h)+.65*exp(-27*abs(r.y-.19));
 }
 float4 frag(V i):SV_Target{
    float3 p=i.local;
    float3 v=UNITY_MATRIX_V[2].xyz,n=normalize(i.n);
    if(dot(n,v)<0)n=-n;
    float3 sun=normalize(float3(-.69,.82,-.23));
    float3 halfVec=normalize(v+sun);
    float rim=1-saturate(dot(v,n));
    float key=saturate(dot(n,sun)*.7+.34);
    float3 r=reflect(-v,n);
    float glint=saturate(dot(n,halfVec));
    float3 base=i.c.rgb;
    float3 col;
    float alpha=1;
    float2 q=p.xy+p.zz*float2(.29,.64);
    float grain=noise(q*43);
    float glow=step(.98,i.c.a);
    if(_Fauna.x<.5){
        // Flowing highlights and internal interference move along the body, not the screen.
        float2 flow=float2(p.x+abs(p.y)*.52,p.z-p.y*.26);
        float t=_SloClock;
        float a=noise(flow*float2(5,2)+float2(0,t*2));
        float b=noise(flow*float2(14,6)+float2(a*2,t*4));
        float vein=pow(saturate(1-abs(a+.4*b-.71)*4),4);
        float3 water=lerp(float3(.006,.078,.168),float3(.026,.65,.734),saturate(.42*base.g+key*.46+.22*b));
        float fres=pow(rim,2);
        col=water*(.42+.64*key)+float3(.03,.35,.43)*vein;
        col+=sky(r)*(.17+.56*fres)+float3(.15,.62,.81)*pow(rim,3);
        col+=float3(.74,.99,1)*(pow(glint,54)*.89+.22*smoothstep(.79,.93,b));
        if(base.g<.21)col=base*.47+pow(glint,31);
        if(glow>.5)col=float3(.54,1,1);
        alpha=lerp(.85,1,saturate(fres+glow+.45*key));
    }else if(_Fauna.x<1.5){
        // Internal growth planes and polished cleavage faces, with a solid basalt base.
        float crystal=saturate((p.y+.06)*.89+base.b*.52);
        float striation=.5+.5*sin(38*(p.y+.21*p.x-.17*p.z)+1.6*noise(q*7));
        float seam=pow(abs(sin(p.x*9+p.y*8+p.z*4+noise(q*6))),26);
        float3 inner=lerp(float3(.086,.057,.177),float3(.644,.32,1),crystal);
        inner+=float3(.33,.19,.3)*striation*crystal*.42;
        col=inner*(.48+.82*key)+base*.16;
        col+=float3(.57,.73,1)*(pow(rim,3)*.63+seam*crystal*.41+pow(glint,24)*.82);
        col+=float3(.21,.13,.31)*pow(saturate(p.y),3);
        if(glow>.5)col=base*1.31;
    }else{
        // Plates, inset brass, and a pulsing mineral core. Damage exposes hot fissures.
        float crack=1-smoothstep(.013,.049,abs(noise(q*5+noise(q*9))-.5));
        float3 heat=lerp(float3(1,.52,.088),float3(1,.14,.03),_Fauna.z);
        if(_Province>.5&&_Province<1.5)heat=lerp(float3(.092,.79,1),float3(.67,.22,1),_Fauna.z);
        if(_Province>1.5)heat=lerp(float3(1,.295,.064),float3(1,.06,.37),_Fauna.z);
        float brass=smoothstep(.06,.26,base.r-base.b);
        float3 alloy=lerp(float3(.074,.112,.19),float3(.63,.301,.064),brass);
        if(_Province>.5&&_Province<1.5)alloy=lerp(float3(.024,.089,.23),float3(.39,.74,.86),base.b);
        col=alloy*(.49+key*.64+grain*.26)+sky(r)*(.19+.42*rim)*(.81+.28*grain);
        col+=float3(1,.86,.59)*(pow(glint,41)*.86+pow(rim,4)*.37);
        col+=heat*crack*(.1+.96*_Fauna.z+.35*_Fauna.y);
        if(glow>.5){
            float pulse=.65+.17*cos(_SloClock*9+17*p.y);
            float iris=saturate(1-rim*1.3);
            col=lerp(heat*.72,float3(1,.95,.66),iris*(pulse+.31*_Fauna.y));
            col+=heat*(.45*crack+.22*pow(rim,3));
        }
    }
    col*=_Tint.rgb;
    col=lerp(col,float3(1,.926,.784),_Fauna.w*.44);
    return float4(col,alpha);
 }
 ENDCG
 }}}
