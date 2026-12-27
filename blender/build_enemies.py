"""Blender 4.3 generator. blender -b -t 2 -P generate.py"""
from pathlib import Path
import math, json, struct, sys
import bpy
from mathutils import Vector
OUT = Path(__file__).resolve().parent
OPTIMIZED = '--optimized' in sys.argv
ASSETS=OUT/('optimized' if OPTIMIZED else 'enemies'); ASSETS.mkdir(exist_ok=True)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name, rgb, metal=.52, rough=.4, glow=0):
    mat=bpy.data.materials.new(name); mat.diffuse_color=(*rgb,1); mat.use_nodes=True
    s=mat.node_tree.nodes.get('Principled BSDF')
    s.inputs['Base Color'].default_value=(*rgb,1); s.inputs['Metallic'].default_value=metal; s.inputs['Roughness'].default_value=rough
    if glow:
        s.inputs['Emission Color'].default_value=(*rgb,1); s.inputs['Emission Strength'].default_value=glow
    return mat
def empty(name, location=(0,0,0), parent=None):
    o=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(o)
    if parent:o.parent=parent
    o.location=location;return o
def finish(name, mat, par, bevel):
    o=bpy.context.object;o.name=name
    if mat:o.data.materials.append(mat)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod=o.modifiers.new('Machined edge','BEVEL'); mod.width=bevel;mod.segments=1;mod.limit_method='ANGLE'
        mod.affect='EDGES'
    if par:
        loc, rot = o.location.copy(), o.rotation_euler.copy()
        o.parent=par;o.location=loc;o.rotation_euler=rot
    return o
def box(name, loc, size, mat, p, edge=.014, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot)
    bpy.context.object.scale=size;return finish(name,mat,p,edge)
