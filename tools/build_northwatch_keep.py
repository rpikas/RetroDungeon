"""Run with Blender: blender --background --python tools\\build_northwatch_keep.py -- path\\to\\keep.obj"""

import sys
from pathlib import Path

import bpy

if "--" not in sys.argv or len(sys.argv[sys.argv.index("--") + 1:]) != 1:
    raise SystemExit("Pass the source OBJ path after --")

source = Path(sys.argv[sys.argv.index("--") + 1]).resolve(strict=True)
output = Path(__file__).resolve().parents[1] / "Adnd.Game" / "Eldoria" / "web" / "models" / "northwatch_keep.glb"

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.wm.obj_import(filepath=str(source), forward_axis="NEGATIVE_Z", up_axis="Y")
for obj in bpy.context.scene.objects:
    if obj.type != "MESH":
        continue
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new("Preserve silhouette", "DECIMATE")
    modifier.ratio = 0.32
    bpy.ops.object.modifier_apply(modifier=modifier.name)
bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB")
print(f"Built {output}")
