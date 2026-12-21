// Built-in fittings use the hull coordinate system: +X nose, +Z dorsal, units match ExpeditionVessel.
const ShipModules=(()=>{
  const iron=[58,66,68],nickel=[150,158,151],ceramic=[210,202,176],bronze=[169,111,66],
    seal=[35,43,45];
  const meshes=new Map(),tau=2*Math.PI;
  const ports={popgun:[34,7,16.6],laser:[48.1,8,2.2]};
  function muzzle(ship,weapon,offset=ports[weapon]){
    const [x,y,z]=offset,bank=ship.bank||0,cp=Math.cos(ship.pitch),sp=Math.sin(ship.pitch);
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
    if(/^[ABCDFGHIJKL](-drive|-max|-max-drive)?$/.test(id)){
      const white=[224,215,195],pearl=[167,198,191],teal=[35,69,78],red=[198,53,21],
        gold=[197,138,83],ochre=[227,142,35],orange=[224,88,26],black=[15,22,31],
        steel=[77,89,101],alloy=[147,145,137],glass=[17,36,52],smoke=[74,43,21],
        warm=[255,184,83],blue=[99,202,255],core=[221,251,255];
      const sides=[-1,1],pow=(v,n)=>Math.sign(v)*Math.abs(v)**n;
      // Longitudinal sections: station, half-width, half-height, lateral offset, rise.
      function shell(rows,colors,y=0,z=0,n=20,curve=1){
        const rings=rows.map(([x,w,h,v=0,rise=0])=>Array.from({length:n},(_,i)=>{
          const a=tau*i/n;
          return [x,y+v+w*pow(Math.cos(a),curve),z+rise+h*pow(Math.sin(a),curve)];
        }));
        loft(rings,colors,curve>.6);
        return rings;
      }
      function plate(x,y,z,l,w,h,color){
        const d=Math.min(l*.14,h*.28,w*.13);
        shell([[x-l/2,w*.46,h*.38],[x-l/2+d,w/2,h/2],[x+l/2-d,w/2,h/2],[x+l/2,w*.46,h*.38]],
          [color],y,z,12,.31);
      }
      function bar(a,b,r,color){rod(a,b,r,color,6)}
      function intake(x,y,z,l,w,count=7){
        plate(x,y,z,l+.8,w+.8,.72,steel);
        block(x,y,z+.38,l,w,.16,black);
        for(let i=0;i<count;i++)block(x+l*((i+.5)/count-.5),y,z+.56,.34,w*.9,.25,alloy);
      }
      function rim(x,y,z,r,height,col,n=32){
        rod([x,y,z],[x,y,z+height],r,col,n);
      }
      function viewport(rows,y,z,tint=glass){
        const rings=shell(rows,[tint],y,z,12,.77);
        for(const ring of [rings[0],rings.at(-1),rings[Math.floor(rows.length/2)]]){
          for(let k=0;k<6;k++)bar(ring[k],ring[k+1],.22,steel);
        }
        for(const k of [0,1,3,5,6])for(let i=1;i<rings.length;i++)
          bar(rings[i-1][k],rings[i][k],k===0||k===6?.37:.17,black);
      }
      function thruster(x,y,z,r,fire=blue){
        const rings=[[0,.31],[.04,.45],[.09,.51],[.16,.65],[.22,.67],[.28,.84],[.35,.93],[.56,1],[1.06,1.07],[1.2,1.08]];
        shell(rings.map(([u,w])=>[x+u*r,w*r,w*r]),[core,fire,teal,fire,black,alloy,steel,black,steel],y,z,32);
        // Recessed concentric lip and individual ceramic cooling vanes.
        for(let i=0;i<22;i++){
          const a=i*tau/22,c=Math.cos(a),s=Math.sin(a);
          bar([x+r*.18,y+r*.54*c,z+r*.54*s],[x+r*.06,y+r*.82*c,z+r*.82*s],r*.028,fire);
          bar([x+r*.25,y+r*.91*c,z+r*.91*s],[x+r*.92,y+r*1.09*c,z+r*1.09*s],r*.034,alloy);
        }
        for(const [w,k,col] of [[.85,.08,steel],[.92,.11,alloy],[1,.33,black]])
          shell([[x+k*r,w*r,w*r],[x+(k+.08)*r,(w+.04)*r,(w+.04)*r]],[col],y,z,32);
      }
      // Overlapping armor leaves, cable runs and lighting follow each mechanism.
      function link(a,b,r,tint){
        const along=t=>a.map((v,i)=>v+(b[i]-v)*t);
        bar(a,b,r*.62,alloy);
        bar(a,along(.52),r,steel);
        bar(along(.47),along(.55),r*1.1,tint);
      }
      function collar(x,y,z,r,col){
        shell([[x-.52,r*.95,r*.95],[x-.36,r,r],[x+.36,r,r],[x+.52,r*.95,r*.95]],[steel,col,steel],y,z,24);
      }
      function material(start,code){
        for(let i=start;i<faces.length;i++)faces[i].mat=code;
      }
      const u=deployment/10;
      const violet=[179,92,255],jade=[69,249,222],wine=[146,29,36],ink=[33,30,54];
      // Inlaid ribs follow the same stations as the moving shell.
      function seam(rows,y,z,side,r,col){
        for(let i=1;i<rows.length;i++){
          const at=([x,w,h,v=0,rise=0])=>[x,y+v+side*w,z+rise+h*Math.sqrt(1-side*side)];
          bar(at(rows[i-1]),at(rows[i]),r,col);
        }
      }
      // These two refits replace both the hull and its moving assembly.
      // A wing's local +X follows its span. Rotate normals with the geometry.
      function hinge(start,pivot,yaw,elevation){
        const ca=Math.cos(yaw),sa=Math.sin(yaw),ce=Math.cos(elevation),se=Math.sin(elevation);
        const rotate=([x,y,z])=>[ca*(x*ce-z*se)-sa*y,sa*(x*ce-z*se)+ca*y,x*se+z*ce];
        for(let i=start;i<faces.length;i++){
          const f=faces[i];
          f.p=f.p.map(v=>rotate(v).map((q,k)=>q+pivot[k]));
          if(f.normals)f.normals=f.normals.map(rotate);
        }
      }
      // Cross-sections of a curved, split armoured fairing.
      function fairing(rows,skin,accent,edge){
        shell(rows,[skin],0,0,16,.72);
        const top=rows.map(([x,w,h,y,z])=>[x,.69*w,.37*h,y,z+.78*h]);
        shell(top,[accent,skin,skin,skin,skin,accent,skin],0,0,12,.68);
        for(const side of sides){
          seam(rows,0,0,side*.94,.23,accent);
          seam(top,0,0,side*.84,.14,steel);
        }
        seam(top,0,0,.28,.22,edge);
      }
      const violetCore=[213,164,255],bone=[240,233,212],plum=[52,34,78];
      if(id==='B-max'){
        // A deep split stern and a raised receiver hub over the forward cabin.
        shell([[-31,3,2],[-24,8,5],[-12,14,7],[1,16,8],[13,12,6],[24,9,5],[34,6,3],[40,.6,.5]],
          [teal,pearl,teal,pearl,pearl,teal,gold],0,-2,28,.77);
        for(const s of sides){
          const keel=[[-34,6,5,12*s,0],[-29,8.1,7,12*s,0],[-20,9,8,13*s,1],[-9,10,7,14*s,1],[3,8,5,15*s,0],[15,5,4,13*s,-1],[27,3,2.5,8*s,-2],[38,.46,.35,2*s,-2]];
          fairing(keel,pearl,gold,violetCore);
          thruster(-41,s*12,0,6.4,violet);
          collar(-32,s*12,0,6.9,gold);
          intake(-22,13*s,10,9,5,6);
          for(const front of sides){
            const x=-4+front*10,y=17*s;
            for(const [z,r,h,c] of [[-4,6,8,teal],[4,5.6,1.1,gold],[5.1,4.9,1,black],[6.1,3.9,.6,pearl],[6.7,2.7,.25,violet]]){
              rim(x,y,z,r,h,c,24);
            }
          }
          bar([8,s*7,2],[24,s*7,3.6],.6,gold);
          bar([22,s*7,3.6],[34,s*4,1.6],.46,violetCore);
        }
        viewport([[10,6,2],[17,7,5],[25,6,4.8,0,-.6],[33,3.1,2,0,-1.8],[36,1,.8,0,-2.3]],0,3,[28,27,46]);
        // Stacked ceramic bearings and an open central well.
        for(const [z,r,h,c] of [[4,15,1,steel],[5,15.6,1.1,gold],[6.1,15,2,pearl],[8.1,14,1,plum],[9.1,13.8,.65,gold],[9.75,13,.4,ink],[10.15,10.5,.31,teal],[10.46,9.7,.3,violet],[10.76,9.2,.3,plum]]){
          rim(-5,0,z,r,h,c,48);
        }
        for(let i=0;i<36;i++){
          const a=tau*i/36;
          bar([-5+11*Math.cos(a),11*Math.sin(a),10.36],[-5+12.7*Math.cos(a),12.7*Math.sin(a),10.36],i%3?.14:.28,i%3?gold:violetCore);
        }
      }else if(id==='B-max-drive'){
        // Four swept apertures pivot independently about the two pairs of bearings.
        for(const s of sides)for(const f of sides){
          const rear=f<0;
          const end=rear?29:34;
          const start=faces.length,sign=-s*f;
          const wing=[[0,3.8,2,0,0],[5,6,3.2,0,0],[10,8.5,4,1,1],[16,8,3.5,3,2],[22,6,2.9,6,3],[end-4,3,1.7,9,4],[end,1,.7,10.5,5],[end+1,.2,.2,11,5.3]]
            .map(([x,w,h,y,z])=>[x,w,h,y*sign,z*(rear?-.62:1)]);
          fairing(wing,rear?pearl:bone,gold,violetCore);
          const edge=wing.map(([x,w,h,y,z])=>[x,Math.max(.2,w*.32),h*.72,y-sign*w*.8,z-h*.33]);
          shell(edge,[teal,plum,teal,plum,gold,teal,violet],0,0,12,.55);
          seam(edge,0,0,-sign*.8,.38,u>.4?violetCore:violet);
          for(let i=1;i<=5;i++){
            const [x,w,h,y,z]=wing[i];
            bar([x,y-w*.7,z+h*.71],[x,y+w*.7,z+h*.71],.14,gold);
            if(i<4)bar([x,y-sign*w,z],[x+2,y-sign*(w-.4),z+.2],.44,violet);
          }
          // Elongated dark window recessed in each tip.
          const strip=wing.slice(2,7).map(([x,w,h,y,z])=>[x,w*.23,.22,y,z+h*1.14]);
          shell(strip,[plum],0,0,8,.45);seam(strip,0,0,0,.2,violetCore);
          // The open crescent between each pair is exposed as the receiver unfolds.
          const fork=[[6,1.6,1,-4,0],[13,2.2,1.3,-6,1],[20,1.6,1,-5,2],[end-3,1.1,.85,-2,3],[end+1,.7,.54,2.3,4],[end+3,.18,.18,6,4.8]]
            .map(([x,w,h,y,z])=>[x,w,h,sign*y,z*(rear?-.62:1)]);
          shell(fork,[gold,plum,teal,gold,pearl],0,0,10,.63);
          seam(fork,0,0,0,.33,u>.4?violetCore:gold);
          const sweep=(rear?.49:.56)+u*(rear?.91:.75);
          hinge(start,[-4+f*10,s*17,.7],s*(rear?Math.PI-sweep:sweep),rear?-.16:.05+u*.15);
        }
        const lift=11+u*5;
        rim(-5,0,10.8,4.8,lift-10.4,teal);
        rim(-5,0,lift,7.6,.65,gold);rim(-5,0,lift+.65,7.2,.5,plum);
        rim(-5,0,lift+1.15,6.2,.35,violet);
        for(let j=0;j<4;j++){
          const a=j*tau/4+u*1.3;
          const path=t=>[-5+8.4*Math.cos(t),8.4*Math.sin(t),lift+1.5];
          for(let i=0;i<7;i++)bar(path(a+i*.16),path(a+(i+1)*.16),.53,i===6?violetCore:gold);
        }
        for(let i=0;i<9;i++)rim(-5,0,lift+1.5+i*.47,Math.sqrt(25-(i*.5)**2),.5,i<5?plum:i<7?violet:i===7?gold:violetCore,32);
      }else if(id==='H-max'){
        // Twin full-length hulls, joined at the rear by a deep structural saddle.
        shell([[-42,2,1],[-35,5,4],[-29,10,6],[-22,18,7],[-12,16,6],[-7,8,3],[-4,2,.8]],
          [gold,wine,white,steel,wine,black],0,-3,16,.48);
        for(const s of sides){
          const keel=[[-43,5.7,5.7,s*19,0],[-36,8.1,8,s*19,1],[-27,9.1,9,s*19,1],[-16,9,8.6,s*19,1],[-5,7.9,7.2,s*18,1],[13,6.5,5.8,s*16.5,0],[27,5.2,4.6,s*15,0],[42,3.6,3.2,s*14,0],[54,.6,.7,s*13,0]];
          shell(keel,[black,wine,wine,white,wine,white,wine,gold],0,0,20,.77);
          const cap=keel.slice(1).map(([x,w,h,y,z])=>[x,w*.7,h*.43,y+s*w*.23,z+h*.67]);
          shell(cap,[wine,white,wine,wine,wine,white,gold],0,0,16,.6);
          seam(cap,0,0,s*.77,.32,gold);
          seam(keel,0,0,-s*.92,.38,gold);
          seam(keel,0,0,s*.98,.21,jade);
          thruster(-50,19*s,0,6.2,jade);collar(-42,19*s,0,6.4,gold);
          intake(-28,s*20,11.1,10,7,7);
          for(let i=0;i<4;i++){
            const x=-37+i*6,y=s*(26+(i===0?0:1.5));
            bar([x,y,1],[x+3,y,1],.53,gold);
            bar([x,y,-.7],[x+2.5,y,-.7],.31,jade);
          }
          // Tapered outer buttresses frame the open bow.
          fairing([[-31,1.3,1,25*s,2],[-22,5,2,28*s,3],[-12,4,3,27*s,4],[3,3,2,23*s,3],[19,2.7,1.5,21*s,2],[39,.24,.3,16*s,.5]],wine,gold,warm);
          for(const x of [-23,-14]){
            plate(x,11*s,-1,6,15,5,steel);plate(x,11*s,2,4.5,14,1,gold);
          }
          const y=15*s;
          for(let j=0;j<5;j++)plate(12+j*3,y+s*4,3,1.7,2,.6,j===4?jade:gold);
          // Both inner edges are continuous lit guides, not detached fins.
          const path=[[0,s*10,1],[17,s*9.7,1],[29,s*9.7,.7],[44,s*10.5,.5],[53,s*12.8,.4]];
          for(let i=1;i<path.length;i++){
            bar(path[i-1],path[i],.79,black);
            bar(path[i-1].map((v,k)=>k===2?v+.57:v),path[i].map((v,k)=>k===2?v+.57:v),.41,jade);
          }
        }
        // Bridge to port and raised starboard optic preserve the original asymmetry.
        viewport([[-16,3,1],[-9,5.4,3.6],[1,5.5,4.1,0,-1],[10,4.1,3,0,-2.8],[16,.7,.55,0,-4]],-18,9,[34,42,54]);
        shell([[-19,1,1],[-13,4.4,4],[6,3.6,3.6],[13,2.7,2.7],[17,1.6,1.6]],[gold,teal,steel,gold],17,8,20);
        for(let i=0;i<5;i++)collar(-12+i*4,17,8,4.54-i*.15,i===3?jade:gold);
        shell([[-36,3,3],[-28,6.4,6.4],[-16,6.4,6.4],[-8,5.6,5.6],[3,5,5],[8,4.6,4.6]],[steel,wine,bronze,black,teal],0,2);
        for(const x of [-28,-22,-16,-10])collar(x,0,2,6.8,gold);
        // Vented dorsal arch, its aperture is clear along the central axis.
        for(let i=0;i<22;i++){
          const at=(j,r)=>[-6,r*Math.cos(j*tau/22),2+r*Math.sin(j*tau/22)];
          bar(at(i,13),at(i+1,13),1.8,i%4?gold:wine);
          bar(at(i,11.4),at(i+1,11.4),.47,jade);
        }
      }else if(id==='H-max-drive'){
        const end=14+20*u;
        shell([[3,4.8,4.8],[end-6,4,4],[end-5,5.3,5.3],[end,5.3,5.3],[end+.5,4.3,4.3],[end+1,3.7,3.7]],[teal,gold,steel,gold,jade],0,2,24);
        for(let i=0;i<4;i++)collar(6+i*(end-6)/4,0,2,5.3,i===2?jade:gold);
        for(const s of sides){
          link([2,4.8*s,3.2],[end-2,4.8*s,3.2],.83,bronze);
          bar([3,2.8*s,6.5],[end-2,2.8*s,6.5],.43,jade);
        }
        for(const s of sides){
          const start=faces.length;
          // Two folding light collectors with deep burgundy backs and inset mirrors.
          const sail=[[0,3,2,0,0],[7,6,3,0,.3],[15,9.4,3,0,1],[22,8.2,2,-1.2,2],[29,5.3,1.2,-3,3],[33,.4,.32,-3,5]].map(([x,w,h,y,z])=>[x,w,h,y*s,z]);
          shell(sail,[steel,wine,white,wine,gold],0,0,12,.42);
          seam(sail,0,0,-1,.42,gold);seam(sail,0,0,1,.34,bone);
          const mirror=sail.slice(1).map(([x,w,h,y,z])=>[x,w*.76,.48,y,z+h]);
          shell(mirror,[bronze,gold,bronze,warm],0,0,12,.4);
          for(const k of [-.84,-.41,0,.41,.84])seam(mirror,0,0,k,.17,k?teal:jade);
          for(let i=1;i<4;i++){
            const [x,w,h,y,z]=mirror[i];
            bar([x,y-w,z+.35],[x,y+w,z+.35],.26,gold);
          }
          hinge(start,[-9,s*23,3],s*(Math.PI-.18-.73*u),.51-u*.34);
          const vane=faces.length;
          fairing([[0,2,1,0,0],[9,5,1.6,0,1],[18,4.2,1.1,s,2],[25,2,.8,3*s,3],[32,.2,.2,5*s,4]],wine,gold,jade);
          hinge(vane,[1,21*s,-2],s*(Math.PI-.32-.93*u),-.33+u*.25);
          link([-20,s*22,4],[-14,s*(25+7*u),7],1.3,gold);
          rim(-9,s*23,5,4,2,steel);rim(-9,s*23,7,3,1,gold);rim(-9,s*23,8,2,.5,jade);
        }
      }else if(id.endsWith('-max')){
        const type=id[0],lights={A:blue,B:violet,C:warm,D:jade,F:violet,G:warm,H:jade,I:blue,J:[255,166,230],K:warm,L:jade};
        const light=lights[type];
        // Layered sections share station lines, including the recessed luminous trace.
        function leaf(s,stations,skin,trim,shade=steel){
          const rows=stations.map(([x,y,z,w,h])=>[x,w,h,y*s,z]);
          shell(rows,[shade,skin,skin,trim,skin],0,0,12,.48);
          const cap=rows.map(([x,w,h,y,z])=>[x,w*.76,h*.32,y,z+h*.8]);
          shell(cap,[trim,skin,skin,skin,shade],0,0,10,.42);
          seam(cap,0,0,s*.62,.23,light);
          seam(rows,0,0,-s*.94,.27,trim);
          for(let i=1;i<rows.length-1;i++){
            const [x,w,h,y,z]=rows[i];
            if(w>2)bar([x,y-w*.65,z+h*1.1],[x,y+w*.65,z+h*1.1],.13,shade);
          }
        }
        function arc(x,y,z,rx,ry,a,b,w,h,skin,col,dz=0){
          const at=(t,v,q)=>[x+(rx+v)*Math.cos(t),y+(ry+v)*Math.sin(t),z+q+dz*Math.sin(t)];
          const n=Math.ceil(20*(b-a));
          const rings=Array.from({length:n+1},(_,i)=>{
            const t=a+i*(b-a)/n;
            return [[-1,-.65],[-.7,-1],[.7,-1],[1,-.65],[1,.65],[.7,1],[-.7,1],[-1,.65]].map(([v,q])=>at(t,v*w,q*h));
          });
          loft(rings,Array.from({length:n},(_,i)=>i%13===0?gold:i%13===1?black:skin));
          for(let i=0;i<n;i++){
            const t=a+i*(b-a)/n;
            bar(at(t,.42*w,h+.06),at(t+(b-a)/n,.42*w,h+.06),.26,col);
          }
        }
        function pod(s,x,y,z,r,length,skin,trim){
          const q=y*s;
          const rows=[[0,.78],[.09,1.03],[.18,1.11],[.27,1.13],[.67,.98],[.84,.78],[1,.16]]
            .map(([u,v])=>[x+u*length,r*v,r*v*.9]);
          shell(rows,[steel,trim,black,skin,trim,skin],q,z,16,.8);
          collar(x+length*.23,q,z,r*1.14,trim);
          seam(rows.slice(2),q,z,s*.66,.26,light);
          intake(x+length*.42,q,z+r*.94,length*.19,r*.9,5);
          thruster(x-r*.67,q,z,r*.78,light);
        }
        for(const s of sides){
          switch(type){
          case 'A':
            leaf(s,[[-42,36,2,.2,.15],[-30,31,3,4,1.3],[-17,22,3,7,2],[-6,14,2,6,2],[17,6,1,3,1],[31,3,0,.35,.2]],white,red);
            leaf(s,[[-33,45,1,.1,.12],[-23,33,2,3,.75],[-16,24,2,3,1.1],[-9,17,2,.35,.3]],steel,red);
            pod(s,-40,18,3,3.7,30,white,red);
            break;
          case 'C':
            leaf(s,[[-36,29,1,1,1],[-24,27,1,8,4],[-4,25,1,10,5],[14,20,2,9,4],[30,9,3,3,2],[40,5,4,1,.4]],white,ochre);
            pod(s,-38,30,2,5.4,48,pearl,ochre);
            for(let i=0;i<6;i++){
              const x=-20+i*4;
              plate(x,s*30,8,2.9,10,1.5,steel);plate(x,s*31,8.9,1.1,6,.25,light);
            }
            break;
          case 'D':
            for(const x of [-20,6])link([x,s*20,1],[x,s*37,2],4,ochre);
            leaf(s,[[-32,31,2,1,.8],[-22,32,2,7,6],[16,32,2,7,6],[32,26,2,4,5],[41,17,2,.8,1]],steel,ochre);
            for(let i=0;i<4;i++){
              const x=-19+10*i;
              plate(x,34*s,4,9.5,13,13,ochre);intake(x,34*s,10.6,6,8,4);
              plate(x,40.6*s,5,7,.5,1.6,light);
            }
            leaf(s,[[8,35,2,1,.3],[24,35,2,6,4],[37,29,2,4,3],[47,19,2,2,2],[49,13,2,.45,.5]],ochre,black);
            break;
          case 'F':
            for(const a of [s>0?0:Math.PI]){
              arc(-6,0,1,42,44,a+.12,a+2.98,2.6,2.4,ink,light,11);
              arc(-6,0,1,35,38,a+.42,a+2.62,1.1,1,gold,light,-10);
            }
            for(const x of [-22,10])link([x,13*s,1],[x,40*s,1+s*10],1.8,violet);
            break;
          case 'G':
            leaf(s,[[-49,26,4,.25,.25],[-39,25,5,4,2],[-27,20,6,5,3],[-8,14,4,6,2],[8,8,2,3,1],[21,5,1,.3,.15]],black,ochre);
            pod(s,-44,19,5,4.8,39,black,ochre);
            leaf(s,[[-30,46,5,.2,.15],[-23,36,5,3,1.1],[-17,27,5,4,1.7],[-8,13,4,3,1],[0,8,1,.2,.1]],ochre,black);
            break;
          case 'I':
            arc(0,0,0,42,42,s>0?.06:Math.PI+.06,s>0?Math.PI-.06:tau-.06,4.2,3.7,white,light);
            for(let i=-2;i<=2;i++){
              const a=i*.57,x=42*Math.sin(a),y=42*s*Math.cos(a);
              link([x*.42,y*.42,2],[x,y,1],1.65,teal);
              rim(x,y,3,4.6,1,steel);rim(x,y,4,3.8,1,gold);rim(x,y,5,2.7,.62,light);
            }
            break;
          case 'J':
            for(const f of sides){
              const wing=Array.from({length:17},(_,i)=>{
                const t=i/16;
                return [f*(4+t*29),11+t*30,2+f*t*11,.35+10*Math.sin(Math.PI*t)**.8,.36+.9*Math.sin(Math.PI*t)];
              });
              if(f<0)wing.reverse();
              const start=faces.length;
              leaf(s,wing,[165,75,135],gold);
              for(const face of faces.slice(start))if(face.color[0]===165)face.mat=3.36;
            }
            break;
          case 'K':
            leaf(s,[[-45,26,4,.15,.2],[-28,20,3,6,2],[-14,15,3,6,2.6],[10,9,1,3,2],[36,3,0,.25,.2]],wine,red);
            pod(s,-38,16,3,4,37,red,black);
            for(let i=0;i<2;i++)leaf(s,[[-31+9*i,36+4*i,6,.2,.12],[-22+8*i,24+4*i,5,3,1.3],[-7+6*i,15,3,3,1],[1+8*i,10,1,.25,.1]],red,wine);
            break;
          case 'L':
            for(let i=0;i<5;i++){
              const a=.17+i*.29;
              const stations=[[7,1],[26,3],[41,4],[48,5.8],[51,5.5],[54,3],[56,.34]];
              const rings=stations.map(([d,w])=>Array.from({length:16},(_,j)=>{
                const u=w*Math.cos(j*tau/16);
                return [-d*Math.cos(a)+u*Math.sin(a),s*(d*Math.sin(a)+u*Math.cos(a)),d*.14-2+w*.35*Math.sin(j*tau/16)];
              }));
              const start=faces.length;
              loft(rings,[bronze,teal,pearl,white,teal,jade]);
              for(const f of faces.slice(start))if(f.color===white||f.color===pearl)f.mat=3.39;
              for(const k of [0,8])for(let j=1;j<rings.length;j++)bar(rings[j-1][k],rings[j][k],.22,gold);
              bar(rings[2][4],rings[4][4],.32,jade);
            }
            break;
          }
        }
      }else if(id==='F-drive'){
        for(let i=0;i<3;i++){
          const a=Math.PI+tau*i/3,fin=[];
          for(const [x,r,w,h] of [[-41,14,1,.45],[-33,14,12,4],[-24,17,13,5],[-13,17,8,4],[-5,15,7,4],[11,10,7,3],[28,5,4,2],[54,.45,.42,.32]]){
            const d=r*(1+u*.45);
            fin.push(Array.from({length:20},(_,j)=>{
              const b=tau*j/20,v=w*Math.cos(b),t=d+h*Math.sin(b)-v*v*.033;
              return [x,v*Math.cos(a)+t*Math.sin(a),t*Math.cos(a)-v*Math.sin(a)];
            }));
          }
          loft(fin,[ink,black,ink,ink,ink,black,ink],true);
          for(const k of [1,9]){
            for(let j=1;j<6;j++){
              const a=fin[j][k],b=fin[j+1][k];
              bar(a,b,.34,u*6>j?violet:bronze);
            }
          }
          for(let j=0;j<14;j++){
            const at=t=>[-10+Math.sin(t*3)*1.7,Math.sin(t+a+u*.8)*11.7,Math.cos(t+a+u*.8)*11.7];
            bar(at(j*.132),at((j+1)*.132),.27,j%4?violet:core);
          }
          for(const k of [0,3,5,7,10,15])for(let j=1;j<fin.length;j++)
            bar(fin[j-1][k],fin[j][k],k===15?.67:.21,k===15?violet:gold);
        }
      }else if(id==='F'){
        const gem=Array.from({length:39},(_,i)=>-10*Math.cos(i*Math.PI/38));
        const start=faces.length;
        shell(gem.map(x=>[x-10,Math.sqrt(101-x*x),Math.sqrt(101-x*x)]),[violet],0,0,52);
        for(const panel of faces.slice(start)){
          const [x,y,z]=panel.p[0],phase=Math.sin(.68*x+.35*y+Math.sin(z*.63)*1.6);
          const glow=Math.exp(-((x+6)**2+(y+3)**2+(z-8)**2)*.043);
          panel.color=[Math.min(255,165+39*phase+103*glow),Math.min(255,94+33*phase+139*glow),255];
        }
        material(start,3.42);
        for(const s of sides)for(let i=0;i<52;i++){
          const at=t=>[10*Math.sin(t)-10,10*Math.cos(t)*.8,10*Math.cos(t)*s*.62];
          bar(at(i*tau/52),at((i+1)*tau/52),.21,[250,202,255]);
        }
        for(let i=0;i<3;i++){
          const a=Math.PI+tau*i/3;
          thruster(-32,7*Math.sin(a),7*Math.cos(a),2.8,violet);
        }
        shell([[-30,5,5],[-23,10,10],[-19,9,9],[-17,7,7]],[ink,gold,violet]);
        shell([[0,6,6],[1,7,7],[11,8,7],[33,4,3],[53,.24,.24]],[violet,ink,black,ink]);
        viewport([[14,2,1],[21,3,3],[32,2,2,0,-2],[41,.3,.4,0,-4]],0,5,smoke);
      }else if(id==='G-drive'){
        for(const s of sides){
          const sweep=10*u;
          const wing=[[-43+7*u,.3,.3,(34+sweep)*s,6+5*u],[-36+6*u,4,1.1,(29+sweep*.81)*s,2+3*u],[-29+4*u,7,1.6,(23+sweep*.43)*s],[-20,9,2,16*s],[2,5,1.7,10*s],[24,.4,.3,6*s]];
          shell(wing,[black,steel,black,black,steel],0,0,16);
          seam(wing,0,0,s,.29,gold);seam(wing,0,0,-s,.33,ochre);
          const tip=wing[0];
          bar([tip[0],tip[3],tip[4]],[tip[0]+1,tip[3],tip[4]],.64,warm);
          seam(wing,0,0,s*.69,.21,u>.3?warm:bronze);
        }
      }else if(id==='G'){
        const wing=[[-33,5,2],[-31,14,3.3],[-28,24,4],[-25,28,4.4],[-16,25,5],[-2,18,5],[12,12,4.8],[28,8,3],[46,.25,.25]];
        shell(wing,[black,warm,black,steel,black,black,black,steel],0,0,36);
        for(const s of sides){
          seam(wing,0,0,.48*s,.22,gold);seam(wing,0,0,s,.28,ochre);
          intake(-18,s*11,4.5,11,3);
          bar([-28,24*s,.4],[-31,s*5,.4],.72,warm);
          for(let i=0;i<7;i++){
            const y=s*(8+i*2.35),x=-31+i*.49;
            bar([x,y,.3],[x+.36,y+s*1.75,.3],1.04,ochre);
            bar([x-.7,y,.3],[x-.34,y+s*1.75,.3],.31,warm);
          }
          const chine=[[-27,2.6,1.4,18*s,3],[-18,3.2,1.8,18*s,3],[-5,2.2,1.55,13*s,3],[20,.48,.3,8*s,2]];
          shell(chine,[steel,black,black],0,0,12,.57);seam(chine,0,0,s,.23,gold);
          thruster(-33,7*s,0,2.35,warm);
        }
        viewport([[3,4,2],[12,7,4],[27,6,3,0,-1],[39,2,1,0,-3]],0,4,smoke);
        for(const [z,r,c] of [[4,7,steel],[5,6,black],[6,4.6,gold],[7,4,glass],[8,1.3,warm]])rim(-6,0,z,r,1.1,c);
      }else if(id==='H-drive'){
        const x=23+u*11;
        for(let i=0;i<4;i++){
          const a=(i+.5)*tau/4;
          link([16,15+6*Math.cos(a),6*Math.sin(a)],[x,15+7.3*Math.cos(a),7.3*Math.sin(a)],.7,gold);
        }
        collar(x-2,15,0,7.36,gold);
        for(let i=0;i<3;i++)collar(16+(1.6+u*2.6)*i,15,0,6.55,i===1&&u>.3?jade:bronze);
        shell([[13,6,6],[x-4,6,6],[x-3,7,7],[x,7,7],[x+.3,6,6],[x+.6,5,5],[x+1,4,4]],[steel,gold,black,gold,teal,jade],15);
        for(let j=0;j<12;j++)bar([14,15+6*Math.sin(j*tau/12),6*Math.cos(j*tau/12)],[x-3,15+6*Math.sin(j*tau/12),6*Math.cos(j*tau/12)],.21,gold);
      }else if(id==='H'){
        shell([[-39,8,8],[-33,10,10],[-28,10,10],[-15,10,10],[1,10,9],[14,9,8],[30,7,5],[43,3,2],[48,.25,.2]],[wine,white,wine,white,wine,wine,white,wine],-11);
        thruster(-47,-11,0,8,jade);
        viewport([[4,7,4],[17,8,6,0,-1],[31,6,4,0,-3],[43,1,1,0,-5]],-11,6,smoke);
        plate(-16,-11,9,23,12,2,white);intake(-21,-11,10,8,7);
        shell([[-31,4,4],[-26,5,5],[-11,5,5],[-9,6,6],[3,6,6],[6,6.5,6.5],[15,6.5,6.5]],[gold,black,gold,steel,bronze,black],15);
        thruster(-35,15,0,4,jade);
        plate(-11,5,0,14,21,6,steel);plate(-11,5,3,11,18,3,smoke);
        for(const s of sides){
          bar([-33,-11+s*8,-3],[8,-11+s*9,-3],.38,gold);
          for(let i=0;i<4;i++)bar([-28,-11+s*10,-1-i*.86],[-13,-11+s*10,-1-i*.86],.29,alloy);
        }
        collar(-23,15,0,5.55,gold);collar(-19,15,0,5.6,bronze);
        for(let i=0;i<4;i++)rim(-11,2*i+1,4.5,1.02,1.24,[65,135,91],8);
        for(let y=-1;y<12;y+=2.5){
          bar([-17,y,4.6],[-5,y,4.6],.33,gold);
          plate(-11,y+.8,4.55,7,1.25,.2,y>3?warm:jade);
        }
        for(const s of sides)for(let j=0;j<8;j++)plate(-27+j*4,-11+9.8*s,2,2.6,.55,2,warm);
      }else if(id==='I-drive'){
        const top=19+6*u;
        for(const s of sides){
          const y=(20+u*7)*s;
          for(const x of [-4,4])link([x,17*s,4],[x,y,4],.97,bronze);
          for(const [offset,r,col] of [[0,6,steel],[1,5.4,gold],[1.7,4.7,white],[2.2,3.2,teal],[2.7,2,u>.2?blue:glass]])
            rod([0,y+offset*s,2],[0,y+(offset+.86)*s,2],r,col,20);
        }
        rim(-6,0,14,4,2,steel);rim(-6,0,16,1.6,top-15,black);
        shell([[-12,2,2],[-10,3,3],[-1,3,3],[0,2.8,2.8],[1,2,2]],[gold,steel,black,warm],0,top);
      }else if(id==='I'){
        shell([[-31,10,10],[-29,14,13],[-22,17,15],[-12,18,16],[5,18,16],[12,17,14],[22,14,10],[31,9,6,0,-3],[35,2,2,0,-4]],[steel,white,teal,[66,117,113],white,teal,white,white],0,0,32,.79);
        viewport([[10,15,12],[15,16,12],[24,14,10,0,-2],[31,10,7,0,-5],[35,3,2,0,-8]],0,4,smoke);
        shell([[-34,7,7],[-33,9,9],[-32,9,9],[-30,9,9]],[white,gold,black]);
        intake(-17,0,15,10,8);
        collar(-33,0,0,9.35,bronze);
        for(const j of sides){
          bar([-35,j*6.7,-3],[-35,j*6.7,3],.44,gold);
          for(const x of [-4,4])bar([x,j*19,-5],[x,j*21,-14],.48,alloy);
          for(let i=0;i<4;i++)bar([-4,j*(19+i*.53),-6-2.3*i],[4,j*(19+i*.53),-6-2.3*i],.35,bronze);
        }
        plate(-35,0,0,1,8,1.27,black);plate(-35.55,0,0,.26,5,.57,warm);
        for(const s of sides){
          thruster(-32,s*17,-8,5);
          shell([[-27,5,5],[-23,6,6],[-16,6,6],[-14,6,6],[0,6,6],[5,5,5],[7,3,3]],[steel,white,gold,white,teal,steel],17*s,-8);
          for(const [d,r,col] of [[16,8,black],[18,7,steel],[19,6,gold],[20,5,white]])
            rod([0,d*s,2],[0,(d+1.2)*s,2],r,col,26);
          for(let i=0;i<8;i++)bar([5.6*Math.cos(i*tau/8),20*s,2+5.6*Math.sin(i*tau/8)],[5.6*Math.cos(i*tau/8),21.6*s,2+5.6*Math.sin(i*tau/8)],.44,bronze);
          bar([-23,11*s,13],[-8,11*s,13],.81,orange);
        }
      }else if(id==='J-drive'){
        for(const s of sides)for(const f of sides){
          const rows=[];
          for(let i=0;i<=18;i++){
            const t=i/18,x=f*(.2+t*41),reach=(32+9*u)*(1-t),bow=Math.sin(t*Math.PI);
            const inner=reach*.1,outer=reach*(1-.19*bow);
            rows.push([x,(outer-inner)*.5+.24,.24,s*(2+(inner+outer)/2),0]);
          }
          if(f<0)rows.reverse();
          const cloth=rows.map(([x,w,h,y])=>Array.from({length:22},(_,i)=>{
            const a=i*tau/22,v=y+w*Math.cos(a),d=Math.abs(v)/(34+9*u);
            const z=f*(d**1.36*(11+6*u)+1.4*Math.sin(a)**2);
            return [x,v,z+h*Math.sin(a)];
          }));
          const start=faces.length;
          loft(cloth,[[119,88,134]],true);
          material(start,3.36);
          for(const k of [0,4,7,11])for(let j=1;j<cloth.length;j++)
            bar(cloth[j-1][k],cloth[j][k],k===0||k===11?.31:.13,gold);
          const tip=[0,s*(34+9*u),f*(11+6*u)];
          bar([0,s*2,0],tip,.47,bronze);
          bar([f*41,0,0],tip,.08,alloy);
          bar(tip,[1,tip[1],tip[2]],.63,warm);
          for(const j of [5,10,14]){
            const v=cloth[j][5];
            bar([0,s*2,0],v,.18,gold);
            bar(v,tip,.12,u>.5?[255,194,255]:bronze);
          }
        }
      }else if(id==='J'){
        shell([[-43,2,2],[-33,3,3],[-12,4,4],[-9,6,6],[-5,6,6],[0,6,6],[5,6,6],[9,5,5],[27,5,5],[50,.2,.2]],[gold,steel,gold,black,bronze,black,gold,white,white]);
        thruster(-46,0,0,2.55);
        viewport([[14,3,2],[24,4,3],[31,3.7,3,0,-1],[43,.6,.4,0,-3]],0,4,smoke);
        for(let i=-8;i<9;i+=4)shell([[i,6.35,6.35],[i+1,6.35,6.35]],[gold]);
        for(const s of sides)for(let j=0;j<4;j++)plate(10+j*2,5*s,0,1.25,.5,2.25,warm);
      }else if(id==='K-drive'){
        for(const s of sides){
          const fin=[[-41,.32,.25,0,s*(24+5*u)],[-36,1.2,4,0,s*(20+4*u)],[-25,2,6,0,16*s],[-11,3,4,0,10*s],[17,.55,.32,0,4*s]];
          shell(fin,[wine,red,wine,wine],0,0,14);
          seam(fin,0,0,0,.36,alloy);seam(fin,0,0,.86,.25,warm);
          for(const j of sides){
            const path=[[-38,1,1,(2+14*u)*j,s*(17+u*4)],[-31,2,3,(3+10*u)*j,s*(15+u*3)],[-16,1.4,3,(6+u*2)*j,10*s],[4,.3,.32,5*j,7*s]];
            shell(path,[steel,wine,red],0,0,10);
            seam(path,0,0,j,.27,u>.4?warm:alloy);
            link([-27,4*j,s*11],[-31,(3+10*u)*j,s*(15+u*3)],.74,gold);
            bar([-38,(2+14*u)*j,s*(17+u*4)],[-33,(3+11*u)*j,s*(15+u*3)],.55,u>.2?warm:steel);
          }
        }
      }else if(id==='K'){
        shell([[-35,5,14],[-28,7,15],[-19,8,12],[-3,7,10],[12,6,8],[32,5,5,0,-1],[49,.35,.3,0,-5]],[steel,black,wine,wine,red,wine],0,0,16,.52);
        for(const z of [-9,0,9]){
          thruster(-40,0,z,4.32);collar(-35,0,z,4.86,bronze);
        }
        for(const s of sides){
          const rail=[[-34,1.2,1.2,6*s,7],[-18,1.9,1.65,8*s,7],[1,1.6,1.45,7*s,6],[24,.76,.5,5*s,2],[37,.23,.22,3*s,-1]];
          shell(rail,[steel,wine,red,wine],0,0,12,.47);seam(rail,0,0,.82*s,.24,white);
        }
        viewport([[10,5,4],[23,5,4,0,-1],[39,3,3,0,-6],[46,.6,.5,0,-9]],0,5,smoke);
        for(const s of sides){
          for(const z of [-4,3]){
            bar([-28,s*7,z+2],[12,s*6,z],1.32,black);
            for(let j=0;j<8;j++)bar([-26+j*4,s*(8.25-j*.1),z+2-j*.2],[-23+j*4,s*(8.2-j*.1),z+2-j*.2],.68,warm);
            bar([-30,s*8,z+4],[12,s*6,z+2],.86,wine);
          }
          bar([-28,s*6,-7],[18,s*4,-5],.82,steel);
        }
      }else if(id==='L-drive'){
        for(let i=-5;i<=5;i++){
          const spread=Math.min(1,Math.max(0,u*1.5-.1*Math.abs(i)));
          const a=i*.251+Math.sign(i)*.05*Math.min(Math.abs(i),u*5),rows=[];
          for(const [d,w,h,z] of [[4,1,.7,1],[13,1.55,2,4],[22,2.7,2.1,7],[33,4,1.8,9],[38,4.4,1.4,9],[40,4.7,1,8],[41,4.6,.45,7]]){
            rows.unshift([-d*Math.cos(a),w*Math.cos(a),h,d*Math.sin(a),z+spread*d*.22]);
          }
          // Fan tips sweep out from the root. Cross-sections stay normal to each rib.
          const rings=rows.map(([x,w,h,y,z])=>Array.from({length:14},(_,j)=>{
            const v=w*Math.cos(j*tau/14)/Math.cos(a);
            return [x+v*Math.sin(a),y+v*Math.cos(a),z+h*Math.sin(j*tau/14)];
          }));
          const start=faces.length;
          loft(rings,[gold,spread>.07?jade:teal,pearl,white,bronze,steel]);
          for(const f of faces.slice(start))if(f.color===white||f.color===pearl)f.mat=3.39;
          for(let j=1;j<5;j++)bar(rings[j][3],rings[j+1][3],.16,j===1&&spread>.33?jade:gold);
          for(const k of [0,7])for(let j=1;j<rings.length;j++)bar(rings[j-1][k],rings[j][k],.29,gold);
        }
      }else if(id==='L'){
        shell([[-18,4,4],[-13,9,6],[-9,10,7],[-6,11,8],[6,11,8],[20,10,7],[32,7,6],[43,3,3],[47,.2,.2]],[teal,gold,steel,pearl,white,pearl,white,gold]);
        thruster(-22,0,-1,4,jade);
        viewport([[11,5,3],[19,8,5],[31,6,4,0,-1],[43,1,1,0,-5]],0,5,glass);
        for(const s of sides)bar([13,9*s,3],[39,4*s,2],.55,gold);
        for(const [z,r,col] of [[7,8,bronze],[8,7,gold],[9,6,pearl],[10,5,white]])rim(1,0,z,r,1,col);
      }else if(id==='A-drive'){
        for(const j of sides){
          const y=j*(18+u*4);
          shell([[-31,.44,.56,y+6*j,6+u*4],[-26,.64,2.25,y+3*j,5+u*2],[-17,.75,2,y,4],[-10,.31,.52,15*j,3]],
            [red,steel,white],0,0,8,.46);
          bar([-29,y+5*j,6+u*3.5],[-17,y,4.3],.3,u>.4?blue:alloy);
          // Telescoping wing spars clear the nacelles before a high-speed pass.
          const tip=j*(23+u*15);
          const blade=[[-36+11*u,.2,.22,tip,2],[-26+5*u,2.9,1.3,tip-3*j,1.7],[-17,3,1.5,18*j,1.3],[-9,.3,.24,13*j,1.5]];
          shell(blade,[red,white,steel],0,0,12,.52);
          seam(blade,0,0,j,.37,u>.18?blue:alloy);
          link([-21,16*j,2],[-27+6*u,tip-j*3,2],.89,red);
          for(let i=0;i<3;i++)bar([-19+i*3,14*j,4.6],[-16+i*3,(15+u*2)*j,3.8],.44,u>.3?blue:steel);
        }
      }else if(id==='B-drive'){
        for(const s of sides){
          const path=[[12,34],[19,33],[27,31],[34,27],[41,21],[47,15]];
          for(let i=1;i<path.length;i++){
            const point=([x,y])=>[x,y*s,(47-x)*.086+.7];
            bar(point(path[i-1]),point(path[i]),.56,u>=i/6?violet:gold);
          }
          const x=44+9*u,y=s*(16-7*u);
          link([35,s*25,1],[x,y,1],.96,gold);
          shell([[x-6,1,1,4*s],[x-1,1.6,1.45],[x+2,.65,.65,-2*s]],[teal,u>.15?violet:pearl],y,1,12);
        }
        const a=u*5.4;
        for(let j=0;j<3;j++){
          const t=a+j*tau/3;
          const at=(r,d)=>[-17+Math.cos(t+d)*r,Math.sin(t+d)*r,12.55];
          bar(at(9,0),at(9,.42),.44,u>.1?[209,151,255]:warm);
          bar(at(8.8,0),at(6.4,.28),.22,gold);
        }
        rim(-17+2*Math.cos(a),2*Math.sin(a),13.75,1.55,.28,u>.1?[222,192,255]:blue,20);
      }else if(id==='C-drive'){
        for(const j of sides)for(let i=0;i<5;i++){
          const lift=Math.max(0,Math.min(1,2*u-.24*i));
          const y=j*(18+lift*2.6),z=10.81+lift*4;
          const root=[-22+i*2.1,22*j,6],edge=[root[0]-lift*(5-i),j*(26+lift*(8-i)),7+lift*3];
          const corners=[root,edge].map(([x,y,z])=>[ [x-1,y,z+.72],[x+1,y,z+.72],[x+1,y,z-.72],[x-1,y,z-.72] ]);
          loft(corners,[i===4?orange:steel]);
          bar(root,edge,.83,alloy);
          bar([root[0],root[1],7],[edge[0],edge[1],edge[2]+.9],.47,lift>.3?warm:steel);
          bar([-22+i*2.1,y,9],[-22+i*2.1,y,z],.42,steel);
          plate(-22+i*2.1,y,z,1.48,8,.62,steel);
          block(-22+i*2.1,y,z+.32,.55,6,.15,u>(i+.5)/5?warm:iron);
        }
      }else if(id==='D-drive'){
        for(const j of sides){
          const tip=[50+6*u,j*(15-9*u),2];
          link([31,21*j,5],[tip[0]-3,tip[1],6],1.53,orange);
          link([31,21*j,-5],[tip[0]-3,tip[1],-4],1.53,orange);
          plate(tip[0]-2,tip[1],1,6,4,14,ochre);
          for(const z of [-4,1,6])bar([tip[0],tip[1],z],[tip[0]+2,tip[1]-j*2,z],.92,u>.15?jade:steel);
        }
        for(const j of sides)for(const x of [-5,25]){
          const y=j*(11-3.2*u);
          bar([x,16*j,1],[x,y,1],1.2,alloy);
          plate(x,y,1,4,2,10,orange);block(x,y-j,1,3,.33,7,black);
          block(x,y,6.1,2,1.2,.27,u>.15?warm:steel);
        }
      }else if(id==='A'){
        // Slim porcelain bow, exposed keel and two separated knife-edge tails.
        const bow=[[-23,2.8,2.5],[-18,4,3.4],[-6,5.8,4],[1,6.8,4.8],[12,8.6,6],[22,8,5.4],[32,6.1,4.1],[45,3.2,2],[55,.21,.28]];
        shell(bow,[steel,black,steel,white,white,white,white,white]);
        viewport([[13,3.6,1],[17,6,3.38],[25,6.2,3.98],[34,4.3,3.2],[42,1.63,1]],0,4.1);
        for(const j of sides){
          const rows=[[-54,.21,.28,10],[-44,1.55,1.8,11.2],[-34,3.52,3.2,12.5],[-26,4.2,4.25,13.2],[-19,4.5,4.8,13],[-11,4.4,4.2,11],[-3,3.5,3.4,8],[6,1.9,2,6]];
          shell(rows.map(([x,w,h,y])=>[x,w,h,y*j]),[white,white,white,white,white,white,steel],0,0,16,.88);
          shell([[-39,.18,.26,10.4*j],[-33,1.44,1.2,10.3*j],[-28,1.82,1.62,10*j],[-23,1.62,1.54,10.1*j],[-20,.24,.34,10*j]],
            [steel,black,black,steel],0,2.42);
          for(let i=0;i<9;i++){
            const x=-36+i*1.5,y=j*(10.2+.08*i);
            bar([x,y-.52,4.12],[x+.38,y+.52,4.12],.28,blue);
          }
          // Aft slit sits on the inner side of each split nacelle.
          for(const [r,c] of [[1.14,steel],[.88,black],[.65,blue],[.29,core]]){
            const y=j*(8.08+r*1.19);
            shell([[-42,.12,.12,1.7*j,-1],[-37,r,r*1.64,.9*j,-.6],[-32,r,r*2.13,0,0],[-28,r,r*1.6,0,.5],[-24,.22,.18,.9*j,1]],
              [c],y,1,12);
          }
          for(let i=0;i<5;i++)bar([-19+i*2.5,3*j,1],[-16+i*2.5,10*j,.2],.67,steel);
          bar([-21,3*j,1.7],[-8,10*j,2.8],.9,black);
          shell([[-25,.36,.22,24*j,1.1],[-22,3,.46,21*j,1],[-16,4.9,.64,17*j]], [steel,white],0,0,8,.34);
          for(const k of [-1,1])bar([-18,2*j,3+k*.35],[-7,11*j,2+k*.35],.48,k<0?gold:steel);
          bar([-21,2.8*j,2.5],[-3,3.3*j,4],.5,gold);
          plate(10,8.32*j,0,5,.54,4.7,red);plate(10,8.64*j,0,4,.16,3.65,alloy);
          block(10,8.77*j,.25,1,.16,.79,steel);
          bar([43,2.65*j,1.2],[46,2.05*j,.8],.25,warm);
        }
        // A single diagonal stripe flows over the shoulder and follows the taper.
        const marks=[[-3,1.34],[1,1.39],[6,1.62],[12,2.04],[17,2.6],[22,2.89],[32,3.12],[40,3.25]];
        function paint([x,a],k){
          const i=bow.findIndex(p=>p[0]>=x),[x0,w,h]=bow[i-1],[x1,w1,h1]=bow[i];
          const t=(x-x0)/(x1-x0),v=a+k*(x>32?.08:.204);
          return [x,(w+.11+t*(w1-w))*Math.cos(v),(h+.11+t*(h1-h))*Math.sin(v)];
        }
        for(let i=1;i<marks.length;i++){
          const sample=t=>marks[i-1].map((v,k)=>v+t*(marks[i][k]-v));
          for(let j=0;j<4;j++)for(let n=-2;n<2;n++){
            const a=sample(j/4),b=sample((j+1)/4);
            face([paint(a,n/2),paint(a,(n+1)/2),paint(b,(n+1)/2),paint(b,n/2)],red);
          }
        }
        intake(-11,0,3.86,9,4.2,7);bar([-20,0,3.4],[-16,0,4],.7,blue);
      }else if(id==='B'){
        // Continuous crescent receiver with copper waveguides inside both horns.
        shell([[-39,11,2.6],[-37,13,3.35],[-33,16,4.4],[-24,22,6],[-14,23,6.8],[-5,14,5],[1,6,3]],[steel,pearl,pearl,pearl,pearl,teal],0,0,28,.66);
        plate(-39,0,0,1.5,22,4.9,teal);plate(-39.8,0,0,.6,20,3,black);
        for(let i=-12;i<=12;i++)block(-40.15,i*.72,0,.3,.56,1.75,blue);
        block(-40.34,0,0,.14,17,.56,core);
        for(const j of sides){
          const rows=[[-30,4,2.7,14],[-24,8,4.7,17],[-17,11,5.55,19.6],[-9,12.2,6.2,22],[-1,11.8,6.1,24],[6,9,5.7,27],[13,7.1,4.8,29],[20,5.45,3.56,29.5],[27,4,2.85,28.2],[34,2.65,1.8,25.2],[41,1.45,.91,20.3],[47,.18,.18,14.6]];
          shell(rows.map(([x,w,h,y])=>[x,w,h,j*y]),[pearl],0,0,24,.85);
          for(let i=3;i<rows.length;i++){
            for(const k of [-1,0,1]){
              const at=([x,w,h,y])=>[x,j*(y-w*(k?.94:1)),k*h*.41];
              bar(at(rows[i-1]),at(rows[i]),i>10?.23:k?.38:.7,k?gold:steel);
            }
          }
          intake(-10,22*j,6.07,13,5.2,10);
          plate(3,35.34*j,0,7.3,1.4,5.4,teal);plate(3,36.08*j,0,5.8,.26,4.48,gold);
          plate(3,36.26*j,0,4.8,.17,3.73,pearl);block(4,36.4*j,.5,1,.18,1.64,steel);
          for(let k=0;k<5;k++)bar([10+1.5*k,35.85*j,1.04],[10.6+1.5*k,36*j,-.84],.31,steel);
          bar([-34,3*j,4.4],[-26,3*j,6.2],.54,teal);
          bar([1,7*j,0],[11,7*j,0],.8,gold);
          bar([18,34.8*j,.5],[21,34.45*j,.5],.29,warm);
        }
        shell([[-12,6,4],[-3,7,5],[4,7.6,6.15],[12,7.9,5.3],[19,6.55,4],[23,4,2],[24,1,.55]],[steel,teal,teal,teal,black,teal]);
        viewport([[3,7.4,3],[9,8,5],[16,7.76,4.15],[21,6.24,3],[24,3.4,1.3],[25,.75,.55]],0,1.4,smoke);
        shell([[-5,4,1],[5,6,1.85],[11,6,1.9],[17,4.5,1.48],[21,1,.2]],[teal],0,5,12,.6);
        intake(7,0,6.84,4,5,4);
        for(const [z,r,h,c] of [[5,15,1.3,teal],[6.3,14,1,alloy],[7.3,13.5,.7,steel],[8,12.5,.6,gold],[8.6,12,.74,black],[9.34,11.8,1.45,gold],[10.79,10.6,.47,alloy],[11.26,10.2,.63,steel],[11.89,9.6,.22,black],[12.12,6.8,.42,gold],[12.54,6.1,.37,black],[12.91,4.9,.45,glass],[13.36,3,.31,glass]])rim(-17,0,z,r,h,c,48);
        for(let i=0;i<36;i++)rim(-17+11.2*Math.cos(tau*i/36),11.2*Math.sin(tau*i/36),10.8,.24,.15,steel,6);
      }else if(id==='C'){
        shell([[-46,7,7],[-39,11,10],[-16,12,11],[2,16,11],[15,14.6,10.8],[29,11,8],[40,8,5],[48,4.5,2.5],[50,1,.55]],
          [steel,white,white,white,white,white,white,steel],0,0,24,.55);
        viewport([[16,9.7,2.8],[21,11.4,6],[29,10.9,6.8],[37,9,5.6],[44,7,3.4],[48,4,1]],0,3.9);
        shell([[-38,7,2],[-33,8,3.5],[-12,8.5,4],[2,9,4],[7,8.4,2],[8,8,1]],[alloy,white,white,white,steel],0,10.6,16,.34);
        for(let i=-1;i<=1;i++){
          plate(6.48,i*5,12.74,2,4.86,3.3,black);plate(7.55,i*5,12.75,.42,3.55,1.94,smoke);
          block(7.81,i*5,12.64,.1,2.25,.99,warm);
          intake(-29+i*12+11,0,14.26,7,8,6);
        }
        plate(-46,0,0,2,13,14,black);
        plate(-47.14,0,-.88,.6,10,11,steel);
        block(-47.5,0,5,.3,5,.68,warm);
        for(let i=0;i<5;i++)block(-47.5,0,-5+i*1.8,.23,9,.37,black);
        for(const j of sides){
          const y=18*j;
          shell([[-40,8.5,8.5],[-37,9,9],[-32,9.6,9.6],[-25,10,10],[-18,10,10],[-11,10.55,10.55],[-4,10,10],[2,5,6,-1*j],[15,2,3,-6*j]],
            [steel,white,white,white,orange,orange,orange,orange],y,0,32);
          thruster(-47,y,0,8.1);
          for(const x of [-37,-25,-11])rod([x,y,0],[x+.65,y,0],x===-37?9.45:x===-11?10.8:10.23,x===-11?steel:alloy,32);
          intake(-31,y,9.36,8,7,6);
          shell([[-10,3,5,21*j],[1,5,7,18*j],[12,5,7,15*j],[25,2.3,4,11*j],[33,.8,1,9*j]],[steel,white,white,white],0,-2,16,.58);
          for(const [off,r,h,c] of [[14,6.8,7,white],[21,6.35,.65,alloy],[21.65,5.85,.56,steel],[22.21,5.25,.34,orange],[22.55,4.71,.28,white]])rod([10,off*j,-1],[10,(off+h)*j,-1],r,c,24);
          for(let i=0;i<10;i++){
            const a=i*tau/10,x=10+5.47*Math.cos(a),z=-1+5.47*Math.sin(a);
            bar([x,22.16*j,z],[x,22.48*j,z],.25,alloy);
          }
          for(let i=-1;i<=1;i+=2)block(10+2.45*i,22.92*j,-1,.56,.26,3.3,steel);
          bar([1,20*j,6],[23,11*j,5.5],.9,orange);
          bar([21,14*j,-4],[26,12.47*j,-4],.45,warm);
          bar([-43,7*j,7],[-43,7*j,-7],.47,gold);
        }
      }else{
        // Offset bridge and open recovery cradle. Hull rails keep the bay visible.
        plate(-33,0,0,23,40,19,steel);
        plate(-33,0,10,19,25,1.8,black);
        plate(-45,0,0,3,19,18,black);
        plate(-47,0,-4,1,12,6,ochre);
        for(let i=0;i<4;i++)bar([-47.6,i*2.6-5,-6.5],[-47.6,i*2.6-3,-1.4],.79,black);
        for(let i=0;i<11;i++)rod([-45,-6+i*1.15,3],[-45,-5+i*1.15,3],3.8,alloy,16);
        for(const y of [-6,6]){
          bar([-49,y,3],[-46,y,3],1.77,steel);
          bar([-41,y,12],[-23,y,12],1.12,alloy);
        }
        intake(-32,0,11.25,10,8,6);
        for(const j of sides){
          const y=19*j;
          shell([[-46,6,9],[-40,8,11],[-26,8,11],[-18,8,11],[-12,7.3,8.1],[13,7,7.2],[18,7,7.2],[34,6.5,7],[44,6,6],[49,5,4.7]],
            [steel,ochre,ochre,ochre,ochre,steel,ochre,ochre,steel],y,0,12,.28);
          for(const z of [-5,5])thruster(-51,y,z,4.55,warm);
          for(const x of [-40,-19,14,35])plate(x,y,0,1.8,14.4,x<0?22:14.7,steel);
          plate(49.5,y,0,1,9,7,black);block(50.1,y,0,.3,5.6,1.87,warm);
          plate(-32,26.9*j,0,12,.87,12,steel);
          for(let i=0;i<3;i++){
            const x=-38+i*3.5;
            bar([x,27.44*j,-5],[x+4.6,27.44*j,5],1.01,ochre);
            bar([38+i*3,y-5,6.85-i*.36],[38+i*3,y+5,6.85-i*.36],.82,white);
          }
          for(const x of [-26,-4,22])intake(x,y,x< -20?11:7.52,9,6);
          for(const z of [-6,6])bar([-30,11*j,z],[35,11*j,z],.72,steel);
          for(let i=0;i<5;i++){
            bar([-41+i*4,12*j,11],[-37+i*4,12*j,15],.55,alloy);
            bar([-41+i*4,12*j,15],[-37+i*4,12*j,11],.48,steel);
          }
          for(const x of [-15,10,30]){
            plate(x,25.94*j,0,3.6,1.4,10,black);
            for(const z of [-3,0,3])bar([x,26*j,z],[x,27*j,z],.63,alloy);
          }
          plate(-20,19*j,11.63,3,13,2,steel);
          block(-20,19*j,12.7,1,8,.22,warm);
          bar([-41,12*j,15],[-21,12*j,15],.78,steel);
          plate(9,26*j,-1,11,.82,7,steel);block(9,26.52*j,0,7,.23,.65,warm);
          plate(36,7*j,-3,3,14,3,steel);
        }
        for(const [x,w,h,c] of [[-20,10,7,steel],[-10,16,6.9,alloy],[6,17,6.9,alloy],[23,4,6,steel],[27,6,4,gold],[33,4,2.6,steel]])
          rod([x,0,0],[x+w,0,0],h,c,24);
        for(const x of [-16,-11,-3,4,12,20,24])rod([x,0,0],[x+1,0,0],x===-11||x===20?7.75:7.2,x===-11||x===20?orange:steel,24);
        for(const y of [-3,3])bar([-19,y,6.6],[21,y,6.6],.32,gold);
        const cab=19;
        plate(-11,cab,11,23,12,6,steel);
        plate(-10,cab,16,24,13,7,ochre);
        viewport([[-14,6.8,3.5],[-6,7,4.45],[1,6.5,4],[6,5.7,2.9],[9,4.8,.8]],cab,16,smoke);
        for(const j of sides)bar([7,cab+5*j,14],[.1,cab+6.8*j,20.6],.36,ochre);
        plate(-9,cab,20.66,20,14,1.22,ochre);intake(-13,cab,21.2,6,7);
        for(const j of sides)bar([8,cab+j*3,14.7],[8,cab+j*1.6,14.7],.51,warm);
      }
      for(const panel of faces){
        const c=panel.color;
        if(panel.mat)continue;
        panel.mat=([warm,blue,core,jade].includes(c)||c[2]===255)?6:
          [glass,smoke].includes(c)?3.3:[steel,alloy,gold,black,iron].includes(c)?3.2:3.1;
      }
    }else if(id==='popgun'){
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
  const replacement=id=>id==='B'||id==='H';
  function get(id,deployment=0){
    if(id.endsWith('-max')&&!replacement(id[0])&&!meshes.has(id))meshes.set(id,get(id[0]).concat(build(id,0)));
    const key=id==='antenna'||id.endsWith('-drive')?id+deployment:id;
    if(!meshes.has(key))meshes.set(key,build(id,deployment));
    return meshes.get(key);
  }
  return {get,muzzle,replacement};
})();
