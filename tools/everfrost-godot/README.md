# Eldoria map authoring

This Godot 4 project traces a map into data used by the existing Eldoria renderer. The supplied
Everfrost reference is an authoring guide; the game renders generated terrain, not the image.

1. Open this folder as a Godot project and run it with **F5**.
2. Select a path by clicking it. Drag a point with the left mouse button, right-click to append a
   point, and press Delete to remove the selected point. Ridge, Road and River start new paths.
   Delete path removes the selected path.
3. Use **Preview 3D** to regenerate the terrain preview, then **Save & export** to update
   `Adnd.Game\Eldoria\web\everfrost-data.js`. Rebuild and restart Eldoria.

The blue paths are frozen rivers, the yellow paths are traversable routes, and red paths are
mountain ridges. Roads cut through ridges and cross frozen rivers. The terrain blends into the
existing landscape; the mountain tunnel and its exit remain protected.

To trace another image, choose **Open image** and confirm clearing the current paths. The selected
image is copied into this project. The tool currently exports one region, so save a copy of the
project first if you need to keep the Everfrost tracing. Edit `everfrost.json` to adjust the world
`origin`, image `anchor`, `scale`, terrain `bounds`, feature widths and ridge heights; remove or
adjust `protectedTunnel` when placing a different region. Reopen the project after editing JSON.
Importing another image and exporting replaces the current Everfrost region in Eldoria.

For a non-interactive export after editing `everfrost.json`:

```powershell
godot --headless --path tools\everfrost-godot --script res://export_map.gd
```
