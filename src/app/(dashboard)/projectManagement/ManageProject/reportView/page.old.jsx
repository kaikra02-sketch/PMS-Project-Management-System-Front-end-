'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

const LoadingReportView = () => (
  <div style={{ padding: 16, opacity: 0.8 }}>
    <div style={{ marginBottom: 12 }}>Loading Report View page ...</div>
    <div
      style={{
        width: '100%',
        height: '3px',
        backgroundColor: '#e0e0e0',
        borderRadius: 2,
        overflow: 'hidden'
      }}
    >
      <div
        style={{
          width: '40%',
          height: '100%',
          backgroundColor: '#1976d2',
          animation: 'loading-bar 1.2s ease-in-out infinite'
        }}
      />
    </div>

    <style jsx>{`
      @keyframes loading-bar {
        0% {
          transform: translateX(-100%);
        }
        50% {
          transform: translateX(50%);
        }
        100% {
          transform: translateX(200%);
        }
      }
    `}</style>
  </div>
)

// ✅ ให้ตรงกับตำแหน่งไฟล์จริงจากรูป: views/projectManagement_dev/ManageProject/reportView.jsx
const ReportView = dynamic(() => import('@/views/projectManagement_dev/ManageProject/reportView'), {
  ssr: false,
  loading: () => <LoadingReportView />
})

export default function ReportViewPage() {
  const [showPage, setShowPage] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setShowPage(true), 600) // จะ 0 ก็ได้
    return () => clearTimeout(t)
  }, [])

  if (!showPage) return <LoadingReportView />

  return <ReportView />
}
