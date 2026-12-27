// A cell a spreadsheet would run as a formula gets a quote in front; phone numbers are safe as they are.
const cell = (value) => {
  const text = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(text) && !/^\+\d+$/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}
export const toCsv = (rows) => rows.map((row) => row.map(cell).join(',')).join('\r\n')

export function download(name, text) {
  // The mark at the start makes Excel read emoji and accents correctly.
  const url = URL.createObjectURL(new Blob([`\ufeff${text}`], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
