# Дневная 3D-сцена: все сидят за круглым столом и обсуждают.
# Внизу — круговые речи, затем голосование строгим большинством живых.
extends Node3D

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

func _build_room() -> void:
	var env := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("0d1226")
	environment.ambient_light_color = Color("cdd6ff")
	environment.ambient_light_energy = 0.6
	environment.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.environment = environment
	add_child(env)

	var cam := Camera3D.new()
	cam.position = Vector3(0, 2.6, 4.6)
	add_child(cam)
	cam.look_at(Vector3(0, 0.6, 0), Vector3.UP)

	var candle := OmniLight3D.new()
	candle.light_color = Color("ffd9a0")
	candle.light_energy = 2.6
	candle.omni_range = 5.0
	candle.position = Vector3(0, 1.35, 0)
	add_child(candle)

	var fill := DirectionalLight3D.new()
	fill.light_color = Color("bcd6ff")
	fill.light_energy = 0.5
	fill.rotation_degrees = Vector3(-50, -30, 0)
	add_child(fill)

	var floor_mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(12, 12)
	floor_mesh.mesh = plane
	var floor_mat := StandardMaterial3D.new()
	floor_mat.albedo_color = Color("1d1712")
	floor_mat.roughness = 0.95
	floor_mesh.material_override = floor_mat
	add_child(floor_mesh)

	add_child(_instance_glb("res://assets/table.glb", Vector3(0, 0, 0), 0.0, 1.0))

	# Монеты и карты на столе — как в концепте
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242
	for _i in 16:
		var a := rng.randf_range(0.0, TAU)
		var r := rng.randf_range(0.16, 0.62)
		var p := Vector3(cos(a) * r, 0.75, sin(a) * r)
		add_child(_instance_glb("res://assets/coin.glb", p, rng.randf_range(0.0, TAU), 0.8))
	for _i in 7:
		var a := rng.randf_range(0.0, TAU)
		var r := rng.randf_range(0.22, 0.58)
		var p := Vector3(cos(a) * r, 0.76, sin(a) * r)
		add_child(_instance_glb("res://assets/card.glb", p, rng.randf_range(0.0, TAU), 0.85))

	# Свеча на столе
	var candle_mesh := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.04
	cyl.bottom_radius = 0.05
	cyl.height = 0.16
	candle_mesh.mesh = cyl
	candle_mesh.position = Vector3(0, 0.9, 0)
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color("e8dcc0")
	candle_mesh.material_override = cmat
	add_child(candle_mesh)
	var flame := MeshInstance3D.new()
	var cone := CylinderMesh.new()
	cone.top_radius = 0.0
	cone.bottom_radius = 0.025
	cone.height = 0.07
	flame.mesh = cone
	flame.position = Vector3(0, 1.01, 0)
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color("ffca6a")
	fmat.emission_enabled = true
	fmat.emission = Color("ff9a1f")
	fmat.emission_energy_multiplier = 3.0
	flame.material_override = fmat
	add_child(flame)

	# Чиби по кругу стола
	var alive := Game.alive_indices()
	var n := alive.size()
	var radius := 1.75
	for k in n:
		var i: int = alive[k]
		var angle := (float(k) / float(n)) * TAU
		var pos := Vector3(cos(angle) * radius, 0, sin(angle) * radius)
		var glb := "res://assets/chibi_mafia.glb" if Game.players[i]["role"] == Game.Role.MAFIA else "res://assets/chibi_classic.glb"
		var chibi := _instance_glb(glb, pos, 0.0, 0.82)
		chibi.rotation.y = atan2(-pos.x, -pos.z)
		add_child(chibi)
		var chair := _instance_glb("res://assets/chair.glb", pos * 1.22, 0.0, 0.62)
		chair.rotation.y = atan2(pos.x, pos.z)
		add_child(chair)
		var tag := Label3D.new()
		tag.text = str(Game.players[i]["name"])
		tag.font_size = 42
		tag.outline_size = 10
		tag.modulate = Color("f5c76a")
		tag.position = pos + Vector3(0, 2.05, 0)
		tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		add_child(tag)

func _instance_glb(path: String, pos: Vector3, rot_y: float, scale_factor: float) -> Node3D:
	var packed := load(path) as PackedScene
	var node := packed.instantiate() as Node3D
	node.position = pos
	node.rotation.y = rot_y
	node.scale = Vector3.ONE * scale_factor
	return node

