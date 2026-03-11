'use client'

import { useCallback, useEffect, useMemo, useState, React } from 'react'
import { useRouter } from 'next/navigation'
import { setUser } from '@/utils/session'

const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/login'
const swal = async () => (await import('sweetalert2')).default

const CAROUSEL_IMAGES = [
  {
    src: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1400&q=80',
    title: 'Project Planning',
    desc: 'Track plan, schedule, and milestone clearly.'
  },
  {
    src: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=80',
    title: 'Team Collaboration',
    desc: 'Manage approvals, tasks, and workflow together.'
  },
  {
    src: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=80',
    title: 'Smart Dashboard',
    desc: 'Visualize progress and deliver projects smoothly.'
  }
]

export default function Login() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Prevent FOUC
  const [mounted, setMounted] = useState(false)

  // Splash control
  const [uiReady, setUiReady] = useState(false)

  // Carousel
  const [currentSlide, setCurrentSlide] = useState(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    document.body.classList.add('splash-lock')

    const t = setTimeout(() => {
      setUiReady(true)
      document.body.classList.remove('splash-lock')
    }, 280)

    return () => {
      clearTimeout(t)
      document.body.classList.remove('splash-lock')
    }
  }, [mounted])

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % CAROUSEL_IMAGES.length)
    }, 3200)

    return () => clearInterval(timer)
  }, [])

  const thaiRegex = useMemo(() => /[\u0E00-\u0E7F]/, [])

  const handleSubmit = useCallback(
    async e => {
      e.preventDefault()
      if (isSubmitting) return

      if (thaiRegex.test(username) || thaiRegex.test(password)) {
        const Swal = await swal()

        await Swal.fire({
          icon: 'error',
          title: 'รูปแบบไม่ถูกต้อง',
          text: 'Username หรือ Password ห้ามมีภาษาไทย',
          confirmButtonText: 'ตกลง'
        })
        setUsername('')
        setPassword('')
        return
      }

      setIsSubmitting(true)

      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        })

        if (!res.ok) {
          const Swal = await swal()

          await Swal.fire({
            icon: 'error',
            title: 'ไม่พบข้อมูลนี้',
            text: 'กรุณาลองใหม่อีกครั้ง',
            confirmButtonText: 'ตกลง'
          })
          setUsername('')
          setPassword('')
          return
        }

        const data = await res.json()
        setUser(data)

        const Swal = await swal()
        await Swal.fire({
          icon: 'success',
          title: 'เข้าสู่ระบบสำเร็จ',
          html: `
            <div style="display:flex; flex-direction:column; align-items:center; gap:10px;">
              <div style="font-size:14px; color:#cbd5e1;">
                เข้าสู่ระบบสำเร็จ
              </div>
              <div style="font-size:12px; color:#94a3b8;">
                (You have successfully logged in)
              </div>
            </div>
          `,
          backdrop: 'rgba(2, 6, 23, 0.75)',
          showConfirmButton: false,
          customClass: {
            popup: 'swal-success-popup',
            title: 'swal-success-title'
          },
          timer: 1200,
          timerProgressBar: true,
          willClose: () => {
            router.push('/')
          }
        })
      } catch (err) {
        console.error(err)
        const Swal = await swal()
        Swal.fire({
          icon: 'error',
          title: 'เชื่อมต่อระบบไม่ได้',
          text: 'กรุณาลองใหม่ภายหลัง'
        })
      } finally {
        setIsSubmitting(false)
      }
    },
    [username, password, router, thaiRegex, isSubmitting]
  )

  const handleForgot = useCallback(async () => {
    const Swal = await swal()
    Swal.fire({ icon: 'info', title: 'Forgot Password', text: 'กรุณาติดต่อ Admin/IT' })
  }, [])

  if (!mounted) {
    return (
      <div
        role='status'
        aria-live='polite'
        aria-label='Loading'
        style={{
          position: 'fixed',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          zIndex: 9999,
          background: 'radial-gradient(1200px 700px at 20% 20%, #2f2aa7 0%, #241a62 45%, #140f2f 100%)'
        }}
      >
        <div
          style={{
            width: 'min(520px, 92vw)',
            borderRadius: 22,
            padding: '22px 22px 18px',
            border: '1px solid rgba(255,255,255,0.12)',
            background: 'rgba(255,255,255,0.06)',
            boxShadow: '0 22px 70px rgba(0,0,0,0.35)',
            backdropFilter: 'blur(10px)'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              color: 'rgba(255,255,255,0.9)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontFamily: 'ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial'
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 999,
                  background: '#00d1ff',
                  boxShadow: '0 0 18px rgba(0,209,255,0.75)'
                }}
              />
              <div>
                <div style={{ fontWeight: 900, letterSpacing: 0.2, fontSize: 13 }}>Project Management System</div>
                <div style={{ marginTop: 2, fontSize: 12, color: 'rgba(255,255,255,0.62)' }}>Preparing UI…</div>
              </div>
            </div>

            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                border: '3px solid rgba(255,255,255,0.18)',
                borderTopColor: 'rgba(0,209,255,0.95)',
                animation: 'spin 0.9s linear infinite'
              }}
            />
          </div>

          <div
            style={{
              height: 1,
              marginTop: 14,
              background: 'linear-gradient(90deg, transparent, rgba(0,209,255,0.55), transparent)',
              opacity: 0.7,
              borderRadius: 999
            }}
          />

          <div
            style={{
              marginTop: 12,
              fontFamily: 'ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial',
              fontSize: 12.5,
              color: 'rgba(255,255,255,0.72)',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <span>Loading secure login</span>
            <span
              style={{
                padding: '6px 10px',
                borderRadius: 999,
                background: 'rgba(0,209,255,0.12)',
                border: '1px solid rgba(0,209,255,0.22)',
                color: 'rgba(255,255,255,0.9)',
                fontWeight: 900,
                fontSize: 11.5,
                letterSpacing: 0.2
              }}
            >
              PMS • AD
            </span>
          </div>

          <style jsx global>{`
            @keyframes spin {
              to {
                transform: rotate(360deg);
              }
            }
          `}</style>
        </div>
      </div>
    )
  }

  return (
    <div className='page white-tech'>
      <div className='ht-grid' aria-hidden='true' />

      <style jsx global>{`
        body.splash-lock {
          overflow: hidden;
        }

        .ht-grid {
          position: fixed;
          inset: -40px;
          z-index: 0;
          pointer-events: none;
          background:
            linear-gradient(to right, rgba(10, 198, 241, 0.318) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(0, 209, 255, 0.12) 1px, transparent 1px);
          background-size: 64px 64px;
          transform: perspective(900px) rotateX(58deg) translateY(12%);
          transform-origin: center;
          opacity: 0.3;
          filter: drop-shadow(0 0 18px rgba(0, 209, 255, 0.1));
          animation: htGridMove 10s linear infinite;
        }

        @keyframes htGridMove {
          0% {
            background-position:
              0 0,
              0 0;
          }
          100% {
            background-position:
              0 256px,
              256px 0;
          }
        }

        .page {
          position: relative;
          isolation: isolate;
        }

        .panelWrap,
        .splash {
          position: relative;
          z-index: 2;
        }

        .splash {
          position: fixed;
          inset: 0;
          display: grid;
          place-items: center;
          z-index: 9999;
          background: radial-gradient(1200px 700px at 20% 20%, #2f2aa7 0%, #241a62 45%, #140f2f 100%);
        }

        .splashCard {
          width: min(520px, 92vw);
          border-radius: 22px;
          padding: 22px 22px 18px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.06);
          box-shadow: 0 22px 70px rgba(0, 0, 0, 0.35);
          backdrop-filter: blur(10px);
        }

        .splashTop {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          color: rgba(255, 255, 255, 0.9);
        }

        .splashBrand {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family:
            ui-sans-serif,
            system-ui,
            -apple-system,
            Segoe UI,
            Roboto,
            Helvetica,
            Arial;
        }

        .splashDot {
          width: 10px;
          height: 10px;
          border-radius: 999px;
          background: #00d1ff;
          box-shadow: 0 0 18px rgba(0, 209, 255, 0.75);
        }

        .splashName {
          font-weight: 900;
          letter-spacing: 0.2px;
          font-size: 13px;
        }

        .splashSub {
          margin-top: 2px;
          font-size: 12px;
          color: rgba(255, 255, 255, 0.62);
        }

        .splashSpinner {
          width: 34px;
          height: 34px;
          border-radius: 999px;
          border: 3px solid rgba(255, 255, 255, 0.18);
          border-top-color: rgba(0, 209, 255, 0.95);
          animation: spin 0.9s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        .splashBar {
          height: 1px;
          margin-top: 14px;
          background: linear-gradient(90deg, transparent, rgba(0, 209, 255, 0.55), transparent);
          opacity: 0.7;
          position: relative;
          overflow: hidden;
          border-radius: 999px;
        }

        .splashBar::after {
          content: '';
          position: absolute;
          top: -1px;
          left: -20%;
          width: 20%;
          height: 3px;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
          animation: shimmerMove 2.2s ease-in-out infinite;
          opacity: 0.7;
        }

        @keyframes shimmerMove {
          0% {
            left: -20%;
          }
          100% {
            left: 100%;
          }
        }

        .splashText {
          margin-top: 12px;
          font-family:
            ui-sans-serif,
            system-ui,
            -apple-system,
            Segoe UI,
            Roboto,
            Helvetica,
            Arial;
          font-size: 12.5px;
          color: rgba(255, 255, 255, 0.72);
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .splashPill {
          padding: 6px 10px;
          border-radius: 999px;
          background: rgba(0, 209, 255, 0.12);
          border: 1px solid rgba(0, 209, 255, 0.22);
          color: rgba(255, 255, 255, 0.9);
          font-weight: 900;
          font-size: 11.5px;
          letter-spacing: 0.2px;
        }
      `}</style>

      {!uiReady && (
        <div className='splash' role='status' aria-live='polite' aria-label='Loading'>
          <div className='splashCard'>
            <div className='splashTop'>
              <div className='splashBrand'>
                <span className='splashDot' />
                <div>
                  <div className='splashName'>Project Management System</div>
                  <div className='splashSub'>Preparing UI…</div>
                </div>
              </div>
              <div className='splashSpinner' />
            </div>

            <div className='splashBar' />

            <div className='splashText'>
              <span>Loading secure login</span>
              <span className='splashPill'>PMS • AD</span>
            </div>
          </div>
        </div>
      )}

      <div className={`panelWrap ${uiReady ? 'show' : 'hide'}`}>
        <div className='panel'>
          <header className='top'>
            <div className='brand'>
              <span className='brandDot' />
              <div className='brandText'>
                <div className='brandName'>Project Management System</div>
                <div className='brandSub'>Track • Plan • Approve • Deliver</div>
              </div>
            </div>
            <div className='shimmer' />
          </header>

          <main className='content'>
            <section className='left' aria-hidden='true'>
              <div className='carouselStage'>
                <div className='carouselGlow' />

                <div className='carouselCard'>
                  <div className='carouselFrame'>
                    {CAROUSEL_IMAGES.map((item, index) => (
                      <div
                        key={`${item.title}-${index}`}
                        className={`carouselSlide ${currentSlide === index ? 'active' : ''}`}
                      >
                        <img src={item.src} alt={item.title} className='carouselImg' />
                        <div className='carouselOverlay' />
                        <div className='carouselContent'>
                          <div className='carouselBadge'>Project Management</div>
                          <h3 className='carouselTitle'>{item.title}</h3>
                          <p className='carouselDesc'>{item.desc}</p>
                        </div>
                      </div>
                    ))}

                    <div className='carouselDots'>
                      {CAROUSEL_IMAGES.map((_, index) => (
                        <button
                          key={index}
                          type='button'
                          className={`carouselDot ${currentSlide === index ? 'active' : ''}`}
                          onClick={() => setCurrentSlide(index)}
                          aria-label={`Go to slide ${index + 1}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className='miniCards'>
                    <div className='miniCard'>
                      <span className='miniIcon'>✓</span>
                      <div>
                        <div className='miniTitle'>Auto Tracking</div>
                        <div className='miniDesc'>Smart project visibility</div>
                      </div>
                    </div>

                    <div className='miniCard'>
                      <span className='miniIcon'>↗</span>
                      <div>
                        <div className='miniTitle'>Live Progress</div>
                        <div className='miniDesc'>Timeline and milestone view</div>
                      </div>
                    </div>
                  </div>
                </div>

                <span className='spark s1' />
                <span className='spark s2' />
                <span className='spark s3' />
              </div>
            </section>

            <section className='right'>
              <div className='loginCard'>
                <div className='cardPad'>
                  <div className='loginHead'>
                    <div className='loginBadge'>
                      <span className='badgeDot' />
                      Secure AD Login
                    </div>

                    <h2 className='title'>
                      Welcome <span className='titleAccent'>Back</span>
                    </h2>
                    <p className='subtitle'>Please enter your username and password</p>
                  </div>

                  <form className='form' onSubmit={handleSubmit} noValidate autoComplete='off'>
                    <label className='field'>
                      <span className='label'>Username</span>
                      <div className='inputWrap'>
                        <span className='leftIcon' aria-hidden='true'>
                          <i className='ri-user-3-line' />
                        </span>

                        <input
                          className='input'
                          value={username}
                          onChange={e => setUsername(e.target.value)}
                          placeholder='Username'
                          autoFocus
                          inputMode='text'
                          aria-label='Username'
                        />
                      </div>
                    </label>

                    <label className='field'>
                      <span className='label'>Password</span>
                      <div className='inputWrap'>
                        <span className='leftIcon' aria-hidden='true'>
                          <i className='ri-lock-2-line' />
                        </span>

                        <input
                          className='input pass'
                          type={showPass ? 'text' : 'password'}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder='Password'
                          aria-label='Password'
                        />

                        <button
                          type='button'
                          className='eyeBtn'
                          onClick={() => setShowPass(v => !v)}
                          aria-label='Toggle password'
                        >
                          {showPass ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                      </div>
                    </label>

                    <div className='row'>
                      <button className='loginBtn' type='submit' disabled={isSubmitting}>
                        <span className='btnGlow' />
                        {isSubmitting ? 'Signing in…' : 'Login'}
                      </button>
                    </div>

                    <div className='divider'>
                      <span />
                      <b>or</b>
                      <span />
                    </div>

                    <div className='create'>
                      <button type='button' className='forgotBtn' onClick={handleForgot}>
                        Forgot password?
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </section>
          </main>

          <span className='bgPoint p1' />
          <span className='bgPoint p2' />
          <span className='bgPoint p3' />
          <div className='wave' />
        </div>
      </div>

      <style jsx>{`
        .page {
          min-height: 100dvh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 26px 18px;
          background: radial-gradient(1200px 700px at 20% 20%, #2f2aa7 0%, #241a62 45%, #140f2f 100%);
        }

        .panelWrap.hide {
          opacity: 0;
          transform: translateY(6px);
          pointer-events: none;
        }

        .panelWrap.show {
          opacity: 1;
          transform: translateY(0);
          transition:
            opacity 320ms ease,
            transform 320ms ease;
        }

        .panel {
          position: relative;
          width: min(1820px, 1200px);
          height: min(710px, 92vh);
          border-radius: 26px;
          overflow: hidden;
        }

        .top {
          position: relative;
          padding: 18px 22px 10px 22px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          z-index: 5;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 10px;
          color: rgba(255, 255, 255, 0.92);
        }

        .brandDot {
          width: 15px;
          height: 15px;
          border-radius: 999px;
          background: #00d1ff;
          box-shadow: 0 0 16px rgba(0, 209, 255, 0.7);
          flex: none;
        }

        .brandText {
          display: flex;
          flex-direction: column;
          line-height: 1.05;
        }

        .brandName {
          font-weight: 900;
          letter-spacing: 0.2px;
          font-size: 13.5px;
        }

        .brandSub {
          margin-top: 3px;
          font-size: 12px;
          color: rgba(255, 255, 255, 0.58);
        }

        .shimmer {
          position: absolute;
          left: 22px;
          right: 22px;
          bottom: 2px;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgb(0 209 255), transparent);
          opacity: 0.55;
        }

        .content {
          height: calc(100% - 70px);
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          align-items: center;
          gap: 16px;
          padding: 0 26px 0 26px;
          position: relative;
          z-index: 4;
        }

        .left {
          position: relative;
          height: 100%;
          display: flex;
          align-items: center;
        }

        .carouselStage {
          position: relative;
          width: min(860px, 100%);
          height: 540px;
          margin-left: -20px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .carouselGlow {
          position: absolute;
          inset: 80px 60px 80px 60px;
          border-radius: 40px;
          background:
            radial-gradient(circle at 30% 30%, rgba(0, 209, 255, 0.18), transparent 38%),
            radial-gradient(circle at 70% 40%, rgba(47, 107, 255, 0.18), transparent 42%);
          filter: blur(22px);
          opacity: 0.95;
          z-index: 0;
        }

        .carouselCard {
          position: relative;
          z-index: 2;
          width: min(720px, 100%);
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .carouselFrame {
          position: relative;
          height: 390px;
          border-radius: 28px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.05);
          box-shadow:
            0 28px 80px rgba(0, 0, 0, 0.28),
            inset 0 1px 0 rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(12px);
        }

        .carouselSlide {
          position: absolute;
          inset: 0;
          opacity: 0;
          transform: scale(1.04);
          transition:
            opacity 0.9s ease,
            transform 1.2s ease;
          pointer-events: none;
        }

        .carouselSlide.active {
          opacity: 1;
          transform: scale(1);
          pointer-events: auto;
        }

        .carouselImg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .carouselOverlay {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(180deg, rgba(7, 10, 35, 0.1) 0%, rgba(7, 10, 35, 0.22) 35%, rgba(7, 10, 35, 0.78) 100%),
            linear-gradient(90deg, rgba(20, 24, 64, 0.72) 0%, rgba(20, 24, 64, 0.12) 55%, rgba(20, 24, 64, 0.08) 100%);
        }

        .carouselContent {
          position: absolute;
          left: 28px;
          right: 28px;
          bottom: 54px;
          z-index: 2;
          color: #fff;
        }

        .carouselBadge {
          display: inline-flex;
          align-items: center;
          padding: 8px 12px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.3px;
          color: rgba(255, 255, 255, 0.95);
          background: rgba(0, 209, 255, 0.16);
          border: 1px solid rgba(0, 209, 255, 0.28);
          box-shadow: 0 0 18px rgba(0, 209, 255, 0.14);
        }

        .carouselTitle {
          margin: 14px 0 0;
          font-size: 34px;
          line-height: 1.05;
          font-weight: 1000;
          letter-spacing: -0.6px;
          text-shadow: 0 4px 18px rgba(0, 0, 0, 0.32);
        }

        .carouselDesc {
          margin: 10px 0 0;
          max-width: 420px;
          font-size: 14px;
          line-height: 1.5;
          color: rgba(255, 255, 255, 0.82);
          font-weight: 600;
        }

        .carouselDots {
          position: absolute;
          left: 28px;
          bottom: 18px;
          z-index: 5;
          display: flex;
          gap: 10px;
        }

        .carouselDot {
          width: 11px;
          height: 11px;
          border-radius: 999px;
          border: 0;
          cursor: pointer;
          background: rgba(255, 255, 255, 0.34);
          transition:
            transform 180ms ease,
            background 180ms ease,
            box-shadow 180ms ease;
        }

        .carouselDot.active {
          background: #00d1ff;
          transform: scale(1.18);
          box-shadow: 0 0 16px rgba(0, 209, 255, 0.62);
        }

        .miniCards {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .miniCard {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          border-radius: 18px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.12);
          backdrop-filter: blur(10px);
          box-shadow: 0 16px 38px rgba(0, 0, 0, 0.16);
        }

        .miniIcon {
          width: 38px;
          height: 38px;
          border-radius: 14px;
          display: grid;
          place-items: center;
          flex: none;
          font-size: 18px;
          font-weight: 1000;
          color: #fff;
          background: linear-gradient(135deg, #2f6bff, #00d1ff);
          box-shadow: 0 10px 22px rgba(0, 209, 255, 0.22);
        }

        .miniTitle {
          font-size: 13px;
          font-weight: 900;
          color: rgba(255, 255, 255, 0.95);
        }

        .miniDesc {
          margin-top: 3px;
          font-size: 12px;
          font-weight: 700;
          color: rgba(255, 255, 255, 0.62);
        }

        .spark {
          position: absolute;
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: #00d1ff;
          box-shadow:
            0 0 14px rgba(0, 209, 255, 0.8),
            0 0 26px rgba(0, 209, 255, 0.25);
          opacity: 0.75;
        }

        .s1 {
          left: 70px;
          top: 110px;
        }

        .s2 {
          left: 210px;
          top: 80px;
          width: 6px;
          height: 6px;
        }

        .s3 {
          left: 590px;
          top: 60px;
          width: 7px;
          height: 7px;
        }

        .right {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .loginCard {
          width: 380px;
          border-radius: 22px;
          background: rgba(255, 255, 255, 0.92);
          border: 1px solid rgba(255, 255, 255, 0.55);
          box-shadow:
            0 22px 70px rgba(0, 0, 0, 0.28),
            0 2px 0 rgba(255, 255, 255, 0.4) inset;
          overflow: hidden;
          position: relative;
        }

        .loginCard::before {
          content: '';
          position: absolute;
          inset: 0;
          background:
            radial-gradient(600px 220px at 18% 10%, rgba(0, 209, 255, 0.16), transparent 55%),
            radial-gradient(520px 240px at 85% 12%, rgba(47, 107, 255, 0.14), transparent 60%);
          pointer-events: none;
        }

        .cardPad {
          position: relative;
          padding: 53px 22px 18px;
        }

        .loginHead {
          margin-bottom: 14px;
        }

        .loginBadge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 10px;
          border-radius: 999px;
          font-size: 11.5px;
          font-weight: 900;
          color: rgba(15, 22, 51, 0.75);
          background: rgba(0, 209, 255, 0.12);
          border: 1px solid rgba(0, 209, 255, 0.22);
        }

        .badgeDot {
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: #00d1ff;
          box-shadow: 0 0 12px rgba(0, 209, 255, 0.55);
        }

        .title {
          margin: 12px 0 0;
          font-size: 26px;
          font-weight: 1000;
          letter-spacing: -0.3px;
          color: #0f1633;
          line-height: 1.05;
        }

        .titleAccent {
          background: linear-gradient(90deg, #2f6bff, #00d1ff);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .subtitle {
          margin: 8px 0 0;
          font-size: 13px;
          color: rgba(15, 22, 51, 0.6);
          line-height: 1.35;
        }

        .form {
          margin-top: 14px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .label {
          font-size: 12px;
          font-weight: 900;
          color: rgba(15, 22, 51, 0.55);
          letter-spacing: 0.2px;
        }

        .inputWrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .leftIcon {
          position: absolute;
          left: 12px;
          width: 34px;
          height: 34px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          color: rgba(15, 22, 51, 0.45);
          background: rgba(15, 22, 51, 0.04);
          border: 1px solid rgba(15, 22, 51, 0.06);
        }

        .leftIcon i {
          font-size: 18px;
        }

        .input {
          height: 46px;
          width: 100%;
          border-radius: 16px;
          border: 1px solid rgba(47, 107, 255, 0.18);
          background: rgba(240, 248, 255, 0.92);
          padding: 0 14px 0 58px;
          outline: none;
          font-size: 14px;
          font-weight: 850;
          color: #0f1633;
          box-sizing: border-box;
          transition:
            box-shadow 180ms ease,
            border-color 180ms ease,
            transform 180ms ease;
        }

        .input::placeholder {
          color: rgba(15, 22, 51, 0.35);
          font-weight: 800;
        }

        .input:focus {
          border-color: rgba(0, 191, 232, 0.9);
          box-shadow: 0 0 0 4px rgba(0, 191, 232, 0.14);
        }

        .input.pass {
          padding-right: 48px;
        }

        .eyeBtn {
          position: absolute;
          right: 10px;
          width: 36px;
          height: 36px;
          border-radius: 12px;
          border: 0;
          background: transparent;
          cursor: pointer;
          display: grid;
          place-items: center;
          transition:
            background 160ms ease,
            transform 160ms ease;
        }

        .eyeBtn:hover {
          background: rgba(15, 22, 51, 0.06);
        }

        .eyeBtn:active {
          transform: scale(0.97);
        }

        .row {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 6px;
        }

        .loginBtn {
          height: 48px;
          width: 100%;
          border-radius: 16px;
          border: 0;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          color: #ffffff;
          font-weight: 1000;
          letter-spacing: 0.2px;
          font-size: 14px;
          background: linear-gradient(90deg, #2f6bff, #00d1ff);
          box-shadow: 0 16px 34px rgba(0, 209, 255, 0.22);
          transition:
            transform 160ms ease,
            filter 160ms ease,
            box-shadow 160ms ease;
        }

        .loginBtn:hover:not(:disabled) {
          filter: brightness(1.03);
          box-shadow: 0 18px 40px rgba(0, 209, 255, 0.28);
          transform: translateY(-1px);
        }

        .loginBtn:active:not(:disabled) {
          transform: translateY(0px);
        }

        .loginBtn:disabled {
          opacity: 0.75;
          cursor: not-allowed;
        }

        .btnGlow {
          position: absolute;
          inset: -40% -20%;
          background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.35), transparent 55%);
          transform: translateX(-40%);
          animation: glowMove 2.6s ease-in-out infinite;
          pointer-events: none;
          opacity: 0.6;
        }

        @keyframes glowMove {
          0% {
            transform: translateX(-40%);
          }
          50% {
            transform: translateX(10%);
          }
          100% {
            transform: translateX(-40%);
          }
        }

        .divider {
          margin-top: 6px;
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: 10px;
          color: rgba(15, 22, 51, 0.35);
          font-size: 12px;
          font-weight: 900;
        }

        .divider span {
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(15, 22, 51, 0.18), transparent);
        }

        .create {
          margin-top: 6px;
          display: flex;
          justify-content: center;
          align-items: center;
        }

        .forgotBtn {
          border: 0;
          background: transparent;
          color: #2458ff;
          font-weight: 1000;
          text-decoration: none;
          cursor: pointer;
          font-size: 12.5px;
        }

        .forgotBtn:hover {
          text-decoration: underline;
        }

        .bgPoint {
          position: absolute;
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: #00d1ff;
          box-shadow:
            0 0 14px rgba(0, 209, 255, 0.75),
            0 0 28px rgba(0, 209, 255, 0.22);
          opacity: 0.45;
          z-index: 2;
        }

        .p1 {
          left: 14%;
          top: 22%;
        }

        .p2 {
          left: 68%;
          top: 18%;
        }

        .p3 {
          left: 84%;
          top: 30%;
        }

        @media (max-width: 1300px) {
          .carouselCard {
            width: min(640px, 100%);
          }

          .carouselFrame {
            height: 350px;
          }

          .carouselTitle {
            font-size: 29px;
          }
        }

        @media (max-width: 1100px) {
          .panel {
            height: auto;
            min-height: 740px;
          }

          .content {
            grid-template-columns: 1fr;
            padding-bottom: 160px;
          }

          .left {
            display: none;
          }

          .loginCard {
            width: min(380px, 92vw);
          }

          .carouselStage {
            display: none;
          }
        }
      `}</style>
    </div>
  )
}

function EyeIcon() {
  return (
    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' aria-hidden='true'>
      <path d='M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z' stroke='rgba(15,22,51,0.62)' strokeWidth='2' />
      <path d='M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z' stroke='rgba(15,22,51,0.62)' strokeWidth='2' />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' aria-hidden='true'>
      <path d='M3 3l18 18' stroke='rgba(15,22,51,0.62)' strokeWidth='2' strokeLinecap='round' />
      <path
        d='M2.5 12s3.5-7 9.5-7c2.1 0 3.9.7 5.3 1.7M21.5 12s-3.5 7-9.5 7c-2.1 0-3.9-.7-5.3-1.7'
        stroke='rgba(15,22,51,0.62)'
        strokeWidth='2'
        strokeLinecap='round'
      />
      <path d='M10.3 10.3A3.5 3.5 0 0 0 13.7 13.7' stroke='rgba(15,22,51,0.62)' strokeWidth='2' strokeLinecap='round' />
    </svg>
  )
}
