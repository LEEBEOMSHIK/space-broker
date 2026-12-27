"""Editable Blender sources and UV handoff for the 2D fleet. Local nose axis +X."""
import bpy,json,pathlib,math
root=pathlib.Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
src=json.loads((root/'Library/deck-source.json').read_text())
out={}
for design,parts in src.items():
    collection=bpy.data.collections.new('Flagship '+design)
    bpy.context.scene.collection.children.link(collection)
    for index,part in enumerate(parts):
        key=design+'-'+str(index)
        verts=[]; faces=[]; uvs=[]; ids=[]; palette=[]
        for i,face in enumerate(part['mesh']):
            n=len(face[0])
            if n<3: continue
            faces.append(list(range(len(verts),len(verts)+n)))
            verts.extend(face[0]);ids.append(i)
            uvs.extend(face[2] if len(face)>2 and face[2] else [(0,0)]*n)
            palette.append(tuple(int(min(255,max(0,x))//16) for x in face[1][:3]))
        mesh=bpy.data.meshes.new(key)
        mesh.from_pydata(verts,[],faces);mesh.update()
        obj=bpy.data.objects.new(key+' '+part['name'],mesh)
        collection.objects.link(obj)
        uv=mesh.uv_layers.new(name='Deck')
        materials={}
        for j,poly in enumerate(mesh.polygons):
            color=palette[j]
            if color not in materials:
                label='metal-'+str(color)
                mat=bpy.data.materials.get(label) or bpy.data.materials.new(label)
                mat.diffuse_color=[((x+.45)/16)**2.2 for x in color]+[1]
                materials[color]=len(mesh.materials);mesh.materials.append(mat)
            poly.material_index=materials[color]
            for k in poly.loop_indices:uv.data[k].uv=(uvs[k][0],1-uvs[k][1])
        for frame,pose in [(1,part['rest']),(40,part['open'])]:
            obj.location=(pose[0]*.01,(ord(design)-66)*4+pose[1]*.01,0)
            obj.rotation_euler.z=pose[2]
            obj.keyframe_insert(data_path='location',frame=frame)
            obj.keyframe_insert(data_path='rotation_euler',frame=frame)
        deck=[]
        for j,p in enumerate(mesh.polygons):
            f=part['mesh'][ids[j]]
            if len(f)>3 and f[3]: continue
            coords=[list(mesh.vertices[k].co) for k in p.vertices]
            tex=[[uv.data[k].uv.x,1-uv.data[k].uv.y] for k in p.loop_indices] if len(f)>2 and f[2] else None
            deck.append([ids[j],coords,tex])
        out[key]=deck
bpy.context.scene.frame_end=40
bpy.context.scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Tools/Decks.blend'),compress=True)
(root/'Library/deck-unity.json').write_text(json.dumps(out))
