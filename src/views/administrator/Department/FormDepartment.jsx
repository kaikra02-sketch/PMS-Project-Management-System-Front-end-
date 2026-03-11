'use client'

import { useEffect, useMemo, useState, React } from 'react'

import Link from 'next/link'

import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import Chip from '@mui/material/Chip'

import TablePagination from '@mui/material/TablePagination'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Modal from '@mui/material/Modal'
import Skeleton from '@mui/material/Skeleton'
import Swal from 'sweetalert2'

import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'
import { getUser } from '@/utils/session'

const user = getUser()

const FormDepartment = () => {
  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/departments/ListDepartments'
  const UPDATE_STATUS_API = 'http://192.168.161.79:5010/apiTrackingSystem/department/UpdateDepartmentStatus'
  const UPDATE_DEPT_API = 'http://192.168.161.79:5010/apiTrackingSystem/department/UpdateDepartment'
  const [rowsData, setRowsData] = useState([])
  const [loading, setLoading] = useState(true)

  const injectSwalStyle = () => {
    const styleId = 'swal-global-style'

    if (document.getElementById(styleId)) return
    const styleTag = document.createElement('style')

    styleTag.id = styleId
    styleTag.innerHTML = `
      .swal2-container {
        z-index: 999999 !important;
        background-color: #132849d4 !important;
      }
      .swal2-blur-overlay {
        z-index: 1000000 !important;
        border: 1px solid #eeeeee;
        border-radius: 12px;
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

  const fetchData = async () => {
    setLoading(true)

    try {
      const response = await fetch(API_URL)
      const data = await response.json()

      const formatted = (Array.isArray(data) ? data : []).map((item, index) => ({
        id: item.sd_id,
        sdCode: item.sd_code,
        sdName: item.sd_name,
        sdEmail: item.sd_email,
        sdStatus: item.sd_status,
        sdUpdatedBy: item.sd_updated_by,
        sdUpdatedAt: item.sd_updated_at,
        No: index + 1,
        avatarSrcUpdate: `https://intranet.tbkk.co.th/employee_photos/${item.sd_updated_by}.jpg`,
        fullNameUpdate: `${item.sd_created_by_firstname ?? ''} ${item.sd_created_by_lastname ?? ''}`.trim()
      }))

      setRowsData(formatted)
    } catch (error) {
      console.error('Error fetching departments:', error)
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
  const handleToggleStatus = async row => {
    const currentStatus = (row.sdStatus || '').toLowerCase()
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
      showLoadingSwal()

      const response = await fetch(UPDATE_STATUS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sd_id: row.id,
          sd_status: newStatus,
          sd_updated_by: user?.employeeID
        })
      })

      if (!response.ok) throw new Error(`Failed update status: HTTP ${response.status}`)

      Swal.fire({
        icon: 'success',
        title: 'Updated Successfully',
        text: `สถานะถูกเปลี่ยนเป็น "${newStatus}" แล้ว`,
        timer: 1000,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      // ✅ refresh datatable
      fetchData()
    } catch (err) {
      console.error('handleToggleStatus error =>', err)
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

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    if (!q) return rowsData

    return rowsData.filter(r =>
      `${r.No} ${r.sdCode} ${r.sdName} ${r.sdEmail} ${r.sdStatus} ${r.sdUpdatedAt}`.toLowerCase().includes(q)
    )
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
    const header = ['No', 'Department Code', 'Department Name', 'Email', 'Status', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filtered.map(r =>
        [r.No, r.sdCode, `"${r.sdName}"`, `"${r.sdEmail ?? ''}"`, r.sdStatus, r.sdUpdatedAt].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listDepartmentDetail.csv'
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

  const renderDeptSkeletonRows = (rows = 5) => {
    return Array.from({ length: rows }).map((_, idx) => (
      <tr key={`dept-sk-${idx}`} style={{ textAlign: 'center' }}>
        <td className='!plb-1'>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <Skeleton variant='text' width={70} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <Skeleton variant='text' width={160} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <Skeleton variant='text' width={170} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <Skeleton variant='rounded' width={80} height={26} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <div className='flex items-center gap-3' style={{ justifyContent: 'center' }}>
            <Skeleton variant='circular' width={34} height={34} />
            <div className='flex flex-col' style={{ textAlign: 'left' }}>
              <Skeleton variant='text' width={140} />
              <Skeleton variant='text' width={110} />
            </div>
          </div>
        </td>
        <td className='!pb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='circular' width={28} height={28} sx={{ mx: 'auto' }} />
        </td>
      </tr>
    ))
  }

  const [openEditDept, setOpenEditDept] = useState(false)
  const [editingDeptId, setEditingDeptId] = useState(null)
  const [editDeptEmail, setEditDeptEmail] = useState('')

  const handleOpenEdit = row => {
    setEditingDeptId(row.id)
    setEditDeptEmail(row.sdEmail || '')
    setOpenEditDept(true)
  }

  const handleCloseEdit = () => {
    setOpenEditDept(false)
    setEditingDeptId(null)
    setEditDeptEmail('')
  }

  const handleUpdateDepartmentEmail = async () => {
    const email = String(editDeptEmail || '').trim()

    // ✅ 1) validate ว่าง
    if (!email) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Email ของแผนก (Department Email)',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      return
    }

    // ✅ 2) ต้องมี id ก่อน
    if (!editingDeptId) return

    // ✅ 3) confirm ก่อนอัปเดต
    const confirmResult = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: 'คุณต้องการแก้ไข Email ของ Department นี้หรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirmResult.isConfirmed) return

    // ✅ 4) update
    try {
      showLoadingSwal('Updating...', 'Updating department email')

      const res = await fetch(UPDATE_DEPT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sd_id: Number(editingDeptId),
          sd_email: email,
          sd_updated_by: user?.employeeID
        })
      })

      if (!res.ok) throw new Error(`UpdateDepartment failed: HTTP ${res.status}`)

      Swal.fire({
        icon: 'success',
        title: 'Updated',
        text: 'อัปเดตอีเมลสำเร็จแล้ว',
        timer: 1200,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      handleCloseEdit()
      if (typeof fetchData === 'function') fetchData()
    } catch (err) {
      console.error('handleUpdateDepartmentEmail error =>', err)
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
      {/* ================= Header ================= */}
      <Box sx={{ mb: 4 }}>
        <Typography variant='h3' fontWeight={800}>
          Manage Department
        </Typography>

        <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }}>
          <i className='ri-admin-line text-[26px] text-primary' />
          <Breadcrumbs separator='›' aria-label='breadcrumb'>
            <Link href='' className='no-underline'>
              <Typography variant='h5' component='span' color='primary' fontWeight={600}>
                Administrator
              </Typography>
            </Link>
            <Typography variant='h5' component='span' color='text.primary'>
              Manage Department
            </Typography>
          </Breadcrumbs>
        </Stack>
      </Box>

      {/* ================= Card ================= */}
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
            <i className='ri-table-alt-line text-[26px]' />
            <Typography variant='h5' component='span' fontWeight={600}>
              Department Data
            </Typography>
          </Stack>
        </Box>

        {/* ================= Toolbar ================= */}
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
                  <i className='ri-search-line text-[18px]'></i>
                </Box>
              )
            }}
            sx={{ minWidth: { xs: '100%', sm: 280 } }}
          />
        </Box>

        {/* ================= Table ================= */}
        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>No</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Department Code</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Department Name</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Email</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Status</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Last Updated</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                renderDeptSkeletonRows(Math.min(rowsPerPage, 5))
              ) : (
                <>
                  {paged.map((row, index) => (
                    <tr key={`${row.No}-${index}`} style={{ textAlign: 'center' }}>
                      <td className='!plb-1'>
                        <Typography color='text.primary' className='font-medium'>
                          {row.No}
                        </Typography>
                      </td>

                      <td className='!plb-1'>
                        <Typography color='text.primary' className='font-medium'>
                          {row.sdCode}
                        </Typography>
                      </td>

                      <td className='!plb-1'>
                        <Typography color='text.primary' className='font-medium'>
                          {row.sdName}
                        </Typography>
                      </td>

                      <td className='!plb-1'>
                        <Typography color='text.primary' className='font-medium'>
                          {row.sdEmail}
                        </Typography>
                      </td>

                      <td className='!plb-1'>
                        <Chip
                          className='capitalize'
                          variant='tonal'
                          style={{ height: '31px', borderRadius: '35px' }}
                          color={getStatusColor(row.sdStatus)}
                          label={getStatusLabel(row.sdStatus)}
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
                            <div className='flex flex-col' style={{ textAlign: 'left' }}>
                              <Typography color='text.primary' className='font-medium'>
                                {row.fullNameUpdate || '-'}
                              </Typography>
                              <Typography variant='body2' color='text.secondary'>
                                {formatDateTime(row.sdUpdatedAt)}
                              </Typography>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className='!pb-1' style={{ textAlign: 'center' }}>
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

                          {/* ✅ Edit -> open modal */}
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
                      <td colSpan={7}>
                        <Box sx={{ p: 3, textAlign: 'center', opacity: 0.7 }}>No data</Box>
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* ================= Pagination ================= */}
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

      {/* =======================================================
          ✅ Modal: Edit Department Email (เหมือนรูป / like screenshot)
         ======================================================= */}
      <Modal
        open={openEditDept}
        onClose={handleCloseEdit}
        aria-labelledby='edit-department-title'
        aria-describedby='edit-department-description'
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
            id='edit-department-title'
            variant='h5'
            fontWeight={700}
            sx={{ mb: 1, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
          >
            Edit Department
          </Typography>

          <Typography
            id='edit-department-description'
            sx={{
              mb: 3,
              color: 'text.secondary',
              textAlign: 'center',
              py: '5px',
              pb: '25px',
              color: '#545454'
            }}
          >
            Edit department email for the system.
          </Typography>

          <TextField
            fullWidth
            label={
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {String(editDeptEmail || '').trim() ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Fill Department Email</span>
              </span>
            }
            value={editDeptEmail}
            onChange={e => setEditDeptEmail(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { mb: 1, py: 2.6, color: '#545454', borderColor: '#fff' },
              borderRadius: 1,
              marginBottom: '10px'
            }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
            <Button
              variant='contained'
              onClick={handleUpdateDepartmentEmail}
              disabled={!String(editDeptEmail || '').trim()}
            >
              Update
            </Button>

            <Button variant='outlined' color='secondary' onClick={handleCloseEdit}>
              Cancel
            </Button>
          </Box>
        </Box>
      </Modal>
    </>
  )
}

export default FormDepartment
