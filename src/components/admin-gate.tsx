import type { ReactNode } from 'react'
import { useFarmData } from '@/hooks/use-farm-data'
import { PageLoading, PageError } from '@/components/page-states'

export function AdminGate({ children }: { children: ReactNode }) {
  const q = useFarmData()
  if (q.isLoading) return <PageLoading />
  if (q.error) return <PageError message={q.error.message} />
  if (!q.data?.isAdmin) return <PageError message="This area is for administrators only." />
  return <>{children}</>
}
