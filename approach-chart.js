// The landing chart uses metre coordinates, with east (+x) to the right and north (-y) up.
const ApproachChart=(()=>{
  const bounds=Lander.sector,dx=bounds.maxX-bounds.minX,dy=bounds.maxY-bounds.minY;
  const base=document.createElement('canvas');base.width=268;base.height=180;
  const soil=base.getContext('2d');
  function position(u,v){
    return {x:bounds.minX+Math.max(0,Math.min(1,u))*dx,y:bounds.minY+Math.max(0,Math.min(1,v))*dy};
  }
  for(let v=0;v<base.height;v+=2)for(let u=0;u<base.width;u+=2){
    const p=position(u/base.width,v/base.height),z=Math.round(PlanetSurface.height(p.x,p.y)*5);
    soil.fillStyle=PlanetSurface.unsafeLanding(p.x,p.y)?'rgb('+[88+z,63+z,61+z]+')':'rgb('+[35+z,67+z,66+z]+')';
    soil.fillRect(u,v,2,2);
  }
  function intercept(g,p){
    if(g.contact||g.landingSpeed>=-.18)return null;
    // Integrate the chart scale down to the surface at unchanged velocity.
    const distance=Math.min(16,g.alt)+27*Math.atan(Math.max(0,g.alt-16)/27);
    const seconds=distance/-g.landingSpeed;
    return {x:p.x+g.vx*seconds,y:p.y+g.vy*seconds};
  }
  function draw(canvas,p,g){
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const xy=q=>[(q.x-bounds.minX)*w/dx,(q.y-bounds.minY)*h/dy];
    c.drawImage(base,0,0,w,h);c.lineWidth=1;c.strokeStyle='#91b7af32';
    for(let n=1;n<4;n++){c.beginPath();c.moveTo(w*n/4,0);c.lineTo(w*n/4,h);c.moveTo(0,h*n/4);c.lineTo(w,h*n/4);c.stroke()}
    const [x,y]=xy(p);
    if(g.target){
      const [tx,ty]=xy(g.target);
      c.strokeStyle='#ffcb79';c.lineWidth=2;c.beginPath();c.arc(tx,ty,6,0,2*Math.PI);c.stroke();
    }
    const meet=intercept(g,p);
    if(meet){
      const [ex,ey]=xy(meet);c.strokeStyle='#e2eff0';c.lineWidth=1;c.setLineDash([3,4]);c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke();c.setLineDash([]);
      c.beginPath();c.moveTo(ex-4,ey-4);c.lineTo(ex+4,ey+4);c.moveTo(ex+4,ey-4);c.lineTo(ex-4,ey+4);c.stroke();
    }
    c.save();c.translate(x,y);c.rotate(g.heading+Math.PI/2);c.beginPath();c.moveTo(0,-8);c.lineTo(5,5);c.lineTo(0,3);c.lineTo(-5,5);c.closePath();c.fillStyle='#a6ffed';c.fill();c.restore();
  }
  return {position,intercept,draw};
})();
