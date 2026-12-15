extends Control

const Landscape = preload("res://landscape.gd")
const MAP_OFFSET := Vector2(24, 105)
const COLORS := {"ridge": Color(0.85, 0.32, 0.25), "road": Color(1.0, 0.78, 0.24), "river": Color(0.2, 0.75, 1.0)}

var data: Dictionary
var reference: Texture2D
var zoom := 1.0
var selected := -1
var vertex := -1
var dragging := false
var status: Label
var viewport: SubViewport
var preview_root: Node3D
var file_dialog: FileDialog
var confirm_clear: ConfirmationDialog
var confirm_import: ConfirmationDialog
var pending_image := ""

func _ready() -> void:
	focus_mode = Control.FOCUS_ALL
	var file := FileAccess.open("res://everfrost.json", FileAccess.READ)
	if file == null:
		push_error("Cannot open everfrost.json")
		return
	var parsed = JSON.parse_string(file.get_as_text())
	if not parsed is Dictionary:
		push_error("Invalid map data")
		return
	data = parsed
	_load_reference()
	_button("Ridge", Vector2(24, 14), func(): _new_feature("ridge"))
	_button("Road", Vector2(104, 14), func(): _new_feature("road"))
	_button("River", Vector2(184, 14), func(): _new_feature("river"))
	_button("Delete path", Vector2(264, 14), _delete_path)
	_button("Clear paths", Vector2(364, 14), func(): confirm_clear.popup_centered())
	_button("Open image", Vector2(464, 14), func(): file_dialog.popup_centered_ratio(0.75))
	_button("Preview 3D", Vector2(564, 14), _build_preview)
	_button("Save & export", Vector2(664, 14), _save_export)
	status = Label.new()
	status.position = Vector2(24, 58)
	status.text = "Select/drag points with left mouse; right-click adds a point. Delete removes a point."
	add_child(status)
	file_dialog = FileDialog.new()
	file_dialog.access = FileDialog.ACCESS_FILESYSTEM
	file_dialog.file_mode = FileDialog.FILE_MODE_OPEN_FILE
	file_dialog.add_filter("*.png,*.jpg,*.jpeg,*.webp", "Map images")
	file_dialog.file_selected.connect(_open_reference)
	add_child(file_dialog)
	confirm_clear = ConfirmationDialog.new()
	confirm_clear.dialog_text = "Remove all traced paths from this map?"
	confirm_clear.confirmed.connect(func(): data.features.clear(); selected = -1; vertex = -1; queue_redraw())
	add_child(confirm_clear)
	confirm_import = ConfirmationDialog.new()
	confirm_import.dialog_text = "Import this image and clear the current traced paths?"
	confirm_import.confirmed.connect(_import_reference)
	add_child(confirm_import)
	var container := SubViewportContainer.new()
	container.position = Vector2(660, 105)
	container.size = Vector2(415, 480)
	container.stretch = true
	add_child(container)
	viewport = SubViewport.new()
	viewport.size = Vector2i(415, 480)
	viewport.own_world_3d = true
	viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	container.add_child(viewport)
	_build_preview()

func _button(label: String, at: Vector2, action: Callable) -> void:
	var button := Button.new()
	button.text = label
	button.position = at
	button.pressed.connect(action)
	add_child(button)

func _load_reference() -> void:
	var path: String = data.get("image", "")
	if not path.is_absolute_path():
		path = "res://" + path
	if path.begins_with("res://") and ResourceLoader.exists(path):
		reference = load(path)
		_fit_reference()
		queue_redraw()
		return
	var image := Image.load_from_file(path)
	if image == null or image.is_empty():
		push_error("Cannot load map image: " + path)
		return
	reference = ImageTexture.create_from_image(image)
	_fit_reference()
	queue_redraw()

func _open_reference(path: String) -> void:
	pending_image = path
	confirm_import.popup_centered()

