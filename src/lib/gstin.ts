/** A GST number is 15 characters: 2-digit state, 10-character PAN, entity number, "Z", check character. */
const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
export const isValidGstin = (value: string) => GSTIN.test(value.trim().toUpperCase())
