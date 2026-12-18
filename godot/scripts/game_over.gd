# Финал партии: кто победил + вскрытие ролей + реванш.
extends Control

func _ready() -> void:
	var bg := ColorRect.new()
	bg.color = Color("0b0f1a")
	bg.anchors_preset = Control.PRESET_FULL_RECT
	bg.anchor_right = 1.0
	bg.anchor_bottom = 1.0
	add_child(bg)

	var scroll := ScrollContainer.new()
	scroll.anchors_preset = Control.PRESET_FULL_RECT
	scroll.anchor_right = 1.0
	scroll.anchor_bottom = 1.0
	add_child(scroll)
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 40)
	margin.add_theme_constant_override("margin_right", 40)
	margin.add_theme_constant_override("margin_top", 18)
	margin.add_theme_constant_override("margin_bottom", 18)
	margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(margin)
	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	margin.add_child(vbox)

	var title := Label.new()
	title.text = "🏁 Партия окончена"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 30)
	vbox.add_child(title)

	var winner_label := Label.new()
	if Game.winner == "mafia":
		winner_label.text = "МАФИЯ ПОБЕДИЛА!"
		winner_label.add_theme_color_override("font_color", Color("e74c3c"))
	else:
		winner_label.text = "ГОРОД ПОБЕДИЛ!"
		winner_label.add_theme_color_override("font_color", Color("f5c76a"))
	winner_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	winner_label.add_theme_font_size_override("font_size", 46)
	vbox.add_child(winner_label)

	var reveal := Label.new()
	var lines := PackedStringArray()
	for p in Game.players:
		var mark := "🙂" if p["alive"] else "💀"
		lines.append("%s  %s — %s" % [mark, p["name"], Game.role_name(int(p["role"]))])
	reveal.text = "\n".join(lines)
	reveal.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	reveal.add_theme_font_size_override("font_size", 21)
	vbox.add_child(reveal)

	var buttons := HBoxContainer.new()
	buttons.add_theme_constant_override("separation", 14)
	buttons.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_child(buttons)
	var rematch := Button.new()
	rematch.text = "🔁 Реванш"
	rematch.custom_minimum_size = Vector2(220, 56)
	rematch.add_theme_font_size_override("font_size", 22)
	rematch.pressed.connect(_on_rematch)
	buttons.add_child(rematch)
	var menu := Button.new()
	menu.text = "🏠 В меню"
	menu.custom_minimum_size = Vector2(220, 56)
	menu.add_theme_font_size_override("font_size", 22)
	menu.pressed.connect(_on_menu)
	buttons.add_child(menu)

func _on_rematch() -> void:
	var names := PackedStringArray()
	for p in Game.players:
		names.append(str(p["name"]))
	Game.new_game(Array(names))
	get_tree().change_scene_to_file("res://scenes/RoleReveal.tscn")

func _on_menu() -> void:
	get_tree().change_scene_to_file("res://scenes/Main.tscn")
