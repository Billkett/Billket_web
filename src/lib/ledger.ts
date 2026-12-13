/** What is still owed on a bill. Worked out by the server (/api/v1/lists/invoice-balances). */
export type InvoiceBalance = { paid: number; outstanding: number; status: string }
