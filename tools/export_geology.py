"""Rebuild the compact synchronous terrain source from an edited slo-geology.blend."""
import bpy,json
from pathlib import Path
out=Path(bpy.data.filepath).with_suffix('.js')
data={}
palette=[]
graph=bpy.context.evaluated_depsgraph_get()
for ob in bpy.context.scene.objects:
    name=ob.get('geology')
    if not name:continue
    obj=ob.evaluated_get(graph)
    mesh=obj.to_mesh()
    try:
        if name in data:raise ValueError('Duplicate geometry '+name)
        verts=[[round(v,5) for v in p.co] for p in mesh.vertices]
        if name=='terrace':
            # The final row/column is a repeated boundary in the editable tile.
            lookup={(round(x/4),round(y/4)):z for x,y,z in verts}
            if len(lookup)!=169 or any(abs(z-lookup[i%12,j%12])>.0001 for (i,j),z in lookup.items()):
                raise ValueError('Terrace grid edges must meet')
            data[name]=[lookup[i,j] for i in range(12) for j in range(12)]
            continue
        mesh.calc_loop_triangles()
        remap=[]
        for m in mesh.materials:
            desc=[list(m['rgb']),m['surface']]
            if desc not in palette:palette.append(desc)
            remap.append(palette.index(desc))
        rows=[]
        for tri in mesh.loop_triangles:
            if tri.area<1e-9:continue
            rows.append([remap[tri.material_index],*tri.vertices])
        data[name]=[verts,rows]
    finally:obj.to_mesh_clear()
data['materials']=palette
output='// Generated from slo-geology.blend by tools/export_geology.py. Local coordinates in metres.\nconst SloGeology='+json.dumps(data,separators=(',',':'))+';\n'
out.write_text(output,encoding='utf8')
print('Geology slots',len(data)-1,'bytes',len(output))
