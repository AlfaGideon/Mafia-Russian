# 3D-главное меню по концепту art/dark-streets-concepts/set-05-ru/33-ru-main-menu.png:
# круглый стол, chibi-мафия по кругу, свеча, AppIcon вверху, ИГРАТЬ внизу, выбор 6–12.
extends Node3D

var player_count := 8
var count_label: Label
var rng := RandomNumberGenerator.new()

func _ready() -> void:
	rng.seed = 1337
	_build_room()
	_build_ui()

func _build_room() -> void:
	var env := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("070a14")
	environment.ambient_light_color = Color("aeb9d6")
	environment.ambient_light_energy = 0.22
	environment.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.environment = environment
	add_child(env)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 2.35, 4.85)
	cam.fov = 42.0
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.72, 0.0), Vector3.UP)

	var moon := DirectionalLight3D.new()
	moon.light_color = Color("9fc0ff")
	moon.light_energy = 1.05
	moon.rotation_degrees = Vector3(-48.0, 28.0, 0.0)
	add_child(moon)

	var candle := OmniLight3D.new()
	candle.light_color = Color("ffc477")
	candle.light_energy = 3.1
	candle.omni_range = 5.2
	candle.position = Vector3(0.0, 1.32, 0.0)
	add_child(candle)

	_add_box("Floor", Vector3(0, -0.03, 0), Vector3(9.0, 0.08, 9.0), Color("1c140f"), 0.95)
	_add_box("BackWall", Vector3(0, 1.7, -3.15), Vector3(9.0, 3.6, 0.18), Color("241719"), 0.98)
	_add_box("LeftWall", Vector3(-4.4, 1.7, 0.2), Vector3(0.18, 3.6, 6.7), Color("1f1518"), 0.98)
	_add_box("RightWall", Vector3(4.4, 1.7, 0.2), Vector3(0.18, 3.6, 6.7), Color("1f1518"), 0.98)
	_add_box("Counter", Vector3(-2.55, 0.62, -1.55), Vector3(2.1, 1.24, 0.62), Color("2a1a12"), 0.9)
	_add_box("WindowFrame", Vector3(1.95, 2.15, -3.04), Vector3(1.25, 1.15, 0.06), Color("05070c"), 0.7)
	for bx in [-0.38, 0.0, 0.38]:
		_add_box("WindowBar", Vector3(1.95 + bx, 2.15, -2.98), Vector3(0.055, 1.0, 0.035), Color("6f7891"), 0.45)

	add_child(_instance_glb("res://assets/table.glb", Vector3(0, 0, 0), 0.0, 1.0))
	add_child(_instance_glb("res://assets/lamp.glb", Vector3(-2.35, 1.95, -2.25), 0.0, 0.75))

	# Свеча на столе
	var candle_mesh := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.045
	cyl.bottom_radius = 0.055
	cyl.height = 0.18
	candle_mesh.mesh = cyl
	candle_mesh.position = Vector3(0.0, 0.86, 0.0)
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color("e7dbc1")
	cmat.roughness = 0.75
	candle_mesh.material_override = cmat
	add_child(candle_mesh)
	var flame := MeshInstance3D.new()
	var cone := CylinderMesh.new()
	cone.top_radius = 0.0
	cone.bottom_radius = 0.026
	cone.height = 0.075
	flame.mesh = cone
	flame.position = Vector3(0.0, 0.985, 0.0)
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color("ffca6a")
	fmat.emission_enabled = true
	fmat.emission = Color("ff8f1f")
	fmat.emission_energy_multiplier = 4.2
	flame.material_override = fmat
	add_child(flame)

	# Чиби по кругу стола — как на меню-моке
	var seats := 8
	var radius := 1.55
	for i in seats:
		var pos := Vector3(cos(TAU * i / seats) * radius, 0.0, sin(TAU * i / seats) * radius)
		var glb := "res://assets/chibi_mafia.glb" if i in [1, 4, 6] else "res://assets/chibi_classic.glb"
		var chibi := _instance_glb(glb, pos, 0.0, 0.82)
		chibi.rotation.y = atan2(-pos.x, -pos.z)
		add_child(chibi)
		var chair := _instance_glb("res://assets/chair.glb", pos * 1.22, 0.0, 0.72)
		chair.rotation.y = atan2(pos.x, pos.z)
		add_child(chair)

	# Монеты и карты на столе
	for _i in 15:
		var a := rng.randf_range(0.0, TAU)
		var r := rng.randf_range(0.18, 0.62)
		var p := Vector3(cos(a) * r, 0.755, sin(a) * r)
		var coin := _instance_glb("res://assets/coin.glb", p, rng.randf_range(0.0, TAU), 0.8)
		add_child(coin)
	for _i in 6:
		var a := rng.randf_range(0.0, TAU)
		var r := rng.randf_range(0.25, 0.58)
		var p := Vector3(cos(a) * r, 0.765, sin(a) * r)
		var card := _instance_glb("res://assets/card.glb", p, rng.randf_range(0.0, TAU), 0.85)
		card.rotation.x = 0.0
		add_child(card)

func _add_box(box_name: String, pos: Vector3, size: Vector3, color: Color, roughness: float) -> void:
	var inst := MeshInstance3D.new()
	inst.name = box_name
	var mesh := BoxMesh.new()
	mesh.size = size
	inst.mesh = mesh
	inst.position = pos
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = roughness
	if box_name == "WindowFrame":
		mat.emission_enabled = true
		mat.emission = Color("162544")
		mat.emission_energy_multiplier = 0.75
	inst.material_override = mat
	add_child(inst)

func _instance_glb(path: String, pos: Vector3, rot_y: float, scale_factor: float) -> Node3D:
	var packed := load(path) as PackedScene
	var node := packed.instantiate() as Node3D
	node.position = pos
	node.rotation.y = rot_y
	node.scale = Vector3.ONE * scale_factor
	return node

