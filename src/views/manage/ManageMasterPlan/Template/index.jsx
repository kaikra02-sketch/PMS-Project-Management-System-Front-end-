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
import Skeleton from '@mui/material/Skeleton'

import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'
import { getUser } from '@/utils/session'

const user = getUser()

const FormManageMasterPlan = () => {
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

  const showLoadingSwal = (title = 'Updating...', text = 'Please wait a moment') => {
    Swal.fire({
      title,
      text,
      allowOutsideClick: false,
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => {
        injectSwalStyle()
        Swal.showLoading()
      }
    })
  }

  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/templates/ListTemplates'

  const [rowsData, setRowsData] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    setLoading(true)
    try {
      const response = await fetch(API_URL)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const data = await response.json()

      const formatted = (Array.isArray(data) ? data : []).map((item, index) => ({
        No: index + 1,
        mt_id: item.mt_id,
        mt_name: item.mt_name,
        mt_status: item.mt_status,
        created_by: item.mt_created_by,
        created_at: item.mt_created_at,
        updated_by: item.mt_updated_by,
        updated_at: item.mt_updated_at,
        fullNameUpdate: `${item.mt_updated_by_firstname || ''} ${item.mt_updated_by_lastname || ''}`.trim(),
        avatar_created: `https://intranet.tbkk.co.th/employee_photos/${item.mt_created_by}.jpg`,
        avatar_updated: `https://intranet.tbkk.co.th/employee_photos/${item.mt_updated_by}.jpg`
      }))

      setRowsData(formatted)
    } catch (error) {
      console.error('Error fetching templates:', error)
      setRowsData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const refreshTable = async () => {
    const controller = new AbortController()
    await fetchData(controller.signal)
    setPage(0)
  }
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rowsData
    return rowsData.filter(r => `${r.No} ${r.mt_name} ${r.mt_status} ${r.updated_at}`.toLowerCase().includes(q))
  }, [rowsData, search])

  const paged = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage]
  )

  const handleChangePage = (_, newPage) => setPage(newPage)

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

  const handleExport = () => {
    const header = ['No', 'Template Name', 'Status', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filtered.map((r, idx) =>
        [idx + 1, `"${(r.mt_name || '').replace(/"/g, '""')}"`, r.mt_status || '', r.updated_at || ''].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'listTemplateDetail.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const [templateName, setTemplateName] = useState('')

  const handleSaveData = async () => {
    const name = templateName.trim()

    if (!name) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Template Name',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    const confirmResult = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Register',
      text: 'คุณต้องการบันทึก Template นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Register',
      cancelButtonText: 'Cancel',
      focusConfirm: true,
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => {
        injectSwalStyle()
        Swal.getConfirmButton()?.focus()
      }
    })

    if (!confirmResult.isConfirmed) return

    try {
      showLoadingSwal('Saving...', 'Please wait a moment')

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/template/InsertTemplate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mt_name: name,
          mt_created_by: user?.employeeID
        })
      })

      const raw = await response.text()
      let parsed = raw
      try {
        parsed = JSON.parse(raw)
      } catch {}

      const code =
        typeof parsed === 'number' ? parsed : typeof parsed === 'string' ? Number(parsed) : Number(parsed?.result ?? 5)

      Swal.close()

      if (code === 1) {
        await Swal.fire({
          icon: 'success',
          title: 'Saved',
          text: 'Template ถูกบันทึกเรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        setTemplateName('')
        fetchData() // ✅ refresh list
      } else if (code === 2) {
        Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Template ชื่อนี้อยู่แล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
      } else {
        Swal.fire({
          icon: 'error',
          title: 'บันทึกไม่สำเร็จ',
          text: 'ไม่สามารถบันทึก Template ได้',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
      }
    } catch (err) {
      console.error('InsertTemplate error =>', err)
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

  const handleToggleStatus = async row => {
    const currentStatus = (row.mt_status || '').toLowerCase()
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'

    const confirm = await Swal.fire({
      title: 'Confirm Update',
      text: `คุณต้องการเปลี่ยนสถานะเป็น "${newStatus}" ใช่หรือไม่?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      focusConfirm: true,
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => {
        injectSwalStyle()
        Swal.getConfirmButton()?.focus()
      }
    })

    if (!confirm.isConfirmed) return

    try {
      showLoadingSwal()

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/template/UpdateTemplateStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mt_id: row.mt_id,
          mt_status: newStatus,
          mt_updated_by: user?.employeeID
        })
      })

      if (!response.ok) throw new Error(`Failed update HTTP ${response.status}`)

      Swal.close()

      await Swal.fire({
        icon: 'success',
        title: 'Updated Successfully',
        text: `สถานะถูกเปลี่ยนเป็น "${newStatus}" แล้ว`,
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      fetchData()
    } catch (err) {
      console.error('updateTemplateStatus error =>', err)
      Swal.close()
      Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      fetchData()
    }
  }

  const [openEdit, setOpenEdit] = useState(false)
  const [editTemplateId, setEditTemplateId] = useState(null)
  const [editTemplateName, setEditTemplateName] = useState('')

  const handleOpenEdit = row => {
    setEditTemplateId(row.mt_id)
    setEditTemplateName(row.mt_name)
    setOpenEdit(true)
  }

  const handleCloseEdit = () => {
    setOpenEdit(false)
    setEditTemplateId(null)
    setEditTemplateName('')
  }

  const handleUpdateTemplate = async () => {
    if (!editTemplateName.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Template Name',
        confirmButtonText: 'OK',
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })
      return
    }

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: 'คุณต้องการแก้ไข Template นี้หรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      focusConfirm: true,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => {
        injectSwalStyle()
        Swal.getConfirmButton()?.focus()
      }
    })

    if (!confirm.isConfirmed) return

    try {
      showLoadingSwal()

      const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/template/UpdateTemplate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mt_id: editTemplateId,
          mt_name: editTemplateName.trim(),
          mt_updated_by: user?.employeeID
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
        await Swal.fire({
          icon: 'success',
          title: 'Updated',
          text: 'Template ถูกแก้ไขเรียบร้อยแล้ว',
          timer: 1200,
          showConfirmButton: false,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: injectSwalStyle
        })

        handleCloseEdit()
        fetchData()
        return
      }

      if (code === 2) {
        Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Template ชื่อนี้อยู่แล้ว',
          confirmButtonText: 'OK',
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: injectSwalStyle
        })
        return
      }

      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: 'ไม่สามารถแก้ไข Template ได้',
        confirmButtonText: 'OK',
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })
    } catch (err) {
      console.error('UpdateTemplate error =>', err)
      Swal.close()
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'เกิดข้อผิดพลาดขณะเชื่อมต่อเซิร์ฟเวอร์',
        confirmButtonText: 'OK',
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })
    }
  }

  // ✅ Skeleton rows (5 แถว / 5 คอลัมน์)
  const renderSkeletonRows = (rows = 5) => {
    return Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        {/* No */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>

        {/* Template Name */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={200} sx={{ mx: 'auto' }} />
        </td>

        {/* Status */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='rounded' width={90} height={26} sx={{ mx: 'auto' }} />
        </td>

        {/* Last Updated */}
        <td className='!plb-1'>
          <div className='flex items-center gap-3' style={{ justifyContent: 'center' }}>
            <Skeleton variant='circular' width={34} height={34} />
            <div className='flex flex-col'>
              <Skeleton variant='text' width={140} />
              <Skeleton variant='text' width={110} />
            </div>
          </div>
        </td>

        {/* Action */}
        <td className='!pb-1'>
          <div className='flex items-center gap-2' style={{ justifyContent: 'center' }}>
            <Skeleton variant='rounded' width={34} height={30} sx={{ borderRadius: '5px' }} />
            <Skeleton variant='rounded' width={34} height={30} sx={{ borderRadius: '5px' }} />
          </div>
        </td>
      </tr>
    ))
  }

  return (
    <>
      <Box sx={{ position: 'relative' }}>
        <Card style={{ borderRadius: '20px' }}>
          <Stack
            direction='row'
            alignItems='center'
            spacing={1.5}
            sx={{ mt: 1.5 }}
            style={{ padding: '15px 15px 15px 15px' }}
          >
            <i className='ri-checkbox-multiple-line text-[26px] ' />
            <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
              Form Register Template
            </Typography>
          </Stack>

          <Grid container spacing={3} style={{ padding: '0px 15px 0px 15px' }}>
            <Grid item xs={12} md={4.5}>
              <Box sx={{ display: 'flex', gap: 3 }}>
                <TextField
                  style={{ borderRadius: '50px' }}
                  fullWidth
                  size='small'
                  label={
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {templateName?.trim() ? (
                        <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                      ) : (
                        <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                      )}
                      <span>Fill Template Name</span>
                    </span>
                  }
                  value={templateName}
                  onChange={e => setTemplateName(e.target.value)}
                  sx={{ '& .MuiInputBase-input': { py: 2.5, fontSize: 15 }, borderRadius: 10 }}
                />
              </Box>
            </Grid>

            <Grid item xs={12} md={3}>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button
                  variant='contained'
                  sx={{
                    whiteSpace: 'nowrap',
                    px: 4,
                    borderRadius: 1,
                    fontWeight: 600,
                    background: '#506cd1',
                    py: 2.5,
                    gap: 1.5
                  }}
                  onClick={handleSaveData}
                >
                  <i className='ri-add-line text-[18px]' style={{ fontSize: 20 }} />
                  Register
                </Button>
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
                Template Data
              </Typography>
            </Stack>
          </Box>

          <Box
            sx={{
              display: 'flex',
              gap: 2,
              alignItems: 'center',
              justifyContent: 'space-between',
              px: 0,
              pt: 0,
              marginBottom: '10px'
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
          </Box>

          <div className='overflow-x-auto'>
            <table className={tableStyles.table}>
              <thead>
                <tr>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>No</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Template Name</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Status</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Last Updated</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  renderSkeletonRows(5)
                ) : paged.length > 0 ? (
                  paged.map((row, index) => (
                    <tr key={`${row.mt_id}-${index}`}>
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
                        <Chip
                          className='capitalize'
                          variant='tonal'
                          style={{ height: '31px', borderRadius: '35px' }}
                          color={getStatusColor(row.mt_status)}
                          label={getStatusLabel(row.mt_status)}
                          size='small'
                        />
                      </td>

                      <td className='!plb-1'>
                        <div
                          className='flex flex-col items-start justify-center gap-1'
                          style={{ alignItems: 'anchor-center' }}
                        >
                          <div className='flex items-center gap-3'>
                            <CustomAvatar src={row.avatar_updated} size={34} />
                            <div className='flex flex-col'>
                              <Typography color='text.primary' className='font-medium'>
                                {row.fullNameUpdate}
                              </Typography>
                              <Typography variant='body2' color='text.secondary'>
                                {formatDateTime(row.updated_at)}
                              </Typography>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className='!pb-1'>
                        <div className='flex items-center gap-2' style={{ justifyContent: 'center' }}>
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

                          <button
                            type='button'
                            className='text-textSecondary'
                            title='View / Edit'
                            style={{
                              textAlign: 'center',
                              background: '#ffb44d',
                              borderRadius: '5px',
                              padding: '5px 5px',
                              height: '30px',
                              marginTop: '-3px',
                              cursor: 'pointer',
                              color: '#ffffff',
                              boxShadow: '2px 2px 3px 0px #00000028'
                            }}
                            onClick={() => handleOpenEdit(row)}
                          >
                            <i className='ri-edit-box-line text-[20px]' />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5}>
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
              count={filtered.length}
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

        <Modal
          open={openEdit}
          onClose={handleCloseEdit}
          aria-labelledby='edit-template-title'
          aria-describedby='edit-template-description'
          sx={{ zIndex: theme => theme.zIndex.modal + 20 }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 450,
              bgcolor: '#fff',
              borderRadius: 2,
              p: 4
            }}
          >
            <Typography
              id='edit-template-title'
              variant='h5'
              fontWeight={700}
              sx={{ mb: 3, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
            >
              Edit Template
            </Typography>

            <Typography
              id='edit-template-description'
              sx={{ mb: 3, textAlign: 'center', pb: '25px', color: '#545454', fontSize: '1.025rem' }}
            >
              Edit template as per your requirements.
            </Typography>

            <TextField
              fullWidth
              size='small'
              label={
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {editTemplateName?.trim() ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Fill Template Name</span>
                </span>
              }
              value={editTemplateName}
              onChange={e => setEditTemplateName(e.target.value)}
              sx={{ '& .MuiInputBase-input': { py: 2.6, color: '#545454' }, borderRadius: 1, mb: 3 }}
            />

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button
                variant='contained'
                color='primary'
                onClick={handleUpdateTemplate}
                disabled={!editTemplateName.trim()}
              >
                Update
              </Button>
              <Button variant='outlined' color='secondary' onClick={handleCloseEdit}>
                Cancel
              </Button>
            </Box>
          </Box>
        </Modal>
      </Box>
    </>
  )
}

export default FormManageMasterPlan
