'use client'

import { useState, React } from 'react'

import Grid from '@mui/material/Grid'
import Tab from '@mui/material/Tab'
import TabContext from '@mui/lab/TabContext'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'

import PropTypes from 'prop-types'

const FormDepartment = ({ tabContentList }) => {
  const [activeTab, setActiveTab] = useState('account')

  const handleChange = (event, value) => {
    setActiveTab(value)
  }

  return (
    <TabContext value={activeTab}>
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <TabList onChange={handleChange} variant='scrollable'>
            <Tab label='Account' icon={<i className='ri-user-3-line' />} iconPosition='start' value='account' />
            <Tab
              label='Notifications'
              icon={<i className='ri-notification-3-line' />}
              iconPosition='start'
              value='notifications'
            />
            <Tab label='Connections' icon={<i className='ri-link' />} iconPosition='start' value='connections' />
          </TabList>
        </Grid>

        <Grid item xs={12}>
          <TabPanel value={activeTab} className='p-0'>
            {tabContentList?.[activeTab]}
          </TabPanel>
        </Grid>
      </Grid>
    </TabContext>
  )
}

FormDepartment.propTypes = {
  tabContentList: PropTypes.objectOf(PropTypes.node).isRequired
}

export default FormDepartment
