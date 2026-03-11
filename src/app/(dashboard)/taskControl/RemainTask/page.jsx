'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

// MUI Imports
import Grid from '@mui/material/Grid'

/* =========================
   Loading Component
   ========================= */
const LoadingRemainTask = () => (
  <div style={{ padding: 16, opacity: 0.8 }}>
    <div style={{ marginBottom: 12 }}>Loading Remain Task page ...</div>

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

/* =========================
   Dynamic Import
   ========================= */
const FormRemainTask = dynamic(() => import('@/views/taskControl/RemainTask/FormRemainTask'), {
  ssr: false,
  loading: () => <LoadingRemainTask />
})

const FormLayouts = () => {
  const [showForm, setShowForm] = useState(false)

  // ⏱ หน่วงเวลา 1 วิ
  useEffect(() => {
    const t = setTimeout(() => {
      setShowForm(true)
    }, 1000)

    return () => clearTimeout(t)
  }, [])

  // 🔒 แสดง loading อย่างเดียวก่อน
  if (!showForm) {
    return <LoadingRemainTask />
  }

  // ✅ ครบ 1 วิ ค่อยโชว์ของจริง
  return (
    <Grid container spacing={12}>
      <Grid item xs={12} md={12}>
        <FormRemainTask />
      </Grid>
    </Grid>
  )
}

export default FormLayouts
