Shader "Orbit/FlightHud" {
 Properties { _MainTex("Sheet",2D)="white"{} }
 SubShader{Pass{
 Cull Off ZWrite Off ZTest Always Blend SrcAlpha OneMinusSrcAlpha
 CGPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "UnityCG.cginc"
 struct V{float4 pos:SV_POSITION;float2 uv:TEXCOORD0;float4 c:COLOR;};
 V vert(appdata_full a){V o;o.pos=UnityObjectToClipPos(a.vertex);o.uv=a.texcoord.xy;o.c=a.color;return o;}
 sampler2D _MainTex;
 float _Mask;
 fixed4 frag(V i):SV_Target{
    fixed4 s=tex2D(_MainTex,i.uv);
    return fixed4(lerp(s.rgb,fixed3(1,1,1),_Mask),s.a)*i.c;
 }
 ENDCG
 }} }
