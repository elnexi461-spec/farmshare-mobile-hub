import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { listMembers, setMemberActive, getMemberRecords } from '@/lib/admin.functions'
import { kes } from '@/lib/farm-types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AdminGate } from '@/components/admin-gate'

export const Route = createFileRoute('/_authenticated/admin/users')({
  head: () => ({ meta: [
    { title: 'Users — Mifugo Admin' },
    { name: 'description', content: 'Search members, view their records and suspend accounts.' },
    { property: 'og:title', content: 'Users — Mifugo Admin' },
    { property: 'og:description', content: 'Member records and account controls.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: () => <AdminGate><Users /></AdminGate>,
})

function Records({ userId }: { userId: string }) {
  const fetchRec = useServerFn(getMemberRecords)
  const r = useQuery({ queryKey: ['admin-records', userId], queryFn: () => fetchRec({ data: { userId } }) })
  if (r.isLoading) return <p className="mt-3 text-xs text-muted-foreground">Loading records…</p>
  const d = r.data
  if (!d) return null
  return <div className="mt-3 space-y-3 rounded-md bg-muted p-3 text-xs">
    <div><p className="font-bold">Animals ({d.investments.length})</p>
      {d.investments.length === 0 ? <p className="text-muted-foreground">None</p> : d.investments.map((i: any) => <p key={i.id}>{i.packages?.emoji} {i.packages?.name} · {i.days_elapsed}/{i.cycle_days} days · {i.status}</p>)}</div>
    <div><p className="font-bold">Transactions ({d.transactions.length})</p>
      {d.transactions.length === 0 ? <p className="text-muted-foreground">None</p> : d.transactions.map((t: any) => <p key={t.id} className="break-all">{new Date(t.created_at).toLocaleDateString('en-KE')} · {t.type} {kes(t.amount_kes)} · {t.status}{t.metadata?.source === 'admin_adjustment' ? ' · by admin' : ''}</p>)}</div>
    <div><p className="font-bold">Referral earnings</p><p>{kes(d.commissions.reduce((s: number, c: any) => s + Number(c.amount), 0))}</p></div>
  </div>
}

function Users() {
  const qc = useQueryClient()
  const m = useQuery({ queryKey: ['admin-members'], queryFn: useServerFn(listMembers) })
  const setActive = useServerFn(setMemberActive)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const s = search.toLowerCase()
  const list = (m.data?.members ?? []).filter((x) => !s || [x.email, x.phone, x.display_name, x.referral_code].some((v) => v?.toLowerCase().includes(s)))
  async function toggle(id: string, isActive: boolean) {
    if (!confirm(isActive ? 'Reinstate this member?' : 'Suspend this member?')) return
    setBusy(id)
    try { const r = await setActive({ data: { userId: id, isActive } }); r.ok ? toast.success(r.message) : toast.error(r.message); await qc.invalidateQueries({ queryKey: ['admin-members'] }) }
    finally { setBusy(null) }
  }
  return <div>
    <p className="text-xs font-extrabold uppercase text-primary">Admin</p>
    <h1 className="mt-2 text-3xl sm:text-4xl">Users & records</h1>
    <Input className="mt-5" placeholder="Search name, email, phone or code" value={search} onChange={(e) => setSearch(e.target.value)} />
    <div className="mt-4 space-y-3">
      {m.isLoading && <p className="text-sm text-muted-foreground">Loading members…</p>}
      {list.map((u) => <article key={u.id} className="rounded-md border bg-card p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0"><p className="truncate font-bold">{u.display_name ?? 'Farmer'} {u.is_admin && <Badge className="ml-1">admin</Badge>}</p><p className="truncate text-xs text-muted-foreground">{u.email} · {u.phone ?? 'no phone'}</p></div>
          <Badge variant={u.is_active ? 'secondary' : 'destructive'}>{u.is_active ? 'active' : 'suspended'}</Badge>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs"><div><p className="text-muted-foreground">Deposit</p><p className="font-bold">{kes(u.deposit_balance)}</p></div><div><p className="text-muted-foreground">Withdrawable</p><p className="font-bold">{kes(u.account_balance)}</p></div><div><p className="text-muted-foreground">Animals</p><p className="font-bold">{u.active_animals}</p></div></div>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setOpen(open === u.id ? null : u.id)}>{open === u.id ? 'Hide records' : 'View records'}</Button>
          {!u.is_admin && <Button size="sm" variant={u.is_active ? 'destructive' : 'default'} disabled={busy === u.id} onClick={() => toggle(u.id, !u.is_active)}>{u.is_active ? 'Suspend' : 'Reinstate'}</Button>}
        </div>
        {open === u.id && <Records userId={u.id} />}
      </article>)}
    </div>
  </div>
}
