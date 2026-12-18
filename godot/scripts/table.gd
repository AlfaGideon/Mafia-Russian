# Дневная 3D-сцена: все сидят за круглым столом с свечами и обсуждают.
# Внизу — круговые речи, затем голосование строгим большинством живых.
extends Node3D

const GOLD := Color("d8b25c")
const GOLD_BRIGHT := Color("f0c869")
const IVORY := Color("ece5d3")
const IVORY_DIM := Color("b8b0a0")
const PANEL_BG := Color("161210f2")
const WOOD_DARK := Color("2a1e13")
const WOOD := Color("4a3320")
const WALL_TOP := Color("262133")
const WALL_LOW := Color("2b211a")

var phase := "speech"        # speech | vote_gate | vote_pick | vote_result
var speech_list: Array = []
var speech_idx := 0
var vote_voters: Array = []
var vote_idx := 0
var votes := {}              # voter_index -> target_index (-1 = воздержался)
var vote_layer: CanvasLayer
var speech_layer: CanvasLayer
var speaker_label: Label
var day_label: Label
var vote_title: Label
var vote_box: VBoxContainer
var alive_chip_box: HBoxContainer

func _ready() -> void:
	_build_room()
	_build_ui()
	speech_list = Game.speech_order()
	speech_idx = 0
	_show_speech()

# ---------- 3D ----------

func _material(color: Color, roughness := 0.9, metallic := 0.0) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = roughness
	mat.metallic = metallic
	return mat

func _emissive(color: Color, energy: float) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.emission_enabled = true
	mat.emission = color
	mat.emission_energy_multiplier = energy
	return mat

