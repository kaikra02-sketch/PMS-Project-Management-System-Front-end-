'use client'

import { useState, useEffect , React } from 'react'

import Link from 'next/link'

// MUI & Lab
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import Typography from '@mui/material/Typography'
import TabContext from '@mui/lab/TabContext'

/* =========================
   Loading Component
   ========================= */
const PageLoading = ({ label = 'Loading ...' }) => {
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

const FormWorkFlow = ({ tabContentList }) => {
  const [activeTab, setActiveTab] = useState('WorkFlowGroup')
  const [pageLoading, setPageLoading] = useState(true)

  const handleChange = (event, newValue) => {
    setActiveTab(newValue)
  }

  // ✅ โหลด 1 วิ ก่อนโชว์หน้า
  useEffect(() => {
    const t = setTimeout(() => {
      setPageLoading(false)
    }, 1000) // ⏱ 1 วิ

    return () => clearTimeout(t)
  }, [])

  // 🔒 ซ่อน UI ทั้งหมดไว้ก่อน 1 วิ
  if (pageLoading) {
    return <PageLoading label='Loading Workflow Page ...' />
  }

  return (
    <>
      <Box sx={{ mb: 4 }}>
        <Typography variant='h3' fontWeight={800}>
          Manage Workflow
        </Typography>
        <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }}>
          <i className='ri-admin-line text-[26px] text-primary' />
          <Breadcrumbs separator='›' aria-label='breadcrumb'>
            <Link href='' className='no-underline'>
              <Typography variant='h5' component='span' color='primary' fontWeight={600}>
                Administrator
              </Typography>
            </Link>
            <Typography variant='h5' component='span' color='text.primary'>
              Manage Workflow
            </Typography>
          </Breadcrumbs>
        </Stack>
      </Box>

      <TabContext value={activeTab}>
        {/*
        <Grid item xs={12} style={{ marginBottom: '15px' }}>
          <TabList onChange={handleChange} variant='scrollable' aria-label='menu tabs'>
            <Tab
              label='Manage Workflow Group'
              icon={<i className='ri-function-line' />}
              iconPosition='start'
              value='WorkFlowGroup'
            />
            <Tab
              label='Manage Workflow Detail'
              icon={<i className='ri-notification-3-line' />}
              iconPosition='start'
              value='WorkFlowDetail'
            />
          </TabList>
        </Grid>
        */}

        {/* ตรงนี้แสดง component ตาม tab ที่เลือก */}
        <Box sx={{ mt: 1 }}>{tabContentList[activeTab]}</Box>
      </TabContext>
    </>
  )
}

export default FormWorkFlow
