'use client'

import { useEffect, useMemo, useState, React } from 'react'

import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import Chip from '@mui/material/Chip'
import TablePagination from '@mui/material/TablePagination'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import InputLabel from '@mui/material/InputLabel'
import Modal from '@mui/material/Modal'
import Skeleton from '@mui/material/Skeleton'

import Swal from 'sweetalert2'

import { getUser } from '@/utils/session'
import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'

const user = getUser()

const ManageWorkflowGroup = () => {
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

  const showLoading = (title = 'Updating...', text = 'Please wait a moment') => {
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

  // ===================== Master Data =====================
  const DEPT_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageWorkflow/SelectDepartmentMW'
  const USER_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageWorkflow/SelectUserMW'
  const WORKFLOW_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageWorkflow/ListWorkflow'
  const UPDATE_WF_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageWorkflow/UpdateWorkflow'
  const SELECT_USER_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageWorkflow/SelectUserMW'

  const [departmentList, setDepartmentList] = useState([])

  const [selDepartment, setSelDepartment] = useState('')
  const [maxApprovalLevel, setMaxApprovalLevel] = useState('')
  const [approvalUserId, setApprovalUserId] = useState('')
  const [userList, setUserList] = useState([])
  const [userLoading, setUserLoading] = useState(false)
  const [userError, setUserError] = useState(null)
  const [deptSearchSingle, setDeptSearchSingle] = useState('')
  const [deptFilterSearch, setDeptFilterSearch] = useState('')
  const fetchDepartments = async signal => {
    try {
      const res = await fetch(DEPT_API, signal ? { signal } : undefined)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setDepartmentList(Array.isArray(data) ? data : [])
    } catch (e) {
      if (e?.name !== 'AbortError') console.error('SelectDepartmentMW error =>', e)
    }
  }

  const fetchUsersByDepartment = async (sdId, signal) => {
    if (!sdId) {
      setUserList([])
      return
    }

    setUserLoading(true)
    setUserError(null)

    try {
      const url = `${USER_API}?sd_id=${encodeURIComponent(sdId)}`
      const res = await fetch(url, signal ? { signal } : undefined)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setUserList(Array.isArray(data) ? data : [])
    } catch (e) {
      if (e?.name !== 'AbortError') {
        console.error('SelectUserMW error =>', e)
        setUserError(e.message)
      }
    } finally {
      setUserLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchDepartments(controller.signal)
    return () => controller.abort()
  }, [])

  // โหลด user เมื่อเปลี่ยน dept ในฟอร์ม Register
  useEffect(() => {
    const controller = new AbortController()
    setApprovalUserId('') // reset เมื่อเปลี่ยน dept
    fetchUsersByDepartment(selDepartment, controller.signal)
    return () => controller.abort()
  }, [selDepartment])

  // ===================== Workflow Table =====================
  const [datatableList, setDatatableList] = useState([])
  const [selDepartmentFilter, setSelDepartmentFilter] = useState('')

  // ✅ Loading สำหรับ “ตาราง workflow” (ใช้ทำ skeleton)
  const [tableLoading, setTableLoading] = useState(false)
  const [wfError, setWfError] = useState(null)

  const fetchWorkflowByDepartment = async (sdId, signal) => {
    if (!sdId) {
      setDatatableList([])
      return
    }

    setTableLoading(true)
    setWfError(null)

    try {
      const url = `${WORKFLOW_API}?sd_id=${encodeURIComponent(sdId)}`
      const res = await fetch(url, signal ? { signal } : undefined)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setDatatableList(Array.isArray(data) ? data : [])
    } catch (e) {
      if (e?.name !== 'AbortError') {
        console.error('ListWorkflow error =>', e)
        setWfError(e.message)
        setDatatableList([])
      }
    } finally {
      setTableLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchWorkflowByDepartment(selDepartmentFilter, controller.signal)
    return () => controller.abort()
  }, [selDepartmentFilter])

  const refreshTable = async () => {
    if (!selDepartmentFilter) return
    const controller = new AbortController()
    await fetchWorkflowByDepartment(selDepartmentFilter, controller.signal)
    setPage(0)
  }

  // ✅ Skeleton 5 rows (6 columns)
  const renderSkeletonRows = (rows = 5) => {
    return Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        {/* No */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>

        {/* Department Name */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={220} sx={{ mx: 'auto' }} />
        </td>

        {/* Approve Level / By */}
        <td className='!plb-1'>
          <div className='flex items-center gap-3' style={{ justifyContent: 'center' }}>
            <Skeleton variant='circular' width={34} height={34} />
            <div className='flex flex-col'>
              <Skeleton variant='text' width={220} />
              <Skeleton variant='text' width={90} />
            </div>
          </div>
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
              <Skeleton variant='text' width={160} />
              <Skeleton variant='text' width={120} />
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

  // ---------- Search / Pagination ----------
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return datatableList
    return datatableList.filter(r => JSON.stringify(r).toLowerCase().includes(q))
  }, [datatableList, search])

  useEffect(() => setPage(0), [search, datatableList])

  const paged = useMemo(() => {
    const start = page * rowsPerPage
    return filtered.slice(start, start + rowsPerPage)
  }, [filtered, page, rowsPerPage])

  const handleChangePage = (_, newPage) => setPage(newPage)

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

  // ---------- Export ----------
  const csvEscape = v => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  const handleExport = () => {
    const header = ['No', 'Workflow (raw)']
    const csvRows = [header.join(','), ...filtered.map((r, idx) => [idx + 1, csvEscape(JSON.stringify(r))].join(','))]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'workflow_export.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleToggleStatus = async row => {
    const currentStatus = (row.sw_status || '').toLowerCase()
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
      showLoading('Updating...', 'Please wait a moment')

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageWorkflow/UpdateWorkflowStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sw_id: row.sw_id,
          sw_status: newStatus,
          sw_updated_by: user?.employeeID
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

      await refreshTable() // ✅ จะเห็น skeleton ระหว่างโหลด
    } catch (err) {
      console.error('UpdateWorkflowStatus error =>', err)
      Swal.close()
      await Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      await refreshTable()
    }
  }

  // ===================== Insert Workflow =====================
  const handleSaveData = async () => {
    const sdId = parseInt(selDepartment, 10)
    const suId = parseInt(approvalUserId, 10)
    const maxLevel = parseInt(maxApprovalLevel, 10)

    if (!sdId) {
      Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบถ้วน', text: 'กรุณาเลือก Department' })
      return
    }

    if (!suId) {
      Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบถ้วน', text: 'กรุณาเลือก User Approval' })
      return
    }

    if (!maxLevel || maxLevel <= 0) {
      Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบถ้วน', text: 'กรุณาเลือก Max Level Approval' })
      return
    }

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Save',
      text: `คุณต้องการบันทึก Workflow จำนวน ${maxLevel} Level ใช่หรือไม่`,
      showCancelButton: true,
      confirmButtonText: 'Yes, Save',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirm.isConfirmed) return

    try {
      showLoading('Saving...', 'Please wait a moment')

      const requests = Array.from({ length: maxLevel }, (_, i) => {
        const order = i + 1

        return fetch('http://192.168.161.79:5010/apiTrackingSystem/manageWorkflow/InsertWorkflow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sd_id: sdId,
            sw_order: order,
            su_id: suId,
            sw_created_by: user?.employeeID
          })
        }).then(async res => {
          const raw = await res.text()
          if (!res.ok) throw new Error(`Level ${order} | HTTP ${res.status} | ${raw}`)

          let parsed = raw
          try {
            parsed = JSON.parse(raw)
          } catch {}

          const code =
            typeof parsed === 'number'
              ? parsed
              : typeof parsed === 'string'
                ? Number(parsed)
                : Number(parsed?.result ?? 1)

          if (code !== 1) throw new Error(`Level ${order} | insert failed | raw=${raw}`)
          return code
        })
      })

      await Promise.all(requests)

      Swal.close()
      await Swal.fire({
        icon: 'success',
        title: 'Saved',
        text: 'Workflow ถูกบันทึกเรียบร้อยแล้ว',
        timer: 1200,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      setApprovalUserId('')
      setMaxApprovalLevel('')

      // ✅ ถ้าฟิลเตอร์มีค่า ให้ refresh table ต่อ
      await refreshTable()
    } catch (err) {
      console.error('InsertWorkflow error =>', err)
      Swal.close()
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: String(err?.message || 'ไม่สามารถบันทึก Workflow ได้'),
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      await refreshTable()
    }
  }

  // ===================== EDIT WORKFLOW =====================
  const [openEditWf, setOpenEditWf] = useState(false)
  const [editRow, setEditRow] = useState(null)
  const [editDepartment, setEditDepartment] = useState('')
  const [editApprovalUserId, setEditApprovalUserId] = useState('')
  const [editMaxApprovalLevel, setEditMaxApprovalLevel] = useState('')
  const [editUserList, setEditUserList] = useState([])
  const [editUserLoading, setEditUserLoading] = useState(false)
  const [editUserError, setEditUserError] = useState(null)

  const handleOpenEditGroup = row => {
    setEditRow(row)
    setEditDepartment(String(row.sd_id ?? ''))
    setEditApprovalUserId(String(row.su_id ?? ''))
    setEditMaxApprovalLevel(String(row.sw_order ?? ''))
    setOpenEditWf(true)
  }

  const handleCloseEditWf = () => {
    setOpenEditWf(false)
    setEditRow(null)
    setEditDepartment('')
    setEditApprovalUserId('')
    setEditMaxApprovalLevel('')
    setEditUserList([])
    setEditUserError(null)
  }

  const fetchUsersByDepartmentEdit = async (sdId, signal) => {
    if (!sdId) {
      setEditUserList([])
      return
    }

    setEditUserLoading(true)
    setEditUserError(null)

    try {
      const url = `${SELECT_USER_API}?sd_id=${encodeURIComponent(sdId)}`
      const res = await fetch(url, signal ? { signal } : undefined)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setEditUserList(Array.isArray(data) ? data : [])
    } catch (e) {
      if (e?.name !== 'AbortError') {
        console.error('SelectUserMW error =>', e)
        setEditUserError(e.message)
      }
    } finally {
      setEditUserLoading(false)
    }
  }

  useEffect(() => {
    if (!openEditWf) return
    const controller = new AbortController()
    fetchUsersByDepartmentEdit(editDepartment, controller.signal)
    return () => controller.abort()
  }, [openEditWf, editDepartment])

  const handleUpdateWorkflow = async () => {
    if (!editRow?.sw_id) return

    const sdId = parseInt(editDepartment, 10)
    const suId = parseInt(editApprovalUserId, 10)
    const swOrder = parseInt(editMaxApprovalLevel, 10)

    if (Number.isNaN(sdId) || Number.isNaN(suId) || Number.isNaN(swOrder) || swOrder <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Department, User Approval และ Max Level ให้ครบถ้วน',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: 'คุณต้องการบันทึกการแก้ไข Workflow นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirm.isConfirmed) return

    try {
      showLoading('Updating...', 'Please wait a moment')

      const res = await fetch(UPDATE_WF_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sw_id: editRow.sw_id,
          sd_id: sdId,
          su_id: suId,
          sw_order: swOrder,
          sw_updated_by: user?.employeeID
        })
      })

      const raw = await res.text()
      if (!res.ok) throw new Error(`HTTP ${res.status} | ${raw}`)

      Swal.close()
      await Swal.fire({
        icon: 'success',
        title: 'Updated Successfully',
        text: 'Workflow ถูกแก้ไขเรียบร้อยแล้ว',
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      await refreshTable()
      handleCloseEditWf()
    } catch (e) {
      console.error('UpdateWorkflow error =>', e)
      Swal.close()
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'ไม่สามารถอัปเดต Workflow ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      await refreshTable()
    }
  }

  return (
    <>
      <Box sx={{ position: 'relative' }}>
        <Box>
          <Card style={{ borderRadius: '20px' }}>
            {/* ===================== Register ===================== */}
            <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }} style={{ padding: '15px' }}>
              <i className='ri-checkbox-multiple-line text-[26px] ' />
              <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
                Form Register Workflow Detail
              </Typography>
            </Stack>

            <Grid container spacing={3} sx={{ px: 2, alignItems: 'center' }} style={{ padding: '0px 15px 0px 15px' }}>
              <Grid item xs={12} md={3} sx={{ display: 'flex', alignItems: 'center' }}>
                <FormControl fullWidth size='small' variant='outlined'>
                  <InputLabel
                    id='department-label'
                    sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
                  >
                    {selDepartment ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>Select Department</span>
                  </InputLabel>

                  <Select
                    labelId='department-label'
                    label='Select Department'
                    value={selDepartment}
                    onChange={e => setSelDepartment(e.target.value)}
                    sx={{
                      borderRadius: 1,
                      '& .MuiSelect-select': { py: 2.2, fontSize: 14 }
                    }}
                    MenuProps={{
                      PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 420, width: 800 } },
                      MenuListProps: { sx: { display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', p: 1 } },
                      onExited: () => setDeptSearchSingle('') // ✅ เคลียร์ search ตอนปิดเมนู
                    }}
                  >
                    {/* 🔎 SEARCH (เพิ่มอย่างเดียว) */}
                    <MenuItem
                      disableRipple
                      disableTouchRipple
                      divider
                      sx={{ width: '100%', cursor: 'default' }}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                    >
                      <TextField
                        autoFocus
                        size='small'
                        fullWidth
                        placeholder='Search department...'
                        value={deptSearchSingle}
                        onChange={e => setDeptSearchSingle(e.target.value)}
                        onMouseDown={e => e.stopPropagation()}
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => e.stopPropagation()}
                      />
                    </MenuItem>

                    <MenuItem value='' sx={{ width: '100%', fontStyle: 'italic' }}>
                      Select Department
                    </MenuItem>

                    {departmentList
                      .filter(d => {
                        const q = (deptSearchSingle || '').trim().toLowerCase()
                        if (!q) return true
                        const name = (d.sd_name || '').toLowerCase()
                        const id = String(d.sd_id || '').toLowerCase()
                        return name.includes(q) || id.includes(q)
                      })
                      .map((d, index) => (
                        <MenuItem
                          key={d.sd_id}
                          value={String(d.sd_id)}
                          sx={{
                            width: '50%',
                            minHeight: 80,
                            alignItems: 'flex-start',
                            whiteSpace: 'normal',
                            lineHeight: 1.4,
                            py: 2.5,
                            pr: 2
                          }}
                        >
                          <span style={{ fontWeight: 600, marginRight: 6 }}>{index + 1}.</span>
                          <span>{d.sd_name}</span>
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
              </Grid>

              {selDepartment && (
                <>
                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size='small' variant='outlined' disabled={!selDepartment || userLoading}>
                      <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        {approvalUserId ? (
                          <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                        ) : (
                          <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                        )}
                        <span>Select User Approval</span>
                      </InputLabel>

                      <Select
                        label='Select User Approval'
                        value={approvalUserId}
                        onChange={e => setApprovalUserId(e.target.value)}
                        renderValue={selected => {
                          if (!selected) {
                            return (
                              <span style={{ opacity: 0.6 }}>
                                {selDepartment ? 'Select User Approval' : 'Select Department first'}
                              </span>
                            )
                          }

                          const found = userList.find(u => String(u.su_id) === String(selected))
                          if (!found) return selected

                          return (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                              <CustomAvatar
                                src={`https://intranet.tbkk.co.th/employee_photos/${found.su_emp_code}.jpg`}
                                size={22}
                              />
                              <span>
                                {found.su_firstname} {found.su_lastname} ({found.su_emp_code})
                              </span>
                            </Box>
                          )
                        }}
                        sx={{
                          borderRadius: 1,
                          '& .MuiSelect-select': { py: 2.2, fontSize: 14, display: 'flex', alignItems: 'center' },
                          '& fieldset': { borderRadius: 1 }
                        }}
                        MenuProps={{ PaperProps: { sx: { borderRadius: 2, mt: 1, maxHeight: 360 } } }}
                      >
                        <MenuItem value=''>
                          <em>{selDepartment ? 'Select User Approval' : 'Select Department first'}</em>
                        </MenuItem>

                        {userList.map(u => (
                          <MenuItem key={u.su_id} value={String(u.su_id)} sx={{ py: 2.2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
                              <CustomAvatar
                                src={`https://intranet.tbkk.co.th/employee_photos/${u.su_emp_code}.jpg`}
                                size={34}
                              />
                              <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: 600 }}>
                                  {u.su_firstname} {u.su_lastname}
                                </span>
                                <span style={{ fontSize: 12, opacity: 0.6 }}>{u.su_emp_code}</span>
                              </Box>
                            </Box>
                          </MenuItem>
                        ))}

                        {!userLoading && selDepartment && userList.length === 0 && (
                          <MenuItem disabled>
                            <em>{userError ? `Error: ${userError}` : 'No users found'}</em>
                          </MenuItem>
                        )}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth size='small' variant='outlined'>
                      <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        {maxApprovalLevel ? (
                          <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                        ) : (
                          <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                        )}
                        <span>Select Max Level Approval</span>
                      </InputLabel>

                      <Select
                        label='Select Max Level Approval'
                        value={maxApprovalLevel}
                        onChange={e => setMaxApprovalLevel(e.target.value)}
                        sx={{
                          borderRadius: 1,
                          '& .MuiSelect-select': { py: 2.2, fontSize: 14 },
                          '& fieldset': { borderRadius: 1 }
                        }}
                      >
                        <MenuItem value=''>
                          <em>Select Max Level Approval</em>
                        </MenuItem>
                        {[1, 2, 3, 4, 5].map(n => (
                          <MenuItem key={n} value={String(n)}>
                            {n}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Button
                        variant='contained'
                        sx={{
                          whiteSpace: 'nowrap',
                          px: 4,
                          borderRadius: 1,
                          background: '#506cd1',
                          fontWeight: 600,
                          py: 2.2,
                          gap: 1.5
                        }}
                        onClick={handleSaveData}
                      >
                        <i className='ri-save-line text-[18px]' style={{ fontSize: 20 }}></i>
                        Save
                      </Button>
                    </Box>
                  </Grid>
                </>
              )}
            </Grid>

            <Box sx={{ borderBottom: '1px dotted #7f7f7f60', my: 5 }} />

            {/* ===================== Filter ===================== */}
            <Stack
              direction='row'
              alignItems='center'
              spacing={1.5}
              sx={{ mt: 1.5 }}
              style={{ padding: '0px 15px 15px 15px' }}
            >
              <i className='ri-filter-line text-[26px] ' />
              <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
                Filter Workflow Detail
              </Typography>
            </Stack>

            <Grid container spacing={3} style={{ padding: '0px 15px 0px 15px' }}>
              <Grid item xs={12} md={3} sx={{ display: 'flex', alignItems: 'center' }}>
                <FormControl fullWidth size='small' variant='outlined'>
                  <InputLabel
                    id='department-filter-label'
                    sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
                  >
                    <span>Select Department</span>
                  </InputLabel>

                  <Select
                    labelId='department-filter-label'
                    label='Select Department'
                    value={selDepartmentFilter}
                    onChange={e => setSelDepartmentFilter(e.target.value)}
                    sx={{
                      borderRadius: 1,
                      '& .MuiSelect-select': { py: 2.2, fontSize: 14 }
                    }}
                    MenuProps={{
                      PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 420, width: 800 } },
                      MenuListProps: { sx: { display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', p: 1 } },
                      onExited: () => setDeptFilterSearch('') // ✅ เคลียร์ search ตอนปิดเมนู
                    }}
                  >
                    {/* 🔎 SEARCH */}
                    <MenuItem
                      disableRipple
                      disableTouchRipple
                      divider
                      sx={{ width: '100%', cursor: 'default' }}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                    >
                      <TextField
                        autoFocus
                        size='small'
                        fullWidth
                        placeholder='Search department...'
                        value={deptFilterSearch}
                        onChange={e => setDeptFilterSearch(e.target.value)}
                        onMouseDown={e => e.stopPropagation()}
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => e.stopPropagation()}
                      />
                    </MenuItem>

                    <MenuItem value='' sx={{ width: '100%', fontStyle: 'italic' }}>
                      Select Department
                    </MenuItem>

                    {departmentList
                      .filter(d => {
                        const q = (deptFilterSearch || '').trim().toLowerCase()
                        if (!q) return true
                        const name = (d.sd_name || '').toLowerCase()
                        const id = String(d.sd_id || '').toLowerCase()
                        return name.includes(q) || id.includes(q)
                      })
                      .map((d, index) => (
                        <MenuItem
                          key={d.sd_id}
                          value={String(d.sd_id)}
                          sx={{
                            width: '50%',
                            minHeight: 80,
                            alignItems: 'flex-start',
                            whiteSpace: 'normal',
                            lineHeight: 1.4,
                            py: 2.5,
                            pr: 2
                          }}
                        >
                          <span style={{ fontWeight: 600, marginRight: 6 }}>{index + 1}.</span>
                          <span>{d.sd_name}</span>
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            <Box sx={{ borderBottom: '1px dotted #7f7f7f60', my: 5 }} />

            {/* ===================== Table ===================== */}
            <Box sx={{ mb: 4 }}>
              <Stack
                direction='row'
                alignItems='center'
                spacing={1.5}
                sx={{ mt: 1.5, pb: 4, justifyContent: 'center', borderBottom: '1px dotted #7f7f7f60' }}
              >
                <i className='ri-table-alt-line text-[26px] ' />
                <Typography variant='h5' component='span' fontWeight={600}>
                  Workflow Group Data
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
                mb: 1.5
              }}
              style={{ padding: '0px 15px 5px 15px' }}
            >
              <Button variant='outlined' color='secondary' onClick={handleExport}>
                <i className='ri-upload-2-line text-[20px] me-2'></i> Export
              </Button>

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

            {wfError && <Box sx={{ px: 2, pb: 2, color: 'error.main', fontSize: 13 }}>Error: {wfError}</Box>}

            <div className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                  <tr>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>No</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Department Name</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Approve Level / By</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Status</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Last Updated</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {/* ✅ Loading -> Skeleton */}
                  {tableLoading ? (
                    renderSkeletonRows(5)
                  ) : paged.length > 0 ? (
                    paged.map((row, index) => (
                      <tr key={`${row.sw_id ?? row.id ?? 'row'}-${index}`}>
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {page * rowsPerPage + index + 1}
                          </Typography>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {row.sd_name + ' ( ' + row.sd_dept_aname + ' ) '}
                          </Typography>
                        </td>

                        <td className='!plb-1'>
                          <div className='flex items-center gap-3' style={{ justifyContent: 'center' }}>
                            <CustomAvatar
                              src={`https://intranet.tbkk.co.th/employee_photos/${row.su_emp_code}.jpg`}
                              size={34}
                            />
                            <div className='flex flex-col'>
                              <Typography color='text.primary' className='font-medium'>
                                {(row.su_updated_by_firstname ?? '') +
                                  ' ' +
                                  (row.su_updated_by_lastname ?? '') +
                                  ' ( ' +
                                  (row.sd_dept_aname ?? '') +
                                  ' ) '}
                              </Typography>
                              <Typography variant='body2' color='text.secondary'>
                                Level {row.sw_order}
                              </Typography>
                            </div>
                          </div>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Chip
                            className='capitalize'
                            variant='tonal'
                            style={{ height: '31px', borderRadius: '35px' }}
                            color={getStatusColor(row.sw_status)}
                            label={getStatusLabel(row.sw_status)}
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
                                src={`https://intranet.tbkk.co.th/employee_photos/${row.sw_updated_by}.jpg`}
                                size={34}
                              />
                              <div className='flex flex-col'>
                                <Typography color='text.primary' className='font-medium'>
                                  {(row.sw_updated_by_firstname ?? '') + ' ' + (row.sw_updated_by_lastname ?? '')}
                                </Typography>
                                <Typography variant='body2' color='text.secondary'>
                                  {formatDateTime(row.sw_updated_at)}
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
                              onClick={() => handleOpenEditGroup(row)}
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
                        <Box sx={{ p: 3, textAlign: 'center', opacity: 0.7 }}>
                          {selDepartmentFilter ? 'No data' : 'Please select Department to view workflow'}
                        </Box>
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

        {/* ===================== EDIT MODAL ===================== */}
        <Modal
          open={openEditWf}
          onClose={handleCloseEditWf}
          aria-labelledby='edit-workflow-title'
          aria-describedby='edit-workflow-description'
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
              id='edit-workflow-title'
              variant='h5'
              fontWeight={700}
              sx={{ mb: 3, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
            >
              Edit Workflow
            </Typography>

            <Typography
              id='edit-workflow-description'
              sx={{ mb: 3, textAlign: 'center', pb: '25px', color: '#545454', fontSize: '1.025rem' }}
            >
              Update Department, User Approval and Max Level.
            </Typography>

            <Grid container spacing={3}>
              <Grid item xs={12}>
                <FormControl fullWidth size='small'>
                  <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {editDepartment ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>Select Department</span>
                  </InputLabel>

                  <Select
                    label='Select Department'
                    value={editDepartment}
                    onChange={e => {
                      setEditDepartment(e.target.value)
                      setEditApprovalUserId('')
                    }}
                    disabled
                    sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.2, fontSize: 14 } }}
                  >
                    <MenuItem value=''>
                      <em>Select Department</em>
                    </MenuItem>
                    {departmentList.map(d => (
                      <MenuItem key={d.sd_id} value={String(d.sd_id)}>
                        {d.sd_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <FormControl fullWidth size='small' disabled={!editDepartment || editUserLoading}>
                  <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {editApprovalUserId ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>Select User Approval</span>
                  </InputLabel>

                  <Select
                    label='Select User Approval'
                    value={editApprovalUserId}
                    onChange={e => setEditApprovalUserId(e.target.value)}
                    disabled
                    renderValue={selected => {
                      if (!selected) return <span style={{ opacity: 0.6 }}>Select User Approval</span>
                      const found = editUserList.find(u => String(u.su_id) === String(selected))
                      if (!found) return selected

                      return (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
                          <CustomAvatar
                            src={`https://intranet.tbkk.co.th/employee_photos/${found.su_emp_code}.jpg`}
                            size={22}
                          />
                          <span>
                            {found.su_firstname} {found.su_lastname} ({found.su_emp_code})
                          </span>
                        </Box>
                      )
                    }}
                    sx={{
                      borderRadius: 1,
                      '& .MuiSelect-select': { py: 2.2, fontSize: 14, display: 'flex', alignItems: 'center' }
                    }}
                    MenuProps={{ PaperProps: { sx: { borderRadius: 2, mt: 1, maxHeight: 360 } } }}
                  >
                    <MenuItem value=''>
                      <em>Select User Approval</em>
                    </MenuItem>

                    {editUserList.map(u => (
                      <MenuItem key={u.su_id} value={String(u.su_id)} sx={{ py: 2.2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <CustomAvatar
                            src={`https://intranet.tbkk.co.th/employee_photos/${u.su_emp_code}.jpg`}
                            size={34}
                          />
                          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 600 }}>
                              {u.su_firstname} {u.su_lastname}
                            </span>
                            <span style={{ fontSize: 12, opacity: 0.6 }}>{u.su_emp_code}</span>
                          </Box>
                        </Box>
                      </MenuItem>
                    ))}

                    {!editUserLoading && editDepartment && editUserList.length === 0 && (
                      <MenuItem disabled>
                        <em>{editUserError ? `Error: ${editUserError}` : 'No users found'}</em>
                      </MenuItem>
                    )}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <FormControl fullWidth size='small' variant='outlined'>
                  <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {editMaxApprovalLevel ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>Select Max Level Approval</span>
                  </InputLabel>

                  <Select
                    label='Select Max Level Approval'
                    value={editMaxApprovalLevel}
                    onChange={e => setEditMaxApprovalLevel(e.target.value)}
                    sx={{
                      borderRadius: 1,
                      '& .MuiSelect-select': { py: 2.2, fontSize: 14 },
                      '& fieldset': { borderRadius: 1 }
                    }}
                  >
                    <MenuItem value=''>
                      <em>Select Max Level Approval</em>
                    </MenuItem>
                    {[1, 2, 3, 4, 5].map(n => (
                      <MenuItem key={n} value={String(n)}>
                        {n}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 4 }}>
              <Button
                variant='contained'
                onClick={handleUpdateWorkflow}
                disabled={!editDepartment || !editApprovalUserId || !editMaxApprovalLevel}
              >
                Update
              </Button>
              <Button variant='outlined' color='secondary' onClick={handleCloseEditWf}>
                Cancel
              </Button>
            </Box>
          </Box>
        </Modal>
      </Box>
    </>
  )
}

export default ManageWorkflowGroup
