# Run in Blender background from the project root to assemble an editable lineup.
from pathlib import Path
import bpy

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
for i,name in enumerate(['ranged','heavy','hound','crate','relay','condenser']):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(root/'src/models/enemies'/f'{name}.glb'))
    source=[o for o in bpy.data.objects if o not in before]
    workshop=bpy.data.collections.new(name.title())
    bpy.context.scene.collection.children.link(workshop)
    for o in source:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        workshop.objects.link(o)
        if o.parent is None:
            o.location.x+=i*2.6-6.5
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/Blackout-Enemy-Workshop.blend'),compress=True)
