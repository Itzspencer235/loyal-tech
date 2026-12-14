// Looks at the first bytes of a file to find out what it really is. The file name and the browser's "type" can be faked.
export type ImageKind = { ext: 'jpg' | 'png' | 'webp' | 'heic'; mime: string }

export async function sniffImage(file: Blob): Promise<ImageKind | null> {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  const at = (i: number, s: string) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0))
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' }
  if (b[0] === 0x89 && at(1, 'PNG') && b[4] === 0x0d && b[5] === 0x0a) return { ext: 'png', mime: 'image/png' }
  if (at(0, 'RIFF') && at(8, 'WEBP')) return { ext: 'webp', mime: 'image/webp' }
  if (at(4, 'ftyp') && ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heif'].some((t) => at(8, t))) return { ext: 'heic', mime: 'image/heic' }
  return null
}

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
