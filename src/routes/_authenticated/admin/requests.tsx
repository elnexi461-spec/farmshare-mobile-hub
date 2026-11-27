import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Check, X } from 'lucide-react'
import { getPendingDeposits, reviewDeposit } from '@/lib/deposit.functions'
import { getPendingWithdrawals, reviewWithdrawal } from '@/lib/admin.functions'
import { kes } from '@/lib/farm-types'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/page-states'
import { AdminGate } from '@/components/admin-gate'

export const Route = createFileRoute('/_authenticated/admin/requests')({
  head: () => ({ meta: [
    { title: 'Requests — Mifugo Admin' },
    { name: 'description', content: 'Approve or reject deposits and withdrawals.' },
    { property: 'og:title', content: 'Requests — Mifugo Admin' },
    { property: 'og:description', content: 'Deposit and withdrawal review queue.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: () => <AdminGate><Requests /></AdminGate>,
})

function Requests() {
  const qc = useQueryClient()
  const [kind, setKind] = useState<'deposit' | 'withdrawal'>('deposit')
  const [busy, setBusy] = useState<string | null>(null)
  const d = useQuery({ queryKey: ['pending-deposits'], queryFn: useServerFn(getPendingDeposits) })
  const w = useQuery({ queryKey: ['pending-withdrawals'], queryFn: useServerFn(getPendingWithdrawals) })
  const revD = useServerFn(reviewDeposit), revW = useServerFn(reviewWithdrawal)
  const items: any[] = kind === 'deposit' ? d.data?.deposits ?? [] : w.data?.withdrawals ?? []
  const profiles = new Map<string, any>(((kind === 'deposit' ? d.data?.profiles : w.data?.profiles) ?? []).map((p: any) => [p.id, p]))
  async function act(id: string, approve: boolean) {
    const reason = approve ? undefined : window.prompt('Reason for rejection (optional)') ?? undefined
    setBusy(id)
    try {
      const r = await (kind === 'deposit' ? revD : revW)({ data: { transactionId: id, approve, reason } })
      r.ok ? toast.success(r.message) : toast.error(r.message)
      await qc.invalidateQueries({ queryKey: [kind === 'deposit' ? 'pending-deposits' : 'pending-withdrawals'] })
      await qc.invalidateQueries({ queryKey: ['admin-members'] })
    } finally { setBusy(null) }
  }
  const tab = (on: boolean) => `rounded-md py-2 text-sm font-bold ${on ? 'bg-card shadow-sm' : 'text-muted-foreground'}`
  return <div>
    <p className="text-xs font-extrabold uppercase text-primary">Admin</p>
    <h1 className="mt-2 text-3xl sm:text-4xl">Review requests</h1>
    <div className="mt-5 grid grid-cols-2 gap-2 rounded-md bg-muted p-1"><button className={tab(kind === 'deposit')} onClick={() => setKind('deposit')}>Deposits ({d.data?.deposits.length ?? 0})</button><button className={tab(kind === 'withdrawal')} onClick={() => setKind('withdrawal')}>Withdrawals ({w.data?.withdrawals.length ?? 0})</button></div>
    <div className="mt-4 overflow-hidden rounded-md border bg-card">
      {items.length === 0 ? <div className="p-4"><EmptyState title="Nothing to review" body="New requests will appear here." /></div> : items.map((t) => { const o = profiles.get(t.user_id); return <article key={t.id} className="border-b p-4 last:border-0">
        <p className="font-extrabold tabular-nums">{kes(t.amount_kes)}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">{o?.display_name ?? 'Farmer'} · {o?.email ?? ''} · {t.phone ?? '—'}</p>
        {t.provider_reference && <p className="mt-1 break-all text-xs">Ref: <b>{t.provider_reference}</b></p>}
        <p className="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleString('en-KE')}</p>
        <div className="mt-3 flex gap-2"><Button size="sm" disabled={busy === t.id} onClick={() => act(t.id, true)}><Check className="size-4" /> Approve</Button><Button size="sm" variant="outline" disabled={busy === t.id} onClick={() => act(t.id, false)}><X className="size-4" /> Reject</Button></div>
      </article> })}
    </div>
  </div>
}
