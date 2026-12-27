Shader "Orbit/Suit trace" {
 SubShader{Tags {"Queue"="Transparent+60" "DisableBatching"="True"}
 Pass{Cull Off ZWrite Off ZTest Greater
 Stencil { Ref 1 Comp NotEqual Pass Replace }
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 #include "Joint.cginc"
 struct Out {float4 clip:SV_POSITION;float rim:TEXCOORD0;};
 Out vert(appdata_base v){
   BendJoint(v.vertex,v.normal);Out o;o.clip=UnityObjectToClipPos(v.vertex);
   o.rim=1-abs(dot(UnityObjectToWorldNormal(v.normal),UNITY_MATRIX_V[2].xyz));
   return o;
 }
 fixed4 frag(Out i):SV_Target{return fixed4(lerp(float3(.012,.66,.68),float3(.65,1,1),smoothstep(.25,.9,i.rim)),1);}
 ENDCG
 }} }
