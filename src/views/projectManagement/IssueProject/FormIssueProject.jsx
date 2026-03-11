'use client'
import { useEffect, useState, useRef, React } from 'react'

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
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Divider,
  Paper,
  Chip,
  Alert,
  Tooltip
} from '@mui/material'

import dayjs from 'dayjs'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import Autocomplete from '@mui/material/Autocomplete'
import CircularProgress from '@mui/material/CircularProgress'
import Swal from 'sweetalert2'
import axios from 'axios'

import { getUser } from '@/utils/session'

const user = getUser()

const FormIssueProject = () => {
  // =========================
  // ✅ Swal style
  // =========================
  const injectSwalStyle = () => {
    const styleId = 'swal-global-style'
    if (document.getElementById(styleId)) return

    const styleTag = document.createElement('style')
    styleTag.id = styleId
    styleTag.innerHTML = `
      .swal2-container {
        z-index: 999999 !important;
        background-color: #132849d4 !important;
        box-shadow: 0px 0px 0px 0px #ffffff59;
      }
      .swal2-blur-overlay {
        z-index: 1000000 !important;
        border: 1px solid #eeeeee;
        border-radius: 12px;
        box-shadow: 0px 0px 0px 0px #ffffff59;
      }
    `
    document.head.appendChild(styleTag)
  }

  // =========================
  // ✅ Common UI helpers
  // =========================
  const successInputSx = hasValue => ({
    '& .MuiOutlinedInput-root': {
      ...(hasValue && {
        backgroundColor: '#00ff6e10',
        '& fieldset': { borderColor: '#6ba76e61' },
        '&:hover fieldset': { borderColor: '#6ba76e61' },
        '&.Mui-focused fieldset': { borderColor: '#6ba76e61' }
      })
    },
    '& .MuiInputBase-input': {
      WebkitTextFillColor: '#38ad3e',
      fontWeight: 600
    }
  })

  const SuccessIcon = () => (
    <i
      className='ri-checkbox-circle-fill'
      style={{
        color: '#38ad3e',
        fontSize: 18,
        marginRight: 6
      }}
    />
  )

  const fmt = d => (d ? dayjs(d).format('YYYY-MM-DD') : '')

  const getFileNameWithoutExt = file => {
    if (!file?.name) return ''
    const idx = file.name.lastIndexOf('.')
    return idx > -1 ? file.name.slice(0, idx) : file.name
  }
  const [customerEventsMaster, setCustomerEventsMaster] = useState([])
  // =========================
  // ✅ Basic states
  // =========================
  const [activeStep, setActiveStep] = useState(0)
  const [selDateSopDate, setSelDateSopDate] = useState('')
  const [selDateKickOff, setSelDateKickOff] = useState('')
  const [inpProjectCode, setInpProjectCode] = useState('')

  // ✅ Model states
  const [inpModel, setInpModel] = useState(null)
  const [modelInput, setModelInput] = useState('')
  const [modelOptions, setModelOptions] = useState([])
  const [loadingModel, setLoadingModel] = useState(false)
  const [hasLoadedAllModels, setHasLoadedAllModels] = useState(false)

  // ✅ Inputs
  const [inpPartNo, setInpPartNo] = useState('')
  const [inpPartName, setInpPartName] = useState('')
  const [inpPos, setInpPos] = useState('')
  const [inpCustomerCode, setInpCustomerCode] = useState('')

  // =========================
  // ✅ Template states
  // =========================
  const [addTemplateId, setAddTemplateId] = useState('0')
  const [templateOptions, setTemplateOptions] = useState([])
  const [isTemplateOpen, setIsTemplateOpen] = useState(false)
  const [addTemplateSearch2, setAddTemplateSearch2] = useState('')

  const selectedTemplate = templateOptions.find(tpl => String(tpl.mt_id) === String(addTemplateId))

  // =========================
  // ✅ Project Code generator
  // =========================
  const [projectCode, setProjectCode] = useState('')

  const generateNextProjectCode = maxCode => {
    const currentYear = dayjs().format('YY')
    if (!maxCode) return `PJC-${currentYear}-001`

    const match = maxCode.match(/^PJC-(\d{2})-(\d{3})$/)
    if (!match) return `PJC-${currentYear}-001`

    const [, codeYear, runningNo] = match
    if (codeYear !== currentYear) return `PJC-${currentYear}-001`

    const nextNo = String(Number(runningNo) + 1).padStart(3, '0')
    return `PJC-${currentYear}-${nextNo}`
  }

  useEffect(() => {
    const fetchProjectCode = async () => {
      try {
        const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageProject/GetMaxCode')
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        const maxCode = data?.max_code || ''
        setProjectCode(generateNextProjectCode(maxCode))
      } catch (err) {
        console.error('GetMaxCode error:', err)
        setProjectCode(`PJC-${dayjs().format('YY')}-001`)
      }
    }
    fetchProjectCode()
  }, [])

  const fetchAndSetNextProjectCode = async () => {
    try {
      const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageProject/GetMaxCode')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const maxCode = data?.max_code || ''
      setProjectCode(generateNextProjectCode(maxCode))
    } catch (err) {
      console.error('GetMaxCode error:', err)
      setProjectCode(`PJC-${dayjs().format('YY')}-001`)
    }
  }

  // =========================
  // ✅ Fetch template options
  // =========================
  const fetchTemplateOptions = async () => {
    try {
      const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageTemplate/SelectTemplate')
      const raw = await res.text()
      let data = raw
      try {
        data = JSON.parse(raw)
      } catch {}

      const list = Array.isArray(data) ? data : data?.data || []
      setTemplateOptions(list)
    } catch (err) {
      console.error('SelectTemplate error =>', err)
    }
  }

  useEffect(() => {
    fetchTemplateOptions()
  }, [])

  // =========================
  // ✅ Fetch models
  // =========================
  const fetchModels = async (keyword = '') => {
    setLoadingModel(true)
    try {
      const url = `http://192.168.161.79:5010/apiTrackingSystem/manageProject/SelectModel?q=${encodeURIComponent(keyword)}`
      const res = await fetch(url)
      const data = await res.json()
      setModelOptions(Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [])
    } catch (e) {
      console.error('SelectModel error =>', e)
      setModelOptions([])
    } finally {
      setLoadingModel(false)
    }
  }

  const handleOpenModel = async () => {
    if (!hasLoadedAllModels) {
      await fetchModels('')
      setHasLoadedAllModels(true)
    }
  }

  useEffect(() => {
    const kw = modelInput.trim()
    if (kw.length === 0) return
    const t = setTimeout(() => fetchModels(kw), 300)
    return () => clearTimeout(t)
  }, [modelInput])

  // =========================
  // ✅ Date states (Project)
  // =========================
  const [apqpDate, setApqpDate] = useState(dayjs().startOf('day'))
  const [sopDate, setSopDate] = useState(dayjs().startOf('day'))
  const [openApqp, setOpenApqp] = useState(false)
  const [openSop, setOpenSop] = useState(false)

  // =========================
  // ✅ Dynamic Customer Events จาก mce_name
  // =========================
  const parseMceName = (mceName = '') =>
    String(mceName)
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)

  const buildEmptyRangesFromLabels = labels =>
    (labels || []).reduce((acc, l) => {
      acc[l] = { start: null, end: null }
      return acc
    }, {})

  const [eventLabels, setEventLabels] = useState([])
  const [eventRanges, setEventRanges] = useState({})
  const [openEventPicker, setOpenEventPicker] = useState(null)
  // ✅ สถานะสำหรับคุม "แสดง event" และ "ปุ่ม Save"
  const [hasCustomerEvents, setHasCustomerEvents] = useState(false)
  const setRangeValue = (label, field, value) => {
    setEventRanges(prev => ({
      ...prev,
      [label]: {
        ...(prev?.[label] || { start: null, end: null }),
        [field]: value
      }
    }))
  }
  useEffect(() => {
    if (!inpModel) {
      setHasCustomerEvents(false)
      setCustomerEventsMaster([])
      setEventLabels([])
      setEventRanges({})
      setOpenEventPicker(null)
      return
    }

    // priority 1: ใช้ array event จาก API โดยตรง
    const apiEvents = Array.isArray(inpModel?.customer_events)
      ? inpModel.customer_events
      : Array.isArray(inpModel?.mce_list)
        ? inpModel.mce_list
        : []

    let normalizedEvents = []

    if (apiEvents.length) {
      normalizedEvents = apiEvents
        .map(ev => ({
          mce_id: Number(ev?.mce_id || ev?.id || 0),
          mce_name: String(ev?.mce_name || ev?.name || '').trim()
        }))
        .filter(ev => ev.mce_id && ev.mce_name)
    } else {
      // fallback: กรณี API ยังส่งมาเป็น string mce_name แบบเดิม
      const labelsFromApi = parseMceName(inpModel?.mce_name || '')
      normalizedEvents = labelsFromApi.map((label, index) => ({
        mce_id: index + 1, // fallback ชั่วคราว
        mce_name: label
      }))
    }

    if (!normalizedEvents.length) {
      setHasCustomerEvents(false)
      setCustomerEventsMaster([])
      setEventLabels([])
      setEventRanges({})
      setOpenEventPicker(null)

      setInpModel(null)
      setModelInput('')

      Swal.fire({
        icon: 'warning',
        title: 'ไม่พบข้อมูล Customer Event',
        text: 'Model นี้ไม่มีข้อมูล Customer Event',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      return
    }

    setHasCustomerEvents(true)
    setCustomerEventsMaster(normalizedEvents)
    setEventLabels(normalizedEvents.map(ev => ev.mce_name))
    setEventRanges(buildEmptyRangesFromLabels(normalizedEvents.map(ev => ev.mce_name)))
    setOpenEventPicker(null)
  }, [inpModel])
  // =========================
  // ✅ File upload
  // =========================
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')

  const handlePick = () => inputRef.current?.click()

  const handleChange = e => {
    setError('')
    const f = e.target.files?.[0]
    if (!f) return

    const isPdf = f.type === 'application/pdf'
    const isXlsx =
      f.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      f.name.toLowerCase().endsWith('.xlsx')

    if (!isPdf && !isXlsx) {
      setError('Please upload PDF or Excel (.xlsx) only')
      setFile(null)
      e.target.value = ''
      return
    }

    setFile(f)
  }

  const handleClear = () => {
    setFile(null)
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  // =========================
  // ✅ Clear Form
  // =========================
  const handleClearForm = () => {
    setInpModel(null)
    setModelInput('')

    setInpPartNo('')
    setInpPartName('')
    setInpPos('')

    setApqpDate(null)
    setSopDate(null)
    setOpenApqp(false)
    setOpenSop(false)

    setHasCustomerEvents(false)
    setEventLabels([])
    setEventRanges({})
    setOpenEventPicker(null)

    setFile(null)
    setError('')
    if (inputRef?.current) inputRef.current.value = ''
  }

  const handleResetAndClose = () => {
    setIsTemplateOpen(false)
    setAddTemplateId('')

    setApqpDate(null)
    setSopDate(null)
    setOpenApqp(false)
    setOpenSop(false)

    setHasCustomerEvents(false)
    setEventLabels([])
    setEventRanges({})
    setOpenEventPicker(null)

    setFile(null)
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  // =========================
  // ✅ Save
  // =========================
  const handleSave = async () => {
    if (!inpModel?.mmm_model)
      return Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Model',
        didOpen: () => injectSwalStyle()
      })

    if (!inpModel?.mmm_customer_name)
      return Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Model เพื่อดึง Customer Name',
        didOpen: () => injectSwalStyle()
      })

    if (!hasCustomerEvents || !eventLabels.length) {
      return Swal.fire({
        icon: 'warning',
        title: 'ไม่พบข้อมูล Customer Event',
        text: 'Model นี้ไม่มี Customer Event กรุณาเลือก Model อื่น',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    }

    if (!inpPartNo?.trim())
      return Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Part No',
        didOpen: () => injectSwalStyle()
      })

    if (!inpPartName?.trim())
      return Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Part Name',
        didOpen: () => injectSwalStyle()
      })

    if (!inpPos?.trim())
      return Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก POS',
        didOpen: () => injectSwalStyle()
      })

    if (!apqpDate)
      return Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก APQP Kick Off Date',
        didOpen: () => injectSwalStyle()
      })

    if (!sopDate)
      return Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Planned SOP Date',
        didOpen: () => injectSwalStyle()
      })

    for (const label of eventLabels) {
      const s = eventRanges?.[label]?.start
      const e = eventRanges?.[label]?.end

      if (!s)
        return Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลไม่ครบถ้วน',
          text: `กรุณาเลือก Start date ของ ${label}`,
          didOpen: () => injectSwalStyle()
        })

      if (!e)
        return Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลไม่ครบถ้วน',
          text: `กรุณาเลือก End date ของ ${label}`,
          didOpen: () => injectSwalStyle()
        })
    }

    if (!file)
      return Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาอัปโหลดไฟล์ PDF หรือ XLSX',
        didOpen: () => injectSwalStyle()
      })

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Save',
      text: `คุณต้องการบันทึก Project Code: ${projectCode} ใช่หรือไม่`,
      showCancelButton: true,
      confirmButtonText: 'Yes, Save',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirm.isConfirmed) return

    try {
      Swal.fire({
        title: 'Saving...',
        text: 'Please wait a moment',
        allowOutsideClick: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => {
          injectSwalStyle()
          Swal.showLoading()
        }
      })

      const ext = (file.name.split('.').pop() || '').toLowerCase()
      const base = getFileNameWithoutExt(file)
      const safeCode = String(projectCode || 'PROJECT').replace(/[^A-Za-z0-9_-]/g, '_')
      const finalFileName = `${safeCode}_${base}_${Date.now()}.${ext}`
      const renamedFile = new File([file], finalFileName, { type: file.type })
      const logicalPath = `src/assets/pos/${finalFileName}`

      const customer_events = customerEventsMaster
        .map(ev => {
          const label = ev?.mce_name
          const start = eventRanges?.[label]?.start
          const end = eventRanges?.[label]?.end

          if (!ev?.mce_id || !start || !end) return null

          return {
            mce_id: Number(ev.mce_id),
            ice_start_date: fmt(start),
            ice_end_date: fmt(end)
          }
        })
        .filter(Boolean)

      const fd = new FormData()
      fd.append('pos_file', renamedFile)

      fd.append('mt_id', String(Number(addTemplateId === '0' ? 0 : addTemplateId)))
      fd.append('mdt_id', String(Number(inpModel?.mdt_id || 0)))
      fd.append('ip_model', inpModel?.mmm_model || '')
      fd.append('ip_customer_name', inpModel?.mmm_customer_name || '')
      fd.append('ip_part_no', inpPartNo || '')
      fd.append('ip_part_name', inpPartName || '')
      fd.append('ip_kickoff_date', fmt(apqpDate) || '')
      fd.append('ip_sop_date', fmt(sopDate) || '')
      fd.append('ip_code', projectCode || '')
      fd.append('ip_pos', inpPos || '')
      fd.append('ip_created_by', user?.employeeID || 'SYSTEM')
      fd.append('customer_events', JSON.stringify(customer_events))
      fd.append('ipf_file_name', getFileNameWithoutExt(renamedFile))
      fd.append('ipf_file_path', logicalPath)

      // debug สำหรับเช็กใน console
      for (const [key, value] of fd.entries()) {
        // console.log('FD =>', key, value)
      }

      await axios.post('http://192.168.161.79:5010/apiTrackingSystem/manageProject/IssueInfoProject', fd)

      Swal.close()
      await Swal.fire({
        icon: 'success',
        title: 'Saved',
        text: 'บันทึกสำเร็จเรียบร้อยแล้ว',
        timer: 1200,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      setInpModel(null)
      setModelInput('')
      setInpPartNo('')
      setInpPartName('')
      setInpPos('')

      setHasCustomerEvents(false)
      setCustomerEventsMaster([])
      setEventLabels([])
      setEventRanges({})
      setOpenEventPicker(null)

      setFile(null)
      setError('')
      setApqpDate(dayjs())
      setSopDate(dayjs())

      await fetchAndSetNextProjectCode()
      if (inputRef.current) inputRef.current.value = ''
    } catch (err) {
      console.error('Save project error:', err)
      Swal.close()

      await Swal.fire({
        icon: 'error',
        title: 'Save Failed',
        text: 'ไฟล์ขนาดใหญ่อาจทำให้การบันทึกล้มเหลว กรุณาลองใหม่อีกครั้ง',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    }
  }

  // =========================
  // ✅ UI
  // =========================
  return (
    <>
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

      <Card style={{ borderRadius: 20 }}>
        <Grid container spacing={4}>
          <Grid item xs={12} md={12}>
            <CardContent className='sm:!p-12'>
              <Grid container spacing={6}>
                <Grid item xs={12}>
                  {/* TEMPLATE */}
                  <Grid item xs={4}>
                    <Stack direction='row' spacing={1.2} alignItems='center'>
                      <FormControl fullWidth size='small' sx={{ mb: 1, flex: 1 }}>
                        <InputLabel
                          id='permission-group-label'
                          sx={{
                            fontSize: 15,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.8,
                            backgroundColor: '#fff',
                            px: 0.8,
                            py: 0.4
                          }}
                        >
                          {addTemplateId ? (
                            <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                          ) : (
                            <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                          )}
                          <span>Select Template Name</span>
                        </InputLabel>

                        <Select
                          labelId='permission-group-label'
                          label='Select Template Name'
                          value={addTemplateId}
                          displayEmpty
                          onChange={e => setAddTemplateId(e.target.value)}
                          sx={{
                            borderRadius: 1,
                            '& .MuiSelect-select': { py: 2.5, fontSize: 14 }
                          }}
                          MenuProps={{
                            PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 360 } },
                            onExited: () => setAddTemplateSearch2('')
                          }}
                        >
                          <MenuItem
                            disableRipple
                            disableTouchRipple
                            divider
                            sx={{ cursor: 'default' }}
                            onMouseDown={e => e.stopPropagation()}
                            onClick={e => e.stopPropagation()}
                          >
                            <TextField
                              autoFocus
                              size='small'
                              fullWidth
                              placeholder='Search template...'
                              value={addTemplateSearch2}
                              onChange={e => setAddTemplateSearch2(e.target.value)}
                              onMouseDown={e => e.stopPropagation()}
                              onClick={e => e.stopPropagation()}
                              onKeyDown={e => e.stopPropagation()}
                            />
                          </MenuItem>

                          <MenuItem value='0'>- NOT USE TEMPLATE -</MenuItem>

                          {templateOptions
                            .filter(tpl => {
                              const q = (addTemplateSearch2 || '').trim().toLowerCase()
                              if (!q) return true
                              const name = (tpl.mt_name || '').toLowerCase()
                              const id = String(tpl.mt_id || '').toLowerCase()
                              return name.includes(q) || id.includes(q)
                            })
                            .map(tpl => (
                              <MenuItem key={tpl.mt_id} value={tpl.mt_id}>
                                {tpl.mt_name}
                              </MenuItem>
                            ))}
                        </Select>
                      </FormControl>

                      <Tooltip title='Reset (รีเซ็ต)' arrow>
                        <span>
                          <Button
                            variant='contained'
                            disabled={!addTemplateId}
                            onClick={handleResetAndClose}
                            disableElevation
                            sx={{
                              height: 43,
                              minWidth: 54,
                              px: 5,
                              mb: 0.1,
                              cursor: addTemplateId ? 'pointer' : 'not-allowed',
                              backgroundColor: '#f85802 !important',
                              color: '#fff !important',
                              '&:hover': { backgroundColor: '#ff7300ff !important' },
                              '&.Mui-disabled': {
                                cursor: 'not-allowed',
                                backgroundColor: '#00000015 !important',
                                color: '#fff !important'
                              }
                            }}
                          >
                            <i className='ri-reset-left-line' style={{ fontSize: 18, color: 'inherit' }} />
                          </Button>
                        </span>
                      </Tooltip>
                    </Stack>
                    <Typography
                      sx={{
                        fontSize: 12,
                        color: '#ff9500ff',
                        fontWeight: 700,
                        py: 1,
                        mb: 3,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.8
                      }}
                    >
                      <i className='ri-information-line' style={{ fontSize: 16 }} />
                      Select a template to continue, or you can choose not to.
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Divider sx={{ borderStyle: 'dashed' }} />
                  </Grid>
                  {addTemplateId && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 5 }}>
                      {/* HEADER CARD */}
                      <Box
                        sx={{
                          borderBottomRightRadius: '10px',
                          borderBottomLeftRadius: '10px',
                          borderTopLeftRadius: '5px',
                          borderTopRightRadius: '5px',
                          border: '1px solid #e6ecf5',
                          background: 'linear-gradient(180deg, #ffffff 0%, #f7f9fc 100%)',
                          boxShadow: '0 10px 28px rgba(25, 45, 90, 0.08)',
                          p: { xs: 5.5, sm: 6 },
                          overflow: 'hidden',
                          position: 'relative'
                        }}
                      >
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            height: 10,
                            background: 'linear-gradient(45deg, #555ecc, #2a92e5)'
                          }}
                        />

                        <Box className='flex justify-between gap-6 flex-col sm:flex-row' sx={{ mt: 1 }}>
                          <Box className='flex flex-col gap-2' sx={{ minWidth: 320 }}>
                            <Box className='flex items-center'>
                              <Box
                                sx={{
                                  width: 46,
                                  height: 46,
                                  borderRadius: 2.5,
                                  display: 'grid',
                                  placeItems: 'center',
                                  background: 'linear-gradient(135deg, #2f3c7e 0%, #1f4f7a 100%)',
                                  boxShadow: '0 10px 18px rgba(177, 179, 192, 0.25)'
                                }}
                              >
                                <i className='ri-file-list-3-line' style={{ color: '#fff', fontSize: 24 }} />
                              </Box>

                              <Box sx={{ ml: 2.5 }}>
                                <Typography sx={{ fontSize: 22, fontWeight: 900, color: '#1d2a57', lineHeight: 1.1 }}>
                                  New Project
                                </Typography>
                                <Typography sx={{ fontSize: 13, color: '#6b7a99', fontWeight: 600, mt: 0.3 }}>
                                  Please set the project start date.
                                </Typography>
                              </Box>
                            </Box>

                            <Box sx={{ position: 'relative', height: 64, display: 'flex', alignItems: 'center' }}>
                              <Typography
                                sx={{
                                  fontSize: 40,
                                  fontWeight: 900,
                                  color: '#1d2a57',
                                  opacity: 0.3,
                                  letterSpacing: 2,
                                  userSelect: 'none',
                                  textTransform: 'uppercase'
                                }}
                              >
                                {selectedTemplate?.mt_name || 'NOT USE TEMPLATE'}
                              </Typography>
                            </Box>

                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                              <Box
                                sx={{
                                  px: 1.2,
                                  py: 0.6,
                                  borderRadius: 999,
                                  fontSize: 12,
                                  fontWeight: 800,
                                  color: '#1f4f7a',
                                  backgroundColor: '#eaf2fb',
                                  border: '1px solid #d8e6f7'
                                }}
                              >
                                DRAFT
                              </Box>
                              <Box
                                sx={{
                                  px: 1.2,
                                  py: 0.6,
                                  borderRadius: 999,
                                  fontSize: 12,
                                  fontWeight: 800,
                                  color: '#2f3c7e',
                                  backgroundColor: '#eef0ff',
                                  border: '1px solid #dfe3ff'
                                }}
                              >
                                APQP
                              </Box>
                            </Box>
                          </Box>

                          {/* RIGHT */}
                          <Box
                            sx={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: { xs: '100%', sm: 470 } }}
                          >
                            <Box
                              sx={{
                                borderRadius: 2.5,
                                border: '1px solid #e6ecf5',
                                backgroundColor: '#ffffff',
                                p: 2.2
                              }}
                            >
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.6 }}>
                                <Typography
                                  sx={{
                                    minWidth: 190,
                                    fontWeight: 900,
                                    color: '#1f4f7a',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 1
                                  }}
                                >
                                  <i className='ri-hashtag' style={{ fontSize: 18, color: '#2f3c7e' }} />
                                  PROJECT CODE
                                </Typography>

                                <TextField
                                  size='small'
                                  disabled
                                  sx={{ width: 260 }}
                                  InputProps={{
                                    sx: { borderRadius: 2, fontWeight: 600, color: '#000', backgroundColor: '#f6f8fc' },
                                    startAdornment: (
                                      <span style={{ marginRight: 6, color: '#6b7a99', fontWeight: 800 }}>#</span>
                                    )
                                  }}
                                  value={projectCode}
                                />
                              </Box>

                              <LocalizationProvider dateAdapter={AdapterDayjs}>
                                <Box
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    mb: 1.6
                                  }}
                                >
                                  <Typography
                                    sx={{
                                      minWidth: 190,
                                      fontWeight: 900,
                                      color: '#1f4f7a',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 1
                                    }}
                                  >
                                    <i className='ri-calendar-check-line' style={{ fontSize: 18, color: '#2f3c7e' }} />
                                    APQP Kick Off Date
                                  </Typography>

                                  <DatePicker
                                    value={apqpDate}
                                    onChange={newValue => setApqpDate(newValue)}
                                    open={openApqp}
                                    onOpen={() => setOpenApqp(true)}
                                    onClose={() => setOpenApqp(false)}
                                    format='DD/MM/YYYY'
                                    slotProps={{
                                      field: { clearable: false },
                                      textField: {
                                        size: 'small',
                                        sx: {
                                          width: 260,
                                          '& .MuiOutlinedInput-root': { borderRadius: 2, backgroundColor: '#fff' }
                                        },
                                        onClick: () => setOpenApqp(true),
                                        inputProps: { readOnly: true },
                                        InputProps: { sx: { cursor: 'pointer' } }
                                      },
                                      openPickerButton: { edge: 'end' }
                                    }}
                                    sx={{
                                      ...(apqpDate && {
                                        '& .MuiInputBase-root, & .MuiOutlinedInput-root, & .MuiPickersInputBase-root, & .MuiPickersOutlinedInput-root':
                                          {
                                            backgroundColor: '#f3fbf5 !important'
                                          },
                                        '& .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '&:hover .MuiOutlinedInput-notchedOutline, &:hover .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '& .Mui-focused .MuiOutlinedInput-notchedOutline, & .Mui-focused .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '& input': { color: '#3b7f3f !important', fontWeight: 800, fontSize: 16 },
                                        '& .MuiInputBase-input': { color: '#38ad3e !important', fontWeight: 800 }
                                      })
                                    }}
                                  />
                                </Box>

                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                  <Typography
                                    sx={{
                                      minWidth: 190,
                                      fontWeight: 900,
                                      color: '#1f4f7a',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 1
                                    }}
                                  >
                                    <i className='ri-calendar-event-line' style={{ fontSize: 18, color: '#2f3c7e' }} />
                                    Planned SOP Date
                                  </Typography>

                                  <DatePicker
                                    value={sopDate}
                                    onChange={newValue => setSopDate(newValue)}
                                    open={openSop}
                                    onOpen={() => setOpenSop(true)}
                                    onClose={() => setOpenSop(false)}
                                    format='DD/MM/YYYY'
                                    slotProps={{
                                      field: { clearable: false },
                                      textField: {
                                        size: 'small',
                                        sx: {
                                          width: 260,
                                          '& .MuiOutlinedInput-root': { borderRadius: 2, backgroundColor: '#fff' }
                                        },
                                        onClick: () => setOpenSop(true),
                                        inputProps: { readOnly: true },
                                        InputProps: { sx: { cursor: 'pointer' } }
                                      },
                                      openPickerButton: { edge: 'end' }
                                    }}
                                    sx={{
                                      ...(apqpDate && {
                                        '& .MuiInputBase-root, & .MuiOutlinedInput-root, & .MuiPickersInputBase-root, & .MuiPickersOutlinedInput-root':
                                          {
                                            backgroundColor: '#f3fbf5 !important'
                                          },
                                        '& .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '&:hover .MuiOutlinedInput-notchedOutline, &:hover .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '& .Mui-focused .MuiOutlinedInput-notchedOutline, & .Mui-focused .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '& input': { color: '#3b7f3f !important', fontWeight: 800, fontSize: 16 },
                                        '& .MuiInputBase-input': { color: '#38ad3e !important', fontWeight: 800 }
                                      })
                                    }}
                                  />
                                </Box>
                              </LocalizationProvider>
                            </Box>
                          </Box>
                        </Box>
                      </Box>

                      {/* MAIN FORM CARD */}
                      <Box
                        className='flex justify-between flex-col gap-6 flex-wrap sm:flex-row'
                        style={{
                          padding: '20px 25px',
                          borderRadius: '10px',
                          border: '1px solid #e6ecf5',
                          background: 'linear-gradient(180deg, #ffffff 0%, #f7f9fc 100%)',
                          boxShadow: '0 10px 28px rgba(25, 45, 90, 0.08)',
                          overflow: 'hidden',
                          position: 'relative'
                        }}
                      >
                        {/* LEFT */}
                        <Box sx={{ flex: 1, minWidth: 360 }}>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 2.5,
                              mb: 2.8,
                              pb: 3.2,
                              borderBottom: '1px dashed #cfe0f3'
                            }}
                          >
                            <Box
                              sx={{
                                width: 40,
                                height: 40,
                                borderRadius: 2,
                                display: 'grid',
                                placeItems: 'center',
                                background: '#5f7ebd',
                                color: '#fff',
                                fontWeight: 900,
                                fontSize: 16
                              }}
                            >
                              1
                            </Box>
                            <Box
                              sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'center',
                                lineHeight: 1.15
                              }}
                            >
                              <Typography sx={{ fontWeight: 900, fontSize: 20, color: '#1d2a57' }}>
                                Project Detail
                              </Typography>
                              <Typography sx={{ fontSize: 13.5, fontWeight: 500, color: '#7b88a8', mt: -1 }}>
                                Project information & basic configuration
                              </Typography>
                            </Box>
                            <Box sx={{ flex: 1, height: 1, backgroundColor: '#e6ecf5', ml: 1 }} />
                          </Box>

                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.6, mt: 1 }}>
                            {/* Model */}
                            <Box>
                              <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Model</Typography>
                              <Autocomplete
                                options={modelOptions}
                                loading={loadingModel}
                                value={inpModel}
                                inputValue={modelInput}
                                disableClearable
                                forcePopupIcon={false}
                                onOpen={handleOpenModel}
                                isOptionEqualToValue={(option, value) => option.mmm_id === value.mmm_id}
                                getOptionLabel={option =>
                                  option?.mmm_model ? `${option.mmm_model} - ${option.mmm_customer_name || ''}` : ''
                                }
                                onInputChange={(e, newInput) => setModelInput(newInput)}
                                onChange={(e, newValue) => setInpModel(newValue)}
                                filterOptions={(options, state) => {
                                  const q = (state.inputValue || '').trim().toLowerCase()
                                  if (!q) return options
                                  return options.filter(o => {
                                    const model = (o.mmm_model || '').toLowerCase()
                                    const cust = (o.mmm_customer_name || '').toLowerCase()
                                    const id = String(o.mmm_id || '').toLowerCase()
                                    return model.includes(q) || cust.includes(q) || id.includes(q)
                                  })
                                }}
                                renderOption={(props, option) => (
                                  <li {...props} key={option.mmm_id}>
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                      <span style={{ fontWeight: 700 }}>{option.mmm_model}</span>
                                      <span style={{ fontSize: 12, opacity: 0.8 }}>{option.mmm_customer_name}</span>
                                    </div>
                                  </li>
                                )}
                                renderInput={params => (
                                  <TextField
                                    {...params}
                                    fullWidth
                                    size='small'
                                    placeholder='Fill or Select Model'
                                    InputProps={{
                                      ...params.InputProps,
                                      endAdornment: (
                                        <>
                                          {inpModel && (
                                            <i
                                              className='ri-checkbox-circle-fill'
                                              style={{ color: '#38ad3e', fontSize: 17, marginRight: 10 }}
                                            />
                                          )}
                                          {loadingModel && <CircularProgress size={18} />}
                                          {params.InputProps.endAdornment}
                                        </>
                                      )
                                    }}
                                    sx={{
                                      '& .MuiOutlinedInput-root': {
                                        ...(inpModel && {
                                          backgroundColor: '#00ff6e10',
                                          '& fieldset': { borderColor: '#6ba76e61' },
                                          '&:hover fieldset': { borderColor: '#6ba76e79' },
                                          '&.Mui-focused fieldset': { borderColor: '#6ba76e70' }
                                        })
                                      },
                                      '& .MuiInputBase-input': { WebkitTextFillColor: '#38ad3e', fontWeight: 600 }
                                    }}
                                  />
                                )}
                              />
                            </Box>

                            {/* Part No */}
                            <Box sx={{ display: 'flex', gap: 2 }}>
                              <Box sx={{ flex: 1 }}>
                                <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Part No</Typography>
                                <TextField
                                  fullWidth
                                  size='small'
                                  placeholder='Fill Part No'
                                  value={inpPartNo}
                                  onChange={e => setInpPartNo(e.target.value)}
                                  InputProps={{ endAdornment: inpPartNo && <SuccessIcon /> }}
                                  sx={successInputSx(Boolean(inpPartNo))}
                                />
                              </Box>
                            </Box>

                            {/* Part Name */}
                            <Box sx={{ flex: 1 }}>
                              <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Part Name</Typography>
                              <TextField
                                fullWidth
                                size='small'
                                placeholder='Fill Part Name'
                                value={inpPartName}
                                onChange={e => setInpPartName(e.target.value)}
                                InputProps={{ endAdornment: inpPartName && <SuccessIcon /> }}
                                sx={successInputSx(Boolean(inpPartName))}
                              />
                            </Box>

                            {/* POS */}
                            <Box sx={{ display: 'flex', gap: 2 }}>
                              <Box sx={{ flex: 1 }}>
                                <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>POS</Typography>
                                <TextField
                                  fullWidth
                                  size='small'
                                  value={inpPos}
                                  placeholder='Fill POS. No.'
                                  onChange={e => setInpPos(e.target.value)}
                                  InputProps={{ endAdornment: inpPos && <SuccessIcon /> }}
                                  sx={successInputSx(Boolean(inpPos))}
                                />
                              </Box>
                            </Box>

                            {/* Upload */}
                            <Box sx={{ flex: 1 }}>
                              <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Upload File</Typography>
                              <Paper
                                variant='outlined'
                                sx={{
                                  p: 2,
                                  borderRadius: 2,
                                  borderStyle: 'dashed',
                                  borderWidth: 2,
                                  borderColor: file ? 'success.main' : 'primary.main',
                                  bgcolor: file ? 'success.lighter' : 'background.paper',
                                  transition: '0.2s'
                                }}
                              >
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems='center'>
                                  <input
                                    ref={inputRef}
                                    type='file'
                                    accept='.pdf,.xlsx'
                                    onChange={handleChange}
                                    style={{ display: 'none' }}
                                  />
                                  <Button variant='contained' onClick={handlePick} style={{ background: '#506cd1' }}>
                                    Choose File
                                  </Button>

                                  {file ? (
                                    <Stack spacing={0.9} sx={{ flex: 1 }}>
                                      <Typography
                                        sx={{
                                          fontWeight: 700,
                                          color: 'success.main',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: 0.8
                                        }}
                                      >
                                        <i
                                          className='ri-checkbox-circle-fill'
                                          style={{ color: '#38ad3e', fontSize: 18 }}
                                        />
                                        File selected successfully
                                      </Typography>

                                      <Stack direction='row' spacing={1} alignItems='center' flexWrap='wrap'>
                                        <Chip label={file.name} color='success' variant='outlined' />
                                        <Typography variant='caption' color='text.secondary'>
                                          ({Math.round(file.size / 1024)} KB)
                                        </Typography>
                                      </Stack>

                                      <Typography variant='body2' color='text.secondary'>
                                        You can submit or change the file.
                                      </Typography>
                                    </Stack>
                                  ) : (
                                    <Stack spacing={0.4} sx={{ flex: 1 }}>
                                      <Typography sx={{ fontWeight: 700 }}>Click “Choose File” to upload</Typography>
                                      <Typography variant='body2' color='text.secondary'>
                                        Allowed file types: PDF / Excel (.xlsx)
                                      </Typography>
                                    </Stack>
                                  )}

                                  <Button
                                    variant='text'
                                    color='inherit'
                                    onClick={handleClear}
                                    disabled={!file && !error}
                                  >
                                    Clear
                                  </Button>
                                </Stack>

                                {error && (
                                  <Alert severity='error' sx={{ mt: 2 }}>
                                    {error}
                                  </Alert>
                                )}
                              </Paper>
                            </Box>
                          </Box>
                        </Box>

                        {/* DIVIDER */}
                        <Box sx={{ width: '1px', backgroundColor: 'divider', display: { xs: 'none', sm: 'block' } }} />

                        {/* RIGHT */}
                        <Box sx={{ flex: 1, minWidth: 420 }}>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 2.5,
                              mb: 2.8,
                              pb: 3.2,
                              borderBottom: '1px dashed #cfe0f3'
                            }}
                          >
                            <Box
                              sx={{
                                width: 40,
                                height: 40,
                                borderRadius: 2,
                                display: 'grid',
                                placeItems: 'center',
                                background: '#5f7ebd',
                                color: '#fff',
                                fontWeight: 900,
                                fontSize: 16
                              }}
                            >
                              2
                            </Box>
                            <Box
                              sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'center',
                                lineHeight: 1.15
                              }}
                            >
                              <Typography sx={{ fontWeight: 900, fontSize: 20, color: '#1d2a57' }}>
                                Master Plan Customer
                              </Typography>
                              <Typography sx={{ fontSize: 13.5, fontWeight: 500, color: '#7b88a8', mt: -1 }}>
                                Customer master planning & requirement definition
                              </Typography>
                            </Box>
                            <Box sx={{ flex: 1, height: 1, backgroundColor: '#e6ecf5', ml: 1 }} />
                          </Box>

                          {/* Customer Name */}
                          <Box sx={{ mb: 2.4 }}>
                            <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Customer Name</Typography>
                            <TextField
                              fullWidth
                              size='small'
                              value={inpModel?.mmm_customer_name || ''}
                              placeholder='Auto To Fill Model'
                              disabled
                              sx={{
                                '& .MuiOutlinedInput-root': {
                                  ...(inpModel?.mmm_customer_name && {
                                    backgroundColor: '#00ff6e10',
                                    '& fieldset': { borderColor: '#6ba76e61' },
                                    '&:hover fieldset': { borderColor: '#6ba76e61' }
                                  })
                                },
                                '& .MuiInputBase-input': { WebkitTextFillColor: '#38ad3e', fontWeight: 600 }
                              }}
                              InputProps={{
                                endAdornment: inpModel?.mmm_customer_name && (
                                  <i
                                    className='ri-checkbox-circle-fill'
                                    style={{ color: '#38ad3e', fontSize: 18, marginRight: 6 }}
                                  />
                                )
                              }}
                            />
                          </Box>

                          {/* ✅ Customer Event Section */}
                          {!hasCustomerEvents ? (
                            <Box
                              sx={{
                                mt: 1,
                                p: 3,
                                borderRadius: 2,
                                border: '1px dashed #ffb3b3',
                                backgroundColor: '#fff5f5',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1.5
                              }}
                            >
                              <i className='ri-error-warning-line' style={{ color: '#ff4d4f', fontSize: 20 }} />
                              <Typography sx={{ fontWeight: 700, color: '#d32f2f', fontSize: 14 }}>
                                Please Select Customer Event
                              </Typography>
                            </Box>
                          ) : (
                            <LocalizationProvider dateAdapter={AdapterDayjs}>
                              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.7 }}>
                                {eventLabels.map(label => {
                                  const startVal = eventRanges?.[label]?.start ?? null
                                  const endVal = eventRanges?.[label]?.end ?? null

                                  const hasStart = Boolean(startVal)
                                  const hasEnd = Boolean(endVal)

                                  const openKeyStart = `${label}::start`
                                  const openKeyEnd = `${label}::end`

                                  return (
                                    <Box
                                      key={label}
                                      sx={{
                                        display: 'flex',
                                        alignItems: { xs: 'flex-start', sm: 'center' },
                                        gap: 2,
                                        mt: 1,
                                        flexDirection: { xs: 'column', sm: 'row' }
                                      }}
                                    >
                                      <Typography
                                        sx={{
                                          fontWeight: 800,
                                          color: '#324a6d',
                                          width: { xs: '100%' },
                                          minWidth: { sm: 100 },
                                          mb: { xs: 0.5, sm: 0 },
                                          whiteSpace: 'normal',
                                          wordBreak: 'break-word'
                                        }}
                                      >
                                        {label}
                                      </Typography>

                                      <Box
                                        sx={{
                                          flex: 1,
                                          width: '100%',
                                          display: 'flex',
                                          gap: 1.5,
                                          alignItems: 'center',
                                          flexDirection: { xs: 'column', sm: 'row' }
                                        }}
                                      >
                                        {/* Start */}
                                        <Box
                                          sx={{
                                            flex: 1,
                                            width: '100%',
                                            position: 'relative',
                                            ...(hasStart && {
                                              '& .MuiInputBase-root, & .MuiOutlinedInput-root, & .MuiPickersInputBase-root, & .MuiPickersOutlinedInput-root':
                                                {
                                                  backgroundColor: '#f3fbf5 !important'
                                                },
                                              '& .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-notchedOutline':
                                                {
                                                  borderColor: '#6ba76e61 !important'
                                                },
                                              '&:hover .MuiOutlinedInput-notchedOutline, &:hover .MuiPickersOutlinedInput-notchedOutline':
                                                {
                                                  borderColor: '#6ba76e61 !important'
                                                },
                                              '& .Mui-focused .MuiOutlinedInput-notchedOutline, & .Mui-focused .MuiPickersOutlinedInput-notchedOutline':
                                                {
                                                  borderColor: '#6ba76e61 !important'
                                                },
                                              '& input': { color: '#3b7f3f !important', fontWeight: 800, fontSize: 16 },
                                              '& .MuiInputBase-input': { color: '#38ad3e !important', fontWeight: 800 }
                                            })
                                          }}
                                        >
                                          <DatePicker
                                            value={startVal}
                                            onChange={newValue => setRangeValue(label, 'start', newValue)}
                                            open={openEventPicker === openKeyStart}
                                            onOpen={() => setOpenEventPicker(openKeyStart)}
                                            onClose={() => setOpenEventPicker(null)}
                                            format='DD/MM/YYYY'
                                            maxDate={endVal ? dayjs(endVal) : undefined}
                                            slotProps={{
                                              field: { clearable: false },
                                              textField: {
                                                fullWidth: true,
                                                size: 'small',
                                                placeholder: 'Start date',
                                                onClick: () => setOpenEventPicker(openKeyStart),
                                                inputProps: { readOnly: true },
                                                sx: {
                                                  width: '100%',
                                                  ...(!hasStart && {
                                                    '& .MuiOutlinedInput-root': { backgroundColor: '#00ff6e08' }
                                                  })
                                                }
                                              }
                                            }}
                                          />
                                          {hasStart && (
                                            <i
                                              className='ri-checkbox-circle-fill'
                                              style={{
                                                position: 'absolute',
                                                right: 46,
                                                top: '50%',
                                                transform: 'translateY(-50%)',
                                                color: '#38ad3e',
                                                fontSize: 18,
                                                pointerEvents: 'none'
                                              }}
                                            />
                                          )}
                                        </Box>
                                        {/* End */}
                                        <Box
                                          sx={{
                                            flex: 1,
                                            width: '100%',
                                            position: 'relative',
                                            ...(hasEnd && {
                                              '& .MuiInputBase-root, & .MuiOutlinedInput-root, & .MuiPickersInputBase-root, & .MuiPickersOutlinedInput-root':
                                                {
                                                  backgroundColor: '#f3fbf5 !important'
                                                },
                                              '& .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-notchedOutline':
                                                {
                                                  borderColor: '#6ba76e61 !important'
                                                },
                                              '&:hover .MuiOutlinedInput-notchedOutline, &:hover .MuiPickersOutlinedInput-notchedOutline':
                                                {
                                                  borderColor: '#6ba76e61 !important'
                                                },
                                              '& .Mui-focused .MuiOutlinedInput-notchedOutline, & .Mui-focused .MuiPickersOutlinedInput-notchedOutline':
                                                {
                                                  borderColor: '#6ba76e61 !important'
                                                },
                                              '& input': { color: '#3b7f3f !important', fontWeight: 800, fontSize: 16 },
                                              '& .MuiInputBase-input': { color: '#38ad3e !important', fontWeight: 800 }
                                            })
                                          }}
                                        >
                                          <DatePicker
                                            value={endVal}
                                            onChange={newValue => setRangeValue(label, 'end', newValue)}
                                            open={openEventPicker === openKeyEnd}
                                            onOpen={() => setOpenEventPicker(openKeyEnd)}
                                            onClose={() => setOpenEventPicker(null)}
                                            format='DD/MM/YYYY'
                                            minDate={startVal ? dayjs(startVal) : undefined}
                                            slotProps={{
                                              field: { clearable: false },
                                              textField: {
                                                fullWidth: true,
                                                size: 'small',
                                                placeholder: 'End date',
                                                onClick: () => setOpenEventPicker(openKeyEnd),
                                                inputProps: { readOnly: true },
                                                sx: {
                                                  width: '100%',
                                                  ...(!hasEnd && {
                                                    '& .MuiOutlinedInput-root': { backgroundColor: '#00ff6e08' }
                                                  })
                                                }
                                              }
                                            }}
                                          />
                                          {hasEnd && (
                                            <i
                                              className='ri-checkbox-circle-fill'
                                              style={{
                                                position: 'absolute',
                                                right: 46,
                                                top: '50%',
                                                transform: 'translateY(-50%)',
                                                color: '#38ad3e',
                                                fontSize: 18,
                                                pointerEvents: 'none'
                                              }}
                                            />
                                          )}
                                        </Box>
                                      </Box>
                                    </Box>
                                  )
                                })}
                              </Box>
                            </LocalizationProvider>
                          )}
                        </Box>
                      </Box>
                      <Grid item xs={12}>
                        <Divider sx={{ borderStyle: 'dashed' }} />
                      </Grid>
                      {/* ACTIONS */}
                      <Box sx={{ mt: 0.5, pt: 0.5, display: 'flex', justifyContent: 'right' }}>
                        <Box sx={{ display: 'flex', gap: 2, width: '100%', maxWidth: 220, justifyContent: 'center' }}>
                          <Button
                            variant='outlined'
                            onClick={handleClearForm}
                            startIcon={<i className='ri-reset-left-line' style={{ fontSize: 20 }} />}
                            sx={{
                              flex: 1,
                              height: 46,
                              borderRadius: 1,
                              fontWeight: 800,
                              letterSpacing: 0.3,
                              borderColor: '#cfe0f3',
                              color: '#1f4f7a',
                              backgroundColor: '#fff',
                              '&:hover': { borderColor: '#9fc0e6', backgroundColor: '#f7f9fc' }
                            }}
                          >
                            Clear
                          </Button>
                          <Button
                            variant='contained'
                            onClick={handleSave}
                            disabled={!hasCustomerEvents}
                            startIcon={<i className='ri-add-line' style={{ fontSize: 20 }} />}
                            sx={{
                              flex: 1,
                              height: 46,
                              borderRadius: 1,
                              fontWeight: 800,
                              letterSpacing: 0.3,
                              background: hasCustomerEvents
                                ? 'linear-gradient(135deg, #50d168ff 0%, #60d57bff 100%)'
                                : '#00000015',
                              cursor: hasCustomerEvents ? 'pointer' : 'not-allowed',
                              '&:hover': hasCustomerEvents
                                ? { background: 'linear-gradient(135deg, #2db846ff 0%, #2db846ff 100%)' }
                                : {},
                              gap: 0
                            }}
                          >
                            Save
                          </Button>
                        </Box>
                      </Box>
                    </Box>
                  )}
                </Grid>
              </Grid>
            </CardContent>
          </Grid>
        </Grid>
      </Card>
    </>
  )
}

export default FormIssueProject
