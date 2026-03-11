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

const FormManageModel = () => {
  // ================== Swal helpers ==================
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

  // ================== Helpers ==================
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

  // ✅ Skeleton rows (7 columns)
  const renderSkeletonRows = (rows = 5) => {
    return Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={20} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <div className='flex gap-2 items-center justify-center'>
            <Skeleton variant='circular' width={20} height={20} />
            <Skeleton variant='text' width={140} />
          </div>
        </td>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={140} sx={{ mx: 'auto' }} />
        </td>
        <td className='!plb-1'>
          <div className='flex items-center gap-2 flex-wrap'>
            <Skeleton variant='rounded' width={70} height={26} sx={{ borderRadius: '999px' }} />
            <Skeleton variant='rounded' width={70} height={26} sx={{ borderRadius: '999px' }} />
            <Skeleton variant='rounded' width={50} height={26} sx={{ borderRadius: '999px' }} />
          </div>
        </td>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='rounded' width={90} height={26} sx={{ mx: 'auto', borderRadius: '999px' }} />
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
  }

  // ================== Table ==================
  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/manageModel/ListModelMaster'
  const [rowsData, setRowsData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetchData = async signal => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch(API_URL, signal ? { signal } : undefined)

      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()

      const list = Array.isArray(data) ? data : []

      const formatted = list.map((item, index) => ({
        id: item.mmm_id ?? index + 1,
        modelName: item.mmm_model ?? '-',
        customerName: item.mmm_customer_name ?? '-',
        ppapName: item.aname ?? '-',
        mceName: item.mce_name ?? '',
        status: item.mmm_status ?? 'inactive',
        updated_at: item.mmm_updated_at ?? null,
        updated_by: item.mmm_updated_by ?? '',
        fullNameUpdate: `${item.mmm_updated_by_firstname ?? ''} ${item.mmm_updated_by_lastname ?? ''}`.trim() || '-',
        avatarSrcUpdate: item.mmm_updated_by
          ? `https://intranet.tbkk.co.th/employee_photos/${item.mmm_updated_by}.jpg`
          : `https://intranet.tbkk.co.th/employee_photos/unknown.jpg`
      }))

      setRowsData(formatted)
    } catch (e) {
      if (e.name !== 'AbortError') {
        console.error('ListModelMaster error =>', e)
        setError(e.message)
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
    await fetchData()
    setPage(0)
  }

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rowsData

    return rowsData.filter(r =>
      `${r.modelName} ${r.customerName} ${r.ppapName} ${r.mceName} ${r.status} ${r.fullNameUpdate} ${r.updated_at ?? ''}`
        .toLowerCase()
        .includes(q)
    )
  }, [rowsData, search])

  useEffect(() => {
    setPage(0)
  }, [search, rowsData])

  const paged = useMemo(() => {
    const start = page * rowsPerPage
    return filtered.slice(start, start + rowsPerPage)
  }, [filtered, page, rowsPerPage])

  const handleChangePage = (_, newPage) => setPage(newPage)

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

  const csvEscape = v => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  const handleExport = () => {
    const header = ['No', 'Model Name', 'Customer Name', 'PPAP Name', 'Customer Event', 'Status', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filtered.map((r, idx) =>
        [
          idx + 1,
          csvEscape(r.modelName),
          csvEscape(r.customerName),
          csvEscape(r.ppapName),
          csvEscape(r.mceName),
          csvEscape(r.status),
          csvEscape(r.updated_at)
        ].join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listMasterModelDetail.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  // ================== Toggle Status ==================
  const UPDATE_STATUS_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageModel/UpdateModelMasterStatus'

  const handleToggleStatus = async row => {
    const currentStatus = String(row.status ?? '').toLowerCase()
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
      didOpen: injectSwalStyle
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

      const res = await fetch(UPDATE_STATUS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mmm_id: row.id,
          mmm_status: newStatus,
          mmm_updated_by: user?.employeeID
        })
      })

      const raw = await res.text()
      if (!res.ok) throw new Error(`HTTP ${res.status} | ${raw}`)

      Swal.close()

      // ✅ update UI ทันที
      setRowsData(prev => prev.map(r => (r.id === row.id ? { ...r, status: newStatus } : r)))

      await Swal.fire({
        icon: 'success',
        title: 'Updated Successfully',
        text: `สถานะถูกเปลี่ยนเป็น "${newStatus}" แล้ว`,
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })
    } catch (err) {
      console.error('UpdateModelMasterStatus error =>', err)
      Swal.close()
      Swal.fire({
        icon: 'error',
        title: 'Failed',
        text: 'ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })
    }
  }

  // ================== STATE Add/Edit ==================
  const [openAdd, setOpenAdd] = useState(false)
  const [ModelName, setModelName] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [ppapSelectedId, setPpapSelectedId] = useState([])
  const [editPpapSearch, setEditPpapSearch] = useState('')
  // ---- Customers ----
  const CUSTOMER_API = 'http://192.168.161.106/etax_invoice_system/api/customers'
  const [customerList, setCustomerList] = useState([])
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerLoading, setCustomerLoading] = useState(false)
  const [ppapSearch, setPpapSearch] = useState('')
  // ---- PPAP Detail ----
  const PPAP_ITEM_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/SelectPPAPItem'
  const [ppapOptions, setPpapOptions] = useState([])
  const [ppapLoading, setPpapLoading] = useState(false)

  // ---- Insert ----
  const INSERT_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageModel/InsertModelMaster'

  // ================== FETCH CUSTOMERS ==================
  useEffect(() => {
    const controller = new AbortController()

    const fetchCustomers = async () => {
      setCustomerLoading(true)

      try {
        const res = await fetch(CUSTOMER_API, { signal: controller.signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []
        setCustomerList(list)
      } catch (e) {
        if (e.name !== 'AbortError') console.error('fetchCustomers error =>', e)
      } finally {
        setCustomerLoading(false)
      }
    }

    fetchCustomers()
    return () => controller.abort()
  }, [])

  // ================== FETCH PPAP ITEMS ==================
  useEffect(() => {
    const controller = new AbortController()

    const fetchPpapItems = async () => {
      setPpapLoading(true)

      try {
        const res = await fetch(PPAP_ITEM_API, { signal: controller.signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []

        const mapped = list
          .map((x, idx) => ({
            id: String(x?.mpi_id ?? x?.id ?? idx),
            name: String(x?.mpi_name ?? x?.mpd_name ?? x?.name ?? '').trim()
          }))
          .filter(x => x.name)

        setPpapOptions(mapped)
      } catch (e) {
        if (e.name !== 'AbortError') console.error('SelectPPAPItem error =>', e)
      } finally {
        setPpapLoading(false)
      }
    }

    fetchPpapItems()
    return () => controller.abort()
  }, [])

  // ================== OPEN/CLOSE Add ==================
  const handleOpenAdd = () => setOpenAdd(true)

  const handleCloseAdd = () => {
    setOpenAdd(false)
    setModelName('')
    setCustomerName('')
    setPpapSelectedId([])
  }

  // ================== SAVE Add ==================
  const handleSaveAdd = async () => {
    const model = (ModelName || '').trim()
    const customer = (customerName || '').trim()
    const mpdIds = (ppapSelectedId || []).map(x => parseInt(x, 10)).filter(n => Number.isInteger(n) && n > 0)

    // ✅ ไม่บังคับเลือก PPAP Detail แล้ว
    if (!model || !customer) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอก Model Name และ Customer Name',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })
      return
    }

    const confirm = await Swal.fire({
      icon: 'warning',
      title: 'Confirm Save',
      text: 'คุณต้องการบันทึก Model Master นี้หรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Save',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: injectSwalStyle
    })

    if (!confirm.isConfirmed) return

    try {
      Swal.fire({
        title: 'Saving...',
        text: 'Please wait a moment',
        allowOutsideClick: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => {
          injectSwalStyle()
          Swal.showLoading()
        }
      })

      const payload = {
        mmm_model: model,
        mmm_customer_name: customer,
        mpd_id: mpdIds, // ✅ จะเป็น [] ก็ส่งได้
        mmm_created_by: user?.employeeID
      }

      const res = await fetch(INSERT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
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
          title: 'Saved',
          text: 'บันทึก Model Master เรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: injectSwalStyle
        })

        handleCloseAdd()

        // ✅ refresh + Skeleton
        await refreshTable()
        return
      }

      if (code === 2) {
        Swal.fire({
          icon: 'warning',
          title: 'ข้อมูลซ้ำ',
          text: 'มี Model Master นี้อยู่แล้ว',
          confirmButtonText: 'OK',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: injectSwalStyle
        })
        return
      }

      Swal.fire({
        icon: 'error',
        title: 'บันทึกไม่สำเร็จ',
        text: 'ไม่สามารถบันทึก Model Master ได้',
        confirmButtonText: 'OK',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })
    } catch (err) {
      console.error('InsertModelMaster error =>', err)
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

  // ================== Edit ==================
  const [openEdit, setOpenEdit] = useState(false)
  const [editData, setEditData] = useState(null)
  const [editModelId, setEditModelId] = useState('')
  const [editModelName, setEditModelName] = useState('')
  const [editCustomerName, setEditCustomerName] = useState('')
  const [editCustomerSearch, setEditCustomerSearch] = useState('')
  const [editPpapId, setEditPpapId] = useState([])

  const handleOpenEdit = row => {
    setEditData(row)

    const id = String(row.id ?? row.mmm_id ?? '')
    const model = String(row.modelName ?? row.mmm_model ?? '')
    const customer = String(row.customerName ?? row.mmm_customer_name ?? '')

    const raw = row.ppapId ?? row.mpi_id ?? row.mpd_id ?? row.ppapName ?? row.mpi_name ?? row.ppap_name_list ?? ''

    const arr = Array.isArray(raw)
      ? raw
      : String(raw)
          .split(',')
          .map(x => x.trim())
          .filter(Boolean)

    const mappedIds = arr
      .map(v => {
        const s = String(v).trim()
        if (/^\d+$/.test(s)) return s
        const found = ppapOptions.find(o => String(o.name).trim() === s)
        return found ? String(found.id) : null
      })
      .filter(Boolean)

    setEditModelId(id)
    setEditModelName(model)
    setEditCustomerName(customer)
    setEditPpapId(mappedIds)
    setOpenEdit(true)
  }

  const handleCloseEdit = () => {
    setOpenEdit(false)
    setEditData(null)
    setEditModelId('')
    setEditModelName('')
    setEditCustomerName('')
    setEditPpapId([])
  }

  const handleUpdateModelMaster = async () => {
    const mmmId = parseInt(editModelId, 10)
    const model = (editModelName || '').trim()
    const customer = (editCustomerName || '').trim()
    const mpiIds = (editPpapId || []).map(id => Number(id)).filter(n => Number.isInteger(n) && n > 0)

    if (!mmmId || !model || !customer || mpiIds.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบถ้วน',
        text: 'กรุณากรอกข้อมูลให้ครบ',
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
      text: 'คุณต้องการบันทึกการแก้ไขหรือไม่',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: injectSwalStyle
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

      const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageModel/UpdateModelMaster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mmm_id: mmmId,
          mmm_model: model,
          mmm_customer_name: customer,
          mpi_id: mpiIds,
          mmm_updated_by: user?.employeeID
        })
      })

      const raw = await res.text()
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
          text: 'แก้ไข Model เรียบร้อยแล้ว',
          timer: 1000,
          showConfirmButton: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: injectSwalStyle
        })

        handleCloseEdit()

        // ✅ refresh + Skeleton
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
      console.error('UpdateModel error =>', err)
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

  // ================== Render ==================
  return (
    <>
      <Box sx={{ position: 'relative' }}>
        <Box>
          <Card style={{ borderRadius: 20 }}>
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
                <i className='ri-table-alt-line text-[26px] ' />
                <Typography variant='h5' component='span' fontWeight={600}>
                  Model Data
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
              style={{ padding: '0px 15px 6px 15px' }}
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
                  Register Model PPAP
                </Button>
              </Box>
            </Box>

            <div className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                  <tr>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>No</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>Model Name</th>
                    <th style={{ fontWeight: 700, textAlign: 'center' }}>Customer Name</th>
                    <th style={{ fontWeight: 700 }}>PPAP Name</th>
                    <th style={{ fontWeight: 700 }}>Customer Event</th>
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
                    paged.map((row, index) => (
                      <tr key={`${row.id}-${index}`}>
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {page * rowsPerPage + index + 1}
                          </Typography>
                        </td>

                        <td className='!plb-1'>
                          <div className='flex gap-2 items-center justify-center'>
                            <i className='ri-ai-generate-3d-line text-[20px]' />
                            <Typography color='text.primary' className='font-medium'>
                              {row.modelName}
                            </Typography>
                          </div>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography color='text.primary' className='font-medium'>
                            {row.customerName}
                          </Typography>
                        </td>

                        <td className='!plb-1'>
                          <div className='flex items-center gap-2'>
                            {(() => {
                              const list = String(row.ppapName)
                                .split(',')
                                .map(name => name.trim())
                                .filter(Boolean)

                              const visibleList = list.slice(0, 3)
                              const remainCount = list.length - 3

                              return (
                                <>
                                  {visibleList.map(name => (
                                    <span
                                      key={name}
                                      className='px-3 py-1 rounded-full text-sm font-medium'
                                      style={{ backgroundColor: 'rgba(137, 102, 226, 0.2)', color: '#7B6FE3' }}
                                    >
                                      {name.length > 6 ? `${name.slice(0, 6)}…` : name}
                                    </span>
                                  ))}

                                  {remainCount > 0 && (
                                    <Tooltip
                                      arrow
                                      placement='top'
                                      title={
                                        <div className='flex flex-wrap gap-2 max-w-[520px] p-2'>
                                          {list.map(name => (
                                            <span
                                              key={name}
                                              className='px-2 py-1 rounded-full text-xs'
                                              style={{ backgroundColor: 'rgba(137, 102, 226, 0.2)', color: '#7B6FE3' }}
                                            >
                                              {name}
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
                        <td className='!plb-1'>
                          <div className='flex items-center gap-2'>
                            {(() => {
                              const list = String(row.mceName)
                                .split(',')
                                .map(name => name.trim())
                                .filter(Boolean)

                              const visibleList = list.slice(0, 3)
                              const remainCount = list.length - 3

                              return (
                                <>
                                  {visibleList.map(name => (
                                    <span
                                      key={name}
                                      className='px-3 py-1 rounded-full text-sm font-medium'
                                      style={{ backgroundColor: 'rgba(137, 102, 226, 0.2)', color: '#7B6FE3' }}
                                    >
                                      {name.length > 6 ? `${name.slice(0, 6)}…` : name}
                                    </span>
                                  ))}

                                  {remainCount > 0 && (
                                    <Tooltip
                                      arrow
                                      placement='top'
                                      title={
                                        <div className='flex flex-wrap gap-2 max-w-[520px] p-2'>
                                          {list.map(name => (
                                            <span
                                              key={name}
                                              className='px-2 py-1 rounded-full text-xs'
                                              style={{ backgroundColor: 'rgba(137, 102, 226, 0.2)', color: '#7B6FE3' }}
                                            >
                                              {name}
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
                    ))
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

        {/* ================== Add Modal ================== */}
        <Modal open={openAdd} onClose={handleCloseAdd} aria-labelledby='add-model-title'>
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 550,
              bgcolor: 'background.paper',
              borderRadius: 2,
              p: 4
            }}
          >
            <Typography
              id='add-model-title'
              variant='h5'
              fontWeight={700}
              sx={{ mb: 3, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
            >
              Register Model PPAP
            </Typography>

            <Typography sx={{ mb: 3, textAlign: 'center', pb: '25px', color: '#545454', fontSize: '1.025rem' }}>
              Create a model PPAP for the system.
            </Typography>

            <Box sx={{ px: 2, mt: 2 }}>
              <TextField
                fullWidth
                size='small'
                label={
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {ModelName?.trim() ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>Fill Model Name</span>
                  </span>
                }
                value={ModelName}
                onChange={e => setModelName(e.target.value)}
                sx={{ '& .MuiInputBase-input': { py: 2.5, fontSize: 15 }, borderRadius: 1 }}
              />

              <FormControl fullWidth size='small' sx={{ mb: 4, mt: 4 }}>
                <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {customerName ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Select Customer Name</span>
                </InputLabel>

                <Select
                  label='Select Customer Name'
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  sx={{ borderRadius: 1, '& .MuiSelect-select': { fontSize: 15, py: 2.2 } }}
                  MenuProps={{
                    PaperProps: { sx: { borderRadius: 2, mt: 1, maxHeight: 360 } },
                    onExited: () => setCustomerSearch('') // เคลียร์ search ตอนปิด
                  }}
                >
                  {/* 🔎 SEARCH BOX */}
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
                      placeholder='Search customer name'
                      value={customerSearch}
                      onChange={e => setCustomerSearch(e.target.value)}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                    />
                  </MenuItem>

                  {/* Default Option */}
                  <MenuItem value=''>
                    <em>{customerLoading ? 'Loading...' : 'Select Customer Name'}</em>
                  </MenuItem>

                  {/* Filtered List */}
                  {customerList
                    .filter(c => {
                      const name = (c.MC_CUST_ANAME ?? c.name ?? '').toLowerCase()
                      return name.includes(customerSearch.toLowerCase())
                    })
                    .map((c, idx) => {
                      const id = c.MC_ID ?? c.id ?? idx
                      const name = c.MC_CUST_ANAME ?? c.name ?? `Customer ${idx + 1}`

                      return (
                        <MenuItem key={id} value={name}>
                          {name}
                        </MenuItem>
                      )
                    })}
                </Select>
              </FormControl>

              <FormControl fullWidth size='small' sx={{ mb: 2, mt: 0 }}>
                <InputLabel
                  id='ppap-detail-label'
                  sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}
                >
                  {ppapSelectedId.length > 0 ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Select PPAP Detail</span>
                </InputLabel>

                <Select
                  multiple
                  labelId='ppap-detail-label'
                  value={ppapSelectedId}
                  label='Select PPAP Detail'
                  onChange={e => {
                    const value = e.target.value
                    setPpapSelectedId(typeof value === 'string' ? value.split(',') : value)
                  }}
                  sx={{
                    borderRadius: 1,
                    backgroundColor: '#FFFFFF',
                    mb: 1,
                    '& fieldset': { borderWidth: 1 },
                    '& .MuiSelect-select': { py: 2.2, fontSize: 14, display: 'flex', alignItems: 'center' }
                  }}
                  IconComponent={() => <i className='ri-arrow-down-s-line' />}
                  renderValue={selected => {
                    if (!selected || selected.length === 0) {
                      return <em style={{ opacity: 0.7 }}>{ppapLoading ? 'Loading...' : 'Select PPAP Detail'}</em>
                    }

                    return (
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {selected.map(id => {
                          const opt = ppapOptions.find(o => String(o.id) === String(id))
                          return (
                            <Chip
                              key={id}
                              label={opt?.name ?? id}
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
                    PaperProps: { sx: { borderRadius: 1, mt: 1, boxShadow: '0 4px 16px rgba(0,0,0,0.1)' } },
                    onExited: () => setPpapSearch('') // ✅ เคลียร์ search ตอนปิดเมนู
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
                      placeholder='Search PPAP detail...'
                      value={ppapSearch}
                      onChange={e => setPpapSearch(e.target.value)}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                    />
                  </MenuItem>
                  {ppapLoading
                    ? Array.from({ length: 6 }).map((_, i) => (
                        <MenuItem key={`ppap-sk-${i}`} disabled>
                          <Skeleton variant='text' width={260} />
                        </MenuItem>
                      ))
                    : ppapOptions
                        .filter(opt => {
                          const q = (ppapSearch || '').trim().toLowerCase()
                          if (!q) return true
                          const name = (opt.name || '').toLowerCase()
                          const id = String(opt.id || '').toLowerCase()
                          return name.includes(q) || id.includes(q)
                        })
                        .map(opt => (
                          <MenuItem
                            key={opt.id}
                            value={String(opt.id)}
                            selected={ppapSelectedId.includes(String(opt.id))}
                          >
                            <span style={{ fontSize: 15 }}>{opt.name}</span>
                          </MenuItem>
                        ))}
                </Select>
              </FormControl>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                <Button
                  variant='contained'
                  onClick={handleSaveAdd}
                  disabled={!ModelName.trim() || !customerName.trim()}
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

        {/* ================== Edit Modal ================== */}
        <Modal open={openEdit} onClose={handleCloseEdit} aria-labelledby='edit-model-title'>
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 550,
              bgcolor: 'background.paper',
              borderRadius: 2,
              p: 4
            }}
          >
            <Typography
              id='edit-model-title'
              variant='h5'
              fontWeight={700}
              sx={{ mb: 3, textAlign: 'center', fontSize: '1.325rem', pt: '25px', color: '#545454' }}
            >
              Edit Model PPAP
            </Typography>

            <Typography sx={{ mb: 3, textAlign: 'center', pb: '25px', color: '#545454', fontSize: '1.025rem' }}>
              Update model PPAP information.
            </Typography>

            <Box sx={{ px: 2, mt: 2 }}>
              <TextField
                fullWidth
                size='small'
                label={
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {editModelName?.trim() ? (
                      <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                    ) : (
                      <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                    )}
                    <span>Fill Model Name</span>
                  </span>
                }
                value={editModelName}
                onChange={e => setEditModelName(e.target.value)}
                sx={{ '& .MuiInputBase-input': { py: 2.5, fontSize: 15 }, borderRadius: 1 }}
              />

              <FormControl fullWidth size='small' sx={{ mb: 4, mt: 4 }}>
                <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {editCustomerName ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Select Customer Name</span>
                </InputLabel>

                <Select
                  label='Select Customer Name'
                  value={editCustomerName}
                  onChange={e => setEditCustomerName(e.target.value)}
                  sx={{ borderRadius: 1, '& .MuiSelect-select': { fontSize: 15, py: 2.2 } }}
                  MenuProps={{
                    PaperProps: { sx: { borderRadius: 2, mt: 1, maxHeight: 360 } },
                    onExited: () => setEditCustomerSearch('') // เคลียร์ search ตอนปิดเมนู
                  }}
                >
                  {/* 🔎 SEARCH BOX */}
                  <MenuItem
                    disableRipple
                    disableTouchRipple
                    divider
                    sx={{ cursor: 'default' }}
                    onMouseDown={e => e.stopPropagation()} // กัน select ตอนคลิกช่องค้นหา
                    onClick={e => e.stopPropagation()}
                  >
                    <TextField
                      autoFocus
                      size='small'
                      fullWidth
                      placeholder='Search customer name'
                      value={editCustomerSearch}
                      onChange={e => setEditCustomerSearch(e.target.value)}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                    />
                  </MenuItem>

                  {/* Default Option */}
                  <MenuItem value=''>
                    <em>{customerLoading ? 'Loading...' : 'Select Customer Name'}</em>
                  </MenuItem>

                  {/* Filtered List */}
                  {customerList
                    .filter(c => {
                      const name = (c.MC_CUST_ANAME ?? c.name ?? '').toLowerCase()
                      return name.includes((editCustomerSearch || '').toLowerCase())
                    })
                    .map((c, idx) => {
                      const id = c.MC_ID ?? c.id ?? idx
                      const name = c.MC_CUST_ANAME ?? c.name ?? `Customer ${idx + 1}`

                      return (
                        <MenuItem key={id} value={name}>
                          {name}
                        </MenuItem>
                      )
                    })}
                </Select>
              </FormControl>

              <FormControl fullWidth size='small' sx={{ mb: 4 }}>
                <InputLabel sx={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {editPpapId.length > 0 ? (
                    <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                  ) : (
                    <i className='ri-asterisk' style={{ color: 'red', fontSize: 12 }} />
                  )}
                  <span>Select PPAP Detail</span>
                </InputLabel>

                <Select
                  multiple
                  value={editPpapId}
                  label='Select PPAP Detail'
                  onChange={e => {
                    const value = e.target.value
                    setEditPpapId(typeof value === 'string' ? value.split(',') : value)
                  }}
                  renderValue={selected => (
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {selected.map(id => {
                        const opt = ppapOptions.find(o => String(o.id) === String(id))
                        return (
                          <Chip
                            key={opt?.id ?? id}
                            label={opt?.name ?? id}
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
                    },
                    onExited: () => setEditPpapSearch('') // ✅ เคลียร์ search ตอนปิดเมนู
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
                      placeholder='Search PPAP detail...'
                      value={editPpapSearch}
                      onChange={e => setEditPpapSearch(e.target.value)}
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                    />
                  </MenuItem>
                  {ppapLoading
                    ? Array.from({ length: 6 }).map((_, i) => (
                        <MenuItem key={`edit-ppap-sk-${i}`} disabled>
                          <Skeleton variant='text' width={260} />
                        </MenuItem>
                      ))
                    : ppapOptions
                        .filter(opt => {
                          const q = (editPpapSearch || '').trim().toLowerCase()
                          if (!q) return true
                          const name = (opt.name || '').toLowerCase()
                          const id = String(opt.id || '').toLowerCase()
                          return name.includes(q) || id.includes(q)
                        })
                        .map(opt => {
                          const id = String(opt.id)
                          const checked = editPpapId.includes(id)
                          return (
                            <MenuItem
                              key={id}
                              value={id}
                              selected={checked}
                              sx={{
                                ...(checked && { backgroundColor: 'rgba(80,108,209,0.12) !important' }),
                                lineHeight: 2
                              }}
                            >
                              <span>{opt.name}</span>
                            </MenuItem>
                          )
                        })}
                </Select>
              </FormControl>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                <Button
                  variant='contained'
                  onClick={handleUpdateModelMaster}
                  disabled={!editModelName.trim() || !editCustomerName.trim() || (editPpapId || []).length === 0}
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

export default FormManageModel