def plate(name, loc, size, mat, p, chamfer=.12):
    w,d,h=size;x=w/2;y=d/2;z=h/2;c=min(x*.83,z*.83,chamfer)
    perimeter=[(-x+c,-z), (x-c,-z),(x,-z+c),(x,z-c),(x-c,z),(-x+c,z),(-x,z-c),(-x,-z+c)]
    verts=[(a,q,b) for q in [-y,y] for a,b in perimeter]
    faces=[tuple(reversed(range(8))),tuple(range(8,16))]+[(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o);o.parent=p;o.location=loc;o.data.materials.append(mat)
    bv=o.modifiers.new('Trim','BEVEL');bv.width=.008;bv.segments=1
    return o
def cyl(name,loc,r,d,mat,p,axis='x',n=10):
    rot={'x':(0,math.pi/2,0),'y':(math.pi/2,0,0),'z':(0,0,0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d,location=loc,rotation=rot)
    return finish(name,mat,p,.006)
def rod(name,a,b,r,mat,p,n=6):
    v=Vector(b)-Vector(a); midpoint=tuple((Vector(a)+Vector(b))/2)
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=v.length,location=midpoint)
    o=bpy.context.object;o.rotation_euler=Vector((0,0,1)).rotation_difference(v.normalized()).to_euler()
    return finish(name,mat,p,.002)
def palette(role):
    if role=='ranged': paint=(.21,.43,.50); lit=(.03,.95,.87); alt=(.29,.21,.07)
    elif role=='heavy': paint=(.41,.26,.38); lit=(1,.09,.028); alt=(.50,.24,.07)
    else: paint=(.34,.24,.12); lit=(1,.48,.04); alt=(.17,.24,.29)
    return dict(p=material('Ceramic shell',paint,.38,.54), s=material('Graphite panels',(.065,.088,.105),.49,.43),
        d=material('Recessed carbon',(.025,.036,.043),.28,.65), r=material('Machined aluminum',(.26,.31,.34),.68,.34),
        a=material('Role stripe',alt,.41,.52),e=material('Luminous channel',lit,.22,.31,1.38))
def bot(role,m,parent):
    heavy=role=='heavy'; k=2.65/2.02 if heavy else 1; w=1.20 if heavy else 1
    S=lambda v:(v[0]*w,v[1],v[2]); B=lambda n,l,s,u,p,e=.014,rot=(0,0,0):box(n,S(l),S(s),m[u],p,e,rot)
    P=lambda n,l,s,u,p,e=.12:plate(n,S(l),S(s),m[u],p,e)
    root=empty(role.upper(),parent=parent);root.scale=(k,k,k)
    body=empty('Torso',(0,0,1.34),root)
    P('Drive spine',(0,.035,-.005),(.55,.39,.59),'s',body)
    P('Chest armor',(0,-.174,.07),(.71,.20,.43),'p',body,.13)
    P('Upper chest inlay',(0,-.281,.143),(.49,.026,.19),'s',body,.05)
    B('Meter channel',(0,-.302,.149),(.35,.022,.028),'e',body,.005)
    B('Meter anchor',(0,-.306,.149),(.066,.035,.045),'a',body,.006)
    B('Black waist web',(0,0,-.30),(.38,.35,.17),'d',body)
    P('Pelvic housing',(0,.016,-.39),(.48,.34,.165),'p',body,.05)
    for side,key in [(-1,'L'),(1,'R')]:
        a=side; x=w*a
        B(key+' snub vent',(a*.215,-.29,.003),(.10,.03,.073),'a',body,.006)
        for i in range(3):B(key+' recess '+str(i),(a*.218,-.312,-.017+i*.019),(.063,.013,.008),'d',body,.002)
        B(key+' shoulder bracket',(a*.36,.03,.13),(.112,.27,.18),'r',body)
        B(key+' power pod',(a*.213,.224,.03),(.185,.19,.37),'s',body,.028)
        B(key+' rear window',(a*.221,.325,.092),(.075,.016,.102),'e',body,.013)
        B(key+' upper shell seam',(a*.238,-.208,.232),(.092,.14,.047),'r',body,.009)
        arm=empty('Arm_'+key,(x*.421,.008,1.49),root)
        P(key+' shoulder shell',(a*.022,.035,-.058),(.26 if not heavy else .31,.37,.30),'p',arm,.06)
        B(key+' shoulder tread',(a*.046,-.163,-.021),(.20,.027,.057),'a',arm,.009)
        cyl(key+' shoulder bearing',(x*.126,.053,-.081),.086,.032,m['r'],arm)
        B(key+' upper strut',(0,0,-.20),(.14,.19,.24),'s',arm)
        elbow=empty('Forearm_'+key,(0,-.007,-.319),arm)
        B(key+' elbow coupler',(0,0,.005),(.133,.154,.112),'d',elbow)
        if heavy or key=='R':
            P(key+' emitter shell',(0,-.045,-.133),(.23,.29 if heavy else .375,.249),'s',elbow,.055)
            P(key+' ceramic emitter face',(0,-.245 if not heavy else -.198,-.139),(.196,.10,.211),'p',elbow,.055)
            cyl(key+' emitter aperture',(0,-.306 if not heavy else -.265,-.14),.076,.075,m['d'],elbow,'y',10)
            cyl(key+' emitter halo',(0,-.357 if not heavy else -.304,-.14),.052,.021,m['e'],elbow,'y',10)
            B(key+' charge slit',(a*.120,-.123,-.095),(.025,.235,.035),'e',elbow,.005)
        else:
            P(key+' gauntlet',(0,-.036,-.149),(.177,.227,.244),'p',elbow,.041)
            B(key+' grab plate',(0,-.076,-.288),(.124,.15,.11),'d',elbow)
        leg=empty('Leg_'+key,(x*.143,.006,.965),root)
        B(key+' hip tube',(0,.002,-.028),(.155,.204,.14),'d',leg)
        P(key+' thigh plate',(a*.026,-.038,-.204),(.219,.24,.365),'p',leg,.052)
        B(key+' thigh runner',(a*.087,.115,-.198),(.051,.077,.265),'r',leg,.006)
        knee=empty('Shin_'+key,(0,-.026,-.423),leg)
        cyl(key+' exposed knee bearing',(0,.009,.002),.078,.201,m['r'],knee,'x')
        P(key+' knee cap',(0,-.117,-.019),(.217,.112,.16),'s',knee,.041)
        P(key+' shin armor',(a*.012,-.027,-.211),(.211,.229,.335),'p',knee,.05)
        B(key+' shin beacon',(a*.064,-.148,-.147),(.037,.018,.067),'e',knee,.006)
        B(key+' heel joint',(0,.039,-.371),(.145,.157,.14),'d',knee)
        P(key+' shoe',(0,-.036,-.461),(.228,.365,.16),'s',knee,.029)
        B(key+' toe protector',(0,-.213,-.434),(.199,.087,.108),'r',knee,.01)
        B(key+' foot seed line',(0,-.259,-.427),(.137,.015,.018),'a',knee,.002)
    B('Neck collar',(0,0,.352),(.29,.26,.12),'r',body)
    head=empty('Head',(0,-.028,1.784),root)
    P('Helmet',(0,.008,.003),(.414,.343,.441),'p',head,.103)
    P('Visor surround',(0,-.176,.039),(.375,.073,.158),'d',head,.04)
    if heavy:
        for i in range(3): P('Heavy lens '+str(i),((i-1)*.102,-.224,.057),(.072,.023,.07),'e',head,.012)
    else:
        B('Broken visor left',(-.089,-.225,.055),(.121,.03,.068),'e',head,.014,rot=(0,-.16,0))
        B('Broken visor right',(.089,-.225,.055),(.121,.03,.068),'e',head,.014,rot=(0,.16,0))
        B('Lower center micro-eye',(0,-.228,-.027),(.041,.026,.023),'e',head,.005)
    P('Shielded lower face',(0,-.153,-.101),(.29,.102,.127),'s',head,.034)
    B('Roof seam',(0,.035,.211),(.104,.24,.025),'r',head,.004)
    for a in [-1,1]:
        cyl('Helmet hinge',(a*w*.214,.029,.007),.102,.06,m['s'],head,'x',12)
        cyl('Metal bearing',(a*w*.25,.029,.007),.052,.025,m['r'],head,'x',10)
    return root
def hound(m,parent):
    root=empty('HOUND',parent=parent)
    spine=empty('Torso',(0,.045,.562),root)
    P=lambda n,l,s,u,p,e=.07:plate(n,l,s,m[u],p,e)
    B=lambda n,l,s,u,p,e=.014,rot=(0,0,0):box(n,l,s,m[u],p,e,rot)
    P('Core alloy rib',(0,.005,-.04),(.382,.755,.295),'s',spine)
    P('High bronze carapace',(0,.045,.068),(.432,.653,.23),'p',spine)
    B('Sensor inset',(0,.045,.185),(.207,.526,.041),'d',spine,.013)
    for i in range(4):
        B('Running copper stripe '+str(i),(0,-.15+i*.107,.212),(.151,.041,.02),'a',spine,.003)
    for a in [-1,1]:
        B('Side breathing bank',(a*.208,.031,-.018),(.052,.425,.15),'r',spine,.01)
        for i in range(3):B('Sawtooth recess '+str(i),(a*.240,-.099+i*.098,-.013),(.014,.049,.056),'d',spine,.003)
        B('Narrow sensor rail',(a*.241,.015,.067),(.016,.233,.033),'e',spine,.004)
    head=empty('Head',(0,-.466,.599),root)
    B('Neck block',(0,.074,-.02),(.25,.263,.18),'d',head)
    P('Face shell',(0,-.077,.001),(.294,.315,.263),'p',head,.073)
    P('Low snout',(0,-.234,-.053),(.225,.197,.153),'s',head,.04)
    B('Muzzle collar',(0,-.330,-.053),(.146,.03,.095),'r',head,.01)
    for a in [-1,1]:
        B('Triangulated cheek '+str(a),(a*.132,-.206,.014),(.062,.211,.107),'r',head,.01,rot=(0,-a*.21,0))
        B('Eye fin '+str(a),(a*.094,-.299,.018),(.077,.036,.036),'e',head,.008,rot=(0,-a*.21,0))
        B('Antenna ear '+str(a),(a*.11,-.045,.167),(.07,.091,.17),'s',head,.012,rot=(.39,a*.20,0))
    for label,y in [('Front',-.302),('Rear',.301)]:
        for a,key in [(-1,'L'),(1,'R')]:
            leg=empty('Leg_'+label+'_'+key,(a*.183,y,.583),root)
            cyl(key+' actuator',(a*.035,0,0),.102,.127,m['r'],leg,'x')
            hip_y=.083 if label=='Front' else -.074
            B(key+' servo plate',(a*.06,hip_y*.31,-.135),(.121,.16,.29),'p',leg,.023,rot=(hip_y*3.1,0,0))
            rod(key+' silver cable',(a*.12,0,-.059),(a*.12,hip_y,-.26),.026,m['r'],leg)
            shin=empty('Shin_'+label+'_'+key,(a*.06,hip_y,-.252),leg)
            cyl(key+' exposed joint',(0,0,.005),.065,.135,m['d'],shin,'x')
            B(key+' dampener',(0,-hip_y*.49,-.123),(.092,.113,.245),'r',shin,.021,rot=(-hip_y*4.55,0,0))
            P(key+' foot',(0,-hip_y-.044,-.278),(.155,.246,.105),'s',shin,.023)
            B(key+' alloy toe',(0,-hip_y-.15,-.271),(.129,.036,.047),'a',shin,.006)
    tail=empty('Tail',(0,.402,.552),root)
    B('Tail drive linkage',(0,.104,.047),(.12,.249,.105),'r',tail,.015,rot=(.25,0,0))
    B('Rear scanner',(0,.239,.077),(.096,.177,.085),'s',tail,.015,rot=(.13,0,0))
    B('Trailing band',(0,.324,.093),(.058,.022,.044),'e',tail,.005)
    return root
def crate(m, parent):
    root=empty('TRANSIT_CRATE',parent=parent)
    box('Compression hull',(0,0,.535),(1.26,.88,1.07),m['p'],root,.037)
    box('Base skid',(0,0,.085),(1.35,.96,.17),m['s'],root,.023)
    box('Raised seal lid',(0,0,1.025),(1.35,.96,.12),m['s'],root,.023)
    plate('Front panel',(0,-.445,.57),(1.09,.048,.63),m['r'],root,.12)
    plate('Front label inset',(0,-.48,.58),(.53,.034,.23),m['d'],root,.05)
    for a in [-1,1]:
        box('Wrap trim '+str(a),(a*.466,0,.56),(.094,.99,.85),m['s'],root,.02)
        box('Status lug '+str(a),(a*.467,-.506,.78),(.100,.053,.062),m['e'],root,.011)
        for i in range(3):
            box('Orange warning dash '+str(i),(a*(.28-i*.093),-.492,.58),(.052,.02,.115),m['a'],root,.001,rot=(0,-.45,0))
    return root
def rooftop(m,parent):
    root=empty('ROOFTOP_CONDENSER',parent=parent)
    for x in [-.46,.46]:
        box('Mount skid',(x,0,.075),(.18,.97,.15),m['s'],root,.016)
    box('Condenser shell',(0,0,.425),(1.32,.80,.67),m['p'],root,.041)
    box('Raised cap',(0,0,.765),(1.38,.86,.11),m['r'],root,.023)
    box('Fin baffle',(0,-.415,.424),(1.13,.074,.48),m['s'],root,.013)
    for x in [-.31,.31]:
        cyl('Front fan frame',(x,-.467,.421),.215,.06,m['d'],root,'y',12)
        cyl('Front fan center',(x,-.508,.421),.056,.03,m['r'],root,'y',8)
        for i in range(5):
            a=i*math.tau/5
            box('Fan blade',(x+.110*math.sin(a),-.509,.421+.11*math.cos(a)),(.063,.018,.135),m['r'],root,.007,rot=(0,a+.38,0))
    for side in [-1,1]:
        for j in range(5):
            box('Intake rail',(side*.677,.13,.247+j*.070),(.045,.405,.030),m['s'],root,.005)
    box('Service light',(.51,-.473,.697),(.11,.021,.037),m['e'],root,.004)
    return root
def column(m,parent):
    root=empty('STREET_RELAY',parent=parent)
    box('Raised concrete foot',(0,0,.104),(.71,.59,.205),m['r'],root,.025)
    box('Vented relay pedestal',(0,0,.775),(.56,.46,1.17),m['s'],root,.032)
    box('Canopy cover',(0,-.015,1.383),(.72,.58,.16),m['p'],root,.027)
    plate('Display inset',(0,-.252,1.079),(.416,.053,.41),m['d'],root,.055)
    box('Identification line',(0,-.286,1.162),(.291,.02,.034),m['e'],root,.002)
    for j in range(3):
        box('Protected access vent',(0,-.258,.461+j*.078),(.254,.031,.046),m['r'],root,.005)
    for x in [-.13,0,.13]:
        box('Display letter block',(x,-.286,1.057),(.074,.022,.052),m['a'],root,.005)
    cyl('Antenna insert',(.23,.13,1.72),.031,.56,m['r'],root,'z',7)
    cyl('Top relay node',(.23,.13,2.016),.044,.069,m['e'],root,'z',8)
    return root
def pack_materials():
    textureless=material('Vertex-painted Ceramo-metal',(.8,.8,.8),.47,.46)
    n=textureless.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Tint'
    textureless.node_tree.links.new(n.outputs['Color'],textureless.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    groups={}
    for o in [x for x in bpy.context.scene.objects if x.type=='MESH']:
        orig=o.data.materials[0]; shader=orig.node_tree.nodes.get('Principled BSDF')
        lit=shader.inputs['Emission Strength'].default_value>.01
        if not lit:
            attrib=o.data.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
            for v in attrib.data:v.color=orig.diffuse_color
            o.data.color_attributes.active_color = attrib
            o.data.materials[0]=textureless
        groups.setdefault((o.parent,lit),[]).append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for (parent, lit),parts in groups.items():
        for o in parts:
            bpy.context.view_layer.objects.active=o;o.select_set(True)
            for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
            o.select_set(False)
        for o in parts:o.select_set(True)
        bpy.context.view_layer.objects.active=parts[0]
        if len(parts)>1:bpy.ops.object.join()
        o=bpy.context.object;o.name=parent.name+('_Emitter' if lit else '_Armor')
        o.select_set(False)
def export(role,model):
    reset();m=palette(role);model(m,None)
    if OPTIMIZED:pack_materials()
    path=ASSETS/(role+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_apply=True,export_yup=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
    print('DELIVERABLE:',role,path.stat().st_size,flush=True)
def read_stats(file):
    data=file.read_bytes(); size,kind=struct.unpack_from('<II',data,12);j=json.loads(data[20:20+size].decode())
    access=j['accessors'];prims=[a for m in j['meshes'] for a in m['primitives']]
    return {'bytes':len(data),'triangles':sum(access[a['indices']]['count']//3 for a in prims),'drawCallsBeforeBatching':len(prims),'nodes':[a.get('name') for a in j['nodes'] if a.get('children')]}
def preview():
    reset();scene=bpy.context.scene
    for role,x in [('ranged',-2.0),('heavy',0),('hound',2.0)]:
        bpy.ops.import_scene.gltf(filepath=str(ASSETS/(role+'.glb')))
        base=next(o for o in bpy.context.selected_objects if o.parent is None)
        base.location.x=x;base.rotation_euler.z=math.radians(17 if role!='hound' else -39)
    ground=material('Stage',(.091,.12,.155),.13,.52)
    box('Stage',(0,0,-.064),(200,200,.1),ground,None,0)
    camera_data=bpy.data.cameras.new('Gallery'); camera=bpy.data.objects.new('Gallery',camera_data);scene.collection.objects.link(camera)
    camera.location=(3.3,-11.0,4.5);camera.rotation_euler=(Vector((0,0,1.2))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO';camera.data.ortho_scale=6.2;scene.camera=camera
    scene.render.engine='CYCLES';scene.cycles.samples=14;scene.cycles.use_denoising=False
    scene.render.resolution_x=1050;scene.render.resolution_y=610;scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Slate');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.21,.25,.33,1)
    for name,location,energy,color,scale in [
        ('Key',(-3,-4,6),850,(.76,.88,1),6),('Fill',(4,-1,4),640,(1,.73,.44),4),('Rim',(2,3,5),1250,(.22,.59,1),4)]:
        d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=scale
        o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=location;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(OUT/'enemy-art-preview.png');bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    export('ranged',lambda m,p:bot('ranged',m,p))
    export('heavy',lambda m,p:bot('heavy',m,p))
    export('hound',hound)
    export('crate',crate)
    export('condenser',rooftop)
    export('relay',column)
    manifest={a.stem:read_stats(a) for a in sorted(ASSETS.glob('*.glb'))}
    (OUT/('manifest-optimized.json' if OPTIMIZED else 'manifest.json')).write_text(json.dumps(manifest,indent=2)+'\n')
    if '--render-preview' in sys.argv:preview()
