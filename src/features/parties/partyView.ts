import type { Party } from '../../lib/api'

export function filterParties(parties: Party[], search: string) {
  const needle = search.trim().toLowerCase()
  return parties.filter(party => `${party.name} ${party.phone ?? ''} ${party.email ?? ''} ${party.gstin ?? ''}`.toLowerCase().includes(needle))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function toPaise(amount: string) {
  const value = Number(amount)
  return Number.isFinite(value) ? Math.round(value * 100) : 0
}

export const PARTY_EXPORT_HEADER = ['Name', 'Phone', 'WhatsApp', 'Email', 'GSTIN', 'PAN', 'Address', 'City', 'State', 'PIN', 'Credit limit (₹)', 'Payment terms (days)', 'Balance (₹)', 'Balance type', 'Notes']

// One row per party for the Excel download; balances are held in paise and shown in rupees.
export function partyExportRows(parties: Party[], balances: Map<string, number>, kind: 'customers' | 'suppliers') {
  return parties.map(party => {
    const balance = (balances.get(party.id) ?? party.openingBalance ?? 0) / 100
    return [party.name, party.phone, party.whatsapp, party.email, party.gstin, party.pan, party.billingAddress || party.address, party.city, party.state, party.pin,
      party.creditLimit ? party.creditLimit / 100 : null, party.paymentTerms || party.creditPeriod || null, Math.abs(balance),
      Math.abs(balance) < 0.005 ? 'Settled' : balance > 0 ? (kind === 'customers' ? 'To receive' : 'To pay') : 'Advance', party.notes]
  })
}
