export function readRoute(url: URL) {
  const params = url.searchParams
  if (
    url.hash ||
    [...params.keys()].some(
      (k) => !['lang', 'first-use'].includes(k) || params.getAll(k).length !== 1,
    )
  )
    return null
  if (params.has('lang') && !['de', 'en'].includes(params.get('lang')!)) return null
  const screen = params.get('first-use')
  return screen === 'task' || screen === 'observe' ? screen : null
}
