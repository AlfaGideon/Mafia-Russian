# Загрузочная заставка «МАФИЯ: ТЁМНЫЕ УЛИЦЫ».
extends Control

var elapsed := 0.0
var done := false
var fill: Panel
var shimmer: Panel

func _ready() -> void:
	theme_type_variation = ""
	var bg := ColorRect.new()
	bg.color = Color("05070e")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var glow := ColorRect.new()
	glow.color = Color(0.14, 0.07, 0.03, 0.55)
	glow.set_anchors_preset(Control.PRESET_FULL_RECT)
	glow.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(glow)

	var vbox := VBoxContainer.new()
	vbox.set_anchors_preset(Control.PRESET_FULL_RECT)
	vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_theme_constant_override("separation", 18)
	add_child(vbox)

	var icon := TextureRect.new()
	icon.texture = load("res://assets/app_icon.png") as Texture2D
	icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	icon.custom_minimum_size = Vector2(0, 330)
	vbox.add_child(icon)

	var title := Label.new()
	title.text = "ЗАГРУЗКА"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 30)
	title.add_theme_color_override("font_color", Color("d8b15a"))
	vbox.add_child(title)

	var bar_bg := Panel.new()
	bar_bg.custom_minimum_size = Vector2(560, 18)
	bar_bg.add_theme_stylebox_override("panel", _bar_style(Color("241a05"), 0, Color("e0a63f"), 2))
	vbox.add_child(bar_bg)
	fill = Panel.new()
	fill.position = Vector2(3, 3)
	fill.size = Vector2(120, 12)
	fill.add_theme_stylebox_override("panel", _bar_style(Color("e0a63f"), 6, Color("ffd98a"), 1))
	bar_bg.add_child(fill)
	shimmer = Panel.new()
	shimmer.position = Vector2(0, 0)
	shimmer.size = Vector2(70, 12)
	shimmer.add_theme_stylebox_override("panel", _bar_style(Color(1, 1, 1, 0.28), 6, Color(1, 1, 1, 0), 0))
	fill.add_child(shimmer)

func _bar_style(bg: Color, radius: int, border: Color, border_width: int) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.corner_radius_top_left = radius
	s.corner_radius_top_right = radius
	s.corner_radius_bottom_left = radius
	s.corner_radius_bottom_right = radius
	s.border_color = border
	s.border_width_left = border_width
	s.border_width_right = border_width
	s.border_width_top = border_width
	s.border_width_bottom = border_width
	return s

func _process(delta: float) -> void:
	if done:
		return
	elapsed += delta
	var p: float = clampf(elapsed / 1.45, 0.0, 1.0)
	var eased: float = 1.0 - pow(1.0 - p, 3.0)
	fill.size.x = max(12.0, (554.0 * eased))
	shimmer.position.x = fposmod(elapsed * 260.0, max(1.0, fill.size.x))
	if elapsed >= 1.65:
		done = true
		get_tree().change_scene_to_file("res://scenes/Main.tscn")
