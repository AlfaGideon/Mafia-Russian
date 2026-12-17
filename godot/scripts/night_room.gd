# Ночная 3D-комната: спальня с кроватью, врач/убийца у кровати.
extends Node3D

var queue: Array = []
var cursor := 0
var actions: Array = []
var gate_layer: CanvasLayer
var gate_title: Label
var gate_button: Button
var action_layer: CanvasLayer
var action_title: Label
var target_box: GridContainer
var actor_chibi: Node3D
var bob_time := 0.0

func _ready() -> void:
	_build_room()
	_build_ui()
	queue = Game.night_queue()
	cursor = 0
	actions.clear()
	_show_gate()

func _build_room() -> void:
	# Окружение (фон сцены)
	var env := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("070a1c")
	environment.ambient_light_color = Color("8fa3d9")
	environment.ambient_light_energy = 0.5
	environment.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.environment = environment
	add_child(env)

	var cam := Camera3D.new()
	cam.position = Vector3(2.6, 1.7, 2.1)
	add_child(cam)
	cam.look_at(Vector3(0.15, 0.55, -1.0), Vector3.UP)

	# Свет
	var moon := DirectionalLight3D.new()
	moon.light_color = Color("bcd6ff")
	moon.light_energy = 0.9
	moon.rotation_degrees = Vector3(-35, 25, 0)
	add_child(moon)

	var lamp_light := OmniLight3D.new()
	lamp_light.light_color = Color("ffd9a0")
	lamp_light.light_energy = 2.4
	lamp_light.omni_range = 5.5
	lamp_light.position = Vector3(-1.55, 1.5, -1.85)
	add_child(lamp_light)

	# Пол
	var floor_mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(7.0, 6.0)
	floor_mesh.mesh = plane
	var floor_mat := StandardMaterial3D.new()
	floor_mat.albedo_color = Color("241a12")
	floor_mat.roughness = 0.95
	floor_mesh.material_override = floor_mat
	add_child(floor_mesh)

	# Задняя стена
	_add_box(Vector3(7.0, 3.2, 0.15), Vector3(0, 1.6, -2.6), Color("2a2033"))
	# Левая стена
	_add_box(Vector3(0.15, 3.2, 6.0), Vector3(-3.5, 1.6, 0), Color("241c2b"))
	# Лупа/окно: тёмное полотно + луна (эмиссив)
	_add_box(Vector3(1.5, 1.15, 0.08), Vector3(1.15, 2.0, -2.52), Color("0b1030"), true, Color("4a5da8"), 1.4)
	var moon_disc := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.17
	cyl.bottom_radius = 0.17
	cyl.height = 0.04
	moon_disc.mesh = cyl
	moon_disc.rotation_degrees = Vector3(90, 0, 0)
	moon_disc.position = Vector3(1.35, 2.12, -2.48)
	var moon_mat := StandardMaterial3D.new()
	moon_mat.albedo_color = Color("eef4ff")
	moon_mat.emission_enabled = true
	moon_mat.emission = Color("dceaff")
	moon_mat.emission_energy_multiplier = 2.2
	moon_disc.material_override = moon_mat
	add_child(moon_disc)

	# Кровать и торшер (GLB, сгенерированы Sculta)
	add_child(_instance_glb("res://assets/bed.glb", Vector3(0.62, 0, -1.15), 0.0))
	add_child(_instance_glb("res://assets/lamp.glb", Vector3(-1.55, 0, -1.9), 0.0))
	# Пациент (лежит на боку)
	var patient := _instance_glb("res://assets/chibi_classic.glb", Vector3(0.62, 0.68, -1.12), 0.0)
	patient.rotation = Vector3(0, 0, deg_to_rad(90.0))
	add_child(patient)

func _add_box(size: Vector3, pos: Vector3, color: Color, emissive_on := false, emissive_color := Color.BLACK, emissive_energy := 0.0) -> void:
	var mesh_instance := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mesh_instance.mesh = box
	mesh_instance.position = pos
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	if emissive_on:
		mat.emission_enabled = true
		mat.emission = emissive_color
		mat.emission_energy_multiplier = emissive_energy
	mesh_instance.material_override = mat
	add_child(mesh_instance)

func _instance_glb(path: String, pos: Vector3, rot_y: float) -> Node3D:
	var packed := load(path) as PackedScene
	var node := packed.instantiate() as Node3D
	node.position = pos
	node.rotation.y = rot_y
	return node

