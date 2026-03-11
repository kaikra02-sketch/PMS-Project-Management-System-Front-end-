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
import Skeleton from '@mui/material/Skeleton'
import Swal from 'sweetalert2'

import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'
import { getUser } from '@/utils/session'

const user = getUser()

const ManageMenuGroup = () => {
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

  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/menuGroup/ListMenusGroup'

  const [rowsData, setRowsData] = useState([])

  // ✅ Loading สำหรับตาราง
  const [loading, setLoading] = useState(false)

  const fetchData = async () => {
    setLoading(true)

    try {
      const response = await fetch(API_URL)

      if (!response.ok) {
        const t = await response.text().catch(() => '')
        throw new Error(`HTTP ${response.status} ${t}`)
      }

      const data = await response.json()
      const list = Array.isArray(data) ? data : []

      const formatted = list.map((item, index) => ({
        id: item.sm_id,
        smName: item.sm_name,
        smIcon: item.sm_icon,
        smOrderNo: item.sm_order,
        smStatus: item.sm_status,
        smUpdatedAt: item.sm_updated_at,
        No: index + 1,
        avatarSrcUpdate: `https://intranet.tbkk.co.th/employee_photos/${item.updated_by}.jpg`,
        fullNameUpdate: `${item.sm_updated_by_firstname ?? ''} ${item.sm_updated_by_lastname ?? ''}`.trim()
      }))

      setRowsData(formatted)
    } catch (error) {
      console.error('Error fetching menu groups:', error)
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
  // ✅ Skeleton 5 rows (7 columns)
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
            <Skeleton variant='text' width={170} />
          </div>
        </td>

        {/* Menu Icon */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='rounded' width={26} height={26} sx={{ mx: 'auto' }} />
        </td>

        {/* Menu Order No. */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='rounded' width={34} height={34} sx={{ mx: 'auto', borderRadius: '25%' }} />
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

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rowsData

    return rowsData.filter(r =>
      `${r.No} ${r.smName} ${r.smIcon} ${r.smOrderNo} ${r.smStatus} ${r.fullNameUpdate}`.toLowerCase().includes(q)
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
    // ✅ export ให้ตรงกับฟิลด์จริง
    const header = ['No', 'Menu Group Name', 'Menu Icon', 'Menu Order No', 'Status', 'Last Updated', 'Updated By']
    const csvRows = [
      header.join(','),
      ...filtered.map(r =>
        [
          r.No,
          `"${(r.smName ?? '').replaceAll('"', '""')}"`,
          r.smIcon,
          r.smOrderNo,
          r.smStatus,
          r.smUpdatedAt,
          `"${(r.fullNameUpdate ?? '').replaceAll('"', '""')}"`
        ].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'listMenuGroupDetail.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const [openAdd, setOpenAdd] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const [newGroupIcon, setNewGroupIcon] = useState('')

  const handleOpenAdd = () => {
    setNewGroupName('')
    setNewGroupIcon('')
    setOpenAdd(true)
  }

  const handleCloseAdd = () => setOpenAdd(false)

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
    const currentStatus = (row.smStatus || '').toLowerCase()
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

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/menuGroup/UpdateMenuGroupStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sm_id: row.id,
          sm_status: newStatus,
          sm_updated_by: user?.employeeID
        })
      })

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

      // ✅ refresh ให้เห็น skeleton ระหว่างโหลด
      await fetchData()
    } catch (err) {
      console.error('UpdateMenuGroupStatus error =>', err)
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

  const handleSaveAdd = async () => {
    const name = newGroupName.trim()
    const icon = newGroupIcon.trim()

    if (!name) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอกชื่อ Menu Group Name',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!icon) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอกค่า Menu Icon',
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
        title: 'รูปแบบชื่อไม่ถูกต้อง',
        text: 'กรุณากรอก Menu Group Name เฉพาะภาษาอังกฤษและตัวเลขเท่านั้น',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    const iconRegex = /^ri-[a-z0-9-]+$/i
    if (!iconRegex.test(icon)) {
      Swal.fire({
        icon: 'error',
        title: 'รูปแบบ Icon ไม่ถูกต้อง',
        text: 'กรุณากรอกค่า Icon ในรูปแบบเช่น "ri-home-smile-line"',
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
      text: 'คุณต้องการบันทึก Menu Group นี้หรือไม่',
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

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/menuGroup/InsertMenuGroup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sm_name: name,
          sm_icon: icon,
          sm_created_by: user?.employeeID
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
          text: 'Menu Group ถูกเพิ่มเรียบร้อย',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        setOpenAdd(false)
        setNewGroupName('')
        setNewGroupIcon('')
        await fetchData()
      } else if (code === 2) {
        await Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Menu Group ชื่อนี้อยู่ในระบบแล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
        await fetchData()
      } else {
        await Swal.fire({
          icon: 'error',
          title: 'บันทึกไม่สำเร็จ',
          text: 'ไม่สามารถบันทึก Menu Group ได้',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
        await fetchData()
      }
    } catch (err) {
      console.error('InsertMenuGroup error =>', err)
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
      await fetchData()
    }
  }

  const [openEditGroup, setOpenEditGroup] = useState(false)
  const [editingMenuGroupId, setEditingMenuGroupId] = useState(null)
  const [editMenuName, setEditMenuName] = useState('')
  const [editMenuIcon, setEditMenuIcon] = useState('')
  const [editMenuOrderNo, setEditMenuOrderNo] = useState('')

  const handleOpenEdit = row => {
    setEditingMenuGroupId(row.id)
    setEditMenuName(row.smName || '')
    setEditMenuIcon(row.smIcon || '')
    setEditMenuOrderNo(row.smOrderNo ?? '')
    setOpenEditGroup(true)
  }

  const handleCloseEditGroup = () => {
    setOpenEditGroup(false)
    setEditingMenuGroupId(null)
    setEditMenuName('')
    setEditMenuIcon('')
    setEditMenuOrderNo('')
  }

  const handleUpdateMenuGroup = async () => {
    const id = editingMenuGroupId
    const name = editMenuName.trim()
    const icon = editMenuIcon.trim()
    const orderNo = editMenuOrderNo

    if (!name) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอกชื่อ Menu Group',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!icon) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอกค่า Menu Icon',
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
        title: 'รูปแบบชื่อไม่ถูกต้อง',
        text: 'กรุณากรอกชื่อเฉพาะภาษาอังกฤษและตัวเลขเท่านั้น',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    const iconRegex = /^ri-[a-z0-9-]+$/i
    if (!iconRegex.test(icon)) {
      Swal.fire({
        icon: 'error',
        title: 'รูปแบบ Icon ไม่ถูกต้อง',
        text: 'กรุณากรอกค่า Icon ในรูปแบบเช่น "ri-home-smile-line"',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    const confirmResult = await Swal.fire({
      icon: 'warning',
      title: 'ยืนยันการแก้ไข?',
      text: 'คุณต้องการแก้ไข Menu Group นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirmResult.isConfirmed) return

    try {
      showLoadingSwal('Updating...', 'Please wait a moment')

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/menuGroup/UpdateMenuGroup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sm_id: id,
          sm_name: name,
          sm_icon: icon,
          sm_order: orderNo,
          updated_by: user?.employeeID
        })
      })

      const raw = await response.text()
      let result = raw
      try {
        result = JSON.parse(raw)
      } catch {}

      const code =
        typeof result === 'number' ? result : typeof result === 'string' ? Number(result) : Number(result?.result ?? 5)

      Swal.close()

      if (code === 1) {
        await Swal.fire({
          icon: 'success',
          title: 'Updated',
          text: 'Menu Group ถูกแก้ไขเรียบร้อยแล้ว',
          timer: 1200,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        await fetchData()
        handleCloseEditGroup()
      } else if (code === 2) {
        await Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Menu Group ชื่อนี้อยู่แล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
        await fetchData()
      } else {
        await Swal.fire({
          icon: 'error',
          title: 'แก้ไขไม่สำเร็จ',
          text: 'ไม่สามารถแก้ไข Menu Group ได้',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
      }
    } catch (err) {
      console.error('UpdateMenuGroup error =>', err)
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
              Menu Group Data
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
                    <i className='ri-search-line text-[18px]'></i>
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
                px: 3,
                boxShadow: '0px 0px 0px rgba(124, 77, 255, 0.4)',
                background: '#506cd1',
                textTransform: 'none',
                fontWeight: 600,
                gap: 1.5
              }}
            >
              <i className='ri-add-line text-[18px]' style={{ fontSize: 20 }}></i>
              Register Menu Group
            </Button>
          </Box>
        </Box>

        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>No</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Menu Group Name</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Menu Icon</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Menu Order No.</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Status</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Last Updated</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {/* ✅ Loading -> Skeleton */}
              {loading ? (
                renderSkeletonRows(5)
              ) : paged.length > 0 ? (
                paged.map((row, index) => (
                  <tr key={`${row.No}-${index}`}>
                    <td className='!plb-1' style={{ textAlign: 'center' }}>
                      <Typography color='text.primary' className='font-medium'>
                        {row.No}
                      </Typography>
                    </td>

                    <td className='!plb-1'>
                      <div className='flex gap-2' style={{ justifyContent: 'center' }}>
                        <Typography color='text.primary' className='font-medium'>
                          {row.smName}
                        </Typography>
                      </div>
                    </td>

                    <td className='!plb-1'>
                      <div className='flex gap-2 ' style={{ justifyContent: 'center' }}>
                        <i className={row.smIcon} style={{ background: '#4f66d0' }}></i>
                      </div>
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
                            color: '#fff',
                            fontSize: 14,
                            background: '#4f66d0',
                            boxShadow: '2px 2px 4px 0px #0000002e'
                          }}
                        >
                          {row.smOrderNo}
                        </div>
                      </div>
                    </td>

                    <td className='!plb-1' style={{ textAlign: 'center' }}>
                      <Chip
                        className='capitalize'
                        variant='tonal'
                        style={{ height: '31px', borderRadius: '35px' }}
                        color={getStatusColor(row.smStatus)}
                        label={getStatusLabel(row.smStatus)}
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
                              {row.fullNameUpdate || '-'}
                            </Typography>
                            <Typography variant='body2' color='text.secondary'>
                              {formatDateTime(row.smUpdatedAt)}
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
                ))
              ) : (
                <tr>
                  {/* ✅ 7 columns */}
                  <td colSpan={7}>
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

      {/* ====================== ADD MODAL ====================== */}
      <Modal
        open={openAdd}
        onClose={handleCloseAdd}
        aria-labelledby='add-permission-group-title'
        aria-describedby='add-permission-group-description'
        style={{ boxShadow: '0px 0px 0px 0px #ffffff59' }}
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
            sx={{
              mb: 1,
              textAlign: 'center',
              fontSize: '1.325rem',
              padding: '25px 0px 0px 0px',
              color: '#545454'
            }}
          >
            Register Menu Group
          </Typography>

          <Typography
            id='add-permission-group-description'
            sx={{ mb: 1, textAlign: 'center', padding: '5px 0px 25px 0px', color: '#545454' }}
          >
            Create a new menu group name for the system.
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
                <span>Fill Menu Group Name</span>
              </span>
            }
            value={newGroupName}
            onChange={e => setNewGroupName(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { py: 4, color: '#545454' },
              borderRadius: 1,
              marginBottom: '15px'
            }}
          />

          <TextField
            fullWidth
            label={
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {newGroupIcon?.trim() ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Fill Menu Icon</span>
              </span>
            }
            value={newGroupIcon}
            onChange={e => setNewGroupIcon(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { py: 4, color: '#545454' },
              borderRadius: 1,
              marginBottom: '15px'
            }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
            <Button variant='contained' onClick={handleSaveAdd} disabled={!newGroupIcon.trim() || !newGroupName.trim()}>
              Save
            </Button>
            <Button variant='outlined' color='secondary' onClick={handleCloseAdd}>
              Cancel
            </Button>
          </Box>
        </Box>
      </Modal>

      {/* ====================== EDIT MODAL ====================== */}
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
            width: 500,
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
            Edit Menu Group
          </Typography>

          <Typography
            id='edit-permission-group-description'
            sx={{ mb: 3, textAlign: 'center', py: '5px', pb: '25px', color: '#545454' }}
          >
            Edit menu group name for the system.
          </Typography>

          <TextField
            fullWidth
            label={
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {editMenuName?.trim() ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Fill Menu Group Name</span>
              </span>
            }
            value={editMenuName}
            onChange={e => setEditMenuName(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { mb: 1, py: 2.4, color: '#545454', borderColor: '#fff' },
              borderRadius: 1,
              marginBottom: '20px'
            }}
          />

          <TextField
            fullWidth
            label={
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {editMenuIcon?.trim() ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Fill Menu Icon</span>
              </span>
            }
            value={editMenuIcon}
            onChange={e => setEditMenuIcon(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { mb: 1, py: 2.4, color: '#545454', borderColor: '#fff' },
              borderRadius: 1,
              marginBottom: '20px'
            }}
          />

          <TextField
            fullWidth
            label={
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {editMenuOrderNo ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Fill Menu Order No</span>
              </span>
            }
            value={editMenuOrderNo}
            onChange={e => setEditMenuOrderNo(e.target.value)}
            sx={{
              '& .MuiInputBase-input': { mb: 1, py: 2.4, color: '#545454', borderColor: '#fff' },
              borderRadius: 1,
              marginBottom: '20px'
            }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
            <Button
              variant='contained'
              onClick={handleUpdateMenuGroup}
              disabled={!editMenuName.trim() || !editMenuIcon.trim() || !editMenuOrderNo}
            >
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

export default ManageMenuGroup
