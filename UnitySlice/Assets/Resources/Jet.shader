Shader "Orbit/Jet" {
 Properties{_Weather("Turbulence",2D)="white"{}}
 SubShader{Tags{"Queue"="Transparent+10"} Pass{Cull Off ZWrite Off Blend One One
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 struct V{float4 pos:SV_POSITION;float2 uv:TEXCOORD0;};
 V vert(float4 p:POSITION,float2 uv:TEXCOORD0){V o;o.pos=UnityObjectToClipPos(p);o.uv=uv;return o;}
 float _SloClock;
 float4 _Jet;
 sampler2D _Weather;
 float4 frag(V i):SV_Target{
    float y=i.uv.y,x=i.uv.x*2-1;
    float2 p=float2(x*.022,(y-_SloClock*2)*.013)+_Jet.y*.327;
    float n=tex2D(_Weather,p).r*.68+tex2D(_Weather,p*3.11).b*.32;
    float edge=abs(x)+(n-.5)*.27*y;
    float w=saturate(1-y);
    if(_Jet.x>.5){
        float f=smoothstep(0,.21,y)*saturate(1.45-y*1.6+n*.32)*_Jet.z;
        float body=saturate(1-edge*(1.65-.56*y));
        return float4(f*body*(.55+n)*float3(1.06,.174,.016)+f*pow(body,5)*float3(1,.48,.16),1);
    }
    float core=1-smoothstep(0,.04+w*.53,edge);
    float flare=saturate(1-edge);
    return float4((float3(.07,.49,.96)*flare*flare+float3(.57,.72,.92)*core*core*(1+.17*sin(y*43)))*w*(.73+.37*n),1);
 }
 ENDCG
 }} }
