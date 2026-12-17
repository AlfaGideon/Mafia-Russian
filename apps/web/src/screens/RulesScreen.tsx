import { useTranslation } from 'react-i18next'

export default function RulesScreen({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()
  const bodies = ['body1', 'body2', 'body3', 'body4', 'body5']
  return (
    <div className="panel panel-pad" style={{ maxWidth: 720, margin: '0 auto' }}>
      <h1 className="screen-title">📖 {t('rules.title')}</h1>
      {bodies.map(b => <p key={b} style={{ lineHeight: 1.7 }}>{t(`rules.${b}`)}</p>)}
      <button className="btn btn-ghost" onClick={onBack}>← {t('common.back')}</button>
    </div>
  )
}
