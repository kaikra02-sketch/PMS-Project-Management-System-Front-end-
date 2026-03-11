// Backup of src/components/layout/vertical/BackUp.jsx

// This file was moved to archive/unused on user request.
// Path: src/components/layout/vertical/BackUp.jsx

// Original content preserved for safety. Restore by moving back to the original path.

'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTheme } from '@mui/material/styles'
import PerfectScrollbar from 'react-perfect-scrollbar'
import { Menu, SubMenu, MenuItem } from '@menu/vertical-menu'
import useVerticalNav from '@menu/hooks/useVerticalNav'
import StyledVerticalNavExpandIcon from '@menu/styles/vertical/StyledVerticalNavExpandIcon'
import menuItemStyles from '@core/styles/vertical/menuItemStyles'
import menuSectionStyles from '@core/styles/vertical/menuSectionStyles'
import { useRouter, usePathname } from 'next/navigation'
import { getUser } from '@/utils/session'
const user = getUser()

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
const BadgeOne = () => (
  <span
    className='ml-2 inline-flex items-center justify-center
      rounded-full bg-[#ff4d4f] text-white
      text-[13px] leading-none min-w-[23px] h-[26px] px-[11px]
      animate-pulse'
  >
    1
  </span>
)
const VerticalMenu = ({ scrollMenu }) => {
  const theme = useTheme()
  const { isBreakpointReached, transitionDuration } = useVerticalNav()
  const ScrollWrapper = isBreakpointReached ? 'div' : PerfectScrollbar
  const router = useRouter()
  const pathname = usePathname()
  const MENU_API = 'http://192.168.161.79:5010/apiTrackingSystem/menu/GetUserMenu'
  const [menuData, setMenuData] = useState([])
  const [menuLoading, setMenuLoading] = useState(false)
  useEffect(() => {
    if (!user?.spg_id) return
    const controller = new AbortController()
    const fetchUserMenu = async () => {
      setMenuLoading(true)
      try {
        const res = await fetch(`${MENU_API}?su_id=${getUser()?.su_id}`, {
          signal: controller.signal
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()

        setMenuData(Array.isArray(data) ? data : [])
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('GetUserMenu error =>', err)
        }
      } finally {
        setMenuLoading(false)
      }
    }
    fetchUserMenu()
    return () => controller.abort()
  }, [user?.spg_id])
  const routes = useMemo(
    () => ({
      home: [{ href: '/', label: 'Dashboard' }],

      administrator: [
        { href: '/administrator/Account', label: 'Manage Account' },
        { href: '/administrator/Department', label: 'Manage Department' },
        { href: '/administrator/PermissionGroup', label: 'Manage Permission' },
        { href: '/administrator/MenuGroup', label: 'Manage Menu' },
        { href: '/administrator/WorkFlow', label: 'Manage Workflow' }
      ],

      projectManagement: [
        { href: '/projectManagement_dev/IssueProject', label: 'Issue Project Model' },
        { href: '/projectManagement_dev/ManageProject', label: 'Manage Project', badge: true },
        { href: '/projectManagement_dev/ProjectTracking', label: 'Project Tracking', badge: true }
      ],

      manage: [
        { href: '/manage/ManageMasterPlan', label: 'Manage Master Plan' },
        { href: '/manage/ManagePPAP', label: 'Manage PPAP' }
      ],

      taskControl: [{ href: '/taskControl/RemainTask', label: 'Remain Task', badge: true }]
    }),
    []
  )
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
      // Directly push to make navigation immediate (avoid deferred update)
      router.push(href)
    },
    [router, pathname]
  )
  useEffect(() => {
    const list = [
      '/administrator/Accountt',
      '/administrator/Departmentt',
      '/administrator/WorkFlow',
      '/manage/ManageMasterPlan',
      '/manage/ManagePPAP'
    ].filter(Boolean)

    const PREFETCH_LIMIT = 20
    if (list.length === 0 || list.length > PREFETCH_LIMIT) return

    let canceled = false
    const schedule = cb => {
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        const id = window.requestIdleCallback(cb, { timeout: 1500 })
        return () => window.cancelIdleCallback(id)
      }
      const id = setTimeout(cb, 700)
      return () => clearTimeout(id)
    }

    const cancel = schedule(() => {
      if (canceled) return
      list.forEach(href => router.prefetch(href))
    })

    return () => {
      canceled = true
      cancel && cancel()
    }
  }, [router])
  const renderItem = r => (
    <MenuItem
      key={r.href}
      href={r.href}
      onMouseEnter={() => handlePrefetch(r.href)}
      onFocus={() => handlePrefetch(r.href)}
    >
      {r.badge ? (
        <span className='flex items-center justify-between w-full'>
          <span>{r.label}</span>
          <BadgeOne />
        </span>
      ) : (
        r.label
      )}
    </MenuItem>
  )

  return (
    <ScrollWrapper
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

        <SubMenu label='Home' icon={<i className='ri-home-smile-line' />} style={{ fontWeight: 600 }}>
          {routes.home.map(renderItem)}
        </SubMenu>

        <SubMenu label='Administrator' icon={<i className='ri-admin-line' />} style={{ fontWeight: 600 }}>
          {routes.administrator.map(renderItem)}
        </SubMenu>

        <SubMenu
          label='Project Management'
          icon={<i className='ri-checkbox-multiple-line' />}
          style={{ fontWeight: 600 }}
        >
          {routes.projectManagement.map(renderItem)}
        </SubMenu>

        <SubMenu label='Manage' icon={<i className='ri-table-alt-line' />} style={{ fontWeight: 600 }}>
          {routes.manage.map(renderItem)}
        </SubMenu>

        <SubMenu label='Task Control' icon={<i className='ri-bill-line' />} style={{ fontWeight: 600 }}>
          {routes.taskControl.map(renderItem)}
        </SubMenu>

        <div style={{ marginTop: 'auto', paddingTop: 10, paddingBottom: 8 }}>
          <MenuSectionLabel label='Contact Admin' />
        </div>
      </Menu>
    </ScrollWrapper>
  )
}
export default VerticalMenu
