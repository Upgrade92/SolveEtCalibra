import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import demos from '../src/demos.json'

test('the four published WebM recordings match the chapter catalog and public links', () => {
  const readme = readFileSync('README.md', 'utf8')
  expect(demos.map((film) => film.id)).toEqual(['01', '02', '03', '04'])
  for (const film of demos) {
    expect(film.file).toMatch(new RegExp('^demo-' + film.id + '-[a-z-]+\\.webm$'))
    const contents = readFileSync('docs/demos/' + film.file)
    expect(contents.subarray(0, 4).toString('hex')).toBe('1a45dfa3')
    expect(contents.subarray(0, 64).toString()).toContain('webm')
    expect(readme).toContain('/SolveEtCalibra/?film=' + film.id + ')')
    expect(readme).toContain('/SolveEtCalibra/demos/' + film.file + ')')
    expect(film.duration).toBeGreaterThanOrEqual(45)
    expect(film.duration).toBeLessThanOrEqual(60)
    expect(film.chapters[0]?.start).toBe(0)
    for (const [i, chapter] of film.chapters.entries()) {
      const end = film.chapters[i + 1]?.start ?? film.duration
      expect(end - chapter.start).toBeGreaterThanOrEqual(3)
      expect(chapter.instruction).toMatch(/^[^{}\n\\]{1,90}$/)
      expect(chapter.label).toMatch(/^[^{}\n\\]{1,38}$/)
    }
  }
})

test('the package and lock file identify the same version-only license as the project', () => {
  const id = 'AGPL-3.0-only'
  expect(JSON.parse(readFileSync('package.json', 'utf8')).license).toBe(id)
  expect(JSON.parse(readFileSync('package-lock.json', 'utf8')).packages[''].license).toBe(id)
  expect(readFileSync('LICENSE', 'utf8')).toContain('GNU AFFERO GENERAL PUBLIC LICENSE')
  expect(readFileSync('LICENSE', 'utf8')).toContain('13. Remote Network Interaction')
  for (const path of [
    'README.md',
    'COMMERCIAL.md',
    'docs/ARCHITECTURE.md',
    'docs/PRODUCT_ROADMAP.md',
  ])
    expect(readFileSync(path, 'utf8')).toContain(id)
})
