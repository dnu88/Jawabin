// Prepares a chosen file for Instagram, which only accepts JPEG images.
export const MAX_VIDEO_BYTES = 300 * 1024 * 1024
export const MAX_STORY_BYTES = 100 * 1024 * 1024
const MAX_SIDE = 1920

export async function prepareFile(file) {
  if (file.type.startsWith('video/')) {
    if (!['video/mp4', 'video/quicktime'].includes(file.type)) throw new Error('video')
    if (file.size > MAX_VIDEO_BYTES) throw new Error('size')
    return { blob: file, type: 'video', contentType: file.type, ratio: 0 }
  }
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('image')
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff' // transparent areas would turn black in a JPEG
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
  if (!blob) throw new Error('image')
  return { blob, type: 'image', contentType: 'image/jpeg', ratio: canvas.width / canvas.height }
}
