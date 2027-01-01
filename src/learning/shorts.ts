import { demos } from '../i18n/demos.ts'
import type { Episode } from './episodes'

// Old bookmarks keep their film IDs. The two catalogues share a player,
// subtitle format and offline store but never share a media key.
export const shorts: Episode[] = demos.de.map((film, i) => {
  const english = demos.en[i]!
  return {
    id: film.id,
    file: film.file,
    duration: film.duration,
    practice: film.id === '01' ? './?demo=winter' : './?view=editor',
    de: { title: film.title, summary: film.summary },
    en: { title: english.title, summary: english.summary },
    chapters: film.chapters.map(({ start, label, instruction }, j) => ({
      key: 'step-' + String(j + 1).padStart(2, '0'),
      start,
      de: { label, instruction },
      en: { label: english.chapters[j]!.label, instruction: english.chapters[j]!.instruction },
    })),
  }
})
