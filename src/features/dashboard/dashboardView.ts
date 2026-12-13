/** Home's period picker. The figures themselves are built by the server (/api/v1/reports/dashboard). */
export type Timeframe = 'today' | 'week' | 'month' | 'year'
export const TIMEFRAMES: { value: Timeframe; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'year', label: 'This year' },
]
export type MonthTotal = { key: string; label: string; total: number; count: number }
