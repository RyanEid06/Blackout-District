"""Author the gameplay cover layout and hard-surface meshes in Blender 4.x.

Create from the authored design plus a current base-map footprint (snapshot optional):
  blender --background --python blender/build_district.py -- --base /tmp/district.json
Export again after editing placement volumes or template meshes:
  blender --background blender/Blackout-District-Layout.blend --python blender/build_district.py -- --export
Game axes are X right / +Z south; Blender Y points north. Only editable world
placers and the five mesh templates are exported; reference objects never ship.
"""
import argparse
import json
from pathlib import Path
import sys
import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
SCENE=ROOT/'blender/Blackout-District-Layout.blend'
RUNTIME=ROOT/'src/district-layout.js'

# x,z,width,depth,height. Values were placed around existing entrance throats,
# spawn lanes and deck ramps; do not place against a doorway to fill visual space.
PLACEMENTS=[
 ('NORTH • Intake garden','planter',-16.2,-13.0,3.35,1.45,.89),
 ('NORTH • Boulevard divider','checkpoint',4.75,-33.25,3.6,.82,1.08),
 ('NORTH • Exchange kiosk','utility',-11.25,-20.7,1.15,1.78,1.39),
 ('NORTHEAST • Polymer coolant bank','vent',17.0,-31.9,3.30,1.05,1.25),
 ('NORTHEAST • Reactor loading island','planter',24.8,-16.8,4.6,1.38,.91),
 ('EAST • Gridworks street bay','checkpoint',32.9,-5.2,3.8,.86,1.13),
 ('EAST • Signals planter','planter',38.6,29.1,3.6,1.32,.92),
 ('EAST • Loading vent','vent',21.7,5.5,3.9,1.05,1.11),
 ('SOUTHEAST • Hotel taxi island','planter',15.45,11.6,3.7,1.2,.85),
 ('SOUTHEAST • Service cutoff','checkpoint',12.1,29.5,1.02,3.2,1.14),
 ('SOUTH • Armored road divider','checkpoint',-5.85,33.8,3.37,.84,1.11),
 ('SOUTH • Freight chain','checkpoint',-6.1,14.25,2.55,.87,.95),
 ('SOUTHWEST • Transit shelters','utility',-18.5,12.65,3.6,.62,1.19),
 ('SOUTHWEST • Station switchgear','utility',-34.8,33.15,2.85,1.20,1.41),
 ('WEST • Shipping lane fence','checkpoint',-15.8,-2.5,3.8,.90,1.12),
 ('WEST • Sidewalk island','planter',-26.5,6.5,3.85,1.42,.86),
]
# Facade-only strips. The Metro opening spans z=20.7…26.9, leaving
# 1.05 m beyond each edge of its 4.1 m west ramp.
SIDE_STRIPS=[
 ('Municipal west frontage','rearBoundary',-32.05,-23.0,.84,16.0,28),
 ('Kiln east frontage','rearBoundary',30.8,-23.0,.62,16.0,30),
 ('Metro west frontage north','rearBoundary',-33.0,18.05,.50,5.30,23),
 ('Metro west frontage south','rearBoundary',-33.0,29.55,.50,5.30,23),
]
REARS=[
 ('Municipal service roof','rearBoundary',-22,-38.5,15.8,9,28),
 ('Kiln systems service alley','rearBoundary',22,-38.5,15.5,9,30),
 ('Warehouse west dead strip','rearBoundary',-41.5,-3.0,3.0,13.9,20),
 ('Metro rear service strip','rearBoundary',-23,39.35,18.2,7.3,25),
 ('Hotel south utility strip','rearBoundary',22.6,38.875,15.5,8.25,26),
 ('Signal lab east dead strip','rearBoundary',42.0,21.3,2.0,10.0,22),
 ('Gridworks absolute rear','rearBoundary',42.15,4,1.7,12.8,22),
]
PALETTE={
 'graphite':'#263646','mortar':'#68818e','slate':'#3c5263','rib':'#182329',
 'oxide':'#bc8154','warm':'#face7a','sea':'#78d9cd','grass':'#395652'
}
SHAPES={
 'checkpoint':[
  ('cast sole','rib',0,0,.13,1,1,.26,.017),('cast center','mortar',0,0,.60,.99,.95,.81,.014),
  ('slated crown','slate',0,0,.904,.99,.97,.19,.015)],
 'planter':[
  ('planter base','rib',0,0,.17,.95,.96,.34,.017),('cast body','mortar',0,0,.521,1,1,.73,.012),
  ('squared lip','slate',0,0,.88,.985,.98,.22,.013),('sedum bed','grass',0,0,.987,.89,.81,.026,.008)],
 'utility':[
  ('grouted sole','rib',0,0,.16,.96,1,.32,.021),('metal enclosure','graphite',0,0,.56,.99,.985,.88,.018),
  ('flat cap','slate',0,0,.947,1,1,.106,.019)],
 'vent':[
  ('foundation','rib',0,0,.166,1,1,.332,.019),('exchanger cabinet','slate',0,0,.54,1,.98,.86,.015),
  ('flat cap','mortar',0,0,.933,.96,1,.134,.013)]
}

