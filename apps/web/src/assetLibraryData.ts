export type ReviewTaste = 'like' | 'dislike' | null
export type ReviewFit = 'match' | 'mismatch' | null
export type AssetStatus = 'ready' | 'missing' | 'requested'

export interface ObjectReview {
  taste: ReviewTaste
  fit: ReviewFit
  note: string
}

export interface LibraryObject {
  id: string
  name: string
  category: string
  instances: number
  basePath: string | null
}

export interface SkinObject extends LibraryObject {
  path: string | null
  targetPath: string
  status: AssetStatus
  review: ObjectReview
  isNew: boolean
  replacementRequested: boolean
  requestedAt?: string
  replacementRequestedAt?: string
}

export interface LibrarySkin {
  id: string
  name: string
  palette: string
  review: ObjectReview
  objects: SkinObject[]
}

export interface LibraryLocation {
  id: string
  name: string
  skins: LibrarySkin[]
}

export interface LibraryData {
  schemaVersion: 1
  locations: LibraryLocation[]
}

const emptyReview = (): ObjectReview => ({ taste: null, fit: null, note: '' })

const object = (
  id: string,
  name: string,
  category: string,
  basePath: string,
  instances = 1,
): LibraryObject => ({ id, name, category, basePath, instances })

const dayObjects: LibraryObject[] = [
  object('floor', 'Пол', 'shell', 'rooms/modular/floor.png'),
  object('wall_north', 'Северная стена', 'shell', 'rooms/modular/wall_north.png'),
  object('wall_east', 'Восточная стена', 'shell', 'rooms/modular/wall_east.png'),
  object('wall_south', 'Южная стена', 'shell', 'rooms/modular/wall_south.png'),
  object('wall_west', 'Западная стена', 'shell', 'rooms/modular/wall_west.png'),
  object('ceiling', 'Потолок', 'shell', 'rooms/modular/ceiling.png'),
  object('bar_counter', 'Барная стойка', 'furniture', 'rooms/modular/bar_counter.png'),
  object('jukebox', 'Музыкальный автомат', 'furniture', 'rooms/modular/jukebox.png'),
  object('table', 'Круглый стол', 'furniture', 'interior/table.png'),
  object('chair', 'Стул', 'furniture', 'interior/chair.png', 6),
  object('sofa', 'Диван', 'furniture', 'interior/sofa.png'),
  object('cabinet', 'Шкаф / серван', 'furniture', 'interior/cabinet.png'),
  object('rug', 'Ковёр', 'furniture', 'interior/rug.png'),
  object('lamp', 'Лампа', 'furniture', 'interior/lamp.png'),
  object('barrel', 'Бочка', 'furniture', 'interior/barrel.png', 2),
  object('cards', 'Карты', 'props', 'details/cards.png'),
  object('coins', 'Монеты', 'props', 'details/coins.png'),
  object('candle', 'Свеча', 'props', 'details/candle.png'),
  object('dossier_magnifying_glass', 'Досье с лупой', 'props', 'details/dossier_magnifying_glass.png'),
  object('drinking_glasses', 'Стаканы', 'props', 'details/drinking_glasses.png'),
  object('ashtray', 'Пепельница с сигарой', 'props', 'details/ashtray.png'),
  object('bottles', 'Бутылки', 'props', 'details/bottles.png'),
]

const nightObjects: LibraryObject[] = [
  object('floor', 'Пол', 'shell', 'rooms/modular/night_action/assets/floor.png'),
  object('wall_north', 'Северная стена', 'shell', 'rooms/modular/night_action/assets/wall_north.png'),
  object('wall_east', 'Восточная стена', 'shell', 'rooms/modular/night_action/assets/wall_east.png'),
  object('wall_south', 'Южная стена', 'shell', 'rooms/modular/night_action/assets/wall_south.png'),
  object('wall_west', 'Западная стена', 'shell', 'rooms/modular/night_action/assets/wall_west.png'),
  object('ceiling', 'Потолок', 'shell', 'rooms/modular/night_action/assets/ceiling.png'),
  object('bed', 'Кровать', 'furniture', 'rooms/modular/night_action/assets/bed.png'),
  object('bedside_table', 'Прикроватный столик', 'furniture', 'rooms/modular/night_action/assets/bedside_table.png'),
  object('lamp', 'Лампа', 'furniture', 'rooms/modular/night_action/assets/lamp.png'),
  object('rug', 'Ковёр', 'furniture', 'rooms/modular/night_action/assets/rug.png'),
  object('medicine_packet', 'Пакетик лекарств', 'props', 'rooms/modular/night_action/assets/medicine_packet.png'),
  object('doctor_bag', 'Чемоданчик доктора', 'props', 'rooms/modular/night_action/assets/doctor_bag.png'),
  object('glass_water', 'Стакан с водой', 'props', 'rooms/modular/night_action/assets/glass_water.png'),
  object('dossier_magnifying_glass', 'Досье с лупой', 'props', 'rooms/modular/night_action/assets/dossier_magnifying_glass.png'),
]

