"""Original low-poly first-person gloves for the fictional game. Coordinates are game units."""
import bpy, math, pathlib, sys
from mathutils import Vector

args=sys.argv[sys.argv.index("--")+1:]
out=pathlib.Path(args[0]).resolve()
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name,color,rough,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 s=m.node_tree.nodes.get("Principled BSDF")
 s.inputs["Base Color"].default_value=(*color,1)
 s.inputs["Roughness"].default_value=rough;s.inputs["Metallic"].default_value=metal
 m.diffuse_color=(*color,1);return m

cloth=material("Glove fabric",(.11,.137,.183),.89)
rubber=material("Glove rubber",(.037,.046,.062),.83)
armor=material("Glove protection",(.105,.125,.156),.52,.12)
metal=material("Insert graphite",(.075,.10,.135),.49,.43)
mint=material("Kite green band",(.196,.47,.369),.55,.15)
acid=material("Volt lime band",(.61,.72,.105),.55,.15)

def group(name,parent=None):
 o=bpy.data.objects.new(name,None);bpy.context.scene.collection.objects.link(o);o.parent=parent
 return o

def to_b(v):x,y,z=v;return (x,-z,y)

def shape(group,name,xyz,scales,mat,tilt=0,beveled=False,z_twist=0):
 if beveled:
  bpy.ops.mesh.primitive_cube_add(size=2,location=to_b(xyz))
 else:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=7,location=to_b(xyz))
 o=bpy.context.object;o.name=name;o.scale=to_b((scales[0],scales[1],-scales[2]))
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if beveled:
  mod=o.modifiers.new("Rounded edge","BEVEL");mod.width=.009;mod.segments=1
  bpy.ops.object.modifier_apply(modifier=mod.name)
 else:
  for face in o.data.polygons:face.use_smooth=True
 o.rotation_euler.x=tilt;o.rotation_euler.y=z_twist;o.data.materials.append(mat)
 o.parent=group
 return o

def merge(g):
 # One game mesh per moving group, with separate inexpensive material slots.
 bpy.ops.object.select_all(action="DESELECT")
 parts=[o for o in g.children if o.type=='MESH']
 for o in parts:o.select_set(True)
 bpy.context.view_layer.objects.active=parts[0]
 bpy.ops.object.join()
 bpy.context.object.name=g.name+"Mesh"

def kit(name,volt):
 root=group(name+"Hands");main=group(name+"Main",root);support=group(name+"Support",root);insert=group(name+"Insert",root)
 shape(main,"Sleeve",(.12,-.30,.22),(.078,.082,.213),cloth,-.42)
 shape(main,"Main cuff",(.094,-.22,.113),(.075,.071,.086),armor,-.32,True)
 shape(main,"Main palm",(.061,-.13,.093),(.066,.091,.075),rubber,-.29)
 for i in range(3):
  shape(main,"Folded main finger",(.030,-.107-i*.033,-.026+i*.013),(.067,.019,.032),armor,z_twist=.08)
 shape(main,"Main thumb",(.071,-.055,-.004),(.023,.025,.068),rubber,-.18)
 trail=-.14 if volt else 0
 shape(support,"Support sleeve",(-.17,-.286,.205+trail),(.084,.076,.224),cloth,-.48)
 shape(support,"Support cuff",(-.119,-.206,.082+trail),(.066,.062,.085),armor,-.32,True)
 shape(support,"Support palm",(-.084,-.140,.012+trail),(.059,.079,.079),rubber,z_twist=-.28)
 for i in range(3):
  shape(support,"Support fingers",(-.072+i*.025,-.085+i*.011,-.043+trail),(.019,.032,.057),armor)
 pos=(.0,-.259,-.101 if volt else .058)
 shape(insert,"Insert button",pos,(.048,.023,.049),metal,beveled=True)
 shape(insert,"Insert color stripe",(0,pos[1]-.021,pos[2]),(.049,.009,.050),acid if volt else mint,beveled=True)
 for g in (main,support,insert):merge(g)

kit("Kite",False);kit("Volt",True)
bpy.ops.export_scene.gltf(filepath=str(out/"first-person.glb"),export_format="GLB",export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/"First-Person-Workshop.blend"))
