import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  addCustomObject,
  assetUrl,
  buildExport,
  loadLibrary,
  parseLibraryJson,
  requestReplacement,
  saveLibrary,
  type LibraryData,
  type LibraryLocation,
  type LibrarySkin,
  type ObjectReview,
  type SkinObject,
} from '../assetLibraryData'
import '../asset-library.css'

interface Props {
  onBack: () => void
}

interface ObjectRef {
  locationId: string
  skinId: string
  objectId: string
}

interface FoundObject {
  location: LibraryLocation
  skin: LibrarySkin
  object: SkinObject
}

function findObject(data: LibraryData, ref: ObjectRef | null): FoundObject | null {
  if (!ref) return null
  const location = data.locations.find(item => item.id === ref.locationId)
  const skin = location?.skins.find(item => item.id === ref.skinId)
  const object = skin?.objects.find(item => item.id === ref.objectId)
  return location && skin && object ? { location, skin, object } : null
}

function ReviewButtons({
  review,
  onChange,
  mode = 'all',
}: {
  review: ObjectReview
  onChange: (review: ObjectReview) => void
  mode?: 'all' | 'taste' | 'fit'
}) {
  const toggleTaste = (value: 'like' | 'dislike') => {
    onChange({ ...review, taste: review.taste === value ? null : value })
  }
  const toggleFit = (value: 'match' | 'mismatch') => {
    onChange({ ...review, fit: review.fit === value ? null : value })
  }
  return (
    <div className="review-buttons" aria-label="Оценка объекта">
      {(mode === 'all' || mode === 'taste') && (
        <>
          <button
            type="button"
            className={review.taste === 'like' ? 'review-btn active like' : 'review-btn'}
            title="Нравится"
            aria-label="Нравится"
            aria-pressed={review.taste === 'like'}
            onClick={() => toggleTaste('like')}
          >👍</button>
          <button
            type="button"
            className={review.taste === 'dislike' ? 'review-btn active dislike' : 'review-btn'}
            title="Не нравится"
            aria-label="Не нравится"
            aria-pressed={review.taste === 'dislike'}
            onClick={() => toggleTaste('dislike')}
          >👎</button>
        </>
      )}
      {(mode === 'all' || mode === 'fit') && (
        <>
          <button
            type="button"
            className={review.fit === 'match' ? 'review-btn active match' : 'review-btn'}
            title="Соответствует"
            aria-label="Соответствует"
            aria-pressed={review.fit === 'match'}
            onClick={() => toggleFit('match')}
          >✓</button>
          <button
            type="button"
            className={review.fit === 'mismatch' ? 'review-btn active mismatch' : 'review-btn'}
            title="Не соответствует"
            aria-label="Не соответствует"
            aria-pressed={review.fit === 'mismatch'}
            onClick={() => toggleFit('mismatch')}
          >✕</button>
        </>
      )}
    </div>
  )
}

function SafeImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  if (failed) return <span className="empty-plus">+</span>
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
}

function AssetCard({
  item,
  url,
  onOpen,
  onReview,
  onReplace,
}: {
  item: SkinObject
  url: string
  onOpen: () => void
  onReview: (review: ObjectReview) => void
  onReplace: () => void
}) {
  const hasImage = item.status === 'ready' && Boolean(url)
  return (
    <article className={`asset-card ${item.status} ${hasImage ? 'has-image' : 'empty'}`}>
      <button type="button" className="asset-preview" onClick={onOpen} aria-label={`Открыть ${item.name}`}>
        {hasImage ? (
          <SafeImage src={url} alt={item.name} />
        ) : (
          <span className="empty-plus" aria-hidden="true">{item.status === 'requested' ? '✦' : '+'}</span>
        )}
      </button>
      <div className="asset-card-body">
        <div className="asset-card-title">
          <strong>{item.name}</strong>
          {item.instances > 1 && <span className="instance-badge">×{item.instances}</span>}
        </div>
        <div className="asset-card-footer">
          <span className={`status-label ${item.status}`}>
            {item.status === 'ready' ? '✓ готово' : item.status === 'requested' ? '✦ в запросе' : '+ не сгенерирован'}
          </span>
          {item.status === 'ready' && <ReviewButtons review={item.review} onChange={onReview} />}
          {item.status === 'ready' && (
            <button
              type="button"
              className={`replace-btn ${item.replacementRequested ? 'active' : ''}`}
              onClick={onReplace}
              aria-label={`Заменить ${item.name}`}
            >↻ Заменить</button>
          )}
        </div>
        {item.replacementRequested && <span className="replacement-label">↻ замена запрошена</span>}
      </div>
    </article>
  )
}

