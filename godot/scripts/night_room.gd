# Ночная 3D-комната: спальня с кроватью, силуэт у кровати, панель выбора цели.
extends Node3D

const GOLD := Color("d8b25c")
const GOLD_BRIGHT := Color("f0c869")
const IVORY := Color("ece5d3")
const IVORY_DIM := Color("b8b0a0")
const PANEL_BG := Color("161210f2")
const WOOD_DARK := Color("2a1e13")
const WOOD := Color("4a3320")
const WOOD_LIGHT := Color("6b4b2c")
const WALL_TOP := Color("262133")
const WALL_LOW := Color("2b211a")
const MATTRESS := Color("c9d2d8")
const BLANKET := Color("3b4a63")
const PILLOW := Color("e6e6ea")
const RED := Color("d9553f")
const BLUE := Color("6fa8ff")
const GREEN := Color("63c07f")

var queue: Array = []
var cursor := 0
var actions: Array = []
var gate_layer: CanvasLayer
var gate_title: Label
var gate_kicker: Label
var gate_name: Label
var gate_button: Button
var action_layer: CanvasLayer
var title_layer: CanvasLayer
var title_role_label: Label
var action_role_label: Label
var action_question: Label
var targets_box: VBoxContainer
var actor_chibi: Node3D
var bob_time := 0.0

func _ready() -> void:
	_build_room()
	_build_ui()
	queue = Game.night_queue()
	cursor = 0
	actions.clear()
	_show_gate()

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
	# Окружение: тёплая свеча против лунного холода, плотный туман
	var env := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("05070f")
	environment.ambient_light_color = Color("46538a")
	environment.ambient_light_energy = 0.42
	environment.tonemap_mode = Environment.TONE_MAPPER_ACES
	environment.fog_enabled = true
	environment.fog_light_color = Color("060a18")
	environment.fog_density = 0.028
	env.environment = environment
	add_child(env)

	var cam := Camera3D.new()
	cam.fov = 55.0
	cam.position = Vector3(3.55, 2.0, 3.35)
	add_child(cam)
	cam.look_at(Vector3(-0.2, 0.62, -1.0), Vector3.UP)

	# Лунный свет сквозь окно
	var moon := DirectionalLight3D.new()
	moon.light_color = Color("a9c3f2")
	moon.light_energy = 0.6
	moon.rotation_degrees = Vector3(-42, 14, 0)
	add_child(moon)

	var window_spot := SpotLight3D.new()
	window_spot.light_color = Color("b9d2ff")
	window_spot.light_energy = 2.4
	window_spot.spot_angle = 34.0
	window_spot.spot_range = 9.0
	window_spot.spot_attenuation = 1.1
	window_spot.position = Vector3(-3.8, 2.5, -0.6)
	add_child(window_spot)
	window_spot.look_at(Vector3(0.6, 0.3, -1.4), Vector3.UP)

	# Тёплый свет масляной лампы на столе
	var table_lamp_light := OmniLight3D.new()
	table_lamp_light.light_color = Color("ffbe73")
	table_lamp_light.light_energy = 2.8
	table_lamp_light.omni_range = 6.5
	table_lamp_light.position = Vector3(-2.15, 1.35, -1.05)
	add_child(table_lamp_light)

	# Пол и ковёр
	var floor_mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(8.6, 7.2)
	floor_mesh.mesh = plane
	floor_mesh.position = Vector3(0, 0, 0)
	floor_mesh.material_override = _material(Color("231a12"), 0.95)
	add_child(floor_mesh)

	_add_cylinder(1.55, 1.55, 0.03, Vector3(-0.5, 0.016, -0.75), _material(Color("33201c"), 1.0))
	_add_cylinder(1.12, 1.12, 0.034, Vector3(-0.5, 0.02, -0.75), _material(Color("40261f"), 1.0))

	# Стены: верх — тёмно-синий штукатур, низ — деревянные панели
	_add_box(Vector3(8.6, 3.5, 0.2), Vector3(0, 1.75, -3.15), _material(WALL_TOP, 0.95))
	_add_box(Vector3(8.6, 1.12, 0.06), Vector3(0, 0.56, -3.04), _material(WALL_LOW, 0.9))
	_add_box(Vector3(8.6, 0.08, 0.09), Vector3(0, 1.16, -3.03), _material(WOOD, 0.85))
	_add_box(Vector3(0.2, 3.5, 7.2), Vector3(-4.3, 1.75, 0), _material(WALL_TOP, 0.95))
	_add_box(Vector3(0.06, 1.12, 7.2), Vector3(-4.19, 0.56, 0), _material(WALL_LOW, 0.9))
	_add_box(Vector3(0.09, 0.08, 7.2), Vector3(-4.18, 1.16, 0), _material(WOOD, 0.85))
	_add_box(Vector3(0.2, 3.5, 7.2), Vector3(4.3, 1.75, 0), _material(Color("201c2b"), 0.95))
	_add_box(Vector3(8.6, 0.2, 7.2), Vector3(0, 3.44, 0), _material(Color("0e0e16"), 1.0))

	_build_window()
	_build_bed()
	_build_table_with_props()
	_build_chair()

	# Торшер в углу (Sculta) — тёплый контрапункт луне
	add_child(_instance_glb("res://assets/lamp.glb", Vector3(2.95, 0, -2.45), 0.0, 1.15))
	var lamp_light := OmniLight3D.new()
	lamp_light.light_color = Color("ffd9a0")
	lamp_light.light_energy = 1.7
	lamp_light.omni_range = 4.0
	lamp_light.position = Vector3(2.95, 2.1, -2.35)
	add_child(lamp_light)

