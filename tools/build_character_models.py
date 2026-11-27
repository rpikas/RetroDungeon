"""Builds the Eldoria character GLB models with MPFB (MakeHuman for Blender).

Run:  blender -b --factory-startup --python tools\\build_character_models.py [-- male female]
Needs the MPFB extension and the MakeHuman CC0 asset packs (see docs\\Character-Model-Export-Guide.md).
"""
import os, sys, glob, traceback
import bpy, addon_utils

addon_utils.enable("bl_ext.blender_org.mpfb", default_set=True, persistent=True)
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService
from bl_ext.blender_org.mpfb.services.locationservice import LocationService

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "Adnd.Game", "Eldoria", "web", "models")
os.makedirs(OUT, exist_ok=True)
DATA = os.path.normpath(LocationService.get_user_data("."))
TARGETS = os.path.join(os.path.dirname(os.path.abspath(sys.modules["bl_ext.blender_org.mpfb"].__file__)), "data", "targets")


def asset(*parts):
    p = os.path.join(DATA, *parts)
    if not os.path.exists(p):
        raise FileNotFoundError(p)
    return p


BASE_ASSETS = [
    ("eyes", "Eyes", "eyes/high-poly/high-poly.mhclo"),
    ("lashes", "Eyelashes", "eyelashes/eyelashes01/eyelashes01.mhclo"),
    ("brows", "Eyebrows", "eyebrows/eyebrow001/eyebrow001.mhclo"),
    ("teeth", "Teeth", "teeth/teeth_base/teeth_base.mhclo"),
    ("tongue", "Tongue", "tongue/tongue01/tongue01.mhclo"),
]
HAIRS = ["short01", "short02", "short03", "short04", "bob01", "bob02", "long01", "ponytail01", "braid01", "afro01"]
BEARDS = ["wdg_scruffy_beard", "rehmanpolanski_beard_viking", "rehmanpolanski_moustache_viking",
          "grinsegold_beard_sigmund_wip", "culturalibre_faun_beard"]

# Each variant: macro overrides and/or targets as (relative target path, weight).
VARIANTS = {
    "weight_heavy": {"macro": {"weight": 1.0}},
    "weight_thin": {"macro": {"weight": 0.0}},
    "muscle_high": {"macro": {"muscle": 1.0}},
    "muscle_low": {"macro": {"muscle": 0.0}},
    "height_tall": {"macro": {"height": 1.0}},
    "height_short": {"macro": {"height": 0.0}},
    "age_old": {"macro": {"age": 1.0}},
    "race_african": {"race": {"african": 1.0, "caucasian": 0.0, "asian": 0.0}},
    "race_asian": {"race": {"african": 0.0, "caucasian": 0.0, "asian": 1.0}},
    "face_oval": {"t": [("head/head-oval", 1.0)]},
    "face_round": {"t": [("head/head-round", 1.0)]},
    "face_square": {"t": [("head/head-square", 1.0)]},
    "face_rectangular": {"t": [("head/head-rectangular", 1.0)]},
    "face_triangular": {"t": [("head/head-triangular", 1.0)]},
    "face_diamond": {"t": [("head/head-diamond", 1.0)]},
    "face_heart": {"t": [("head/head-invertedtriangular", 1.0)]},
    "nose_big": {"t": [("nose/nose-scale-vert-incr", 1.0), ("nose/nose-scale-horiz-incr", 1.0), ("nose/nose-scale-depth-incr", 1.0)]},
    "nose_small": {"t": [("nose/nose-scale-vert-decr", 1.0), ("nose/nose-scale-horiz-decr", 1.0), ("nose/nose-scale-depth-decr", 1.0)]},
    "nose_hooked": {"t": [("nose/nose-hump-incr", 1.0), ("nose/nose-curve-convex", 1.0), ("nose/nose-point-down", 1.0)]},
    "chin_strong": {"t": [("chin/chin-prominent-incr", 1.0), ("chin/chin-width-incr", 1.0), ("chin/chin-height-incr", 0.5)]},
    "chin_weak": {"t": [("chin/chin-prominent-decr", 1.0), ("chin/chin-width-decr", 1.0)]},
    "cheeks_high": {"t": [("cheek/l-cheek-bones-incr", 1.0), ("cheek/r-cheek-bones-incr", 1.0)]},
    "cheeks_full": {"t": [("cheek/l-cheek-volume-incr", 1.0), ("cheek/r-cheek-volume-incr", 1.0)]},
    "eyes_big": {"t": [("eyes/l-eye-scale-incr", 1.0), ("eyes/r-eye-scale-incr", 1.0)]},
    "eyes_small": {"t": [("eyes/l-eye-scale-decr", 1.0), ("eyes/r-eye-scale-decr", 1.0)]},
    "eyes_narrow": {"t": [("eyes/l-eye-height1-decr", 1.0), ("eyes/r-eye-height1-decr", 1.0),
                          ("eyes/l-eye-height2-decr", 1.0), ("eyes/r-eye-height2-decr", 1.0)]},
    "mouth_wide": {"t": [("mouth/mouth-scale-horiz-incr", 1.0)]},
    "mouth_full": {"t": [("mouth/mouth-upperlip-volume-incr", 1.0), ("mouth/mouth-lowerlip-volume-incr", 1.0)]},
    "mouth_thin": {"t": [("mouth/mouth-upperlip-volume-decr", 1.0), ("mouth/mouth-lowerlip-volume-decr", 1.0)]},
    "ears_pointed": {"t": [("ears/l-ear-shape-pointed", 1.0), ("ears/r-ear-shape-pointed", 1.0),
                           ("ears/l-ear-scale-incr", 0.5), ("ears/r-ear-scale-incr", 0.5)]},
    "brow_heavy": {"t": [("forehead/forehead-nubian-incr", 1.0), ("eyebrows/eyebrows-trans-down", 0.7)]},
    "forehead_high": {"t": [("forehead/forehead-scale-vert-incr", 1.0)]},
    "neck_thick": {"t": [("neck/neck-scale-horiz-incr", 1.0), ("neck/neck-scale-depth-incr", 1.0)]},
}