def coll(title,parent):
 c=bpy.data.collections.new(title)
 if parent is not None: parent.children.link(c)
 return c

def rgb(code):
 code=code.lstrip('#')
 return tuple(int(code[i:i+2],16)/255 for i in (0,2,4))

def mat(name,color):
 item=bpy.data.materials.get(name) or bpy.data.materials.new(name)
 item.diffuse_color=(*rgb(color),1)
 return item

def box(name,loc,dims,collection,material,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 ob=bpy.context.object;ob.name=name;ob.dimensions=dims
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 for old in list(ob.users_collection): old.objects.unlink(ob)
 collection.objects.link(ob)
 ob.data.materials.append(material)
 if bevel:
  mod=ob.modifiers.new('machined edge','BEVEL');mod.width=bevel;mod.segments=1
 return ob

def place_boundary(spec,collection):
 name,style,x,z,w,d,h=spec
 ob=bpy.data.objects.get(name)
 if ob is None:
  ob=box(name,(x,-z,h/2),(w,d,h),collection,mat('non-visible boundary','#a74362'))
 else:
  ob.location=(x,-z,h/2);ob.dimensions=(w,d,h)
 ob.display_type='WIRE';ob.hide_render=True;ob['blackout_style']=style

def save():
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(SCENE))

def template_details(style):
 if style=='checkpoint':
  return [(f'paint stripe {i}','warm',x,side*.48,.60,.081,.017,.24,.004) for side in (-1,1) for i,x in enumerate((-.34,-.19,.19,.34))]
 if style=='planter':
  return [(f'rail {i}','sea',x,side*.489,.73,.15,.018,.04,.006) for side in (-1,1) for i,x in enumerate((-.28,.28))]
 if style=='utility':
  return [('service door edge','mortar',0,-.495,.63,.71,.010,.56,.008),('status bar','sea',0,-.499,.87,.58,.009,.044,.003),
          ('lock','warm',.31,-.5,.60,.079,.008,.11,.003),
          ('side status','sea',.494,0,.88,.012,.63,.045,.004)]
 return [('fan cassette','rib',0,side*.496,.52,.83,.008,.61,.003) for side in (-1,1)] + [
  (f'louver {i}','mortar',0,side*.5,.33+i*.08,.78,.01,.027,.004) for side in (-1,1) for i in range(6)]

