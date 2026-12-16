import { describe, expect, it } from 'vitest'
import { filterQuery, ADMIN_PANEL_PATH } from './adminApi'

describe('admin panel', () => {
  it('lives at the agreed hidden address', () => { expect(ADMIN_PANEL_PATH).toBe('/biswa/dmr/76299') })
  it('builds the filter the server reads, leaving out empty parts', () => {
    expect(filterQuery({})).toBe('')
    expect(filterQuery({ q: '  rao ', pay: 'paid', hasGst: true })).toBe('?q=rao&pay=paid&hasGst=1')
    expect(filterQuery({ tier: 'gold' }, { offset: 50, limit: 25 })).toBe('?tier=gold&offset=50&limit=25')
  })
})
