'use client'

// React Imports
import { useRef, useState, useEffect, useMemo } from 'react'

// Next Imports
import { useRouter } from 'next/navigation'

// MUI Imports
import { styled, alpha, useTheme } from '@mui/material/styles'
import Badge from '@mui/material/Badge'
import Avatar from '@mui/material/Avatar'
import Popper from '@mui/material/Popper'
import Fade from '@mui/material/Fade'
import Paper from '@mui/material/Paper'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import MenuList from '@mui/material/MenuList'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import MenuItem from '@mui/material/MenuItem'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Tooltip from '@mui/material/Tooltip'
import { clearUser } from '@/utils/session' // ปรับ path ถ้าไม่ตรง
// ✅ Dot สถานะ (Online) — เขียว + glow
const BadgeContentSpan = styled('span')(({ theme }) => ({
  width: 10,
  height: 10,
  borderRadius: '50%',
  cursor: 'pointer',
  backgroundColor: theme.palette.success.main,
  boxShadow: `
    0 0 0 2px ${theme.palette.background.paper},
    0 0 10px ${alpha(theme.palette.success.main, 0.95)}
  `
}))

// ✅ Paper แบบ Glass + Soft shadow ให้เข้าธีม
const GlassPaper = styled(Paper)(({ theme }) => ({
  overflow: 'hidden',
  borderRadius: 16,
  border: `1px solid ${alpha(theme.palette.divider, 0.85)}`,
  background:
    theme.palette.mode === 'dark'
      ? alpha(theme.palette.background.paper, 0.82)
      : `linear-gradient(180deg, ${alpha('#ffffff', 0.92)}, ${alpha('#ffffff', 0.8)})`,
  backdropFilter: 'blur(10px)',
  boxShadow: `0 18px 40px ${alpha(theme.palette.common.black, 0.1)}`
}))

