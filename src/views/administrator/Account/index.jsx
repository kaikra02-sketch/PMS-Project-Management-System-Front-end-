'use client'

import { useMemo, useState, React } from 'react'

import Grid from '@mui/material/Grid'
import Tab from '@mui/material/Tab'
import TabContext from '@mui/lab/TabContext'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'

const FormAccount = () => {
  const [activeTab, setActiveTab] = useState('list')

  // ✅ memo map เพื่อไม่สร้าง object ใหม่ทุก render
  const tabContentList = useMemo(
    () => ({
      // list: <TabAccountList />,
      // create: <TabAccountCreate />
    }),
    []
  )

  return (
    <TabContext value={activeTab}>
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <TabList onChange={(_, v) => setActiveTab(v)} variant='scrollable' scrollButtons='auto'>
            <Tab label='Account List' value='list' />
            <Tab label='Create Account' value='create' />
          </TabList>
        </Grid>

        <Grid item xs={12}>
          <TabPanel value={activeTab} className='p-0'>
            {tabContentList[activeTab]}
          </TabPanel>
        </Grid>
      </Grid>
    </TabContext>
  )
}

export default FormAccount