func _import_reference() -> void:
	var image := Image.load_from_file(pending_image)
	if image == null or image.is_empty():
		status.text = "Could not read the selected image."
		return
	var stamp := int(Time.get_unix_time_from_system())
	var name := "reference-%d.png" % stamp
	var suffix := 1
	while FileAccess.file_exists(ProjectSettings.globalize_path("res://" + name)):
		name = "reference-%d-%d.png" % [stamp, suffix]
		suffix += 1
	if image.save_png(ProjectSettings.globalize_path("res://" + name)) != OK:
		status.text = "Could not import the selected image."
		return
	data.image = name
	data.features.clear()
	data.bounds = [0, 0, image.get_width() - 1, image.get_height() - 1]
	data.anchor = [image.get_width() - 1, image.get_height() / 2.0]
	selected = -1
	vertex = -1
	_load_reference()
	status.text = "Reference imported. Trace paths, then adjust scale and placement in everfrost.json."

func _fit_reference() -> void:
	zoom = minf(610.0 / reference.get_width(), 500.0 / reference.get_height())

func _new_feature(kind: String) -> void:
	var feature := {"kind": kind, "width": 10.0, "points": []}
	if kind == "ridge":
		feature.width = 22.0
		feature.height = 42.0
	elif kind == "river":
		feature.width = 7.0
	data.features.append(feature)
	selected = data.features.size() - 1
	vertex = -1
	status.text = "New " + kind + ": right-click to add points, then drag them into place."
	queue_redraw()

func _delete_path() -> void:
	if selected >= 0 and selected < data.features.size():
		data.features.remove_at(selected)
		selected = -1
		vertex = -1
		queue_redraw()

func _draw() -> void:
	if reference:
		draw_texture_rect(reference, Rect2(MAP_OFFSET, Vector2(reference.get_size()) * zoom), false)
	if data.is_empty():
		return
	for i in range(data.features.size()):
		var feature: Dictionary = data.features[i]
		var points: Array = feature.points
		var color: Color = COLORS.get(feature.kind, Color.WHITE)
		for j in range(points.size()):
			var p := MAP_OFFSET + Vector2(points[j][0], points[j][1]) * zoom
			if j > 0:
				var q := MAP_OFFSET + Vector2(points[j - 1][0], points[j - 1][1]) * zoom
				draw_line(q, p, color, 3.0 if i == selected else 2.0, true)
			if i == selected:
				draw_circle(p, 5.0 if j == vertex else 3.5, Color.WHITE if j == vertex else color)

func _gui_input(event: InputEvent) -> void:
	if data.is_empty() or reference == null:
		return
	if event is InputEventMouseButton:
		var pixel: Vector2 = (event.position - MAP_OFFSET) / zoom
		if pixel.x < 0 or pixel.y < 0 or pixel.x > reference.get_width() or pixel.y > reference.get_height():
			dragging = false
			return
		if event.button_index == MOUSE_BUTTON_LEFT:
			if event.pressed:
				grab_focus()
				_select_point(pixel)
				dragging = vertex >= 0
			else:
				dragging = false
		elif event.button_index == MOUSE_BUTTON_RIGHT and event.pressed and selected >= 0:
			data.features[selected].points.append([snappedf(pixel.x, 0.1), snappedf(pixel.y, 0.1)])
			vertex = data.features[selected].points.size() - 1
			queue_redraw()
	elif event is InputEventMouseMotion and dragging and selected >= 0 and vertex >= 0:
		var pixel: Vector2 = (event.position - MAP_OFFSET) / zoom
		data.features[selected].points[vertex] = [snappedf(clampf(pixel.x, 0, reference.get_width()), 0.1), snappedf(clampf(pixel.y, 0, reference.get_height()), 0.1)]
		queue_redraw()
	elif event is InputEventKey and event.pressed and event.keycode == KEY_DELETE:
		if selected >= 0 and vertex >= 0:
			data.features[selected].points.remove_at(vertex)
			vertex = -1
			queue_redraw()

