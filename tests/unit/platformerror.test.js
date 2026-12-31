import { expect, it, vi } from 'vitest'

vi.stubGlobal('localStorage', { getItem: () => 'id', setItem: () => {} })
const { explain } = await import('../../src/platformerror.js')

it('explains known failures and keeps the code and the action they belong to', () => {
  expect(explain('Error: Media upload has failed with error code 2207026')).toBe('Format video ini tidak didukung. Pakai MP4 atau MOV. (2207026)')
  expect(explain('Instagram error 190/463: Session has expired; please connect again')).toMatch(/^Koneksinya habis/)
  expect(explain('bad words · DM: Instagram error 10/2534022: outside of allowed window')).toMatch(/^bad words · DM: Sudah lewat 24 jam.*\(2534022\)$/)
})
it('shows an unknown failure unchanged', () => {
  expect(explain('Instagram error 100/33: Unsupported post request 92207026')).toBe('Instagram error 100/33: Unsupported post request 92207026')
  expect(explain('')).toBe('')
})
