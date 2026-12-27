Shader "Orbit/Footing" {
 SubShader{ Tags {"Queue"="Transparent" "RenderType"="Transparent" "DisableBatching"="True"}
 Pass{Cull Off ZWrite Off Blend SrcAlpha OneMinusSrcAlpha
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 struct V {float4 pos:SV_POSITION;float2 p:TEXCOORD0;};
 V vert(float4 p:POSITION,float2 uv:TEXCOORD0){V o;o.pos=UnityObjectToClipPos(p);o.p=uv*2-1;return o;}
 fixed4 frag(V i):SV_Target{return fixed4(.085,.034,.066,.62*(1-smoothstep(.04,1,dot(i.p,i.p))));}
 ENDCG
 }} }
