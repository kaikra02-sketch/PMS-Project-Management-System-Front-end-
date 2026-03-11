'use client'

import { useState, useEffect, React } from 'react'

import Link from 'next/link'

// MUI & Lab
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import Typography from '@mui/material/Typography'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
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

const FormMenuGroup = ({ tabContentList }) => {
  const [activeTab, setActiveTab] = useState('ManageMenuGroup')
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

  // 🔒 ซ่อน UI ทั้งหมดไว้ก่อน
  if (pageLoading) {
    return <PageLoading label='Loading Menu Page ...' />
  }

  // ✅ ครบ 1 วิ ค่อยโชว์ของจริง
  return (
    <>
      <Box sx={{ mb: 4 }}>
        <Typography variant='h3' fontWeight={800}>
          Manage Menu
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
              Manage Menu
            </Typography>
          </Breadcrumbs>
        </Stack>
      </Box>

      <TabContext value={activeTab}>
        <Grid item xs={12} style={{ marginBottom: '15px' }}>
          <TabList onChange={handleChange} variant='scrollable' aria-label='menu tabs'>
            <Tab
              label='Manage Menu Group'
              icon={<i className='ri-function-line' />}
              iconPosition='start'
              value='ManageMenuGroup'
            />
            <Tab
              label='Manage Menu Detail'
              icon={<i className='ri-notification-3-line' />}
              iconPosition='start'
              value='ManageMenu'
            />
          </TabList>
        </Grid>

        <Box sx={{ mt: 1 }}>{tabContentList[activeTab]}</Box>
      </TabContext>
    </>
  )
}

export default FormMenuGroup
