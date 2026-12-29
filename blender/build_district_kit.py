"""Original reusable fictional city modules, sized for the Afterglow walls. Visual only."""
import bpy, pathlib, sys, math
out=pathlib.Path(sys.argv[sys.argv.index("--")+1]).resolve()
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name,c,rough=.69,metal=.1,emit=0):
 a=bpy.data.materials.new(name);a.diffuse_color=(*c,1);a.use_nodes=True
 s=a.node_tree.nodes.get("Principled BSDF")
 for k,v in [('Base Color',(*c,1)),('Roughness',rough),('Metallic',metal),('Emission Color',(*c,1)),('Emission Strength',emit)]:s.inputs[k].default_value=v
 return a
steel=mat("Dusty oxide steel",(.13,.19,.23),.51,.44)
casing=mat("Black painted frame",(.049,.075,.087),.64,.25)
brick=mat("Stained reclamation concrete",(.23,.26,.29),.89)
glass=mat("Opaque cold blackout glazing",(.066,.143,.183),.29,.23)
amber=mat("Emergency amber strip",(.99,.50,.158),.39,.08,1.8)
cyan=mat("Backup terminal light",(.186,.63,.73),.36,.05,1.15)

def group(name):
 x=bpy.data.objects.new(name,None);bpy.context.scene.collection.objects.link(x);return x

def box(g,label,x,y,z,w,h,d,m,bevel=.015,tilt=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y));o=bpy.context.object;o.name=label
 o.scale=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  b=o.modifiers.new("Soft edges","BEVEL");b.width=bevel;b.segments=1;bpy.ops.object.modifier_apply(modifier=b.name)
 o.rotation_euler.y=tilt;o.parent=g;o.data.materials.append(m)
 return o
def join(g):
 bpy.ops.object.select_all(action='DESELECT')
 pieces=list(g.children)
 for o in pieces:o.select_set(True)
 bpy.context.view_layer.objects.active=pieces[0];bpy.ops.object.join()
 bpy.context.object.name=g.name+"MaterialMesh"

g=group("Storefront")
box(g,"Lintel",0,2.18,0,2.52,.39,.16,steel)
box(g,"Awning",0,2.34,.29,2.68,.13,.76,casing)
for x in (-1.12,1.12):box(g,"Jamb",x,1.05,.02,.20,2.10,.18,casing)
for x in (-.56,.56):box(g,"Closed panel",x,1.19,-.02,1.03,1.74,.09,glass)
box(g,"Under-awning glow",0,2.22,.31,2.19,.035,.06,amber);join(g)

g=group("DoorFrame")
for x in (-.61,.61):box(g,"Side",x,1.08,0,.12,2.16,.13,steel)
box(g,"Header",0,2.16,0,1.36,.14,.13,steel)
for x in (-.61,.61):box(g,"Lit strip",x,1.83,.075,.035,.34,.021,cyan)
join(g)

g=group("WindowFrame")
for x in (-.67,.67):box(g,"Posts",x,.75,0,.11,1.5,.10,casing)
for y in (.035,.76,1.43):box(g,"Sill",0,y,0,1.45,.10,.15,steel)
box(g,"Opaque glazing",0,.75,-.04,1.30,1.30,.045,glass);join(g)

g=group("ServiceVent")
box(g,"Vent surround",0,.45,0,.89,.73,.09,casing)
for i in range(6):box(g,"Pressed louver",0,.20+i*.095,.058,.77,.047,.055,steel,bevel=.004)
join(g)

g=group("LandingRail")
for x in (-.61,0,.61):box(g,"Slim square upright",x,.47,0,.065,.94,.065,steel)
for y in (.34,.94):box(g,"Rail",0,y,0,1.35,.057,.066,casing)
box(g,"Amber marker",.38,.94,.04,.30,.035,.035,amber);join(g)

g=group("UtilityBox")
box(g,"Stamped cabinet",0,.42,0,.66,.84,.26,steel)
box(g,"Access door",0,.46,.14,.55,.63,.045,casing)
box(g,"Service lamp",.17,.63,.173,.12,.061,.015,cyan)
for i in range(4):box(g,"Lower perforation",-.18+i*.12,.19,.167,.07,.029,.015,steel)
join(g)

g=group("DamagedFacade")
box(g,"Panel",0,.46,0,1.32,.89,.105,brick)
for i in range(6):
 box(g,"Staggered split",-.52+i*.16,.49-i*.036,.061,.24,.025,.018,casing,tilt=.21)
box(g,"Exposed conduit",.27,.52,.071,.050,.71,.053,steel,tilt=.20)
join(g)

bpy.ops.export_scene.gltf(filepath=str(out/"district-kit.glb"),export_format="GLB",export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/"District-Kit-Workshop.blend"))
