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
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import InputLabel from '@mui/material/InputLabel'
import Skeleton from '@mui/material/Skeleton'

import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'
import { getUser } from '@/utils/session'

const user = getUser()

const FormManageAPQP = () => {
  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/manageAPQP/ListAPQP'
  const API_PHASE = 'http://192.168.161.79:5010/apiTrackingSystem/manageAPQP/SelectPhaseAPQP'
  const DEPT_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageWorkflow/SelectDepartmentMW'

  const [rowsData, setRowsData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const [role, setRole] = useState('')
  const [phaseOptions, setPhaseOptions] = useState([])

  const [APQPName, setAPQPName] = useState('')
  const [deptSearch, setDeptSearch] = useState('')
  const [selDepartment, setSelDepartment] = useState([])
  const [departmentList, setDepartmentList] = useState([])
  const [phaseSearch, setPhaseSearch] = useState('')
  const [openEdit, setOpenEdit] = useState(false)
  const [editData, setEditData] = useState(null)
  const [editApqpName, setEditApqpName] = useState('')
  const [editPhaseId, setEditPhaseId] = useState('')
  const [editDepartments, setEditDepartments] = useState([])

  // ---------------- Swal helpers ----------------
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

  // ---------------- UI helpers ----------------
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

  const truncateText = (text, max = 25) => {
    if (!text) return ''
    return text.length > max ? text.slice(0, max) + '...' : text
  }

  // ✅ Skeleton 5 rows สำหรับตารางนี้ (7 คอลัมน์)
  const renderSkeletonRows = (rows = 5) => {
    return Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        {/* No */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>

        {/* APQP Name */}
        <td className='!plb-1'>
          <div className='flex gap-2 items-center'>
            <Skeleton variant='rounded' width={22} height={22} />
            <Skeleton variant='text' width={180} />
          </div>
        </td>

        {/* Department */}
        <td className='!plb-1'>
          <div className='flex gap-2 flex-wrap'>
            <Skeleton variant='rounded' width={90} height={24} />
            <Skeleton variant='rounded' width={70} height={24} />
            <Skeleton variant='rounded' width={80} height={24} />
          </div>
        </td>

        {/* Phase */}
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <div className='flex gap-2 items-center justify-center'>
            <Skeleton variant='rounded' width={22} height={22} />
            <Skeleton variant='text' width={130} />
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

  // ---------------- API ----------------
  const fetchPhaseOptions = async () => {
    try {
      const res = await fetch(API_PHASE)
      const raw = await res.text()
      let data = raw
      try {
        data = JSON.parse(raw)
      } catch {}
      const list = Array.isArray(data) ? data : data?.data || []
      setPhaseOptions(list)
    } catch (err) {
      console.error('SelectPhaseAPQP error =>', err)
      setPhaseOptions([])
    }
  }

  const fetchDepartments = async signal => {
    try {
      const res = await fetch(DEPT_API, signal ? { signal } : undefined)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setDepartmentList(Array.isArray(data) ? data : [])
    } catch (e) {
      if (e.name !== 'AbortError') console.error('SelectDepartmentMW error =>', e)
    }
  }

  const fetchData = async signal => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(API_URL, signal ? { signal } : undefined)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()

      const formatted = (Array.isArray(data) ? data : []).map((item, index) => ({
        id: item.ma_id ?? index + 1,
        apqpNo: item.ma_id,
        apqpName: item.ma_name ?? '-',
        phaseNo: item.mpp_order ?? '-',
        phaseName: item.mpp_name ?? '-',
        phaseId: item.mpp_id ?? null,
        department: item.aname ? String(item.aname) : '-',
        status: item.ma_status ?? 'inactive',
        updated_at: item.ma_updated_at ?? null,
        fullNameUpdate: `${item.ma_updated_by_firstname || ''} ${item.ma_updated_by_lastname || ''}`.trim() || '-',
        avatarSrcUpdate: item.ma_updated_by
          ? `https://intranet.tbkk.co.th/employee_photos/${item.ma_updated_by}.jpg`
          : `https://intranet.tbkk.co.th/employee_photos/unknown.jpg`
      }))

      setRowsData(formatted)
    } catch (e) {
      if (e.name !== 'AbortError') {
        console.error('ListAPQP error =>', e)
        setError(e.message)
      }
      setRowsData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    fetchPhaseOptions()
    fetchDepartments(controller.signal)
    return () => controller.abort()
  }, [])

  const refreshTable = async () => {
    const controller = new AbortController()
    await fetchData(controller.signal)
    setPage(0)
  }

  // ---------------- Search / Paging ----------------
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rowsData
    return rowsData.filter(r =>
      `${r.apqpNo} ${r.apqpName} ${r.phaseName} ${r.status} ${r.fullNameUpdate} ${r.updated_at ?? ''}`
        .toLowerCase()
        .includes(q)
    )
  }, [rowsData, search])

  const paged = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage]
  )

  useEffect(() => setPage(0), [search, rowsData])

  const handleChangePage = (_, newPage) => setPage(newPage)

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

  // ---------------- Export ----------------
  const handleExport = () => {
    const header = ['No', 'APQP Name', 'Phase', 'Status', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filtered.map((r, idx) =>
        [
          idx + 1,
          r.apqpNo,
          `"${String(r.apqpName).replace(/"/g, '""')}"`,
          `"${String(r.phaseName).replace(/"/g, '""')}"`,
          r.status,
          r.updated_at ?? ''
        ].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listAPQPDetail.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  // ---------------- Actions ----------------
  const handleSaveAPQP = async () => {
    const name = (APQPName || '').trim()
    const mppId = Number(role)

    if (!mppId || mppId <= 0) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Phase',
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
        text: 'กรุณากรอก APQP Name',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!Array.isArray(selDepartment) || selDepartment.length === 0) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Department อย่างน้อย 1 รายการ',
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
      text: 'คุณต้องการบันทึก APQP นี้หรือไม่',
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

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageAPQP/InsertAPQP', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mpp_id: mppId,
          ma_name: name,
          sd_id: selDepartment.map(id => Number(id)),
          ma_created_by: user?.employeeID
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
          text: 'APQP ถูกบันทึกเรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })
        setAPQPName('')
        await refreshTable()
        return
      }

      if (code === 2) {
        await Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี APQP ชื่อนี้อยู่แล้ว',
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
        text: 'ไม่สามารถบันทึก APQP ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    } catch (err) {
      console.error('InsertAPQP error =>', err)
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

  const handleToggleStatus = async row => {
    const currentStatus = String(row.status ?? row.ma_status ?? '').toLowerCase()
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
      Swal.fire({
        title: 'Updating...',
        text: 'Please wait a moment',
        allowOutsideClick: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => {
          injectSwalStyle()
          Swal.showLoading()
        }
      })

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageAPQP/UpdateAPQPStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_id: row.id ?? row.ma_id,
          ma_status: newStatus,
          ma_updated_by: user?.employeeID
        })
      })

      const raw = await response.text()
      if (!response.ok) throw new Error(`HTTP ${response.status} | ${raw}`)

      setRowsData(prev => prev.map(item => (item.id === (row.id ?? row.ma_id) ? { ...item, status: newStatus } : item)))

      Swal.close()
      Swal.fire({
        icon: 'success',
        title: 'Updated Successfully',
        text: `สถานะถูกเปลี่ยนเป็น "${newStatus}" แล้ว`,
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      // ✅ refresh ตาราง เพื่อให้ข้อมูล updated_by/updated_at ล่าสุด (และโชว์ skeleton)
      await refreshTable()
    } catch (err) {
      console.error('UpdateAPQP error =>', err)
      Swal.close()
      Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })

      // ✅ รีเฟรชใหม่แม้ error เพื่อให้ state ถูกต้อง
      await refreshTable()
    }
  }

  const handleOpenEdit = row => {
    setEditData(row)
    setEditApqpName(row.apqpName ?? row.ma_name ?? '')
    setEditPhaseId(String(row.phaseId ?? row.mpp_id ?? ''))

    const depsRaw = row.ma_department ?? row.department ?? row.departments ?? ''
    const depsArr = Array.isArray(depsRaw)
      ? depsRaw
      : String(depsRaw)
          .split(',')
          .map(x => x.trim())
          .filter(Boolean)

    const mappedToIds = depsArr
      .map(v => {
        const s = String(v).trim()
        if (/^\d+$/.test(s)) return s
        const found = departmentList.find(d => String(d.sd_dept_aname).trim() === s)
        return found ? String(found.sd_id) : null
      })
      .filter(Boolean)

    setEditDepartments(mappedToIds)
    setOpenEdit(true)
  }

  const handleCloseEdit = () => {
    setOpenEdit(false)
    setEditData(null)
    setEditApqpName('')
    setEditPhaseId('')
    setEditDepartments([])
  }

  const handleUpdateApqp = async () => {
    const maId = editData?.id ?? editData?.ma_id
    const name = (editApqpName || '').trim()
    const mppId = Number(editPhaseId)

    if (!maId) {
      await Swal.fire({
        icon: 'error',
        title: 'ไม่พบข้อมูล',
        text: 'ไม่พบ ma_id ของรายการที่ต้องการแก้ไข',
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
        text: 'กรุณากรอก APQP Name',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!mppId || mppId <= 0) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Phase',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!Array.isArray(editDepartments) || editDepartments.length === 0) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก Department อย่างน้อย 1 รายการ',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Save',
      text: 'คุณต้องการบันทึกการแก้ไข APQP นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Save',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirm.isConfirmed) return

    try {
      Swal.fire({
        title: 'Updating...',
        text: 'Please wait a moment',
        allowOutsideClick: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => {
          injectSwalStyle()
          Swal.showLoading()
        }
      })

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageAPQP/UpdateAPQP', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_id: maId,
          mpp_id: mppId,
          ma_name: name,
          sd_id: editDepartments.map(id => Number(id)),
          ma_updated_by: user?.employeeID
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
          text: 'APQP ถูกแก้ไขเรียบร้อยแล้ว',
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
          text: 'มี APQP ชื่อนี้อยู่แล้ว',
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
        text: 'ไม่สามารถอัปเดต APQP ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    } catch (err) {
      console.error('Update APQP error =>', err)
      Swal.close()
      await Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'ไม่สามารถบันทึกข้อมูลได้',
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
          <Card style={{ borderRadius: 20 }}>
            <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }} style={{ padding: 15 }}>
              <i className='ri-checkbox-multiple-line text-[26px] ' />
              <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
                Form Register APQP
              </Typography>
            </Stack>

            <Grid container spacing={3} style={{ padding: '0px 15px 0px 15px' }}>
              <Grid item xs={12} md={4}>
                <Box sx={{ display: 'flex', gap: 3 }}>
                  <TextField
                    fullWidth
                    size='small'
                    label={
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {APQPName?.trim() ? (
                          <i className='ri-check-line' style={{ color: 'green', fontSize: 18 }} />
                        ) : (
                          <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                        )}
                        <span>Fill APQP Name</span>
                      </span>
                    }
                    value={APQPName}
                    onChange={e => setAPQPName(e.target.value)}
                    sx={{ '& .MuiInputBase-input': { py: 2.6, fontSize: 14 }, borderRadius: 1 }}
                  />
                </Box>
              </Grid>

              <Grid item xs={12} md={3} sx={{ display: 'flex', alignItems: 'center' }}>
                <FormControl fullWidth size='small' variant='outlined'>
                  <InputLabel
                    id='department-label'
                    sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
                  >
                    {selDepartment.length > 0 ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>Select Department</span>
                  </InputLabel>

                  <Select
                    multiple
                    labelId='department-label'
                    label='Select Department'
                    value={selDepartment}
                    onChange={e => {
                      const value = e.target.value
                      setSelDepartment(typeof value === 'string' ? value.split(',') : value)
                    }}
                    sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.2, fontSize: 14 } }}
                    renderValue={selected => (
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {selected.map(sdId => {
                          const dept = departmentList.find(d => String(d.sd_id) === String(sdId))
                          return (
                            <Chip
                              key={sdId}
                              label={dept?.sd_dept_aname ?? sdId}
                              size='small'
                              sx={{
                                fontSize: '0.85rem',
                                backgroundColor: '#8966e2',
                                color: '#ffffff',
                                borderRadius: '35px',
                                px: 0.5
                              }}
                            />
                          )
                        })}
                      </Box>
                    )}
                    MenuProps={{
                      PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 420, width: 800 } },
                      MenuListProps: { sx: { display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', p: 1 } },
                      onExited: () => setDeptSearch('') // ✅ เคลียร์ search ตอนปิดเมนู
                    }}
                  >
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
                        value={deptSearch}
                        onChange={e => setDeptSearch(e.target.value)}
                        onMouseDown={e => e.stopPropagation()}
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => e.stopPropagation()}
                      />
                    </MenuItem>
                    {departmentList
                      .filter(d => {
                        const q = (deptSearch || '').trim().toLowerCase()
                        if (!q) return true
                        const a = (d.sd_dept_aname || '').toLowerCase()
                        const n = (d.sd_name || '').toLowerCase()
                        return a.includes(q) || n.includes(q)
                      })
                      .map(d => (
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
                          <span style={{ fontWeight: 600, marginRight: 6 }}>{d.sd_dept_aname}</span>
                          <span>{d.sd_name}</span>
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} md={3}>
                <FormControl fullWidth size='small' variant='outlined'>
                  <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {role ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>Select Phase</span>
                  </InputLabel>

                  <Select
                    label='Select Phase'
                    value={role}
                    onChange={e => setRole(e.target.value)}
                    sx={{
                      borderRadius: 1,
                      '& .MuiSelect-select': { py: 2.4, fontSize: 14 },
                      '& fieldset': { borderRadius: 1 }
                    }}
                    MenuProps={{
                      PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 360 } },
                      onExited: () => setPhaseSearch('') // ✅ เคลียร์ search ตอนปิด
                    }}
                  >
                    {/* 🔎 SEARCH (เพิ่มอย่างเดียว) */}
                    <MenuItem
                      disableRipple
                      disableTouchRipple
                      divider
                      sx={{ cursor: 'default' }}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                    >
                      <TextField
                        autoFocus
                        size='small'
                        fullWidth
                        placeholder='Search phase...'
                        value={phaseSearch}
                        onChange={e => setPhaseSearch(e.target.value)}
                        onMouseDown={e => e.stopPropagation()}
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => e.stopPropagation()}
                      />
                    </MenuItem>

                    {/* Default */}
                    <MenuItem value='' sx={{ width: '100%', fontStyle: 'italic' }}>
                      Select Phase
                    </MenuItem>

                    {/* Filtered Phase Options */}
                    {phaseOptions
                      .filter(ph => {
                        const q = (phaseSearch || '').trim().toLowerCase()
                        if (!q) return true
                        const name = (ph.mpp_name || '').toLowerCase()
                        const id = String(ph.mpp_id || '').toLowerCase()
                        return name.includes(q) || id.includes(q)
                      })
                      .map(ph => (
                        <MenuItem key={ph.mpp_id} value={String(ph.mpp_id)}>
                          {ph.mpp_name}
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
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
                      py: 2.4,
                      gap: 1.5,
                      background: '#506cd1'
                    }}
                    onClick={handleSaveAPQP}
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
                  APQP Data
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
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>No</th>
                    <th style={{ fontWeight: 700 }}>APQP Name</th>
                    <th style={{ fontWeight: 700 }}>Department</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>Phase</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>Status</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>Last Updated</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {/* ✅ Loading -> Skeleton */}
                  {loading ? (
                    renderSkeletonRows(5)
                  ) : paged.length > 0 ? (
                    (() => {
                      const apqpCounter = {}
                      return paged.map((row, index) => {
                        const key = row.apqpNo ?? 'NA'
                        apqpCounter[key] = (apqpCounter[key] || 0) + 1

                        return (
                          <tr key={`${row.id ?? row.No}-${index}`}>
                            <td className='!plb-1' style={{ textAlign: 'center' }}>
                              <Typography color='text.primary' className='font-medium'>
                                {page * rowsPerPage + index + 1}
                              </Typography>
                            </td>

                            <td className='!plb-1'>
                              <div className='flex gap-2 '>
                                <i className='ri-info-card-fill text-primary text-[22px]' />
                                <Typography color='text.primary' className='font-medium'>
                                  {truncateText(`${row.apqpName}`, 25)}
                                </Typography>
                              </div>
                            </td>

                            <td className='!plb-1'>
                              <div className='flex gap-2  flex-wrap'>
                                {String(row.department)
                                  .split(',')
                                  .map(dep => dep.trim())
                                  .filter(Boolean)
                                  .map(dep => (
                                    <span
                                      key={dep}
                                      className='px-3 py-1 rounded-full text-sm font-medium'
                                      style={{ backgroundColor: 'rgba(137, 102, 226, 0.2)', color: '#7B6FE3' }}
                                    >
                                      {dep}
                                    </span>
                                  ))}
                              </div>
                            </td>

                            <td className='!plb-1'>
                              <div className='flex gap-2 justify-center'>
                                <i className='ri-info-card-line text-secondary text-[22px]' />
                                <Typography color='text.primary' className='font-medium'>
                                  {truncateText(`${row.phaseNo}. ${row.phaseName}`, 15)}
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
                        )
                      })
                    })()
                  ) : (
                    <tr>
                      <td colSpan={7}>
                        <Box sx={{ p: 3, textAlign: 'center', opacity: 0.7 }}>
                          {error ? `Error: ${error}` : 'No data'}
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

        {/* -------- Edit Modal -------- */}
        <Modal
          open={openEdit}
          onClose={handleCloseEdit}
          aria-labelledby='edit-apqp-title'
          aria-describedby='edit-apqp-description'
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
              id='edit-apqp-title'
              variant='h5'
              fontWeight={700}
              sx={{ mb: 3, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
            >
              Edit APQP
            </Typography>

            <Typography
              id='edit-apqp-description'
              sx={{ mb: 3, textAlign: 'center', pb: '25px', color: '#545454', fontSize: '1.025rem' }}
            >
              Edit APQP name as per your requirements.
            </Typography>

            <TextField
              fullWidth
              size='small'
              label={
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {editApqpName?.trim() ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>APQP Name</span>
                </span>
              }
              value={editApqpName}
              onChange={e => setEditApqpName(e.target.value)}
              sx={{ mb: 3, '& .MuiInputBase-input': { py: 2.6, fontSize: 14 } }}
            />

            <FormControl fullWidth size='small' sx={{ mb: 4 }}>
              <InputLabel
                id='edit-department-label'
                sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
              >
                {Array.isArray(editDepartments) && editDepartments.length > 0 ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Select Department</span>
              </InputLabel>

              <Select
                id='edit-department-select'
                multiple
                displayEmpty
                labelId='edit-department-label'
                label='Select Department'
                value={Array.isArray(editDepartments) ? editDepartments.map(String) : []}
                onChange={e => {
                  const value = e.target.value
                  const arr = typeof value === 'string' ? value.split(',') : value
                  setEditDepartments(arr.map(String))
                }}
                sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.2, fontSize: 14 } }}
                renderValue={selected => {
                  const sel = (selected || []).map(String)
                  if (sel.length === 0) return <span style={{ opacity: 0.6 }}>Select Department</span>

                  return (
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {sel.map(sdId => {
                        const dept = departmentList.find(d => String(d.sd_id) === String(sdId))
                        return (
                          <Chip
                            key={sdId}
                            label={dept?.sd_dept_aname ?? sdId}
                            size='small'
                            sx={{
                              fontSize: '0.85rem',
                              backgroundColor: '#8966e2',
                              color: '#ffffff',
                              borderRadius: '7px',
                              px: 0.5
                            }}
                          />
                        )
                      })}
                    </Box>
                  )
                }}
                MenuProps={{
                  PaperProps: { sx: { mt: 1, borderRadius: 2, maxHeight: 420, width: 800 } },
                  MenuListProps: { sx: { display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', p: 1 } }
                }}
              >
                {departmentList.map(d => {
                  const v = String(d.sd_id)
                  const selected = (Array.isArray(editDepartments) ? editDepartments : []).map(String).includes(v)

                  return (
                    <MenuItem
                      key={d.sd_id}
                      value={v}
                      selected={selected}
                      sx={{
                        width: '50%',
                        minHeight: 80,
                        alignItems: 'flex-start',
                        whiteSpace: 'normal',
                        lineHeight: 1.4,
                        py: 2.5,
                        pr: 2,
                        ...(selected ? { backgroundColor: 'rgba(137,102,226,0.12) !important' } : {})
                      }}
                    >
                      <span style={{ fontWeight: 600, marginRight: 6 }}>{d.sd_dept_aname}</span>
                      <span>{d.sd_name}</span>
                    </MenuItem>
                  )
                })}
              </Select>
            </FormControl>

            <FormControl fullWidth size='small' sx={{ mb: 4 }}>
              <InputLabel shrink sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {editPhaseId ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Select Phase</span>
              </InputLabel>

              <Select
                label='Select Phase'
                value={editPhaseId}
                onChange={e => setEditPhaseId(e.target.value)}
                sx={{ borderRadius: 1, '& .MuiSelect-select': { py: 2.4, fontSize: 14 } }}
              >
                {phaseOptions.map(ph => (
                  <MenuItem key={ph.mpp_id} value={String(ph.mpp_id)}>
                    {ph.mpp_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button variant='contained' onClick={handleUpdateApqp} disabled={!editApqpName.trim() || !editPhaseId}>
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

export default FormManageAPQP
