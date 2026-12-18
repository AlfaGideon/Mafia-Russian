# Настройки: тёмная «тыловая» комната в духе концепта set-05/33.
extends Control

var rows: VBoxContainer

func _ready() -> void:
	var bg := ColorRect.new()
	bg.color = Color("0b0d14")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	_paint_room()

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 90)
	margin.add_theme_constant_override("margin_right", 90)
	margin.add_theme_constant_override("margin_top", 26)
	margin.add_theme_constant_override("margin_bottom", 26)
	add_child(margin)

	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", _panel_style())
	margin.add_child(panel)
	var pad := MarginContainer.new()
	pad.add_theme_constant_override("margin_left", 26)
	pad.add_theme_constant_override("margin_right", 26)
	pad.add_theme_constant_override("margin_top", 18)
	pad.add_theme_constant_override("margin_bottom", 18)
	panel.add_child(pad)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 12)
	pad.add_child(col)

	var title := Label.new()
	title.text = "НАСТРОЙКИ"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 40)
	title.add_theme_color_override("font_color", Color("f5c76a"))
	col.add_child(title)

	col.add_child(_slider_row("🔊  ЗВУК", "sound", 0, 100))
	col.add_child(_slider_row("🎵  МУЗЫКА", "music", 0, 100))
	col.add_child(_language_row())
	col.add_child(_difficulty_row())
	col.add_child(_graphics_row())
	col.add_child(_toggle_row("📳  ВИБРАЦИЯ", "vibration"))

	var back := Button.new()
	back.text = "←  НАЗАД"
	back.custom_minimum_size = Vector2(0, 56)
	back.add_theme_font_size_override("font_size", 24)
	back.pressed.connect(_on_back)
	col.add_child(back)

func _paint_room() -> void:
	var wall := ColorRect.new()
	wall.color = Color("17100d")
	wall.anchors_preset = Control.PRESET_BOTTOM_WIDE
	wall.anchor_top = 0.55
	wall.anchor_bottom = 1.0
	add_child(wall)
	var floor := ColorRect.new()
	floor.color = Color("211712")
	floor.anchors_preset = Control.PRESET_BOTTOM_WIDE
	floor.anchor_top = 0.72
	floor.anchor_bottom = 1.0
	add_child(floor)
	var glow := ColorRect.new()
	glow.color = Color(0.38, 0.22, 0.08, 0.28)
	glow.anchors_preset = Control.PRESET_FULL_RECT
	add_child(glow)

func _panel_style() -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = Color(0.05, 0.055, 0.075, 0.92)
	s.border_color = Color("d8b15a")
	s.border_width_left = 2
	s.border_width_right = 2
	s.border_width_top = 2
	s.border_width_bottom = 2
	s.corner_radius_top_left = 14
	s.corner_radius_top_right = 14
	s.corner_radius_bottom_left = 14
	s.corner_radius_bottom_right = 14
	return s

func _row_label(text: String) -> Label:
	var l := Label.new()
	l.text = text
	l.custom_minimum_size = Vector2(260, 0)
	l.add_theme_font_size_override("font_size", 22)
	l.add_theme_color_override("font_color", Color("efe2c0"))
	return l

func _slider_row(label: String, key: String, min_v: float, max_v: float) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 14)
	row.add_child(_row_label(label))
	var slider := HSlider.new()
	slider.min_value = min_v
	slider.max_value = max_v
	slider.value = float(Game.settings.get(key, 0))
	slider.custom_minimum_size = Vector2(0, 34)
	slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	slider.value_changed.connect(func(v: float) -> void: Game.settings[key] = int(v))
	row.add_child(slider)
	return row

func _language_row() -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 14)
	row.add_child(_row_label("🌐  ЯЗЫК"))
	for lang in ["ru", "en"]:
		var b := Button.new()
		b.text = "RU" if lang == "ru" else "EN"
		b.toggle_mode = true
		b.button_pressed = Game.settings.get("language", "ru") == lang
		b.custom_minimum_size = Vector2(96, 42)
		b.pressed.connect(_set_language.bind(lang))
		row.add_child(b)
	return row

func _set_language(lang: String) -> void:
	Game.settings["language"] = lang
	# TODO: полная локализация экранов; сейчас выбор сохраняется для следующей сцены Локали.

func _set_difficulty(name: String) -> void:
	Game.settings["difficulty"] = name

func _difficulty_row() -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 14)
	row.add_child(_row_label("🛡️  СЛОЖНОСТЬ"))
	for name in ["Классика", "Продвинутая"]:
		var b := Button.new()
		b.text = name
		b.toggle_mode = true
		b.button_pressed = Game.settings.get("difficulty", "Классика") == name
		b.pressed.connect(_set_difficulty.bind(name))
		row.add_child(b)
	return row

func _graphics_row() -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 14)
	row.add_child(_row_label("⚙️  ГРАФИКА"))
	var opt := OptionButton.new()
	for name in ["Низкая", "Средняя", "Высокая"]:
		opt.add_item(name)
	opt.select(["Низкая", "Средняя", "Высокая"].find(Game.settings.get("graphics", "Средняя")))
	opt.item_selected.connect(func(i: int) -> void: Game.settings["graphics"] = ["Низкая", "Средняя", "Высокая"][i])
	row.add_child(opt)
	return row

func _toggle_row(label: String, key: String) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 14)
	row.add_child(_row_label(label))
	var check := CheckBox.new()
	check.button_pressed = bool(Game.settings.get(key, true))
	check.toggled.connect(func(v: bool) -> void: Game.settings[key] = v)
	row.add_child(check)
	return row

func _on_back() -> void:
	get_tree().change_scene_to_file("res://scenes/Main.tscn")
