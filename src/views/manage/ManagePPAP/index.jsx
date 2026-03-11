'use client'

import { useEffect, useState, React } from 'react'

import Link from 'next/link'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import Typography from '@mui/material/Typography'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'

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

const FormManagePPAP = ({ tabContentList }) => {
  const [activeTab, setActiveTab] = useState('ManagePPAP')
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
    return <PageLoading label='Loading PPAP Page ...' />
  }

  return (
    <>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant='h3' fontWeight={800}>
          Manage PPAP
        </Typography>

        <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }}>
          <i className='ri-table-alt-line text-[26px] text-primary' />
          <Breadcrumbs separator='›' aria-label='breadcrumb'>
            <Link href='' className='no-underline'>
              <Typography variant='h5' color='primary' fontWeight={600}>
                Manage
              </Typography>
            </Link>
            <Typography variant='h5' color='text.primary'>
              Manage PPAP
            </Typography>
          </Breadcrumbs>
        </Stack>
      </Box>

      {/* Tabs */}
      <Box sx={{ width: '100%', borderBottom: '0px solid transparent', mb: 2, gap: '10px' }}>
        <Tabs
          value={activeTab}
          onChange={handleChange}
          variant='scrollable'
          scrollButtons={false}
          sx={{
            '& .MuiTab-root': {
              gap: '10px',
              textTransform: 'none',
              fontSize: '1rem',
              fontWeight: 500,
              color: '#4B4B5A',
              paddingX: 5,
              paddingY: 1.5,
              borderRadius: '25px',
              minHeight: '44px',
              marginBottom: '10px',
              mr: 1
            },
            '& .Mui-selected': {
              background: '#506cd1',
              color: '#FFFFFF !important',
              gap: '10px'
            },
            '& .MuiTabs-indicator': {
              display: 'none',
              gap: '10px'
            }
          }}
        >
          <Tab
            value='ManagePPAP'
            icon={<i className='ri-pantone-line mr-2 text-[22px]' />}
            iconPosition='start'
            style={{ boxShadow: '2px 2px 4px 0px #1b1b1b40' }}
            label='Manage PPAP'
          />

          <Tab
            value='ManageModel'
            icon={<i className='ri-layout-left-line mr-2 text-[22px]' />}
            style={{ boxShadow: '2px 2px 4px 0px #1b1b1b40', marginLeft: '10px' }}
            iconPosition='start'
            label='Manage Model'
          />
          <Tab
            value='ManageCustomerEvent'
            icon={<i className='ri-calendar-event-line mr-2 text-[22px]' />}
            style={{ boxShadow: '2px 2px 4px 0px #1b1b1b40', marginLeft: '10px' }}
            iconPosition='start'
            label='Manage Customer Event'
          />
        </Tabs>
      </Box>

      {/* Content */}
      <Box sx={{ mt: 2, gap: '10px' }}>{tabContentList[activeTab]}</Box>
    </>
  )
}

export default FormManagePPAP
