import { createFileRoute, Link } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useQuery } from '@tanstack/react-query'
import { listMembers, getPendingWithdrawals } from '@/lib/admin.functions'
import { getPendingDeposits } from '@/lib/deposit.functions'
import { kes } from '@/lib/farm-types'
import { Button } from '@/components/ui/button'
import { AdminGate } from '@/components/admin-gate'

export const Route = createFileRoute('/_authenticated/admin/')({
  head: () => ({ meta: [
    { title: 'Admin Overview — Mifugo Farm' },
    { name: 'description', content: 'Overview of members, balances and pending requests.' },
    { property: 'og:title', content: 'Admin Overview — Mifugo Farm' },
    { property: 'og:description', content: 'Estate administration overview.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: () => <AdminGate><Overview /></AdminGate>,
})

function Overview() {
  const m = useQuery({ queryKey: ['admin-members'], queryFn: useServerFn(listMembers) })
  const d = useQuery({ queryKey: ['pending-deposits'], queryFn: useServerFn(getPendingDeposits) })
  const w = useQuery({ queryKey: ['pending-withdrawals'], queryFn: useServerFn(getPendingWithdrawals) })
  const members = m.data?.members ?? []
  const stats = [
    ['Members', String(members.length)],
    ['Suspended', String(members.filter((x) => !x.is_active).length)],
    ['Pending deposits', String(d.data?.deposits.length ?? 0)],
    ['Pending withdrawals', String(w.data?.withdrawals.length ?? 0)],
    ['Total deposit balances', kes(members.reduce((s, x) => s + x.deposit_balance, 0))],
    ['Total withdrawable', kes(members.reduce((s, x) => s + x.account_balance, 0))],
  ]
  return <div>
    <p className="text-xs font-extrabold uppercase text-primary">Admin</p>
    <h1 className="mt-2 text-3xl sm:text-5xl">Estate control room</h1>
    <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
      {stats.map(([l, v]) => <div key={l} className="rounded-md border bg-card p-4"><p className="text-[10px] font-bold uppercase text-muted-foreground">{l}</p><p className="mt-1 text-xl font-extrabold tabular-nums">{v}</p></div>)}
    </section>
    <div className="mt-6 grid gap-3 sm:grid-cols-3">
      <Button asChild size="lg"><Link to="/admin/users">Manage users</Link></Button>
      <Button asChild size="lg" variant="outline"><Link to="/admin/balances">Credit / debit</Link></Button>
      <Button asChild size="lg" variant="outline"><Link to="/admin/requests">Review requests</Link></Button>
    </div>
  </div>
}
