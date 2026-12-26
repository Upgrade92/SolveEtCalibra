import { describe, expect, it } from 'vitest'
import { initialLanguage, localLink, translator } from '../src/i18n/locale'
import { demos, guides } from '../src/i18n/demos'
import { english, type Message } from '../src/i18n/messages'
import { errors } from '../src/i18n/errors'
import { sampleLabels } from '../src/i18n/samples'
import { demo, actions } from '../src/reports'
import { projectView } from '../src/projection'
import { taskStates } from '../src/taskPolicy'
import { primary } from '../src/projects'

const de = translator('de'),
  en = translator('en')
describe('German and English presentation', () => {
  it('prefers a valid URL over a saved preference and tolerates blocked storage', () => {
    expect(initialLanguage('?lang=en', () => 'de')).toBe('en')
    expect(initialLanguage('?demo=winter&lang=de', () => 'en')).toBe('de')
    expect(initialLanguage('?lang=unknown', () => 'en')).toBe('en')
    expect(initialLanguage('', () => 'invalid')).toBe('de')
    expect(
      initialLanguage('', () => {
        throw Error('blocked')
      }),
    ).toBe('de')
    expect(localLink('./?film=01', 'en')).toBe('./?film=01&lang=en')
    expect(localLink('./#project=abcd', 'de', true)).toBe('./?lang=de#project=abcd')
    expect(localLink('./?demo=winter', 'de')).toBe('./?demo=winter')
  })
  it('keeps message slots, roles, actions and errors complete in both languages', () => {
    for (const key of Object.keys(english) as Message[]) {
      expect(de.tr(key)).toBe(key)
      expect(en.tr(key).trim()).not.toBe('')
      expect(en.tr(key).match(/\{name\}/g)).toEqual(key.match(/\{name\}/g))
    }
    for (const key of [...Object.values(actions), ...Object.values(taskStates)])
      expect(en.tr(key)).toBeTruthy()
    for (const [code, key] of Object.entries(errors)) {
      expect(en.errorText(code + ':IdleSpeed')).toBe(en.tr(key) + ' (' + code + ':IdleSpeed)')
      expect(de.errorText(code)).toBe(key + ' (' + code + ')')
    }
    expect(en.errorText('toString')).toBe('Processing failed. (toString)')
    expect(en.named('{name} öffnen', 'Änderung $&')).toBe('Open Änderung $&')
    expect(en.roles.authority).toBe('Type Approval Authority')
    expect(de.roles.authority).toBe('Prüfstelle')
    expect(de.templateCopy(2, 1, 'Winter')).toBe(
      'Die 2 Parameter aus v1 mit den Werten von Winter speichern',
    )
    expect(en.templateCopy(2, 1, 'Winter')).toBe(
      'Save the 2 parameters from v1 using values from Winter',
    )
    expect(en.templateCopy(1, 2, 'Basis')).toBe(
      'Save the parameter from v2 using its value from Basis',
    )
    expect(de.format(2.5)).toBe('2,5')
    expect(en.format(2.5)).toBe('2.5')
  })
  it('maps all 50 steps one-to-one without changing a file or a timecode', () => {
    expect(Object.keys(guides)).toEqual(demos.de.map((f) => f.id))
    expect(demos.en.flatMap((f) => f.chapters)).toHaveLength(50)
    for (const [i, film] of demos.de.entries()) {
      const translated = demos.en[i]!
      expect(translated).toMatchObject({ id: film.id, file: film.file, duration: film.duration })
      expect(translated.title).not.toBe(film.title)
      expect(translated.summary).not.toBe(film.summary)
      expect(Object.keys(guides[film.id]!.steps).map(Number)).toEqual(
        film.chapters.map((c) => c.start),
      )
      for (const [j, step] of film.chapters.entries()) {
        const other = translated.chapters[j]!
        expect(other.start).toBe(step.start)
        expect(other.label).not.toBe(step.label)
        expect(other.instruction).not.toBe(step.instruction)
        for (const id of step.instruction.match(
          /THM_01|ECM_01|TCM_01|RXSWIN|EgrLimit|IdleSpeed|ShiftUp|SHA-256|Winter_02|Serie_01/g,
        ) ?? [])
          expect(other.instruction).toContain(id)
      }
    }
  })
  it('restricts display aliases to synthetic content and the built-in project label', () => {
    expect(en.projectName(primary)).toBe('Main project')
    expect(en.projectName({ ...primary, id: 'copy' })).toBe(primary.label)
    expect(sampleLabels(true).parameterTitle('IdleSpeed', 'Leerlaufdrehzahl')).toBe('Idle speed')
    expect(sampleLabels(true).parameterTitle('IdleSpeed', 'Eigener Name')).toBe('Eigener Name')
    expect(sampleLabels(false).parameterTitle('IdleSpeed', 'Leerlaufdrehzahl')).toBe(
      'Leerlaufdrehzahl',
    )
    expect(sampleLabels(true).groupName('constructor')).toBe('constructor')
  })
  it('finds sample titles and audit events in English while preserving original records', async () => {
    const project = await demo()
    const before = JSON.stringify(project)
    for (const event of project.log) {
      expect(en.displayNote(event)).not.toBe(event.note)
      expect(de.displayNote(event)).toBe(event.note)
      expect(en.displayNote({ ...event, hash: 'unrelated' })).toBe(event.note)
    }
    const view = projectView(project, 'Basis', 'memory')
    expect(view.view().software.example).toBe(true)
    expect(view.catalogue({ search: 'idle speed' }).rows[0]).toMatchObject({
      key: 'IdleSpeed',
      title: 'Leerlaufdrehzahl',
    })
    const changes = view.audit('Values changed', 0)
    expect(changes.total).toBeGreaterThan(0)
    expect(changes).toEqual(view.audit('Werte geändert', 0))
    expect(view.print('Values changed').map((e) => e.hash)).toEqual(
      changes.items.map((e) => e.hash),
    )
    expect(JSON.stringify(project)).toBe(before)
  })
})