export default function AssetLibraryScreen({ onBack }: Props) {
  const { t } = useTranslation()
  const [data, setData] = useState<LibraryData>(() => loadLibrary())
  const [openLocations, setOpenLocations] = useState<Record<string, boolean>>({ day: true })
  const [openSkins, setOpenSkins] = useState<Record<string, boolean>>({ 'day:skin_02_burgundy': true })
  const [selectedRef, setSelectedRef] = useState<ObjectRef | null>(null)
  const [addLocationId, setAddLocationId] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [newNote, setNewNote] = useState('')
  const [formError, setFormError] = useState('')
  const [replacementError, setReplacementError] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [importError, setImportError] = useState('')
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | null>(null)

  useEffect(() => saveLibrary(data), [data])
  useEffect(() => setReplacementError(''), [selectedRef])
  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
  }, [])

  const exportJson = useMemo(() => buildExport(data), [data])
  const selected = findObject(data, selectedRef)
  const addLocation = data.locations.find(item => item.id === addLocationId)

  const notify = (message: string) => {
    setToast(message)
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2600)
  }

  const updateObject = (ref: ObjectRef, updater: (item: SkinObject) => SkinObject) => {
    setData(previous => ({
      ...previous,
      locations: previous.locations.map(location => location.id === ref.locationId
        ? {
            ...location,
            skins: location.skins.map(skin => skin.id === ref.skinId
              ? {
                  ...skin,
                  objects: skin.objects.map(item => item.id === ref.objectId ? updater(item) : item),
                }
              : skin),
          }
        : location),
    }))
  }

  const updateSkin = (locationId: string, skinId: string, updater: (skin: LibrarySkin) => LibrarySkin) => {
    setData(previous => ({
      ...previous,
      locations: previous.locations.map(location => location.id === locationId
        ? {
            ...location,
            skins: location.skins.map(skin => skin.id === skinId ? updater(skin) : skin),
          }
        : location),
    }))
  }

  const openAdd = (locationId: string) => {
    setAddLocationId(locationId)
    setNewName('')
    setNewNote('')
    setFormError('')
  }

  const submitNewObject = (event: FormEvent) => {
    event.preventDefault()
    if (!addLocationId) return
    try {
      const next = addCustomObject(data, addLocationId, newName, newNote)
      setData(next)
      setAddLocationId(null)
      notify('Объект добавлен во все скины локации и в JSON')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Не удалось добавить объект')
    }
  }

  const openReplacement = (ref: ObjectRef) => {
    setSelectedRef(ref)
    setReplacementError('')
  }

  const submitReplacement = () => {
    if (!selectedRef || !selected) return
    try {
      const next = requestReplacement(
        data,
        selectedRef.locationId,
        selectedRef.skinId,
        selectedRef.objectId,
        selected.object.review.note,
      )
      setData(next)
      setReplacementError('')
      notify('Запрос на замену добавлен в JSON')
    } catch (error) {
      setReplacementError(error instanceof Error ? error.message : 'Не удалось оформить замену')
    }
  }

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportJson)
      notify('JSON скопирован')
    } catch {
      const output = document.getElementById('library-json') as HTMLTextAreaElement | null
      if (!output) return
      output.focus()
      output.select()
      const copied = typeof document.execCommand === 'function' && document.execCommand('copy')
      notify(copied ? 'JSON скопирован' : 'Выделите JSON и скопируйте вручную')
    }
  }

  const downloadJson = () => {
    const blob = new Blob([exportJson], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'mafia-asset-library.json'
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    notify('JSON файл скачан')
  }

  const importJson = () => {
    try {
      const parsed = parseLibraryJson(importText)
      setData(parsed)
      setImportOpen(false)
      setImportText('')
      setImportError('')
      notify('JSON импортирован')
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Некорректный JSON')
    }
  }

  return (
    <div className="asset-library">
      <div className="library-header panel panel-pad">
        <div>
          <button type="button" className="btn btn-ghost library-back" onClick={onBack}>← {t('common.back')}</button>
          <h1 className="screen-title">Коллекция объектов</h1>
          <p className="muted">Папки локаций и скинов, оценки ассетов и заявки на генерацию.</p>
        </div>
        <div className="toolbar">
          <button type="button" className="btn" onClick={() => { setImportError(''); setImportOpen(true) }}>↑ Импорт JSON</button>
          <button type="button" className="btn btn-primary" onClick={copyJson}>↓ Экспорт JSON</button>
        </div>
      </div>

      <div className="library-legend panel">
        <strong>Оценки:</strong> 👍 нравится · 👎 не нравится · ✓ соответствует · ✕ не соответствует.
        <span>Пустой <b>+</b> — отсутствующий ассет, золотая <b>✦</b> — заявка на генерацию.</span>
        <span><b>↻ Заменить</b> — заявка на перерисовку готового ассета с причиной в заметке.</span>
      </div>

      <div className="location-list">
        {data.locations.map(location => {
          const locationOpen = Boolean(openLocations[location.id])
          const uniqueCount = location.skins[0]?.objects.length ?? 0
          const placementCount = location.skins[0]?.objects.reduce((sum, item) => sum + item.instances, 0) ?? 0
          return (
            <section className="location-block panel" key={location.id}>
              <button
                type="button"
                className="location-header"
                aria-expanded={locationOpen}
                onClick={() => setOpenLocations(previous => ({ ...previous, [location.id]: !previous[location.id] }))}
              >
                <span className="location-icon">{location.id === 'day' ? '🕯️' : '🌙'}</span>
                <span className="location-heading">
                  <strong>{location.name}</strong>
                  <small>{location.skins.length} скина · {uniqueCount} уникальных ассетов · {placementCount} размещений</small>
                </span>
                <span className="folder-chevron">{locationOpen ? '▾' : '▸'}</span>
              </button>

              {locationOpen && (
                <div className="skin-list">
                  {location.skins.map(skin => {
                    const skinKey = `${location.id}:${skin.id}`
                    const skinOpen = Boolean(openSkins[skinKey])
                    const readyCount = skin.objects.filter(item => item.status === 'ready').length
                    return (
                      <section className="skin-folder" key={skin.id}>
                        <button
                          type="button"
                          className="skin-header"
                          aria-expanded={skinOpen}
                          onClick={() => setOpenSkins(previous => ({ ...previous, [skinKey]: !previous[skinKey] }))}
                        >
                          <span className="folder-icon">📁</span>
                          <span className="skin-heading">
                            <strong>{skin.name}</strong>
                            <small>{skin.palette}</small>
                          </span>
                          <span className="skin-count">{readyCount}/{skin.objects.length}</span>
                          <span className="folder-chevron">{skinOpen ? '▾' : '▸'}</span>
                        </button>

                        {skinOpen && (
                          <div className="skin-content">
                            <div className="skin-review-bar">
                              <span>Оценка всего скина <small>(необязательно)</small></span>
                              <ReviewButtons
                                review={skin.review}
                                onChange={review => updateSkin(location.id, skin.id, current => ({ ...current, review }))}
                              />
                            </div>
                            <div className="skin-content-note">
                              <span>{readyCount} из {skin.objects.length} ассетов готово</span>
                              <button type="button" className="btn btn-ghost btn-small" onClick={() => openAdd(location.id)}>＋ Добавить объект</button>
                            </div>
                            <div className="asset-grid">
                              {skin.objects.map(item => (
                                <AssetCard
                                  key={item.id}
                                  item={item}
                                  url={assetUrl(item.path)}
                                  onOpen={() => setSelectedRef({ locationId: location.id, skinId: skin.id, objectId: item.id })}
                                  onReplace={() => openReplacement({ locationId: location.id, skinId: skin.id, objectId: item.id })}
                                  onReview={review => updateObject(
                                    { locationId: location.id, skinId: skin.id, objectId: item.id },
                                    current => ({ ...current, review }),
                                  )}
                                />
                              ))}
                              <button
                                type="button"
                                className="asset-card add-object-card"
                                onClick={() => openAdd(location.id)}
                              >
                                <span className="gold-plus">＋</span>
                                <strong>Новый объект</strong>
                                <small>Добавить в JSON</small>
                              </button>
                            </div>
                          </div>
                        )}
                      </section>
                    )
                  })}
                </div>
              )}
            </section>
          )
        })}
      </div>

      <section className="json-panel panel panel-pad" id="library-json-panel">
        <div className="json-panel-heading">
          <div>
            <h2>JSON для генерации и коррекции</h2>
            <p className="muted">Скопируйте или скачайте файл и отправьте его агенту. Импорт позволяет вернуть изменения обратно в коллекцию.</p>
          </div>
          <span className="json-badge">.json</span>
        </div>
        <textarea
          id="library-json"
          className="json-output"
          readOnly
          value={exportJson}
          onFocus={event => event.currentTarget.select()}
          aria-label="JSON коллекции объектов"
        />
        <div className="toolbar json-actions">
          <button type="button" className="btn btn-primary" onClick={copyJson}>📋 Копировать JSON</button>
          <button type="button" className="btn" onClick={downloadJson}>⬇ Скачать .json</button>
          <button type="button" className="btn btn-ghost" onClick={() => { setImportError(''); setImportOpen(true) }}>↑ Импорт JSON</button>
        </div>
      </section>

      {toast && <div className="toast" role="status">{toast}</div>}

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelectedRef(null)}>
          <div className="modal asset-modal" role="dialog" aria-modal="true" aria-label={selected.object.name} onClick={event => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">{selected.location.name} · {selected.skin.name}</span>
                <h2>{selected.object.name}</h2>
              </div>
              <button type="button" className="icon-btn" aria-label={t('common.close')} onClick={() => setSelectedRef(null)}>×</button>
            </div>
            <div className={`modal-image ${selected.object.status === 'ready' && assetUrl(selected.object.path) ? 'has-image' : 'empty'}`}>
              {selected.object.status === 'ready' && assetUrl(selected.object.path) ? (
                <SafeImage src={assetUrl(selected.object.path)} alt={selected.object.name} />
              ) : (
                <span className="empty-plus">{selected.object.status === 'requested' ? '✦' : '+'}</span>
              )}
            </div>
            <div className="modal-meta">
              <span className={`status-label ${selected.object.status}`}>
                {selected.object.status === 'ready' ? '✓ готово' : selected.object.status === 'requested' ? '✦ заявка на генерацию' : '+ не сгенерирован'}
              </span>
              {selected.object.replacementRequested && (
                <span className="replacement-label modal-replacement-label">↻ замена запрошена</span>
              )}
              <code>{selected.object.targetPath}</code>
            </div>
            <div className="review-editor">
              <div className="review-editor-row">
                <span>Нравится / не нравится</span>
                <ReviewButtons
                  mode="taste"
                  review={selected.object.review}
                  onChange={review => updateObject(selectedRef!, current => ({ ...current, review }))}
                />
              </div>
              <div className="review-editor-row">
                <span>Соответствие плану</span>
                <ReviewButtons
                  mode="fit"
                  review={selected.object.review}
                  onChange={review => updateObject(selectedRef!, current => ({ ...current, review }))}
                />
              </div>
              <label className="field">
                <span className="label">
                  {selected.object.status === 'ready' ? 'Причина замены (включится в JSON)' : 'Заметка для генерации или коррекции'}
                </span>
                <textarea
                  value={selected.object.review.note}
                  placeholder={selected.object.status === 'ready'
                    ? 'Опишите, что нужно перерисовать и что сохранить…'
                    : 'Например: сохранить геометрию, изменить только палитру…'}
                  onChange={event => {
                    setReplacementError('')
                    updateObject(selectedRef!, current => ({
                      ...current,
                      review: { ...current.review, note: event.target.value },
                    }))
                  }}
                />
              </label>
              {replacementError && <p className="error-text" role="alert">{replacementError}</p>}
            </div>
            <div className="toolbar modal-actions">
              {selected.object.status === 'ready' && (
                <button
                  type="button"
                  className="btn btn-primary replace-modal-btn"
                  onClick={submitReplacement}
                  aria-label={selected.object.replacementRequested ? 'Обновить заявку на замену' : 'Запросить замену'}
                >↻ Заменить</button>
              )}
              {selected.object.status === 'missing' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => updateObject(selectedRef!, current => ({ ...current, status: 'requested', requestedAt: new Date().toISOString() }))}
                >✦ Запросить генерацию</button>
              )}
              <button type="button" className="btn" onClick={() => setSelectedRef(null)}>{t('common.close')}</button>
            </div>
          </div>
        </div>
      )}

      {addLocation && (
        <div className="modal-backdrop" onClick={() => setAddLocationId(null)}>
          <form className="modal form-modal" role="dialog" aria-modal="true" aria-label="Новый объект" onClick={event => event.stopPropagation()} onSubmit={submitNewObject}>
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">{addLocation.name}</span>
                <h2>Новый объект</h2>
              </div>
              <button type="button" className="icon-btn" aria-label={t('common.close')} onClick={() => setAddLocationId(null)}>×</button>
            </div>
            <p className="muted">Объект появится во всех скинах этой локации со статусом «в запросе» и будет включён в экспортируемый JSON.</p>
            <label className="field">
              <span className="label">Название предмета или объекта *</span>
              <input
                type="text"
                autoFocus
                required
                value={newName}
                placeholder="Например: пепельница с сигарой"
                onChange={event => setNewName(event.target.value)}
              />
            </label>
            <label className="field">
              <span className="label">Комментарий для генерации</span>
              <textarea
                value={newNote}
                placeholder="Стиль, материалы, ракурс, что должно остаться неизменным…"
                onChange={event => setNewNote(event.target.value)}
              />
            </label>
            {formError && <p className="error-text">{formError}</p>}
            <div className="toolbar modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setAddLocationId(null)}>{t('common.cancel')}</button>
              <button type="submit" className="btn btn-primary">＋ Добавить в JSON</button>
            </div>
          </form>
        </div>
      )}

      {importOpen && (
        <div className="modal-backdrop" onClick={() => setImportOpen(false)}>
          <div className="modal form-modal" role="dialog" aria-modal="true" aria-label="Импорт JSON" onClick={event => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">Коллекция объектов</span>
                <h2>Импорт JSON</h2>
              </div>
              <button type="button" className="icon-btn" aria-label={t('common.close')} onClick={() => setImportOpen(false)}>×</button>
            </div>
            <p className="muted">Вставьте JSON, exported ранее агентом, или выберите файл.</p>
            <label className="field">
              <span className="label">JSON коллекции</span>
              <textarea
                className="import-textarea"
                value={importText}
                placeholder='{"schemaVersion": 1, "locations": [...]}'
                onChange={event => setImportText(event.target.value)}
              />
            </label>
            <label className="field file-field">
              <span className="label">Или выбрать .json файл</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={async event => {
                  const file = event.target.files?.[0]
                  if (file) setImportText(await file.text())
                }}
              />
            </label>
            {importError && <p className="error-text">{importError}</p>}
            <div className="toolbar modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setImportOpen(false)}>{t('common.cancel')}</button>
              <button type="button" className="btn btn-primary" disabled={!importText.trim()} onClick={importJson}>↑ Импортировать</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
