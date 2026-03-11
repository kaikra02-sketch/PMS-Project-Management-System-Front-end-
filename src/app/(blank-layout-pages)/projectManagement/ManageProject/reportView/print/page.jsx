'use client'

import { useSearchParams } from 'next/navigation'
import ReportView from '@/views/projectManagement/ManageProject/reportView'

export default function Page() {
  const sp = useSearchParams()
  const ip_id = sp.get('ip_id') || ''

  return <ReportView ip_id={ip_id} />
}
