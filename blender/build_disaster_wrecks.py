"""Original offline wrecks in Blender units: width 1.0, length 1.0, base y=0 after glTF conversion."""
from pathlib import Path
import math
import bpy

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
palette = {
    'Iron': (.073,.067,.059), 'Rubber': (.018,.017,.015), 'Oxide': (.265,.084,.041),
    'Empty cabin': (.013,.018,.019), 'Safety glass': (.15,.24,.23), 'Lamp reflector': (.42,.26,.16),
    'Smoked paint': (.12,.17,.17), 'Panel paint': (.41,.31,.16), 'Municipal paint': (.23,.29,.32),
    'Pale livery': (.61,.53,.35), 'Red lens': (.43,.027,.018)
}
mats = {}
for name, color in palette.items():
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color,1)
    m.roughness = .68 if name in ['Safety glass','Lamp reflector'] else .89
    m.metallic = .44 if name in ['Iron','Lamp reflector'] else .06
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = m.roughness
    shader.inputs["Metallic"].default_value = m.metallic
    mats[name] = m

def make(name, vertices, faces, material):
    # Coordinates are Three.js-style; Blender uses Z-up and negative Y forward.
    xyz = [(x,-z,y) for x,y,z in vertices]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(xyz, [], faces)
    mesh.update()
    o = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mats[material])
    return o

def band(name, rings, mat, caps=True):
    verts = []
    for y, half_w, low, high, bevel, shift in rings:
        ring = [(-half_w+bevel,low),(half_w-bevel,low),(half_w,low+bevel),
                (half_w,high-bevel),(half_w-bevel,high),(-half_w+bevel,high),
                (-half_w,high-bevel),(-half_w,low+bevel)]
        verts.extend((x+shift,y,z) for x,z in ring)
    quads = [(i+j,i+(j+1)%8,i+8+(j+1)%8,i+8+j) for i in range(0,len(verts)-8,8) for j in range(8)]
    if caps:
        quads.extend([tuple(range(8)),tuple(reversed(range(len(verts)-8,len(verts))))])
    return make(name,verts,quads,mat)

def box(name,x,y,z,w,h,d,mat):
    return band(name,[(y-h/2,w/2,z-d/2,z+d/2,min(w,d)*.12,x),(y+h/2,w/2,z-d/2,z+d/2,min(w,d)*.12,x)],mat)

def wheel(name, x,y,z,r,depth,mat):
    n=12
    v=[(x+a*depth/2,y+math.sin(t*math.tau/n)*r,z+math.cos(t*math.tau/n)*r*.54)
       for a in [-1,1] for t in range(n)]
    f=[(t,(t+1)%n,(t+1)%n+n,t+n) for t in range(n)]
    return make(name,v,[*f,tuple(reversed(range(n))),tuple(range(n,2*n))],mat)

