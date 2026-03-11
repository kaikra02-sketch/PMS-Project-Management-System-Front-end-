'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

// คอมโพเนนต์การแสดง Loading
const LoadingAccount = () => (
  <div style={{ padding: 16, opacity: 0.8 }}>
    <div style={{ marginBottom: 12 }}>Loading Account page ...</div>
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

// ทำการโหลด FormAccount แบบ Lazy
const FormAccount = dynamic(() => import('@/views/administrator/Account/FormAccount'), {
  ssr: false, // Disable SSR
  loading: () => <LoadingAccount /> // แสดง LoadingAccount ขณะโหลด
})

const FormLayouts = () => {
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      setShowForm(true) // แสดงฟอร์มหลังจากหน่วง 1 วินาที
    }, 1000)

    return () => clearTimeout(t) // เคลียร์ timeout เมื่อ component ถูก unmount
  }, [])

  // แสดง LoadingAccount ก่อน
  if (!showForm) {
    return <LoadingAccount />
  }

  // หลังจากครบ 1 วิ ก็แสดง FormAccount
  return <FormAccount />
}

export default FormLayouts
