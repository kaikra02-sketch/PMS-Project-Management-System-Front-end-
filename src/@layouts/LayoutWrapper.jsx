'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { getUser, clearUser } from '@/utils/session' // ปรับ path ถ้าไม่ตรง

const PUBLIC_PATHS = ['/login', '/register', '/forgot-password']

// ✅ ใส่รูป Robot ของคุณตรงนี้ (แนะนำให้วางไฟล์ไว้ใน public เช่น /public/images/robot.png)
const ROBOT_IMG = '/images/robot.png'

const LayoutWrapper = ({ verticalLayout }) => {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    // ✅ หน้า public ไม่ต้องเช็ค session
    if (PUBLIC_PATHS.includes(pathname)) return
    const user = getUser?.()
    // ✅ ถ้าไม่มี session → แจ้งเตือน + เด้งไป login
    if (!user) {
      // กัน alert เด้งซ้ำ (เช่น rerender / route เปลี่ยน)
      const shownKey = 'swal_session_expired_shown'
      if (typeof window !== 'undefined' && sessionStorage.getItem(shownKey) === '1') {
        clearUser?.()
        router.replace('/login')
        return
      }
      if (typeof window !== 'undefined') sessionStorage.setItem(shownKey, '1')
      const run = async () => {
        try {
          const Swal = (await import('sweetalert2')).default

          // ✅ ทำ theme ให้ทันสมัย + โทนน้ำเงิน-ดำ
          Swal.fire({
            title: 'Session หมดอายุ',
            html: `
              <div style="display:flex; flex-direction:column; align-items:center; gap:10px;">
                <div style="font-size:14px; color:#cbd5e1;">
                  กรุณา login เข้าใช้งานใหม่อีกครั้ง
                </div>
                <div style="font-size:12px; color:#94a3b8;">
                  (Session expired, please sign in again)
                </div>
              </div>
            `,
            imageUrl: 'http://192.168.161.205/projectManagement_dev/src/assets/img/Logo57.png',
            imageWidth: 200,
            imageHeight: 140,
            imageAlt: 'Robot',
            confirmButtonText: 'OK',
            allowOutsideClick: false,
            allowEscapeKey: false,
            backdrop: 'rgba(2, 6, 23, 0.75)',
            customClass: {
              popup: 'swal-robot-popup',
              title: 'swal-robot-title',
              htmlContainer: 'swal-robot-html',
              confirmButton: 'swal-robot-confirm'
            },
            preConfirm: () => {
              // เมื่อกด OK, ให้ไปหน้า login
              clearUser?.()
              router.replace('/login')
            }
          })
        } catch (e) {
          // ถ้าโหลด Swal ไม่ได้ ก็ให้ redirect เลย
        } finally {
          // เคลียร์ flag หลังจาก redirect แล้ว เผื่อ login แล้วกลับมาใช้งานรอบหน้า
          if (typeof window !== 'undefined') sessionStorage.removeItem('swal_session_expired_shown')
        }
      }

      run()
    }
  }, [pathname, router])

  return (
    <>
      {/* ✅ ใส่ CSS ของ SweetAlert ให้เป็นธีม modern + Glass Effect + Grid และ z-index สูงสุด */}
      <style jsx global>{`
        /* ใช้ Grid Layout และ Z-index สูงสุด */
        div:where(.swal2-container) {
          display: grid;
          position: fixed;
          z-index: 99999999999;
          inset: 0;
          box-sizing: border-box;
          grid-template-areas:
            'top-start top top-end'
            'center-start center center-end'
            'bottom-start bottom-center bottom-end';
          grid-template-rows: minmax(min-content, auto) minmax(min-content, auto) minmax(min-content, auto);
          height: 100%;
          padding: var(--swal2-container-padding);
          overflow-x: hidden;
          transition: var(--swal2-backdrop-transition);
          -webkit-overflow-scrolling: touch;
        }
      `}</style>

      <div className='flex flex-col flex-auto'>{verticalLayout}</div>
    </>
  )
}

export default LayoutWrapper
