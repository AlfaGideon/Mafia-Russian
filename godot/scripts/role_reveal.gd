# Приватное вскрытие ролей перед первой ночью.
extends Control

var reveal_index := 0
var showing := false
var name_label: Label
var card: PanelContainer
var role_label: Label
var hint: Label
var primary: Button

func _ready() -> void:
	var bg := ColorRect.new()
	bg.color = Color("06080f")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var moon := ColorRect.new()
	moon.color = Color(0.05, 0.08, 0.16, 0.65)
	moon.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(moon)

	var vbox := VBoxContainer.new()
	vbox.set_anchors_preset(Control.PRESET_FULL_RECT)
	vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_theme_constant_override("separation", 16)
	add_child(vbox)

	hint = Label.new()
	hint.text = "Передай устройство игроку"
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.add_theme_font_size_override("font_size", 22)
	hint.add_theme_color_override("font_color", Color("9aa3b8"))
	vbox.add_child(hint)

	name_label = Label.new()
	name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_label.add_theme_font_size_override("font_size", 54)
	name_label.add_theme_color_override("font_color", Color("f5c76a"))
	vbox.add_child(name_label)

	card = PanelContainer.new()
	card.custom_minimum_size = Vector2(420, 300)
	card.add_theme_stylebox_override("panel", _card_style(false))
	vbox.add_child(card)
	var card_col := VBoxContainer.new()
	card_col.alignment = BoxContainer.ALIGNMENT_CENTER
	card_col.add_theme_constant_override("separation", 10)
	card.add_child(card_col)
	role_label = Label.new()
	role_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	role_label.add_theme_font_size_override("font_size", 64)
	role_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	card_col.add_child(role_label)

	primary = Button.new()
	primary.custom_minimum_size = Vector2(360, 64)
	primary.add_theme_font_size_override("font_size", 26)
	primary.pressed.connect(_on_primary)
	vbox.add_child(primary)

	_show_pass()

func _card_style(revealed: bool) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = Color("241a10") if not revealed else Color("101724")
	s.border_color = Color("d8b15a")
	s.border_width_left = 4
	s.border_width_right = 4
	s.border_width_top = 4
	s.border_width_bottom = 4
	s.corner_radius_top_left = 16
	s.corner_radius_top_right = 16
	s.corner_radius_bottom_left = 16
	s.corner_radius_bottom_right = 16
	s.shadow_color = Color(0, 0, 0, 0.65)
	s.shadow_size = 18
	return s

func _show_pass() -> void:
	showing = false
	var alive := []
	for i in Game.players.size():
		if Game.players[i]["alive"]:
			alive.append(i)
	if reveal_index >= alive.size():
		get_tree().change_scene_to_file("res://scenes/NightRoom.tscn")
		return
	var i: int = alive[reveal_index]
	hint.text = "Передай устройство игроку\n(роль увидишь только ты)"
	name_label.text = str(Game.players[i]["name"])
	card.add_theme_stylebox_override("panel", _card_style(false))
	role_label.text = "?"
	role_label.add_theme_color_override("font_color", Color("d8b15a"))
	primary.text = "👁  ПОСМОТРЕТЬ МОЮ РОЛЬ"

func _show_role() -> void:
	showing = true
	var alive := []
	for i in Game.players.size():
		if Game.players[i]["alive"]:
			alive.append(i)
	var i: int = alive[reveal_index]
	hint.text = "Запомни роль. Загони телефон в карман перед передачей."
	card.add_theme_stylebox_override("panel", _card_style(true))
	role_label.text = Game.role_badge(int(Game.players[i]["role"]))
	role_label.add_theme_color_override("font_color", Color("f5c76a"))
	if reveal_index + 1 < alive.size():
		primary.text = "ДАЛЬШЕ →"
	else:
		primary.text = "К НОЧИ →"

func _on_primary() -> void:
	if not showing:
		_show_role()
		return
	reveal_index += 1
	_show_pass()
