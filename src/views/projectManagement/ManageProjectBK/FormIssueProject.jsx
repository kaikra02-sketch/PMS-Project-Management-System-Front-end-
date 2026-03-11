'use client'
import { useEffect, useState } from 'react'

import Link from 'next/link'

import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import {
  Button,
  Card,
  CardContent,
  Grid,
  Stepper,
  Step,
  StepLabel,
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select
} from '@mui/material'

import { getUser } from '@/utils/session'

const steps = ['Issue Project', 'Master Plan', 'APQP', 'PPAP']
const user = getUser()

const FormIssueProject = () => {
  useEffect(() => {}, [])
  const [activeStep, setActiveStep] = useState(0)
  const [selDateSopDate, setSelDateSopDate] = useState('')
  const [selDateKickOff, setSelDateKickOff] = useState('')
  const [inpProjectCode, setInpProjectCode] = useState('')
  const [inpModel, setInpModel] = useState('')
  const [inpPartNo, setInpPartNo] = useState('')
  const [inpPartName, setInpPartName] = useState('')
  const [inpPos, setInpPos] = useState('')
  const [inpCustomerCode, setInpCustomerCode] = useState('')
  const [selEventSop, setSelEventSop] = useState('')
  const [selEventPP, setSelEventPP] = useState('')
  const [selEvent2PP, setSelEvent2PP] = useState('')
  const [selEvent1PP, setSelEvent1PP] = useState('')
  const [selEventKKEN2, setSelEventKKEN2] = useState('')
  const [selEventKKEN1, setSelEventKKEN1] = useState('')

  const isLastStep = activeStep === steps.length - 1

  const handleNext = () => {
    if (isLastStep) {
      // console.log('Submit Issue Project form')
    } else {
      setActiveStep(prev => prev + 1)
    }
  }

  const handleBack = () => {
    setActiveStep(prev => (prev > 0 ? prev - 1 : prev))
  }

  const [template, setTemplate] = useState('')

  const renderStepContent = step => {
    switch (step) {
      case 0:
        return (
          <Box
            sx={{
              maxWidth: 1400,
              mx: 'auto',
              mt: 3,
              px: 2
            }}
          >
            <Grid container spacing={4}>
              <Grid item xs={12} md={3}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                  <Box
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: '#8d69ea22',
                      border: '2px solid #8d69ea',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 18,
                      fontWeight: 'bold',
                      color: '#8d69ea'
                    }}
                  >
                    1
                  </Box>

                  <Typography variant='h5' sx={{ fontWeight: 800, color: '#7d4ff0ff' }}>
                    First Step
                  </Typography>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <FormControl fullWidth size='small' sx={{ mb: 2 }}>
                    <InputLabel sx={{ fontSize: 14 }}>
                      <span style={{ color: 'red' }}>* </span>Select Template Name
                    </InputLabel>
                    <Select
                      label='Select Template Name'
                      value={template}
                      onChange={e => setTemplate(e.target.value)}
                      sx={{
                        borderRadius: 1,
                        '& .MuiSelect-select': { py: 2, fontSize: 15, display: 'flex', alignItems: 'center' }
                      }}
                    >
                      <MenuItem value='Toyota Template'>Toyota Template</MenuItem>
                      <MenuItem value='Honda Template'>Honda Template</MenuItem>
                      <MenuItem value='Nissan Template'>Nissan Template</MenuItem>
                    </Select>
                  </FormControl>
                </Box>
              </Grid>
              {template && (
                <Grid item xs={12} md={12}>
                  <Grid container spacing={4} style={{ borderTop: '1px dotted #c2c2c275' }}>
                    <Grid item xs={12} md={6}>
                      <Box
                        sx={{
                          borderRight: { md: '0px solid #E0E6EE' },
                          pr: { md: 2 }
                        }}
                      >
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            mb: 3
                          }}
                        >
                          <i className='ri-file-text-line' style={{ fontSize: 28, color: '#8d69ea' }} />
                          <Typography variant='h5' sx={{ fontWeight: 800, color: '#7d4ff0ff' }}>
                            Project Detail
                          </Typography>
                        </Box>
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={6}>
                            <TextField
                              fullWidth
                              size='small'
                              type='date'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>APQP Kick Off Date
                                </span>
                              }
                              value={selDateKickOff}
                              onChange={e => setSelDateKickOff(e.target.value)}
                              InputLabelProps={{
                                shrink: true
                              }}
                              sx={{
                                '& .MuiInputBase-input': { py: 2.6, fontSize: 15 },
                                borderRadius: 1
                              }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <TextField
                              fullWidth
                              size='small'
                              type='date'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Planned SOP Date
                                </span>
                              }
                              value={selDateSopDate}
                              onChange={e => setSelDateSopDate(e.target.value)}
                              InputLabelProps={{
                                shrink: true
                              }}
                              sx={{
                                '& .MuiInputBase-input': { py: 2.6, fontSize: 15 },
                                borderRadius: 1
                              }}
                            />
                          </Grid>
                        </Grid>
                        <Box sx={{ mt: 4 }}>
                          <Grid item xs={12} sm={12}>
                            <TextField
                              style={{ borderRadius: 25 }}
                              fullWidth
                              size='small'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Project Code
                                </span>
                              }
                              value={inpProjectCode}
                              onChange={e => setInpProjectCode(e.target.value)}
                              sx={{ '& .MuiInputBase-input': { py: 2.6, fontSize: 15 }, borderRadius: 1 }}
                            />
                          </Grid>
                        </Box>
                        <Box sx={{ mt: 4 }}>
                          <Grid item xs={12} sm={12}>
                            <TextField
                              style={{ borderRadius: 25 }}
                              fullWidth
                              size='small'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Model Project
                                </span>
                              }
                              value={inpModel}
                              onChange={e => setInpModel(e.target.value)}
                              sx={{ '& .MuiInputBase-input': { py: 2.6, fontSize: 15 }, borderRadius: 1 }}
                            />
                          </Grid>
                        </Box>
                        <Box sx={{ mt: 4 }}>
                          <Grid item xs={12} sm={12}>
                            <TextField
                              style={{ borderRadius: 25 }}
                              fullWidth
                              size='small'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Part No.
                                </span>
                              }
                              value={inpPartNo}
                              onChange={e => setInpPartNo(e.target.value)}
                              sx={{ '& .MuiInputBase-input': { py: 2.6, fontSize: 15 }, borderRadius: 1 }}
                            />
                          </Grid>
                        </Box>
                        <Box sx={{ mt: 4 }}>
                          <Grid item xs={12} sm={12}>
                            <TextField
                              style={{ borderRadius: 25 }}
                              fullWidth
                              size='small'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Part Name
                                </span>
                              }
                              value={inpPartName}
                              onChange={e => setInpPartName(e.target.value)}
                              sx={{ '& .MuiInputBase-input': { py: 2.6, fontSize: 15 }, borderRadius: 1 }}
                            />
                          </Grid>
                        </Box>
                        <Box sx={{ mt: 4 }}>
                          <Grid item xs={12} sm={12}>
                            <TextField
                              style={{ borderRadius: 25 }}
                              fullWidth
                              size='small'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>POS
                                </span>
                              }
                              value={inpPos}
                              onChange={e => setInpPos(e.target.value)}
                              sx={{ '& .MuiInputBase-input': { py: 2.6, fontSize: 15 }, borderRadius: 1 }}
                            />
                          </Grid>
                        </Box>
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ pl: { md: 2 } }}>
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            mb: 3
                          }}
                        >
                          <i className='ri-calendar-line' style={{ fontSize: 28, color: '#8d69ea' }} />
                          <Typography variant='h5' sx={{ fontWeight: 800, color: '#7d4ff0ff' }}>
                            Master Plan Customer
                          </Typography>
                        </Box>
                        <Box sx={{ mt: 4 }}>
                          <Grid item xs={12} sm={12}>
                            <TextField
                              style={{ borderRadius: 25 }}
                              fullWidth
                              size='small'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Customer Name
                                </span>
                              }
                              value={inpCustomerCode}
                              onChange={e => setInpCustomerCode(e.target.value)}
                              sx={{ '& .MuiInputBase-input': { py: 2.6, fontSize: 15 }, borderRadius: 1 }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={12} sx={{ mt: 4 }}>
                            <TextField
                              fullWidth
                              size='small'
                              type='date'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Event K-KEN # 1
                                </span>
                              }
                              value={selEventKKEN1}
                              onChange={e => setSelEventKKEN1(e.target.value)}
                              InputLabelProps={{
                                shrink: true
                              }}
                              sx={{
                                '& .MuiInputBase-input': { py: 2.6, fontSize: 15 },
                                borderRadius: 1
                              }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={12} sx={{ mt: 4 }}>
                            <TextField
                              fullWidth
                              size='small'
                              type='date'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Event K-KEN # 2
                                </span>
                              }
                              value={selEventKKEN2}
                              onChange={e => setSelEventKKEN2(e.target.value)}
                              InputLabelProps={{
                                shrink: true
                              }}
                              sx={{
                                '& .MuiInputBase-input': { py: 2.6, fontSize: 15 },
                                borderRadius: 1
                              }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={12} sx={{ mt: 4 }}>
                            <TextField
                              fullWidth
                              size='small'
                              type='date'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Event 1PP
                                </span>
                              }
                              value={selEvent1PP}
                              onChange={e => setSelEvent1PP(e.target.value)}
                              InputLabelProps={{
                                shrink: true
                              }}
                              sx={{
                                '& .MuiInputBase-input': { py: 2.6, fontSize: 15 },
                                borderRadius: 1
                              }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={12} sx={{ mt: 4 }}>
                            <TextField
                              fullWidth
                              size='small'
                              type='date'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Event 2PP
                                </span>
                              }
                              value={selEvent2PP}
                              onChange={e => setSelEvent2PP(e.target.value)}
                              InputLabelProps={{
                                shrink: true
                              }}
                              sx={{
                                '& .MuiInputBase-input': { py: 2.6, fontSize: 15 },
                                borderRadius: 1
                              }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={12} sx={{ mt: 4 }}>
                            <TextField
                              fullWidth
                              size='small'
                              type='date'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Event PP
                                </span>
                              }
                              value={selEventPP}
                              onChange={e => setSelEventPP(e.target.value)}
                              InputLabelProps={{
                                shrink: true
                              }}
                              sx={{
                                '& .MuiInputBase-input': { py: 2.6, fontSize: 15 },
                                borderRadius: 1
                              }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={12} sx={{ mt: 4 }}>
                            <TextField
                              fullWidth
                              size='small'
                              type='date'
                              label={
                                <span>
                                  <span style={{ color: 'red' }}>* </span>Event SOP
                                </span>
                              }
                              value={selEventSop}
                              onChange={e => setSelEventSop(e.target.value)}
                              InputLabelProps={{
                                shrink: true
                              }}
                              sx={{
                                '& .MuiInputBase-input': { py: 2.6, fontSize: 15 },
                                borderRadius: 1
                              }}
                            />
                          </Grid>
                        </Box>
                      </Box>
                    </Grid>
                  </Grid>
                </Grid>
              )}
            </Grid>
          </Box>
        )
      case 1:
        return <Grid container spacing={5}></Grid>
      case 2:
        return <Grid container spacing={5}></Grid>
      case 3:
        return <Grid container spacing={5}></Grid>
      default:
        return null
    }
  }

  return (
    <>
      {/* HEADER */}
      <Box sx={{ mb: 4 }}>
        <Typography variant='h3' fontWeight={800}>
          Issue Project Model
        </Typography>
        <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }}>
          <i className='ri-checkbox-multiple-line text-[26px] text-primary' />
          <Breadcrumbs separator='›' aria-label='breadcrumb'>
            <Link href='' className='no-underline'>
              <Typography variant='h5' component='span' color='primary' fontWeight={600}>
                Project Management
              </Typography>
            </Link>
            <Typography variant='h5' component='span' color='text.primary'>
              Issue Project Model
            </Typography>
          </Breadcrumbs>
        </Stack>
      </Box>
      <Box>
        <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 4 }}>
          {steps.map(label => (
            <Step key={label}>
              <StepLabel>
                <div className='step-label'>
                  <div>
                    <Typography className='step-title' variant='body1' style={{ fontWeight: '700', fontSize: '18px' }}>
                      {label}
                    </Typography>
                    <Typography className='step-subtitle' variant='body2'>
                      {label === 'Issue Project' && 'Fill new project & event customer information.'}
                      {label === 'Master Plan' && 'Manage Master Plan ( TBKK )'}
                      {label === 'APQP' && 'Manage APQP'}
                      {label === 'PPAP' && 'Manage PPAP'}
                    </Typography>
                  </div>
                </div>
              </StepLabel>
            </Step>
          ))}
        </Stepper>
        <Card variant='outlined'>
          <CardContent>
            {renderStepContent(activeStep)}

            <Grid container sx={{ mt: 4 }} justifyContent='space-between'>
              <Grid item>
                <Button variant='outlined' color='secondary' onClick={handleBack} disabled={activeStep === 0}>
                  ← Back
                </Button>
              </Grid>
              <Grid item>
                <Button variant='contained' color='primary' onClick={handleNext}>
                  {isLastStep ? 'Submit ✓' : 'Next →'}
                </Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Box>
    </>
  )
}

export default FormIssueProject
