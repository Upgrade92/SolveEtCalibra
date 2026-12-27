import { constants, open } from 'node:fs/promises'

export async function read(path, limit) {
  const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK)
  try {
    const stat = await file.stat()
    if (!stat.isFile()) throw Error('FILE')
    if (stat.size > limit) throw Error('SIZE')
    // Bound the read even if another process extends the file during the check.
    const data = Buffer.alloc(stat.size + 1)
    let n = 0
    while (n < data.length) {
      const count = await file.read(data, n, data.length - n, null)
      if (!count.bytesRead) break
      n += count.bytesRead
    }
    if (n !== stat.size) throw Error('FILE')
    return data.subarray(0, n)
  } finally {
    await file.close()
  }
}