export function targetPathFor(locationId: string, skinId: string, objectId: string, basePath: string | null): string {
  if (skinId === 'base') {
    if (basePath) return basePath
    return locationId === 'day'
      ? `details/${objectId}.png`
      : `rooms/modular/night_action/assets/${objectId}.png`
  }
  if (locationId === 'day') return `rooms/modular/skins/${skinId}/${objectId}.png`
  return `rooms/modular/night_action/skins/${skinId}/${objectId}.png`
}

function makeSkin(
  locationId: string,
  skinId: string,
  name: string,
  palette: string,
  definitions: LibraryObject[],
  readyIds: Set<string>,
): LibrarySkin {
  return {
    id: skinId,
    name,
    palette,
    review: emptyReview(),
    objects: definitions.map(definition => {
      const targetPath = targetPathFor(locationId, skinId, definition.id, definition.basePath)
      const ready = readyIds.has(definition.id)
      return {
        ...definition,
        path: ready ? targetPath : null,
        targetPath,
        status: ready ? 'ready' : 'missing',
        review: emptyReview(),
        isNew: false,
        replacementRequested: false,
      }
    }),
  }
}

const allDayIds = new Set(dayObjects.map(item => item.id))
const allNightIds = new Set(nightObjects.map(item => item.id))
const burgundyDayReady = new Set([
  'floor', 'wall_north', 'wall_east', 'wall_south', 'wall_west', 'ceiling',
  'bar_counter', 'jukebox', 'table', 'chair',
])
const blackGoldDayReady = new Set([
  'floor', 'wall_north', 'wall_east', 'wall_south', 'wall_west', 'ceiling',
  'bar_counter', 'jukebox', 'table',
])

export const initialLibraryData: LibraryData = {
  schemaVersion: 1,
  locations: [
    {
      id: 'day',
      name: 'Дневной стол',
      skins: [
        makeSkin('day', 'base', 'Базовый', 'Исходная палитра дневного клуба', dayObjects, allDayIds),
        makeSkin('day', 'skin_02_burgundy', 'Бордовый', 'Тёмно-бордовое дерево, винная обивка, латунь', dayObjects, burgundyDayReady),
        makeSkin('day', 'skin_03_black_gold', 'Чёрный + золото', 'Обожжённое дерево и металл с антикварным золотом', dayObjects, blackGoldDayReady),
      ],
    },
    {
      id: 'night',
      name: 'Ночное действие',
      skins: [
        makeSkin('night', 'base', 'Базовый', 'Исходная спальная палитра', nightObjects, allNightIds),
        makeSkin('night', 'skin_02_burgundy', 'Бордовый', 'Тёмно-бордовое дерево, винная обивка, латунь', nightObjects, new Set()),
        makeSkin('night', 'skin_03_black_gold', 'Чёрный + золото', 'Обожжённое дерево и металл с антикварным золотом', nightObjects, new Set()),
      ],
    },
  ],
}