func _build_window() -> void:
	# Окно на левой стене: ночное небо, луна, рама, жалюзи
	_add_box(Vector3(0.06, 1.55, 1.78), Vector3(-4.17, 2.12, -0.6), _emissive(Color("1a2552"), 1.0))

	# Луна — эмиссивный диск
	_add_cylinder(0.21, 0.21, 0.05, Vector3(-4.12, 2.32, -1.05), _emissive(Color("eef3ff"), 2.6), Vector3(0, 0, PI / 2.0), 32)

	# Рама окна
	var frame := _material(WOOD_DARK, 0.8)
	_add_box(Vector3(0.14, 0.1, 1.94), Vector3(-4.12, 2.94, -0.6), frame)
	_add_box(Vector3(0.14, 0.1, 1.94), Vector3(-4.12, 1.3, -0.6), frame)
	_add_box(Vector3(0.14, 1.72, 0.1), Vector3(-4.12, 2.12, 0.34), frame)
	_add_box(Vector3(0.14, 1.72, 0.1), Vector3(-4.12, 2.12, -1.54), frame)
	_add_box(Vector3(0.16, 1.66, 0.11), Vector3(-4.12, 2.12, -0.6), frame)  # центральная стойка

	# Подоконник
	_add_box(Vector3(0.3, 0.09, 2.0), Vector3(-4.12, 1.24, -0.6), _material(WOOD, 0.8))

	# Жалюзи: тонкие рейки под углом, небо просвечивает в щелях
	var slat := _material(Color("1f1a14"), 0.85)
	var y := 1.52
	while y <= 2.76:
		_add_box(Vector3(0.03, 0.05, 1.66), Vector3(-4.09, y, -0.6), slat, Vector3(0, 0, deg_to_rad(18.0)))
		y += 0.155

	# Лунный луч: два слоистых полупрозрачных квада, аддитивно
	var beam_mat := StandardMaterial3D.new()
	beam_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	beam_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	beam_mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	beam_mat.albedo_color = Color(0.55, 0.66, 0.95, 0.14)
	beam_mat.emission_enabled = true
	beam_mat.emission = Color("93b0e8")
	beam_mat.emission_energy_multiplier = 0.8

	var beam := MeshInstance3D.new()
	var beam_plane := PlaneMesh.new()
	beam_plane.size = Vector2(1.7, 4.6)
	beam.mesh = beam_plane
	beam.material_override = beam_mat
	beam.position = Vector3(-2.6, 1.55, -1.0)
	beam.rotation_degrees = Vector3(38, 12, 0)
	add_child(beam)

	var beam2 := MeshInstance3D.new()
	var beam_plane2 := PlaneMesh.new()
	beam_plane2.size = Vector2(0.9, 4.2)
	beam2.mesh = beam_plane2
	beam2.material_override = beam_mat
	beam2.position = Vector3(-2.35, 1.35, -1.12)
	beam2.rotation_degrees = Vector3(44, 10, 0)
	add_child(beam2)

