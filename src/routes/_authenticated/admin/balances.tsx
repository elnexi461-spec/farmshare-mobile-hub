import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { listMembers, adjustMemberBalance } from '@/lib/admin.functions'
import { kes } from '@/lib/farm-types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AdminGate } from '@/components/admin-gate'

export const Route = createFileRoute('/_authenticated/admin/balances')({
  head: () => ({ meta: [
    { title: 'Credit / Debit — Mifugo Admin' },
    { name: 'description', content: 'Credit or debit a member balance.' },
    { property: 'og:title', content: 'Credit / Debit — Mifugo Admin' },
    { property: 'og:description', content: 'Adjust member balances.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: () => <AdminGate><Balances /></AdminGate>,
})

function Balances() {
  const qc = useQueryClient()
  const m = useQuery({ queryKey: ['admin-members'], queryFn: useServerFn(listMembers) })
  const adjust = useServerFn(adjustMemberBalance)
  const [search, setSearch] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [direction, setDirection] = useState<'credit' | 'debit'>('credit')
  const [wallet, setWallet] = useState<'deposit_balance' | 'account_balance'>('deposit_balance')
  const [busy, setBusy] = useState(false)
  const members = m.data?.members ?? []
  const s = search.toLowerCase()
  const matches = s ? members.filter((x) => [x.email, x.phone, x.display_name, x.referral_code].some((v) => v?.toLowerCase().includes(s))).slice(0, 6) : []
  const sel = members.find((x) => x.id === userId)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!sel) return
    const fd = new FormData(e.currentTarget)
    const amount = Number(fd.get('amount'))
    if (!confirm(`${direction === 'credit' ? 'Credit' : 'Debit'} ${kes(amount)} ${direction === 'credit' ? 'to' : 'from'} ${sel.display_name ?? sel.email}?`)) return
    setBusy(true)
    try {
      const r = await adjust({ data: { userId: sel.id, amount, direction, wallet, note: String(fd.get('note') || '') || undefined } })
      if (!r.ok) { toast.error(r.message); return }
      toast.success(r.message); e.currentTarget.reset()
      await qc.invalidateQueries({ queryKey: ['admin-members'] })
    } finally { setBusy(false) }
  }
  const tab = (on: boolean) => `rounded-md py-2 text-sm font-bold ${on ? 'bg-card shadow-sm' : 'text-muted-foreground'}`
  return <div className="max-w-xl">
    <p className="text-xs font-extrabold uppercase text-primary">Admin</p>
    <h1 className="mt-2 text-3xl sm:text-4xl">Credit / debit user</h1>
    <section className="mt-5 rounded-md border bg-card p-5">
      <Label htmlFor="find">Find member</Label>
      <Input id="find" className="mt-2" placeholder="Name, email, phone or code" value={search} onChange={(e) => setSearch(e.target.value)} />
      {matches.length > 0 && <div className="mt-2 overflow-hidden rounded-md border">{matches.map((x) => <button key={x.id} type="button" onClick={() => { setUserId(x.id); setSearch('') }} className="block w-full border-b p-3 text-left text-sm last:border-0"><span className="font-bold">{x.display_name ?? 'Farmer'}</span><span className="block truncate text-xs text-muted-foreground">{x.email}</span></button>)}</div>}
      {sel && <form onSubmit={submit} className="mt-5 space-y-4">
        <div className="rounded-md bg-muted p-3 text-sm"><p className="font-bold">{sel.display_name ?? 'Farmer'}</p><p className="truncate text-xs text-muted-foreground">{sel.email}</p><div className="mt-2 grid grid-cols-2 gap-2 text-xs"><p>Deposit: <b>{kes(sel.deposit_balance)}</b></p><p>Withdrawable: <b>{kes(sel.account_balance)}</b></p></div></div>
        <div className="grid grid-cols-2 gap-2 rounded-md bg-muted p-1"><button type="button" className={tab(direction === 'credit')} onClick={() => setDirection('credit')}>Credit</button><button type="button" className={tab(direction === 'debit')} onClick={() => setDirection('debit')}>Debit</button></div>
        <div className="grid grid-cols-2 gap-2 rounded-md bg-muted p-1"><button type="button" className={tab(wallet === 'deposit_balance')} onClick={() => setWallet('deposit_balance')}>Deposit bal.</button><button type="button" className={tab(wallet === 'account_balance')} onClick={() => setWallet('account_balance')}>Withdrawable</button></div>
        <div><Label htmlFor="amount">Amount (KES)</Label><Input id="amount" name="amount" type="number" min="1" step="any" required className="mt-2" /></div>
        <div><Label htmlFor="note">Note (optional)</Label><Input id="note" name="note" maxLength={200} className="mt-2" placeholder="Reason for adjustment" /></div>
        <Button size="lg" className="w-full" disabled={busy}>{busy ? 'Saving…' : direction === 'credit' ? 'Credit member' : 'Debit member'}</Button>
      </form>}
    </section>
  </div>
}
