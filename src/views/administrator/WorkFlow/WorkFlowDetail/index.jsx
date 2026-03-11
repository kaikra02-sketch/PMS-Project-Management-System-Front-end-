'use client'

import { useEffect, useMemo, useState } from 'react'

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

import Swal from 'sweetalert2'
import Modal from '@mui/material/Modal'

import { getUser } from '@/utils/session'
import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'

const ManageWorkflowDetail = () => {
  const [user, setUser] = useState(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    try {
      setUser(getUser() ?? null)
    } catch (e) {
      setUser(null)
    }
  }, [])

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

  const getRandomColor = () => {
    const colors = [
      '#63b1f0ff',
      '#66e2b7ff',
      '#ec9a60ff',
      '#f67cb9ff',
      '#af85eaff',
      '#f07987ff',
      '#f6c460ff',
      '#5ad75aff'
    ]

    return colors[Math.floor(Math.random() * colors.length)]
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
      customClass: {
        popup: 'swal2-blur-overlay'
      },
      didOpen: () => {
        injectSwalStyle()
        Swal.showLoading()
      }
    })
  }

  const [selDepartment, setSelDepartment] = useState('')
  const [menuGroupList, setMenuGroupList] = useState([])
  const [subMenuList, setSubMenuList] = useState([])
  const [menuName, setMenuName] = useState('')
  const [menuController, setMenuController] = useState('')

  useEffect(() => {
    fetchMenuGroupList()
  }, [])

  const fetchMenuGroupList = async () => {
    try {
      const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/menuGroup/GetSelectMenuGroup')
      const raw = await res.text()
      let data = raw

      try {
        data = JSON.parse(raw)
      } catch {}

      setMenuGroupList(Array.isArray(data) ? data : data.data || [])
    } catch (err) {
      console.error('GetSelectMenuGroup error =>', err)
    }
  }

  const fetchSubMenuList = async smId => {
    try {
      // ส่ง sm_id ผ่าน query string (ถูกต้องสำหรับ GET)
      const res = await fetch(`http://192.168.161.79:5010/apiTrackingSystem/submenu/ListSubMenus?sm_id=${smId}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      })

      const raw = await res.text()
      let data = raw

      try {
        data = JSON.parse(raw)
      } catch {}

      setSubMenuList(Array.isArray(data) ? data : data.data || [])
    } catch (err) {
      console.error('ListSubMenus error =>', err)
    }
  }

  const handleToggleStatus = async row => {
    const currentStatus = (row.ss_status || '').toLowerCase()
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'

    const result = await Swal.fire({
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

    if (!result.isConfirmed) return

    try {
      // loading ตอนกำลัง update (show loading while updating)
      showLoadingSwal()

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/submenu/UpdateMenuSubStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ss_id: row.ss_id,
          ss_status: newStatus,
          ss_updated_by: user?.employeeID
        })
      })

      if (!response.ok) {
        throw new Error('Failed update')
      }

      // ✅ แจ้งเตือนสำเร็จ (success toast)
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

      // 🔁 รีโหลด datatable เมนู (reload sub menu datatable)
      if (menuGroup) {
        // ถ้ามีเมนูหลักที่เลือกอยู่ → reload จาก backend
        fetchSubMenuList(menuGroup)
      } else {
        // ถ้าไม่มี (กันกรณีพิเศษ) → update แค่ใน state เดิม
        setSubMenuList(prev => prev.map(item => (item.ss_id === row.ss_id ? { ...item, ss_status: newStatus } : item)))
      }
    } catch (err) {
      console.error('UpdateMenuSubStatus error =>', err)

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

      // ถ้าอยากให้ฝั่งจอ sync กับ backend อีกรอบตอน error
      if (menuGroup) {
        fetchSubMenuList(menuGroup)
      }
    }
  }

  const handleSaveData = async () => {
    const name = menuName.trim()
    const controller = menuController.trim()

    if (!menuGroup) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Menu Group',
        confirmButtonText: 'OK',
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
        text: 'กรุณากรอก Menu Name',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      return
    }

    if (!controller) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Menu Controller',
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
      text: 'คุณต้องการบันทึกเมนูนี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Register',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirmResult.isConfirmed) {
      return
    }

    try {
      showLoadingSwal()

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/submenu/InsertMenuSub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sm_id: Number(menuGroup),
          ss_name: name,
          ss_link: controller,
          ss_created_by: user?.employeeID
        })
      })

      const raw = await response.text()

      // console.log('InsertMenuSub raw =>', raw)
      let parsed = raw

      try {
        parsed = JSON.parse(raw)
      } catch {}

      const code =
        typeof parsed === 'number' ? parsed : typeof parsed === 'string' ? Number(parsed) : Number(parsed?.result ?? 5)

      if (code === 1) {
        Swal.fire({
          icon: 'success',
          title: 'Saved',
          text: 'Menu ถูกบันทึกเรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        if (menuGroup) {
          fetchSubMenuList(menuGroup)
        }

        setMenuName('')
        setMenuController('')
      } else if (code === 2) {
        Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Menu รายการนี้อยู่แล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
      } else {
        Swal.fire({
          icon: 'error',
          title: 'บันทึกไม่สำเร็จ',
          text: 'ไม่สามารถบันทึก Menu ได้',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
      }
    } catch (err) {
      console.error('InsertMenuSub error =>', err)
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

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    if (!q) return subMenuList

    return subMenuList.filter(r =>
      `${r.ss_id} ${r.sm_name} ${r.ss_name} ${r.ss_link} ${r.ss_order} ${r.ss_status}  ${r.ss_updated_at}`
        .toLowerCase()
        .includes(q)
    )
  }, [subMenuList, search])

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
    const header = [
      'No',
      'Menu Group Name',
      'Sub Menu Name',
      'Menu Controller',
      'Menu Order No',
      'Status',
      'Last Update',
      'Action'
    ]

    const csvRows = [
      header.join(','),
      ...filtered.map(r =>
        [r.ss_id, r.sm_name, `"${r.ss_name}"`, r.ss_link, r.ss_order, r.ss_status, r.ss_updated_at].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'menuDetailData.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const [openEditGroup, setOpenEditGroup] = useState(false)
  const [editingMenuGroupId, setEditingMenuGroupId] = useState(null)
  const [editMenuName, setEditMenuName] = useState('')
  const [editMenuController, setEditMenuController] = useState('')
  const [editMenuOrderNo, setEditMenuOrderNo] = useState('')

  const handleOpenEditGroup = row => {
    setEditingMenuGroupId(row.ss_id)
    setEditMenuName(row.ss_name || '')
    setEditMenuController(row.ss_link || '')
    setEditMenuOrderNo(row.ss_order || '')
    setOpenEditGroup(true)
  }

  const handleCloseEditGroup = () => {
    setOpenEditGroup(false)
    setEditingMenuGroupId(null)
    setEditMenuName('')
    setEditMenuController('')
    setEditMenuOrderNo('')
  }

  const handleUpdateMenuGroup = async () => {
    const id = editingMenuGroupId
    const name = editMenuName.trim()
    const controller = editMenuController.trim()
    const orderNo = editMenuOrderNo

    if (!name) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Menu Name',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      return
    }

    if (!controller) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Menu Controller',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      return
    }

    // ✅ Confirm ก่อนอัปเดต
    const confirmResult = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: 'คุณต้องการแก้ไขเมนูนี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirmResult.isConfirmed) {
      return
    }

    try {
      // loading ตอนอัปเดต
      showLoadingSwal()

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/submenu/UpdateMenuSub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ss_id: id,
          ss_name: name,
          ss_link: controller,
          ss_order: Number(orderNo || 0),
          ss_updated_by: user?.employeeID
        })
      })

      const raw = await response.text()

      // console.log('UpdateMenuSub raw =>', raw)
      let parsed = raw

      try {
        parsed = JSON.parse(raw)
      } catch {}

      const code =
        typeof parsed === 'number' ? parsed : typeof parsed === 'string' ? Number(parsed) : Number(parsed?.result ?? 5)

      if (code === 1) {
        Swal.fire({
          icon: 'success',
          title: 'Updated',
          text: 'Menu ถูกแก้ไขเรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        if (menuGroup) {
          fetchSubMenuList(menuGroup)
        }

        setOpenEditGroup(false)
        setEditingMenuGroupId(null)
        setEditMenuName('')
        setEditMenuController('')
        setEditMenuOrderNo('')
      } else if (code === 2) {
        Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Menu รายการนี้อยู่แล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
      } else {
        Swal.fire({
          icon: 'error',
          title: 'แก้ไขไม่สำเร็จ',
          text: 'ไม่สามารถแก้ไข Menu ได้',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
      }
    } catch (err) {
      console.error('UpdateMenuSub error =>', err)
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
      <Card style={{ borderRadius: '20px' }}>
        <Stack
          direction='row'
          alignItems='center'
          spacing={1.5}
          sx={{ mt: 1.5 }}
          style={{ padding: '15px 15px 15px 15px' }}
        >
          <i className='ri-filter-line text-[26px] ' />
          <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
            Filter Workflow Group
          </Typography>
        </Stack>
        <Grid container spacing={3} style={{ padding: '0px 15px 0px 15px' }}>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth size='small'>
              <InputLabel sx={{ fontSize: 14 }}>
                <span style={{ color: 'red' }}>* </span>Select Workflow Group
              </InputLabel>
              <Select
                label='Select Workflow Group'
                value={selDepartment}
                onChange={e => {
                  const smId = e.target.value

                  setSelDepartment(smId)
                }}
                sx={{
                  borderRadius: 1,
                  '& .MuiSelect-select': { py: 2.4, fontSize: 14 }
                }}
              >
                {menuGroupList.map(mg => (
                  <MenuItem key={mg.sm_id} value={mg.sm_id}>
                    {mg.sm_name}
                  </MenuItem>
                ))}
              </Select>
              <span style={{ fontSize: '12px', color: 'red', fontWeight: '700', marginTop: '4px' }}>
                * Please select Workflow Group
              </span>
            </FormControl>
          </Grid>
        </Grid>
        <Box sx={{ borderBottom: '1px dotted #848484ab', my: 5 }} />
        {selDepartment && (
          <>
            <Stack
              direction='row'
              alignItems='center'
              spacing={1.5}
              sx={{ mt: 1.5 }}
              style={{ padding: '0px 15px 15px 15px' }}
            >
              <i className='ri-checkbox-multiple-line text-[26px] ' />
              <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
                Form Register Workflow Detail1111
              </Typography>
            </Stack>
            <Grid container spacing={3} style={{ padding: '0px 15px 0px 15px' }}>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth size='small'>
                  <InputLabel sx={{ fontSize: 14 }}>
                    <span style={{ color: 'red' }}>* </span>
                    Select Approve Level
                  </InputLabel>

                  <Select
                    label='Select Approve Level'
                    value={selDepartment}
                    onChange={e => setSelDepartment(e.target.value)}
                    sx={{
                      borderRadius: 1,
                      '& .MuiSelect-select': { py: 2.4, fontSize: 14 }
                    }}
                  >
                    {menuGroupList.map(item => (
                      <MenuItem key={item.sm_id} value={item.sm_id}>
                        {item.sm_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth size='small'>
                  <InputLabel sx={{ fontSize: 14 }}>
                    <span style={{ color: 'red' }}>* </span>
                    Select Approve Type
                  </InputLabel>

                  <Select
                    label='Select Approve Type'
                    value={selDepartment}
                    onChange={e => setSelDepartment(e.target.value)}
                    sx={{
                      borderRadius: 1,
                      '& .MuiSelect-select': { py: 2.4, fontSize: 14 }
                    }}
                  >
                    {menuGroupList.map(item => (
                      <MenuItem key={item.sm_id} value={item.sm_id}>
                        {item.sm_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth size='small'>
                  <InputLabel sx={{ fontSize: 14 }}>
                    <span style={{ color: 'red' }}>* </span>
                    Select Users
                  </InputLabel>

                  <Select
                    label='Select Users'
                    value={selDepartment}
                    onChange={e => setSelDepartment(e.target.value)}
                    sx={{
                      borderRadius: 1,
                      '& .MuiSelect-select': { py: 2.4, fontSize: 14 }
                    }}
                  >
                    {menuGroupList.map(item => (
                      <MenuItem key={item.sm_id} value={item.sm_id}>
                        {item.sm_name}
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
                      px: 5,
                      borderRadius: 1,
                      fontWeight: 600,
                      background: '#506cd1',
                      py: 2.5,
                      gap: 1.5
                    }}
                    onClick={handleSaveData}
                  >
                    <i className='ri-save-line text-[18px]' style={{ fontSize: 20 }}></i>
                    Save
                  </Button>
                </Box>
              </Grid>
            </Grid>
            <Box sx={{ borderBottom: '1px dotted #848484ab', my: 5 }} />
          </>
        )}

        <Box sx={{ mb: 4 }}>
          <Stack
            direction='row'
            alignItems='center'
            spacing={1.5}
            sx={{ mt: 1.5 }}
            style={{ padding: '0px 15px 0px 15px' }}
          >
            <i className='ri-table-alt-line text-[26px] ' />
            <Typography variant='h5' component='span' fontWeight={600}>
              Workflow Detail Data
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
        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th style={{ fontWeight: '700' }}>No</th>
                <th style={{ fontWeight: '700' }}>Approve Level</th>
                <th style={{ fontWeight: '700' }}>Approve By</th>
                <th style={{ fontWeight: '700' }}>Approve Type</th>
                <th style={{ fontWeight: '700' }}>Status</th>
                <th style={{ fontWeight: '700' }}>Last Updated</th>
                <th style={{ fontWeight: '700' }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {subMenuList.map((row, index) => (
                <tr key={`row-${index}`}>
                  <td className='!plb-1' style={{ textAlign: 'center' }}>
                    <Typography>{index + 1}</Typography>
                  </td>

                  <td className='!plb-1'>
                    <div className='flex gap-2 ' style={{ justifyContent: 'center' }}>
                      <i className={row.sm_icon}></i>
                      <Typography color='text.primary' className='font-medium'>
                        {row.sm_name}
                      </Typography>
                    </div>
                  </td>
                  <td className='!plb-1'>
                    <Typography>{row.ss_name}</Typography>
                  </td>
                  <td className='!plb-1'>
                    <Typography>{row.ss_link}</Typography>
                  </td>

                  <td className='!plb-1'>
                    <div className='flex gap-2 items-center' style={{ justifyContent: 'center' }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          backgroundColor: getRandomColor(),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 600,
                          color: '#fff',
                          fontSize: 14
                        }}
                      >
                        {row.ss_order}
                      </div>
                    </div>
                  </td>

                  <td className='!plb-1' style={{ textAlign: 'center' }}>
                    <Chip
                      className='capitalize'
                      variant='tonal'
                      color={getStatusColor(row.ss_status)}
                      label={getStatusLabel(row.ss_status)}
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
                          src={`https://intranet.tbkk.co.th/employee_photos/${row.ss_updated_by}.jpg`}
                          size={34}
                        />
                        <div className='flex flex-col'>
                          <Typography color='text.primary' className='font-medium'>
                            {row.ss_updated_by_firstname + ' ' + row.ss_updated_by_lastname}
                          </Typography>
                          <Typography variant='body2' color='text.secondary'>
                            {formatDateTime(row.ss_updated_at)}
                          </Typography>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className='!pb-1'>
                    <div className='flex items-center gap-4'>
                      <button
                        type='button'
                        className='text-textSecondary'
                        title='Disable / Delete'
                        style={{ background: 'transparent', cursor: 'pointer' }}
                        onClick={() => handleToggleStatus(row)}
                      >
                        <i className='ri-refresh-line text-[20px]' />
                      </button>
                      <button
                        type='button'
                        className='text-textSecondary'
                        title='View / Edit'
                        style={{ background: 'transparent', cursor: 'pointer' }}
                        onClick={() => handleOpenEditGroup(row)}
                      >
                        <i className='ri-edit-box-line text-[20px]' />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {paged.length === 0 && (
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
      <Modal
        open={openEditGroup}
        onClose={handleCloseEditGroup}
        aria-labelledby='edit-menu-group-title'
        aria-describedby='edit-menu-group-description'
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
          {/* Title */}
          <Typography
            id='edit-menu-group-title'
            variant='h5'
            fontWeight={700}
            sx={{ mb: 1, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
          >
            Edit Menu Detail
          </Typography>
          <Typography
            id='edit-menu-group-description'
            sx={{
              mb: 3,
              color: '#545454',
              textAlign: 'center',
              py: '5px',
              pb: '25px'
            }}
          >
            Edit menu details for the system.
          </Typography>
          <TextField
            fullWidth
            label={
              <span style={{ color: '#545454' }}>
                <span style={{ color: 'red' }}>*</span> Menu Name
              </span>
            }
            value={editMenuName}
            onChange={e => setEditMenuName(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { mb: 1, py: 2.6, color: '#545454' },
              borderRadius: 1,
              marginBottom: '10px'
            }}
          />
          <TextField
            fullWidth
            label={
              <span style={{ color: '#545454' }}>
                <span style={{ color: 'red' }}>*</span> Menu Controller
              </span>
            }
            value={editMenuController}
            onChange={e => setEditMenuController(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { mb: 1, py: 2.6, color: '#545454' },
              borderRadius: 1,
              marginBottom: '10px'
            }}
          />
          <TextField
            fullWidth
            type='number'
            label={
              <span style={{ color: '#545454' }}>
                <span style={{ color: 'red' }}>*</span> Menu Order No.
              </span>
            }
            value={editMenuOrderNo}
            onChange={e => setEditMenuOrderNo(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { mb: 1, py: 2.6, color: '#545454' },
              borderRadius: 1,
              marginBottom: '15px'
            }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
            <Button variant='outlined' color='secondary' onClick={handleCloseEditGroup}>
              Cancel
            </Button>
            <Button variant='contained' onClick={handleUpdateMenuGroup}>
              Update
            </Button>
          </Box>
        </Box>
      </Modal>
    </>
  )
}

export default ManageWorkflowDetail
