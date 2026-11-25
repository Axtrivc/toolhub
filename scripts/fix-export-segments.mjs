// Next's static-export client requests dot-separated segment filenames.
// On Windows, nested filesystem separators can survive export as directories.
import { readdir, rename } from 'node:fs/promises'
import path from 'node:path'

if (process.platform === 'win32') {
  const root = path.resolve('out')
  for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.txt')) continue
    const file = path.join(entry.parentPath, entry.name)
    const parts = path.relative(root, file).split(path.sep)
    const start = parts.findIndex((part) => part.startsWith('__next.'))
    if (start < 0 || start === parts.length - 1) continue
    await rename(file, path.join(root, ...parts.slice(0, start), parts.slice(start).join('.')))
  }
}
