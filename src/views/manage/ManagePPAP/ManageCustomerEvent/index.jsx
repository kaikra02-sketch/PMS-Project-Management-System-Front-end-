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
import Grid from '@mui/material/Grid'
import Skeleton from '@mui/material/Skeleton'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'

import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'
import { getUser } from '@/utils/session'

const user = getUser()

/**
 * ✅ API สำหรับ list (EN: List endpoint)
 */
const LIST_API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/manageEvent/ListCustomerEvents'

/**
 * ✅ (OPTIONAL) ใส่ endpoint จริงของระบบคุณทีหลัง (EN: Put real endpoints later)
 * ถ้ายังไม่รู้ endpoint → ปุ่มจะขึ้นแจ้งเตือน แต่หน้าไม่พัง
 */
// const UPDATE_STATUS_API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/manageEvent/UpdateCustomerEventStatus'
// const INSERT_EVENT_API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/manageEvent/InsertCustomerEvent'
// const UPDATE_EVENT_API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/manageEvent/UpdateCustomerEvent'

/**
 * ✅ API ลูกค้า (EN: Customer list endpoint)
 */
const MODEL_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/SelectModel'

const FormManageCustomerEvent = () => {
  // ===== Helpers =====
  const getStatusColor = status => {
    const s = (status || '').toLowerCase()
    if (s === 'active') return 'success'
    if (s === 'inactive') return 'secondary'
    return 'warning'
  }

  const getStatusLabel = status => {
    if (!status) return ''
    return String(status).charAt(0).toUpperCase() + String(status).slice(1)
  }

  const formatDateTime = iso => {
    if (!iso) return '-'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return '-'
    return d.toLocaleString('th-TH', { hour12: false })
  }

  const csvEscape = v => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  const injectSwalStyle = () => {
    const styleId = 'swal-global-style'
    if (document.getElementById(styleId)) return

    const styleTag = document.createElement('style')
    styleTag.id = styleId
    styleTag.innerHTML = `
      .swal2-container { z-index: 999999 !important; background-color: #132849d4 !important; }
      .swal2-blur-overlay { z-index: 1000000 !important; border: 1px solid #eeeeee; border-radius: 12px; }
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

  const [modelName, setModelName] = useState('') // '' | '__ALL__' | 'Model Name'
  const [modelSearch, setModelSearch] = useState('')
  const [modelList, setModelList] = useState([])
  const [modelLoading, setModelLoading] = useState(false)

  // ✅ filter list
  const filteredModelList = useMemo(() => {
    const q = (modelSearch || '').trim().toLowerCase()
    if (!q) return modelList

    return modelList.filter(m => {
      // รองรับหลายรูปแบบ: string, {name}, {sd_model}, {model}
      const name = (m?.sd_model ?? m?.model ?? m?.name ?? m ?? '').toString().toLowerCase()
      return name.includes(q)
    })
  }, [modelList, modelSearch])

  // ✅ fetch models
  useEffect(() => {
    const controller = new AbortController()

    const fetchModels = async () => {
      setModelLoading(true)
      try {
        const res = await fetch(MODEL_API, { signal: controller.signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()

        // normalize list (กัน API ส่งมาได้หลายแบบ)
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []

        setModelList(list)
      } catch (e) {
        if (e?.name !== 'AbortError') console.error('fetchModels error =>', e)
      } finally {
        setModelLoading(false)
      }
    }

    fetchModels()
    return () => controller.abort()
  }, [])

  // ===== Table: list customer events =====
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
      const res = await fetch(LIST_API_URL, signal ? { signal } : undefined)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()

      // ✅ map ตาม JSON ที่คุณส่งมา (EN: map to datatable)
      const formatted = (Array.isArray(data) ? data : []).map((item, index) => ({
        id: item.mce_id ?? index + 1,

        // ✅ สำคัญ: เก็บ mmm_id ไว้ใช้ตอน Edit (value ของ Select)
        mmm_id: item.mmm_id ?? item.mmmId ?? item.mmm_id_fk ?? null,

        // table columns
        modelName: item.mmm_model ?? '-',
        modelCustName: item.mmm_customer_name ?? '-',

        eventName: item.mce_name ?? '-',
        status: item.mce_status ?? 'inactive',
        updated_at: item.mce_updated_at ?? item.mce_updatedAt ?? null,

        fullNameUpdate: `${item.updated_by_first_name ?? ''} ${item.updated_by_last_name ?? ''}`.trim() || '-',

        avatarSrcUpdate: item.mce_updated_by
          ? `https://intranet.tbkk.co.th/employee_photos/${item.mce_updated_by}.jpg`
          : `https://intranet.tbkk.co.th/employee_photos/unknown.jpg`,

        // keep raw fields (for future use)
        mce_updated_by: item.mce_updated_by ?? null,
        hmm_id: item.hmm_id ?? null
      }))

      setRowsData(formatted)
    } catch (e) {
      if (e?.name !== 'AbortError') {
        console.error('ListCustomerEvents error =>', e)
        setRowsData([])
        setError(e?.message || 'Fetch error')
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
    const q = (search || '').trim().toLowerCase()

    // ✅ modelName เป็น '' | '__ALL__' | 'MODEL||CUSTOMER'
    const selected = (modelName || '').trim()

    let selectedModel = ''
    let selectedCust = ''

    if (selected && selected !== '__ALL__') {
      const parts = selected.split('||')
      selectedModel = (parts[0] || '').trim()
      selectedCust = (parts[1] || '').trim()
    }

    return (rowsData || []).filter(r => {
      // ✅ filter ตาม dropdown
      const okByModel =
        !selected ||
        selected === '__ALL__' ||
        (selectedModel &&
          String(r.modelName || '').trim() === selectedModel &&
          (selectedCust ? String(r.modelCustName || '').trim() === selectedCust : true))

      if (!okByModel) return false

      // ✅ filter ตาม search box (เดิม)
      if (!q) return true
      const hay =
        `${r.modelName} ${r.modelCustName} ${r.eventName} ${r.status} ${r.fullNameUpdate} ${r.updated_at ?? ''}`
          .toLowerCase()
          .includes(q)

      return hay
    })
  }, [rowsData, search, modelName])

  const paged = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage]
  )
  useEffect(() => setPage(0), [modelName])
  useEffect(() => setPage(0), [search])

  const handleChangePage = (_, newPage) => setPage(newPage)

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

  const handleExport = () => {
    const header = ['No', 'Model Name', 'Event Customer Name', 'Status', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filtered.map((r, idx) =>
        [idx + 1, csvEscape(r.modelName), csvEscape(r.eventName), csvEscape(r.status), csvEscape(r.updated_at)].join(
          ','
        )
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listCustomerEvents.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const UPDATE_STATUS_API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/manageEvent/UpdateCustomerEventStatus'

  const handleToggleStatus = async row => {
    const currentStatus = (row.status || '').toLowerCase()
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: `คุณต้องการเปลี่ยนสถานะเป็น "${newStatus}" ใช่หรือไม่?`,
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

      const response = await fetch(UPDATE_STATUS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mce_id: row?.id, // ✅ mce_id
          mce_status: newStatus, // ✅ mce_status
          mce_updated_by: user?.employeeID // ✅ mce_updated_by
        })
      })

      const raw = await response.text()
      if (!response.ok) throw new Error(raw)

      // รองรับ API ส่งกลับเป็น "1" หรือ JSON
      let parsed = raw
      try {
        parsed = JSON.parse(raw)
      } catch {}

      const code =
        typeof parsed === 'number'
          ? parsed
          : typeof parsed === 'string'
            ? Number(parsed)
            : Number(parsed?.result ?? parsed?.code ?? 1)

      Swal.close()

      if (code === 1) {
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

        await refreshTable() // ✅ refresh พร้อม skeleton
        return
      }

      await Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ (API return not success)',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    } catch (err) {
      console.error('UpdateCustomerEventStatus error =>', err)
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
  // ===== Modal Add/Edit (safe UI) =====
  const [openAdd, setOpenAdd] = useState(false)
  const [openEdit, setOpenEdit] = useState(false)
  const [, setAddModelName] = useState('')
  const [addEventName, setAddEventName] = useState('')
  const [editData, setEditData] = useState(null)

  const [, setEditModelName] = useState('')
  const [editEventName, setEditEventName] = useState('')
  const [addModelId, setAddModelId] = useState('')
  const [editModelId, setEditModelId] = useState('')
  const handleOpenAdd = () => {
    setAddModelName('')
    setAddEventName('')
    setOpenAdd(true)
  }

  const handleCloseAdd = () => {
    setOpenAdd(false)
    setAddEventName('')
    setAddModelId('')
  }

  const handleOpenEdit = row => {
    setEditData(row)
    setEditEventName(row.eventName ?? '')
    setEditModelId(row.mmm_id != null ? String(row.mmm_id) : '') // ✅ ตรงนี้แหละ
    setModelSearch('')
    setOpenEdit(true)
  }

  const handleCloseEdit = () => {
    setOpenEdit(false)
    setEditData(null)
    setEditModelName('')
    setEditEventName('')
  }
  const INSERT_EVENT_API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/manageEvent/InsertCustomerEvent'
  const handleSaveAdd = async () => {
    const mce_name = (addEventName || '').trim()
    const mmm_id = parseInt(addModelId, 10)
    const mce_created_by = user?.employeeID

    // ===== validate =====
    if (!mce_name || !mmm_id) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Customer Event Name และเลือก Model',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!mce_created_by) {
      await Swal.fire({
        icon: 'error',
        title: 'ไม่พบผู้ใช้งาน',
        text: 'ไม่พบ employeeID (EN: employeeID not found)',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    // ===== confirm =====
    const confirmResult = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Register',
      text: 'คุณต้องการบันทึก Customer Event นี้หรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'Yes, Register',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirmResult.isConfirmed) return

    try {
      // ===== loading =====
      showLoadingSwal('Saving...', 'Please wait a moment')

      const response = await fetch(INSERT_EVENT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mmm_id, // ✅
          mce_name, // ✅
          mce_created_by // ✅
        })
      })

      const raw = await response.text()
      if (!response.ok) throw new Error(`HTTP ${response.status} | ${raw}`)

      // รองรับทั้ง "1" หรือ JSON
      let parsed = raw
      try {
        parsed = JSON.parse(raw)
      } catch {}

      const code =
        typeof parsed === 'number'
          ? parsed
          : typeof parsed === 'string'
            ? Number(parsed)
            : Number(parsed?.result ?? parsed?.code ?? 1)

      Swal.close()

      // ===== success / duplicate / fail =====
      if (code === 1) {
        await Swal.fire({
          icon: 'success',
          title: 'Saved',
          text: 'บันทึก Customer Event เรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        // ✅ reset + close + refresh
        setAddEventName('')
        setAddModelId('')
        setModelSearch('')
        setOpenAdd(false)

        await refreshTable()
        return
      }

      if (code === 2) {
        await Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Customer Event ชื่อนี้อยู่แล้ว',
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
        text: 'ไม่สามารถบันทึก Customer Event ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    } catch (err) {
      console.error('InsertCustomerEvent error =>', err)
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
  const UPDATE_EVENT_API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/manageEvent/UpdateCustomerEvent'
  const handleSaveEdit = async () => {
    const mce_id = editData?.id ?? editData?.mce_id
    const mmm_id = Number(editModelId) // ✅ แปลงเป็น int
    const mce_name = (editEventName || '').trim()
    const mce_updated_by = user?.employeeID

    // ===== validate =====
    if (!mce_id) {
      await Swal.fire({
        icon: 'error',
        title: 'ไม่พบข้อมูล',
        text: 'ไม่พบ mce_id ของรายการที่ต้องการแก้ไข',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!mce_name || Number.isNaN(mmm_id)) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Customer Event Name และเลือก Model',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    if (!mce_updated_by) {
      await Swal.fire({
        icon: 'error',
        title: 'ไม่พบผู้ใช้งาน',
        text: 'ไม่พบ employeeID (EN: employeeID not found)',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
      return
    }

    // ===== confirm =====
    const confirmResult = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Update',
      text: 'คุณต้องการบันทึกการแก้ไข Customer Event นี้หรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle()
    })

    if (!confirmResult.isConfirmed) return

    try {
      // ===== loading =====
      showLoadingSwal('Updating...', 'Please wait a moment')

      const response = await fetch(UPDATE_EVENT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mce_id, // ✅
          mmm_id, // ✅ int
          mce_name, // ✅
          mce_updated_by // ✅
        })
      })

      const raw = await response.text()
      if (!response.ok) throw new Error(`HTTP ${response.status} | ${raw}`)

      // รองรับทั้ง "1" หรือ JSON
      let parsed = raw
      try {
        parsed = JSON.parse(raw)
      } catch {}

      const code =
        typeof parsed === 'number'
          ? parsed
          : typeof parsed === 'string'
            ? Number(parsed)
            : Number(parsed?.result ?? parsed?.code ?? 1)

      Swal.close()

      if (code === 1) {
        await Swal.fire({
          icon: 'success',
          title: 'Updated',
          text: 'แก้ไข Customer Event เรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => injectSwalStyle()
        })

        // ✅ ปิด modal + reset (ตามสไตล์เดิม)
        handleCloseEdit()
        setModelSearch('')

        // ✅ refresh table
        await refreshTable()
        return
      }

      if (code === 2) {
        await Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Customer Event ชื่อนี้อยู่แล้ว',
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
        text: 'ไม่สามารถอัปเดต Customer Event ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle()
      })
    } catch (err) {
      console.error('UpdateCustomerEvent error =>', err)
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

  // ===== Skeleton 5 rows =====
  const renderSkeletonRows = (rows = 5) =>
    Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <div className='flex gap-2 items-center'>
            <Skeleton variant='circular' width={22} height={22} />
            <Skeleton variant='text' width={200} />
          </div>
        </td>
        <td className='!plb-1'>
          <div className='flex gap-2 items-center'>
            <Skeleton variant='circular' width={22} height={22} />
            <Skeleton variant='text' width={260} />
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
        <Card style={{ borderRadius: 20 }}>
          {/* ===== Filter Header ===== */}
          <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }} style={{ padding: 15 }}>
            <i className='ri-filter-line text-[26px]' />
            <Typography variant='h5' fontWeight={700}>
              Filter Model Detail
            </Typography>
          </Stack>

          {/* ===== Customer Dropdown (UI) ===== */}
          <Grid container spacing={3} style={{ padding: '0px 15px 0px 15px' }}>
            <Grid item xs={12} md={4}>
              <FormControl fullWidth size='small' sx={{ mb: 4 }}>
                <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {modelName === '' ? (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  ) : (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                  )}
                  <span>Select Model Name </span>
                </InputLabel>

                <Select
                  label='Select Model Name'
                  value={modelName}
                  onChange={e => {
                    setModelName(e.target.value)
                    setPage(0)
                  }}
                  sx={{ borderRadius: 1, '& .MuiSelect-select': { fontSize: 15, py: 2 } }}
                  MenuProps={{
                    PaperProps: { sx: { borderRadius: 2, mt: 1, maxHeight: 360 } },
                    onExited: () => setModelSearch('')
                  }}
                  renderValue={selected => {
                    if (!selected) return 'Select Model Name'
                    if (selected === '__ALL__') return 'All Model'

                    // ✅ selected เป็น "MODEL||CUSTOMER"
                    const [m, c] = String(selected).split('||')
                    return c ? `${m} - ${c}` : m
                  }}
                >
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
                      placeholder='Search model name'
                      value={modelSearch}
                      onChange={e => setModelSearch(e.target.value)}
                      onClick={e => e.stopPropagation()}
                      onMouseDown={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                    />
                  </MenuItem>

                  <MenuItem value=''>
                    <em>{modelLoading ? 'Loading...' : 'Select Model Name'}</em>
                  </MenuItem>

                  <MenuItem value='__ALL__'>All Models</MenuItem>

                  {filteredModelList.length ? (
                    filteredModelList.map((m, idx) => {
                      const name = (m?.mmm_model ?? m?.model ?? m?.name ?? m ?? '').toString().trim()

                      // ✅ แก้ field customer ให้ถูก (ห้าม fallback เป็น model/name ซ้ำ)
                      const cust_name = (m?.mmm_customer_name ?? m?.customer_name ?? m?.cust_name ?? '')
                        .toString()
                        .trim()

                      const id = (m?.mmm_id ?? m?.id ?? `${idx}-${name || 'model'}`).toString()

                      // ✅ value ต้องไม่ซ้ำ: ใช้ name||cust (หรือจะใช้ `${id}||${name}||${cust_name}` ก็ได้)
                      const value = `${name}||${cust_name}`

                      return (
                        <MenuItem key={id} value={value}>
                          {cust_name ? `${name} - ${cust_name}` : name}
                        </MenuItem>
                      )
                    })
                  ) : (
                    <MenuItem disabled>
                      <em>No results</em>
                    </MenuItem>
                  )}
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          <Box sx={{ borderBottom: '1px dotted #7f7f7f60', my: 1, mb: 5 }} />

          {/* ===== Table Title ===== */}
          <Box sx={{ mb: 4 }}>
            <Stack
              direction='row'
              alignItems='center'
              spacing={1.5}
              sx={{ mt: 1.5, pb: 4, justifyContent: 'center', borderBottom: '1px dotted #7f7f7f60' }}
            >
              <i className='ri-table-alt-line text-[26px]' />
              <Typography variant='h5' component='span' fontWeight={600}>
                Customer Detail Data
              </Typography>
            </Stack>
          </Box>

          {/* ===== Actions Row ===== */}
          <Box
            sx={{
              display: 'flex',
              gap: 2,
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '10px'
            }}
            style={{ padding: '0px 15px 6px 15px' }}
          >
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button variant='outlined' color='secondary' onClick={handleExport} disabled={loading}>
                <i className='ri-upload-2-line text-[20px] me-2' /> Export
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
                  gap: 1.5,
                  '&:hover': { background: '#3f5ac7' }
                }}
              >
                <i className='ri-add-line text-[18px]' style={{ fontSize: 20 }} />
                Register Customer Event
              </Button>
            </Box>
          </Box>

          {error && <Box sx={{ px: 2, pb: 1, color: 'error.main', fontSize: 13 }}>Error: {error}</Box>}

          {/* ===== Table ===== */}
          <div className='overflow-x-auto' style={{ padding: '0px 15px 0px 15px' }}>
            <table className={tableStyles.table}>
              <thead>
                <tr>
                  <th style={{ fontWeight: 700, textAlign: 'center' }}>No</th>
                  <th style={{ fontWeight: 700 }}>Model Name</th>
                  <th style={{ fontWeight: 700 }}>Event Customer Name</th>
                  <th style={{ fontWeight: 700, textAlign: 'center' }}>Status</th>
                  <th style={{ fontWeight: 700, textAlign: 'center' }}>Last Updated</th>
                  <th style={{ fontWeight: 700, textAlign: 'center' }}>Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  renderSkeletonRows(5)
                ) : paged.length > 0 ? (
                  paged.map((row, index) => (
                    <tr key={`${row.id ?? index}`}>
                      <td className='!plb-1' style={{ textAlign: 'center' }}>
                        <Typography color='text.primary' className='font-medium'>
                          {page * rowsPerPage + index + 1}
                        </Typography>
                      </td>

                      <td className='!plb-1'>
                        <div className='flex gap-2 items-center'>
                          <i className='ri-car-fill text-primary text-[20px]' />
                          <Typography color='text.primary' className='font-medium'>
                            {row.modelName} - {row.modelCustName}
                          </Typography>
                        </div>
                      </td>
                      <td className='!plb-1'>
                        <div className='flex gap-2 items-center'>
                          <i className='ri-calendar-event-fill text-primary text-[20px]' />
                          <Typography color='text.primary' className='font-medium'>
                            {row.eventName}
                          </Typography>
                        </div>
                      </td>

                      <td className='!plb-1' style={{ textAlign: 'center' }}>
                        <Chip
                          className='capitalize'
                          variant='tonal'
                          style={{ height: 31, borderRadius: 35 }}
                          color={getStatusColor(row.status)}
                          label={getStatusLabel(row.status)}
                          size='small'
                        />
                      </td>

                      <td className='!plb-1'>
                        <div className='flex flex-col items-start justify-center gap-1 items-center'>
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
                              borderRadius: 5,
                              padding: '5px 5px',
                              height: 30,
                              marginTop: -3,
                              cursor: 'pointer',
                              color: '#fff',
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
                              borderRadius: 5,
                              padding: '5px 5px',
                              height: 30,
                              marginTop: -3,
                              cursor: 'pointer',
                              color: '#fff',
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

          {/* ===== Pagination ===== */}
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
        <Modal open={openAdd} onClose={handleCloseAdd} aria-labelledby='add-event-title'>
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
            <Box>
              {/* Title */}
              <Typography
                variant='h5'
                fontWeight={700}
                textAlign='center'
                mb={1}
                sx={{ mb: 3, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
              >
                Register Customer Event Detail
              </Typography>

              <Typography
                textAlign='center'
                mb={3}
                color='text.secondary'
                sx={{ mb: 1, textAlign: 'center', pb: '25px', color: '#545454', fontSize: '1.025rem' }}
              >
                Create a new Customer event detail for the system.
              </Typography>

              <FormControl fullWidth size='small' sx={{ mb: 3 }}>
                <TextField
                  label={
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {addEventName?.trim() ? (
                        <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                      ) : (
                        <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                      )}
                      <span>Customer Event Name</span>
                    </span>
                  }
                  value={addEventName}
                  onChange={e => setAddEventName(e.target.value)}
                  size='small'
                  fullWidth
                  sx={{
                    '& .MuiInputBase-input': { py: 2.2 }
                  }}
                />
              </FormControl>
              {/* Select Model */}
              <FormControl fullWidth size='small' sx={{ mb: 3 }}>
                <InputLabel sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  {String(addModelId || '').trim() ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Select Model</span>
                </InputLabel>

                <Select
                  value={addModelId}
                  label='Select Model'
                  onChange={e => setAddModelId(e.target.value)}
                  renderValue={selected => {
                    if (!selected) return <em>Select Model</em>

                    const picked = modelList?.find(m => String(m?.mmm_id) === String(selected))
                    const name = (picked?.mmm_model ?? '').toString()
                    const cust = (picked?.mmm_customer_name ?? '').toString()

                    return cust ? `${name} - ${cust}` : name || selected
                  }}
                  sx={{
                    borderRadius: 1,
                    backgroundColor: '#FFFFFF',
                    marginBottom: '10px',
                    '& fieldset': { borderWidth: 1 },
                    '& .MuiSelect-select': { py: 2, alignItems: 'center' }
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
                  {/* ✅ Search box ในเมนู */}
                  <Box sx={{ px: 2, py: 1 }} onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
                    <TextField
                      size='small'
                      placeholder='Search...'
                      fullWidth
                      value={modelSearch}
                      onChange={e => setModelSearch(e.target.value)}
                      sx={{ marginBottom: 2, margin: '10px 0px' }}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                    />
                  </Box>

                  {/* ✅ Placeholder option */}
                  <MenuItem value=''>
                    <em>Select Model</em>
                  </MenuItem>

                  {/* ✅ Options */}
                  {(modelList ?? [])
                    .filter(m => {
                      const q = (modelSearch || '').trim().toLowerCase()
                      if (!q) return true
                      const modelName = (m?.mmm_model ?? '').toString().toLowerCase()
                      const custName = (m?.mmm_customer_name ?? '').toString().toLowerCase()
                      return `${modelName} ${custName}`.includes(q)
                    })
                    .map((m, idx) => {
                      const id = String(m?.mmm_id ?? m?.id ?? idx)
                      const name = (m?.mmm_model ?? m?.model ?? '').toString()
                      const cust = (m?.mmm_customer_name ?? m?.customer_name ?? '').toString()
                      const label = cust ? `${name} - ${cust}` : name

                      return (
                        <MenuItem key={id} value={id}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                            <span style={{ fontSize: 15 }}>{label}</span>
                          </Box>
                        </MenuItem>
                      )
                    })}

                  {/* ✅ No results */}
                  {modelList?.length === 0 && (
                    <MenuItem disabled>
                      <em>No Models</em>
                    </MenuItem>
                  )}
                </Select>
              </FormControl>

              {/* Buttons */}
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                <Button
                  variant='contained'
                  onClick={handleSaveAdd}
                  disabled={!addEventName.trim() || addModelId.length === 0}
                >
                  Save
                </Button>

                <Button variant='outlined' color='secondary' onClick={handleCloseAdd}>
                  Cancel
                </Button>
              </Box>
            </Box>
          </Box>
        </Modal>

        <Modal open={openEdit} onClose={handleCloseEdit} aria-labelledby='edit-event-title'>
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
            <Box>
              {/* Title */}
              <Typography
                id='edit-event-title'
                variant='h5'
                fontWeight={700}
                textAlign='center'
                sx={{ mb: 3, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
              >
                Edit Customer Event Detail
              </Typography>
              <Typography
                textAlign='center'
                color='text.secondary'
                sx={{ mb: 1, textAlign: 'center', pb: '25px', color: '#545454', fontSize: '1.025rem' }}
              >
                Update customer event detail for the system.
              </Typography>

              {/* Event Name */}
              <FormControl fullWidth size='small' sx={{ mb: 3 }}>
                <TextField
                  label={
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {editEventName?.trim() ? (
                        <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                      ) : (
                        <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                      )}
                      <span>Customer Event Name</span>
                    </span>
                  }
                  value={editEventName}
                  onChange={e => setEditEventName(e.target.value)}
                  size='small'
                  fullWidth
                  sx={{ '& .MuiInputBase-input': { py: 2.2 } }}
                />
              </FormControl>

              {/* Select Model (ไม่ multiple + มี search) */}
              <FormControl fullWidth size='small' sx={{ mb: 0 }}>
                <InputLabel sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {String(editModelId || '').trim() ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Select Model</span>
                </InputLabel>

                <Select
                  value={editModelId}
                  label='Select Model'
                  onChange={e => setEditModelId(e.target.value)}
                  renderValue={selected => {
                    if (!selected) return <em>Select Model</em>

                    const picked = modelList?.find(m => String(m?.mmm_id) === String(selected))
                    const name = (picked?.mmm_model ?? '').toString()
                    const cust = (picked?.mmm_customer_name ?? '').toString()

                    return cust ? `${name} - ${cust}` : name || selected
                  }}
                  sx={{
                    borderRadius: 1,
                    backgroundColor: '#FFFFFF',
                    marginBottom: '10px',
                    '& fieldset': { borderWidth: 1 },
                    '& .MuiSelect-select': { py: 2, alignItems: 'center' }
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
                  {/* Search box */}
                  <Box sx={{ px: 2, py: 1 }} onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
                    <TextField
                      size='small'
                      placeholder='Search...'
                      fullWidth
                      value={modelSearch}
                      onChange={e => setModelSearch(e.target.value)}
                      sx={{ marginBottom: 2, margin: '10px 0px' }}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                    />
                  </Box>

                  <MenuItem value=''>
                    <em>Select Model</em>
                  </MenuItem>

                  {(modelList ?? [])
                    .filter(m => {
                      const q = (modelSearch || '').trim().toLowerCase()
                      if (!q) return true
                      const modelName = (m?.mmm_model ?? '').toString().toLowerCase()
                      const custName = (m?.mmm_customer_name ?? '').toString().toLowerCase()
                      return `${modelName} ${custName}`.includes(q)
                    })
                    .map((m, idx) => {
                      const id = String(m?.mmm_id ?? m?.id ?? idx)
                      const name = (m?.mmm_model ?? m?.model ?? '').toString()
                      const cust = (m?.mmm_customer_name ?? m?.customer_name ?? '').toString()
                      const label = cust ? `${name} - ${cust}` : name

                      return (
                        <MenuItem key={id} value={id}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                            <span style={{ fontSize: 15 }}>{label}</span>
                          </Box>
                        </MenuItem>
                      )
                    })}

                  {modelList?.length === 0 && (
                    <MenuItem disabled>
                      <em>No Models</em>
                    </MenuItem>
                  )}
                </Select>
              </FormControl>

              {/* Buttons */}
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                <Button
                  variant='contained'
                  onClick={handleSaveEdit}
                  disabled={!editEventName.trim() || String(editModelId || '').length === 0}
                >
                  Update
                </Button>

                <Button variant='outlined' color='secondary' onClick={handleCloseEdit}>
                  Cancel
                </Button>
              </Box>
            </Box>
          </Box>
        </Modal>
      </Box>
    </>
  )
}

export default FormManageCustomerEvent
