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
import Grid from '@mui/material/Grid'
import Skeleton from '@mui/material/Skeleton'

import CustomAvatar from '@core/components/mui/Avatar'
import tableStyles from '@core/styles/table.module.css'
import { FormControl, InputLabel, Select, MenuItem, Modal } from '@mui/material'

import { getUser } from '@/utils/session'

// ===== Swal Style =====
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

// ===== API =====
const MODEL_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/SelectModel'
const REMAIN_TASK_API = 'http://192.168.161.79:5010/apiTrackingSystem/remainTask/ListRemainTasks'
const UPDATE_STATUS_FILE_API = 'http://192.168.161.79:5010/apiTrackingSystem/remainTask/UpdateStatusFileProject'
const FILE_BASE_URL = 'http://192.168.161.79/apiTrackingSystem'

// --- normalize list กัน API ส่งมาได้หลายรูปแบบ ---
const normalizeList = json =>
  Array.isArray(json)
    ? json
    : Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.rows)
        ? json.rows
        : Array.isArray(json?.result)
          ? json.result
          : []

const FormRemainTask = () => {
  // ===== Model Filter =====
  const [selectedModelId, setSelectedModelId] = useState('0')
  const [modelLoading, setModelLoading] = useState(false)
  const [modelOptions, setModelOptions] = useState([])
  const [modelSearch, setModelSearch] = useState('')

  // ===== Remain Task Data =====
  const [remainLoading, setRemainLoading] = useState(false)
  const [remainRows, setRemainRows] = useState([])

  // ===== Filter/Search/Paging =====
  const [statusFilter, setStatusFilter] = useState('inprogress')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  // ===== helper: date time =====
  const formatDateTime = iso => {
    if (!iso) return '-'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return String(iso)
    return d.toLocaleString('th-TH', { hour12: false })
  }

  // ===== status mapping =====
  const statusApproveInfo = s => {
    const v = String(s || '')
      .toLowerCase()
      .trim()

    if (v.includes('approve') || v === 'approved') {
      return { key: 'approved', label: 'Approved', color: 'success', bg: '#57ca0336' }
    }

    if (v.includes('reject')) {
      return { key: 'reject', label: 'Reject', color: 'error', bg: '#ff4c5138' }
    }

    return { key: 'inprogress', label: 'In Progress', color: 'warning', bg: '#ffb40442' }
  }

  // ===== map api row =====
  const mapRemain = (it, idx) => ({
    id: String(it?.ipid_id ?? it?.id ?? idx),
    __raw: it,

    ipid_id: it?.ipid_id ?? '',
    projectCode: it?.ip_code ?? '',
    projectModel: it?.ip_model ?? '',
    partNo: it?.ip_part_no ?? '',
    topic: it?.item_name ?? '',
    statusApprove: String(it?.status_approve ?? '').toLowerCase(),
    ownerName: `${it?.su_firstname ?? ''} ${it?.su_lastname ?? ''}`.trim(),
    ownerEmpCode: it?.su_emp_code ?? '',
    itf_file_path: it?.itf_file_path ?? '',
    avatarSrcUpdate: `https://intranet.tbkk.co.th/employee_photos/${it?.su_emp_code}.jpg`,
    updatedAt: it?.ipid_updated_at ?? ''
  })

  // ===== Skeleton rows =====
  const renderSkeletonRows = (rows = 6) => {
    return Array.from({ length: rows }).map((_, idx) => (
      <tr key={`sk-${idx}`}>
        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={18} sx={{ mx: 'auto' }} />
        </td>

        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <Skeleton variant='circular' width={24} height={24} />
            <Skeleton variant='text' width={110} />
          </div>
        </td>

        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={120} sx={{ mx: 'auto' }} />
        </td>

        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='text' width={120} sx={{ mx: 'auto' }} />
        </td>

        <td className='!plb-1' style={{ textAlign: 'left' }}>
          <Skeleton variant='text' width='90%' />
        </td>

        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <Skeleton variant='rounded' width={110} height={28} sx={{ mx: 'auto', borderRadius: '999px' }} />
        </td>

        <td className='!plb-1' style={{ textAlign: 'center' }}>
          <div className='flex items-center gap-3' style={{ justifyContent: 'flex-start' }}>
            <Skeleton variant='circular' width={34} height={34} />
            <div className='flex flex-col' style={{ textAlign: 'left' }}>
              <Skeleton variant='text' width={140} />
              <Skeleton variant='text' width={120} />
            </div>
          </div>
        </td>

        <td className='!pb-1' style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <Skeleton variant='rounded' width={35} height={35} sx={{ borderRadius: 2 }} />
            <Skeleton variant='rounded' width={35} height={35} sx={{ borderRadius: 2 }} />
            <Skeleton variant='rounded' width={80} height={35} sx={{ borderRadius: 2 }} />
          </div>
        </td>
      </tr>
    ))
  }

  // ===== fetch remain tasks =====
  const fetchRemainTasks = async signal => {
    const sd_id = String(getUser()?.sd_id || '')
    const su_id = String(getUser()?.su_id || '')

    if (!sd_id) {
      console.warn('fetchRemainTasks: sd_id is empty')
      setRemainRows([])
      return
    }

    setRemainLoading(true)
    try {
      const params = new URLSearchParams({
        sd_id,
        su_id
      })

      const url = `${REMAIN_TASK_API}?${params.toString()}`
      const res = await fetch(url, { signal })
      const text = await res.text()

      let json = null
      try {
        json = text ? JSON.parse(text) : null
      } catch (err) {
        console.error('RemainTask JSON parse error:', err)
        json = null
      }

      const list = normalizeList(json)
      setRemainRows(list.map(mapRemain))
    } catch (e) {
      if (e?.name !== 'AbortError') {
        console.error('fetchRemainTasks error:', e)
        setRemainRows([])
      }
    } finally {
      setRemainLoading(false)
    }
  }

  // ===== load remain task once =====
  useEffect(() => {
    const controller = new AbortController()
    fetchRemainTasks(controller.signal)
    return () => controller.abort()
  }, [])

  // ===== fetch models =====
  useEffect(() => {
    const controller = new AbortController()

    const loadModels = async () => {
      setModelLoading(true)
      try {
        const res = await fetch(MODEL_API, { signal: controller.signal })
        const text = await res.text()

        let json = null
        try {
          json = text ? JSON.parse(text) : null
        } catch {
          json = null
        }

        const list = normalizeList(json)
        const mapped = list.map((m, idx) => ({
          id: String(m?.id ?? m?.mmm_id ?? idx),
          label: String(m?.mmm_model ?? '-').trim(),
          customer: String(m?.mmm_customer_name ?? '-').trim()
        }))

        setModelOptions(mapped)
      } catch (e) {
        if (e?.name !== 'AbortError') {
          console.error('LOAD MODEL ERROR:', e)
          setModelOptions([])
        }
      } finally {
        setModelLoading(false)
      }
    }

    loadModels()
    return () => controller.abort()
  }, [])

  const selectedModel = useMemo(() => {
    return modelOptions.find(m => String(m.id) === String(selectedModelId)) || null
  }, [modelOptions, selectedModelId])

  // ===== filter by selected model first =====
  const modelFilteredRows = useMemo(() => {
    if (selectedModelId === '0') return remainRows

    const selectedModelLabel = String(selectedModel?.label || '')
      .trim()
      .toLowerCase()

    return remainRows.filter(r => {
      return (
        String(r.projectModel || '')
          .trim()
          .toLowerCase() === selectedModelLabel
      )
    })
  }, [remainRows, selectedModelId, selectedModel])

  // ===== counts based on selected model =====
  const statusCounts = useMemo(() => {
    const base = { approved: 0, inprogress: 0, reject: 0 }

    for (const r of modelFilteredRows) {
      const k = statusApproveInfo(r.statusApprove).key
      if (base[k] != null) base[k] += 1
    }

    return base
  }, [modelFilteredRows])

  // ===== filter/search/paging =====
  const filtered = useMemo(() => {
    const q = String(search || '')
      .trim()
      .toLowerCase()

    return modelFilteredRows.filter(r => {
      const k = statusApproveInfo(r.statusApprove).key
      const okStatus = k === statusFilter
      if (!okStatus) return false

      if (!q) return true

      return (
        String(r.projectCode || '')
          .toLowerCase()
          .includes(q) ||
        String(r.projectModel || '')
          .toLowerCase()
          .includes(q) ||
        String(r.partNo || '')
          .toLowerCase()
          .includes(q) ||
        String(r.topic || '')
          .toLowerCase()
          .includes(q) ||
        String(r.ownerName || '')
          .toLowerCase()
          .includes(q) ||
        String(r.ownerEmpCode || '')
          .toLowerCase()
          .includes(q)
      )
    })
  }, [modelFilteredRows, statusFilter, search])

  const paged = useMemo(() => {
    const start = page * rowsPerPage
    return filtered.slice(start, start + rowsPerPage)
  }, [filtered, page, rowsPerPage])

  const handleChangePage = (_, newPage) => setPage(newPage)

  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }

  const handleClickStatus = next => {
    setStatusFilter(next)
    setPage(0)
  }

  const handleExport = () => {
    try {
      const header = ['No', 'Project Code', 'Project Model', 'Part No', 'Detail APQP / PPAP', 'Status', 'Last Updated']
      const rows = filtered.map((r, i) => [
        String(i + 1),
        `"${String(r.projectCode || '').replace(/"/g, '""')}"`,
        `"${String(r.projectModel || '').replace(/"/g, '""')}"`,
        `"${String(r.partNo || '').replace(/"/g, '""')}"`,
        `"${String(r.topic || '').replace(/"/g, '""')}"`,
        `"${statusApproveInfo(r.statusApprove).label}"`,
        `"${String(formatDateTime(r.updatedAt)).replace(/"/g, '""')}"`
      ])

      const csv = [header.join(','), ...rows.map(x => x.join(','))].join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'listRemainTasks.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error(e)
      Swal.fire({ icon: 'error', title: 'Export failed', text: 'ไม่สามารถ Export ได้' })
    }
  }

  // ===== status header =====
  const StatusHeaderRemain = ({ statusFilter, onChange, statusCounts }) => {
    const pill = (key, icon, text, bg) => {
      const active = statusFilter === key
      return (
        <button
          key={key}
          type='button'
          onClick={() => onChange(key)}
          style={{
            border: active ? '1.5px solid rgba(13,110,255,0.25)' : '1px solid rgba(15,23,42,0.08)',
            background: active ? '#0091ff1a' : '#fff',
            borderRadius: 22,
            padding: '5px 8px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            cursor: 'pointer'
          }}
          title='Click to filter'
        >
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              display: 'grid',
              placeItems: 'center',
              background: bg
            }}
          >
            <i className={icon} style={{ fontSize: 16 }} />
          </span>

          <span style={{ fontWeight: 800, fontSize: 14, color: '#334155' }}>{text}</span>

          <span
            style={{
              minWidth: 30,
              height: 24,
              borderRadius: 999,
              padding: '0 10px',
              background: active ? '#4f66d0' : '#f1f5f9',
              color: active ? '#fff' : '#334155',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: 12
            }}
          >
            {statusCounts?.[key] ?? 0}
          </span>
        </button>
      )
    }

    return (
      <>
        <span className='flex items-center gap-3' style={{ padding: '0px 15px' }}>
          <span
            style={{
              background: '#4f66d0',
              borderRadius: '10px',
              padding: '15px 11px',
              boxShadow: '2px 2px 4px 0px #0000004a',
              display: 'grid',
              placeItems: 'center'
            }}
          >
            <i className='ri-progress-3-line' style={{ color: '#ffffff', fontSize: 28, margin: '-7px -3px' }} />
          </span>

          <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
            <span style={{ fontWeight: 600, fontSize: 19, color: '#484848e6' }}>Status Approve</span>
            <span style={{ marginTop: 4, fontWeight: 500, fontSize: 14, color: '#8b95a7' }}>
              แสดงสถานะการอนุมัติของงาน (Show task approval status)
            </span>
          </span>
        </span>

        <div className='flex items-center gap-3 flex-wrap' style={{ padding: '15px 15px 0' }}>
          {pill('inprogress', 'ri-time-line', 'In Progress', '#ffb40442')}
          {pill('approved', 'ri-mail-check-line', 'Approved', '#57ca0336')}
          {pill('reject', 'ri-mail-close-line', 'Reject', '#ff4c5138')}
        </div>
      </>
    )
  }

  // ===== Update Status =====
  const pickIpidId = rowItem => rowItem?.ipid_id ?? rowItem?.__raw?.ipid_id ?? rowItem?.__raw?.ipidId ?? null

  const updateProjectItemStatus = async (rowItem, nextStatus, note = '') => {
    const ipid_id = pickIpidId(rowItem)
    const updated_by = getUser()?.employeeID || getUser()?.su_id || 'unknown'

    if (!ipid_id) {
      await Swal.fire({
        icon: 'warning',
        title: 'Missing ipid_id',
        text: 'ไม่พบ ipid_id ของรายการนี้',
        backdrop: 'rgba(15, 23, 42, 0.35)',
        didOpen: injectSwalStyle
      })
      return
    }

    if (!['done', 'reject'].includes(nextStatus)) {
      await Swal.fire({
        icon: 'error',
        title: 'Invalid status',
        text: 'สถานะไม่ถูกต้อง',
        backdrop: 'rgba(15, 23, 42, 0.35)',
        didOpen: injectSwalStyle
      })
      return
    }

    const cleanNote = String(note || '').trim()

    if (nextStatus === 'reject' && !cleanNote) {
      await Swal.fire({
        icon: 'warning',
        title: 'Missing reason',
        text: 'กรุณากรอกเหตุผลการ Reject',
        backdrop: 'rgba(15, 23, 42, 0.35)',
        didOpen: injectSwalStyle
      })
      return
    }

    const label = nextStatus === 'done' ? 'Done' : 'Reject'
    const icon = nextStatus === 'done' ? 'question' : 'warning'

    const confirm = await Swal.fire({
      icon,
      title: `Confirm ${label}`,
      html:
        nextStatus === 'reject'
          ? `คุณต้องการอัปเดตสถานะรายการนี้เป็น <b>${label}</b> ใช่หรือไม่?<br/><br/>
             <div style="text-align:left; font-size:13px; color:#64748b;">Reason : </div>
             <div style="text-align:left; marginTop: 5px; padding:8px 10px; border:1px solid #e2e8f0; border-radius:10px; background:#f8fafc;">
               ${cleanNote.replaceAll('<', '&lt;').replaceAll('>', '&gt;')}
             </div>`
          : `คุณต้องการอัปเดตสถานะรายการนี้เป็น <b>${label}</b> ใช่หรือไม่?`,
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: 'rgba(15, 23, 42, 0.35)',
      didOpen: injectSwalStyle
    })

    if (!confirm.isConfirmed) return

    Swal.fire({
      title: 'Updating…',
      text: 'กำลังอัปเดตสถานะ',
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => Swal.showLoading()
    })

    try {
      const fd = new FormData()
      fd.append('ipid_id', String(ipid_id))
      fd.append('new_status', String(nextStatus))
      fd.append('updated_by', String(updated_by))
      if (nextStatus === 'reject') fd.append('note', cleanNote)

      const res = await fetch(UPDATE_STATUS_FILE_API, { method: 'POST', body: fd })
      const text = await res.text()

      let json = null
      try {
        json = text ? JSON.parse(text) : null
      } catch {}

      if (!res.ok) throw new Error(json?.message || json?.error || text || `HTTP ${res.status}`)

      const ok = json?.success ?? json?.ok ?? true
      if (!ok) throw new Error(json?.message || json?.error || 'Update failed')

      await Swal.fire({
        icon: 'success',
        title: 'Update success',
        text: `อัปเดตสถานะเป็น ${label} เรียบร้อย`,
        timer: 600,
        showConfirmButton: false,
        backdrop: 'rgba(15, 23, 42, 0.35)'
      })

      const controller = new AbortController()
      await fetchRemainTasks(controller.signal)
      controller.abort()
    } catch (e) {
      console.error('UPDATE STATUS ERROR:', e)
      await Swal.fire({
        icon: 'error',
        title: 'Update failed',
        text: e?.message || 'อัปเดตไม่สำเร็จ',
        backdrop: 'rgba(15, 23, 42, 0.35)'
      })
    }
  }

  // ===== File Viewer =====
  const openFileInNewTab = filePath => {
    if (!filePath) {
      Swal.fire({ icon: 'warning', title: 'No file', text: 'ไม่พบ path ของไฟล์' })
      return
    }

    const cleanBase = FILE_BASE_URL.replace(/\/+$/, '')
    const cleanPath = String(filePath).replace(/^\/+/, '')
    const url = `${cleanBase}/${cleanPath}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  // ===== Reject Modal =====
  const [openRejectModal, setOpenRejectModal] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectRow, setRejectRow] = useState(null)

  const handleReject = row => {
    setRejectRow(row)
    setRejectReason('')
    setOpenRejectModal(true)
  }

  const handleCloseRejectModal = () => {
    setOpenRejectModal(false)
    setRejectRow(null)
    setRejectReason('')
  }

  const handleSaveRejectReason = async () => {
    const note = (rejectReason || '').trim()

    if (!note) {
      await Swal.fire({
        icon: 'warning',
        title: 'Missing reason',
        text: 'กรุณากรอกเหตุผลการ Reject',
        backdrop: 'rgba(15, 23, 42, 0.35)',
        didOpen: injectSwalStyle
      })
      return
    }

    await updateProjectItemStatus(rejectRow, 'reject', note)
    handleCloseRejectModal()
  }

  return (
    <Box sx={{ position: 'relative' }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant='h3' fontWeight={800}>
          Remain Task
        </Typography>

        <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }}>
          <i className='ri-bill-line text-[26px] text-primary' />
          <Breadcrumbs separator='›' aria-label='breadcrumb'>
            <Link href='' className='no-underline'>
              <Typography variant='h5' component='span' color='primary' fontWeight={600}>
                Task Control
              </Typography>
            </Link>
            <Typography variant='h5' component='span' color='text.primary'>
              Remain Task
            </Typography>
          </Breadcrumbs>
        </Stack>
      </Box>

      <Card style={{ borderRadius: 20 }}>
        <Stack
          direction='row'
          alignItems='center'
          spacing={1.5}
          sx={{ mt: 1.5 }}
          style={{ padding: '15px 15px 0px 15px' }}
        >
          <i className='ri-filter-line text-[26px]' />
          <Typography variant='h5' fontWeight={700} sx={{ mb: 4 }}>
            Filter Project Detail
          </Typography>
        </Stack>

        <Grid container spacing={3} style={{ padding: '15px 15px 0px 15px' }}>
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <FormControl fullWidth size='small' sx={{ flex: 1 }}>
                <InputLabel id='model-label' sx={{ fontSize: 15 }}>
                  Select Model Name
                </InputLabel>

                <Select
                  labelId='model-label'
                  label='Select Model Name'
                  value={selectedModelId}
                  onChange={e => {
                    setSelectedModelId(e.target.value)
                    setPage(0)
                  }}
                  disabled={modelLoading}
                  sx={{
                    borderRadius: 1,
                    '& .MuiSelect-select': { fontSize: 15, py: 2.2 },
                    color: selectedModelId !== '0' ? 'text.primary' : 'text.secondary'
                  }}
                  MenuProps={{
                    PaperProps: { sx: { borderRadius: 2, mt: 1, maxHeight: 360 } },
                    onExited: () => setModelSearch('')
                  }}
                >
                  {!modelLoading && (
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
                        placeholder='Search model...'
                        value={modelSearch}
                        onChange={e => setModelSearch(e.target.value)}
                        onMouseDown={e => e.stopPropagation()}
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => e.stopPropagation()}
                      />
                    </MenuItem>
                  )}

                  <MenuItem value='0'>Select All Model</MenuItem>

                  {modelLoading
                    ? Array.from({ length: 6 }).map((_, i) => (
                        <MenuItem key={`model-sk-${i}`} disabled>
                          <Skeleton variant='text' width={260} />
                        </MenuItem>
                      ))
                    : modelOptions
                        .filter(m => {
                          const q = (modelSearch || '').trim().toLowerCase()
                          if (!q) return true
                          const label = (m.label || '').toLowerCase()
                          const customer = (m.customer || '').toLowerCase()
                          const id = String(m.id || '').toLowerCase()
                          return label.includes(q) || customer.includes(q) || id.includes(q)
                        })
                        .map(m => (
                          <MenuItem key={m.id} value={String(m.id)}>
                            {m.label} | {m.customer}
                          </MenuItem>
                        ))}
                </Select>
              </FormControl>
            </Box>
          </Grid>
        </Grid>

        <Box sx={{ borderBottom: '1px dotted #84848457', my: 3 }} />

        <StatusHeaderRemain statusFilter={statusFilter} onChange={handleClickStatus} statusCounts={statusCounts} />

        <Box sx={{ mb: 2 }}>
          <Stack
            direction='row'
            alignItems='center'
            spacing={1.5}
            sx={{ mt: 1.5 }}
            style={{ padding: '15px 15px 0px 15px' }}
          >
            <i className='ri-table-alt-line text-[26px]' />
            <Typography variant='h5' component='span' fontWeight={600}>
              Project Detail Data
            </Typography>

            {remainLoading && (
              <span
                style={{
                  marginLeft: 10,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  color: '#64748b',
                  fontWeight: 800
                }}
              >
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 999,
                    border: '3px solid rgba(15,23,42,0.12)',
                    borderTopColor: 'rgba(29,78,216,0.8)',
                    animation: 'spin .9s linear infinite'
                  }}
                />
                Loading…
              </span>
            )}

            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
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
          style={{ padding: '0px 15px 0px 15px' }}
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
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Project Code</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Project Model</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Part No.</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Detail APQP / PPAP</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Status Approve</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Last Updated</th>
                <th style={{ fontWeight: '700', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>

            <tbody style={{ padding: '0rem !important' }}>
              {remainLoading ? (
                renderSkeletonRows(6)
              ) : (
                <>
                  {paged.map((row, index) => {
                    const st = statusApproveInfo(row.statusApprove)

                    return (
                      <tr key={`${row.id}-${index}`}>
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography>{page * rowsPerPage + index + 1}</Typography>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '5px 4px',
                              borderRadius: '999px',
                              background: 'linear-gradient(135deg, rgb(179 193 220) 0%, rgb(255 255 255) 40%)'
                            }}
                          >
                            <span
                              style={{
                                width: 24,
                                height: 24,
                                borderRadius: 999,
                                display: 'grid',
                                placeItems: 'center',
                                background: '#4f66d0'
                              }}
                            >
                              <i className='ri-hashtag' style={{ color: '#fff', fontSize: 15 }} />
                            </span>

                            <Typography style={{ fontWeight: 700, fontSize: 14, letterSpacing: 0.6, color: '#1e3a8a' }}>
                              {row.projectCode || '-'}
                            </Typography>
                          </div>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography variant='body2'>{row.projectModel || '-'}</Typography>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography variant='body2'>{row.partNo || '-'}</Typography>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'left' }}>
                          <Typography title={row.topic || ''} noWrap>
                            {row.topic && row.topic.length > 25 ? `${row.topic.slice(0, 25)}...` : row.topic || '-'}
                          </Typography>
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Chip
                            className='capitalize'
                            variant='tonal'
                            color={st.color}
                            label={st.label}
                            size='small'
                            style={{ height: '32px', fontWeight: '700' }}
                          />
                        </td>

                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <div className='flex items-center justify-left gap-3'>
                            <CustomAvatar src={row.avatarSrcUpdate} size={34} />
                            <div className='flex flex-col' style={{ textAlign: 'left' }}>
                              <Typography color='text.primary' className='font-medium'>
                                {row.ownerName || '-'}
                              </Typography>
                              <Typography variant='body2' color='text.secondary'>
                                {formatDateTime(row.updatedAt)}
                              </Typography>
                            </div>
                          </div>
                        </td>

                        <td style={{ textAlign: 'center', justifyContent: 'center' }}>
                          {(() => {
                            const stKey = statusApproveInfo(row.statusApprove).key

                            if (stKey === 'approved') {
                              return (
                                <>
                                  <Box
                                    sx={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 1.5,
                                      justifyContent: 'center'
                                    }}
                                  >
                                    {/* Approved */}
                                    <Box
                                      sx={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        height: 34,
                                        borderRadius: '50px',
                                        padding: '0 18px',
                                        fontWeight: 700,
                                        fontSize: 14,
                                        color: '#13b981',
                                        background: '#ecf8f3',
                                        border: '1px solid #bae8d3',
                                        boxShadow: '0 4px 10px rgba(22, 101, 52, 0.08)'
                                      }}
                                    >
                                      Approved
                                    </Box>
                                    {/* View Button */}
                                    <button
                                      type='button'
                                      title='View file'
                                      onClick={() => openFileInNewTab(row.itf_file_path)}
                                      style={{
                                        height: 35,
                                        padding: '0 16px',
                                        borderRadius: 50,
                                        border: '1px solid rgba(59,130,246,0.35)',
                                        background: '#eaf3ff',
                                        color: '#2563eb',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 10,
                                        cursor: 'pointer',
                                        fontWeight: 800,
                                        boxShadow: '2px 2px 4px 0px #00000018',
                                        transition: 'all .15s ease'
                                      }}
                                      onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
                                      onMouseLeave={e => (e.currentTarget.style.transform = 'none')}
                                    >
                                      <i className='ri-eye-line' style={{ fontSize: 20 }} />
                                      View
                                    </button>
                                  </Box>
                                </>
                              )
                            }

                            if (stKey === 'reject') {
                              return (
                                <>
                                  <Box
                                    sx={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 2
                                    }}
                                  >
                                    {/* Status */}
                                    <Box
                                      sx={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        height: 32,
                                        padding: '0 18px',
                                        borderRadius: '50px',
                                        fontWeight: 700,
                                        fontSize: 14,
                                        color: '#f9b007',
                                        background: '#fff3de',
                                        border: '1px solid #ffd48d',
                                        boxShadow: '0 4px 10px rgba(180, 83, 9, 0.08)'
                                      }}
                                    >
                                      Waiting upload file
                                    </Box>

                                    {/* View Button */}
                                    <button
                                      type='button'
                                      title='View file'
                                      onClick={() => openFileInNewTab(row.itf_file_path)}
                                      style={{
                                        height: 35,
                                        padding: '0 16px',
                                        borderRadius: 10,
                                        border: '1px solid rgba(59,130,246,0.35)',
                                        background: '#eaf3ff',
                                        color: '#2563eb',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 8,
                                        cursor: 'pointer',
                                        fontWeight: 800,
                                        boxShadow: '2px 2px 4px 0px #00000018',
                                        transition: 'all .15s ease'
                                      }}
                                      onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
                                      onMouseLeave={e => (e.currentTarget.style.transform = 'none')}
                                    >
                                      <i className='ri-eye-line' style={{ fontSize: 20 }} />
                                      View
                                    </button>
                                  </Box>
                                </>
                              )
                            }

                            return (
                              <div
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 10,
                                  justifyContent: 'center'
                                }}
                              >
                                <button
                                  type='button'
                                  onClick={() => updateProjectItemStatus(row, 'done')}
                                  title='Mark as DONE'
                                  disabled={remainLoading}
                                  style={{
                                    width: 35,
                                    height: 35,
                                    borderRadius: 10,
                                    border: '1px solid rgba(34, 197, 94, 0.35)',
                                    background: 'rgb(26, 218, 102)',
                                    color: '#ffffff',
                                    display: 'grid',
                                    placeItems: 'center',
                                    cursor: remainLoading ? 'not-allowed' : 'pointer',
                                    opacity: remainLoading ? 0.6 : 1,
                                    boxShadow: '2px 2px 4px 0px #00000018',
                                    transition: 'all .15s ease'
                                  }}
                                  onMouseEnter={e => {
                                    if (!remainLoading) e.currentTarget.style.transform = 'translateY(-2px)'
                                  }}
                                  onMouseLeave={e => (e.currentTarget.style.transform = 'none')}
                                >
                                  <i className='ri-check-line' style={{ fontSize: 22 }} />
                                </button>

                                <button
                                  type='button'
                                  onClick={() => handleReject(row)}
                                  title='Mark as REJECT'
                                  disabled={remainLoading}
                                  style={{
                                    width: 35,
                                    height: 35,
                                    borderRadius: 10,
                                    border: '1px solid #ef444459',
                                    background: '#ffecec',
                                    color: '#ef4444',
                                    display: 'grid',
                                    placeItems: 'center',
                                    cursor: remainLoading ? 'not-allowed' : 'pointer',
                                    opacity: remainLoading ? 0.6 : 1,
                                    boxShadow: '2px 2px 4px 0px #00000018',
                                    transition: 'all .15s ease'
                                  }}
                                  onMouseEnter={e => {
                                    if (!remainLoading) e.currentTarget.style.transform = 'translateY(-2px)'
                                  }}
                                  onMouseLeave={e => (e.currentTarget.style.transform = 'none')}
                                >
                                  <i className='ri-close-line' style={{ fontSize: 22 }} />
                                </button>

                                <button
                                  type='button'
                                  title='View file'
                                  onClick={() => openFileInNewTab(row.itf_file_path)}
                                  style={{
                                    height: 35,
                                    padding: '0 16px',
                                    borderRadius: 10,
                                    border: '1px solid rgba(59,130,246,0.35)',
                                    background: '#eaf3ff',
                                    color: '#2563eb',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    cursor: 'pointer',
                                    fontWeight: 800,
                                    boxShadow: '2px 2px 4px 0px #00000018',
                                    transition: 'all .15s ease'
                                  }}
                                  onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
                                  onMouseLeave={e => (e.currentTarget.style.transform = 'none')}
                                >
                                  <i className='ri-eye-line' style={{ fontSize: 20 }} />
                                  View
                                </button>
                              </div>
                            )
                          })()}
                        </td>
                      </tr>
                    )
                  })}

                  {paged.length === 0 && (
                    <tr>
                      <td colSpan={8}>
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

      <Modal open={openRejectModal} onClose={handleCloseRejectModal} aria-labelledby='reject-modal-title'>
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '500px',
            bgcolor: '#ffffff',
            padding: '30px',
            borderRadius: '12px',
            boxShadow: '0px 10px 30px rgba(0, 0, 0, 0.1)',
            overflow: 'hidden'
          }}
        >
          <Typography
            id='reject-modal-title'
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1.5,
              fontWeight: 800,
              color: '#333',
              mb: '20px',
              fontSize: '24px'
            }}
          >
            <i className='ri-mail-close-fill' style={{ fontSize: '35px', color: '#0e3997' }} />
            Reject Reason
          </Typography>

          <TextField
            placeholder='Please provide a reason for rejection ( กรุณาระบุเหตุผลการ Reject )'
            multiline
            minRows={6}
            fullWidth
            value={rejectReason}
            onChange={e => setRejectReason(e.target.value)}
            sx={{
              marginBottom: '20px',
              '& .MuiOutlinedInput-root': { borderRadius: '8px' }
            }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'center', gap: '0px' }}>
            <Button variant='contained' color='primary' onClick={handleSaveRejectReason} sx={{ marginRight: 2 }}>
              Save
            </Button>
            <Button variant='outlined' color='secondary' onClick={handleCloseRejectModal}>
              Cancel
            </Button>
          </Box>
        </Box>
      </Modal>
    </Box>
  )
}

export default FormRemainTask
