"""Render an illustrative layout proof from the saved editable district .blend."""
import bpy
from pathlib import Path
s=bpy.context.scene
s.render.engine='BLENDER_WORKBENCH'
s.display.shading.type='SOLID';s.display.shading.light='STUDIO';s.display.shading.color_type='MATERIAL'
s.display.shading.background_type='WORLD';s.display.shading.show_cavity=True;s.display.shading.show_shadows=False
s.display.shading.cavity_type='BOTH'
s.world=bpy.data.worlds.new('Layout preview world');s.world.color=(.035,.059,.086)

def material(name,rgb):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);return m

def cube(name,x,y,z,w,d,h,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.name=name;o.scale=(w,d,h);o.data.materials.append(m)
 return o

def label(body,x,y,z,size,m,align='CENTER'):
 data=bpy.data.curves.new(body,'FONT');data.body=body;data.size=size;data.align_x=align
 o=bpy.data.objects.new(body,data);s.collection.objects.link(o);o.location=(x,y,z);o.data.materials.append(m)
 return o
white=material('Type',(.85,.97,1.0));light=material('Street markers',(.24,.37,.46));lava=material('Rear strip hatch',(.68,.26,.32))
cube('City block floor',0,0,-.15,86,86,.25,material('Road',(.085,.125,.185)))
for x in [-42,42]:
 cube('Boundary',x,0,.01,.125,84,.03,light);cube('Boundary',0,x,.01,84,.125,.03,light)
for o in list(bpy.data.objects):
 if o.get('blackout_style')!='rearBoundary':continue
 x,y=o.location.x,o.location.y;w,d,_=o.dimensions
 # Layout status only; the running game omits these marks.
 for j in range(max(1,int(d/.65))):
  yy=y-d/2+.4+j*.65
  if yy>y+d/2:break
  cube('Restricted rear strip',x,yy,.01,w*.93,.12,.025,lava)
for k,x,z,h in [('Municipal',-22,-23,3.8),('Kiln Systems',21,-23,3.8),('Hotel',22,23,3.8),('Relay House',0,-4.2,3.8),
                 ('Metro / 07',-23,23.8,3.8),('Gridworks',34,4,4.7),('Warehouse',-33,-3,3.8),('Signal',37,21,3.8)]:
 label(k,x,-z-.65,h,1.33,white)
label('BLACKOUT DISTRICT',-42,47,0,3.55,white,'LEFT')
label('Blender-authored layout  /  Street cover + rear service boundaries',-41.9,44.7,0,1.29,white,'LEFT')
label('North ↑',38.0,45.8,0,1.5,white)
label('Textured blocks are real cover; red hatch is movement-only and omitted in-game.',-41.9,-46,0,1.23,white,'LEFT')
cam=bpy.data.cameras.new('Plan view');ob=bpy.data.objects.new('Plan view',cam);s.collection.objects.link(ob)
ob.location=(0,1.5,115);cam.type='ORTHO';cam.ortho_scale=101;s.camera=ob
s.render.resolution_x=1200;s.render.resolution_y=1200;s.render.resolution_percentage=100
s.render.filepath=str(Path(__file__).resolve().parents[1]/'evidence/District-Blender-Layout.png')
bpy.ops.render.render(write_still=True)
