extends RefCounted

static func smooth(a: float, b: float, x: float) -> float:
	var t := clampf((x - a) / (b - a), 0.0, 1.0)
	return t * t * (3.0 - 2.0 * t)

static func segment_distance(p: Vector2, a: Vector2, b: Vector2) -> float:
	var v := b - a
	var len2 := v.length_squared()
	if len2 < 0.000001:
		return p.distance_to(a)
	return p.distance_to(a + v * clampf((p - a).dot(v) / len2, 0.0, 1.0))

static func masks(data: Dictionary, pixel: Vector2) -> Dictionary:
	var bounds: Array = data.bounds
	var edge := minf(minf(pixel.x - bounds[0], bounds[2] - pixel.x), minf(pixel.y - bounds[1], bounds[3] - pixel.y))
	edge += sin(pixel.x * 0.045) * cos(pixel.y * 0.04) * 8.0
	var region := smooth(0.0, 55.0, edge)
	if data.has("protectedTunnel"):
		var anchor: Array = data.anchor
		var origin: Array = data.origin
		var p := Vector2(origin[0] + (pixel.x - anchor[0]) * data.scale, origin[1] + (pixel.y - anchor[1]) * data.scale)
		var tunnel: Array = data.protectedTunnel
		var d := segment_distance(p, Vector2(tunnel[0], tunnel[1]), Vector2(tunnel[2], tunnel[3]))
		region *= smooth(tunnel[4], tunnel[5], d)
	if region <= 0.0:
		return {"region": 0.0, "ridge": 0.0, "road": 0.0, "river": 0.0}
	var ridge := 0.0
	var road := 0.0
	var river := 0.0
	for feature in data.features:
		var points: Array = feature.points
		if points.size() < 2:
			continue
		var distance := INF
		for i in range(points.size() - 1):
			var a: Array = points[i]
			var b: Array = points[i + 1]
			distance = minf(distance, segment_distance(pixel, Vector2(a[0], a[1]), Vector2(b[0], b[1])))
		var strength := 1.0 - smooth(feature.width * 0.45, feature.width, distance)
		match feature.kind:
			"ridge": ridge = maxf(ridge, strength * feature.height)
			"road": road = maxf(road, strength)
			"river": river = maxf(river, strength)
	return {"region": region, "ridge": ridge * (1.0 - road), "road": road, "river": river * (1.0 - road)}

static func height(data: Dictionary, pixel: Vector2, base: float) -> float:
	var m := masks(data, pixel)
	var detail: float = (sin(pixel.x * 0.071) * cos(pixel.y * 0.063) * 1.4) * (1.0 - m.road)
	var target: float = data.baseHeight + m.ridge + detail - m.river * 1.2
	return lerpf(base, target, m.region)
