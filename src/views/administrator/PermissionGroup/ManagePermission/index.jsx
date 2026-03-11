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

import Swal from 'sweetalert2'
import Skeleton from '@mui/material/Skeleton'

import { getUser } from '@/utils/session'
import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'

const user = getUser()

const ManagePermission = () => {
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

  const [permissionGroup, setPermissionGroup] = useState('')
  const [permissionGroupList, setPermissionGroupList] = useState([])
  const [permissionDetailRows, setPermissionDetailRows] = useState([])
  const [permissionGroupSearch, setPermissionGroupSearch] = useState('')
  const [menuGroup, setMenuGroup] = useState('')
  const [menuDetail, setMenuDetail] = useState('')
  const [menuGroupList, setMenuGroupList] = useState([])
  const [menuDetailList, setMenuDetailList] = useState([])
  const [menuGroupSearch, setMenuGroupSearch] = useState('')
  const [subMenuSearch, setSubMenuSearch] = useState('')
  // ✅ Loading สำหรับตาราง Permission Detail
  const [loading, setLoading] = useState(false)

  const fetchPermissionGroups = async () => {
    try {
      const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/permission/GetSelectPermissionGroups')
      const data = await res.json()
      setPermissionGroupList(data || [])
    } catch (err) {
      console.error('Error fetching permission groups:', err)
    }
  }

  // ✅ ใส่ loading + กันค้าง + กัน unmount
  const fetchPermissionDetail = async spgId => {
    if (!spgId) {
      setPermissionDetailRows([])
      return
    }

    const controller = new AbortController()
    setLoading(true)

    try {
      const res = await fetch(
        `http://192.168.161.79:5010/apiTrackingSystem/permission/ListPermissionDetail?spg_id=${spgId}`,
        { signal: controller.signal }
      )

      if (!res.ok) {
        const t = await res.text().catch(() => '')
        throw new Error(`HTTP ${res.status} ${t}`)
      }

      const data = await res.json()
      setPermissionDetailRows(Array.isArray(data) ? data : [])
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Error fetch ListPermissionDetail:', err)
      }
      setPermissionDetailRows([])
    } finally {
      setLoading(false)
    }

    return () => controller.abort()
  }

  const fetchMainMenuGroup = async spgId => {
    if (!spgId) {
      setMenuGroupList([])
      return
    }

    try {
      const res = await fetch(`http://192.168.161.79:5010/apiTrackingSystem/menuGroup/ListMenusGroup?spg_id=${spgId}`)
      const data = await res.json()
      setMenuGroupList(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetch ListMenuGroup:', err)
      setMenuGroupList([])
    }
  }

  const fetchSubMenuDetail = async smId => {
    if (!smId) {
      setMenuDetailList([])
      setMenuDetail('')
      return
    }

    try {
      const res = await fetch(`http://192.168.161.79:5010/apiTrackingSystem/submenu/GetSelectSubMenu?sm_id=${smId}`)
      const data = await res.json()
      setMenuDetailList(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetch GetSelectSubMenu:', err)
      setMenuDetailList([])
      setMenuDetail('')
    }
  }

  useEffect(() => {
    fetchPermissionGroups()
  }, [])

  // ✅ Skeleton 5 rows สำหรับตารางนี้ (6 คอลัมน์)
  const renderSkeletonRows = (rows = 5) => {
    return Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        {/* No */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>

        {/* Menu Group Name */}
        <td className='!plb-1'>
          <div className='flex gap-2 items-center' style={{ justifyContent: 'center' }}>
            <Skeleton variant='rounded' width={22} height={22} />
            <Skeleton variant='text' width={160} />
          </div>
        </td>

        {/* Sub Menu name */}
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
          </div>
        </td>
      </tr>
    ))
  }

  const handleToggleStatus = async row => {
    const currentStatus = (row.spd_status || '').toLowerCase()
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'

    const confirm = await Swal.fire({
      title: 'Confirm Update',
      text: `คุณต้องการเปลี่ยนสถานะเป็น "${newStatus}" ใช่หรือไม่?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      focusConfirm: true, // ✅ Enter กดได้เลย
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
        'http://192.168.161.79:5010/apiTrackingSystem/permission/UpdatePermissionDetailStatus',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            spd_id: row.spd_id,
            spd_status: newStatus,
            spd_updated_by: user?.employeeID
          })
        }
      )

      if (!response.ok) {
        const t = await response.text().catch(() => '')
        throw new Error(`Failed update: HTTP ${response.status} ${t}`)
      }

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

      // ✅ refresh ตาราง (และจะเห็น skeleton ระหว่างโหลด)
      if (permissionGroup) {
        await fetchPermissionDetail(permissionGroup)
      } else {
        setPermissionDetailRows(prev =>
          prev.map(item => (item.spd_id === row.spd_id ? { ...item, spd_status: newStatus } : item))
        )
      }
    } catch (err) {
      console.error('UpdatePermissionDetailStatus error =>', err)
      Swal.close()

      await Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      if (permissionGroup) {
        await fetchPermissionDetail(permissionGroup)
      }
    }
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

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return permissionDetailRows
    return permissionDetailRows.filter(r => JSON.stringify(r).toLowerCase().includes(q))
  }, [permissionDetailRows, search])

  const paged = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage]
  )

  const handleExport = () => {
    const header = ['No', 'Menu Group Name', 'Sub Menu Name', 'Status', 'Last Update']

    const csvRows = [
      header.join(','),
      ...filtered.map((r, idx) =>
        [
          idx + 1,
          r.sm_name || '',
          `"${(r.ss_name || '').replace(/"/g, '""')}"`,
          r.spd_status || '',
          r.spd_updated_at || ''
        ].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listPermissionDetail.csv'
    a.click()

    URL.revokeObjectURL(url)
  }

  const handleChangePage = (_, newPage) => setPage(newPage)

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

  const handleSaveData = async () => {
    if (!permissionGroup) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Permission Group',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!menuGroup) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Main Menu Group',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!menuDetail) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Sub Menu Name',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    const nextOrder = (permissionDetailRows?.length || 0) + 1

    const confirmResult = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Register',
      text: 'คุณต้องการบันทึก Permission Detail นี้หรือไม่',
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
      showLoadingSwal()

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/permission/InsertPermissionDetail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spg_id: Number(permissionGroup),
          ss_id: Number(menuDetail),
          spd_order: Number(nextOrder),
          spd_created_by: user?.employeeID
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
          text: 'Permission Detail ถูกบันทึกเรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        if (permissionGroup) {
          await fetchPermissionDetail(permissionGroup) // ✅ refresh (มี skeleton)
        }
      } else if (code === 2) {
        Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Permission Detail รายการนี้อยู่แล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
      } else {
        Swal.fire({
          icon: 'error',
          title: 'บันทึกไม่สำเร็จ',
          text: 'ไม่สามารถบันทึก Permission Detail ได้',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
      }
    } catch (err) {
      console.error('InsertPermissionDetail error =>', err)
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
      <Card style={{ padding: '15px 0px 0px 0px', borderRadius: '20px' }}>
        <Stack
          direction='row'
          alignItems='center'
          spacing={1.5}
          sx={{ mt: 1.5 }}
          style={{ padding: '0px 15px 15px 15px' }}
        >
          <i className='ri-checkbox-multiple-line text-[26px] ' />
          <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
            Form Register Permission Detail
          </Typography>
        </Stack>

        <Grid container spacing={4} style={{ padding: '0px 15px 0px 15px' }}>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth size='small'>
              <InputLabel
                id='permission-group-label'
                sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
              >
                {permissionGroup ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Select Permission Group</span>
              </InputLabel>

              <Select
                labelId='permission-group-label'
                value={permissionGroup}
                label='Select Permission Group'
                onChange={e => {
                  const spgId = e.target.value
                  setPermissionGroup(spgId)

                  // reset dependent
                  setMenuGroup('')
                  setMenuDetail('')
                  setMenuDetailList([])

                  fetchPermissionDetail(spgId)
                  fetchMainMenuGroup(spgId)
                }}
                sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.4, fontSize: 14 } }}
                MenuProps={{
                  PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 360 } },
                  onExited: () => setPermissionGroupSearch('') // ✅ เคลียร์ search ตอนปิดเมนู
                }}
              >
                <MenuItem
                  disableRipple
                  disableTouchRipple
                  divider
                  sx={{ cursor: 'default', marginTop: '-10px' }}
                  onMouseDown={e => e.stopPropagation()}
                  onClick={e => e.stopPropagation()}
                >
                  <TextField
                    autoFocus
                    size='small'
                    fullWidth
                    placeholder='Search permission group...'
                    value={permissionGroupSearch}
                    onChange={e => setPermissionGroupSearch(e.target.value)}
                    onMouseDown={e => e.stopPropagation()}
                    onClick={e => e.stopPropagation()}
                    onKeyDown={e => e.stopPropagation()}
                  />
                </MenuItem>
                {permissionGroupList
                  .filter(pg => {
                    const q = (permissionGroupSearch || '').trim().toLowerCase()
                    if (!q) return true
                    const name = (pg.spg_name || '').toLowerCase()
                    const id = String(pg.spg_id || '').toLowerCase()
                    return name.includes(q) || id.includes(q)
                  })
                  .map(pg => (
                    <MenuItem key={pg.spg_id} value={pg.spg_id}>
                      {pg.spg_name}
                    </MenuItem>
                  ))}
              </Select>

              <span style={{ fontSize: '12px', color: 'red', fontWeight: 700, marginTop: '4px' }}>
                * Please select Permission Group
              </span>
            </FormControl>
          </Grid>

          {permissionGroup && (
            <>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth size='small'>
                  <InputLabel
                    id='main-menu-group-label'
                    sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
                  >
                    {menuGroup ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>Select Main Menu Group</span>
                  </InputLabel>

                  <Select
                    labelId='main-menu-group-label'
                    label='Select Main Menu Group'
                    value={menuGroup}
                    onChange={e => {
                      const smId = e.target.value
                      setMenuGroup(smId)
                      fetchSubMenuDetail(smId)
                    }}
                    sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.4, fontSize: 14 } }}
                    MenuProps={{
                      PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 360 } },
                      onExited: () => setMenuGroupSearch('') // ✅ เคลียร์ search ตอนปิด
                    }}
                  >
                    {/* 🔎 SEARCH */}
                    <MenuItem
                      disableRipple
                      disableTouchRipple
                      divider
                      sx={{ cursor: 'default', marginTop: '-10px' }}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                    >
                      <TextField
                        autoFocus
                        size='small'
                        fullWidth
                        placeholder='Search menu group...'
                        value={menuGroupSearch}
                        onChange={e => setMenuGroupSearch(e.target.value)}
                        onMouseDown={e => e.stopPropagation()}
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => e.stopPropagation()}
                      />
                    </MenuItem>

                    {/* Filtered List */}
                    {menuGroupList
                      .filter(pg => {
                        const q = (menuGroupSearch || '').trim().toLowerCase()
                        if (!q) return true
                        const name = (pg.sm_name || '').toLowerCase()
                        const id = String(pg.sm_id || '').toLowerCase()
                        return name.includes(q) || id.includes(q)
                      })
                      .map(pg => (
                        <MenuItem key={pg.sm_id} value={pg.sm_id}>
                          {pg.sm_name}
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} md={3}>
                <FormControl fullWidth size='small'>
                  <InputLabel
                    id='sub-menu-name-label'
                    sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
                  >
                    {menuDetail ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>Select Sub Menu Name</span>
                  </InputLabel>

                  <Select
                    labelId='sub-menu-name-label'
                    label='Select Sub Menu Name'
                    value={menuDetail}
                    onChange={e => setMenuDetail(e.target.value)}
                    sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.4, fontSize: 14 } }}
                    MenuProps={{
                      PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 360 } },
                      onExited: () => setSubMenuSearch('') // ✅ เคลียร์ search ตอนปิด
                    }}
                  >
                    {/* 🔎 SEARCH */}
                    <MenuItem
                      disableRipple
                      disableTouchRipple
                      divider
                      sx={{ cursor: 'default', marginTop: '-10px' }}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                    >
                      <TextField
                        autoFocus
                        size='small'
                        fullWidth
                        placeholder='Search sub menu...'
                        value={subMenuSearch}
                        onChange={e => setSubMenuSearch(e.target.value)}
                        onMouseDown={e => e.stopPropagation()}
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => e.stopPropagation()}
                      />
                    </MenuItem>

                    {/* Filtered List */}
                    {menuDetailList
                      .filter(sub => {
                        const q = (subMenuSearch || '').trim().toLowerCase()
                        if (!q) return true
                        const name = (sub.ss_name || '').toLowerCase()
                        const id = String(sub.ss_id || '').toLowerCase()
                        return name.includes(q) || id.includes(q)
                      })
                      .map(sub => (
                        <MenuItem key={sub.ss_id} value={sub.ss_id}>
                          {sub.ss_name}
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
                      px: 6,
                      borderRadius: 1,
                      background: '#506cd1',
                      fontWeight: 600,
                      py: 2.4,
                      gap: 1.5
                    }}
                    onClick={handleSaveData}
                  >
                    <i className='ri-save-line text-[18px]' style={{ fontSize: 20 }} />
                    Save
                  </Button>
                </Box>
              </Grid>
            </>
          )}
        </Grid>

        <Box sx={{ borderBottom: '1px dotted #7f7f7f60', my: 5 }} />

        <Box sx={{ mb: 4 }} style={{ padding: '0px 0px 0px 0px' }}>
          <Stack
            direction='row'
            alignItems='center'
            spacing={1.5}
            sx={{ mt: 1.5, pb: 4, justifyContent: 'center', borderBottom: '1px dotted #7f7f7f60' }}
          >
            <i className='ri-table-alt-line text-[26px] ' />
            <Typography variant='h5' component='span' fontWeight={600}>
              Permission Detail Data
            </Typography>
          </Stack>
        </Box>

        <Box
          sx={{ display: 'flex', gap: 2, alignItems: 'center', justifyContent: 'space-between', px: 0, pt: 0, mb: 1.5 }}
          style={{ padding: '0px 15px 8px 15px' }}
        >
          <Button variant='outlined' color='secondary' onClick={handleExport}>
            <i className='ri-upload-2-line text-[20px] me-2' /> Export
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
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Menu Group Name</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Sub Menu name</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Status</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Last Updated</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {/* ✅ Loading -> Skeleton 5 rows */}
              {loading ? (
                renderSkeletonRows(5)
              ) : paged.length > 0 ? (
                paged.map((row, index) => (
                  <tr key={`row-${index}`}>
                    <td className='!plb-1' style={{ textAlign: 'center' }}>
                      <Typography color='text.primary' className='font-medium'>
                        {index + 1}
                      </Typography>
                    </td>

                    <td className='!plb-1'>
                      <div className='flex gap-2 items-center' style={{ justifyContent: 'center' }}>
                        <i className={row.sm_icon} style={{ background: '#4f66d0' }} />
                        <Typography color='text.primary' className='font-medium'>
                          {row.sm_name}
                        </Typography>
                      </div>
                    </td>

                    <td className='!plb-1' style={{ textAlign: 'center' }}>
                      <Typography color='text.primary' className='font-medium'>
                        {row.ss_name}
                      </Typography>
                    </td>

                    <td className='!plb-1' style={{ textAlign: 'center' }}>
                      <Chip
                        className='capitalize'
                        variant='tonal'
                        style={{ height: '31px', borderRadius: '35px' }}
                        color={getStatusColor(row.spd_status)}
                        label={getStatusLabel(row.spd_status)}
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
                            src={`https://intranet.tbkk.co.th/employee_photos/${row.spd_updated_by}.jpg`}
                            size={34}
                          />
                          <div className='flex flex-col'>
                            <Typography color='text.primary' className='font-medium'>
                              {row.spd_created_by_firstname + ' ' + row.spd_created_by_lastname}
                            </Typography>
                            <Typography variant='body2' color='text.secondary'>
                              {formatDateTime(row.spd_updated_at)}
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
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  {/* ✅ colSpan ต้องเท่าจำนวนคอลัมน์จริง = 6 */}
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
    </>
  )
}

export default ManagePermission