func _build_bed() -> void:
	# Кровать у задней стены: изголовье — деревянное, одеяло тёмно-синее
	var wood := _material(WOOD, 0.8)
	var wood_dark := _material(WOOD_DARK, 0.85)
	var bx := 1.15
	var head_z := -2.72
	var foot_z := -1.05
	var length := absf(head_z - foot_z)
	var center_z := (head_z + foot_z) / 2.0

	# Стойки
	_add_box(Vector3(0.16, 1.5, 0.16), Vector3(bx - 0.78, 0.75, head_z), wood)
	_add_box(Vector3(0.16, 1.5, 0.16), Vector3(bx + 0.78, 0.75, head_z), wood)
	_add_box(Vector3(0.16, 0.85, 0.16), Vector3(bx - 0.78, 0.425, foot_z), wood)
	_add_box(Vector3(0.16, 0.85, 0.16), Vector3(bx + 0.78, 0.425, foot_z), wood)
	# Изголовье и ножная спинка
	_add_box(Vector3(1.56, 0.8, 0.1), Vector3(bx, 1.12, head_z), wood)
	_add_box(Vector3(1.56, 0.08, 0.14), Vector3(bx, 1.55, head_z), wood_dark)
	_add_box(Vector3(1.56, 0.42, 0.1), Vector3(bx, 0.66, foot_z), wood)
	_add_box(Vector3(1.56, 0.07, 0.14), Vector3(bx, 0.9, foot_z), wood_dark)
	# Боковые борта и основание
	_add_box(Vector3(0.09, 0.3, length), Vector3(bx - 0.74, 0.44, center_z), wood_dark)
	_add_box(Vector3(0.09, 0.3, length), Vector3(bx + 0.74, 0.44, center_z), wood_dark)
	_add_box(Vector3(1.4, 0.18, length - 0.05), Vector3(bx, 0.34, center_z), wood_dark)
	# Матрас
	_add_box(Vector3(1.42, 0.26, length - 0.08), Vector3(bx, 0.58, center_z), _material(MATTRESS, 0.92))
	# Одеяло (свернуто с одного конца) и подушка
	_add_box(Vector3(1.46, 0.12, length * 0.62), Vector3(bx, 0.72, center_z + 0.27), _material(BLANKET, 0.95))
	_add_box(Vector3(1.46, 0.07, 0.22), Vector3(bx, 0.755, center_z - 0.28), _material(Color("2e3a54"), 0.95))
	_add_box(Vector3(0.66, 0.17, 0.44), Vector3(bx - 0.34, 0.775, head_z + 0.36), _material(PILLOW, 0.9), Vector3(0, deg_to_rad(6.0), 0))

	# Спящий (Sculta chibi_classic) на боку у подушки
	var patient := _instance_glb("res://assets/chibi_classic.glb", Vector3(bx - 0.3, 0.88, foot_z - 0.18), 0.0, 0.62)
	patient.rotation = Vector3(deg_to_rad(-90.0), deg_to_rad(10.0), 0.0)
	add_child(patient)