def create(base_file):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 scene=bpy.context.scene
 reference=coll('01 • Existing district footprint',scene.collection)
 designs=coll('02 • Blender-authored street cover',scene.collection)
 forbidden=coll('03 • Rear exclusions | collision only',scene.collection)
 template_root=coll('04 • Geometry templates | unlinked instances',None)
 palette={k:mat(k,v) for k,v in PALETTE.items()}
 for style,shapes in SHAPES.items():
  template=coll('TEMPLATE • '+style,template_root)
  for label,key,x,y,z,w,d,h,bevel in [*shapes,*template_details(style)]:
   box(label,(x,y,z),(w,d,h),template,palette[key],bevel)
 for spec in [*REARS,*SIDE_STRIPS]:
  place_boundary(spec,forbidden)
 for name,style,x,z,w,d,h in PLACEMENTS:
  ob=bpy.data.objects.new(name,None);designs.objects.link(ob)
  ob.instance_type='COLLECTION';ob.instance_collection=bpy.data.collections['TEMPLATE • '+style]
  ob.location=(x,-z,0);ob.scale=(w,d,h);ob.empty_display_size=.2
  ob['blackout_style']=style
 if base_file:
  base=json.loads(Path(base_file).read_text())
  for group,color in [('world','#3b5064'),('elevated','#4f877f'),('parkourDecks','#6f6d51')]:
   material=mat(group,color)
   for rec in base[group]:
    low=rec.get('low') or 0
    hi=rec.get('h') or rec['y']
    if group!='world':low,hi=hi-.16,hi
    box(rec.get('label') or rec.get('kind','footprint'),(rec['x'],-rec['z'],(hi+low)/2),
        (rec['w'],rec['d'],hi-low),reference,material)
 for window in bpy.context.window_manager.windows:
  screen=window.screen
  for area in screen.areas:
   if area.type=='VIEW_3D':
    region=area.spaces.active.region_3d;region.view_distance=92;region.view_rotation=(1,0,0,0);region.view_perspective='ORTHO'
 save()

def export():
 dg=bpy.context.evaluated_depsgraph_get()
 meshes={}
 for style in SHAPES:
  groups={}
  for ob in bpy.data.collections['TEMPLATE • '+style].objects:
   # Evaluate the bevels even though templates are intentionally out of the scene tree.
   clone=ob.copy();bpy.context.scene.collection.objects.link(clone)
   evaluated=clone.evaluated_get(dg);mesh=evaluated.to_mesh();mesh.calc_loop_triangles()
   key=ob.data.materials[0].name
   verts=groups.setdefault(key,[])
   for tri in mesh.loop_triangles:
    for k in tri.vertices:
     pos=ob.matrix_world@mesh.vertices[k].co
     verts.extend(round(v,5) for v in (pos.x,pos.z,-pos.y))
   evaluated.to_mesh_clear();bpy.data.objects.remove(clone,do_unlink=True)
  meshes[style]=[[PALETTE[key],verts] for key,verts in groups.items()]
 street=[];boundaries=[]
 for ob in bpy.data.objects:
  style=ob.get('blackout_style')
  if not style:continue
  x,z=ob.location.x,-ob.location.y
  w,d,h=ob.dimensions if style=='rearBoundary' else ob.scale
  rec=dict(label=ob.name,x=x,z=z,w=w,d=d,h=h)
  if style=='rearBoundary':boundaries.append(dict(rec,kind=style,movementOnly=True))
  else:street.append(dict(rec,kind='cover',style=style))
 def js(data):
  return json.dumps(data,separators=(',',':'),ensure_ascii=False,default=float)
 RUNTIME.write_text('// Generated by Blender from blender/Blackout-District-Layout.blend.\n'+
   'export const streetCover='+js(street)+';\nexport const rearExclusions='+js(boundaries)+
   ';\nexport const coverMeshes='+js(meshes)+';\n',encoding='utf-8')

if __name__=='__main__':
 args=argparse.ArgumentParser()
 args.add_argument('--base');args.add_argument('--export',action='store_true')
 args.add_argument('--sync-side-strips',action='store_true',help='Update the four facade strips in the open Blender layout without rebuilding other scene content.')
 options=args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
 if options.sync_side_strips:
  if Path(bpy.data.filepath).resolve()!=SCENE.resolve():args.error('Open Blackout-District-Layout.blend before syncing side strips.')
  collection=bpy.data.collections['03 • Rear exclusions | collision only']
  for spec in SIDE_STRIPS:place_boundary(spec,collection)
  save()
 elif not options.export:create(options.base)
 export()
