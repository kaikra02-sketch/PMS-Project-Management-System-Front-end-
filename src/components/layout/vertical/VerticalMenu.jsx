'use client'

import { useCallback, useEffect, useMemo, useState, React } from 'react'

import { useRouter, usePathname } from 'next/navigation'

import { useTheme } from '@mui/material/styles'
import PerfectScrollbar from 'react-perfect-scrollbar'

import { Menu, SubMenu, MenuItem } from '@menu/vertical-menu'
import useVerticalNav from '@menu/hooks/useVerticalNav'
import StyledVerticalNavExpandIcon from '@menu/styles/vertical/StyledVerticalNavExpandIcon'
import menuItemStyles from '@core/styles/vertical/menuItemStyles'
import menuSectionStyles from '@core/styles/vertical/menuSectionStyles'
import { getUser, setUser } from '@/utils/session'
const RenderExpandIcon = ({ open, transitionDuration }) => (
  <StyledVerticalNavExpandIcon open={open} transitionDuration={transitionDuration}>
    <i className='ri-arrow-right-s-line' />
  </StyledVerticalNavExpandIcon>
)
const MenuSectionLabel = ({ label }) => (
  <div className='flex items-center w-full px-5 py-3 select-none'>
    <span className='flex-1 h-px bg-[#d7d7dd]' />
    <span className='mx-3 text-[13px] text-[#a3a3ad] tracking-wide'>{label}</span>
    <span className='flex-1 h-px bg-[#d7d7dd]' />
  </div>
)
// ✅ Bell icon with number inside (กระดิ่งสีแดง + ตัวเลขอยู่ในกระดิ่ง)
const BellBadge = ({ count, title }) => {
  const num = Number(count)
  if (!num || num <= 0) return null
  const isOneDigit = num < 10
  const displayText = num > 9 ? '9+' : num
  return (
    <span className='mp-bell-wrap' title={title || `Pending: ${num}`}>
      <i className='ri-notification-3-fill mp-bell mp-bell-icon' />
      <span className={`mp-bell-num ${isOneDigit ? 'one-digit' : ''}`}>{displayText}</span>
    </span>
  )
}

