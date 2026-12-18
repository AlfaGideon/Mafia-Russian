import { describe, expect, it } from 'vitest'
import {
  addCustomObject,
  buildExport,
  initialLibraryData,
  parseLibraryJson,
  requestReplacement,
  targetPathFor,
  type LibraryData,
} from '../src/assetLibraryData'

describe('asset library JSON', () => {
  it('contains the approved day and night object lists', () => {
    const [day, night] = initialLibraryData.locations
    expect(day.skins).toHaveLength(3)
    expect(night.skins).toHaveLength(3)
    expect(day.skins[0].objects).toHaveLength(22)
    expect(day.skins[0].objects.reduce((sum, item) => sum + item.instances, 0)).toBe(28)
    expect(night.skins[0].objects).toHaveLength(14)
    expect(day.skins[1].objects.filter(item => item.status === 'ready')).toHaveLength(10)
    expect(day.skins[2].objects.filter(item => item.status === 'ready')).toHaveLength(9)
    expect(night.skins[1].objects.every(item => item.status === 'missing')).toBe(true)
  })

  it('adds a requested object to every skin and preserves it through JSON export', () => {
    const next = addCustomObject(initialLibraryData, 'day', 'Тестовый предмет', 'Сохранить геометрию', 'custom_test')
    const day = next.locations.find(location => location.id === 'day')!
    expect(day.skins).toHaveLength(3)
    for (const skin of day.skins) {
      const added = skin.objects.find(item => item.id === 'custom_test')
      expect(added).toMatchObject({
        name: 'Тестовый предмет',
        status: 'requested',
        isNew: true,
        basePath: null,
        path: null,
        review: { note: 'Сохранить геометрию' },
      })
      expect(added?.targetPath).toBe(targetPathFor('day', skin.id, 'custom_test', null))
    }
    const restored = parseLibraryJson(buildExport(next))
    expect(restored.locations.find(location => location.id === 'day')?.skins[0].objects.some(item => item.id === 'custom_test')).toBe(true)
  })

  it('keeps taste and fit reviews independent', () => {
    const draft: LibraryData = structuredClone(initialLibraryData)
    const item = draft.locations[0].skins[1].objects[0]
    item.review = { taste: 'like', fit: 'mismatch', note: 'Нужна другая фактура' }
    const restored = parseLibraryJson(JSON.stringify(draft))
    expect(restored.locations[0].skins[1].objects[0].review).toEqual({
      taste: 'like',
      fit: 'mismatch',
      note: 'Нужна другая фактура',
    })
  })

  it('adds a replacement request with its reason to JSON without changing ready status', () => {
    const draft = structuredClone(initialLibraryData)
    const original = draft.locations[1].skins[0].objects.find(item => item.id === 'wall_north')!
    original.review = { taste: 'dislike', fit: 'mismatch', note: 'Старая заметка' }
    const next = requestReplacement(
      draft,
      'night',
      'base',
      'wall_north',
      'Сохранить окно по центру и перерисовать обои',
      '2026-12-18T12:00:00.000Z',
    )
    const requested = next.locations[1].skins[0].objects.find(item => item.id === 'wall_north')!
    expect(requested).toMatchObject({
      status: 'ready',
      path: original.path,
      replacementRequested: true,
      replacementRequestedAt: '2026-12-18T12:00:00.000Z',
      review: {
        taste: 'dislike',
        fit: 'mismatch',
        note: 'Сохранить окно по центру и перерисовать обои',
      },
    })
    const restored = parseLibraryJson(buildExport(next))
    const exported = restored.locations[1].skins[0].objects.find(item => item.id === 'wall_north')!
    expect(exported.replacementRequested).toBe(true)
    expect(exported.replacementRequestedAt).toBe('2026-12-18T12:00:00.000Z')
    expect(exported.review.note).toBe('Сохранить окно по центру и перерисовать обои')
  })

  it('imports older JSON and exports the replacement flag as false by default', () => {
    const legacy = JSON.parse(JSON.stringify(initialLibraryData))
    const object = legacy.locations[0].skins[0].objects[0]
    delete object.replacementRequested
    delete object.replacementRequestedAt
    const restored = parseLibraryJson(JSON.stringify(legacy))
    expect(restored.locations[0].skins[0].objects[0].replacementRequested).toBe(false)
    const exported = JSON.parse(buildExport(restored))
    expect(exported.locations[0].skins[0].objects[0].replacementRequested).toBe(false)
  })

  it('requires a reason and a ready asset for replacement', () => {
    expect(() => requestReplacement(initialLibraryData, 'day', 'base', 'floor', '  ')).toThrow('причину')
    expect(() => requestReplacement(initialLibraryData, 'night', 'skin_02_burgundy', 'floor', 'Новая палитра')).toThrow('ready')
  })

  it('rejects malformed JSON', () => {
    expect(() => parseLibraryJson('{"schemaVersion": 1, "locations": []}')).toThrow()
    expect(() => parseLibraryJson('not json')).toThrow()
  })
})