func _select_point(pixel: Vector2) -> void:
	var best := 12.0 / zoom
	var found := -1
	var point := -1
	for i in range(data.features.size()):
		var pts: Array = data.features[i].points
		for j in range(pts.size()):
			var p := Vector2(pts[j][0], pts[j][1])
			var d := p.distance_to(pixel)
			if d < best:
				best = d
				found = i
				point = j
	if found < 0:
		for i in range(data.features.size()):
			var pts: Array = data.features[i].points
			for j in range(pts.size() - 1):
				var a := Vector2(pts[j][0], pts[j][1])
				var b := Vector2(pts[j + 1][0], pts[j + 1][1])
				var d: float = Landscape.segment_distance(pixel, a, b)
				if d < best:
					best = d
					found = i
	selected = found
	vertex = point
	if selected >= 0:
		status.text = "Selected " + str(data.features[selected].kind) + ". Right-click appends; Delete removes the selected point."
	queue_redraw()

func _save_export() -> void:
	var source := FileAccess.open("res://everfrost.json", FileAccess.WRITE)
	if source == null:
		status.text = "Could not save everfrost.json."
		return
	source.store_string(JSON.stringify(data, "  ") + "\n")
	source.close()
	var target := ProjectSettings.globalize_path("res://../../Adnd.Game/Eldoria/web/everfrost-data.js").simplify_path()
	var out := FileAccess.open(target, FileAccess.WRITE)
	if out == null:
		status.text = "Could not write Eldoria map export."
		return
	out.store_string("// Generated by tools/everfrost-godot; edit the Godot map and export again.\nexport default " + JSON.stringify(data, "  ") + ";\n")
	out.close()
	status.text = "Saved map and exported terrain data to Eldoria."
	_build_preview()

func _build_preview() -> void:
	if viewport == null or data.is_empty():
		return
	if preview_root:
		preview_root.queue_free()
	preview_root = Node3D.new()
	viewport.add_child(preview_root)
	var bounds: Array = data.bounds
	var nx := 80
	var nz := 55
	var vertices := PackedVector3Array()
	var colors := PackedColorArray()
	var indices := PackedInt32Array()
	var mid := Vector2((bounds[0] + bounds[2]) * 0.5, (bounds[1] + bounds[3]) * 0.5)
	for z in range(nz + 1):
		for x in range(nx + 1):
			var pixel := Vector2(lerpf(bounds[0], bounds[2], float(x) / nx), lerpf(bounds[1], bounds[3], float(z) / nz))
			var masks: Dictionary = Landscape.masks(data, pixel)
			var height: float = Landscape.height(data, pixel, data.baseHeight)
			vertices.append(Vector3((pixel.x - mid.x) * data.scale, height, (pixel.y - mid.y) * data.scale))
			var color := Color(0.91, 0.95, 0.98).lerp(Color(0.42, 0.48, 0.53), clampf(masks.ridge / 50.0, 0.0, 0.7))
			color = color.lerp(Color(0.67, 0.69, 0.68), masks.road * 0.65)
			color = color.lerp(Color(0.38, 0.69, 0.83), masks.river * 0.85)
			colors.append(color)
	for z in range(nz):
		for x in range(nx):
			var a := z * (nx + 1) + x
			var b := a + 1
			var c := a + nx + 1
			var d := c + 1
			indices.append_array(PackedInt32Array([a, c, b, b, c, d]))
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	var surface := SurfaceTool.new()
	surface.create_from(mesh, 0)
	surface.generate_normals()
	var instance := MeshInstance3D.new()
	instance.mesh = surface.commit()
	var material := StandardMaterial3D.new()
	material.vertex_color_use_as_albedo = true
	material.roughness = 0.95
	instance.material_override = material
	preview_root.add_child(instance)
	var camera := Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = maxf((bounds[2] - bounds[0]) * data.scale, (bounds[3] - bounds[1]) * data.scale) * 1.2
	camera.position = Vector3(0, 450, 0.01)
	preview_root.add_child(camera)
	camera.look_at(Vector3.ZERO, Vector3(0, 0, -1))
	camera.current = true
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-55, -25, 0)
	light.light_energy = 1.5
	preview_root.add_child(light)
