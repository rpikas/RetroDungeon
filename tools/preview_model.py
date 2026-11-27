"""Renders a quick face preview of an exported GLB: blender -b --factory-startup --python tools\\preview_model.py -- body.glb [hair.glb ...] out.png"""
import sys, bpy, math
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
out = args[-1]
for f in args[:-1]:
    bpy.ops.import_scene.gltf(filepath=f)
objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
top = max(max((o.matrix_world @ Vector(c)).z for c in o.bound_box) for o in objs)
head = Vector((0, 0, top - 0.35))
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
bpy.context.scene.collection.objects.link(cam)
cam.data.lens = 85
cam.location = head + Vector((0, -2.2, 0.0))
cam.rotation_euler = (math.radians(90), 0, 0)
bpy.context.scene.camera = cam
for loc, e in (((1.5, -2, top), 400), ((-2, -2, top - .5), 150)):
    light = bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA"))
    light.data.energy = e
    light.location = loc
    bpy.context.scene.collection.objects.link(light)
bpy.context.scene.world = bpy.data.worlds.new("w")
bpy.context.scene.world.color = (0.25, 0.25, 0.28)
s = bpy.context.scene
s.render.engine = "BLENDER_WORKBENCH"; s.display.shading.light = "STUDIO"; s.display.shading.color_type = "TEXTURE"
s.render.resolution_x, s.render.resolution_y = 600, 700
s.render.filepath = out
bpy.ops.render.render(write_still=True)
