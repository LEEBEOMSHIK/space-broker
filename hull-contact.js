// 2D player hull. Keep the atlas in ship coordinates, including transparent
// channels between hulls. Only the two moving vanes change each frame.
const HullContact=(()=>{
  const extent=50,depth=22;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function mask({data,width,height}){
    const boxes=[],dx=100/width,dy=100/height;
    let last=new Map();
    for(let y=0;y<height;y++){
      const row=new Map();
      for(let x=0;x<width;){
        if(data[4*(y*width+x)+3]<128){x++;continue}
        const start=x++;
        while(x<width&&data[4*(y*width+x)+3]>=128)x++;
        const key=start*(width+1)+x;
        let box=last.get(key);
        if(!box){
          box=[start*dx-extent,y*dy-extent,x*dx-extent,0];
          boxes.push(box);
        }
        box[3]=(y+1)*dy-extent;row.set(key,box);
      }
      last=row;
    }
    return boxes;
  }
  function vane(hinge,amount,side){
    const [x,y,l,angle]=hinge,c=Math.cos(angle*amount),s=Math.sin(angle*amount);
    return [[3,-4],[-l*.74,-2],[-l,3],[-5,4]].map(([u,v])=>[x+c*u+s*v,side*(y-s*u+c*v)]);
  }
  // Rasterise only the small moving plates at the same sub-unit resolution.
  function addPlate(boxes,vertices){
    const ys=vertices.map(v=>v[1]),end=Math.max(...ys);
    for(let y=Math.min(...ys)+.25;y<end;y+=.5){
      let left=Infinity,right=-Infinity;
      for(let j=0;j<vertices.length;j++){
        const [x0,y0]=vertices[j],[x1,y1]=vertices[(j+1)%vertices.length];
        if((y0>y)===(y1>y))continue;
        const x=x0+(x1-x0)*(y-y0)/(y1-y0);
        left=Math.min(left,x);right=Math.max(right,x);
      }
      if(left<right)boxes.push([left,y-.25,right,y+.25]);
    }
  }
  function axes(span,pitch,bank){
    return [span/100*Math.cos(pitch*.36),span/100*Math.cos(bank*.83)];
  }
  function shape(body,span,hinge,extension,p){
    const boxes=body.slice();
    if(hinge&&extension>.01)for(const side of [-1,1])addPlate(boxes,vane(hinge,extension,side));
    const [sx,sy]=axes(span,p.pitch||0,p.bank||0),c=Math.cos(p.a),s=Math.sin(p.a);
    const bound=span*.78;
    // Distance to the union of opaque strips, in world units. Retain the
    // existing depth layer so background debris never hits the player.
    function nearest(x,y,z){
      const u=(c*x+s*y)/sx,v=(c*y-s*x)/sy;
      let best=Infinity,dx=0,dy=0;
      for(const box of boxes){
        const a=(u-clamp(u,box[0],box[2]))*sx;
        if(a*a>=best)continue;
        const b=(v-clamp(v,box[1],box[3]))*sy,d=a*a+b*b;
        if(d<best){best=d;dx=a;dy=b;if(!d)break}
      }
      const dz=z-clamp(z,-depth,depth);
      return {d:Math.sqrt(best+dz*dz),x:c*dx-s*dy,y:s*dx+c*dy,z:dz};
    }
    // Sweep in relative motion. The nearest distance is a safe step even
    // when a fast round crosses a thin wing entirely between two frames.
    function sweep(x,y,z,vx,vy,vz,limit,r){
      const speed2=vx*vx+vy*vy+vz*vz;
      const t=speed2?clamp(-(x*vx+y*vy+z*vz)/speed2,0,limit):0;
      if((x+t*vx)**2+(y+t*vy)**2+(z+t*vz)**2>(bound+r)**2)return null;
      const speed=Math.sqrt(speed2);
      let time=0;
      for(let i=0;i<96&&time<=limit;i++){
        const a=x+time*vx,b=y+time*vy,h=z+time*vz;
        const n=nearest(a,b,h),gap=n.d-r;
        if(gap<=.015){
          if(n.d>1e-6)return {time,nx:n.x/n.d,ny:n.y/n.d,nz:n.z/n.d,gap};
          const d=Math.hypot(a,b,h)||1;
          return {time,nx:a/d,ny:b/d,nz:h/d,gap};
        }
        if(!speed)return null;
        time+=gap/speed;
      }
      return null;
    }
    function trace(v,limit,r){
      return sweep(v.x-p.x,v.y-p.y,v.z-p.z,v.vx,v.vy,v.vz,limit,r)?.time??Infinity;
    }
    return {trace,sweep};
  }
  return {mask,axes,vane,shape};
})();
