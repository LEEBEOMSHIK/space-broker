// Built-in fittings use the hull coordinate system: +X nose, +Z dorsal, units match ExpeditionVessel.
const ShipModules=(()=>{
  const iron=[58,66,68],nickel=[150,158,151],ceramic=[210,202,176],bronze=[169,111,66],
    seal=[35,43,45];
  const meshes=new Map(),tau=2*Math.PI;
  const ports={popgun:[34,7,16.6],laser:[48.1,8,2.2]};
  function muzzle(ship,weapon){
    const [x,y,z]=ports[weapon],bank=ship.bank||0,cp=Math.cos(ship.pitch),sp=Math.sin(ship.pitch);
    const side=y*Math.cos(bank)-z*Math.sin(bank),up=y*Math.sin(bank)+z*Math.cos(bank);
    const forward=x*cp-up*sp,ca=Math.cos(ship.a),sa=Math.sin(ship.a);
    return {x:ship.x+forward*ca-side*sa,y:ship.y+forward*sa+side*ca,z:ship.z+x*sp+up*cp};
  }
  function build(id,deployment){
    const faces=[];
    function face(p,color,mat=0){faces.push({p,color,mat})}
    function loft(rings,colors,smooth=false){
      face(rings[0].slice().reverse(),colors[0]);
      for(let j=1;j<rings.length;j++)for(let i=0;i<rings[j].length;i++){
        const k=(i+1)%rings[j].length;
        face([rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]],colors[(j-1)%colors.length]);
        if(smooth){
          const a=rings[j-1],b=rings[j],dx=b[i][0]-a[i][0];
          const normal=n=>{
            const prev=(n+a.length-1)%a.length,next=(n+1)%a.length;
            const ny=a[next][2]-a[prev][2],nz=a[prev][1]-a[next][1];
            const nx=-(ny*(b[n][1]-a[n][1])+nz*(b[n][2]-a[n][2]))/dx;
            const len=Math.hypot(nx,ny,nz);return [nx/len,ny/len,nz/len];
          };
          const ni=normal(i),nk=normal(k),panel=faces.at(-1);
          panel.normals=[ni,nk,nk,ni];if(panel.color===ceramic)panel.mat=3;
        }
      }
      face(rings.at(-1),colors.at(-1));
    }
    function block(x,y,z,l,w,h,color){
      const ring=a=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([b,c])=>[a,y+b*w/2,z+c*h/2]);
      loft([ring(x-l/2),ring(x+l/2)],[color]);
    }
    function rod(a,b,r,color,sides=8){
      const d=b.map((v,i)=>v-a[i]),length=Math.hypot(...d);
      const dir=d.map(v=>v/length);
      const first=Math.abs(dir[2])>.92?[0,-dir[2],dir[1]]:[-dir[1],dir[0],0];
      const u=first.map(v=>v/Math.hypot(...first));
      const v=[dir[1]*u[2]-dir[2]*u[1],dir[2]*u[0]-dir[0]*u[2],dir[0]*u[1]-dir[1]*u[0]];
      loft([a,b].map(p=>Array.from({length:sides},(_,i)=>p.map((n,k)=>n+r*(u[k]*Math.cos(tau*i/sides)+v[k]*Math.sin(tau*i/sides))))),[color]);
    }
    if(id==='popgun'){
      const [tip,y,z]=ports[id];
      const ring=(x,cy,cz,w,h,n=24)=>Array.from({length:n},(_,i)=>{
        const a=tau*(i+.5)/n;return [x,cy+w*Math.cos(a),cz+h*Math.sin(a)];
      });
      // The starter weapon mounts on the stock forebody.
      loft([[1,6,9,2.9,2],[7,6.5,10.3,5.3,4.6],[18,7,11.2,5,4.9],[24,7,11.2,2.8,3.2]]
        .map(s=>ring(...s,12)),[iron,ceramic,nickel],true);
      const barrel=(stations,colors)=>loft(stations.map(([x,w,h])=>ring(x,y,z,w,h)),colors,true);
      barrel([[6,2.4,2],[9,4,3.3],[17,4,3.3],[19,2.7,2.4],[25,2.4,2.1],[26,3.1,2.7],[tip,3.1,2.7]],
        [iron,nickel,iron,seal,bronze,nickel]);
      face(ring(tip+.02,y,z,2.12,1.85),seal);
      for(const x of [10,13.5,17])block(x,y,z+3,.75,4.6,.85,iron);
    }else if(id==='laser'){
      // The first ring shares all 24 vertices with the pressure shell at x=8.
      // The starboard cheek widens around the optics while the roof clears the canopy.
      const [lensX,lensY,lensZ]=ports.laser;
      const sections=[
        // x, lateral centre, half breadth, keel depth, roof height, shoulder rise
        [8,0,13,11,11,0],[13,.55,13.8,9.5,10.2,2.2],
        [18,1.3,14.5,8.6,9.4,3.7],[30,2.2,13.7,7.3,7.8,4.4],
        [40,3.5,11.3,5.5,5.6,3],[44,4.25,9.9,4.7,5,2],
        [46.7,4.7,8.9,4.2,4.8,1.5],[48.6,4.9,8.1,3.7,4.4,1.15]
      ];
      const count=24;
      const rings=sections.map(([x,cy,w,keel,roof,rise])=>Array.from({length:count},(_,i)=>{
        const a=(i+.5)*tau/count,c=Math.cos(a),s=Math.sin(a);
        return [x,cy+w*c,(s<0?keel:roof)*s+rise*Math.max(0,c)*Math.max(0,s)*2];
      }));
      const normals=rings.map((row,j)=>row.map((p,i)=>{
        const left=row[(i+count-1)%count],right=row[(i+1)%count];
        const back=rings[Math.max(0,j-1)][i],front=rings[Math.min(j+1,rings.length-1)][i];
        const ny=right[2]-left[2],nz=left[1]-right[1];
        const nx=-(ny*(front[1]-back[1])+nz*(front[2]-back[2]))/(front[0]-back[0]);
        const length=Math.hypot(nx,ny,nz);return [nx/length,ny/length,nz/length];
      }));
      const grilleStart=3;
      for(let j=1;j<rings.length;j++)for(let i=0;i<count;i++){
        const k=(i+1)%count,a=rings[j-1],b=rings[j];
        if(j===grilleStart+1&&i>=1&&i<=3)continue;
        const painted=i<12&&j<rings.length-1;
        face([a[i],a[k],b[k],b[i]],painted?ceramic:j===rings.length-1?nickel:iron,painted?3:0);
        faces.at(-1).normals=[normals[j-1][i],normals[j-1][k],normals[j][k],normals[j][i]];
      }
      // Reuse the actual edges of the opening for its lip, well and louvres.
      for(let i=1;i<=3;i++){
        const back=rings[grilleStart],front=rings[grilleStart+1];
        const outer=[back[i],back[i+1],front[i+1],front[i]];
        const inner=outer.map(([x,y,z])=>[x,y-1.1,z-.7]);
        face(inner,seal);
        for(let k=0;k<4;k++){
          if((k===1&&i<3)||(k===3&&i>1))continue;
          const n=(k+1)%4;face([outer[k],outer[n],inner[n],inner[k]],iron);
        }
        const mix=(a,b,t)=>a.map((v,n)=>v+(b[n]-v)*t);
        for(let v=0;v<6;v++){
          const t=.065+v*.155;
          face([mix(inner[0],inner[3],t),mix(inner[1],inner[2],t),
            mix(outer[1],outer[2],t+.06),mix(outer[0],outer[3],t+.06)],v===0?bronze:nickel);
        }
      }
      // End the hull in an open bezel. The lens sits behind its leading edge.
      const rim=rings.at(-1);
      const aperture=(x,r)=>rim.map(([,y,z])=>{
        const a=Math.atan2(z-lensZ,y-lensY);
        return [x,lensY+r*Math.cos(a),lensZ+r*Math.sin(a)];
      });
      const join=(a,b,color)=>a.forEach((p,i)=>{
        const k=(i+1)%a.length;face([p,a[k],b[k],b[i]],color);
      });
      const collar=aperture(rim[0][0],3.45),mouth=aperture(lensX+.57,3.10),well=aperture(lensX,2.55);
      join(rim,collar,iron);join(collar,mouth,bronze);join(mouth,well,seal);
      const glass=aperture(lensX,1.78),core=aperture(lensX,.95);
      join(well,glass,[65,107,117]);join(glass,core,[231,150,67]);face(core,[255,229,158],6);
    }else if(id==='surveyor'){
      // The receiver baseline is the distance between the two forebody tips.
      for(const side of [-1,1]){
        const ring=(x,y,w,h)=>Array.from({length:12},(_,i)=>{
          const a=tau*i/12;return [x,side*y+w*Math.cos(a),1+h*Math.sin(a)];
        });
        const frames=[[3,9,5,5.5],[9,11.8,6.2,6.5],[16,15,5.9,5.4],[30,17,4.4,3.9],[41,18,3.5,3],[47,18.2,3.1,2.7],[51.5,18.2,2,1.9]];
        loft(frames.map(f=>ring(...f)),[iron,ceramic,ceramic,nickel,iron,bronze]);
        loft([ring(51.6,18.2,2.05,1.95),ring(52,18.2,1.75,1.6)],[[125,222,213]]);
        for(const x of [19,23,27])block(x,side*16,5.2,1.8,3.5,.6,iron);
        rod([12,side*12,6],[37,side*17,4.5],.48,bronze);
      }
    }else if(id==='antenna'){
      // Both hinges stay bolted to the dorsal rails as the receiver tips up.
      const angle=(4+62*deployment/24)*Math.PI/180;
      const cs=Math.cos(angle),sn=Math.sin(angle);
      const point=(u,y,h)=>[-17+u*cs-h*sn,y,16.55+u*sn+h*cs];
      for(const side of [-1,1]){
        for(const x of [-16.9,.05])block(x,side*4.65,12.65,3.4,2.25,2.45,nickel);
        block(-8.8,side*4.65,14.4,19.4,1.25,3.1,iron);
        block(-16.9,side*4.65,15.95,3.1,2.2,2.2,nickel);
        block(.05,side*4.65,15.9,2.4,2.25,1.75,iron);
        block(.1,side*4.65,17.15,1.45,1.55,1.02,bronze);
        rod([-17,side*3.3,16.55],[-17,side*6.1,16.55],.94,nickel);
        const fixed=[-11.7,side*4.45,15.1],tip=point(10,side*4.45,-.45);
        const mid=fixed.map((v,k)=>v+.55*(tip[k]-v));
        rod(fixed,mid,.6,iron);rod(mid,tip,.33,nickel);
      }
      const outline=[[0,-4.8],[1.4,-7],[16.3,-7],[18,-5.3],[18,5.3],[16.3,7],[1.4,7],[0,4.8]];
      const skin=h=>outline.map(([u,y])=>point(u,y,h));
      loft([skin(0),skin(.95),skin(1.28)],[iron,nickel]);
      // Four ceramic array tiles, their copper feed traces and a protective dark gasket.
      for(const u of [1.5,9.25])for(const y of [-5.65,.2]){
        const tile=(l,w,h)=>[point(u,y,h),point(u+l,y,h),point(u+l,y+w,h),point(u,y+w,h)];
        face(tile(7.35,5.45,1.31),seal);
        for(let i=0;i<4;i++)for(let j=0;j<3;j++){
          const a=u+.23+i*1.76,b=y+.21+j*1.75;
          face([point(a,b,1.37),point(a+1.51,b,1.37),point(a+1.51,b+1.48,1.37),point(a,b+1.48,1.37)],
            (i+j)%3===0?[146,116,76]:[111,96,74]);
        }
      }
      for(const y of [-4.2,0,4.2])rod(point(.55,y,-.45),point(17.1,y,-.45),.34,nickel,6);
    }else if(id==='cargo'){
      // One coaxial ring around the narrower forward hull. Individual sectors follow its skin.
      const sections=[[7,13.35,11.4],[8.4,14.25,12.1],[11.4,16.9,14.1],[23,16.9,14.1],[26.4,13.5,11.45],[28.8,9.65,7.45]];
      const sides=32;
      const at=(x,ry,rz,a)=>[x,ry*Math.cos(a),rz*Math.sin(a)];
      function sleeve(stations,color){
        for(let j=1;j<stations.length;j++)for(let i=0;i<sides;i++){
          const a=tau*i/sides,b=tau*(i+1)/sides;
          face([at(...stations[j-1],a),at(...stations[j-1],b),at(...stations[j],b),at(...stations[j],a)],color);
        }
      }
      sleeve(sections,iron);
      for(let i=0;i<8;i++){
        const start=i*tau/8+.023,end=(i+1)*tau/8-.023;
        const panel=sections.slice(1,-1).map(([x,ry,rz])=>[x,ry+.33,rz+.33]);
        for(let j=1;j<panel.length;j++)for(let k=0;k<4;k++){
          const a=start+(end-start)*k/4,b=start+(end-start)*(k+1)/4;
          face([at(...panel[j-1],a),at(...panel[j-1],b),at(...panel[j],b),at(...panel[j],a)],
            i%3===0?[184,179,158]:ceramic);
        }
        const angle=(start+end)/2;
        for(const x of [12.6,21.9]){
          const a=at(x,17.27,14.5,angle-.085),b=at(x,17.27,14.5,angle+.085);
          rod(a,b,.3,iron,6);
        }
      }
      for(const x of [11.3,23]){
        sleeve([[x-.52,17.05,14.35],[x-.29,17.47,14.73],[x+.3,17.47,14.73],[x+.52,17.05,14.35]],nickel);
      }
      sleeve([[7.3,13.64,11.58],[7.8,14.12,12.0],[8.3,14.24,12.13]],bronze);
      // Opposed access doors follow the curved surface and share the same load path.
      for(const side of [-1,1]){
        const door=(l,arc,lift,color)=>{
          for(let k=0;k<6;k++){
            const a=(side<0?Math.PI:0)-arc+2*arc*k/6,b=a+2*arc/6;
            face([at(17.1-l,16.9+lift,14.1+lift,a),at(17.1-l,16.9+lift,14.1+lift,b),
              at(17.1+l,16.9+lift,14.1+lift,b),at(17.1+l,16.9+lift,14.1+lift,a)],color);
          }
        };
        door(4.3,.39,.57,seal);door(3.94,.35,.68,[174,183,174]);
        block(18.9,side*17.7,.2,1.55,.52,.61,iron);
        block(15.5,side*17.7,.1,.5,.48,2.7,bronze);
      }
    }
    return faces;
  }
  function get(id,deployment=0){
    const key=id==='antenna'?id+deployment:id;
    if(!meshes.has(key))meshes.set(key,build(id,deployment));
    return meshes.get(key);
  }
  return {get,muzzle};
})();
