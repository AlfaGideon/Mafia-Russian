# Ядро партии «Мафия — Тёмные улицы» (Godot 4).
# Упрощённое, но честное ядро: классическая версия правил.
# Полная версия с дополнениями — в docs/GDD.md (роли Дон, Путана, Камикадзе и т.д. — TODO).
extends Node

enum Role { CIVILIAN, SHERIFF, DOCTOR, MAFIA }

const ROLE_NAMES := {
	Role.CIVILIAN: "Мирный житель",
	Role.SHERIFF: "Шериф",
	Role.DOCTOR: "Доктор",
	Role.MAFIA: "Мафия",
}

const ROLE_BADGES := {
	Role.CIVILIAN: "🃏  КАРТА\nМИРНОГО",
	Role.SHERIFF: "⭐  ШЕРИФ",
	Role.DOCTOR: "💉  ДОКТОР",
	Role.MAFIA: "🔫  МАФИЯ",
}

const DEFAULT_NAMES := ["Аня", "Борис", "Вера", "Гена", "Дина", "Егор", "Женя", "Зина", "Иван", "Катя", "Лёва", "Маша"]

var rng := RandomNumberGenerator.new()
var players: Array = []          # {"name": String, "role": int, "alive": bool}
var day: int = 1
var log: Array[String] = []
var winner: String = ""          # "", "town", "mafia"
var settings := {
	"sound": 80,
	"music": 65,
	"language": "ru",
	"difficulty": "Классика",
	"graphics": "Средняя",
	"vibration": true,
}

func new_game(names: Array) -> void:
	rng.randomize()
	players.clear()
	day = 1
	log.clear()
	winner = ""
	var n := names.size()
	var mafia_n: int = max(1, int(floor((n - 1) / 4.0)))
	var deck: Array = []
	for _i in mafia_n:
		deck.append(Role.MAFIA)
	deck.append(Role.SHERIFF)
	if n >= 6:
		deck.append(Role.DOCTOR)
	while deck.size() < n:
		deck.append(Role.CIVILIAN)
	deck.shuffle()
	for i in n:
		players.append({"name": str(names[i]), "role": deck[i], "alive": true})
	log.append("Партия началась. Карты розданы.")

func alive_indices() -> Array:
	var out: Array = []
	for i in players.size():
		if players[i]["alive"]:
			out.append(i)
	return out

func alive_count() -> int:
	return alive_indices().size()

func mafia_alive() -> int:
	var c := 0
	for p in players:
		if p["alive"] and p["role"] == Role.MAFIA:
			c += 1
	return c

func town_alive() -> int:
	var c := 0
	for p in players:
		if p["alive"] and p["role"] != Role.MAFIA:
			c += 1
	return c

func role_name(role: int) -> String:
	return ROLE_NAMES.get(role, "???")

func role_badge(role: int) -> String:
	return ROLE_BADGES.get(role, "?")

## Вызывается после любых смертей. "" если партия продолжается.
func check_winner() -> String:
	if mafia_alive() == 0:
		return "town"
	if mafia_alive() >= town_alive():
		return "mafia"
	return ""

## Ночная очередь: шериф → мафия → доктор.
func night_queue() -> Array:
	var order := [Role.SHERIFF, Role.MAFIA, Role.DOCTOR]
	var out: Array = []
	for role in order:
		for i in players.size():
			if players[i]["alive"] and players[i]["role"] == role:
				out.append(i)
	return out

## actions: [{"actor": int, "target": int, "action": "check"|"kill"|"heal"}]
## Возвращает массив имён погибших.
func apply_night(actions: Array) -> Array[String]:
	var deaths: Array[String] = []
	var healed := -1
	for a in actions:
		if str(a["action"]) == "heal":
			healed = int(a["target"])
	for a in actions:
		if str(a["action"]) == "kill":
			var t := int(a["target"])
			if t == healed:
				continue
			if players[t]["alive"]:
				players[t]["alive"] = false
				deaths.append(players[t]["name"])
	for d in deaths:
		log.append(str(d) + " найден(а) мёртвым(ой) утром.")
	if deaths.is_empty():
		log.append("Тихая ночь. Никто не пострадал.")
	winner = check_winner()
	return deaths

## Порядок выступлений на день (со сдвигом по дням).
func speech_order() -> Array:
	var alive := alive_indices()
	if alive.is_empty():
		return []
	var offset := day % alive.size()
	return alive.slice(offset) + alive.slice(0, offset)

## Строгое большинство от всех живых для исключения.
func majority_needed() -> int:
	return int(floor(alive_count() / 2.0)) + 1

## Исключить по голосованию; инкрементирует day.
func eliminate(index: int) -> void:
	if index >= 0 and players[index]["alive"]:
		players[index]["alive"] = false
		log.append("Город исключил " + str(players[index]["name"]) + ".")
	elif index < 0:
		log.append("Голоса разделились — исключения не будет.")
	winner = check_winner()
	day += 1

func sheriff_verdict(target_index: int) -> String:
	return "МАФИЯ!" if players[target_index]["role"] == Role.MAFIA else "Мирный."

func target_indices_except(self_index: int, include_self: bool = false) -> Array:
	var out: Array = []
	for i in players.size():
		if players[i]["alive"] and (include_self or i != self_index):
			out.append(i)
	return out