func _add_box(size: Vector3, pos: Vector3, mat: StandardMaterial3D, rot := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mi.mesh = box
	mi.position = pos
	mi.rotation = rot
	mi.material_override = mat
	add_child(mi)
	return mi

func _add_cylinder(top_r: float, bottom_r: float, height: float, pos: Vector3, mat: StandardMaterial3D, rot := Vector3.ZERO, segments := 28) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = top_r
	cyl.bottom_radius = bottom_r
	cyl.height = height
	cyl.radial_segments = segments
	mi.mesh = cyl
	mi.position = pos
	mi.rotation = rot
	mi.material_override = mat
	add_child(mi)
	return mi

func _build_room() -> void:
	# Таверна: тёмный зал, тёплый свет свечей на столе против холодного лунного света из окна
	var env := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("05070f")
	environment.ambient_light_color = Color("46538a")
	environment.ambient_light_energy = 0.4
	environment.tonemap_mode = Environment.TONE_MAPPER_ACES
	environment.fog_enabled = true
	environment.fog_light_color = Color("060a18")
	environment.fog_density = 0.022
	env.environment = environment
	add_child(env)

	var cam := Camera3D.new()
	cam.fov = 52.0
	cam.position = Vector3(0, 2.55, 4.7)
	add_child(cam)
	cam.look_at(Vector3(0, 0.55, -0.4), Vector3.UP)

	# Холодный лунный луч сзади-слева
	var moon := DirectionalLight3D.new()
	moon.light_color = Color("a9c3f2")
	moon.light_energy = 0.55
	moon.rotation_degrees = Vector3(-46, -24, 0)
	add_child(moon)

	# Пол и большой ковёр под столом
	var floor_mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(13, 13)
	floor_mesh.mesh = plane
	floor_mesh.material_override = _material(Color("231a12"), 0.95)
	add_child(floor_mesh)
	_add_cylinder(2.75, 2.75, 0.03, Vector3(0, 0.016, 0), _material(Color("33201c"), 1.0), Vector3.ZERO, 40)
	_add_cylinder(2.05, 2.05, 0.034, Vector3(0, 0.021, 0), _material(Color("40261f"), 1.0), Vector3.ZERO, 40)

	# Стены: задняя и боковые, двухтонные (штукатур + вагонка)
	_add_box(Vector3(13, 3.6, 0.2), Vector3(0, 1.8, -4.6), _material(WALL_TOP, 0.95))
	_add_box(Vector3(13, 1.15, 0.06), Vector3(0, 0.575, -4.49), _material(WALL_LOW, 0.9))
	_add_box(Vector3(13, 0.08, 0.09), Vector3(0, 1.19, -4.48), _material(WOOD, 0.85))
	_add_box(Vector3(0.2, 3.6, 13), Vector3(-6.5, 1.8, 0), _material(WALL_TOP, 0.95))
	_add_box(Vector3(0.06, 1.15, 13), Vector3(-6.39, 0.575, 0), _material(WALL_LOW, 0.9))
	_add_box(Vector3(0.09, 0.08, 13), Vector3(-6.38, 1.19, 0), _material(WOOD, 0.85))
	_add_box(Vector3(0.2, 3.6, 13), Vector3(6.5, 1.8, 0), _material(Color("201c2b"), 0.95))
	_add_box(Vector3(0.06, 1.15, 13), Vector3(6.39, 0.575, 0), _material(WALL_LOW, 0.9))
	_add_box(Vector3(0.09, 0.08, 13), Vector3(6.38, 1.19, 0), _material(WOOD, 0.85))
	_add_box(Vector3(13, 0.2, 13), Vector3(0, 3.52, 0), _material(Color("0e0e16"), 1.0))

	# Решётчатое окно на задней стене: луна и прутья
	_add_box(Vector3(1.5, 1.3, 0.06), Vector3(-2.6, 2.25, -4.49), _emissive(Color("1a2552"), 1.0))
	_add_cylinder(0.17, 0.17, 0.05, Vector3(-2.75, 2.42, -4.45), _emissive(Color("eef3ff"), 2.4), Vector3.ZERO, 28)
	var bar := _material(Color("0d0b09"), 0.7, 0.4)
	for off in [-0.45, 0.0, 0.45]:
		_add_box(Vector3(0.055, 1.3, 0.05), Vector3(-2.6 + off, 2.25, -4.44), bar)
	_add_box(Vector3(1.56, 0.07, 0.07), Vector3(-2.6, 2.92, -4.44), _material(WOOD_DARK, 0.8))
	_add_box(Vector3(1.56, 0.07, 0.07), Vector3(-2.6, 1.58, -4.44), _material(WOOD_DARK, 0.8))

	# Сам стол + монеты и карты (seeded — одинаковы каждый раз)
	add_child(_instance_glb("res://assets/table.glb", Vector3(0, 0, 0), 0.0, 1.35))
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242
	for _i in 16:
		var a := rng.randf_range(0.0, TAU)
		var r := rng.randf_range(0.22, 0.85)
		var p := Vector3(cos(a) * r, 1.075, sin(a) * r)
		add_child(_instance_glb("res://assets/coin.glb", p, rng.randf_range(0.0, TAU), 0.8))
	for _i in 7:
		var a := rng.randf_range(0.0, TAU)
		var r := rng.randf_range(0.28, 0.78)
		var p := Vector3(cos(a) * r, 1.085, sin(a) * r)
		add_child(_instance_glb("res://assets/card.glb", p, rng.randf_range(0.0, TAU), 0.85))

	# Центральная свеча-тройка: огонь — главный источник тепла
	var candle_base := Vector3(0, 1.06, 0)
	var heights := [0.20, 0.30, 0.145]
	var offsets := [Vector3(0, 0, 0), Vector3(0.14, 0, 0.08), Vector3(-0.13, 0, 0.09)]
	for k in 3:
		var h: float = heights[k]
		var off: Vector3 = offsets[k]
		_add_cylinder(0.035 if k != 1 else 0.045, 0.042 if k != 1 else 0.052, h, candle_base + off + Vector3(0, h / 2.0, 0), _material(Color("e8dcc0"), 0.85), Vector3.ZERO, 18)
		_add_cylinder(0.0, 0.018, 0.055, candle_base + off + Vector3(0, h + 0.028, 0), _emissive(Color("ffca6a"), 3.2), Vector3.ZERO, 12)

	var candle_light := OmniLight3D.new()
	candle_light.light_color = Color("ffc06a")
	candle_light.light_energy = 3.4
	candle_light.omni_range = 7.5
	candle_light.position = Vector3(0, 1.75, 0)
	add_child(candle_light)

	# Чиби за столом: сидящие варианты, лицом к столу; роль ничем не выдаётся
	var alive := Game.alive_indices()
	var n := alive.size()
	var sit_glbs := ["res://assets/chibi_sit_mafia.glb", "res://assets/chibi_sit_classic.glb", "res://assets/chibi_sit_woman.glb"]
	var radius := 1.72
	for k in n:
		var i: int = alive[k]
		var angle := (float(k) / float(n)) * TAU
		var pos := Vector3(cos(angle) * radius, 0, sin(angle) * radius)
		var glb: String = sit_glbs[i % sit_glbs.size()]
		var chibi := _instance_glb(glb, pos, atan2(pos.x, pos.z), 0.92)
		add_child(chibi)
		var chair := _instance_glb("res://assets/chair.glb", pos * 1.38, atan2(pos.x, pos.z), 0.66)
		add_child(chair)
		var tag := Label3D.new()
		tag.text = str(Game.players[i]["name"])
		tag.font_size = 44
		tag.outline_size = 12
		tag.modulate = GOLD_BRIGHT
		tag.position = pos + Vector3(0, 2.12, 0)
		tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		add_child(tag)

func _instance_glb(path: String, pos: Vector3, rot_y: float, scale_factor: float) -> Node3D:
	var packed := load(path) as PackedScene
	var node := packed.instantiate() as Node3D
	node.position = pos
	node.rotation.y = rot_y
	node.scale = Vector3.ONE * scale_factor
	return node

func _show_speech() -> void:
	speech_layer.visible = true
	vote_layer.visible = false
	if speech_idx >= speech_list.size():
		_show_vote_gate()
		return
	var i: int = speech_list[speech_idx]
	speaker_label.text = "Слово — %s" % Game.players[i]["name"]
	# кнопки речей пересобираем
	var speech_panel := speech_layer.get_child(0) as PanelContainer
	var speech_vbox := speech_panel.get_child(0) as VBoxContainer
	for c in speech_vbox.get_children():
		if c is Button:
			c.queue_free()
	var next_label := "Следующий →"
	if speech_idx + 1 >= speech_list.size():
		next_label = "К голосованию →"
	var next_btn := _make_button(next_label, 20, Vector2(0, 52))
	next_btn.pressed.connect(_on_next_speech)
	speech_vbox.add_child(next_btn)

func _on_next_speech() -> void:
	speech_idx += 1
	_show_speech()

func _show_vote_gate() -> void:
	phase = "vote_gate"
	speech_layer.visible = false
	vote_layer.visible = true
	voting_setup()

func voting_setup() -> void:
	vote_voters = Game.alive_indices()
	vote_idx = 0
	votes.clear()
	_show_vote_turn()

func _show_vote_turn() -> void:
	if vote_idx >= vote_voters.size():
		_resolve_vote()
		return
	var voter: int = vote_voters[vote_idx]
	vote_title.text = "Передай устройство: %s" % Game.players[voter]["name"]
	for c in vote_box.get_children():
		c.queue_free()
	var tap := _make_button("Нажми, если ты %s" % Game.players[voter]["name"], 22, Vector2(0, 56))
	tap.pressed.connect(_show_vote_pick)
	vote_box.add_child(tap)

func _show_vote_pick() -> void:
	var voter: int = vote_voters[vote_idx]
	vote_title.text = "%s, кого исключаем? (строгое большинство: %d голосов)" % [Game.players[voter]["name"], Game.majority_needed()]
	for c in vote_box.get_children():
		c.queue_free()
	var alive := Game.alive_indices()
	var grid := GridContainer.new()
	grid.columns = 4
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	vote_box.add_child(grid)
	for t in alive:
		if t == voter:
			continue
		var btn := _make_button(str(Game.players[t]["name"]), 17, Vector2(150, 54))
		btn.alignment = HORIZONTAL_ALIGNMENT_CENTER
		btn.pressed.connect(_cast_vote.bind(t))
		grid.add_child(btn)
	var abstain := _make_button("Воздержался", 16, Vector2(0, 46))
	abstain.pressed.connect(_cast_vote.bind(-1))
	vote_box.add_child(abstain)

func _cast_vote(target: int) -> void:
	var voter: int = vote_voters[vote_idx]
	votes[voter] = target
	vote_idx += 1
	_show_vote_turn()

func _resolve_vote() -> void:
	phase = "vote_result"
	var tally := {}
	for target in votes.values():
		var t := int(target)
		if t < 0:
			continue
		tally[t] = int(tally.get(t, 0)) + 1
	var needed := Game.majority_needed()
	var best_target := -1
	var best_count := 0
	for t in tally.keys():
		if int(tally[t]) > best_count:
			best_count = int(tally[t])
			best_target = int(t)
	var eliminated := -1
	if best_count >= needed:
		eliminated = best_target
	vote_title.text = "Итоги голосования"
	for c in vote_box.get_children():
		c.queue_free()
	var summary := Label.new()
	var lines := PackedStringArray()
	for t in tally.keys():
		lines.append("%s — %d" % [Game.players[int(t)]["name"], int(tally[t])])
	summary.text = "\n".join(lines) if lines.size() > 0 else "Все воздержались."
	summary.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	summary.add_theme_font_size_override("font_size", 19)
	vote_box.add_child(summary)
	var verdict := Label.new()
	if eliminated >= 0:
		verdict.text = "Город исключил %s." % Game.players[eliminated]["name"]
		verdict.add_theme_color_override("font_color", Color("e0655a"))
	else:
		verdict.text = "Не набралось строгого большинства (%d) — никого не исключаем." % needed
		verdict.add_theme_color_override("font_color", GOLD_BRIGHT)
	verdict.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	verdict.add_theme_font_size_override("font_size", 22)
	vote_box.add_child(verdict)
	var next := _make_button("К ночи →" if eliminated >= 0 else "Дальше →", 22, Vector2(0, 56))
	next.pressed.connect(_after_vote.bind(eliminated))
	vote_box.add_child(next)

func _after_vote(eliminated: int) -> void:
	Game.eliminate(eliminated)
	if Game.winner != "":
		get_tree().change_scene_to_file("res://scenes/GameOver.tscn")
	else:
		get_tree().change_scene_to_file("res://scenes/NightRoom.tscn")
