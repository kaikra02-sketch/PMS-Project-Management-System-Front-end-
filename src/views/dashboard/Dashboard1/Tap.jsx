'use client'

import { useEffect, useState, React } from 'react'

import dynamic from 'next/dynamic'
import Link from 'next/link'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import Typography from '@mui/material/Typography'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'

const Dashboard1 = dynamic(() => import('@/views/dashboard/Dashboard1/Dashboard1'), { ssr: false })
const Dashboard2 = dynamic(() => import('@/views/dashboard/Dashboard2/Dashboard2'), { ssr: false })

/* =========================
   Loading Component
   ========================= */
const PageLoading = ({ label = 'Loading Dashboard Page ...' }) => {
  return (
    <Box sx={{ p: 2, opacity: 0.85 }}>
      <Typography sx={{ mb: 1.5 }}>{label}</Typography>

      <Box
        sx={{
          width: '100%',
          height: '3px',
          backgroundColor: '#e0e0e0',
          borderRadius: 2,
          overflow: 'hidden'
        }}
      >
        <Box
          sx={{
            width: '40%',
            height: '100%',
            backgroundColor: '#1976d2',
            animation: 'loading-bar 1.2s ease-in-out infinite'
          }}
        />
      </Box>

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
    </Box>
  )
}

const FormManagePPAP = () => {
  const [activeTab, setActiveTab] = useState('Dashboard1')
  const [pageLoading, setPageLoading] = useState(true)

  const handleChange = (_event, newValue) => {
    setActiveTab(newValue)
  }

  // ✅ โหลด 1 วิ ก่อนโชว์หน้า
  useEffect(() => {
    const t = setTimeout(() => setPageLoading(false), 1000)

    return () => clearTimeout(t)
  }, [])

  // 🔒 ซ่อน UI ทั้งหมดไว้ก่อน 1 วิ
  if (pageLoading) {
    return <PageLoading label='Loading Dashboard page ...' />
  }

  // ✅ Tab content map (ต้องอยู่หลัง pageLoading เพื่อไม่ render dashboard เร็วเกิน)
  const tabContentMap = {
    Dashboard1: <Dashboard1 />,
    Dashboard2: <Dashboard2 />
  }
  return (
    <>
      {/* ---------- Header ---------- */}
      <Box sx={{ mb: 4 }}>
        <Stack direction='row' alignItems='center' sx={{ width: '100%', position: 'relative' }}>
          {/* ===== Left : Title ===== */}
          <Box>
            <Typography variant='h3' fontWeight={800}>
              Dashboard
            </Typography>

            <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }}>
              <i className='ri-home-smile-line text-[26px] text-primary' />
              <Breadcrumbs separator='›'>
                <Link href='' className='no-underline'>
                  <Typography variant='h5' color='primary' fontWeight={600}>
                    Home
                  </Typography>
                </Link>
                <Typography variant='h5' color='text.primary'>
                  Dashboard
                </Typography>
              </Breadcrumbs>
            </Stack>
          </Box>
          {/* ===== Center : Tabs ===== */}
          <Box
            sx={{
              position: 'absolute',
              right: '0%',
              transform: 'translateX(0%)'
            }}
          >
            <Tabs
              value={activeTab}
              onChange={handleChange}
              variant='scrollable'
              scrollButtons={false}
              sx={{
                '& .MuiTab-root': {
                  textTransform: 'none',
                  fontSize: '1rem',
                  fontWeight: 500,
                  px: 5,
                  py: 1.5,
                  borderRadius: '25px',
                  minHeight: '44px',
                  mr: 1,
                  marginTop: '10px'
                },
                '& .Mui-selected': {
                  background: '#506cd1',
                  color: '#FFFFFF !important'
                },
                '& .MuiTabs-indicator': { display: 'none' }
              }}
            >
              <Tab
                value='Dashboard1'
                label='Dashboard Detail'
                icon={<i className='ri-dashboard-line mr-2 text-[22px]' />}
                iconPosition='start'
              />
              <Tab
                value='Dashboard2'
                label='Dashboard All'
                icon={<i className='ri-dashboard-fill mr-2 text-[22px]' />}
                iconPosition='start'
              />
            </Tabs>
          </Box>
        </Stack>
      </Box>

      <Box sx={{ mt: 2 }}>{tabContentMap[activeTab]}</Box>
    </>
  )
}

export default FormManagePPAP
