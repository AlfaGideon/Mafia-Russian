# Главное меню «Мафия — Тёмные улицы»
extends Control

var player_count := 8
var count_label: Label

func _ready() -> void:
	var bg := ColorRect.new()
	bg.color = Color("0b0f1a")
	bg.anchors_preset = Control.PRESET_FULL_RECT
	add_child(bg)

	var margin := MarginContainer.new()
	margin.anchors_preset = Control.PRESET_FULL_RECT
	margin.add_theme_constant_override("margin_left", 40)
	margin.add_theme_constant_override("margin_right", 40)
	margin.add_theme_constant_override("margin_top", 16)
	margin.add_theme_constant_override("margin_bottom", 16)
	add_child(margin)

	var hbox := HBoxContainer.new()
	hbox.add_theme_constant_override("separation", 48)
	margin.add_child(hbox)

	# Левая колонка — иконка
	var icon_holder := HBoxContainer.new()
	icon_holder.alignment = BoxContainer.ALIGNMENT_CENTER
	var icon := Label.new()
	icon.text = "🎩"
	icon.add_theme_font_size_override("font_size", 180)
	icon_holder.add_child(icon)
	hbox.add_child(icon_holder)

	# Правая колонка — заголовок и кнопки
	var vbox := VBoxContainer.new()
	vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vbox.add_theme_constant_override("separation", 14)
	hbox.add_child(vbox)

	var title := Label.new()
	title.text = "МАФИЯ\nТёмные улицы"
	title.add_theme_font_size_override("font_size", 64)
	title.add_theme_color_override("font_color", Color("f5c76a"))
	vbox.add_child(title)

	var tagline := Label.new()
	tagline.text = "Город спит. Мафия — нет."
	tagline.add_theme_font_size_override("font_size", 20)
	tagline.add_theme_color_override("font_color", Color("9aa3b8"))
	vbox.add_child(tagline)

	# Выбор числа игроков
	var count_row := HBoxContainer.new()
	count_row.add_theme_constant_override("separation", 12)
	vbox.add_child(count_row)
	var minus_btn := _make_button("−", _on_minus)
	minus_btn.custom_minimum_size = Vector2(54, 46)
	count_row.add_child(minus_btn)
	count_label = Label.new()
	count_label.text = "Игроков: %d" % player_count
	count_label.add_theme_font_size_override("font_size", 24)
	count_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	count_row.add_child(count_label)
	var plus_btn := _make_button("+", _on_plus)
	plus_btn.custom_minimum_size = Vector2(54, 46)
	count_row.add_child(plus_btn)

	var play_btn := _make_button("🃏  Играть", _on_play)
	play_btn.custom_minimum_size = Vector2(0, 64)
	play_btn.add_theme_font_size_override("font_size", 30)
	_style_primary(play_btn)
	vbox.add_child(play_btn)

	var quit_btn := _make_button("Выйти", _on_quit)
	vbox.add_child(quit_btn)

	var rules := Label.new()
	rules.text = "Правила: город вычисляет мафию голосованием днём. Мафия ночью убивает.\nДоктор лечит, шериф проверяет. Исключение — строгим большинством живых."
	rules.add_theme_font_size_override("font_size", 15)
	rules.add_theme_color_override("font_color", Color("6f7891"))
	rules.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vbox.add_child(rules)

func _make_button(text: String, callback: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, 48)
	b.add_theme_font_size_override("font_size", 20)
	b.pressed.connect(callback)
	return b

func _style_primary(b: Button) -> void:
	var style := StyleBoxFlat.new()
	style.bg_color = Color("e0a63f")
	style.corner_radius_top_left = 10
	style.corner_radius_top_right = 10
	style.corner_radius_bottom_left = 10
	style.corner_radius_bottom_right = 10
	b.add_theme_stylebox_override("normal", style)
	b.add_theme_color_override("font_color", Color("241a05"))

func _on_minus() -> void:
	player_count = max(6, player_count - 1)
	count_label.text = "Игроков: %d" % player_count

func _on_plus() -> void:
	player_count = min(12, player_count + 1)
	count_label.text = "Игроков: %d" % player_count

func _on_play() -> void:
	var names := Game.DEFAULT_NAMES.slice(0, player_count)
	Game.new_game(names)
	get_tree().change_scene_to_file("res://scenes/NightRoom.tscn")

func _on_quit() -> void:
	get_tree().quit()
