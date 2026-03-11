'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Grid from '@mui/material/Grid'
const LoadingProjectTracking = () => (
  <div style={{ padding: 16, opacity: 0.8 }}>
    <div style={{ marginBottom: 12 }}>Loading Project Tracking page ...</div>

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

const FormProjectTracking = dynamic(() => import('@/views/projectManagement/ProjectTracking/FormProjectTracking'), {
  ssr: false,
  loading: () => <LoadingProjectTracking />
})

const FormLayouts = () => {
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      setShowForm(true)
    }, 1000) // ⏱ หน่วง 1 วิ
    return () => clearTimeout(t)
  }, [])

  // 🔒 แสดง loading อย่างเดียวก่อน
  if (!showForm) {
    return <LoadingProjectTracking />
  }

  // ✅ ครบ 1 วิ ค่อยโชว์ของจริง
  return (
    <Grid container spacing={12}>
      <Grid item xs={12} md={12}>
        <FormProjectTracking />
      </Grid>
    </Grid>
  )
}

export default FormLayouts
