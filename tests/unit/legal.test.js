import { expect, it } from 'vitest'
import { legal } from '../../src/legal.js'

const facts = (sections) => sections.map(({ body }) => (body.match(/https?:\/\/[^\s)]+|\S+@\S+\.com|Vercel|Supabase|Cloudflare|Resend|STOP|MULAI|\b(?:12|30)\b/g) || []).sort())

it('says the same in both languages, section by section', () => {
  expect(Object.keys(legal.en)).toEqual(Object.keys(legal.id))
  for (const page of Object.keys(legal.id)) expect(facts(legal.en[page])).toEqual(facts(legal.id[page]))
})