func _build_table_with_props() -> void:
	# Круглый стол: газеты, монеты, масляная лампа
	var tx := -2.15
	var tz := -1.05
	var wood := _material(WOOD, 0.75)
	var wood_dark := _material(WOOD_DARK, 0.85)

	_add_cylinder(0.8, 0.8, 0.07, Vector3(tx, 0.88, tz), wood, Vector3.ZERO, 36)
	_add_cylinder(0.83, 0.83, 0.03, Vector3(tx, 0.845, tz), wood_dark, Vector3.ZERO, 36)
	_add_cylinder(0.12, 0.16, 0.78, Vector3(tx, 0.45, tz), wood_dark, Vector3.ZERO, 20)
	_add_cylinder(0.42, 0.46, 0.08, Vector3(tx, 0.05, tz), wood_dark, Vector3.ZERO, 28)

	# Бумаги (письма/телеграммы) — тонкие белые карточки
	var paper := _material(Color("d9d4c8"), 0.95)
	var paper_positions := [[-0.32, -0.12, 18.0], [0.18, 0.22, -32.0], [0.42, -0.25, 74.0], [-0.12, 0.42, -54.0], [-0.45, 0.28, -12.0], [0.05, -0.42, 40.0], [0.35, 0.05, 96.0]]
	for p in paper_positions:
		_add_box(Vector3(0.17, 0.006, 0.24), Vector3(tx + p[0], 0.919, tz + p[1]), paper, Vector3(0, deg_to_rad(p[2]), 0))

	# Монеты — мелкие золотые цилиндры
	var coin_mat := _material(Color("d8b25c"), 0.35, 0.85)
	var coin_positions := [[0.28, -0.08], [0.36, 0.0], [0.22, 0.28], [-0.18, -0.35], [-0.32, 0.1], [0.12, 0.12]]
	for p in coin_positions:
		_add_cylinder(0.036, 0.036, 0.014, Vector3(tx + p[0], 0.924, tz + p[1]), coin_mat, Vector3.ZERO, 16)

	# Масляная лампа: медное основание, стеклянная колба со свечой
	_add_cylinder(0.09, 0.12, 0.06, Vector3(tx + 0.02, 0.945, tz - 0.02), _material(Color("3a3a40"), 0.4, 0.7), Vector3.ZERO, 20)
	_add_cylinder(0.062, 0.075, 0.16, Vector3(tx + 0.02, 1.055, tz - 0.02), _emissive(Color("ffc46b"), 2.1), Vector3.ZERO, 20)
	_add_cylinder(0.075, 0.05, 0.035, Vector3(tx + 0.02, 1.16, tz - 0.02), _material(Color("2e2e34"), 0.45, 0.7), Vector3.ZERO, 20)
	_add_cylinder(0.018, 0.018, 0.05, Vector3(tx + 0.02, 1.2, tz - 0.02), _material(Color("55555e"), 0.4, 0.7), Vector3.ZERO, 10)

func _build_chair() -> void:
	# Стул у стола (Sculta)
	add_child(_instance_glb("res://assets/chair.glb", Vector3(-3.15, 0, -0.35), deg_to_rad(38.0), 1.05))

func _instance_glb(path: String, pos: Vector3, rot_y: float, scale_factor := 1.0) -> Node3D:
	var packed := load(path) as PackedScene
	var node := packed.instantiate() as Node3D
	node.position = pos
	node.rotation.y = rot_y
	node.scale = Vector3(scale_factor, scale_factor, scale_factor)
	return node

# ---------- UI ----------

func _style_panel() -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = PANEL_BG
	style.border_color = GOLD
	style.border_width_left = 1
	style.border_width_right = 1
	style.border_width_top = 1
	style.border_width_bottom = 1
	style.corner_radius_top_left = 10
	style.corner_radius_top_right = 10
	style.corner_radius_bottom_left = 10
	style.corner_radius_bottom_right = 10
	style.content_margin_left = 14.0
	style.content_margin_right = 14.0
	style.content_margin_top = 12.0
	style.content_margin_bottom = 12.0
	return style

func _style_button(bg: Color, border: Color) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = bg
	style.border_color = border
	style.border_width_left = 1
	style.border_width_right = 1
	style.border_width_top = 1
	style.border_width_bottom = 1
	style.corner_radius_top_left = 8
	style.corner_radius_top_right = 8
	style.corner_radius_bottom_left = 8
	style.corner_radius_bottom_right = 8
	style.content_margin_left = 12.0
	style.content_margin_right = 12.0
	style.content_margin_top = 6.0
	style.content_margin_bottom = 6.0
	return style