// ✅ Header Gradient (น้ำเงินเหมือนระบบ)
const Header = styled('div')(({ theme }) => ({
  padding: '14px 16px',
  background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.18)}, ${alpha(
    theme.palette.primary.main,
    0.06
  )})`
}))

const UserDropdown = () => {
  // States
  const [open, setOpen] = useState(false)

  // ⭐ state เก็บข้อมูล user
  const [user, setUser] = useState(null)

  // Refs
  const anchorRef = useRef(null)

  // Hooks
  const router = useRouter()
  const theme = useTheme()

  // ⭐ ดึง user จาก localStorage ตอน component mount
  useEffect(() => {
    if (typeof window === 'undefined') return
    const raw = localStorage.getItem('userInfo')

    if (!raw) return

    try {
      const parsed = JSON.parse(raw)

      setUser(parsed)
    } catch (err) {
      console.error('Cannot parse userInfo:', err)
    }
  }, [])

  const photoUrl = useMemo(() => {
    const emp = user?.employeeID ? String(user.employeeID).trim() : ''

    if (!emp) return ''

    return `https://intranet.tbkk.co.th/employee_photos/${emp}.jpg`
  }, [user])

  const handleDropdownOpen = () => setOpen(prev => !prev)

  const handleDropdownClose = (event, url) => {
    if (url) router.push(url)
    if (anchorRef.current && anchorRef.current.contains(event?.target)) return
    setOpen(false)
  }

  const handleLogout = () => {
    // 🔥 เคลียร์ข้อมูลทันที
    localStorage.removeItem('userInfo')
    localStorage.removeItem('token') // ถ้ามี
    sessionStorage.clear() // เคลียร์ sessionStorage ด้วย

    // 🔥 เคลียร์ user ด้วยฟังก์ชันจาก session.js
    clearUser()

    // 🔥 เด้งกลับ login ทันที (ไม่เก็บ history)
    router.replace('/login')
  }

  return (
    <>
      {/* ✅ “แทบด้านขวาบน” โชว์สีเฉพาะส่วนนี้ */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 1,
          py: 0.5,
          borderRadius: 999,
          bgcolor: alpha(theme.palette.primary.main, 0.06),
          border: `1px solid ${alpha(theme.palette.primary.main, 0.14)}`
        }}
      >
        <Tooltip title='Account (บัญชีผู้ใช้)'>
          <Badge
            ref={anchorRef}
            overlap='circular'
            badgeContent={<BadgeContentSpan onClick={handleDropdownOpen} />}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          >
            <Avatar
              alt={user?.displayName || 'User'}
              src={photoUrl}
              onClick={handleDropdownOpen}
              sx={{
                width: 42,
                height: 42,
                cursor: 'pointer',
                border: '6px solid',
                borderColor: theme.palette.primary.main,
                boxShadow: `0 0 0 3px ${alpha(theme.palette.primary.main, 0.16)}`
              }}
            />
          </Badge>
        </Tooltip>
      </Box>

      <Popper
        open={open}
        transition
        disablePortal
        placement='bottom-end'
        anchorEl={anchorRef.current}
        modifiers={[{ name: 'offset', options: { offset: [0, 12] } }]}
        className='min-is-[280px] z-[1300]'
      >
        {({ TransitionProps, placement }) => (
          <Fade {...TransitionProps} style={{ transformOrigin: placement === 'bottom-end' ? 'right top' : 'left top' }}>
            <GlassPaper>
              <ClickAwayListener onClickAway={e => handleDropdownClose(e)}>
                <MenuList sx={{ p: 0 }}>
                  {/* ===== Header ===== */}
                  <Header>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar
                        alt={user?.displayName || 'User'}
                        src={photoUrl}
                        sx={{
                          width: 42,
                          height: 42,
                          border: `2px solid ${alpha(theme.palette.primary.main, 0.2)}`
                        }}
                      />

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          sx={{
                            fontWeight: 800,
                            fontSize: 14,
                            lineHeight: 1.2,
                            color: 'text.primary',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {user?.displayName || 'Guest User'}
                        </Typography>

                        <Typography
                          variant='caption'
                          sx={{
                            display: 'block',
                            color: 'text.secondary',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {user?.username ? `${user.username} (${user.employeeID})` : 'Not assigned'}
                        </Typography>
                      </Box>

                      <Chip
                        size='small'
                        label='Online'
                        sx={{
                          height: 22,
                          borderRadius: 999,
                          fontWeight: 800,
                          bgcolor: alpha(theme.palette.success.main, 0.12),
                          border: `1px solid ${alpha(theme.palette.success.main, 0.22)}`
                        }}
                      />
                    </Box>
                  </Header>

                  <Divider />

                  {/* ===== Quick actions ===== */}
                  {/* <Box sx={{ p: 1 }}>
                    <MenuItem
                      onClick={e => handleDropdownClose(e, '/profile')}
                      sx={{
                        borderRadius: 2,
                        py: 1,
                        gap: 1.2,
                        '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.08) }
                      }}
                    >
                      <i className='ri-user-3-line' style={{ fontSize: 18 }} />
                      <Typography sx={{ fontSize: 13.5, fontWeight: 800 }}>Profile</Typography>
                      <Box sx={{ flex: 1 }} />
                      <i className='ri-arrow-right-s-line' style={{ opacity: 0.65 }} />
                    </MenuItem>

                    <MenuItem
                      onClick={e => handleDropdownClose(e, '/settings')}
                      sx={{
                        borderRadius: 2,
                        py: 1,
                        gap: 1.2,
                        '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.08) }
                      }}
                    >
                      <i className='ri-settings-3-line' style={{ fontSize: 18 }} />
                      <Typography sx={{ fontSize: 13.5, fontWeight: 800 }}>Settings</Typography>
                      <Box sx={{ flex: 1 }} />
                      <i className='ri-arrow-right-s-line' style={{ opacity: 0.65 }} />
                    </MenuItem>
                  </Box> */}

                  <Divider />

                  {/* ===== Logout ===== */}
                  <Box sx={{ p: 1.2 }}>
                    <Button
                      fullWidth
                      variant='contained'
                      color='error'
                      size='small'
                      endIcon={<i className='ri-logout-box-r-line' />}
                      onClick={handleLogout}
                      sx={{
                        borderRadius: 2,
                        py: 3,
                        textTransform: 'none',
                        fontWeight: 700,
                        boxShadow: 'none',
                        '&:hover': { boxShadow: 'none' },
                        '& .MuiButton-endIcon': { marginInlineStart: 1.5 }
                      }}
                    >
                      Logout
                    </Button>
                  </Box>
                </MenuList>
              </ClickAwayListener>
            </GlassPaper>
          </Fade>
        )}
      </Popper>
    </>
  )
}

export default UserDropdown
