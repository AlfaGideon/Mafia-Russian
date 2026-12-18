# Обучение: речь → ночь → голосование строгим большинством.
extends Control

func _ready() -> void:
	var bg := ColorRect.new()
	bg.color = Color("0a0d16")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var vbox := VBoxContainer.new()
	vbox.set_anchors_preset(Control.PRESET_FULL_RECT)
	vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_theme_constant_override("separation", 18)
	add_child(vbox)

	var title := Label.new()
	title.text = "КАК ИГРАТЬ"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 46)
	title.add_theme_color_override("font_color", Color("f5c76a"))
	vbox.add_child(title)

	var steps := HBoxContainer.new()
	steps.alignment = BoxContainer.ALIGNMENT_CENTER
	steps.add_theme_constant_override("separation", 18)
	vbox.add_child(steps)
	steps.add_child(_step_card("🗣️", "1\nДЕНЬ", "Слово переходит\nпо кругу, со сдвигом\nкаждого дня."))
	steps.add_child(_arrow())
	steps.add_child(_step_card("🌙", "2\nНОЧЬ", "Шериф проверяет,\nМафия выбирает жертву,\nДоктор лечит."))
	steps.add_child(_arrow())
	steps.add_child(_step_card("✋", "3\nГОЛОС", "Исключаем игрока\nтолько строгим\nбольшинством живых."))

	var note := Label.new()
	note.text = "Воздержавшиеся не голосуют «за». Ничья или отсутствие большинства — никто не выбывает."
	note.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	note.add_theme_font_size_override("font_size", 18)
	note.add_theme_color_override("font_color", Color("b9ad90"))
	vbox.add_child(note)

	var buttons := HBoxContainer.new()
	buttons.alignment = BoxContainer.ALIGNMENT_CENTER
	buttons.add_theme_constant_override("separation", 14)
	vbox.add_child(buttons)
	var back := Button.new()
	back.text = "← НАЗАД"
	back.custom_minimum_size = Vector2(180, 54)
	back.pressed.connect(func() -> void: get_tree().change_scene_to_file("res://scenes/Main.tscn"))
	buttons.add_child(back)
	var play := Button.new()
	play.text = "ИГРАТЬ →"
	play.custom_minimum_size = Vector2(220, 54)
	play.pressed.connect(func() -> void: get_tree().change_scene_to_file("res://scenes/Main.tscn"))
	buttons.add_child(play)

func _step_card(icon: String, head: String, body: String) -> PanelContainer:
	var card := PanelContainer.new()
	var s := StyleBoxFlat.new()
	s.bg_color = Color(0.055, 0.06, 0.08, 0.95)
	s.border_color = Color("d8b15a")
	s.border_width_left = 2
	s.border_width_right = 2
	s.border_width_top = 2
	s.border_width_bottom = 2
	s.corner_radius_top_left = 12
	s.corner_radius_top_right = 12
	s.corner_radius_bottom_left = 12
	s.corner_radius_bottom_right = 12
	card.add_theme_stylebox_override("panel", s)
	card.custom_minimum_size = Vector2(250, 300)
	var col := VBoxContainer.new()
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.add_theme_constant_override("separation", 10)
	card.add_child(col)
	var i := Label.new()
	i.text = icon
	i.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	i.add_theme_font_size_override("font_size", 64)
	col.add_child(i)
	var h := Label.new()
	h.text = head
	h.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	h.add_theme_font_size_override("font_size", 28)
	h.add_theme_color_override("font_color", Color("f5c76a"))
	col.add_child(h)
	var b := Label.new()
	b.text = body
	b.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	b.add_theme_font_size_override("font_size", 17)
	b.add_theme_color_override("font_color", Color("e8dcc0"))
	b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	col.add_child(b)
	return card

func _arrow() -> Label:
	var a := Label.new()
	a.text = "→"
	a.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	a.add_theme_font_size_override("font_size", 42)
	a.add_theme_color_override("font_color", Color("d8b15a"))
	return a
