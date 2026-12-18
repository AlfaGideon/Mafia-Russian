# Мафия — Тёмные улицы · версия на Godot 4

Горизонтальная (landscape) настольная 3D-игра в «Мафию»: все сидят за круглым столом, днём — обсуждение и голосование, ночью — каждый заходит в свою комнату. Референсы — `art/dark-streets-concepts/` (RU/EN-макеты); в игре всё собирается настоящей геометрией Godot + UI `CanvasLayer`, а не слайдшоу-картинками.

## Что внутри

- `scenes/Loading.tscn` → запуск игры: заставка «ЗАГРУЗКА» с эмблемой (landscape).
- `scenes/Main.tscn` — 3D-главное меню: круглый стол, chibi-мафия по кругу, свеча, монеты/карты, большой `ИГРАТЬ`, выбор 6–12, `RU/EN`, кнопки `?` и `⚙`.
- `scenes/HowToPlay.tscn` — «КАК ИГРАТЬ»: день → ночь → голосование строгим большинством.
- `scenes/Settings.tscn` — «НАСТРОЙКИ»: звук/музыка, язык, сложность, графика, вибрация (сохраняются в `Game.settings`).
- `scenes/RoleReveal.tscn` — «ТВОЯ РОЛЬ»: приватное вскрытие роли по очереди до первой ночи.
- `scenes/NightRoom.tscn` — ночь: ход по ролям Шериф → Мафия → Доктор (приватные ходы).
- `scenes/Table.tscn` — день за столом: речи, голосование строгим большинством живых, монеты/карты/стулья.
- `scenes/GameOver.tscn` — финал: победитель, вскрытие, реванш.
- `scripts/game.gd` — ядро (автозагрузка `Game`): раздача, ночь, строгое большинство, `Game.settings`.
- `assets/*.glb` — модели, сгенерированные Sculta (`chibis`, `bed`, `table`, `lamp`, `chair`, `coin`, `card`); `assets/app_icon.png` — выбранная иконка из концептов.

## Как запустить (на вашем компьютере)

1. Установите **Godot 4.2 или новее** (Standard, не .NET).
2. В редакторе: Import → выберите папку `godot/` → Open.
3. F5. Игра стартует landscape 1280×720: `Loading → Main → RoleReveal → NightRoom/Table/GameOver`.

## Проверка в этой среде

- Бинарь Godot в sandbox **недоступен**; проект не запускался здесь.
- Проверено: `gdparse` — вся `scripts/*.gd` проходит синтаксис; `gdlint` — только предупреждения по длине строк.
- Модели — Sculta `eval --strict`: `chair.glb`, `coin.glb`, `card.glb` собраны и скопированы в `assets/`; исходники `.sculta/.png` в `models/`.

## API/модель

- Landscape only: `window/handheld/orientation="landscape"`, stretch `canvas_items`, 1280×720.
- Голосование — исключение только строгим большинством от всех живых.
- Classic core now; advanced GDD roles (Дон/Маньяк/Купидон и т.д.) — референсы в концептах, отдельная итерация.
- Concept images are not loaded as scenes; they define palette/composition/UI. Runtime text must come from localization (RU now, EN stub in menu/settings), not from AI images.

## Как собрать APK для телефона

1. Godot: **Editor → Manage Export Templates** (Standard).
2. Установить Android SDK + JDK 17; указать пути в Editor Settings → Export → Android.
3. **Project → Export → Android** → package `com.alfagideon.mafiadarkstreets.godot` → Export.

> Текущий APK в `prototype-latest` — Capacitor/веб-сборка с новым логотипом. Godot-APK пока собирается только вручную; отдельный Godot-CI — следующая задача.
