'use client'
import { useEffect, useMemo, useState, React } from 'react'

import Swal from 'sweetalert2'

import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import Chip from '@mui/material/Chip'
import TablePagination from '@mui/material/TablePagination'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Modal from '@mui/material/Modal'
import Grid from '@mui/material/Grid'
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import InputLabel from '@mui/material/InputLabel'
import Skeleton from '@mui/material/Skeleton'

import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'
import { getUser } from '@/utils/session'

const user = getUser()

const FormManageTemplateDetail = () => {
  // ---------------- Swal helpers ----------------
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
  // const showLoadingSwal = (title = 'Updating...', text = 'Please wait a moment') => {
  //   Swal.fire({
  //     title,
  //     text,
  //     allowOutsideClick: false,
  //     backdrop: `rgb(255 255 255 / 0%)`,
  //     customClass: { popup: 'swal2-blur-overlay' },
  //     didOpen: () => {
  //       injectSwalStyle()
  //       Swal.showLoading()
  //     }
  //   })
  // }
  // ---------------- API ----------------
  const [templateId, setTemplateId] = useState('')
  const [templateSearch, setTemplateSearch] = useState('')
  const [templateOptions, setTemplateOptions] = useState([])

  const [masterPlanOptions, setMasterPlanOptions] = useState([])
  const [masterPlanId, setMasterPlanId] = useState('ALL')

  const [addTemplateSearch, setAddTemplateSearch] = useState('')
  const [addMasterPlanSearch, setAddMasterPlanSearch] = useState('')
  const [detailRows, setDetailRows] = useState([])

  // ✅ loading สำหรับตาราง (Skeleton)
  const [loading, setLoading] = useState(false)

  // ---------------- Table state ----------------
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  // ---------------- Modal Add ----------------
  const [masterPlanSearch, setMasterPlanSearch] = useState('')
  const [openAdd, setOpenAdd] = useState(false)
  const [addTemplateId, setAddTemplateId] = useState('')
  const [addMasterPlanId, setAddMasterPlanId] = useState('')

  // ---------------- Fetchers ----------------
  const fetchTemplateOptions = async signal => {
    try {
      const res = await fetch(
        'http://192.168.161.79:5010/apiTrackingSystem/manageTemplate/SelectTemplate',
        signal ? { signal } : undefined
      )
      const raw = await res.text()
      let data = raw
      try {
        data = JSON.parse(raw)
      } catch {}
      const list = Array.isArray(data) ? data : data.data || []
      setTemplateOptions(list)
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('SelectTemplate error =>', err)
        setTemplateOptions([])
      }
    }
  }

  const fetchMasterPlan = async signal => {
    try {
      const res = await fetch(
        'http://192.168.161.79:5010/apiTrackingSystem/manageTemplate/SelectMasterPlan',
        signal ? { signal } : undefined
      )
      const raw = await res.text()
      let data = raw
      try {
        data = JSON.parse(raw)
      } catch {}
      const list = Array.isArray(data) ? data : data.data || []
      setMasterPlanOptions(list)
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('SelectMasterPlan error =>', err)
        setMasterPlanOptions([])
      }
    }
  }

  const fetchTemplateDetails = async (mtId = '', mmpId = 'ALL', signal) => {
    // ถ้าไม่เลือกอะไรเลย ก็ไม่ต้องยิง API (เคลียร์ตารางแทน)
    if (!mtId && (!mmpId || mmpId === 'ALL')) {
      setDetailRows([])
      return
    }

    const mtQuery = mtId && mtId !== 'ALL' ? mtId : ''
    const mmpQuery = mmpId && mmpId !== 'ALL' ? mmpId : ''

    setLoading(true)

    try {
      const url = `http://192.168.161.79:5010/apiTrackingSystem/manageTemplate/ListTemplateDetails?mt_id=${mtQuery}&mmp_id=${mmpQuery}`
      const res = await fetch(url, signal ? { signal } : undefined)
      const raw = await res.text()
      let data = raw
      try {
        data = JSON.parse(raw)
      } catch {}
      const list = Array.isArray(data) ? data : data.data || []
      setDetailRows(list)
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('ListTemplateDetails error =>', err)
        setDetailRows([])
      }
    } finally {
      setLoading(false)
    }
  }

  // ✅ Refresh: ดึง Select Template + Select TBKK Event + ตารางตามค่าที่เลือก
  const refreshTable = async () => {
    const controller = new AbortController()

    try {
      // รีเฟรช dropdown ทั้ง 2 อัน
      await Promise.all([fetchTemplateOptions(controller.signal), fetchMasterPlan(controller.signal)])

      // รีเฟรชตารางตามค่าที่เลือกอยู่
      await fetchTemplateDetails(templateId, masterPlanId, controller.signal)

      setPage(0)
    } catch (err) {
      if (err?.name !== 'AbortError') console.error('refreshTable error =>', err)
    } finally {
      controller.abort()
    }
  }

  // โหลด dropdown ครั้งแรก
  useEffect(() => {
    const controller = new AbortController()

    ;(async () => {
      await Promise.all([fetchTemplateOptions(controller.signal), fetchMasterPlan(controller.signal)])
    })()

    return () => controller.abort()
  }, [])

  // ✅ ถ้าอยากให้ “เลือก Template/ TBKK Event แล้วตารางโหลดอัตโนมัติ” ให้เปิด useEffect นี้
  useEffect(() => {
    const controller = new AbortController()
    fetchTemplateDetails(templateId, masterPlanId, controller.signal)
    return () => controller.abort()
  }, [templateId, masterPlanId])

  // ---------------- Helpers ----------------
  const getStatusColor = status => {
    const s = (status || '').toLowerCase()
    if (s === 'active') return 'success'
    if (s === 'inactive') return 'secondary'
    return 'warning'
  }

  const getStatusLabel = status => {
    if (!status) return ''
    return status.charAt(0).toUpperCase() + status.slice(1)
  }

  const formatDateTime = iso => {
    if (!iso) return '-'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return '-'
    return d.toLocaleString('th-TH', { hour12: false })
  }

  // ✅ Skeleton rows (6 columns)
  const renderSkeletonRows = (rows = 5) => {
    return Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={180} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={180} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='rounded' width={90} height={26} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <div className='flex items-center gap-3' style={{ justifyContent: 'center' }}>
            <Skeleton variant='circular' width={34} height={34} />
            <div className='flex flex-col'>
              <Skeleton variant='text' width={140} />
              <Skeleton variant='text' width={110} />
            </div>
          </div>
        </td>
        <td className='!pb-1'>
          <div className='flex items-center gap-4' style={{ justifyContent: 'center' }}>
            <Skeleton variant='rounded' width={34} height={30} sx={{ borderRadius: '5px' }} />
          </div>
        </td>
      </tr>
    ))
  }

  // ---------------- Pagination (ใช้กับ detailRows จริง) ----------------
  const filteredDetail = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return detailRows

    return detailRows.filter(r =>
      `${r.mt_name ?? ''} ${r.mmp_name ?? ''} ${r.mtpd_status ?? ''} ${r.mtpd_updated_by_firstname ?? ''} ${
        r.mtpd_updated_by_lastname ?? ''
      } ${r.mtpd_updated_at ?? ''}`
        .toLowerCase()
        .includes(q)
    )
  }, [detailRows, search])

  const pagedDetail = useMemo(
    () => filteredDetail.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filteredDetail, page, rowsPerPage]
  )

  useEffect(() => setPage(0), [search, templateId, masterPlanId])

  const handleChangePage = (_, newPage) => setPage(newPage)

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

  // ---------------- Export ----------------
  const handleExport = () => {
    const header = ['No', 'Template', 'TBKK Event', 'Status', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filteredDetail.map((r, idx) =>
        [
          idx + 1,
          `"${String(r.mt_name ?? '').replace(/"/g, '""')}"`,
          `"${String(r.mmp_name ?? '').replace(/"/g, '""')}"`,
          r.mtpd_status ?? '',
          r.mtpd_updated_at ?? ''
        ].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listMasterTemplateDetail.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  // ---------------- Toggle Status ----------------
  const handleToggleStatus = async row => {
    const currentStatus = (row.mtpd_status || '').toLowerCase()
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'

    const confirm = await Swal.fire({
      title: 'Confirm Update',
      text: `คุณต้องการเปลี่ยนสถานะเป็น "${newStatus}" ใช่หรือไม่?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirm.isConfirmed) return

    try {
      Swal.fire({
        title: 'Updating...',
        text: 'Please wait a moment',
        allowOutsideClick: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => {
          injectSwalStyle()
          Swal.showLoading()
        }
      })

      const response = await fetch(
        'http://192.168.161.79:5010/apiTrackingSystem/manageTemplate/UpdateTemplateDetailStatus',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mtpd_id: row.mtpd_id,
            mtpd_status: newStatus,
            mtpd_updated_by: user?.employeeID
          })
        }
      )

      if (!response.ok) throw new Error('Failed update')

      Swal.close()

      Swal.fire({
        icon: 'success',
        title: 'Updated Successfully',
        text: `สถานะถูกเปลี่ยนเป็น "${newStatus}" แล้ว`,
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      // ✅ รีเฟรชตาราง + โชว์ Skeleton ระหว่างโหลด
      await fetchTemplateDetails(templateId, masterPlanId)
    } catch (err) {
      console.error('UpdateTemplateDetailStatus error =>', err)
      Swal.close()

      Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      await fetchTemplateDetails(templateId, masterPlanId)
    }
  }

  // ---------------- Add Modal ----------------
  const handleOpenAdd = () => {
    setAddTemplateId('')
    setAddMasterPlanId('')
    setOpenAdd(true)
  }

  const handleCloseAdd = () => {
    setOpenAdd(false)
  }

  const handleSaveAdd = async () => {
    const mtId = addTemplateId
    const mmpId = addMasterPlanId

    if (!mtId) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Template Name',
        confirmButtonText: 'OK',
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!mmpId) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก TBKK Event',
        confirmButtonText: 'OK',
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Register',
      text: 'คุณต้องการลงทะเบียน Template Detail นี้หรือไม่?',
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

      const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageTemplate/InsertTemplateDetail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mt_id: Number(mtId),
          mmp_id: Number(mmpId),
          mtpd_created_by: user?.employeeID
        })
      })

      const raw = await res.text()
      let parsed = raw
      try {
        parsed = JSON.parse(raw)
      } catch {}

      const code =
        typeof parsed === 'number' ? parsed : typeof parsed === 'string' ? Number(parsed) : Number(parsed?.result ?? 5)

      Swal.close()

      if (code === 1) {
        Swal.fire({
          icon: 'success',
          title: 'Saved',
          text: 'Template Detail ถูกบันทึกเรียบร้อยแล้ว',
          timer: 1200,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        setOpenAdd(false)
        setAddTemplateId('')
        setAddMasterPlanId('')

        // ✅ refresh + skeleton
        await fetchTemplateDetails(templateId || mtId, masterPlanId)
        return
      }

      if (code === 2) {
        Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Template Detail รายการนี้อยู่ในระบบแล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
        return
      }

      Swal.fire({
        icon: 'error',
        title: 'Save Failed',
        text: 'ไม่สามารถบันทึก Template Detail ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    } catch (err) {
      console.error('InsertTemplateDetail error =>', err)
      Swal.close()
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    }
  }

  return (
    <>
      <Box sx={{ position: 'relative' }}>
        <Box>
          <Card style={{ borderRadius: 20 }}>
            <Stack
              direction='row'
              alignItems='center'
              spacing={1.5}
              sx={{ mt: 1.5 }}
              style={{ padding: '15px 15px 15px 15px' }}
            >
              <i className='ri-filter-line text-[26px] ' />
              <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
                Filter Template Detail
              </Typography>
            </Stack>

            <Grid container spacing={3} style={{ padding: '0px 15px 0px 15px' }}>
              <Grid item xs={12} md={6}>
                <Box sx={{ display: 'flex', gap: 4 }}>
                  <FormControl fullWidth size='small'>
                    <InputLabel
                      id='template-label'
                      sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
                    >
                      {templateId ? (
                        <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                      ) : (
                        <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                      )}
                      <span>Select Template Name</span>
                    </InputLabel>

                    <Select
                      labelId='template-label'
                      label='Select Template Name'
                      value={templateId}
                      onChange={e => {
                        const mtId = e.target.value
                        setTemplateId(mtId)
                        fetchTemplateDetails(mtId, masterPlanId)
                      }}
                      sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.1, fontSize: 14 } }}
                      MenuProps={{
                        PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 360 } },
                        onExited: () => setTemplateSearch('') // ✅ เคลียร์ search ตอนปิดเมนู
                      }}
                    >
                      {/* 🔎 SEARCH */}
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
                          value={templateSearch}
                          onChange={e => setTemplateSearch(e.target.value)}
                          onMouseDown={e => e.stopPropagation()}
                          onClick={e => e.stopPropagation()}
                          onKeyDown={e => e.stopPropagation()}
                        />
                      </MenuItem>

                      {/* Filtered Template Options */}
                      {templateOptions
                        .filter(tpl => {
                          const q = (templateSearch || '').trim().toLowerCase()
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

                  <FormControl fullWidth size='small'>
                    <InputLabel
                      id='masterplan-label'
                      sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
                    >
                      {masterPlanId ? (
                        <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                      ) : (
                        <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                      )}
                      <span>Select TBKK Event</span>
                    </InputLabel>

                    <Select
                      labelId='masterplan-label'
                      label='Select TBKK Event'
                      value={masterPlanId}
                      onChange={e => {
                        const mmpId = e.target.value
                        setMasterPlanId(mmpId)
                        fetchTemplateDetails(templateId, mmpId)
                      }}
                      sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.1, fontSize: 14 } }}
                      MenuProps={{
                        PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 360 } },
                        onExited: () => setMasterPlanSearch('') // ✅ เคลียร์ search ตอนปิดเมนู
                      }}
                    >
                      {/* 🔎 SEARCH */}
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
                          placeholder='Search TBKK event...'
                          value={masterPlanSearch}
                          onChange={e => setMasterPlanSearch(e.target.value)}
                          onMouseDown={e => e.stopPropagation()}
                          onClick={e => e.stopPropagation()}
                          onKeyDown={e => e.stopPropagation()}
                        />
                      </MenuItem>

                      {/* All */}
                      <MenuItem value='ALL'>All</MenuItem>

                      {/* Filtered Master Plan Options */}
                      {masterPlanOptions
                        .filter(mp => {
                          const q = (masterPlanSearch || '').trim().toLowerCase()
                          if (!q) return true
                          const name = (mp.mmp_name || '').toLowerCase()
                          const id = String(mp.mmp_id || '').toLowerCase()
                          return name.includes(q) || id.includes(q)
                        })
                        .map(mp => (
                          <MenuItem key={mp.mmp_id} value={mp.mmp_id}>
                            {mp.mmp_name}
                          </MenuItem>
                        ))}
                    </Select>
                  </FormControl>
                </Box>
              </Grid>
            </Grid>

            <Box sx={{ borderBottom: '1px dotted #7f7f7f60', my: 5 }} />

            <Box sx={{ mb: 4 }}>
              <Stack
                direction='row'
                alignItems='center'
                spacing={1.5}
                sx={{ mt: 1.5, pb: 4, justifyContent: 'center', borderBottom: '1px dotted #7f7f7f60' }}
              >
                <i className='ri-table-alt-line text-[26px] ' />
                <Typography variant='h5' component='span' fontWeight={600}>
                  Template Detail Data
                </Typography>
              </Stack>
            </Box>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                px: 0,
                pt: 0,
                mb: '10px'
              }}
              style={{ padding: '0px 15px 5px 15px' }}
            >
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button variant='outlined' color='secondary' onClick={handleExport}>
                  <i className='ri-upload-2-line text-[20px] me-2'></i> Export
                </Button>
                <Button variant='outlined' onClick={refreshTable} disabled={loading}>
                  <i className='ri-refresh-line text-[20px] me-2' /> Refresh
                </Button>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <TextField
                  size='small'
                  placeholder='Search'
                  value={search}
                  onChange={e => {
                    setSearch(e.target.value)
                    setPage(0)
                  }}
                  InputProps={{
                    startAdornment: (
                      <Box component='span' sx={{ display: 'inline-flex', mr: 1.5, opacity: 0.7 }}>
                        <i className='ri-search-line text-[18px]' />
                      </Box>
                    )
                  }}
                  sx={{ minWidth: { xs: '100%', sm: 280 } }}
                />

                <Button
                  variant='contained'
                  onClick={handleOpenAdd}
                  sx={{
                    borderRadius: '5px',
                    px: 4,
                    boxShadow: '0px 0px 0px rgba(124, 77, 255, 0.4)',
                    background: '#506cd1',
                    textTransform: 'none',
                    fontWeight: 600,
                    gap: 1.5
                  }}
                >
                  <i className='ri-add-line text-[18px]' style={{ fontSize: 20 }} />
                  Register New Template
                </Button>
              </Box>
            </Box>

            <div className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                  <tr>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>No</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>Template</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>TBKK Event</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>Status</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>Last Updated</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {/* ✅ Loading -> Skeleton */}
                  {loading ? (
                    renderSkeletonRows(5)
                  ) : pagedDetail.length > 0 ? (
                    pagedDetail.map((row, index) => (
                      <tr key={row.mtpd_id || index}>
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {page * rowsPerPage + index + 1}
                          </Typography>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {row.mt_name}
                          </Typography>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {row.mmp_name}
                          </Typography>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Chip
                            className='capitalize'
                            variant='tonal'
                            style={{ height: '31px', borderRadius: '35px' }}
                            color={getStatusColor(row.mtpd_status)}
                            label={getStatusLabel(row.mtpd_status)}
                            size='small'
                          />
                        </td>

                        <td className='!plb-1'>
                          <div
                            className='flex flex-col items-start justify-center gap-1'
                            style={{ alignItems: 'anchor-center' }}
                          >
                            <div className='flex items-center gap-3'>
                              <CustomAvatar
                                src={
                                  row.mtpd_updated_by
                                    ? `https://intranet.tbkk.co.th/employee_photos/${row.mtpd_updated_by}.jpg`
                                    : `https://intranet.tbkk.co.th/employee_photos/unknown.jpg`
                                }
                                size={34}
                              />
                              <div className='flex flex-col'>
                                <Typography color='text.primary' className='font-medium'>
                                  {`${row.mtpd_updated_by_firstname ?? ''} ${row.mtpd_updated_by_lastname ?? ''}`.trim() ||
                                    '-'}
                                </Typography>
                                <Typography variant='body2' color='text.secondary'>
                                  {formatDateTime(row.mtpd_updated_at)}
                                </Typography>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className='!pb-1'>
                          <div className='flex items-center gap-4' style={{ justifyContent: 'center' }}>
                            <button
                              type='button'
                              className='text-textSecondary'
                              title='Disable / Enable'
                              style={{
                                textAlign: 'center',
                                background: '#4f66d0cf',
                                borderRadius: '5px',
                                padding: '5px 5px',
                                height: '30px',
                                marginTop: '-3px',
                                cursor: 'pointer',
                                color: '#ffffff',
                                boxShadow: '2px 2px 3px 0px #00000028'
                              }}
                              onClick={() => handleToggleStatus(row)}
                            >
                              <i className='ri-refresh-line text-[20px]' />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6}>
                        <Box sx={{ p: 3, textAlign: 'center', opacity: 0.7 }}>No data</Box>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Box sx={{ borderTop: theme => `1px solid ${theme.palette.divider}` }}>
              <TablePagination
                component='div'
                rowsPerPageOptions={[5, 10, 20, 50]}
                count={filteredDetail.length}
                rowsPerPage={rowsPerPage}
                page={page}
                onPageChange={handleChangePage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                sx={{ px: 2 }}
                labelRowsPerPage='Rows per page:'
                labelDisplayedRows={({ from, to, count }) => `${from}–${to} of ${count}`}
              />
            </Box>
          </Card>
        </Box>

        {/* -------- Add Modal -------- */}
        <Modal
          open={openAdd}
          onClose={handleCloseAdd}
          aria-labelledby='add-template-detail-title'
          aria-describedby='add-template-detail-description'
        >
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 480,
              bgcolor: 'background.paper',
              borderRadius: 2,
              overflow: 'hidden'
            }}
          >
            <Box sx={{ px: 4, pt: 9, pb: 2 }}>
              <Typography
                id='add-template-detail-title'
                variant='h5'
                fontWeight={700}
                sx={{ textAlign: 'center', fontSize: '1.325rem', mb: 3 }}
              >
                Register Template Detail
              </Typography>

              <Typography
                id='add-template-detail-description'
                sx={{ mb: 5, color: 'text.secondary', textAlign: 'center', fontSize: 14 }}
              >
                Create a new template detail for the system.
              </Typography>
            </Box>

            <Box sx={{ px: 4, pb: 4 }}>
              <FormControl fullWidth size='small' sx={{ mb: 3 }}>
                <InputLabel
                  id='add-template-label'
                  sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
                >
                  {addTemplateId ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Select Template Name</span>
                </InputLabel>

                <Select
                  labelId='add-template-label'
                  label='Select Template Name'
                  value={addTemplateId}
                  onChange={e => setAddTemplateId(e.target.value)}
                  sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.5, fontSize: 14 } }}
                  MenuProps={{
                    PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 360 } },
                    onExited: () => setAddTemplateSearch('') // ✅ เคลียร์ search ตอนปิดเมนู
                  }}
                >
                  {/* 🔎 SEARCH */}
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
                      value={addTemplateSearch}
                      onChange={e => setAddTemplateSearch(e.target.value)}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                    />
                  </MenuItem>

                  {/* Filtered Template Options */}
                  {templateOptions
                    .filter(tpl => {
                      const q = (addTemplateSearch || '').trim().toLowerCase()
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

              <FormControl fullWidth size='small' sx={{ mb: 4 }}>
                <InputLabel
                  id='add-masterplan-label'
                  sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
                >
                  {addMasterPlanId ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Select TBKK Event</span>
                </InputLabel>

                <Select
                  labelId='add-masterplan-label'
                  label='Select TBKK Event'
                  value={addMasterPlanId}
                  onChange={e => setAddMasterPlanId(e.target.value)}
                  sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.5, fontSize: 14 } }}
                  MenuProps={{
                    PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 360 } },
                    onExited: () => setAddMasterPlanSearch('') // ✅ เคลียร์ search ตอนปิดเมนู
                  }}
                >
                  {/* 🔎 SEARCH */}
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
                      placeholder='Search TBKK event...'
                      value={addMasterPlanSearch}
                      onChange={e => setAddMasterPlanSearch(e.target.value)}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                    />
                  </MenuItem>

                  {/* Filtered Master Plan Options */}
                  {masterPlanOptions
                    .filter(mp => {
                      const q = (addMasterPlanSearch || '').trim().toLowerCase()
                      if (!q) return true
                      const name = (mp.mmp_name || '').toLowerCase()
                      const id = String(mp.mmp_id || '').toLowerCase()
                      return name.includes(q) || id.includes(q)
                    })
                    .map(mp => (
                      <MenuItem key={mp.mmp_id} value={mp.mmp_id}>
                        {mp.mmp_name}
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                <Button variant='contained' onClick={handleSaveAdd} disabled={!addTemplateId || !addMasterPlanId}>
                  Save
                </Button>
                <Button variant='outlined' color='secondary' onClick={handleCloseAdd}>
                  Cancel
                </Button>
              </Box>
            </Box>
          </Box>
        </Modal>
      </Box>
    </>
  )
}

export default FormManageTemplateDetail