specs = [
 ('BurnedInterceptor','Smoked paint',False,.82,.995),
 ('EvacuationVan','Panel paint',True,.77,.995),
 ('AbandonedTaxi','Municipal paint',False,.78,.94),
]
for index,(name,paint,van,hood,roof) in enumerate(specs):
    shell = bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(shell)
    baseline=set(bpy.context.scene.objects)
    band('Lower chassis',[(.13,.40,-.47,.47,.05,0),(.32,.49,-.49,.49,.068,0),(.43,.50,-.47,.48,.055,0)],'Iron')
    band('Stamped fenders and doors',[(.34,.49,-.47,.48,.055,0),(.60,.50,-.475,.486,.083,0),(.66,.464,-.46,.463,.075,0)],paint)
    band('Folded hood',[(.64,.448,-.485,-.105,.061,0),(hood,.438,-.373 if not index else -.445,-.147,.087,.018)],'Oxide' if index==0 else paint)
    band('Rear deck',[(.63,.464,.257,.486,.057,0),(.762,.429,.230,.447,.062,-.011)],paint)
    bottom,top=(-.160,.338) if van else (-.176,.306)
    band('Open window apertures',[(.679,.402,bottom,top,.033,0),(.924,.329,-.059,.284 if van else .223,.04,.024)],'Empty cabin')
    band('Buckled cab roof',[(.908,.35,-.085,.288 if van else .208,.061,.022),(roof,.322,-.072,.263 if van else .184,.054,.045)],paint)
    # A ripped windshield retains only a few shattered sections, not a tinted box.
    make('Shattered windshield',[
        (-.405,.697,bottom-.005),(-.14,.703,bottom-.007),(-.217,.754,-.145),
        (-.09,.824,-.116),(-.298,.915,-.071),(.37,.692,bottom-.006),(.302,.909,-.071),(.211,.812,-.117)
    ],[(0,1,2),(0,2,3,4),(5,6,7)],'Safety glass')
    for s in [-1,1]:
        for z in [-.313,.328]:
            # One wheel is missing; the exposed hub sits low on the damaged side.
            if not (index==0 and s==1 and z<0):
                wheel('Deflated tyre',s*.424,.278,z,.255,.112,'Rubber')
                wheel('Bent steel rim',s*.476,.278,z,.143,.040,'Iron')
            wheel('Hub',s*.491,.278,z,.072,.018,'Oxide')
        for z in [-.066,.121,.309]:
            box('Frame pillar',s*(.354 if z<.3 else .374),.815,z,.063,.272,.034,paint)
        for z in [.021,.213]:
            box('Door handle',s*.487,.605,z,.026,.025,.061,'Iron')
        box('Coarse rocker strip',s*.471,.299,.014,.048,.055,.435,'Oxide')
        box('Unlit tail housing',s*.31,.563,.487,.185,.088,.018,'Iron')
        if s==1 or index!=0: box('Cracked rear lens',s*.31,.564,.494,.131,.059,.011,'Red lens')
        box('Empty lamp bucket',s*.329,.569,-.483,.218,.111,.026,'Empty cabin')
        if s<0 or index==2: box('Dirty headlamp reflector',s*.33,.560,-.498,.163,.068,.012,'Lamp reflector')
        if index:
            box('Service livery',s*.494,.49,.062,.013,.077,.42,'Pale livery')
    box('Exposed radiator',0,.533,-.453,.51,.201,.058,'Iron')
    for r in range(5):
        box('Radiator fin',0,.46+r*.035,-.491,.48-r*.021,.009,.018,'Oxide')
    box('Pushed-in bumper beam',-.05,.342,-.475,.75,.085,.052,'Iron')
    box('Rear bumper',.03,.352,.466,.87,.083,.057,'Iron')
    if index==2: box('Ruined taxi roof light',.086,.969,.087,.27,.055,.096,'Lamp reflector')
    if index==0:
        make('Ripped steel edge',[(.036,.65,-.468),(.358,.64,-.47),(.38,.781,-.423),(.293,.737,-.419),(.179,.796,-.397)],[(0,1,2,3,4)],'Oxide')
    pieces=list(set(bpy.context.scene.objects)-baseline)
    for o in pieces:
        o.parent=shell
    # Collapse drawables by material, preserve a named variant root for selection.
    groups = {mat: sorted((o for o in pieces if o.data.materials[0] == mat), key=lambda o:o.name) for mat in mats.values()}
    for mat in mats.values():
        members=groups[mat]
        if not members: continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in members:o.select_set(True)
        bpy.context.view_layer.objects.active=members[0]
        if len(members)>1:bpy.ops.object.join()
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.normals_make_consistent(inside=False)
        bpy.ops.object.mode_set(mode='OBJECT')
        members[0].name=name+' / '+mat.name

output=Path(__file__).resolve().parent.parent/'src'/'district-kit'/'disaster-wrecks.glb'
bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',use_selection=False)
print(output)


