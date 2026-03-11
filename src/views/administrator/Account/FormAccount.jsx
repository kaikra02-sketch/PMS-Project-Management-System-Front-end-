'use client'
import { useEffect, useMemo, useState, React } from 'react'

import Link from 'next/link'

import Swal from 'sweetalert2'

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

import { FormControl, InputLabel, Select, MenuItem } from '@mui/material'
import Skeleton from '@mui/material/Skeleton'

import { getUser } from '@/utils/session'
import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'
const user = getUser()
const FormAccount = () => {
  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/users'
  const [rowsData, setRowsData] = useState([])
  const [search, setSearch] = useState('')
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
  const [loading, setLoading] = useState(true)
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
  const fetchData = async () => {
    setLoading(true)

    try {
      const response = await fetch(API_URL)
      const data = await response.json()

      const formatted = data.map((item, index) => ({
        id: item.id,
        firstName: item.firstName,
        lastName: item.lastName,
        employeeID: item.employeeID,
        fullName: `${item.firstName} ${item.lastName}`,
        permissionName: item.spg_name,
        Permission: String(item.spg_id ?? ''),
        department: item.department,
        status: item.status,
        username: item.username ?? '',
        email: item.email ?? '',
        updated_by: item.updated_by,
        updated_at: item.updated_at,
        No: index + 1,
        name: `${item.firstName} ${item.lastName}`,
        avatarSrc: `https://intranet.tbkk.co.th/employee_photos/${item.employeeID}.jpg`,
        avatarSrcUpdate: `https://intranet.tbkk.co.th/employee_photos/${item.updated_by}.jpg`,
        fullNameUpdate: `${item.updated_by_firstname} ${item.updated_by_lastname}`
      }))

      setRowsData(formatted)
    } catch (error) {
      console.error('Error fetching users:', error)
    } finally {
      setLoading(false) // ✅ สำคัญ: ปิด loading แน่นอน
    }
  }
  const fetchPermissionGroups = async () => {
    try {
      const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/permission/GetSelectPermissionGroups')

      if (!res.ok) throw new Error('Failed to fetch permission groups')
      const data = await res.json()

      setPermissionOptions(data || [])
    } catch (err) {
      console.error('Error fetching permission groups:', err)
    }
  }
  useEffect(() => {
    fetchData()
    fetchPermissionGroups()
  }, [])
  const refreshTable = async () => {
    const controller = new AbortController()
    await fetchData(controller.signal)
    setPage(0)
  }
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    if (!q) return rowsData

    return rowsData.filter(r =>
      `${r.No} ${r.permissionName} ${r.name} ${r.username} ${r.department} ${r.status} ${r.updated_at}`
        .toLowerCase()
        .includes(q)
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
    const header = ['No', 'Permission', 'Full Name', 'Department', 'Status', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filtered.map(r => [r.No, r.permissionName, `"${r.name}"`, r.department, r.status, r.updated_at].join(','))
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listAccountDetail.csv'
    a.click()
    URL.revokeObjectURL(url)
  }
  const [openEdit, setOpenEdit] = useState(false)
  const [permissionOptions, setPermissionOptions] = useState([])
  const [editData, setEditData] = useState(null)
  const [permissionValue, setPermissionValue] = useState('')
  const handleOpenEdit = row => {
    setEditData(row)
    setPermissionValue('')
    setOpenEdit(true)
  }
  const currentPermissionId = editData ? String(editData.Permission ?? '') : ''
  const currentPermissionName =
    editData?.permissionName || permissionOptions.find(o => String(o.spg_id) === currentPermissionId)?.spg_name || ''
  const handleCloseEdit = () => {
    setOpenEdit(false)
    setEditData(null)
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
  const handleToggleStatus = async row => {
    const currentStatus = (row.status || '').toLowerCase()
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'

    const confirm = await Swal.fire({
      title: 'Confirm Update',
      text: `คุณต้องการเปลี่ยนสถานะเป็น "${newStatus}" ใช่หรือไม่?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: {
        popup: 'swal2-blur-overlay'
      },
      didOpen: () => {
        injectSwalStyle()
      }
    })

    if (!confirm.isConfirmed) return

    try {
      showLoadingSwal()

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/user/updateUserStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          su_id: row.id,
          su_status: newStatus,
          updated_by: user?.employeeID
        })
      })

      if (!response.ok) throw new Error('Failed update')
      setRowsData(prev => prev.map(item => (item.id === row.id ? { ...item, status: newStatus } : item)))
      Swal.fire({
        icon: 'success',
        title: 'Updated Successfully',
        text: `สถานะถูกเปลี่ยนเป็น "${newStatus}" แล้ว`,
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => {
          injectSwalStyle()
        }
      })
    } catch (err) {
      console.error('updateUserStatus error =>', err)
      Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => {
          injectSwalStyle()
        }
      })
    }
  }
  const handleUpdatePermission = async () => {
    if (!editData) return

    // เช็คเลือก permission หรือยัง
    if (!permissionValue) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Permission Group ใหม่อีกครั้ง',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => {
          injectSwalStyle()
        }
      })

      return
    }

    // ถ้าเป็นค่าเดิม
    if (permissionValue === editData.spg_id) {
      await Swal.fire({
        icon: 'info',
        title: 'Updated Successfully',
        text: 'Permission เป็นค่าเดิม ระบบบันทึกแล้ว (ไม่มีการเปลี่ยนแปลงข้อมูล)',
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => {
          injectSwalStyle()
        }
      })

      setOpenEdit(false)

      return
    }

    // Confirm เปลี่ยน permission
    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: 'คุณต้องการเปลี่ยน Permission นี้หรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',

      focusConfirm: true, // 👈 ให้ focus ปุ่ม Confirm
      allowEnterKey: true, // (ปกติ true อยู่แล้ว แต่ใส่ไว้ชัดเจนได้)

      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: {
        popup: 'swal2-blur-overlay'
      },
      didOpen: () => {
        injectSwalStyle()
      }
    })

    if (!confirm.isConfirmed) return

    try {
      // ใช้ loading แบบเดียวกับ toggleStatus
      showLoadingSwal()

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/user/UpdatePermissionGroupUser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          su_id: editData.id,
          spg_id: Number(permissionValue),
          updated_by: user?.employeeID
        })
      })

      if (!response.ok) throw new Error('Update failed')

      const result = await response.json()

      // console.log('UpdatePermissionGroupUser result =>', result)

      if (result === 1) {
        Swal.fire({
          icon: 'success',
          title: 'Updated Successfully',
          text: 'Permission ถูกอัปเดตเรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: {
            popup: 'swal2-blur-overlay'
          },
          didOpen: () => {
            injectSwalStyle()
          }
        })
        setOpenEdit(false)
        fetchData()
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Update Failed',
          text: 'ไม่สามารถอัปเดต Permission ได้',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: {
            popup: 'swal2-blur-overlay'
          },
          didOpen: () => {
            injectSwalStyle()
          }
        })
      }
    } catch (err) {
      console.error('UpdatePermissionGroupUser error =>', err)
      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: 'ไม่สามารถอัปเดต Permission ได้',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: {
          popup: 'swal2-blur-overlay'
        },
        didOpen: () => {
          injectSwalStyle()
        }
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

        {/* Permission */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={80} sx={{ mx: 'auto' }} />
        </td>

        {/* Full Name */}
        <td className='!plb-1'>
          <div className='flex items-center gap-3' style={{ textAlign: 'center', justifyContent: 'center' }}>
            <Skeleton variant='circular' width={34} height={34} />
            <div className='flex flex-col' style={{ alignItems: 'center' }}>
              <Skeleton variant='text' width={140} />
              <Skeleton variant='text' width={90} />
            </div>
          </div>
        </td>

        {/* Department */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={180} sx={{ mx: 'auto' }} />
        </td>

        {/* Status */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='rounded' width={80} height={26} sx={{ mx: 'auto' }} />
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
          <div className='flex items-center gap-4' style={{ justifyContent: 'center' }}>
            <Skeleton variant='circular' width={28} height={28} />
            <Skeleton variant='circular' width={28} height={28} />
          </div>
        </td>
      </tr>
    ))
  }
  return (
    <Box sx={{ position: 'relative' }}>
      <Box>
        <Box sx={{ mb: 4 }}>
          <Typography variant='h3' fontWeight={800}>
            Manage Account
          </Typography>
          <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }}>
            <i className='ri-admin-line text-[26px] text-primary' />
            <Breadcrumbs separator='›' aria-label='breadcrumb'>
              <Link href='' className='no-underline'>
                <Typography variant='h5' component='span' style={{ color: '#187fdd' }} fontWeight={600}>
                  Administrator
                </Typography>
              </Link>
              <Typography variant='h5' component='span' color='text.primary'>
                Manage Account
              </Typography>
            </Breadcrumbs>
          </Stack>
        </Box>
        <Card style={{ borderRadius: '20px' }}>
          <Box sx={{ mb: 4, padding: '15px 0px 0px 0px' }}>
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
                Account Data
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
                    <i className='ri-search-line text-[18px]'></i>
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
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Permission</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Full Name</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Department</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Status</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Last Updated</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  renderSkeletonRows(Math.min(rowsPerPage, 5))
                ) : (
                  <>
                    {paged.map((row, index) => (
                      <tr key={`${row.id ?? row.No}-${index}`}>
                        {/* No */}
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {page * rowsPerPage + index + 1}
                          </Typography>
                        </td>

                        {/* Permission */}
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <div className='capitalize'>
                            <Typography color='text.primary' className='font-medium'>
                              {row.permissionName}
                            </Typography>
                          </div>
                        </td>

                        {/* Full Name + Username */}
                        <td className='!plb-1'>
                          <div
                            className='flex items-center gap-3'

                            // style={{ textAlign: 'center', justifyContent: 'center' }}
                          >
                            <CustomAvatar src={row.avatarSrc} size={34} />
                            <div className='flex flex-col'>
                              <Typography color='text.primary' className='font-medium'>
                                {row.name}
                              </Typography>
                              <Typography variant='body2'>{row.username}</Typography>
                            </div>
                          </div>
                        </td>

                        {/* Department */}
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {row.department}
                          </Typography>
                        </td>

                        {/* Status */}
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

                        {/* Last Updated */}
                        <td className='!plb-1'>
                          <div
                            className='flex flex-col items-start justify-center gap-1'

                            // style={{ alignItems: 'anchor-center' }}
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

                        {/* Action */}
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
        sx={{
          zIndex: theme => theme.zIndex.modal + 20
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 500,
            bgcolor: '#fff',
            color: '#fff',
            borderRadius: 2,
            p: 4
          }}
          style={{ boxShadow: '0px 0px 0px 0px #ffffff59' }}
        >
          <Typography
            id='edit-permission-title'
            variant='h5'
            fontWeight={700}
            sx={{ mb: 1 }}
            style={{ textAlign: 'center', fontSize: '1.325rem', padding: '25px 0px 5px 0px', color: '#545454' }}
          >
            Edit Account
          </Typography>
          <Typography
            id='edit-permission-description'
            sx={{ mb: 3, color: 'text.secondary' }}
            style={{ textAlign: 'center', fontSize: '1.025rem', padding: '0px 0px 25px 0px', color: '#545454' }}
          >
            Edit account as per your requirements.
          </Typography>

          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel id='permission-label' style={{ color: '#545454' }}>
              Permission
            </InputLabel>
            <Select
              labelId='permission-label'
              label='Permission'
              value={permissionValue || currentPermissionId}
              onChange={e => setPermissionValue(e.target.value)}
              MenuProps={{
                PaperProps: { sx: { zIndex: 999999999 } },
                sx: { zIndex: 999999999 },
                color: '#545454',
                borderColor: '#545454'
              }}
              style={{ color: '#545454', borderColor: '#545454' }}
            >
              <MenuItem
                value={permissionValue || currentPermissionId}
                disabled
                sx={{ fontWeight: 600, color: '#1976d2' }}
                style={{ color: '#545454' }}
              >
                {permissionValue
                  ? permissionOptions.find(p => String(p.spg_id) === permissionValue)?.spg_name
                  : currentPermissionName}
              </MenuItem>
              <MenuItem disabled>
                <hr style={{ width: '100%', border: '0.5px solid #ddd' }} />
              </MenuItem>
              {permissionOptions
                .filter(option => {
                  const selected = permissionValue || currentPermissionId

                  return String(option.spg_id) !== selected
                })
                .map(option => (
                  <MenuItem key={option.spg_id} value={String(option.spg_id)}>
                    {option.spg_name}
                  </MenuItem>
                ))}
            </Select>
          </FormControl>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
            <Button variant='contained' color='primary' onClick={handleUpdatePermission}>
              Update
            </Button>
            <Button variant='outlined' color='secondary' onClick={handleCloseEdit}>
              Cancel
            </Button>
          </Box>
        </Box>
      </Modal>
    </Box>
  )
}

export default FormAccount