func _build_ui() -> void:
	# Верхняя плашка
	var top := CanvasLayer.new()
	add_child(top)
	var top_margin := MarginContainer.new()
	top_margin.anchors_preset = Control.PRESET_TOP_WIDE
	top_margin.anchor_bottom = 0.0
	top_margin.add_theme_constant_override("margin_left", 14)
	top_margin.add_theme_constant_override("margin_right", 14)
	top_margin.add_theme_constant_override("margin_top", 8)
	top.add_child(top_margin)
	var top_panel := PanelContainer.new()
	top_margin.add_child(top_panel)
	var top_hbox := HBoxContainer.new()
	top_hbox.add_theme_constant_override("separation", 18)
	top_panel.add_child(top_hbox)
	day_label = Label.new()
	day_label.add_theme_font_size_override("font_size", 20)
	day_label.add_theme_color_override("font_color", Color("f5c76a"))
	top_hbox.add_child(day_label)
	alive_chip_box = HBoxContainer.new()
	top_hbox.add_child(alive_chip_box)

	# Речи
	speech_layer = CanvasLayer.new()
	add_child(speech_layer)
	var speech_panel := PanelContainer.new()
	speech_panel.anchors_preset = Control.PRESET_CENTER_BOTTOM
	speech_panel.anchor_top = 1.0
	speech_panel.anchor_bottom = 1.0
	speech_layer.add_child(speech_panel)
	var speech_vbox := VBoxContainer.new()
	speech_vbox.add_theme_constant_override("separation", 8)
	speech_vbox.custom_minimum_size = Vector2(560, 0)
	speech_panel.add_child(speech_vbox)
	speaker_label = Label.new()
	speaker_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	speaker_label.add_theme_font_size_override("font_size", 30)
	speech_vbox.add_child(speaker_label)

	# Голосование
	vote_layer = CanvasLayer.new()
	vote_layer.visible = false
	add_child(vote_layer)
	var vote_panel := PanelContainer.new()
	vote_panel.anchors_preset = Control.PRESET_CENTER_BOTTOM
	vote_panel.anchor_top = 1.0
	vote_panel.anchor_bottom = 1.0
	vote_layer.add_child(vote_panel)
	var vote_margin := MarginContainer.new()
	vote_margin.add_theme_constant_override("margin_left", 14)
	vote_margin.add_theme_constant_override("margin_right", 14)
	vote_margin.add_theme_constant_override("margin_top", 10)
	vote_margin.add_theme_constant_override("margin_bottom", 10)
	vote_panel.add_child(vote_margin)
	var vote_vbox := VBoxContainer.new()
	vote_vbox.add_theme_constant_override("separation", 8)
	vote_vbox.custom_minimum_size = Vector2(620, 0)
	vote_margin.add_child(vote_vbox)
	vote_title = Label.new()
	vote_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vote_title.add_theme_font_size_override("font_size", 24)
	vote_vbox.add_child(vote_title)
	vote_box = VBoxContainer.new()
	vote_box.add_theme_constant_override("separation", 6)
	vote_vbox.add_child(vote_box)

	_refresh_top()

func _refresh_top() -> void:
	day_label.text = "День %d  ☀️" % Game.day
	for child in alive_chip_box.get_children():
		child.queue_free()
	for i in Game.alive_indices():
		var chip := Label.new()
		chip.text = " ● %s" % Game.players[i]["name"]
		chip.add_theme_color_override("font_color", Color("3ddc84"))
		chip.add_theme_font_size_override("font_size", 16)
		alive_chip_box.add_child(chip)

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
	var next_btn := Button.new()
	if speech_idx + 1 < speech_list.size():
		next_btn.text = "Следующий →"
	else:
		next_btn.text = "К голосованию 🗳️"
	next_btn.custom_minimum_size = Vector2(0, 52)
	next_btn.add_theme_font_size_override("font_size", 20)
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
	var tap := Button.new()
	tap.text = "Нажми, если ты %s" % Game.players[voter]["name"]
	tap.custom_minimum_size = Vector2(0, 56)
	tap.add_theme_font_size_override("font_size", 22)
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
		var btn := Button.new()
		btn.text = str(Game.players[t]["name"])
		btn.custom_minimum_size = Vector2(130, 52)
		btn.add_theme_font_size_override("font_size", 17)
		btn.pressed.connect(_cast_vote.bind(t))
		grid.add_child(btn)
	var abstain := Button.new()
	abstain.text = "Воздержался"
	abstain.custom_minimum_size = Vector2(0, 46)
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
		verdict.add_theme_color_override("font_color", Color("e74c3c"))
	else:
		verdict.text = "Не набралось строгого большинства (%d) — никого не исключаем." % needed
		verdict.add_theme_color_override("font_color", Color("f5c76a"))
	verdict.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	verdict.add_theme_font_size_override("font_size", 22)
	vote_box.add_child(verdict)
	var next := Button.new()
	next.text = "К ночи →" if eliminated >= 0 else "Дальше →"
	next.custom_minimum_size = Vector2(0, 56)
	next.add_theme_font_size_override("font_size", 22)
	next.pressed.connect(_after_vote.bind(eliminated))
	vote_box.add_child(next)

func _after_vote(eliminated: int) -> void:
	Game.eliminate(eliminated)
	if Game.winner != "":
		get_tree().change_scene_to_file("res://scenes/GameOver.tscn")
	else:
		get_tree().change_scene_to_file("res://scenes/NightRoom.tscn")