const VerticalMenu = ({ scrollMenu }) => {
  const theme = useTheme()
  const { isBreakpointReached, transitionDuration } = useVerticalNav()
  const ScrollWrapper = isBreakpointReached ? 'div' : PerfectScrollbar

  const router = useRouter()
  const pathname = usePathname()

  // Ensure we only access localStorage (getUser) on the client
  const [user, setUserState] = useState(null)

  // Clear the cache and fetch user data again when the component is mounted
  useEffect(() => {
    if (typeof window === 'undefined') return

    // Fetch the latest user data from shared session helper
    try {
      const u = getUser()

      // Save the new user data in component state and shared session store
      setUserState(u ?? null)
      setUser(u ?? null)
    } catch (e) {
      setUserState(null)
    }
  }, [])

  // ---------------------------
  // ✅ API endpoints
  // ---------------------------
  const MENU_API = 'http://192.168.161.79:5010/apiTrackingSystem/menu/GetUserMenu'

  // ✅ เดิม: กระดิ่ง Manage Project
  const COUNT_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/SelectCountAddedStatus'

  // ✅ เดิม: กระดิ่ง Project Tracking (ใช้ TotalAll)
  const TRACKING_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProjectTracking/CountProjectTracking'

  // ✅ ใหม่: กระดิ่ง Remain Task
  const REMAIN_TASK_COUNT_API = 'http://192.168.161.79:5010/apiTrackingSystem/remainTask/GetCountItem'

  // ✅ เปิด/ปิดโหมดทดสอบ alert ได้
  const DEBUG_POLL_ALERT = false
  const [menuData, setMenuData] = useState([])
  const [menuLoading, setMenuLoading] = useState(false)

  // ✅ count for bell on Manage Project
  const [addedCount, setAddedCount] = useState(0)

  // ✅ count for bell on Project Tracking (TotalAll)
  const [trackingCount, setTrackingCount] = useState(0)

  // ✅ count for bell on Remain Task
  const [remainTaskCount, setRemainTaskCount] = useState(0)

  // ---------------------------
  // helpers
  // ---------------------------
  const normalizeHref = useCallback(href => {
    if (!href) return ''
    const s = String(href).trim()

    if (!s) return ''

    return s.startsWith('/') ? s : `/${s}`
  }, [])

  const isActive = useCallback(item => {
    const st = String(item?.status ?? '').toLowerCase()

    return !st || st === 'active'
  }, [])

  const sortByOrder = useCallback((a, b) => {
    const ao = Number(a?.order ?? 999999)
    const bo = Number(b?.order ?? 999999)

    return ao - bo
  }, [])

  // ---------------------------
  // ✅ fetch menu
  // ---------------------------
  useEffect(() => {
    if (!user?.su_id) return

    // alert(user.su_id)
    const controller = new AbortController()

    const fetchUserMenu = async () => {
      setMenuLoading(true)

      try {
        const res = await fetch(`${MENU_API}?su_id=${user.su_id}`, { signal: controller.signal })

        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()

        setMenuData(Array.isArray(data) ? data : [])
      } catch (err) {
        if (err?.name !== 'AbortError') console.error('GetUserMenu error =>', err)
      } finally {
        setMenuLoading(false)
      }
    }

    fetchUserMenu()

    return () => controller.abort()
  }, [user?.su_id]) // เมื่อ su_id เปลี่ยน ให้เรียกโหลดเมนูใหม่

  // ---------------------------
  // ✅ polling: Manage Project (เดิม)
  // ---------------------------
  useEffect(() => {
    if (!user?.employeeID) return

    const controller = new AbortController()
    let tick = 0

    const fetchAddedCount = async (source = 'poll') => {
      try {
        tick += 1
        const url = `${COUNT_API}?emp_code=${encodeURIComponent(user.employeeID)}`
        const res = await fetch(url, { signal: controller.signal })

        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()

        const nextCount = Number(data?.count_item ?? data?.count ?? 0)

        // Only update the Manage Project counter here
        setAddedCount(prev => (prev === nextCount ? prev : nextCount))

        if (DEBUG_POLL_ALERT && source === 'poll') {
          // alert(`[ManageProject POLL] tick=${tick}\ncount=${nextCount}`)
        }
      } catch (err) {
        if (err?.name !== 'AbortError') console.error('fetchAddedCount error:', err)
      }
    }

    fetchAddedCount('init')
    const intervalId = setInterval(() => fetchAddedCount('poll'), 5000)

    return () => {
      controller.abort()
      clearInterval(intervalId)
    }
  }, [user?.employeeID])

  // ---------------------------
  // ✅ polling: Project Tracking (เดิม) -> ใช้ TotalAll
  // ---------------------------
  useEffect(() => {
    if (!user?.su_id) return

    const controller = new AbortController()
    let tick = 0

    const fetchTrackingCount = async (source = 'poll') => {
      try {
        tick += 1
        const url = `${TRACKING_API}?su_id=${encodeURIComponent(user.su_id)}`
        const res = await fetch(url, { signal: controller.signal })

        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()

        // API ตัวอย่าง: { TotalPPAP:1, TotalAPQP:1, TotalAll:2 }
        const nextCount = Number(data?.TotalAll || 0)

        setTrackingCount(prev => (prev === nextCount ? prev : nextCount))

        if (DEBUG_POLL_ALERT && source === 'poll') {
          // alert(`[ProjectTracking POLL] tick=${tick}\nTotalAll=${nextCount}`)
        }
      } catch (err) {
        if (err?.name !== 'AbortError') console.error('fetchTrackingCount error:', err)
      }
    }

    fetchTrackingCount('init')
    const intervalId = setInterval(() => fetchTrackingCount('poll'), 5000)

    return () => {
      controller.abort()
      clearInterval(intervalId)
    }
  }, [user?.su_id])
  // ---------------------------
  // ✅ polling: Remain Task (ใหม่) -> { count: n }
  // ---------------------------
  useEffect(() => {
    const suId = user?.su_id || '' // ทดสอบ su_id=12345
    // alert(`RemainTask su_id=${suId}`)
    if (!suId) return

    const controller = new AbortController()
    let tick = 0

    const fetchRemainTaskCount = async (source = 'poll') => {
      try {
        tick += 1
        const url = `${REMAIN_TASK_COUNT_API}?su_id=${encodeURIComponent(suId)}`
        const res = await fetch(url, { signal: controller.signal })

        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()

        // ✅ FIX: API ส่ง count_item
        const nextCount = Number(data?.count_item ?? data?.count ?? 0)

        setRemainTaskCount(prev => (prev === nextCount ? prev : nextCount))

        // ✅ debug ดูค่าจริง
        // // console.log('[RemainTaskCount]', { source, tick, data, nextCount })
        // alert(nextCount)
      } catch (err) {
        if (err?.name !== 'AbortError') console.error('fetchRemainTaskCount error:', err)
      }
    }

    fetchRemainTaskCount('init')
    const intervalId = setInterval(() => fetchRemainTaskCount('poll'), 5000)

    return () => {
      controller.abort()
      clearInterval(intervalId)
    }
  }, [user?.su_id])

  // ---------------------------
  // transform API -> UI model
  // ---------------------------
  const dynamicMenus = useMemo(() => {
    const groups = Array.isArray(menuData) ? menuData : []

    return groups
      .filter(isActive)
      .slice()
      .sort(sortByOrder)
      .map(group => {
        const children = (Array.isArray(group?.children) ? group.children : [])
          .filter(isActive)
          .slice()
          .sort(sortByOrder)
          .map(ch => ({
            id: ch?.id ?? `${group?.name}-${ch?.name}`,
            label: ch?.name ?? 'Untitled',
            href: normalizeHref(ch?.link)
          }))
          .filter(ch => Boolean(ch.href))

        return {
          id: group?.name ?? Math.random().toString(16).slice(2),
          label: group?.name ?? 'Menu',
          iconClass: group?.icon ? String(group.icon) : null,
          children
        }
      })
      .filter(g => g.children.length > 0)
  }, [menuData, isActive, normalizeHref, sortByOrder])

  const handlePrefetch = useCallback(
    href => {
      if (!href || href === pathname) return
      router.prefetch(href)
    },
    [router, pathname]
  )

  const handleNav = useCallback(
    href => {
      if (!href || href === pathname) return

      // Push immediately to avoid deferred updates that can make navigation feel slow
      router.push(href)
    },
    [router, pathname]
  )

  useEffect(() => {
    if (!dynamicMenus.length) return
    const allHrefs = dynamicMenus.flatMap(g => g.children.map(c => c.href)).filter(Boolean)
    const uniq = Array.from(new Set(allHrefs))

    // Safety: avoid prefetching too many routes which can saturate network and block chunks
    const PREFETCH_LIMIT = 40

    if (uniq.length === 0 || uniq.length > PREFETCH_LIMIT) return

    let canceled = false

    // Schedule prefetch during idle time to avoid blocking initial interaction
    const schedulePrefetch = cb => {
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        const id = window.requestIdleCallback(cb, { timeout: 2000 })

        return () => window.cancelIdleCallback(id)
      }

      const id = setTimeout(cb, 800)

      return () => clearTimeout(id)
    }

    const cancel = schedulePrefetch(() => {
      if (canceled) return
      uniq.forEach(href => router.prefetch(href))
    })

    return () => {
      canceled = true
      cancel && cancel()
    }
  }, [dynamicMenus, router])

  const renderItem = useCallback(
    r => {
      const label = String(r.label || '').trim()

      const isManageProjectMenuItem = label === 'Manage Project'
      const isProjectTrackingMenuItem = label === 'Project Tracking'
      const isRemainTaskMenuItem = label === 'Remain Task'

      return (
        <MenuItem
          className='mp-menuitem'
          key={r.href}
          href={r.href}
          onClick={() => handleNav(r.href)}
          onMouseEnter={() => handlePrefetch(r.href)}
          onFocus={() => handlePrefetch(r.href)}
        >
          <div className='mp-item-wrap'>
            <span className='mp-title'>{r.label}</span>

            {/* 🔔 Manage Project */}
            {isManageProjectMenuItem && (
              <BellBadge count={addedCount} title={`New Project waiting setup: ${addedCount}`} />
            )}

            {/* 🔔 Project Tracking */}
            {isProjectTrackingMenuItem && (
              <BellBadge count={trackingCount} title={`Project Tracking pending: ${trackingCount}`} />
            )}

            {/* 🔔 Remain Task (ใหม่) */}
            {isRemainTaskMenuItem && (
              <BellBadge count={remainTaskCount} title={`Remain Task pending: ${remainTaskCount}`} />
            )}
          </div>
        </MenuItem>
      )
    },
    [handleNav, handlePrefetch, addedCount, trackingCount, remainTaskCount]
  )

  const isSubMenuActive = (children = []) => children.some(child => pathname.startsWith(child.href))

  return (
    <>
      {/* ✅ CSS in component */}
      <style>{`

        @keyframes bellShake {
          0% { transform: rotate(0deg) translateY(0); }
          20% { transform: rotate(14deg) translateY(-1px); }
          40% { transform: rotate(-14deg) translateY(0); }
          60% { transform: rotate(10deg) translateY(-1px); }
          80% { transform: rotate(-10deg) translateY(0); }
          100% { transform: rotate(0deg) translateY(0); }
        }

        .mp-item-wrap{
          position: relative !important;
          width: 100%;
          display: flex !important;
          align-items: center;
          padding-right: 30px;
        }

        .mp-bell-wrap{
          position: absolute !important;
          top: -7.5px !important;
          right: -0px !important;
          width: 27px;
          height: 25px;
          display: inline-flex;
          z-index: 9999 !important;
          pointer-events: none;
          animation: bellShake 0.9s infinite !important;
          transform-origin: top center;
        }

        .mp-bell{
          font-size: 35px;
          color: #ff3d00;
          text-shadow:
            -1px -1px 0 #ffffff,
            1px -1px 0 #ffffff,
            -1px  1px 0 #ffffff,
            1px  1px 0 #ffffff,
            0px -1px 0 #ffffff,
            0px  1px 0 #ffffff,
            -1px  0px 0 #ffffff,
            1px  0px 0 #ffffff;
        }

        .mp-bell-num{
          position: absolute;
          top: 10px;
          left: 37%;
          transform: translateX(-50%);
          font-size: 11px;
          font-weight: 900;
          color: #fff;
          line-height: 1;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
          animation: bellShake 0.9s infinite;
          transform-origin: center;
        }

        /* ✅ FIX: เดิม left: %; (ผิด) */
        .mp-bell-num.one-digit{
          left: 37%;
        }

        .mp-menuitem,
        .mp-menuitem *{
          overflow: visible !important;
        }
      `}</style>

      <ScrollWrapper
        style={{ fontFamily: "'Poppins', sans-serif" }}
        {...(isBreakpointReached
          ? {
              className: 'bs-full overflow-y-auto overflow-x-hidden',
              onScroll: container => scrollMenu(container, false)
            }
          : {
              options: { wheelPropagation: false, suppressScrollX: true },
              onScrollY: container => scrollMenu(container, true)
            })}
      >
        <Menu
          menuItemStyles={menuItemStyles(theme)}
          renderExpandIcon={({ open }) => <RenderExpandIcon open={open} transitionDuration={transitionDuration} />}
          renderExpandedMenuItemIcon={{ icon: <i className='ri-circle-line' /> }}
          menuSectionStyles={menuSectionStyles(theme)}
          sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}
        >
          <MenuSectionLabel label='Menu & Management' />

          {menuLoading && <div className='px-5 py-2 text-[13px] text-[#a3a3ad]'>Loading menu...</div>}

          {!menuLoading && dynamicMenus.length === 0 && (
            <div className='px-5 py-2 text-[13px] text-[#a3a3ad]'>No menu available</div>
          )}

          {dynamicMenus.map(group => {
            const open = isSubMenuActive(group.children)

            const groupLabel = String(group.label || '').trim()

            // 🔒 FIX ตายตัว: ต้องเป็น "Manage Project" เท่านั้น
            const isManageProjectSubMenu = groupLabel === 'Manage Project'

            // ✅ เพิ่ม: Project Tracking
            const isProjectTrackingSubMenu = groupLabel === 'Project Tracking'

            return (
              <SubMenu
                key={group.id}
                label={
                  <span className='flex items-center'>
                    {group.label}

                    {/* 🔔 Bell: Manage Project */}
                    {isManageProjectSubMenu && (
                      <BellBadge count={addedCount} title={`New Project waiting setup: ${addedCount}`} />
                    )}

                    {/* 🔔 Bell: Project Tracking */}
                    {isProjectTrackingSubMenu && (
                      <BellBadge count={trackingCount} title={`Project Tracking pending: ${trackingCount}`} />
                    )}
                  </span>
                }
                icon={group.iconClass ? <i className={group.iconClass} /> : undefined}
                defaultOpen={open}
                style={{ fontWeight: 800 }}
              >
                {group.children.map(renderItem)}
              </SubMenu>
            )
          })}
        </Menu>
      </ScrollWrapper>
      {/* --- Contact Admin (เดิม) --- */}
      <style>{`
        .contact-admin-btn{
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 12px;
          border-radius: 14px;
          border: 1px solid rgb(80 108 209 / 0%);
          background: #1c3669d9;
          box-shadow: 3px 2px 6px 1px #00000042;
          cursor: pointer;
          transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease, background .18s ease;
        }

        .contact-admin-btn:hover{
          transform: translateY(-1px);
          border-color: rgba(80,108,209,0.45);
          box-shadow: 3px 2px 6px 1px #00000042;
          background: linear-gradient(135deg, rgb(46 142 228), rgb(81 100 208));
        }

        .contact-admin-icon{
          width: 50px;
          height: 50px;
          border-radius: 14px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: rgba(255,255,255,0.25);
          flex: 0 0 auto;
        }

        .contact-admin-img{
          width: 40px;
          height: 40px;
          object-fit: contain;
        }

        .contact-admin-text{
          display: flex;
          flex-direction: column;
          gap: 2px;
          text-align: left;
          flex: 1 1 auto;
        }

        .contact-admin-title{
          font-weight: 800;
          font-size: 14px;
          color: #ffffff;
        }

        .contact-admin-sub{
          font-size: 12px;
          color: rgb(255 255 255 / 90%);
        }

        .contact-admin-arrow{
          font-size: 20px;
          color: rgba(255, 255, 255, 1);
        }
      `}</style>

      <div style={{ marginTop: 'auto', paddingTop: 10, paddingBottom: 8 }}>
        <div className='px-5' style={{ padding: '5px 12px' }}>
          <button
            type='button'
            className='contact-admin-btn'
            onClick={() => {
              const html = `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <title>Contact System Administrator</title>
      <style>
        :root{
          --bg1:#050b16;
          --bg2:#061733;
          --glow:#2ee7ff;
          --text:#e8f0ff;
          --muted:#a8b3d1;
        }
        *{ box-sizing:border-box; }
        html,body{ height:100%; margin:0; }
        body{
          font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, "Poppins", Arial;
          color: var(--text);
          overflow:hidden;
          background:
            radial-gradient(1200px 600px at 20% 15%, #143a7a55 0%, transparent 55%),
            radial-gradient(900px 500px at 85% 20%, #7c3aed22 0%, transparent 55%),
            radial-gradient(900px 600px at 40% 85%, #2ee7ff22 0%, transparent 55%),
            linear-gradient(135deg, var(--bg1), var(--bg2));
        }

        .grid{
          position:fixed; inset:-40px;
          background:
            linear-gradient(to right, #2ee7ff10 1px, transparent 1px),
            linear-gradient(to bottom, #2ee7ff10 1px, transparent 1px);
          background-size: 64px 64px;
          transform: perspective(900px) rotateX(58deg) translateY(12%);
          opacity:.55;
          animation: gridMove 10s linear infinite;
        }
        @keyframes gridMove{
          0%{ background-position: 0 0, 0 0; }
          100%{ background-position: 0 256px, 256px 0; }
        }

        .wrap{
          position:relative; height:100%;
          display:flex; align-items:center; justify-content:center;
          padding: 28px;
        }

        .card{
          width:min(860px, 96vw);
          border-radius: 22px;
          padding: 22px;
          background: linear-gradient(180deg, #0b1830ee, #071224cc);
          border: 1px solid #2ee7ff22;
          box-shadow: 0 18px 60px rgba(0,0,0,.55);
          overflow:hidden;
          animation: popIn .8s cubic-bezier(.2,.9,.2,1) forwards;
        }
        @keyframes popIn{
          from{ opacity:0; transform: translateY(18px) scale(.98); }
          to{ opacity:1; transform: translateY(0) scale(1); }
        }

        .topbar{
          display:flex; align-items:center; justify-content:space-between;
          gap: 14px; padding: 14px 16px;
          border-radius: 18px;
          background: linear-gradient(90deg, #0b2a55aa, #1b1b3a66);
          border: 1px solid #2ee7ff22;
        }
        .brand{ display:flex; align-items:center; gap:12px; }
        .dot{
          width:12px; height:12px; border-radius:50%;
          background: var(--glow);
          box-shadow: 0 0 18px #2ee7ff;
          animation: blink 1.6s ease-in-out infinite;
        }
        @keyframes blink{
          0%,100%{ opacity:.55; transform: scale(1); }
          50%{ opacity:1; transform: scale(1.2); }
        }
        .title{ font-weight: 900; font-size: 16px; color: #9feeff; }
        .subtitle{ margin-top:2px; font-size: 12px; color: var(--muted); }

        .content{
          display:grid;
          grid-template-columns: 1.05fr .95fr;
          gap: 18px;
          padding: 18px 6px 6px;
        }
        @media (max-width: 860px){ .content{ grid-template-columns: 1fr; } }

        .robotStage,.panel{
          border-radius: 18px;
          padding: 16px;
          border: 1px solid #2ee7ff1f;
          background: linear-gradient(180deg, #071a33aa, #06122588);
          min-height: 280px;
        }

        .robotWrap{
          height: 100%;
          display:flex; align-items:center; justify-content:center;
          animation: floaty 3.2s ease-in-out infinite;
           margin: 12px 21px !important;
        }
        @keyframes floaty{ 0%,100%{ transform: translateY(0); } 50%{ transform: translateY(-8px);} }

        .panel h1{
          margin: 4px 0 8px;
          font-size: 20px;
          font-weight: 900;
          color: #bff3ff;
        }
        .panel p{ margin:0; color: var(--muted); font-size: 13px; line-height: 1.7; }

        .nameBox{
          margin-top: 14px;
          padding: 19px;
          border-radius: 16px;
          background: #041024aa;
          border: 1px solid #2ee7ff22;
        }
        .row{
          display:flex; justify-content:space-between; gap:10px;
          padding: 8px 0;
          border-bottom: 1px dashed #2ee7ff22;
        }
        .row:last-child{ border-bottom:0; }
        .k{ color:#b8c7ee; font-size: 12px; }
        .v{ color:#eef6ff; font-weight: 800; font-size: 13px; }

        .call{ margin-top: 14px; display:flex; gap:10px; flex-wrap:wrap; }
        .btn{
          border:0; cursor:pointer;
          padding: 12px 14px;
          border-radius: 14px;
          font-weight: 900;
          background: linear-gradient(90deg, #2ee7ff, #7dd3fc);
          color:#02121f;
        }
        .btn2{ background: linear-gradient(90deg, #7c3aed, #a78bfa); color:#061225; }
      </style>
    </head>
    <body>
      <div class="grid"></div>
      <div class="wrap">
        <div class="card">
          <div class="topbar">
            <div class="brand">
              <span class="dot"></span>
              <div>
                <div class="title">Contact System Administrator</div>
                <div class="subtitle">กรุณาติดต่อผู้ดูแลระบบ (Please contact system admin)</div>
              </div>
            </div>
          </div>

          <div class="content">
            <div className="robotStage" style='margin-left: 22px; , margin-top: 25px;'>
  <div className="robotWrap" style{{ marginLeft: '60px'}}>
    <Image
      src="http://192.168.161.205/projectManagement_dev/src/assets/img/Logo61.png"
      alt="PMS Robot"
      width={350}
      height={350}
      priority
      quality={100}
      style={{
        objectFit: 'contain',
        filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.35))'

      }}
    />
  </div>
</div>


            <div class="panel">
              <h1>กรุณาติดต่อผู้ดูแลระบบ</h1>
              <p>หากต้องการความช่วยเหลือ (If you need help) กรุณาติดต่อผู้รับผิดชอบด้านระบบโดยตรง</p>

              <div class="nameBox">
                <div class="row"><div class="k">ชื่อผู้ดูแล (Admin)</div><div class="v">ชัยธวัช ทรงกรานต์</div></div>
                <div class="row"><div class="k">แผนก (Department)</div><div class="v">System</div></div>
                <div class="row"><div class="k">เบอร์โทร (Phone)</div><div class="v">083-770-3570</div></div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </body>
  </html>`

              // ✅ สำคัญ: อย่าใส่ noopener/noreferrer ใน features เพราะบาง browser จะ return null
              const w = window.open('about:blank', '_blank')
              if (!w) {
                alert('Popup ถูกบล็อก (Popup blocked). กรุณาอนุญาต pop-up สำหรับเว็บนี้')
                return
              }

              // ✅ เพิ่มความปลอดภัยแทน noopener
              w.opener = null

              // ✅ เปิด/เขียนแบบ replace กันหน้า blank
              w.document.open('text/html', 'replace')
              w.document.write(html)
              w.document.close()
            }}
          >
            <span className='contact-admin-icon'>
              <img
                src='http://192.168.161.205/javascript-version/src/assets/img/contact.png'
                alt='Contact Admin'
                className='contact-admin-img'
              />
            </span>

            <span className='contact-admin-text'>
              <span className='contact-admin-title'>Contact Admin</span>
              <span className='contact-admin-sub'>Need help? แจ้งปัญหาได้ที่นี่</span>
            </span>

            <i className='ri-arrow-right-s-line contact-admin-arrow' />
          </button>
        </div>
      </div>
    </>
  )
}

export default VerticalMenu