func _make_button(text: String, font_size: int, min_size: Vector2) -> Button:
	var btn := Button.new()
	btn.text = text
	btn.custom_minimum_size = min_size
	btn.add_theme_font_size_override("font_size", font_size)
	btn.add_theme_color_override("font_color", IVORY)
	btn.add_theme_color_override("font_hover_color", GOLD_BRIGHT)
	btn.add_theme_stylebox_override("normal", _style_button(Color("1d1713"), GOLD))
	btn.add_theme_stylebox_override("hover", _style_button(Color("2a211a"), GOLD_BRIGHT))
	btn.add_theme_stylebox_override("pressed", _style_button(Color("332619"), GOLD_BRIGHT))
	btn.add_theme_stylebox_override("focus", _style_button(Color("1d1713"), GOLD))
	return btn

func _make_divider() -> ColorRect:
	var divider := ColorRect.new()
	divider.custom_minimum_size = Vector2(0, 2)
	divider.color = GOLD
	divider.modulate = Color(1, 1, 1, 0.55)
	return divider

func _role_color(role: int) -> Color:
	match role:
		Game.Role.MAFIA:
			return RED
		Game.Role.SHERIFF:
			return BLUE
		_:
			return GREEN

func _role_name(role: int) -> String:
	match role:
		Game.Role.MAFIA:
			return "МАФИЯ"
		Game.Role.SHERIFF:
			return "ШЕРИФ"
		Game.Role.DOCTOR:
			return "ДОКТОР"
		_:
			return ""

