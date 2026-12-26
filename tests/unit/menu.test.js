import { describe, expect, it } from 'vitest'
import { mockSettingKeys, phoneMore, phoneTabs, settingItems, sidebarGroups, visibleSettingItems, visibleSidebar } from '../../src/menu.js'

describe('setting menu', () => {
  it('keeps every entry unique and under /user/setting/', () => {
    expect(new Set(settingItems.map((item) => item.key)).size).toBe(settingItems.length)
    expect(new Set(settingItems.map((item) => item.path)).size).toBe(settingItems.length)
    for (const item of settingItems) {
      expect(item.path.startsWith('/user/setting/')).toBe(true)
      expect(['account', 'preference', 'integration']).toContain(item.group)
    }
  })

  it('lists every mock key in the real menu (guards against typos)', () => {
    const keys = new Set(settingItems.map((item) => item.key))
    for (const key of mockSettingKeys) expect(keys.has(key), key).toBe(true)
  })

  it('shows the whole menu in demo mode', () => {
    expect(visibleSettingItems(false)).toHaveLength(settingItems.length)
  })

  it('hides the unwired pages once a real session is active', () => {
    const visible = visibleSettingItems(true)
    expect(visible.map((item) => item.key)).toEqual(['profile', 'activity', 'ai'])
    for (const key of mockSettingKeys) {
      expect(visible.some((item) => item.key == key), key).toBe(false)
    }
  })

  it('offers a signed-in user only sidebar pages that exist', () => {
    const { groups, extras } = visibleSidebar(true)
    expect(groups.flatMap((group) => group.items.map((item) => item.key))).toEqual(['dashboard', 'report', 'comment', 'conversation', 'contact', 'schedule', 'automation', 'account'])
    expect(extras.map((item) => item.key)).toEqual(['setting'])
    expect(visibleSidebar(false).groups).toBe(sidebarGroups)
  })

  it('lets a phone reach every page with at most five tabs', () => {
    expect(phoneTabs.length).toBeLessThanOrEqual(5)
    for (const signedIn of [true, false]) {
      const { groups, extras } = visibleSidebar(signedIn)
      const reachable = [...phoneTabs, ...phoneMore(signedIn)].map((item) => item.path)
      for (const item of [...groups.flatMap((group) => group.items), ...extras]) expect(reachable, item.key).toContain(item.path)
    }
  })

  it('never hides the AI settings page, which is wired to the server', () => {
    expect(visibleSettingItems(true).some((item) => item.key == 'ai')).toBe(true)
  })
})
