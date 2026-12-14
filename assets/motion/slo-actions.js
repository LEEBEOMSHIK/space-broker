// Original additive motion tracks over the CMU takes. Clock is normalized to
// the current action. Distances use cm, angles use degrees. First and last
// poses are the same guard, so a held input cannot pop at the seam.
// time | hip travel xyz | pelvic turn, chest turn, pitch, bank | look down
//      | grip xyz | off-hand opening | lead foot travel (relative to plant)
const SloActions=(()=>{
  const clips={
    baton:[
      [0, -2,1,-3, 6,12,2,2,1, -3,7,-16, 12,0],
      [.135, -6,4,-7, 10,13,-5,6,-3, -8,4,-10, 23,0],
      [.265, -5,3,-4, -6,7,-7,7,-4, -11,6,3, 37,2],
      [.366, 1,-2,-2, -15,3,1,2,1, -3,6,8, 14,6],
      [.508, 7,-3,-5, -10,-8,9,-8,4, 4,0,2, -31,9],
      [.63, 6,-2,-8, -5,-14,12,-8,7, 4,-6,-3, -52,9],
      [.744, 3,0,-6, 4,-5,8,-1,3, 1,-4,-8, -27,7],
      [.895, -3,2,-1, 9,10,-1,4,-2, -5,4,-17, 3,1]
    ],
    coil:[
      [0, -4,4,-8, 13,21,7,4,4, -7,12,-19, 25,0],
      [.136, -5,5,-13, 13,18,9,8,2, -6,12,-19, 36,0],
      [.276, -6,6,-11, -5,-7,5,8,-2, -14,7,-2, 57,2],
      [.374, 3,4,-7, -13,-8,2,3,-3, -8,5,5, 28,8],
      [.52, 12,-4,-4, -18,-10,0,2,-5, 7,0,4, -39,14],
      [.619, 10,-5,-6, -11,-16,-4,7,-7, 12,-6,4, -68,14],
      [.715, 5,-2,-4, 2,-8,-2,6,-2, 8,-7,0, -48,14],
      [.84, -3,2,-3, 9,4,1,1,2, -1,2,-5, 3,6],
      [.93, -5,4,-6, 17,22,8,4,5, -8,9,-17, 21,0]
    ],
    moon:[
      [0, 1,-3,-6, -13,-16,8,-5,3, 5,-10,9, -16,0],
      [.118, -4,3,-9, -7,-12,4,2,0, -11,4,7, 42,3],
      [.237, 4,0,-4, -9,-6,-4,7,-2, 1,6,3, -8,9],
      [.32, 7,-4,-8, -10,-5,6,-3,4, 4,-2,-3, -38,10],
      [.43, 3,-4,-12, 6,-7,10,-10,7, 6,-6,-8, -56,10],
      [.532, -1,0,-8, 15,5,1,-4,2, 8,-4,-3, -8,10],
      [.637, 3,5,-2, 8,9,-9,6,-6, 0,3,9, 42,10],
      [.742, -2,6,-3, 0,4,-4,8,-4, -12,6,15, 55,9],
      [.87, -1,2,-8, -13,-23,3,4,2, -2,2,4, 17,4]
    ],
    gravity:[
      [0, -3,0,-8, 7,12,8,5,5, 1,7,-16, 0,0],
      [.116, -7,1,-15, 14,15,14,9,9, -1,9,-14, 0,0],
      [.228, -5,1,-6, 8,11,-1,7,-2, -6,7,-6, 0,2],
      [.348, -2,0,-3, -2,0,-6,0,-7, -10,-2,6, 0,6],
      [.416, 1,-2,-5, -14,-5,-4,-2,-6, -12,-3,6, 0,8],
      [.505, 7,-4,-8, -14,-10,8,-3,6, 1,0,2, 0,9],
      [.57, 9,-3,-8, -10,-4,6,4,7, 3,0,0, 0,9],
      [.655, 4,-2,-11, -4,1,-4,5,3, 1,0,0, 0,9],
      [.782, 0,0,-7, 3,4,-5,3,-5, -4,1,-5, 0,8],
      [.91, -4,1,-5, 9,12,2,5,1, -1,6,-12, 0,1]
    ]
  };
  for(const path of Object.values(clips))path.push([1,...path[0].slice(1)]);
  // Hermite interpolation with non-uniform key spacing. Keep tangents at
  // extrema and at the loop boundary horizontal, never overshoot a key.
  function sample(id,t){
    const keys=clips[id]||clips.baton;
    if(t>=1||t<0)t=0;
    const j=keys.findIndex(row=>row[0]>t);
    const a=keys[j-1],b=keys[j],d=b[0]-a[0],u=(t-a[0])/d;
    function slope(i,k){
      const l=keys[i-1],c=keys[i],r=keys[i+1];
      if(!l||!r)return 0;
      const x=(c[k]-l[k])/(c[0]-l[0]),y=(r[k]-c[k])/(r[0]-c[0]);
      return x*y<=0?0:2*x*y/(x+y);
    }
    const at=k=>a[k]+(b[k]-a[k])*u*u*(3-2*u)+d*u*(1-u)*((1-u)*slope(j-1,k)-u*slope(j,k));
    const rad=Math.PI/180;
    const advance=id==='coil'?.5:1;
    return {move:[advance*at(1),at(2),at(3)].map(n=>n/100),hip:at(4)*rad,turn:advance*at(5)*rad,
      tilt:at(6)*rad,bank:at(7)*rad,look:at(8)*rad,grip:[at(9),at(10),at(11)].map(n=>n/100),
      open:at(12)*rad,travel:at(13)/100};
  }
  return {sample};
})();
