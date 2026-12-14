/* UV sheet for the equipment bay. Each cell is painted at 512 px; rivets, stamps
   and wear stay attached to their individual panels as the pressure doors travel. */
const CabinFinish=(()=>{
  let sheet;
  function texture(){
    if(sheet)return sheet;
    sheet=document.createElement('canvas');sheet.width=2048;sheet.height=1024;
    const g=sheet.getContext('2d');
    let seed=380129;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function path(points){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()}
    function panel(x,y,w,h,r,top,bottom){
      const points=[[x+r,y],[x+w-r,y],[x+w,y+r],[x+w,y+h-r],[x+w-r,y+h],[x+r,y+h],[x,y+h-r],[x,y+r]];
      const grad=g.createLinearGradient(x,y,x+w*.35,y+h);grad.addColorStop(0,top);grad.addColorStop(1,bottom);
      path(points);g.fillStyle=grad;g.fill();g.strokeStyle='#10191ce0';g.lineWidth=5;g.stroke();
      g.strokeStyle='#e6e9d281';g.lineWidth=2;g.beginPath();g.moveTo(x+2,y+h-r);g.lineTo(x+2,y+r+1);g.lineTo(x+r+1,y+2);g.lineTo(x+w-r,y+2);g.stroke();
    }
    function bolt(x,y,r=5){
      const dot=(dx,dy,size,col)=>{g.fillStyle=col;g.beginPath();g.arc(x+dx,y+dy,size,0,Math.PI*2);g.fill()};
      dot(0,1,r+1.8,'#10191c');dot(-.5,-.8,r,'#b6b6a9');dot(.2,.2,r*.72,'#6e7674');
      g.fillStyle='#313d3e';g.fillRect(x-r*.52,y-1,r*1.04,2);
    }
    function text(x,y,size,str,color='#e2d8b9'){
      g.fillStyle=color;g.font='bold '+size+'px "Arial",sans-serif';g.fillText(str,x,y);
    }
    function louvers(x,y,w,h,n){
      panel(x,y,w,h,7,'#3d4948','#222d30');
      for(let j=0;j<n;j++){const yy=y+9+j*(h-15)/n;g.fillStyle='#0c191d';g.fillRect(x+12,yy,w-24,5);g.fillStyle='#94a09b';g.fillRect(x+14,yy+5,w-28,1.7)}
    }
    for(let tile=0;tile<8;tile++){
      g.save();g.translate((tile%4)*512,Math.floor(tile/4)*512);g.beginPath();g.rect(0,0,512,512);g.clip();
      const floor=tile===0,leaf=tile===1||tile===2;
      g.fillStyle='#313d3e';g.fillRect(0,0,512,512);
      panel(6,5,500,501,18,floor?'#717978':leaf?'#c9c4ac':tile===4?'#94765b':'#838d87',floor?'#455256':leaf?'#878b81':tile===4?'#68503e':'#546264');
      if(floor){
        panel(29,31,454,450,19,'#526060','#424e51');
        for(let y=55;y<464;y+=23)for(let x=49;x<460;x+=36){
          const xx=x+(y%2)*13;g.fillStyle='#253437';g.fillRect(xx,y,18,4);g.fillStyle='#7b8380';g.fillRect(xx+1,y+4,16,2);
        }
        for(const x of [38,474])for(const y of [35,475])bolt(x,y,6);
      }else if(leaf){
        g.fillStyle='#294447';g.fillRect(16,41,480,73);g.fillStyle='#d09b56';g.fillRect(16,108,480,9);
        text(39,90,32,tile===1?'AFT':'02');text(329,85,14,tile===1?'PRESSURE':'INTERLOCK');
        panel(37,144,438,300,18,'#c4c0aa','#9a9c8d');
        for(let i=0;i<4;i++){g.fillStyle='#a4a797';g.fillRect(60,171+i*58,392,2)}
        text(59,426,19,tile===1?'◀  PORT':'STBD  ▶','#525e58');
      }else if(tile===3){
        louvers(33,46,446,206,16);panel(34,283,444,181,14,'#a2a596','#7c897f');
        text(62,331,26,'AIR RETURN','#465953');text(63,365,15,'FILTER   /   04','#465953');
        for(let i=0;i<9;i++){g.fillStyle='#42514e';g.fillRect(65+i*7,405,2+(i%3),22)}
      }else if(tile===4){
        text(37,87,34,'FIELD KIT');g.fillStyle='#e8cc9a';g.fillRect(41,101,427,5);
        louvers(45,144,418,142,10);panel(49,326,411,116,9,'#584d42','#413e39');text(72,396,32,'02  /  STOWAGE');
      }else if(tile===5){
        panel(28,35,455,435,14,'#263d43','#10252d');text(49,99,30,'HATCH CTRL','#95ded4');
        for(let j=0;j<4;j++){g.fillStyle='#446568';g.fillRect(52,153+j*52,380,7);g.fillStyle='#a9dcd0';g.fillRect(52,153+j*52,218-j*31,6)}
        text(50,411,25,'P   101.3   kPa','#96c2b8');
      }else if(tile===6){
        g.fillStyle='#bd884c';g.fillRect(16,397,480,62);
        for(let x=5;x<515;x+=46){path([[x,400],[x+21,400],[x+2,456],[x-19,456]]);g.fillStyle='#38413f';g.fill()}
        panel(35,42,439,295,24,'#919b95','#657477');louvers(83,92,335,174,11);
      }else{
        g.fillStyle='#3c565b';g.fillRect(22,65,467,87);text(38,128,57,'O₂');text(292,121,20,'RESERVE');
        panel(45,211,421,216,18,'#969c8d','#79877f');
        for(let j=0;j<4;j++){g.fillStyle='#586764';g.fillRect(76,251+j*36,310-j*36,4)}
      }
      // Wear is concentrated along fasteners, exposed edges and the direction of travel.
      for(let j=0;j<3500;j++){const x=rand()*512,y=rand()*512;g.fillStyle=rand()>.49?'#f4e6c71b':'#161c201d';g.fillRect(x,y,1+rand()*6,.8+rand())}
      for(let j=0;j<115;j++){const x=rand()*512,y=rand()*512;g.strokeStyle='#d6d6c03e';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+4+rand()*28,y-rand()*4);g.stroke()}
      for(const x of [23,489])for(const y of [24,488])bolt(x,y);
      g.restore();
    }
    return sheet;
  }
  function decal(q,corners,tile){
    const x=(tile%4)*512,y=Math.floor(tile/4)*512;
    q.face(corners,[170,176,162],-7);
    q.faces.at(-1).uv=[[1,1],[511,1],[511,511],[1,511]].map(([u,v])=>[(x+u)/2048,(y+v)/1024]);
  }
  // Affine triangle mapping on browsers that use the canvas-only renderer.
  function drawFace(ctx,xy,uv){
    const source=texture(),a=xy[0],u=uv[0];
    for(let i=1;i<xy.length-1;i++){
      const b=xy[i],c=xy[i+1],v=uv[i],w=uv[i+1];
      const du=(v[0]-u[0])*source.width,dv=(v[1]-u[1])*source.height;
      const eu=(w[0]-u[0])*source.width,ev=(w[1]-u[1])*source.height,det=du*ev-dv*eu;
      if(Math.abs(det)<.001)continue;
      const along=j=>((b[j]-a[j])*ev-(c[j]-a[j])*dv)/det;
      const across=j=>((c[j]-a[j])*du-(b[j]-a[j])*eu)/det;
      ctx.save();ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();ctx.clip();
      ctx.transform(along(0),along(1),across(0),across(1),a[0],a[1]);ctx.drawImage(source,-u[0]*source.width,-u[1]*source.height);ctx.restore();
    }
  }
  return {texture,decal,drawFace};
})();