func _build_ui() -> void:
	# --- полноэкранная «занавеска» перед ходом ---
	gate_layer = CanvasLayer.new()
	add_child(gate_layer)
	var gate_root := Control.new()
	gate_root.anchors_preset = Control.PRESET_FULL_RECT
	gate_root.anchor_right = 1.0
	gate_root.anchor_bottom = 1.0
	gate_layer.add_child(gate_root)
	var gate_dim := ColorRect.new()
	gate_dim.color = Color("05070fd9")
	gate_dim.anchors_preset = Control.PRESET_FULL_RECT
	gate_dim.anchor_right = 1.0
	gate_dim.anchor_bottom = 1.0
	gate_root.add_child(gate_dim)

	var gate_center := CenterContainer.new()
	gate_center.anchors_preset = Control.PRESET_FULL_RECT
	gate_center.anchor_right = 1.0
	gate_center.anchor_bottom = 1.0
	gate_root.add_child(gate_center)
	var gate_panel := PanelContainer.new()
	gate_panel.custom_minimum_size = Vector2(560, 0)
	gate_panel.add_theme_stylebox_override("panel", _style_panel())
	gate_center.add_child(gate_panel)
	var gate_vbox := VBoxContainer.new()
	gate_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	gate_vbox.add_theme_constant_override("separation", 14)
	gate_panel.add_child(gate_vbox)
	gate_kicker = Label.new()
	gate_kicker.text = "МАФИЯ: ТЁМНЫЕ УЛИЦЫ"
	gate_kicker.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	gate_kicker.add_theme_font_size_override("font_size", 15)
	gate_kicker.add_theme_color_override("font_color", IVORY_DIM)
	gate_vbox.add_child(gate_kicker)
	gate_title = Label.new()
	gate_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	gate_title.add_theme_font_size_override("font_size", 46)
	gate_title.add_theme_color_override("font_color", GOLD_BRIGHT)
	gate_title.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	gate_title.add_theme_constant_override("shadow_offset_x", 2)
	gate_title.add_theme_constant_override("shadow_offset_y", 3)
	gate_vbox.add_child(gate_title)
	gate_vbox.add_child(_make_divider())
	gate_name = Label.new()
	gate_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	gate_name.add_theme_font_size_override("font_size", 26)
	gate_name.add_theme_color_override("font_color", IVORY)
	gate_vbox.add_child(gate_name)
	gate_button = _make_button("Нажми, чтобы совершить свой ход", 21, Vector2(420, 64))
	gate_button.pressed.connect(_on_gate_pressed)
	gate_vbox.add_child(gate_button)

	# --- верхний титул «ХОД НОЧИ / РОЛЬ ...» ---
	title_layer = CanvasLayer.new()
	title_layer.visible = false
	add_child(title_layer)
	var title_root := Control.new()
	title_root.anchors_preset = Control.PRESET_FULL_RECT
	title_root.anchor_right = 1.0
	title_root.anchor_bottom = 1.0
	title_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title_layer.add_child(title_root)
	var title_vbox := VBoxContainer.new()
	title_vbox.anchors_preset = Control.PRESET_CENTER_TOP
	title_vbox.anchor_left = 0.5
	title_vbox.anchor_right = 0.5
	title_vbox.offset_left = -260
	title_vbox.offset_right = 260
	title_vbox.offset_top = 18
	title_vbox.add_theme_constant_override("separation", 0)
	title_root.add_child(title_vbox)
	var title_label := Label.new()
	title_label.text = "ХОД НОЧИ"
	title_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_label.add_theme_font_size_override("font_size", 44)
	title_label.add_theme_color_override("font_color", Color("e9ecf5"))
	title_label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.85))
	title_label.add_theme_constant_override("shadow_offset_x", 3)
	title_label.add_theme_constant_override("shadow_offset_y", 4)
	title_vbox.add_child(title_label)
	title_role_label = Label.new()
	title_role_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_role_label.add_theme_font_size_override("font_size", 16)
	title_role_label.add_theme_color_override("font_color", GOLD)
	title_vbox.add_child(title_role_label)

	# --- правая панель выбора цели ---
	action_layer = CanvasLayer.new()
	action_layer.visible = false
	add_child(action_layer)
	var panel := PanelContainer.new()
	panel.anchor_left = 1.0
	panel.anchor_right = 1.0
	panel.anchor_top = 0.0
	panel.anchor_bottom = 1.0
	panel.offset_left = -272
	panel.offset_right = -16
	panel.offset_top = 96
	panel.offset_bottom = -24
	panel.add_theme_stylebox_override("panel", _style_panel())
	action_layer.add_child(panel)
	var panel_vbox := VBoxContainer.new()
	panel_vbox.add_theme_constant_override("separation", 10)
	panel.add_child(panel_vbox)

	var tab := Label.new()
	tab.text = "ВЫБОР"
	tab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tab.add_theme_font_size_override("font_size", 15)
	tab.add_theme_color_override("font_color", IVORY_DIM)
	panel_vbox.add_child(tab)
	action_role_label = Label.new()
	action_role_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	action_role_label.add_theme_font_size_override("font_size", 34)
	action_role_label.add_theme_color_override("font_color", RED)
	panel_vbox.add_child(action_role_label)
	panel_vbox.add_child(_make_divider())
	action_question = Label.new()
	action_question.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	action_question.add_theme_font_size_override("font_size", 19)
	action_question.add_theme_color_override("font_color", IVORY)
	action_question.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	panel_vbox.add_child(action_question)
	targets_box = VBoxContainer.new()
	targets_box.add_theme_constant_override("separation", 10)
	panel_vbox.add_child(targets_box)

	var spacer := Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	panel_vbox.add_child(spacer)
	var hint := Label.new()
	hint.text = "Ход тайный.\nВыбор нельзя отменить."
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.add_theme_font_size_override("font_size", 12)
	hint.add_theme_color_override("font_color", IVORY_DIM)
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	panel_vbox.add_child(hint)

func _process(delta: float) -> void:
	bob_time += delta
	if actor_chibi != null:
		actor_chibi.position.y = sin(bob_time * 1.6) * 0.03

# ---------- Логика хода ----------