func _build_ui() -> void:
	gate_layer = CanvasLayer.new()
	add_child(gate_layer)
	var gate_root := Control.new()
	gate_root.anchors_preset = Control.PRESET_FULL_RECT
	gate_root.anchor_right = 1.0
	gate_root.anchor_bottom = 1.0
	gate_layer.add_child(gate_root)
	var gate_panel := ColorRect.new()
	gate_panel.color = Color("070a1cee")
	gate_panel.anchors_preset = Control.PRESET_FULL_RECT
	gate_panel.anchor_right = 1.0
	gate_panel.anchor_bottom = 1.0
	gate_root.add_child(gate_panel)
	var gate_vbox := VBoxContainer.new()
	gate_vbox.anchors_preset = Control.PRESET_CENTER
	gate_root.add_child(gate_vbox)
	gate_title = Label.new()
	gate_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	gate_title.add_theme_font_size_override("font_size", 34)
	gate_title.add_theme_color_override("font_color", Color("f5c76a"))
	gate_vbox.add_child(gate_title)
	gate_button = Button.new()
	gate_button.text = "Нажми, чтобы совершить свой ход"
	gate_button.custom_minimum_size = Vector2(420, 64)
	gate_button.add_theme_font_size_override("font_size", 22)
	gate_button.pressed.connect(_on_gate_pressed)
	gate_vbox.add_child(gate_button)

	action_layer = CanvasLayer.new()
	action_layer.visible = false
	add_child(action_layer)
	var action_panel := PanelContainer.new()
	action_panel.anchors_preset = Control.PRESET_BOTTOM_WIDE
	action_panel.anchor_top = 1.0
	action_panel.anchor_bottom = 1.0
	action_layer.add_child(action_panel)
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 16)
	margin.add_theme_constant_override("margin_right", 16)
	margin.add_theme_constant_override("margin_top", 10)
	margin.add_theme_constant_override("margin_bottom", 10)
	action_panel.add_child(margin)
	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 8)
	margin.add_child(vbox)
	action_title = Label.new()
	action_title.add_theme_font_size_override("font_size", 24)
	action_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vbox.add_child(action_title)
	target_box = GridContainer.new()
	target_box.columns = 4
	target_box.add_theme_constant_override("h_separation", 10)
	target_box.add_theme_constant_override("v_separation", 10)
	vbox.add_child(target_box)

func _process(delta: float) -> void:
	bob_time += delta
	if actor_chibi != null:
		actor_chibi.position.y = sin(bob_time * 1.6) * 0.02

func _show_gate() -> void:
	if cursor >= queue.size():
		_finish_night()
		return
	var i := int(queue[cursor])
	gate_title.text = "Ночь %d.\nПередай устройство: %s" % [Game.day, Game.players[i]["name"]]
	gate_layer.visible = true
	action_layer.visible = false

func _on_gate_pressed() -> void:
	gate_layer.visible = false
	action_layer.visible = true
	var i := int(queue[cursor])
	var role := int(Game.players[i]["role"])
	# кто стоит у кровати
	if actor_chibi != null:
		actor_chibi.queue_free()
	var glb := "res://assets/chibi_mafia.glb" if role == Game.Role.MAFIA else "res://assets/chibi_classic.glb"
	actor_chibi = _instance_glb(glb, Vector3(-0.35, 0, -0.35), deg_to_rad(18))
	add_child(actor_chibi)
	# вопрос
	var question := "Кого?"
	var include_self := false
	match role:
		Game.Role.SHERIFF:
			question = "Шериф. Кого проверить?"
		Game.Role.MAFIA:
			question = "Мафия. Кого устранить?"
		Game.Role.DOCTOR:
			question = "Доктор. Кого вылечить?"
			include_self = true
	action_title.text = question
	# кнопки целей
	for child in target_box.get_children():
		child.queue_free()
	for t in Game.target_indices_except(i, include_self):
		var btn := Button.new()
		btn.text = str(Game.players[t]["name"])
		btn.custom_minimum_size = Vector2(150, 54)
		btn.add_theme_font_size_override("font_size", 18)
		btn.pressed.connect(_on_target_picked.bind(t))
		target_box.add_child(btn)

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
	for child in target_box.get_children():
		child.queue_free()
	action_title.text = "Результат проверки:\n" + text
	var ok := Button.new()
	ok.text = "Понятно"
	ok.custom_minimum_size = Vector2(220, 54)
	ok.pressed.connect(_advance)
	target_box.add_child(ok)

func _advance() -> void:
	cursor += 1
	_show_gate()

func _finish_night() -> void:
	var deaths: Array[String] = Game.apply_night(actions)
	gate_layer.visible = true
	action_layer.visible = false
	gate_title.text = "Утро %d.\n%s" % [Game.day, "\n".join(deaths) if deaths.size() > 0 else "Тихая ночь. Никто не пострадал."]
	gate_button.text = "К обсуждению →"
	for c in gate_button.pressed.get_connections():
		gate_button.pressed.disconnect(c["callable"])
	gate_button.pressed.connect(_go_table)

func _go_table() -> void:
	if Game.winner != "":
		get_tree().change_scene_to_file("res://scenes/GameOver.tscn")
	else:
		get_tree().change_scene_to_file("res://scenes/Table.tscn")
