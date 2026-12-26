// Reply text placeholders: {name} is the person being answered, {Hi|Hello}
// picks one option at random so repeated replies do not all read the same.
export function renderTemplate(text, { name = '' } = {}, random = Math.random) {
  const picked = String(text || '').replace(/\{([^{}]*\|[^{}]*)\}/g, (_, options) => {
    const list = options.split('|')
    return list[Math.floor(random() * list.length)].trim()
  })
  if (name) return picked.replaceAll('{name}', () => name)
  // Without a known name, drop the placeholder and the gap it leaves behind.
  return picked.replace(/ *\{name\}/g, '').trim()
}
