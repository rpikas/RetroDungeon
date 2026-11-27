# Character model export guide (MakeHuman / MPFB -> GLB)

Goal: produce realistic head/body models with face and body shape keys that the game can load in
`Adnd.Game\Eldoria\web\models\`.

## 1. Install the tools
1. Install Blender 4.x LTS from https://www.blender.org/download/ (free).
2. Download MPFB2 (the MakeHuman plugin for Blender) from https://static.makehumancommunity.org/mpfb.html
   (download the add-on zip, not the source).
3. In Blender: Edit > Preferences > Add-ons > Install from Disk, pick the zip, enable "MPFB".
4. In the MPFB panel (sidebar, press N, tab "MPFB"), open "Assets" and click "Download assets" to
   fetch the CC0 hair, eyebrows, eyes, eyelashes and clothes packs ("system assets" are enough).

## 2. Create the base body
1. MPFB > "New human" > "From scratch".
2. Pick "Default" phenotype, then set Gender (0 = female, 1 = male), age (about 0.5 = adult), muscle
   and weight to average values. Leave height average.
3. IMPORTANT: choose a LOW-poly option. Do not enable subdivision. Keep the default
   mesh (about 13k vertices) and, if offered, the "Game engine" or "No rig" setting; no skeleton is needed.
4. Add: skin (e.g. "Young caucasian male/female"; I tint it in code), eyes, eyelashes, eyebrows,
   teeth/tongue. Do NOT add hair, beard, clothes or hats: those are exported separately.

## 3. Keep the shape keys (morph targets)
The game drives face and body from shape keys. Add the macro/target ones you want as shape keys
instead of baking them:
1. MPFB > "Model" > "Targets": for each group below, set the slider once so the target exists, then
   use "Bake targets" / "Keep as shape key" if offered. Wanted: face (head width/height, jaw, chin,
   cheeks, nose size/width/length, eye size/spacing, lips, ears), and body (weight, muscle,
   height).
2. If you cannot keep shape keys, export extra files instead: one neutral model plus one
   at each extreme (e.g. thin/heavy, short/tall) and name them clearly. I can blend them in code.

## 4. Export the body
1. Select the body mesh (and its eyes/lashes/brows/teeth, parented or joined).
2. File > Export > glTF 2.0 (.glb).
3. Settings: Format "glTF Binary (.glb)"; Include: Selected Objects; Mesh: Apply Modifiers ON,
   Shape Keys ON, UVs ON, Normals ON; Material: Export; Images "JPEG" (or WebP) to keep size small;
   Animation OFF; Skinning OFF.
4. Save as `body_male.glb`; repeat for female as `body_female.glb`.
5. Textures: shrink skin textures to 1024x1024 before export (Image Editor > Resize) to keep the
   game fast with a full party.

## 5. Export hair, beards and eyebrows
1. In MPFB add one hair/beard asset at a time (Assets > Hair / Eyebrows / Beard).
2. Select only that asset, export as GLB with the same settings (no shape keys needed).
3. Name by style, lowercase, e.g. `hair_short.glb`, `hair_long.glb`, `hair_bald_none` (skip),
   `beard_full.glb`, `beard_goatee.glb`, `brows_default.glb`.
4. Export 6-10 hair styles and 3-5 beards; they should roughly match the styles listed in the
   game's looks editor (short, long, braids, bald, ponytail, etc.).

## 6. Put the files in the project
```
Adnd.Game\Eldoria\web\models\
    body_male.glb
    body_female.glb
    hair_*.glb
    beard_*.glb
    brows_default.glb
```
The project already copies everything under `Eldoria\web\` to the build output.

## 7. Check before telling me
- Open each GLB in https://gltf-viewer.donmccurdy.com/ and confirm it looks right and shape keys
  appear under "Morph targets".
- Each body file should be under about 5 MB; each hair file under 1 MB.
- Licence: MakeHuman base meshes and system assets are CC0. Keep the licence note if you
  add third-party assets (check each asset's licence in the MPFB asset browser).

## 8. Then tell me
Send me the filenames and the list of shape keys (the viewer shows them). I will then load the
models in `figure.js`, map the appearance options to the shape keys and tint skin/hair, and keep
hats, armour and tattoos working on top, in both Eldoria and the looks editor.
