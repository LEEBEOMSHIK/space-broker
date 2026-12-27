Shader "Orbit/Workwear"{
 SubShader{Tags{"Queue"="Geometry+11" "DisableBatching"="True"}
 Pass{Cull Off Stencil {Ref 1 Comp Always Pass Replace}
 CGPROGRAM
 #pragma target 3.0
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 struct V{float4 p:SV_POSITION;float3 n:TEXCOORD0;float2 uv:TEXCOORD1;};
 V vert(appdata_base v){V o;o.p=UnityObjectToClipPos(v.vertex);o.n=v.normal;o.uv=v.texcoord.xy;return o;}
 float4 frag(V i):SV_Target{
    float2 uv=i.uv;
    float edge=min(uv.x,1-uv.x);
    float3 n=normalize(i.n);
    if(dot(n,UNITY_MATRIX_V[2].xyz)<0)n=-n;
    float3 fabric=lerp(float3(.046,.115,.21),float3(.175,.413,.65),uv.y*.65+.28);
    float band=uv.y+.061*abs(uv.x-.51);
    if(abs(band-.806)<.058||abs(band-.71)<.013)fabric=float3(1,.638,.186);
    if(edge<.068||uv.y>.957||uv.y<.062)fabric=float3(.06,.079,.125);
    if(abs(edge-.041)<.009&&frac(uv.y*24)<.7)fabric=float3(.86,.69,.42);
    if(abs(uv.y-.268)<.045&&abs(uv.x-.476)<.19)fabric=float3(.065,.09,.134);
    if(abs(uv.y-.268)<.021&&abs(uv.x-.476)<.145)fabric=float3(.27,.98,1);
    float weave=sin(uv.x*462)*sin(uv.y*671)*.047*saturate(1-fwidth(uv.y)*108);
    float light=saturate(.53+.58*dot(n,normalize(float3(-.64,.88,.15))));
    return float4(fabric*(.53+.74*light+weave)+pow(1-saturate(dot(n,UNITY_MATRIX_V[2].xyz)),3)*.11,1);
 }
 ENDCG
 }}}
