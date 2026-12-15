import { describe, expect, it } from 'vitest'
import { buildXlsx, columnName } from './xlsx'
import { partyExportRows } from '../features/parties/partyView'

describe('xlsx', () => {
  it('names columns like Excel', () => { expect([0, 25, 26, 27].map(columnName)).toEqual(['A', 'Z', 'AA', 'AB']) })
  it('builds a zip with the workbook parts and escaped text', () => {
    const bytes = buildXlsx('Customers', ['Name', 'Amount'], [['A & B <Co>', 12.5]])
    const text = new TextDecoder().decode(bytes)
    expect(bytes[0]).toBe(0x50); expect(bytes[1]).toBe(0x4b)
    for (const part of ['[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml']) expect(text).toContain(part)
    expect(text).toContain('A &amp; B &lt;Co&gt;'); expect(text).toContain('<v>12.5</v>')
  })
  it('turns party balances from paise to rupees', () => {
    const rows = partyExportRows([{ id: '1', name: 'Ravi', openingBalance: 0, phone: '999' }], new Map([['1', 150000]]), 'customers')
    expect(rows[0]![0]).toBe('Ravi'); expect(rows[0]![12]).toBe(1500); expect(rows[0]![13]).toBe('To receive')
  })
})
