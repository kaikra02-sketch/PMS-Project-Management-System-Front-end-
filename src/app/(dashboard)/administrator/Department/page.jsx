'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

// คอมโพเนนต์การแสดง Loading
const LoadingDepartment = () => (
  <div style={{ padding: 16, opacity: 0.8 }}>
    <div style={{ marginBottom: 12 }}>Loading Department page ...</div>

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

// ใช้ dynamic import สำหรับ FormDepartment
const FormDepartment = dynamic(() => import('@/views/administrator/Department/FormDepartment'), {
  ssr: false, // ปิดการทำ SSR
  loading: () => <LoadingDepartment /> // แสดง Loading ขณะโหลด
})

const FormLayouts = () => {
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      setShowForm(true) // หน่วง 1 วินาที เพื่อแสดง FormDepartment
    }, 1000)

    return () => clearTimeout(t) // เคลียร์ timeout เมื่อ component ถูก unmount
  }, [])

  // แสดง LoadingDepartment ก่อน
  if (!showForm) {
    return <LoadingDepartment />
  }

  // แสดง FormDepartment หลังจาก 1 วินาที
  return <FormDepartment />
}

export default FormLayouts
