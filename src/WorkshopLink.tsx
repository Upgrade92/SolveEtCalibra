import { ArrowLeft } from 'lucide-react'
import { useI18n } from './i18n'
export function WorkshopLink() {
  const { tr, linkTo } = useI18n()
  return (
    <a className="workshop-link" href={linkTo('./')}>
      <ArrowLeft />
      {tr('Zurück zur Werkstatt')}
    </a>
  )
}
