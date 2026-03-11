'use client'

import React, { useEffect, useMemo, useState } from 'react'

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
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import InputLabel from '@mui/material/InputLabel'
import Tooltip from '@mui/material/Tooltip'
import Skeleton from '@mui/material/Skeleton'

import { getUser } from '@/utils/session'
import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'

const user = getUser()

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

const FormManageMasterPlan = () => {
  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/masterPlan/ListMasterPlan'

  const [rowsData, setRowsData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [searchQuery, setSearchQuery] = useState('')

  const fetchData = async signal => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(API_URL, { signal })
      const raw = await res.text()

      let data = raw
      try {
        data = JSON.parse(raw)
      } catch {}

      const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []

      const formatted = list.map((item, index) => ({
        id: item.mmp_id ?? item.id ?? index + 1,
        No: index + 1,
        masterPlanName: item.mmp_name ?? '-',
        apqpName: item.aname ?? item.apqp_name ?? '',
        typePlan: item.mmp_type ?? '-',
        status: item.mmp_status ?? 'inactive',
        updated_by: item.mmp_updated_by ?? null,
        updated_at: item.mmp_updated_at ?? null,
        fullNameUpdate: `${item.mmp_updated_by_firstname ?? ''} ${item.mmp_updated_by_lastname ?? ''}`.trim() || '-',
        avatarSrcUpdate: item.mmp_updated_by
          ? `https://intranet.tbkk.co.th/employee_photos/${item.mmp_updated_by}.jpg`
          : `https://intranet.tbkk.co.th/employee_photos/unknown.jpg`
      }))

      setRowsData(formatted)
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Error fetching TBKK Event:', err)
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

  const [masterPlanName, setMasterPlanName] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rowsData

    return rowsData.filter(r =>
      `${r.No} ${r.masterPlanName} ${r.apqpName} ${r.typePlan} ${r.status} ${r.fullNameUpdate} ${r.updated_at ?? ''}`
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

  const csvEscape = value => {
    const s = value === null || value === undefined ? '' : String(value)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  const handleExport = () => {
    const header = ['No', 'TBKK Event Name', 'APQP Detail', 'Type', 'Status', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filtered.map((r, idx) =>
        [
          idx + 1,
          csvEscape(r.masterPlanName),
          csvEscape(r.apqpName),
          csvEscape(r.status),
          csvEscape(r.updated_at)
        ].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listMasterPlanDetail.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleToggleStatus = async row => {
    const currentStatus = String(row.status ?? '').toLowerCase()
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'
    const id = row.id

    if (!id) return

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

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/masterPlan/UpdateMasterPlanStatus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mmp_id: id,
          mmp_status: newStatus,
          mmp_updated_by: user?.employeeID
        })
      })

      const raw = await response.text()
      if (!response.ok) throw new Error(`HTTP ${response.status} | ${raw}`)

      setRowsData(prev => prev.map(item => (item.id === id ? { ...item, status: newStatus } : item)))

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
    } catch (err) {
      console.error('UpdateMasterPlanStatus error =>', err)
      Swal.close()
      await Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    }
  }

  // ===================== APQP =====================
  const APQP_API = 'http://192.168.161.79:5010/apiTrackingSystem/masterPlan/SelectAPQP'
  const [apqpOptions, setApqpOptions] = useState([])
  const [apqpLoading, setApqpLoading] = useState(false)

  // Add (Register)
  const [selectedApqp, setSelectedApqp] = useState([])

  // Edit (Update)
  const [editSelectedApqp, setEditSelectedApqp] = useState([])

  const [openAdd, setOpenAdd] = useState(false)
  const [openEdit, setOpenEdit] = useState(false)
  const [editMasterPlanId, setEditMasterPlanId] = useState('')
  const [editMasterPlanName, setEditMasterPlanName] = useState('')

  const subIndexMap = {}
  const subIndexMapEdit = {}

  useEffect(() => {
    const controller = new AbortController()

    const fetchApqp = async () => {
      setApqpLoading(true)
      try {
        const res = await fetch(APQP_API, { signal: controller.signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()

        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []

        const mapped = list
          .map((x, idx) => ({
            id: String(x?.ma_id ?? x?.id ?? idx),
            No: String(x?.mpp_id ?? x?.id ?? idx),
            name: String(x?.ma_name ?? x?.name ?? '').trim()
          }))
          .filter(x => x.name)

        setApqpOptions(mapped)
      } catch (e) {
        if (e.name !== 'AbortError') console.error('SelectAPQP error =>', e)
        setApqpOptions([])
      } finally {
        setApqpLoading(false)
      }
    }

    fetchApqp()
    return () => controller.abort()
  }, [])

  // ===== Helper: parse apqpName string -> array of names =====
  const parseApqpNames = raw => {
    if (!raw) return []
    if (Array.isArray(raw)) return raw.map(x => String(x).trim()).filter(Boolean)
    return String(raw)
      .split(',')
      .map(x => x.trim())
      .filter(Boolean)
  }

  // ===== Helper: apqp name -> id (string) =====
  const apqpNameToId = name => {
    const s = String(name || '').trim()
    if (!s) return null
    if (/^\d+$/.test(s)) return String(s) // backend ส่งเลขมา
    const found = apqpOptions.find(o => String(o.name).trim() === s)
    return found ? String(found.id) : null
  }

  // ✅ Used APQP ids in ALL rows (ทั้งตาราง)
  const usedApqpIdsAll = useMemo(() => {
    const set = new Set()
    rowsData.forEach(r => {
      const names = parseApqpNames(r.apqpName)
      names.forEach(n => {
        const id = apqpNameToId(n)
        if (id) set.add(String(id))
      })
    })
    return set
  }, [rowsData, apqpOptions])

  // ✅ Used APQP ids excluding the editing row (Edit ไม่ disable ของตัวเอง)
  const usedApqpIdsExceptEditing = useMemo(() => {
    const set = new Set()
    rowsData.forEach(r => {
      const rowId = String(r.id ?? '')
      if (openEdit && String(editMasterPlanId) && rowId === String(editMasterPlanId)) return

      const names = parseApqpNames(r.apqpName)
      names.forEach(n => {
        const id = apqpNameToId(n)
        if (id) set.add(String(id))
      })
    })
    return set
  }, [rowsData, apqpOptions, openEdit, editMasterPlanId])

  // ✅ กันเลือกซ้ำกันระหว่าง Add กับ Edit (กรณีเปิดค้างพร้อมกัน)
  const takenByApqpId = useMemo(() => {
    const map = new Map() // apqpId -> owner ('add' | 'edit')
    selectedApqp.forEach(id => {
      const sid = String(id)
      if (!map.has(sid)) map.set(sid, 'add')
    })
    editSelectedApqp.forEach(id => {
      const sid = String(id)
      if (!map.has(sid)) map.set(sid, 'edit')
    })
    return map
  }, [selectedApqp, editSelectedApqp])

  // ✅ ลบ chip (Add)
  const removeSelectedApqp = id => {
    setSelectedApqp(prev => prev.filter(x => String(x) !== String(id)))
  }

  // ✅ ลบ chip (Edit)
  const removeEditSelectedApqp = id => {
    setEditSelectedApqp(prev => prev.filter(x => String(x) !== String(id)))
  }

  // ✅ handle select Add
  const handleSelectApqp = e => {
    const value = e.target.value
    const arr = typeof value === 'string' ? value.split(',') : value

    // Select-All: เลือกเฉพาะที่ "ไม่ถูก disable"
    if (arr.includes('Select-All')) {
      const selectable = apqpOptions
        .map(o => String(o.id))
        .filter(id => {
          const owner = takenByApqpId.get(id)
          const used = usedApqpIdsAll.has(id)
          // disable for add if used by other row OR owned by edit
          return !used && owner !== 'edit'
        })

      const isAllSelected = selectedApqp.length === selectable.length && selectable.length > 0
      setSelectedApqp(isAllSelected ? [] : selectable)
      return
    }

    // กันกรณีเลือกตัวที่ถูก disable แล้วหลุดเข้ามา
    const cleaned = arr
      .map(x => String(x))
      .filter(id => {
        const owner = takenByApqpId.get(id)
        const used = usedApqpIdsAll.has(id)
        // allow if already selected (so user can unselect) — but this filter is for next state,
        // so keep only items that are not forbidden OR already selected remains (handled naturally)
        return (!used && owner !== 'edit') || selectedApqp.includes(id)
      })

    // normalize unique
    setSelectedApqp(Array.from(new Set(cleaned)))
  }

  // ✅ handle select Edit
  const handleSelectEditApqp = e => {
    const value = e.target.value
    const arr = typeof value === 'string' ? value.split(',') : value

    const cleaned = arr
      .map(x => String(x))
      .filter(id => {
        const owner = takenByApqpId.get(id)
        const used = usedApqpIdsExceptEditing.has(id)
        return (!used && owner !== 'add') || editSelectedApqp.includes(id)
      })

    setEditSelectedApqp(Array.from(new Set(cleaned)))
  }

  // ===================== MODALS =====================
  const handleOpenAdd = () => setOpenAdd(true)

  const handleCloseAdd = () => {
    setOpenAdd(false)
    setSearchQuery('')
  }

  const handleOpenEdit = row => {
    const mpId = String(row.id ?? '')
    const mpName = String(row.masterPlanName ?? '')

    const arr = parseApqpNames(row.apqpName)

    const mappedIds = arr
      .map(v => apqpNameToId(v))
      .filter(Boolean)
      .map(x => String(x))

    setEditMasterPlanId(mpId)
    setEditMasterPlanName(mpName)
    setEditSelectedApqp(mappedIds)
    setOpenEdit(true)
  }

  const handleCloseEdit = () => {
    setOpenEdit(false)
    setEditMasterPlanId('')
    setEditMasterPlanName('')
    setEditSelectedApqp([])
    setSearchQuery('')
  }

  const handleSaveAdd = async () => {
    const name = (masterPlanName || '').trim()

    if (!name) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก TBKK Event Name',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!Array.isArray(selectedApqp) || selectedApqp.length === 0) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณาเลือก APQP อย่างน้อย 1 รายการ',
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
      text: 'คุณต้องการบันทึก TBKK Event Detail นี้หรือไม่',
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

      const apqpIds = selectedApqp.map(id => Number(id)).filter(n => Number.isInteger(n) && n > 0)

      const response = await fetch('http://192.168.161.79:5010/apiTrackingSystem/masterPlan/InsertMasterPlan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mmp_name: name,
          ma_id: apqpIds,
          mmp_created_by: user?.employeeID
        })
      })

      const raw = await response.text()
      if (!response.ok) throw new Error(`HTTP ${response.status} | ${raw}`)

      let parsed = raw
      try {
        parsed = JSON.parse(raw)
      } catch {}

      const code =
        typeof parsed === 'number'
          ? parsed
          : typeof parsed === 'string'
            ? Number(parsed)
            : Number(parsed?.result ?? parsed?.code ?? 5)

      Swal.close()

      if (code === 1) {
        await Swal.fire({
          icon: 'success',
          title: 'Saved',
          text: 'บันทึก TBKK Event Detail เรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        setMasterPlanName('')
        setSelectedApqp([])
        handleCloseAdd()

        await refreshTable()
        return
      }

      if (code === 2) {
        await Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี TBKK Event Name นี้อยู่แล้ว',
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
        text: 'ไม่สามารถบันทึก TBKK Event Detail ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    } catch (err) {
      console.error('InsertMasterPlan error =>', err)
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

  const UPDATE_API = 'http://192.168.161.79:5010/apiTrackingSystem/masterPlan/UpdateMasterPlan'

  const handleUpdateMasterPlan = async () => {
    const name = (editMasterPlanName || '').trim()
    const id = Number(editMasterPlanId)
    const maId = editSelectedApqp.map(x => Number(x)).filter(n => Number.isInteger(n) && n > 0)

    if (!id || !name || maId.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก TBKK Event Name และเลือก APQP',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })
      return
    }

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: 'คุณต้องการบันทึกการแก้ไข TBKK Event นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: injectSwalStyle
    })

    if (!confirm.isConfirmed) return

    try {
      showLoadingSwal('Updating...', 'Please wait a moment')

      const res = await fetch(UPDATE_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mmp_id: id,
          mmp_name: name,
          ma_id: maId,
          mmp_updated_by: user?.employeeID
        })
      })

      const raw = await res.text()
      if (!res.ok) throw new Error(`HTTP ${res.status} | ${raw}`)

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
          text: 'แก้ไข TBKK Event เรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: injectSwalStyle
        })

        handleCloseEdit()
        await refreshTable()
        return
      }

      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: 'ไม่สามารถบันทึกข้อมูลได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })
    } catch (err) {
      console.error('UpdateMasterPlan error =>', err)
      Swal.close()
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })
    }
  }

  // ✅ Skeleton 5 rows / 6 cols
  const renderSkeletonRows = (rows = 5) =>
    Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <Skeleton variant='text' width={240} />
        </td>
        <td className='!plb-1'>
          <div className='flex items-center gap-2'>
            <Skeleton variant='rounded' width={70} height={24} sx={{ borderRadius: 999 }} />
            <Skeleton variant='rounded' width={70} height={24} sx={{ borderRadius: 999 }} />
            <Skeleton variant='rounded' width={50} height={24} sx={{ borderRadius: 999 }} />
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
            <Box sx={{ mb: 4 }} style={{ padding: '15px 0px 0px 0px' }}>
              <Stack
                direction='row'
                alignItems='center'
                spacing={1.5}
                sx={{ mt: 1.5, pb: 4, justifyContent: 'center', borderBottom: '1px dotted #7f7f7f60' }}
              >
                <i className='ri-table-alt-line text-[26px] ' />
                <Typography variant='h5' component='span' fontWeight={600}>
                  TBKK Event Detail Data
                </Typography>
              </Stack>
            </Box>

            <Box
              sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: '10px' }}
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
                        <i className='ri-search-line text-[18px]' />
                      </Box>
                    )
                  }}
                  sx={{ minWidth: { xs: '100%', sm: 280 } }}
                  disabled={loading}
                />

                <Button
                  variant='contained'
                  onClick={handleOpenAdd}
                  sx={{
                    borderRadius: '5px',
                    px: 4,
                    boxShadow: '0px 0px 0px rgba(124, 77, 255, 0.4)',
                    background: '#506cd1',
                    textTransform: 'none',
                    fontWeight: 600,
                    gap: 1.5
                  }}
                >
                  <i className='ri-add-line text-[18px]' style={{ fontSize: 20 }} />
                  Register TBKK Event
                </Button>
              </Box>
            </Box>

            {error && <Box sx={{ px: 2, pb: 1, color: 'error.main', fontSize: 13 }}>Error: {error}</Box>}

            <div className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                  <tr>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>No</th>
                    <th style={{ fontWeight: '700' }}>TBKK Event Name</th>
                    <th style={{ fontWeight: '700' }}>APQP Detail</th>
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
                      <tr key={`${row.id ?? row.No}-${index}`}>
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {page * rowsPerPage + index + 1}
                          </Typography>
                        </td>

                        <td className='!plb-1'>
                          <div className='flex items-center gap-2'>
                            <i className='ri-database-line text-primary text-[20px]' />
                            <Typography color='text.primary' className='font-medium'>
                              {row.masterPlanName}
                            </Typography>
                          </div>
                        </td>

                        <td className='!plb-1'>
                          <div className='flex items-center gap-2'>
                            {(() => {
                              const list = String(row.apqpName || '')
                                .split(',')
                                .map(x => x.trim())
                                .filter(Boolean)

                              const visibleList = list.slice(0, 3)
                              const remainCount = list.length - 3

                              return (
                                <>
                                  {visibleList.map(dep => (
                                    <Tooltip key={dep} title={dep} arrow>
                                      <span
                                        className='px-3 py-1 rounded-full text-sm font-medium'
                                        style={{ backgroundColor: 'rgba(137, 102, 226, 0.2)', color: '#7B6FE3' }}
                                      >
                                        {dep.length > 6 ? `${dep.slice(0, 6)}…` : dep}
                                      </span>
                                    </Tooltip>
                                  ))}

                                  {remainCount > 0 && (
                                    <Tooltip
                                      arrow
                                      placement='top'
                                      title={
                                        <div className='flex flex-wrap gap-2'>
                                          {list.map(dep => (
                                            <span
                                              key={dep}
                                              className='px-2 py-1 rounded-full text-xs'
                                              style={{ backgroundColor: 'rgba(137, 102, 226, 0.2)', color: '#7B6FE3' }}
                                            >
                                              {dep}
                                            </span>
                                          ))}
                                        </div>
                                      }
                                      componentsProps={{
                                        tooltip: {
                                          sx: {
                                            maxWidth: 520,
                                            backgroundColor: '#180029ff',
                                            padding: '10px',
                                            borderRadius: '10px'
                                          }
                                        },
                                        arrow: { sx: { color: '#180029ff' } }
                                      }}
                                    >
                                      <span
                                        className='px-3 py-1 rounded-full text-sm font-medium cursor-pointer'
                                        style={{ backgroundColor: '#EEEEEE', color: '#666' }}
                                      >
                                        +{remainCount}
                                      </span>
                                    </Tooltip>
                                  )}
                                </>
                              )
                            })()}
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

        {/* ===================== ADD MODAL ===================== */}
        <Modal open={openAdd} onClose={handleCloseAdd} aria-labelledby='add-master-plan-title'>
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 580,
              bgcolor: 'background.paper',
              borderRadius: 2,
              overflow: 'hidden',
              padding: '15px'
            }}
          >
            <Box sx={{ px: 4, pb: 2 }}>
              <Typography
                id='add-master-plan-title'
                variant='h5'
                fontWeight={700}
                sx={{ mb: 3, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
              >
                Register TBKK Event Detail
              </Typography>

              <Typography sx={{ mb: 1, textAlign: 'center', pb: '25px', color: '#545454', fontSize: '1.025rem' }}>
                Create a new TBKK event detail for the system.
              </Typography>
            </Box>

            <Box sx={{ px: 4, pb: 3 }}>
              <FormControl fullWidth size='small' sx={{ mb: 4 }}>
                <TextField
                  fullWidth
                  size='small'
                  label={
                    <span>
                      <span style={{ color: 'red' }}>* </span>TBKK Event Name
                    </span>
                  }
                  value={masterPlanName}
                  onChange={e => setMasterPlanName(e.target.value)}
                  sx={{ '& .MuiInputBase-input': { py: 2.6, fontSize: 15 }, borderRadius: 1 }}
                />
              </FormControl>

              <FormControl fullWidth size='small' sx={{ mb: 4 }}>
                <InputLabel sx={{ fontSize: 15 }}>
                  <span style={{ color: 'red' }}>*</span> Select APQP
                </InputLabel>

                <Select
                  multiple
                  value={selectedApqp}
                  label='Select APQP'
                  onChange={handleSelectApqp}
                  renderValue={selected => {
                    if (!selected || selected.length === 0) {
                      return <em style={{ opacity: 0.7 }}>{apqpLoading ? 'Loading...' : 'Select APQP'}</em>
                    }

                    return (
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {selected.map(id => {
                          const item = apqpOptions.find(o => o.id === String(id))
                          return (
                            <Chip
                              key={id}
                              label={item?.name ?? id}
                              size='small'
                              sx={{
                                textTransform: 'capitalize',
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
                  sx={{
                    borderRadius: 1,
                    backgroundColor: '#FFFFFF',
                    marginBottom: '10px',
                    '& fieldset': { borderWidth: 1 },
                    '& .MuiSelect-select': { py: 2.2, alignItems: 'center' }
                  }}
                  IconComponent={() => <i className='ri-arrow-down-s-line' />}
                  MenuProps={{
                    PaperProps: {
                      sx: {
                        borderRadius: 1,
                        mt: 2,
                        boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                        '& ul': { p: 0 },
                        '& li': { py: 1.2 }
                      }
                    }
                  }}
                >
                  <Box sx={{ px: 2, py: 1 }}>
                    <TextField
                      size='small'
                      placeholder='Search...'
                      fullWidth
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      sx={{ marginBottom: 2, margin: '10px 5px' }}
                    />
                  </Box>

                  <MenuItem value='Select-All' sx={{ fontWeight: 600 }}>
                    <span style={{ fontSize: 15 }}>Select All (available)</span>
                  </MenuItem>

                  {apqpOptions
                    .filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map(item => {
                      const optionId = String(item.id)
                      const isSelectedHere = selectedApqp.includes(optionId)

                      const usedByOtherRow = usedApqpIdsAll.has(optionId)
                      const ownedByEdit = takenByApqpId.get(optionId) === 'edit'

                      const disabled = (usedByOtherRow || ownedByEdit) && !isSelectedHere

                      const mainNo = item.No
                      subIndexMap[mainNo] = (subIndexMap[mainNo] || 0) + 1
                      const displayNo = `${mainNo}.${subIndexMap[mainNo]}`

                      return (
                        <MenuItem
                          key={item.id}
                          value={item.id}
                          disabled={disabled}
                          selected={isSelectedHere}
                          sx={{
                            lineHeight: 2,
                            opacity: disabled ? 0.45 : 1,
                            cursor: disabled ? 'not-allowed' : 'pointer'
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                            <span style={{ fontSize: 15 }}>
                              {displayNo} {item.name}
                            </span>

                            {disabled && (
                              <span style={{ marginLeft: 'auto', fontSize: 12, opacity: 0.9 }}>(Already used)</span>
                            )}
                          </Box>
                        </MenuItem>
                      )
                    })}
                </Select>
              </FormControl>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                <Button variant='contained' onClick={handleSaveAdd}>
                  Save
                </Button>
                <Button variant='outlined' color='secondary' onClick={handleCloseAdd}>
                  Cancel
                </Button>
              </Box>
            </Box>
          </Box>
        </Modal>

        {/* ===================== EDIT MODAL ===================== */}
        <Modal open={openEdit} onClose={handleCloseEdit}>
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 580,
              bgcolor: 'background.paper',
              borderRadius: 2,
              overflow: 'hidden',
              padding: '15px'
            }}
          >
            <Typography
              variant='h5'
              fontWeight={700}
              textAlign='center'
              mb={1}
              sx={{ mb: 3, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
            >
              Edit TBKK Event
            </Typography>

            <Typography
              textAlign='center'
              mb={3}
              color='text.secondary'
              sx={{ mb: 1, textAlign: 'center', pb: '25px', color: '#545454', fontSize: '1.025rem' }}
            >
              Update TBKK event information
            </Typography>

            <FormControl fullWidth size='small' sx={{ mb: 3 }}>
              <TextField
                label={
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {editMasterPlanName?.trim() ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>TBKK Event Name</span>
                  </span>
                }
                value={editMasterPlanName}
                onChange={e => setEditMasterPlanName(e.target.value)}
                size='small'
                sx={{ '& .MuiInputBase-input': { py: 2.2 } }}
              />
            </FormControl>

            <FormControl fullWidth size='small' sx={{ mb: 4 }}>
              <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {editSelectedApqp.length ? (
                  <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                ) : (
                  <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                )}
                <span>Select APQP</span>
              </InputLabel>

              <Select
                multiple
                value={editSelectedApqp}
                label='Select APQP'
                onChange={handleSelectEditApqp}
                renderValue={selected => (
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {selected.map(id => {
                      const apqp = apqpOptions.find(o => String(o.id) === String(id))
                      return (
                        <Chip
                          key={id}
                          label={apqp?.name ?? id}
                          size='small'
                          sx={{ backgroundColor: '#8966e2', color: '#fff', borderRadius: '7px' }}
                        />
                      )
                    })}
                  </Box>
                )}
                sx={{
                  borderRadius: 1,
                  backgroundColor: '#FFFFFF',
                  marginBottom: '10px',
                  '& fieldset': { borderWidth: 1 },
                  '& .MuiSelect-select': { py: 2.2, alignItems: 'center' }
                }}
                IconComponent={() => <i className='ri-arrow-down-s-line' />}
                MenuProps={{
                  PaperProps: {
                    sx: {
                      borderRadius: 1,
                      mt: 1,
                      boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                      '& ul': { p: 0 },
                      '& li': { py: 1.2 }
                    }
                  }
                }}
              >
                <Box sx={{ px: 2, py: 1 }}>
                  <TextField
                    size='small'
                    placeholder='Search...'
                    fullWidth
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    sx={{ marginBottom: 2, margin: '10px 5px' }}
                  />
                </Box>

                {apqpOptions
                  .filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map(item => {
                    const optionId = String(item.id)
                    const isSelectedHere = editSelectedApqp.includes(optionId)

                    const usedByOtherRow = usedApqpIdsExceptEditing.has(optionId)
                    const ownedByAdd = takenByApqpId.get(optionId) === 'add'

                    const disabled = (usedByOtherRow || ownedByAdd) && !isSelectedHere

                    const mainNo = item.No
                    subIndexMapEdit[mainNo] = (subIndexMapEdit[mainNo] || 0) + 1
                    const displayNo = `${mainNo}.${subIndexMapEdit[mainNo]}`

                    return (
                      <MenuItem
                        key={item.id}
                        value={item.id}
                        disabled={disabled}
                        selected={isSelectedHere}
                        sx={{
                          lineHeight: 2,
                          opacity: disabled ? 0.45 : 1,
                          cursor: disabled ? 'not-allowed' : 'pointer'
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                          <span style={{ fontSize: 15 }}>
                            {displayNo} {item.name}
                          </span>

                          {disabled && (
                            <span style={{ marginLeft: 'auto', fontSize: 12, opacity: 0.9 }}>
                              (Used in another template)
                            </span>
                          )}
                        </Box>
                      </MenuItem>
                    )
                  })}
              </Select>
            </FormControl>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button
                variant='contained'
                onClick={handleUpdateMasterPlan}
                disabled={!editMasterPlanName.trim() || editSelectedApqp.length === 0}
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

export default FormManageMasterPlan
