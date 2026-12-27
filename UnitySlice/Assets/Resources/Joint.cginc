float _Pivot;
float4 _Bend;
void BendJoint(inout float4 p,inout float3 n){
    if(_Pivot>0){
        float3 v=p.xyz+float3(0,_Pivot,0);
        float w=2*smoothstep(-.088,.091,-v.y);
        p.xyz+=w*cross(_Bend.xyz,cross(_Bend.xyz,v)+_Bend.w*v);
        n+=w*cross(_Bend.xyz,cross(_Bend.xyz,n)+_Bend.w*n);
    }
}
