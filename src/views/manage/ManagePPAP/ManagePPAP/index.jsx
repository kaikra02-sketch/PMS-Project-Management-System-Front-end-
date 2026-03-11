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

const FormManagePPAP = () => {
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
        box-shadow:0px 0px 0px 0px #ffffff59;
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

  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/managePPAP/ListPPAPItems'
  const [rowsData, setRowsData] = useState([])
  const [loading, setLoading] = useState(true) // ✅ เข้าหน้าปุ๊บมี Skeleton
  const [error, setError] = useState(null)

  const fetchData = async signal => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(API_URL, signal ? { signal } : undefined)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()

      const formatted = (Array.isArray(data) ? data : []).map((item, index) => ({
        id: item.mpi_id ?? index + 1,
        ppapNo: item.mpi_id ?? '-',
        ppapName: item.mpi_name ?? '-',
        status: item.mpi_status ?? 'inactive',
        updated_at: item.mpi_updated_at ?? null,
        fullNameUpdate: `${item.mpi_updated_by_firstname ?? ''} ${item.mpi_updated_by_lastname ?? ''}`.trim() || '-',
        avatarSrcUpdate: item.mpi_updated_by
          ? `https://intranet.tbkk.co.th/employee_photos/${item.mpi_updated_by}.jpg`
          : `https://intranet.tbkk.co.th/employee_photos/unknown.jpg`
      }))

      setRowsData(formatted)
    } catch (e) {
      if (e?.name !== 'AbortError') {
        console.error('ListPPAPItems error =>', e)
        setRowsData([])
        setError(e?.message || 'Fetch error')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    return () => controller.abort()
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

    return rowsData.filter(r =>
      `${r.ppapNo} ${r.ppapName} ${r.status} ${r.fullNameUpdate} ${r.updated_at ?? ''}`.toLowerCase().includes(q)
    )
  }, [rowsData, search])

  const paged = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage]
  )

  useEffect(() => setPage(0), [search])

  const handleChangePage = (_, newPage) => setPage(newPage)

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

  const csvEscape = v => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  const handleExport = () => {
    const header = ['No', 'PPAP Name', 'Status', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filtered.map((r, idx) =>
        [idx + 1, csvEscape(r.ppapName), csvEscape(r.status), csvEscape(r.updated_at)].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listPPAPDetail.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleToggleStatus = async row => {
    const currentStatus = (row.status || '').toLowerCase()
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: `คุณต้องการเปลี่ยนสถานะเป็น "${newStatus}" ใช่หรือไม่?`,
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirm.isConfirmed) return

    try {
      showLoadingSwal('Updating...', 'Please wait a moment')

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/managePPAP/UpdatePPAPItemStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mpi_id: row.id,
          mpi_status: newStatus,
          mpi_updated_by: user?.employeeID
        })
      })

      const raw = await response.text()
      if (!response.ok) throw new Error(raw)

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

      // ✅ refresh พร้อม skeleton
      await refreshTable()
    } catch (err) {
      console.error('UpdatePPAPItemStatus error =>', err)
      Swal.close()

      await Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    }
  }

  const [PPAPName, setPPAPName] = useState('')

  const handleSaveData = async () => {
    const name = (PPAPName || '').trim()

    if (!name) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก PPAP Name',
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
      text: 'คุณต้องการบันทึก PPAP นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Register',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirmResult.isConfirmed) return

    try {
      showLoadingSwal('Saving...', 'Please wait a moment')

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/managePPAP/InsertPPAPItem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mpi_name: name,
          mpi_created_by: user?.employeeID
        })
      })

      const raw = await response.text()
      if (!response.ok) throw new Error(`HTTP ${response.status} | ${raw}`)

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
          text: 'PPAP ถูกบันทึกเรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
        setPPAPName('')
        await refreshTable()
        return
      }

      if (code === 2) {
        await Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี PPAP ชื่อนี้อยู่แล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
        return
      }

      await Swal.fire({
        icon: 'error',
        title: 'บันทึกไม่สำเร็จ',
        text: 'ไม่สามารถบันทึก PPAP ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    } catch (err) {
      console.error('InsertPPAPItem error =>', err)
      Swal.close()
      await Swal.fire({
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

  const [openEdit, setOpenEdit] = useState(false)
  const [editData, setEditData] = useState(null)
  const [editPPAPName, setEditPPAPName] = useState('')

  const handleOpenEdit = row => {
    setEditData(row)
    setEditPPAPName(row.ppapName ?? row.mpi_name ?? '')
    setOpenEdit(true)
  }

  const handleCloseEdit = () => {
    setOpenEdit(false)
    setEditData(null)
    setEditPPAPName('')
  }

  const handleUpdatePPAP = async () => {
    const mpiId = editData?.id ?? editData?.mpi_id
    const name = (editPPAPName || '').trim()

    if (!mpiId) {
      await Swal.fire({
        icon: 'error',
        title: 'ไม่พบข้อมูล',
        text: 'ไม่พบ mpi_id ของรายการที่ต้องการแก้ไข',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!name) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก PPAP Name',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: 'คุณต้องการบันทึกการแก้ไข PPAP นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirm.isConfirmed) return

    try {
      showLoadingSwal('Updating...', 'Please wait a moment')

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/managePPAP/UpdatePPAPItem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mpi_id: mpiId,
          mpi_name: name,
          mpi_updated_by: user?.employeeID
        })
      })

      const raw = await response.text()
      if (!response.ok) throw new Error(`HTTP ${response.status} | ${raw}`)

      let parsed = raw
      try {
        parsed = JSON.parse(raw)
      } catch {}

      const code =
        typeof parsed === 'number' ? parsed : typeof parsed === 'string' ? Number(parsed) : Number(parsed?.result ?? 1)

      Swal.close()

      if (code === 1) {
        await Swal.fire({
          icon: 'success',
          title: 'Updated',
          text: 'PPAP ถูกแก้ไขเรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
        handleCloseEdit()
        await refreshTable()
        return
      }

      if (code === 2) {
        await Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี PPAP ชื่อนี้อยู่แล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
        return
      }

      await Swal.fire({
        icon: 'error',
        title: 'อัปเดตไม่สำเร็จ',
        text: 'ไม่สามารถอัปเดต PPAP ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    } catch (err) {
      console.error('UpdatePPAPItem error =>', err)
      Swal.close()
      await Swal.fire({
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

  // ✅ Skeleton 5 rows / 5 cols
  const renderSkeletonRows = (rows = 5) =>
    Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <div className='flex gap-2 items-center'>
            <Skeleton variant='circular' width={22} height={22} />
            <Skeleton variant='text' width={260} />
          </div>
        </td>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='rounded' width={90} height={26} sx={{ mx: 'auto', borderRadius: 999 }} />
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
          <div className='flex items-center gap-2' style={{ justifyContent: 'center' }}>
            <Skeleton variant='rounded' width={34} height={30} sx={{ borderRadius: '5px' }} />
            <Skeleton variant='rounded' width={34} height={30} sx={{ borderRadius: '5px' }} />
          </div>
        </td>
      </tr>
    ))

  return (
    <>
      <Box sx={{ position: 'relative' }}>
        <Box>
          <Card style={{ borderRadius: 20 }}>
            <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }} style={{ padding: '15px' }}>
              <i className='ri-checkbox-multiple-line text-[26px] ' />
              <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
                Form Register PPAP
              </Typography>
            </Stack>

            <Grid container spacing={3} style={{ padding: '0px 15px 0px 15px' }}>
              <Grid item xs={12} md={4}>
                <Box sx={{ display: 'flex', gap: 3 }}>
                  <TextField
                    style={{ borderRadius: 25 }}
                    fullWidth
                    size='small'
                    label={
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {PPAPName?.trim() ? (
                          <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                        ) : (
                          <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                        )}
                        <span>Fill PPAP Name</span>
                      </span>
                    }
                    value={PPAPName}
                    onChange={e => setPPAPName(e.target.value)}
                    sx={{ '& .MuiInputBase-input': { py: 2.5, fontSize: 15 }, borderRadius: 1 }}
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
                      py: 2.4,
                      gap: 1.5,
                      background: '#506cd1'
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
                  PPAP Detail Data
                </Typography>
              </Stack>
            </Box>

            <Box
              sx={{
                display: 'flex',
                gap: 2,
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '10px'
              }}
              style={{ padding: '0px 15px 6px 15px' }}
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
                disabled={loading}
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

            {error && <Box sx={{ px: 2, pb: 1, color: 'error.main', fontSize: 13 }}>Error: {error}</Box>}

            <div className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                  <tr>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>No</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>PPAP Name</th>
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
                      <tr key={`${row.id ?? index}`}>
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {page * rowsPerPage + index + 1}
                          </Typography>
                        </td>

                        <td className='!plb-1'>
                          <div className='flex gap-2'>
                            <i className='ri-info-card-fill text-primary text-[22px]' />
                            <Typography color='text.primary' className='font-medium'>
                              {row.ppapNo + '. ' + row.ppapName}
                            </Typography>
                          </div>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Chip
                            className='capitalize'
                            variant='tonal'
                            style={{ height: '31px', borderRadius: '35px' }}
                            color={getStatusColor(row.status)}
                            label={getStatusLabel(row.status)}
                            size='small'
                          />
                        </td>

                        <td className='!plb-1'>
                          <div className='flex flex-col items-start justify-center gap-1 items-center'>
                            <div className='flex items-center gap-3'>
                              <CustomAvatar src={row.avatarSrcUpdate} size={34} />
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
        </Box>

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
              label={
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {editPPAPName?.trim() ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Fill PPAP Name</span>
                </span>
              }
              value={editPPAPName}
              onChange={e => setEditPPAPName(e.target.value)}
              sx={{ '& .MuiInputBase-input': { py: 2.6, color: '#545454' }, borderRadius: 1, mb: 3 }}
            />

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button variant='contained' color='primary' onClick={handleUpdatePPAP} disabled={!editPPAPName.trim()}>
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

export default FormManagePPAP
