import React from 'react'

import { useRouter } from 'next/router'

// ✅ import จาก views (ตัว UI จริงของคุณ)
import ManageProjectPage from 'src/views/projectManagement/ManageProject' // <-- ปรับ path ให้ตรงโปรเจคคุณ
import ReportView from 'src/views/projectManagement/ManageProject/reportView' // <-- ปรับ path ให้ตรง

export default function ManageProjectRoutePage() {
  const router = useRouter()

  // ✅ ตอนแรก router.query ยังว่าง
  if (!router.isReady) return null

  const mode = String(router.query?.mode || '')
  const ip_id = router.query?.ip_id ? String(router.query.ip_id) : ''

  // ✅ เปิด report ในหน้าเดียวกัน (แต่คุณเรียกจาก window.open เลยเป็นแท็บใหม่)
  if (mode === 'report' && ip_id) {
    return <ReportView ip_id={ip_id} />
  }

  // ✅ default = หน้าเดิม (list/form/whatever)
  return <ManageProjectPage />
}
