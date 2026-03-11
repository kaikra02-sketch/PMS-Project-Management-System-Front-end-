'use client'

// React Imports
import { useState , React} from 'react'

// MUI Imports
import Grid from '@mui/material/Grid'
import Tab from '@mui/material/Tab'
import TabContext from '@mui/lab/TabContext'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'

const FormManageProject = ({ tabContentList }) => {
  return (
    <TabContext>
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <TabPanel className='p-0'>{tabContentList[activeTab]}</TabPanel>
        </Grid>
      </Grid>
    </TabContext>
  )
}

export default FormManageProject
