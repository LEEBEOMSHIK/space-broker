Shader "Orbit/LowSun"{
 SubShader{Tags{"Queue"="Transparent-100" "DisableBatching"="True"}
 Pass{Cull Off ZWrite Off Blend SrcAlpha OneMinusSrcAlpha
 Stencil{Ref 2 Comp NotEqual Pass Replace}
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 #include "Joint.cginc"
 struct Out{float4 clip:SV_POSITION; float height:TEXCOORD0;};
 Out vert(appdata_base v){
    BendJoint(v.vertex,v.normal);
    float3 w=mul(unity_ObjectToWorld,v.vertex).xyz;
    Out o;o.height=w.y;
    w.xz+=float2(.69,-.29)*max(0,w.y);
    w.y=.029;
    o.clip=mul(UNITY_MATRIX_VP,float4(w,1));
    return o;
 }
 fixed4 frag(Out i):SV_Target{
    return fixed4(.055,.058,.139,.39*(1-smoothstep(1.6,5.3,i.height)));
 }
 ENDCG
 }}}