func _show_gate() -> void:
	if cursor >= queue.size():
		_finish_night()
		return
	var i := int(queue[cursor])
	gate_kicker.text = "МАФИЯ: ТЁМНЫЕ УЛИЦЫ"
	gate_title.text = "НОЧЬ %d" % [Game.day]
	gate_name.text = "Передай устройство:\n%s" % [Game.players[i]["name"]]
	gate_button.text = "Нажми, чтобы совершить свой ход"
	if gate_button.pressed.is_connected(_go_table):
		gate_button.pressed.disconnect(_go_table)
	if not gate_button.pressed.is_connected(_on_gate_pressed):
		gate_button.pressed.connect(_on_gate_pressed)
	gate_layer.visible = true
	action_layer.visible = false
	title_layer.visible = false

func _on_gate_pressed() -> void:
	gate_layer.visible = false
	action_layer.visible = true
	title_layer.visible = true
	if gate_button.pressed.is_connected(_on_gate_pressed):
		gate_button.pressed.disconnect(_on_gate_pressed)

	var i := int(queue[cursor])
	var role := int(Game.players[i]["role"])
	var role_label := _role_name(role)

	# Кто стоит у кровати
	if actor_chibi != null:
		actor_chibi.queue_free()
	var glb := "res://assets/chibi_mafia.glb" if role == Game.Role.MAFIA else "res://assets/chibi_classic.glb"
	actor_chibi = _instance_glb(glb, Vector3(0.15, 0, -0.72), atan2(1.0, -1.25), 1.0)
	add_child(actor_chibi)

	# Заголовки (верх и панель)
	title_role_label.text = "РОЛЬ — %s" % role_label
	action_role_label.text = role_label
	action_role_label.add_theme_color_override("font_color", _role_color(role))

	var question := ""
	var include_self := false
	match role:
		Game.Role.SHERIFF:
			question = "Шериф. Кого проверить?"
		Game.Role.MAFIA:
			question = "Мафия. Кого устранить?"
		Game.Role.DOCTOR:
			question = "Доктор. Кого вылечить?"
			include_self = true
	action_question.text = question

	# Кнопки целей
	for child in targets_box.get_children():
		child.queue_free()
	for t in Game.target_indices_except(i, include_self):
		var btn := _make_button(str(Game.players[t]["name"]), 19, Vector2(220, 52))
		btn.alignment = HORIZONTAL_ALIGNMENT_CENTER
		btn.pressed.connect(_on_target_picked.bind(t))
		targets_box.add_child(btn)

func _on_target_picked(target: int) -> void:
	var i := int(queue[cursor])
	var role := int(Game.players[i]["role"])
	var action_name := "check" if role == Game.Role.SHERIFF else ("kill" if role == Game.Role.MAFIA else "heal")
	actions.append({"actor": i, "target": target, "action": action_name})
	if role == Game.Role.SHERIFF:
		_show_verdict(Game.sheriff_verdict(target))
	else:
		_advance()

func _show_verdict(text: String) -> void:
	for child in targets_box.get_children():
		child.queue_free()
	action_question.text = "Результат проверки:\n" + text
	var ok := _make_button("Понятно", 19, Vector2(220, 54))
	ok.alignment = HORIZONTAL_ALIGNMENT_CENTER
	ok.pressed.connect(_advance)
	targets_box.add_child(ok)

func _advance() -> void:
	cursor += 1
	_show_gate()

func _finish_night() -> void:
	var deaths: Array[String] = Game.apply_night(actions)
	gate_layer.visible = true
	action_layer.visible = false
	title_layer.visible = false
	gate_title.text = "УТРО %d" % [Game.day]
	gate_name.text = "\n".join(deaths) if deaths.size() > 0 else "Тихая ночь. Никто не пострадал."
	gate_kicker.text = "ИТОГ НОЧИ"
	gate_button.text = "К обсуждению →"
	if gate_button.pressed.is_connected(_on_gate_pressed):
		gate_button.pressed.disconnect(_on_gate_pressed)
	if not gate_button.pressed.is_connected(_go_table):
		gate_button.pressed.connect(_go_table)

func _go_table() -> void:
	if gate_button.pressed.is_connected(_go_table):
		gate_button.pressed.disconnect(_go_table)
	if Game.winner != "":
		get_tree().change_scene_to_file("res://scenes/GameOver.tscn")
	else:
		get_tree().change_scene_to_file("res://scenes/Table.tscn")