export function assetUrl(path: string | null): string {
  if (!path) return ''
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`
  return `${base}art/${path}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function stringValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function normalizeReview(value: unknown): ObjectReview {
  const review = isRecord(value) ? value : {}
  const taste = review.taste === 'like' || review.taste === 'dislike' ? review.taste : null
  const fit = review.fit === 'match' || review.fit === 'mismatch' ? review.fit : null
  return { taste, fit, note: stringValue(review.note) }
}

function normalizeObject(value: unknown, locationId: string, skinId: string): SkinObject {
  if (!isRecord(value)) throw new Error('Object must be a JSON object')
  const id = stringValue(value.id)
  if (!id) throw new Error('Object id is required')
  const basePath = typeof value.basePath === 'string' ? value.basePath : null
  const targetPath = stringValue(value.targetPath, targetPathFor(locationId, skinId, id, basePath))
  const status: AssetStatus = value.status === 'ready' || value.status === 'requested' ? value.status : 'missing'
  const path = status === 'ready' ? stringValue(value.path, targetPath) : null
  const instances = typeof value.instances === 'number' && Number.isFinite(value.instances) && value.instances > 0
    ? Math.floor(value.instances)
    : 1
  const normalized: SkinObject = {
    id,
    name: stringValue(value.name, id),
    category: stringValue(value.category, 'custom'),
    instances,
    basePath,
    path,
    targetPath,
    status,
    review: normalizeReview(value.review),
    isNew: value.isNew === true,
    replacementRequested: value.replacementRequested === true,
  }
  if (typeof value.requestedAt === 'string') normalized.requestedAt = value.requestedAt
  if (normalized.replacementRequested && typeof value.replacementRequestedAt === 'string') {
    normalized.replacementRequestedAt = value.replacementRequestedAt
  }
  return normalized
}

export function normalizeLibrary(value: unknown): LibraryData {
  if (!isRecord(value) || value.schemaVersion !== 1 || !Array.isArray(value.locations)) {
    throw new Error('Unsupported library JSON schema')
  }
  const locations = value.locations.map(locationValue => {
    if (!isRecord(locationValue) || !Array.isArray(locationValue.skins)) {
      throw new Error('Location must contain skins')
    }
    const locationId = stringValue(locationValue.id)
    if (!locationId) throw new Error('Location id is required')
    return {
      id: locationId,
      name: stringValue(locationValue.name, locationId),
      skins: locationValue.skins.map(skinValue => {
        if (!isRecord(skinValue) || !Array.isArray(skinValue.objects)) {
          throw new Error('Skin must contain objects')
        }
        const skinId = stringValue(skinValue.id)
        if (!skinId) throw new Error('Skin id is required')
        return {
          id: skinId,
          name: stringValue(skinValue.name, skinId),
          palette: stringValue(skinValue.palette),
          review: normalizeReview(skinValue.review),
          objects: skinValue.objects.map(item => normalizeObject(item, locationId, skinId)),
        }
      }),
    }
  })
  if (locations.length === 0) throw new Error('Library has no locations')
  return { schemaVersion: 1, locations }
}

export function parseLibraryJson(text: string): LibraryData {
  return normalizeLibrary(JSON.parse(text))
}

export function buildExport(data: LibraryData): string {
  return JSON.stringify({
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    locations: data.locations,
  }, null, 2)
}

const storageKey = 'mds-asset-library-v1'

export function loadLibrary(): LibraryData {
  try {
    const stored = localStorage.getItem(storageKey)
    if (stored) return normalizeLibrary(JSON.parse(stored))
  } catch {
    // A corrupt local draft should not prevent the collection from opening.
  }
  return initialLibraryData
}

export function saveLibrary(data: LibraryData): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
  } catch {
    // The editor still works when storage is unavailable in a WebView.
  }
}

export function addCustomObject(
  data: LibraryData,
  locationId: string,
  name: string,
  note: string,
  id = `custom_${Date.now().toString(36)}`,
): LibraryData {
  const trimmedName = name.trim()
  if (!trimmedName) throw new Error('Object name is required')
  const location = data.locations.find(item => item.id === locationId)
  if (!location) throw new Error('Location not found')
  if (location.skins.some(skin => skin.objects.some(item => item.name.toLocaleLowerCase() === trimmedName.toLocaleLowerCase()))) {
    throw new Error('Object already exists')
  }
  const definition: LibraryObject = {
    id,
    name: trimmedName,
    category: 'custom',
    instances: 1,
    basePath: null,
  }
  const requestedAt = new Date().toISOString()
  return {
    ...data,
    locations: data.locations.map(item => item.id === locationId
      ? {
          ...item,
          skins: item.skins.map(skin => ({
            ...skin,
            objects: [
              ...skin.objects,
              {
                ...definition,
                path: null,
                targetPath: targetPathFor(locationId, skin.id, id, null),
                status: 'requested' as const,
                review: { taste: null, fit: null, note: note.trim() },
                isNew: true,
                replacementRequested: false,
                requestedAt,
              },
            ],
          })),
        }
      : item),
  }
}

export function requestReplacement(
  data: LibraryData,
  locationId: string,
  skinId: string,
  objectId: string,
  reason: string,
  requestedAt = new Date().toISOString(),
): LibraryData {
  const trimmedReason = reason.trim()
  if (!trimmedReason) throw new Error('Добавьте причину замены')
  const location = data.locations.find(item => item.id === locationId)
  if (!location) throw new Error('Location not found')
  const skin = location.skins.find(item => item.id === skinId)
  if (!skin) throw new Error('Skin not found')
  const target = skin.objects.find(item => item.id === objectId)
  if (!target) throw new Error('Object not found')
  if (target.status !== 'ready') throw new Error('Replacement is available only for ready assets')

  return {
    ...data,
    locations: data.locations.map(item => item.id === locationId
      ? {
          ...item,
          skins: item.skins.map(currentSkin => currentSkin.id === skinId
            ? {
                ...currentSkin,
                objects: currentSkin.objects.map(currentObject => currentObject.id === objectId
                  ? {
                      ...currentObject,
                      review: { ...currentObject.review, note: trimmedReason },
                      replacementRequested: true,
                      replacementRequestedAt: requestedAt,
                    }
                  : currentObject),
              }
            : currentSkin),
        }
      : item),
  }
}
