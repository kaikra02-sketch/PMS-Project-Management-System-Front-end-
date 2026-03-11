'use client'

import { useEffect, useMemo, useState, React } from 'react'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import TablePagination from '@mui/material/TablePagination'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Modal from '@mui/material/Modal'

import Swal from 'sweetalert2'

import { getUser } from '@/utils/session'
import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'
import Skeleton from '@mui/material/Skeleton'
const user = getUser()
const ManagePermissionGroup = () => {
  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/permission/ListPermissionGroups'
  const [rowsData, setRowsData] = useState([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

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
      customClass: {
        popup: 'swal2-blur-overlay'
      },
      didOpen: () => {
        injectSwalStyle()
        Swal.showLoading()
      }
    })
  }
  const [loading, setLoading] = useState(true)

  const fetchData = async signal => {
    setLoading(true)
    try {
      const response = await fetch(API_URL, { signal })

      if (!response.ok) {
        const t = await response.text().catch(() => '')
        throw new Error(`HTTP ${response.status} ${t}`)
      }

      const data = await response.json()

      const formatted = (Array.isArray(data) ? data : []).map((item, index) => ({
        id: item.spg_id,
        spgName: item.spg_name,
        spgStatus: item.spg_status,
        spgUpdatedBy: item.spg_updated_by,
        spgUpdatedAt: item.spg_updated_at,
        No: index + 1,
        avatarSrcUpdate: `https://intranet.tbkk.co.th/employee_photos/${item.spg_updated_by}.jpg`,
        fullNameUpdate: `${item.spg_updated_by_firstname} ${item.spg_updated_by_lastname}`
      }))

      setRowsData(formatted)
    } catch (error) {
      if (error?.name !== 'AbortError') {
        console.error('Error fetching permission groups:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)

    return () => controller.abort()
  }, [API_URL])

  const handleToggleStatus = async row => {
    const currentStatus = (row.spgStatus || '').toLowerCase()
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'

    const confirm = await Swal.fire({
      title: 'Confirm Update',
      text: `คุณต้องการเปลี่ยนสถานะเป็น "${newStatus}" ใช่หรือไม่?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      focusConfirm: true, // ✅ Enter ได้เลย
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

      const response = await fetch(
        'http://192.168.161.79:5010/apiTrackingSystem/permission/UpdatePermissionGroupStatus',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            spg_id: row.id,
            spg_status: newStatus,
            spg_updated_by: user?.employeeID
          })
        }
      )

      if (!response.ok) {
        const t = await response.text().catch(() => '')
        throw new Error(`Failed update: HTTP ${response.status} ${t}`)
      }

      // ✅ อัปเดต state ให้ถูก field ทันที (UI จะเปลี่ยนทันที)
      setRowsData(prev => prev.map(item => (item.id === row.id ? { ...item, spgStatus: newStatus } : item)))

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

      // ✅ refresh ใหม่ (เรียกได้แล้ว เพราะ fetchData อยู่ top-level)
      await fetchData()
    } catch (err) {
      console.error('updateUserStatus error =>', err)
      Swal.close()

      await Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      await fetchData()
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    if (!q) return rowsData

    return rowsData.filter(r => `${r.No} ${r.spgName} ${r.spgStatus} ${r.spgUpdatedAt}`.toLowerCase().includes(q))
  }, [rowsData, search])

  const paged = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage]
  )

  const handleChangePage = (event, newPage) => {
    setPage(newPage)
  }

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

  const handleExport = () => {
    const header = ['No', 'Permission Group Name', 'Status', 'Last Updated']
    const csvRows = [header.join(','), ...filtered.map(r => [r.No, r.spgName, r.spgStatus, r.spgUpdatedAt].join(','))]
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listPermissionGroupDetail.csv'
    a.click()
    URL.revokeObjectURL(url)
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

  const [openAddGroup, setOpenAddGroup] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const [openEditGroup, setOpenEditGroup] = useState(false)
  const [editingGroupId, setEditingGroupId] = useState(null)
  const [editGroupName, setEditGroupName] = useState('')

  const handleOpenAddGroup = () => {
    setNewGroupName('')
    setOpenAddGroup(true)
  }

  const handleCloseAddGroup = () => {
    setOpenAddGroup(false)
    setNewGroupName('')
  }

  const handleOpenEdit = row => {
    // alert(row.id)
    setEditingGroupId(row.id)
    setEditGroupName(row.spgName || '')
    setOpenEditGroup(true)
  }

  const handleCloseEditGroup = () => {
    setOpenEditGroup(false)
    setEditingGroupId(null)
    setEditGroupName('')
  }

  const handleSavePermissionGroupName = async () => {
    const name = newGroupName.trim()

    if (!name) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอกชื่อ Permission Group',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => injectSwalStyle()
      })

      return
    }

    const englishNumberRegex = /^[A-Za-z0-9 ]+$/

    if (!englishNumberRegex.test(name)) {
      Swal.fire({
        icon: 'error',
        title: 'รูปแบบไม่ถูกต้อง',
        text: 'กรุณากรอกเฉพาะภาษาอังกฤษและตัวเลขเท่านั้น',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => injectSwalStyle()
      })

      return
    }

    let resultCode = 5

    const confirmResult = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Register',
      text: 'คุณต้องการบันทึก Permission Group นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Register',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirmResult.isConfirmed) {
      // ถ้ากด "ยกเลิก" ก็ไม่ต้องทำอะไรต่อ (user cancelled)
      return
    }

    try {
      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/permission/InsertPermissionGroup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spg_name: name,
          spg_created_by: user?.employeeID
        })
      })

      const raw = await response.text()

      // console.log('InsertPermissionGroup raw =>', raw)

      let parsed = raw

      try {
        parsed = JSON.parse(raw)
      } catch {}

      if (typeof parsed === 'number') {
        resultCode = parsed
      } else if (typeof parsed === 'string') {
        resultCode = Number(parsed)
      } else if (parsed && typeof parsed === 'object' && 'result' in parsed) {
        const v = parsed.result

        resultCode = typeof v === 'string' ? Number(v) : Number(v ?? 5)
      }
    } catch (err) {
      console.error('InsertPermissionGroup network error =>', err)
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => injectSwalStyle()
      })

      return
    }

    // console.log('InsertPermissionGroup resultCode =>', resultCode)

    if (resultCode === 1) {
      Swal.fire({
        icon: 'success',
        title: 'Saved',
        text: 'Permission Group ถูกเพิ่มเรียบร้อย',
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => injectSwalStyle()
      })

      if (typeof fetchData === 'function') {
        fetchData()
      }

      setOpenAddGroup(false)
    } else if (resultCode === 2) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลซ้ำ',
        text: 'มี Permission Group ชื่อนี้อยู่ในระบบแล้ว',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => injectSwalStyle()
      })

      if (typeof fetchData === 'function') {
        fetchData()
      }
    } else {
      Swal.fire({
        icon: 'error',
        title: 'เพิ่มข้อมูลไม่สำเร็จ',
        text: 'ไม่สามารถเพิ่ม Permission Group ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => injectSwalStyle()
      })

      if (typeof fetchData === 'function') {
        fetchData()
      }
    }
  }

  const handleUpdatePermissionGroupName = async () => {
    const name = editGroupName.trim()

    if (!name) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอกชื่อ Permission Group',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      return
    }

    const englishNumberRegex = /^[A-Za-z0-9 ]+$/

    if (!englishNumberRegex.test(name)) {
      Swal.fire({
        icon: 'error',
        title: 'รูปแบบไม่ถูกต้อง',
        text: 'กรุณากรอกเฉพาะภาษาอังกฤษและตัวเลขเท่านั้น',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      return
    }

    const confirmResult = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: 'คุณต้องการเปลี่ยน Permission Group นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirmResult.isConfirmed) {
      // ถ้ากด "ยกเลิก" ก็ไม่ต้องทำอะไรต่อ (user cancelled)
      return
    }

    try {
      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/permission/UpdatePermissionGroup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spg_id: editingGroupId,
          spg_name: name,
          spg_updated_by: user?.employeeID
        })
      })

      const raw = await response.text()

      // console.log('UpdatePermissionGroup raw =>', raw)

      let result = raw

      try {
        result = JSON.parse(raw)
      } catch {}

      const code =
        typeof result === 'number' ? result : typeof result === 'string' ? Number(result) : Number(result?.result ?? 5)

      if (code === 1) {
        Swal.fire({
          icon: 'success',
          title: 'Updated',
          text: 'Permission Group ถูกแก้ไขเรียบร้อยแล้ว',
          timer: 1200,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        if (typeof fetchData === 'function') fetchData()
        setOpenEditGroup(false)
        setEditingGroupId(null)
      } else if (code === 2) {
        Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Permission Group ชื่อนี้อยู่แล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        if (typeof fetchData === 'function') fetchData()
      } else {
        Swal.fire({
          icon: 'error',
          title: 'แก้ไขไม่สำเร็จ',
          text: 'ไม่สามารถแก้ไข Permission Group ได้',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
      }
    } catch (err) {
      console.error('UpdatePermissionGroup error =>', err)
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
  const renderSkeletonRows = (rows = 5) => {
    return Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        {/* No */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>

        {/* Permission Group Name */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={160} sx={{ mx: 'auto' }} />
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
      <Card style={{ borderRadius: '20px' }}>
        <Box sx={{ mb: 4 }} style={{ padding: '15px 0px 0px 0px' }}>
          <Stack
            direction='row'
            alignItems='center'
            spacing={1.5}
            sx={{
              mt: 1.5,
              pb: 4,
              justifyContent: 'center',
              borderBottom: '1px dotted #7f7f7f60'
            }}
          >
            <i className='ri-table-alt-line text-[26px] ' />
            <Typography variant='h5' component='span' fontWeight={600}>
              Permission Group Data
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
          <Button variant='outlined' color='secondary' onClick={handleExport}>
            <i className='ri-upload-2-line text-[20px] me-2'></i> Export
          </Button>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2
            }}
          >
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
                    <i className='ri-search-line text-[18px]'></i>
                  </Box>
                )
              }}
              sx={{ minWidth: { xs: '100%', sm: 280 } }}
            />
            <Button
              variant='contained'
              onClick={handleOpenAddGroup}
              sx={{
                borderRadius: '5px',
                px: 3,
                boxShadow: '0px 0px 0px rgba(124, 77, 255, 0.4)',
                background: '#506cd1',
                textTransform: 'none',
                fontWeight: 600,
                gap: 1.5
              }}
            >
              <i className='ri-add-line text-[18px]' style={{ fontSize: 20 }}></i>
              Register Permission Group
            </Button>
          </Box>
        </Box>
        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>No</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Permission Group Name</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Status</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Last Updated</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {/* ✅ Loading -> Skeleton */}
              {loading ? (
                renderSkeletonRows(Math.min(rowsPerPage, 5))
              ) : (
                <>
                  {paged.map((row, index) => (
                    <tr key={`${row.No}-${index}`}>
                      <td className='!plb-1' style={{ textAlign: 'center' }}>
                        <Typography color='text.primary' className='font-medium'>
                          {row.No}
                        </Typography>
                      </td>

                      <td className='!plb-1' style={{ textAlign: 'center' }}>
                        <Typography color='text.primary' className='font-medium'>
                          {row.spgName}
                        </Typography>
                      </td>

                      <td className='!plb-1' style={{ textAlign: 'center' }}>
                        <Chip
                          className='capitalize'
                          variant='tonal'
                          style={{ height: '31px', borderRadius: '35px' }}
                          color={getStatusColor(row.spgStatus)}
                          label={getStatusLabel(row.spgStatus)}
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
                                {formatDateTime(row.spgUpdatedAt)}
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
                            title='Disable / Delete'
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
                  ))}

                  {paged.length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        <Box sx={{ p: 3, textAlign: 'center', opacity: 0.7 }}>No data</Box>
                      </td>
                    </tr>
                  )}
                </>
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
        open={openAddGroup}
        onClose={handleCloseAddGroup}
        aria-labelledby='add-permission-group-title'
        aria-describedby='add-permission-group-description'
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
            boxShadow: 24,
            p: 4
          }}
          style={{ boxShadow: '0px 0px 0px 0px #ffffff59' }}
        >
          <Typography
            id='add-permission-group-title'
            variant='h5'
            fontWeight={700}
            sx={{ mb: 1, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
          >
            Register Permission Group
          </Typography>

          <Typography
            id='add-permission-group-description'
            sx={{
              mb: 3,
              color: 'text.secondary',
              textAlign: 'center',
              py: '5px',
              pb: '25px',
              color: '#545454'
            }}
          >
            Create a new permission group name for the system.
          </Typography>

          <TextField
            fullWidth
            label={
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {newGroupName?.trim() ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Fill Permission Group Name</span>
              </span>
            }
            value={newGroupName}
            onChange={e => setNewGroupName(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { py: 4, color: '#545454' },
              borderRadius: 1,
              marginBottom: '10px'
            }}
            style={{ color: '#545454' }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
            <Button variant='contained' onClick={handleSavePermissionGroupName} disabled={!newGroupName.trim()}>
              Save
            </Button>
            <Button variant='outlined' color='secondary' onClick={handleCloseAddGroup}>
              Cancel
            </Button>
          </Box>
        </Box>
      </Modal>
      <Modal
        open={openEditGroup}
        onClose={handleCloseEditGroup}
        aria-labelledby='edit-permission-group-title'
        aria-describedby='edit-permission-group-description'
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
            boxShadow: 24,
            p: 4
          }}
          style={{ boxShadow: '0px 0px 0px 0px #ffffff59' }}
        >
          <Typography
            id='edit-permission-group-title'
            variant='h5'
            fontWeight={700}
            sx={{ mb: 1, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
          >
            Edit Permission Group
          </Typography>

          <Typography
            id='edit-permission-group-description'
            sx={{
              mb: 3,
              color: 'text.secondary',
              textAlign: 'center',
              py: '5px',
              pb: '25px',
              color: '#545454'
            }}
          >
            Edit permission group name for the system.
          </Typography>

          <TextField
            fullWidth
            label={
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {editGroupName?.trim() ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Fill Permission Group Name</span>
              </span>
            }
            value={editGroupName}
            onChange={e => setEditGroupName(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { mb: 1, py: 2.6, color: '#545454', borderColor: '#fff' },
              borderRadius: 1,
              marginBottom: '10px'
            }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
            <Button variant='contained' onClick={handleUpdatePermissionGroupName} disabled={!editGroupName.trim()}>
              Update
            </Button>
            <Button variant='outlined' color='secondary' onClick={handleCloseEditGroup}>
              Cancel
            </Button>
          </Box>
        </Box>
      </Modal>
    </>
  )
}

export default ManagePermissionGroup