def target_path(rel):
    return os.path.join(TARGETS, rel.replace("/", os.sep) + ".target.gz")


def clear_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)


def add_asset(h, path, kind):
    return HumanService.add_mhclo_asset(path, h, asset_type=kind, subdiv_levels=0, material_type="GAMEENGINE",
                                        set_up_rigging=False, interpolate_weights=False, import_subrig=False,
                                        import_weights=False)


def make_human(gender, spec, hair=(), beards=()):
    macro = TargetService.get_default_macro_info_dict()
    macro["gender"] = gender
    macro["race"] = {"asian": 0.0, "caucasian": 1.0, "african": 0.0}
    macro.update(spec.get("macro", {}))
    if "race" in spec:
        macro["race"] = spec["race"]
    h = HumanService.create_human(mask_helpers=False, detailed_helpers=False, extra_vertex_groups=False, macro_detail_dict=macro)
    for i, (rel, w) in enumerate(spec.get("t", [])):
        TargetService.load_target(h, target_path(rel), weight=w, name="v%d" % i)
    if h.data.shape_keys:
        TargetService.bake_targets(h)
    parts = {}
    for name, kind, rel in BASE_ASSETS:
        parts[name] = add_asset(h, asset(*rel.split("/")), kind)
    for hr in hair:
        parts["hair_" + hr] = add_asset(h, asset("hair", hr, hr + ".mhclo"), "Hair")
    for b in beards:
        parts["beard_" + b] = add_asset(h, asset("clothes", b, b + ".mhclo"), "Clothes")
    return h, parts


def strip_helpers(h):
    """Removes MakeHuman helper geometry (everything not in the 'body' group)."""
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = h
    h.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    h.vertex_groups.active_index = h.vertex_groups["body"].index
    bpy.ops.mesh.select_mode(type="VERT")
    bpy.ops.object.vertex_group_select()
    bpy.ops.mesh.select_all(action="INVERT")
    bpy.ops.mesh.delete(type="VERT")
    bpy.ops.object.mode_set(mode="OBJECT")
    try:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except Exception as ex:
        print("normals clear skipped:", ex)
    bpy.ops.object.shade_smooth()


def coords(obj):
    return [tuple(v.co) for v in obj.data.vertices]


def add_shape(obj, name, pts):
    if obj.data.shape_keys is None or len(obj.data.shape_keys.key_blocks) == 0:
        obj.shape_key_add(name="Basis", from_mix=False)
    key = obj.shape_key_add(name=name, from_mix=False)
    key.value = 0.0
    key.slider_min = -1.0
    key.slider_max = 1.0
    for i, p in enumerate(pts):
        key.data[i].co = p


def shrink_images(limit=1024):
    for img in bpy.data.images:
        if img.size[0] > limit or img.size[1] > limit:
            img.scale(min(img.size[0], limit), min(img.size[1], limit))


def export(objs, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=False,
                              export_morph=True, export_skins=False, export_animations=False,
                              export_image_format="AUTO", export_yup=True)
    print("WROTE", path, os.path.getsize(path) // 1024, "KB")


def skin(h, name):
    HumanService.set_character_skin(asset("skins", name, name + ".mhmat"), h, skin_type="GAMEENGINE", material_instances=False)


def main(only=None):
    for sex, gender, skin_name in (("male", 1.0, "young_caucasian_male"), ("female", 0.0, "young_caucasian_female")):
        if only and sex not in only:
            continue
        clear_scene()
        variants = {}
        for vname, spec in ({} if os.environ.get("NOMORPH") else VARIANTS).items():
            h, parts = make_human(gender, spec)
            vc = {n: coords(p) for n, p in parts.items()}
            strip_helpers(h)
            vc["body"] = coords(h)
            variants[vname] = vc
            for o in [h] + list(parts.values()):
                bpy.data.objects.remove(o, do_unlink=True)
            print("VARIANT", sex, vname, flush=True)
        h, parts = make_human(gender, {}, hair=HAIRS, beards=BEARDS if sex == "male" else ())
        skin(h, skin_name)
        base_names = [n for n, _, _ in BASE_ASSETS]
        strip_helpers(h)
        h.name = "body"
        for n, o in parts.items():
            o.name = n
        for vname, vc in variants.items():
            add_shape(h, vname, vc["body"])
            for n in base_names:
                add_shape(parts[n], vname, vc[n])
        shrink_images()
        export([h] + [parts[n] for n in base_names], os.path.join(OUT, "body_%s.glb" % sex))
        for n, o in parts.items():
            if n.startswith("hair_") or n.startswith("beard_"):
                export([o], os.path.join(OUT, "%s_%s.glb" % (n, sex)))


if __name__ == "__main__":
    try:
        main(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else None)
    except Exception:
        traceback.print_exc()
        sys.exit(1)