func _build_ui() -> void:
	var ui := CanvasLayer.new()
	add_child(ui)
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	ui.add_child(root)

	# Верхние угловые кнопки
	var help := Button.new()
	help.text = "?"
	help.anchor_left = 0.0
	help.anchor_right = 0.0
	help.anchor_top = 0.0
	help.anchor_bottom = 0.0
	help.offset_left = 22
	help.offset_top = 18
	help.offset_right = 78
	help.offset_bottom = 74
	help.add_theme_font_size_override("font_size", 30)
	help.pressed.connect(_on_how_to)
	root.add_child(help)

	var settings := Button.new()
	settings.text = "⚙"
	settings.anchor_left = 1.0
	settings.anchor_right = 1.0
	settings.anchor_top = 0.0
	settings.anchor_bottom = 0.0
	settings.offset_left = -78
	settings.offset_top = 18
	settings.offset_right = -22
	settings.offset_bottom = 74
	settings.add_theme_font_size_override("font_size", 30)
	settings.pressed.connect(_on_settings)
	root.add_child(settings)

	# Центр: большой знак-эмблема
	var center := VBoxContainer.new()
	center.set_anchors_preset(Control.PRESET_CENTER_TOP)
	center.anchor_left = 0.28
	center.anchor_right = 0.72
	center.anchor_top = 0.015
	center.anchor_bottom = 0.48
	center.alignment = BoxContainer.ALIGNMENT_CENTER
	center.add_theme_constant_override("separation", 0)
	root.add_child(center)
	var icon := TextureRect.new()
	icon.texture = load("res://assets/app_icon.png") as Texture2D
	icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	icon.custom_minimum_size = Vector2(0, 315)
	center.add_child(icon)

	# Нижняя панель: ИГРАТЬ + выбор + языки
	var bottom := PanelContainer.new()
	var panel_style := StyleBoxFlat.new()
	panel_style.bg_color = Color(0.0, 0.0, 0.0, 0.42)
	panel_style.corner_radius_top_left = 18
	panel_style.corner_radius_top_right = 18
	panel_style.border_width_top = 1
	panel_style.border_color = Color(0.84, 0.69, 0.35, 0.7)
	bottom.add_theme_stylebox_override("panel", panel_style)
	bottom.anchor_left = 0.12
	bottom.anchor_right = 0.88
	bottom.anchor_top = 0.72
	bottom.anchor_bottom = 0.97
	bottom.offset_left = 0
	bottom.offset_right = 0
	root.add_child(bottom)

	var col := VBoxContainer.new()
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.add_theme_constant_override("separation", 10)
	bottom.add_child(col)

	var play := Button.new()
	play.text = "ИГРАТЬ"
	play.custom_minimum_size = Vector2(360, 76)
	play.add_theme_font_size_override("font_size", 42)
	_style_primary(play)
	play.pressed.connect(_on_play)
	col.add_child(play)

	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 18)
	col.add_child(row)
	var minus := Button.new()
	minus.text = "−"
	minus.custom_minimum_size = Vector2(54, 46)
	minus.add_theme_font_size_override("font_size", 30)
	minus.pressed.connect(_on_minus)
	row.add_child(minus)
	count_label = Label.new()
	count_label.text = "%d / 12" % player_count
	count_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	count_label.add_theme_font_size_override("font_size", 28)
	count_label.add_theme_color_override("font_color", Color("f5c76a"))
	row.add_child(count_label)
	var plus := Button.new()
	plus.text = "+"
	plus.custom_minimum_size = Vector2(54, 46)
	plus.add_theme_font_size_override("font_size", 30)
	plus.pressed.connect(_on_plus)
	row.add_child(plus)
	var gap := Control.new()
	gap.custom_minimum_size = Vector2(26, 1)
	row.add_child(gap)
	for lang in ["RU", "EN"]:
		var lang_btn := Button.new()
		lang_btn.text = lang
		lang_btn.custom_minimum_size = Vector2(64, 46)
		lang_btn.add_theme_font_size_override("font_size", 24)
		lang_btn.pressed.connect(_set_language.bind(lang.to_lower()))
		row.add_child(lang_btn)

func _style_primary(button: Button) -> void:
	var s := StyleBoxFlat.new()
	s.bg_color = Color("e0a63f")
	s.corner_radius_top_left = 12
	s.corner_radius_top_right = 12
	s.corner_radius_bottom_left = 12
	s.corner_radius_bottom_right = 12
	s.border_color = Color("ffe08a")
	s.border_width_top = 2
	s.border_width_bottom = 2
	s.border_width_left = 2
	s.border_width_right = 2
	s.shadow_color = Color(0, 0, 0, 0.55)
	s.shadow_size = 10
	button.add_theme_stylebox_override("normal", s)
	button.add_theme_stylebox_override("hover", s)
	button.add_theme_color_override("font_color", Color("241a05"))

func _set_language(lang: String) -> void:
	Game.settings["language"] = lang

func _on_minus() -> void:
	player_count = max(6, player_count - 1)
	count_label.text = "%d / 12" % player_count

func _on_plus() -> void:
	player_count = min(12, player_count + 1)
	count_label.text = "%d / 12" % player_count

func _on_play() -> void:
	var names := Game.DEFAULT_NAMES.slice(0, player_count)
	Game.new_game(names)
	get_tree().change_scene_to_file("res://scenes/RoleReveal.tscn")

func _on_settings() -> void:
	get_tree().change_scene_to_file("res://scenes/Settings.tscn")

func _on_how_to() -> void:
	get_tree().change_scene_to_file("res://scenes/HowToPlay.tscn")
