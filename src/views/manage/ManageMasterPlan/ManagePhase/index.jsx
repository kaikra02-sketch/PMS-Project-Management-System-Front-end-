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
const FormManagePhase = () => {
  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/managePhase/ListProjectPhases'
  const [rowsData, setRowsData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const fetchData = async signal => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(API_URL, { signal })

      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = await response.json()

      const formatted = (Array.isArray(data) ? data : []).map((item, index) => ({
        id: item.mpp_id ?? item.id ?? index + 1,
        mpp_id: item.mpp_id ?? item.id ?? null,
        mmpNo: item.mpp_order ?? item.phase_no ?? null,
        mmpName: item.mpp_name ?? item.phase_name ?? '-',
        status: item.mpp_status ?? item.status ?? 'inactive',
        updated_at: item.mpp_updated_at ?? item.updated_at ?? null,
        fullNameUpdate: `${item.mpp_updated_by_firstname || ''} ${item.mpp_updated_by_lastname || ''}`.trim() || '-',
        avatarSrcUpdate: item.mpp_updated_by
          ? `https://intranet.tbkk.co.th/employee_photos/${item.mpp_updated_by}.jpg`
          : `https://intranet.tbkk.co.th/employee_photos/unknown.jpg`
      }))
      setRowsData(formatted)
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Error fetching phases:', err)
        setRowsData([])
        setError(err?.message || 'Fetch error')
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rowsData

    return rowsData.filter(r =>
      `${r.mmpNo ?? ''} ${r.mmpName ?? ''} ${r.status ?? ''} ${r.fullNameUpdate ?? ''} ${r.updated_at ?? ''}`
        .toLowerCase()
        .includes(q)
    )
  }, [rowsData, search])

  const paged = useMemo(() => {
    const start = page * rowsPerPage
    return filtered.slice(start, start + rowsPerPage)
  }, [filtered, page, rowsPerPage])

  const csvEscape = value => {
    const s = value === null || value === undefined ? '' : String(value)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  const handleExport = () => {
    const header = ['No', 'Phase No', 'Phase Name', 'Status', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filtered.map((r, idx) =>
        [idx + 1, csvEscape(r.mmpNo), csvEscape(r.mmpName), csvEscape(r.status), csvEscape(r.updated_at)].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listProjectPhasesDetail.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()

    URL.revokeObjectURL(url)
  }

  const handleChangePage = (_, newPage) => setPage(newPage)

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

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

  // ✅ Skeleton 5 rows / 6 cols
  const renderSkeletonRows = (rows = 5) => {
    return Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='rounded' width={32} height={32} sx={{ mx: 'auto', borderRadius: '25%' }} />
        </td>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={220} sx={{ mx: 'auto' }} />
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
          <div className='flex items-center gap-2' style={{ justifyContent: 'center' }}>
            <Skeleton variant='rounded' width={34} height={30} sx={{ borderRadius: '5px' }} />
            <Skeleton variant='rounded' width={34} height={30} sx={{ borderRadius: '5px' }} />
          </div>
        </td>
      </tr>
    ))
  }

  const [phaseName, setPhaseName] = useState('')

  const handleSaveData = async () => {
    const name = phaseName.trim()

    if (!name) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Phase Name',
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
      text: 'คุณต้องการบันทึก Project Phase นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Register',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirmResult.isConfirmed) return

    let code = 5

    try {
      showLoadingSwal('Saving...', 'Please wait a moment')

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/managePhase/InsertProjectPhase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mpp_name: name,
          mpp_created_by: user?.employeeID
        })
      })

      const raw = await response.text()
      if (!response.ok) throw new Error(`HTTP ${response.status} | ${raw}`)

      let parsed = raw
      try {
        parsed = JSON.parse(raw)
      } catch {}

      code =
        typeof parsed === 'number' ? parsed : typeof parsed === 'string' ? Number(parsed) : Number(parsed?.result ?? 5)
    } catch (err) {
      console.error('InsertProjectPhase error =>', err)
      Swal.close()
      await Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    } finally {
      Swal.close()
    }

    if (code === 1) {
      await Swal.fire({
        icon: 'success',
        title: 'Saved',
        text: 'Project Phase ถูกบันทึกเรียบร้อยแล้ว',
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      setPhaseName('')
      await refreshTable()
      return
    }

    if (code === 2) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลซ้ำ',
        text: 'มี Project Phase ชื่อนี้อยู่แล้ว',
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
      text: 'ไม่สามารถบันทึก Project Phase ได้',
      confirmButtonText: 'OK',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })
  }

  const handleToggleStatus = async row => {
    const currentStatus = String(row.status ?? '').toLowerCase()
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
      showLoadingSwal('Updating...', 'Please wait a moment')

      const response = await fetch(
        'http://192.168.161.79:5010/apiTrackingSystem/managePhase/UpdateProjectPhaseStatus',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mpp_id: row.id,
            mpp_status: newStatus,
            mpp_updated_by: user?.employeeID
          })
        }
      )

      const raw = await response.text()
      if (!response.ok) throw new Error(`HTTP ${response.status} | ${raw}`)

      // ✅ update UI ทันที
      setRowsData(prev => prev.map(item => (item.id === row.id ? { ...item, status: newStatus } : item)))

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

      refreshTable()
    } catch (err) {
      console.error('UpdateProjectPhaseStatus error =>', err)
      Swal.close()

      Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    }
  }

  const [openEdit, setOpenEdit] = useState(false)
  const [editData, setEditData] = useState(null)
  const [editPhaseName, setEditPhaseName] = useState('')
  const [editPhaseOrder, setEditPhaseOrder] = useState('')

  const handleOpenEdit = row => {
    setEditData(row)
    setEditPhaseName(row.mmpName ?? '')
    setEditPhaseOrder(String(row.mmpNo ?? ''))
    setOpenEdit(true)
  }

  const handleCloseEdit = () => {
    setOpenEdit(false)
    setEditData(null)
    setEditPhaseName('')
    setEditPhaseOrder('')
  }

  const handleUpdatePhase = async () => {
    const id = editData?.mpp_id ?? editData?.id
    const name = (editPhaseName || '').trim()
    const orderNo = Number(editPhaseOrder)

    if (!id) {
      Swal.fire({
        icon: 'error',
        title: 'ไม่พบข้อมูล',
        text: 'ไม่พบ mpp_id ของรายการที่ต้องการแก้ไข',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!name) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Phase Name',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!Number.isFinite(orderNo) || orderNo <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Phase Order No',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: 'คุณต้องการบันทึกการแก้ไข Project Phase นี้หรือไม่',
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

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/managePhase/UpdateProjectPhase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mpp_id: id,
          mpp_name: name,
          mpp_order: orderNo,
          mpp_updated_by: user?.employeeID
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
          text: 'แก้ไข Project Phase เรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        handleCloseEdit()
        refreshTable()
        return
      }

      if (code === 2) {
        await Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Project Phase ชื่อนี้อยู่แล้ว',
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
        text: 'ไม่สามารถอัปเดต Project Phase ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    } catch (err) {
      console.error('UpdateProjectPhase error =>', err)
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
              <i className='ri-checkbox-multiple-line text-[26px] ' />
              <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
                Form Register Phase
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
                        {phaseName?.trim() ? (
                          <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                        ) : (
                          <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                        )}
                        <span>Fill Phase Name</span>
                      </span>
                    }
                    value={phaseName}
                    onChange={e => setPhaseName(e.target.value)}
                    sx={{ '& .MuiInputBase-input': { py: 2.5, fontSize: 15 }, borderRadius: 1 }}
                  />
                </Box>
              </Grid>

              <Grid item xs={12} md={2}>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Button
                    variant='contained'
                    sx={{
                      whiteSpace: 'nowrap',
                      px: 4,
                      borderRadius: 1,
                      fontWeight: 600,
                      py: 2.5,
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
                  Phase Data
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
              style={{ padding: '0px 15px 0px 15px' }}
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

            {error && <Box sx={{ px: 2, pb: 1, color: 'error.main', fontSize: 13 }}>Error: {error}</Box>}

            <div className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                  <tr>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>No</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Phase No</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Phase Name</th>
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
                      <tr key={row.id}>
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {page * rowsPerPage + index + 1}
                          </Typography>
                        </td>

                        <td className='!plb-1'>
                          <div className='flex gap-2 items-center' style={{ justifyContent: 'center' }}>
                            <div
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: '25%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 600,
                                color: '#ffffff',
                                fontSize: 14,
                                background: '#4f66d0',
                                boxShadow: '2px 2px 4px 0px #0000002e'
                              }}
                            >
                              {row.mmpNo}
                            </div>
                          </div>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {row.mmpName}
                          </Typography>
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
                          <div
                            className='flex flex-col items-start justify-center gap-1'
                            style={{ alignItems: 'anchor-center' }}
                          >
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
          aria-labelledby='edit-permission-title'
          aria-describedby='edit-permission-description'
          sx={{ zIndex: theme => theme.zIndex.modal + 20 }}
          BackdropProps={{
            sx: { backdropFilter: 'blur(0px)', backgroundColor: 'rgba(255, 255, 255, 0.6)' }
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 500,
              bgcolor: 'background.paper',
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
              Edit Phase
            </Typography>

            <Typography
              id='edit-template-description'
              sx={{ mb: 3, textAlign: 'center', pb: '25px', color: '#545454', fontSize: '1.025rem' }}
            >
              Edit phase as per your requirements.
            </Typography>

            <TextField
              fullWidth
              size='small'
              label={
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {editPhaseName?.trim() ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Fill Phase Name</span>
                </span>
              }
              value={editPhaseName}
              onChange={e => setEditPhaseName(e.target.value)}
              sx={{ mb: 3, '& .MuiInputBase-input': { py: 2.9, fontSize: 14 } }}
            />

            <TextField
              fullWidth
              size='small'
              type='number'
              inputProps={{ min: 1 }}
              label={
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {editPhaseOrder?.trim() ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Fill Phase Order</span>
                </span>
              }
              value={editPhaseOrder}
              onChange={e => setEditPhaseOrder(e.target.value)}
              sx={{ mb: 3, '& .MuiInputBase-input': { py: 2.9, fontSize: 14 } }}
            />

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button
                variant='contained'
                color='primary'
                onClick={handleUpdatePhase}
                disabled={!editPhaseName.trim() || !editPhaseOrder}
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

export default FormManagePhase
