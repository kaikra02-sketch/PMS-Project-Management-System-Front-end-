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
import Grid from '@mui/material/Grid'
import { FormControl, InputLabel, Select, MenuItem } from '@mui/material'

import * as XLSX from 'xlsx'

import { getUser } from '@/utils/session'
import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'
const user = getUser()

// ===== normalize list กัน API ส่งมาได้หลายรูปแบบ =====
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

// ================== Status Header (เหมือน Remain Task) ==================
const StatusHeaderPills = ({
  title = 'Status Approve',
  statusFilter = 'all',
  onChange = () => {},
  statusCounts = { all: 0, approved: 0, inprogress: 0, reject: 0 }
}) => {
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
          <span style={{ fontWeight: 600, fontSize: 19, color: '#484848e6' }}>{title}</span>
          <span style={{ marginTop: 4, fontWeight: 500, fontSize: 14, color: '#8b95a7' }}>
            แสดงสถานะของงาน ( Show job status )
          </span>
        </span>
      </span>

      <div className='flex items-center gap-3 flex-wrap' style={{ padding: '15px 15px 0' }}>
        {pill('all', 'ri-filter-3-line', 'All', '#e2e8f0')}
        {pill('approved', 'ri-mail-check-line', 'Approved', '#57ca0336')}
        {pill('inprogress', 'ri-time-line', 'In Progress', '#ffb40442')}
        {pill('reject', 'ri-mail-close-line', 'Reject', '#ff4c5138')}
      </div>
    </>
  )
}

// ================== Main Component ==================
const FormManageProject = () => {
  // ===== API =====
  const LIST_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProjectTracking/ListProjectItemDetails'
  const MODEL_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/SelectModel'
  const TRACKING_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProjectTracking/GetListProjectTracking'

  // ===== Model Filter =====
  const [modelOptions, setModelOptions] = useState([])
  const [modelLoading, setModelLoading] = useState(false)
  const [selectedModelId, setSelectedModelId] = useState('0')

  // ===== Table Data =====
  const [rowsData, setRowsData] = useState([])

  // ===== Filter/Search/Paging =====
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [modelSearch3, setModelSearch3] = useState('')

  // ===== helper: date time =====
  const formatDateTime = iso => {
    if (!iso) return '-'
    const d = new Date(iso)

    if (Number.isNaN(d.getTime())) return String(iso)

    return d.toLocaleString('th-TH', { hour12: false })
  }

  // ===== status approve mapping =====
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

  const statusProjectInfo = s => {
    const v = String(s || '').toLowerCase()

    if (v.includes('done') || v.includes('complete') || v.includes('closed')) {
      return { label: 'Completed', color: 'success' }
    }

    if (v.includes('reject') || v.includes('cancel')) {
      return { label: 'Reject', color: 'error' }
    }

    return { label: v ? v : 'In Progress', color: 'warning' }
  }

  // ===== fetch models =====
  useEffect(() => {
    const controller = new AbortController()

    const fetchModels = async () => {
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

        const mapped = list
          .map((m, idx) => ({
            id: String(m?.id ?? m?.mmm_id ?? m?.model_id ?? m?.modelId ?? idx),
            label: String(m?.mmm_model ?? m?.model_name ?? m?.mmm_name ?? m?.name ?? '-').trim(),
            customer: String(m?.mmm_customer_name ?? m?.customer_name ?? m?.cust_name ?? '-').trim()
          }))
          .filter(x => x.id && x.label)

        setModelOptions(mapped)
      } catch (e) {
        if (e?.name !== 'AbortError') console.error(e)
        setModelOptions([])
      } finally {
        setModelLoading(false)
      }
    }

    fetchModels()

    return () => controller.abort()
  }, [])

  // ===== fetch table =====
  const fetchTable = async signal => {
    try {
      const params = new URLSearchParams({ su_id: String(getUser()?.su_id ?? '') })

      // ✅ ไม่ส่ง mmm_id ไป backend แล้ว
      const res = await fetch(`${LIST_API}?${params.toString()}`, { signal })
      const text = await res.text()

      let json = null
      try {
        json = text ? JSON.parse(text) : null
      } catch {
        json = null
      }

      const list = normalizeList(json)

      const normalizeTrackingList = json2 =>
        Array.isArray(json2)
          ? json2
          : Array.isArray(json2?.data)
            ? json2.data
            : Array.isArray(json2?.rows)
              ? json2.rows
              : Array.isArray(json2?.result)
                ? json2.result
                : []

      const overallApproveFromTasks = tasks => {
        const arr = Array.isArray(tasks) ? tasks : []
        if (!arr.length) return '0'

        const isOk = s => {
          const v = String(s || '').toLowerCase()
          return v.includes('approve') || v.includes('approved') || v.includes('done') || v.includes('complete')
        }

        const allOk = arr.every(t => isOk(t?.status_approve))
        return allOk ? '2' : '0'
      }

      const fetchTrackingByIpId = async ip_id => {
        const su_id = getUser()?.su_id ?? getUser()?.id ?? getUser()?.employeeID
        if (!ip_id || !su_id) return []

        const q = new URLSearchParams({ ip_id: String(ip_id), su_id: String(su_id) })
        const r = await fetch(`${TRACKING_API}?${q.toString()}`, { signal })

        const t = await r.text()
        let j = null
        try {
          j = t ? JSON.parse(t) : null
        } catch {
          j = null
        }

        return normalizeTrackingList(j)
      }

      const mapped = list.map((item, idx) => ({
        id: String(item?.ip_id ?? item?.id ?? idx),
        __raw: item,

        projectCode: item?.ip_code ?? '',
        projectName: String(item?.ip_model ?? '').trim(),
        partNo: item?.ip_part_no ?? '',
        statusApprove: String(item?.approve_status ?? item?.status_approve ?? '').toLowerCase(),
        statusProject: item?.ip_status ?? '',
        updatedAt: item?.ip_created_at ?? item?.updated_at ?? '',
        avatarSrcUpdate: `https://intranet.tbkk.co.th/employee_photos/${item?.ip_created_by}.jpg`,
        fullName: `${item?.ip_updated_by_firstname ?? ''} ${item?.ip_updated_by_lastname ?? ''}`.trim()
      }))

      const CONCURRENCY = 8
      const rows = [...mapped]

      for (let i = 0; i < rows.length; i += CONCURRENCY) {
        const chunk = rows.slice(i, i + CONCURRENCY)

        const results = await Promise.all(
          chunk.map(async r => {
            try {
              const tasks = await fetchTrackingByIpId(r.id)
              const overall = overallApproveFromTasks(tasks)
              return { id: r.id, overall }
            } catch {
              return { id: r.id, overall: r.statusApprove || 'inprogress' }
            }
          })
        )

        for (const x of results) {
          const row = rows.find(rr => rr.id === x.id)
          if (row) row.statusApprove = x.overall
        }
      }

      setRowsData(rows)
    } catch (e) {
      if (e?.name !== 'AbortError') console.error(e)
      setRowsData([])
    }
  }

  // ✅ โหลดตารางครั้งเดียว
  useEffect(() => {
    const controller = new AbortController()
    fetchTable(controller.signal)
    return () => controller.abort()
  }, [])

  // ✅ หา model ที่เลือก
  const selectedModel = useMemo(() => {
    return modelOptions.find(m => String(m.id) === String(selectedModelId)) || null
  }, [modelOptions, selectedModelId])

  // ✅ filter datatable ตาม model ที่เลือก
  const modelFilteredRows = useMemo(() => {
    if (selectedModelId === '0') return rowsData

    const selectedLabel = String(selectedModel?.label || '')
      .trim()
      .toLowerCase()

    return rowsData.filter(
      r =>
        String(r.projectName || '')
          .trim()
          .toLowerCase() === selectedLabel
    )
  }, [rowsData, selectedModelId, selectedModel])

  // ===== counts for status header =====
  const statusCounts = useMemo(() => {
    const base = { all: 0, approved: 0, inprogress: 0, reject: 0 }

    for (const r of modelFilteredRows) {
      base.all += 1
      const k = statusApproveInfo(r.statusApprove).key
      base[k] += 1
    }

    return base
  }, [modelFilteredRows])

  // ===== filter/search =====
  const filtered = useMemo(() => {
    const q = String(search || '')
      .trim()
      .toLowerCase()

    return modelFilteredRows.filter(r => {
      const k = statusApproveInfo(r.statusApprove).key
      const okStatus = statusFilter === 'all' ? true : k === statusFilter

      if (!okStatus) return false
      if (!q) return true

      return (
        String(r.projectCode).toLowerCase().includes(q) ||
        String(r.projectName).toLowerCase().includes(q) ||
        String(r.partNo).toLowerCase().includes(q) ||
        String(r.fullName).toLowerCase().includes(q) ||
        String(r.statusProject).toLowerCase().includes(q) ||
        String(r.statusApprove).toLowerCase().includes(q)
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

  // ===== export =====
  const handleExport = () => {
    try {
      const header = [
        'No',
        'Project Code',
        'Project Model',
        'Part No',
        'Status Approve',
        'Status Project',
        'Last Updated'
      ]

      const rows = filtered.map((r, i) => [
        String(i + 1),
        `"${String(r.projectCode || '').replace(/"/g, '""')}"`,
        `"${String(r.projectName || '').replace(/"/g, '""')}"`,
        `"${String(r.partNo || '').replace(/"/g, '""')}"`,
        `"${statusApproveInfo(r.statusApprove).label}"`,
        `"${String(r.statusProject || '').replace(/"/g, '""')}"`,
        `"${String(formatDateTime(r.updatedAt)).replace(/"/g, '""')}"`
      ])

      const csv = [header.join(','), ...rows.map(x => x.join(','))].join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')

      a.href = url
      a.download = `listProjectTrackingDetail.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error(e)
      Swal.fire({ icon: 'error', title: 'Export failed', text: 'ไม่สามารถ Export ได้' })
    }
  }

  // ================== Job Modal / Upload / Viewer ==================
  const [openJobModal, setOpenJobModal] = useState(false)
  const [jobLoading, setJobLoading] = useState(false)
  const [jobRows, setJobRows] = useState([])
  const [jobIpId, setJobIpId] = useState(null)
  const [activeTab, setActiveTab] = useState('phase1')
  const normalizeList2 = normalizeList

  const tabFromMppId = mpp_id => {
    if (mpp_id === null || mpp_id === undefined) return 'ppap'
    const n = Number(mpp_id)

    if (n === 1) return 'phase1'
    if (n === 2) return 'phase2'
    if (n === 3) return 'phase3'
    if (n === 4) return 'phase4'
    if (n === 5) return 'phase5'

    return 'phase1'
  }

  const [uploadStateByKey, setUploadStateByKey] = useState({})

  const setUploadState = (key, patch) => {
    setUploadStateByKey(prev => {
      const base = prev[key] || { status: 'idle', fileName: '', msg: '', file: null }
      return {
        ...prev,
        [key]: { ...base, ...patch }
      }
    })
  }

  const clearUploadState = key => {
    setUploadStateByKey(prev => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const ALLOWED_EXT = ['xlsx', 'pdf']

  const isAllowedFile = file => {
    if (!file?.name) return false
    const ext = file.name.split('.').pop()?.toLowerCase()
    return ALLOWED_EXT.includes(ext)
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

  const [suId, setSuId] = useState(null)
  const [sdId, setSdId] = useState(null)

  const handleOpenJobForYou = async row => {
    const ip_id = row?.__raw?.ip_id ?? row?.id
    const su_id = getUser()?.su_id ?? ''

    setSuId(null)
    setSdId(null)

    if (!ip_id || !su_id) {
      Swal.fire({ icon: 'warning', title: 'Missing parameter', text: 'ไม่พบ ip_id หรือ su_id' })
      return
    }

    setJobIpId(ip_id)
    setOpenJobModal(true)
    setJobLoading(true)

    const controller = new AbortController()

    try {
      const params = new URLSearchParams({ ip_id: String(ip_id), su_id: String(su_id) })
      const res = await fetch(`${TRACKING_API}?${params.toString()}`, { signal: controller.signal })
      const json = await res.json()
      const list = normalizeList2(json)

      const mapped = list.map((it, idx) => ({
        key: `${it?.ipid_id ?? it?.ipidId ?? it?.ipidID ?? idx}`,
        __raw: it,
        mpp_id: it?.mpp_id ?? null,
        item_name: it?.item_name ?? '',
        item_type: it?.item_type ?? '',
        ipid_id: it?.ipid_id ?? '',
        department: it?.department ?? '',
        start_date: it?.start_date ?? '',
        end_date: it?.end_date ?? '',
        status_approve: it?.status_approve ?? 'waiting',
        itf_file_name: it?.itf_file_name ?? '',
        itf_file_path: it?.itf_file_path ?? '',
        reject_reason:
          it?.reject_reason ?? it?.reason_reject ?? it?.reason ?? it?.remark ?? it?.comment ?? it?.ia_note ?? ''
      }))

      setJobRows(mapped)

      setUploadStateByKey(prev => {
        const next = { ...prev }
        for (const r of mapped) {
          const apiFile = String(r?.itf_file_name || '').trim()
          if (!apiFile && r.status_approve === '0') {
            next[r.key] = { status: 'idle', fileName: '', msg: '' }
          } else if (apiFile) {
            next[r.key] = { status: 'done', fileName: apiFile, msg: '' }
          }
        }
        return next
      })

      const order = ['phase1', 'phase2', 'phase3', 'phase4', 'phase5', 'ppap']
      const exists = new Set(mapped.map(r => tabFromMppId(r?.mpp_id)))
      const firstTab = order.find(t => exists.has(t)) || 'phase1'

      setActiveTab(firstTab)
    } catch (e) {
      if (e?.name !== 'AbortError') {
        console.error(e)
        Swal.fire({ icon: 'error', title: 'Load failed', text: 'ดึงข้อมูล Job For you ไม่สำเร็จ' })
      }
    } finally {
      setJobLoading(false)
    }

    return () => controller.abort()
  }

  const refetchJobRows = async (ipIdParam, opts = { keepActiveTab: true }) => {
    const ip_id = ipIdParam ?? jobIpId
    const su_id = getUser()?.su_id ?? user?.id ?? user?.employeeID

    if (!ip_id || !su_id) return

    setJobLoading(true)

    try {
      const params = new URLSearchParams({ ip_id: String(ip_id), su_id: String(su_id) })
      const res = await fetch(`${TRACKING_API}?${params.toString()}`)
      const json = await res.json()
      const list = normalizeList2(json)

      const mapped = list.map((it, idx) => ({
        key: `${it?.ipid_id ?? it?.ipidId ?? it?.ipidID ?? `${it?.mpp_id ?? 'null'}-${idx}`}`,
        __raw: it,
        mpp_id: it?.mpp_id ?? null,
        item_name: it?.item_name ?? '',
        item_type: it?.item_type ?? '',
        ipid_id: it?.ipid_id ?? '',
        department: it?.department ?? '',
        start_date: it?.start_date ?? '',
        end_date: it?.end_date ?? '',
        status_approve: it?.status_approve ?? 'waiting',
        itf_file_name: it?.itf_file_name ?? '',
        itf_file_path: it?.itf_file_path ?? ''
      }))

      setJobRows(mapped)

      const order = ['phase1', 'phase2', 'phase3', 'phase4', 'phase5', 'ppap']
      const exists = new Set(mapped.map(r => tabFromMppId(r?.mpp_id)))

      if (!(opts?.keepActiveTab && exists.has(activeTab))) {
        const firstTab = order.find(t => exists.has(t)) || 'phase1'
        setActiveTab(firstTab)
      }

      setUploadStateByKey(prev => {
        const next = { ...prev }

        for (const r of mapped) {
          const apiFile = String(r?.itf_file_name || '').trim()
          if (apiFile) next[r.key] = { status: 'done', fileName: apiFile, msg: '' }
        }

        return next
      })
    } catch (e) {
      console.error(e)
      Swal.fire({ icon: 'error', title: 'Load failed', text: 'ดึงข้อมูล Job For you ไม่สำเร็จ' })
    } finally {
      setJobLoading(false)
    }
  }

  const handleCloseJobModal = () => {
    setOpenJobModal(false)
    setJobRows([])
    setJobIpId(null)
    setActiveTab('phase1')
  }

  const fmtDMY2 = d => {
    if (!d) return '-'
    const x = new Date(d)

    if (Number.isNaN(x.getTime())) return String(d)

    return x.toLocaleDateString('th-TH')
  }

  const statusApproveInfoo = s => {
    const v = String(s || '').toLowerCase()

    if (v == '0') return { key: 'no_file', label: 'No File', color: 'default', bg: '#e0e0e0', bd: '#ababab' }
    if (v == '1')
      return {
        key: 'waiting_leader',
        label: 'Waiting Leader Approve',
        color: '#f9b007',
        bg: '#fff3de',
        bd: '#ffd48d'
      }
    if (v == '2')
      return { key: 'waiting_pj', label: 'Waiting PJ Approve', color: '#f9b007', bg: '#fff3de', bd: '#ffd48d' }
    if (v == '3')
      return { key: 'leader_reject', label: 'Leader Reject', color: '#ff4c51', bg: '#fde0df', bd: '#ffc0c0' }
    if (v == '4') return { key: 'pj_reject', label: 'PJ Reject', color: '#ff4c51', bg: '#fde0df', bd: '#ffc0c0' }
    if (v == '5') return { key: 'complete', label: 'PJ Approve', color: '#13b981', bg: '#ecf8f3', bd: '#bae8d3' }
    if (v == '6')
      return { key: 'complete', label: 'Leader Approve', color: '#614cffff', bg: '#dfe1fdff', bd: '#c0cfffff' }
    if (v == '7')
      return { key: 'complete', label: 'In use by another user', color: '#13b981', bg: '#ecf8f3', bd: '#bae8d3' }
    if (v == '8') return { key: 'complete', label: 'PJ Approve', color: '#13b981', bg: '#ecf8f3', bd: '#bae8d3' }
    if (v == '9') return { key: 'delay', label: 'Delay', color: '#ff4c51', bg: '#fde0df', bd: '#ffc0c0' }
    return { key: 'unknown', label: '-', color: '#64748b', bg: '#f1f5f9', bd: '#cbd5e1' }
  }

  const uploadFileForRow = async (rowItem, file) => {
    const rowKey = rowItem.key

    if (!isAllowedFile(file)) {
      await Swal.fire({
        icon: 'warning',
        title: 'ประเภทไฟล์ไม่ถูกต้อง',
        text: 'อนุญาตเฉพาะไฟล์ .xlsx และ .pdf เท่านั้น'
      })
      return
    }

    const confirm = await Swal.fire({
      icon: 'question',
      title: 'ยืนยันการอัปโหลด',
      html: `คุณต้องการอัปโหลดไฟล์นี้หรือไม่?<br/><b>${file.name}</b>`,
      showCancelButton: true,
      confirmButtonText: 'Yes, upload it',
      cancelButtonText: 'Cancel',
      backdrop: 'rgba(15, 23, 42, 0.35)',
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle?.()
    })

    if (!confirm.isConfirmed) {
      clearUploadState(rowKey)
      return
    }

    setUploadState(rowKey, {
      status: 'uploading',
      fileName: file.name,
      file,
      msg: ''
    })

    try {
      await new Promise(resolve => setTimeout(resolve, 200))

      setUploadState(rowKey, {
        status: 'done',
        fileName: file.name,
        file,
        msg: 'Uploaded'
      })

      await Swal.fire({
        icon: 'success',
        title: 'อัปโหลดสำเร็จ',
        text: 'อัปโหลดไฟล์เรียบร้อยแล้ว',
        timer: 600,
        showConfirmButton: false,
        backdrop: 'rgba(15, 23, 42, 0.35)',
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle?.()
      })
    } catch (err) {
      console.error('Upload failed:', err)

      setUploadState(rowKey, {
        status: 'error',
        fileName: file.name,
        file: null,
        msg: err?.message || 'Upload failed'
      })

      await Swal.fire({
        icon: 'error',
        title: 'อัปโหลดไม่สำเร็จ',
        text: 'ไม่สามารถอัปโหลดไฟล์ได้ กรุณาลองใหม่อีกครั้ง'
      })
    }
  }

  const UploadActionCell = ({ rowItem, state, onPickFile, onClear, onView, onViewReason }) => {
    const st = state?.status || 'idle'

    const apiStatus = String(rowItem?.status_approve || '')
      .toLowerCase()
      .trim()

    const isRejectStatus = apiStatus.includes('3') || apiStatus.includes('4') || apiStatus.includes('reject')

    const fileName = state?.fileName || rowItem?.itf_file_name || ''
    const hasFile = !!String(fileName).trim()

    const canViewStatus =
      apiStatus.includes('waiting') ||
      apiStatus.includes('approve') ||
      apiStatus.includes('done') ||
      apiStatus.includes('complete') ||
      apiStatus.includes('1') ||
      apiStatus.includes('2') ||
      apiStatus.includes('3') ||
      apiStatus.includes('4') ||
      apiStatus.includes('5') ||
      apiStatus.includes('6') ||
      apiStatus.includes('7') ||
      apiStatus.includes('8') ||
      apiStatus.includes('9') ||
      apiStatus.includes('0')

    const canView = hasFile && canViewStatus

    const submittedStatus =
      apiStatus.includes('waiting') ||
      apiStatus.includes('approve') ||
      apiStatus.includes('done') ||
      apiStatus.includes('1') ||
      apiStatus.includes('2') ||
      apiStatus.includes('5') ||
      apiStatus.includes('6') ||
      apiStatus.includes('7') ||
      apiStatus.includes('8') ||
      apiStatus.includes('complete')

    const disableUpload = st === 'uploading' || (submittedStatus && !isRejectStatus)

    const hasReuploaded = st === 'done' && (state?.file instanceof File || state?.file instanceof Blob)

    const shouldShowCheckIcon = st === 'done' && (!isRejectStatus || hasReuploaded)

    return (
      <div className='up-cell'>
        <button
          type='button'
          className={`up-btnHQ ${st === 'uploading' ? 'is-busy' : ''} ${shouldShowCheckIcon ? 'is-done' : ''} ${
            st === 'error' ? 'is-error' : ''
          }`}
          onClick={onPickFile}
          disabled={disableUpload}
          title={isRejectStatus ? 'Reject: Upload again allowed' : 'Upload (.xlsx/.pdf)'}
        >
          {st === 'uploading' ? (
            <span className='up-spinnerHQ' />
          ) : shouldShowCheckIcon ? (
            <i className='ri-check-line up-icHQ' />
          ) : st === 'error' ? (
            <i className='ri-close-line up-icHQ' />
          ) : (
            <i className='ri-upload-cloud-2-line up-icHQ' />
          )}
        </button>

        <div className='up-meta'>
          <div className={`up-filename ${hasFile ? 'ok' : ''}`} title={fileName || ''}>
            <i className='ri-attachment-2 up-attachHQ' />
            <span className='up-filename-text'>{fileName || '.xlsx / .pdf only'}</span>
          </div>

          <div className='up-actions'>
            {canView && (
              <button type='button' className='up-viewHQ' onClick={onView} title='View file'>
                <i className='ri-eye-line' />
                View
              </button>
            )}

            {isRejectStatus && (
              <button type='button' className='up-viewHQ' onClick={onViewReason} title='View reason reject'>
                <i className='ri-information-line' />
                View Reason
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const tabSummary = useMemo(() => {
    const base = {
      phase1: { key: 'phase1', label: 'Phase 1', total: 0, pending: 0, reject: 0, count: 0, bell: false },
      phase2: { key: 'phase2', label: 'Phase 2', total: 0, pending: 0, reject: 0, count: 0, bell: false },
      phase3: { key: 'phase3', label: 'Phase 3', total: 0, pending: 0, reject: 0, count: 0, bell: false },
      phase4: { key: 'phase4', label: 'Phase 4', total: 0, pending: 0, reject: 0, count: 0, bell: false },
      phase5: { key: 'phase5', label: 'Phase 5', total: 0, pending: 0, reject: 0, count: 0, bell: false },
      ppap: { key: 'ppap', label: 'PPAP', total: 0, pending: 0, reject: 0, count: 0, bell: false }
    }

    const isDone = r => {
      const st = String(r?.status_approve || '').toLowerCase()
      return st.includes('done') || st.includes('approved') || st.includes('complete')
    }

    const isReject = r => {
      const st = String(r?.status_approve || '').toLowerCase()
      return st === '3' || st === '4'
    }

    const isLocalDone = r => uploadStateByKey?.[r.key]?.status === 'done'

    for (const r of jobRows) {
      const tab = tabFromMppId(r?.mpp_id)
      if (!base[tab]) continue

      base[tab].total += 1

      const done = isDone(r) || isLocalDone(r)

      if (!done) {
        base[tab].pending += 1
      }

      if (isReject(r)) {
        base[tab].reject += 1
      }
    }

    for (const k of Object.keys(base)) {
      base[k].count = base[k].pending + base[k].reject
      base[k].bell = base[k].count > 0
    }

    const order = ['phase1', 'phase2', 'phase3', 'phase4', 'phase5', 'ppap']
    return order.map(k => base[k]).filter(t => t.total > 0)
  }, [jobRows, uploadStateByKey])

  useEffect(() => {
    if (!openJobModal) return
    if (!tabSummary.length) return
    const stillExists = tabSummary.some(t => t.key === activeTab)

    if (!stillExists) setActiveTab(tabSummary[0].key)
  }, [openJobModal, tabSummary, activeTab])

  const jobFilteredByTab = useMemo(
    () => jobRows.filter(r => tabFromMppId(r?.mpp_id) === activeTab),
    [jobRows, activeTab]
  )

  const FILE_BASE_URL = 'http://192.168.161.79/apiTrackingSystem/'

  const joinUrl = (base, path) => {
    if (!path) return ''
    const cleanBase = String(base).replace(/\/+$/, '')
    const cleanPath = String(path).replace(/^\/+/, '')

    return `${cleanBase}/${cleanPath}`
  }

  const getExt = nameOrPath => {
    const s = String(nameOrPath || '')
    const parts = s.split('.')

    return (parts.length > 1 ? parts.pop() : '').toLowerCase()
  }

  const [openViewer, setOpenViewer] = useState(false)
  const [viewerUrl, setViewerUrl] = useState('')
  const [viewerName, setViewerName] = useState('')
  const [viewerExt, setViewerExt] = useState('')
  const [viewerLoading, setViewerLoading] = useState(false)
  const [sheetNames, setSheetNames] = useState([])
  const [activeSheet, setActiveSheet] = useState('')
  const [sheetTable, setSheetTable] = useState([])
  const [viewerFileObj, setViewerFileObj] = useState(null)

  const handleOpenViewer = async ({ fileName, filePath, fileObj = null }) => {
    const isLocalFile = fileObj instanceof File || fileObj instanceof Blob
    const ext = getExt(fileName || filePath)

    let url = ''
    if (isLocalFile) {
      url = URL.createObjectURL(fileObj)
    } else {
      url = joinUrl(FILE_BASE_URL, filePath || '')
    }

    if (!url) {
      Swal.fire({ icon: 'warning', title: 'No file', text: 'ไม่พบ path ของไฟล์' })
      return
    }

    setViewerUrl(url)
    setViewerName(fileName || filePath || 'file')
    setViewerExt(ext)
    setViewerFileObj(isLocalFile ? fileObj : null)
    setOpenViewer(true)

    if (ext === 'pdf') return

    if (ext === 'xlsx') {
      setViewerLoading(true)

      try {
        let buf

        if (isLocalFile) {
          buf = await fileObj.arrayBuffer()
        } else {
          const res = await fetch(url)
          if (!res.ok) throw new Error(`Fetch file failed: HTTP ${res.status}`)
          buf = await res.arrayBuffer()
        }

        const wb = XLSX.read(buf, { type: 'array' })
        const names = wb.SheetNames || []

        setSheetNames(names)

        const first = names[0] || ''
        setActiveSheet(first)

        if (first) {
          const ws = wb.Sheets[first]
          const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false })
          setSheetTable(Array.isArray(aoa) ? aoa : [])
        } else {
          setSheetTable([])
        }
      } catch (e) {
        console.error(e)
        Swal.fire({
          icon: 'error',
          title: 'View failed',
          text: e?.message || 'ไม่สามารถเปิดไฟล์ได้'
        })
      } finally {
        setViewerLoading(false)
      }
    }
  }

  const handleChangeSheet = async sheetName => {
    if (!sheetName) return

    setActiveSheet(sheetName)
    setViewerLoading(true)

    try {
      let buf

      if (viewerFileObj instanceof File || viewerFileObj instanceof Blob) {
        buf = await viewerFileObj.arrayBuffer()
      } else {
        if (!viewerUrl) return
        const res = await fetch(viewerUrl)
        if (!res.ok) throw new Error(`Fetch file failed: HTTP ${res.status}`)
        buf = await res.arrayBuffer()
      }

      const wb = XLSX.read(buf, { type: 'array' })
      const ws = wb.Sheets[sheetName]
      const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false })

      setSheetTable(Array.isArray(aoa) ? aoa : [])
    } catch (e) {
      console.error(e)
      Swal.fire({
        icon: 'error',
        title: 'Change sheet failed',
        text: e?.message || 'เปลี่ยนชีทไม่สำเร็จ'
      })
    } finally {
      setViewerLoading(false)
    }
  }

  const handleCloseViewer = () => {
    if (viewerUrl && viewerUrl.startsWith('blob:')) {
      URL.revokeObjectURL(viewerUrl)
    }

    setOpenViewer(false)
    setViewerUrl('')
    setViewerName('')
    setViewerExt('')
    setViewerFileObj(null)
    setSheetNames([])
    setActiveSheet('')
    setSheetTable([])
    setViewerLoading(false)
  }

  const truncate = (text = '', max = 25) => {
    const s = String(text)
    return s.length > max ? s.slice(0, max) + '…' : s
  }

  const handleSubmit = async () => {
    const confirm = await Swal.fire({
      icon: 'question',
      title: 'ยืนยันการส่ง',
      text: 'คุณต้องการบันทึกข้อมูลและส่งอีเมลไปยังหัวหน้าของคุณ เพื่อการตรวจสอบหรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'ใช่, บันทึกและส่ง',
      cancelButtonText: 'ยกเลิก',
      backdrop: 'rgba(15, 23, 42, 0.35)',
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => injectSwalStyle?.()
    })
    if (!confirm.isConfirmed) return

    const ip_id = jobIpId
    const su_id = user?.employeeID

    if (!ip_id || !su_id) {
      Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบ', text: 'ไม่พบ ip_id หรือ su_id' })
      return
    }

    const rowsInModal = jobRows || []

    const canSubmitStatus = status => {
      const s = String(status ?? '')
        .trim()
        .toLowerCase()
      return ['0', '3', '4', '9'].includes(s)
    }

    const targetRows = rowsInModal.filter(r => canSubmitStatus(r?.status_approve))

    if (targetRows.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่มีรายการที่ต้องส่ง',
        text: 'ไม่พบรายการสถานะ No File / Reject / Delay'
      })
      return
    }

    const picked = targetRows
      .map(row => {
        const key = row.key
        const fileState = uploadStateByKey?.[key]
        const fileObj = fileState?.file

        const status = String(row?.status_approve ?? '')
          .trim()
          .toLowerCase()

        const isRejectStatus = ['3', '4'].includes(status)
        const isNoFileOrDelay = ['0', '9'].includes(status)

        const hasNewBinary = fileState?.status === 'done' && (fileObj instanceof File || fileObj instanceof Blob)

        const existingFileName = String(fileState?.fileName || row?.itf_file_name || '').trim()
        const existingFilePath = String(row?.itf_file_path || '').trim()
        const hasExistingFile = !!existingFileName

        if (isRejectStatus && !hasNewBinary) return null
        if (isNoFileOrDelay && !hasNewBinary && !hasExistingFile) return null

        const fileName = hasNewBinary ? fileObj?.name || fileState?.fileName || existingFileName : existingFileName
        const filePath = hasNewBinary ? '' : existingFilePath || (fileName ? `uploads/apqpppap/${fileName}` : '')

        return {
          payload: {
            ip_id,
            itf_created_by: String(su_id),
            ipid_id: row.ipid_id,
            itf_type: row.item_type || row.itf_type || 'apqp',
            itf_file_name: fileName,
            itf_file_path: filePath
          },
          file: hasNewBinary ? fileObj : null,
          fileName
        }
      })
      .filter(Boolean)

    if (picked.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่มีไฟล์แนบที่พร้อมส่ง',
        text: 'กรณี Leader Reject / PJ Reject ต้องอัปโหลดไฟล์ใหม่ก่อนส่ง'
      })
      return
    }

    const missingCount = targetRows.length - picked.length
    if (missingCount > 0) {
      const warn = await Swal.fire({
        icon: 'warning',
        title: 'มีบางรายการยังไม่มีไฟล์แนบ',
        text: `มี ${missingCount} รายการที่สถานะเป็น No File / Reject / Delay แต่ยังไม่มีไฟล์แนบ ต้องการส่งเฉพาะรายการที่มีไฟล์หรือไม่?`,
        showCancelButton: true,
        confirmButtonText: 'ส่งเฉพาะที่มีไฟล์',
        cancelButtonText: 'ยกเลิก',
        backdrop: 'rgba(15, 23, 42, 0.35)',
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle?.()
      })
      if (!warn.isConfirmed) return
    }

    try {
      const fd = new FormData()

      const payloadArray = picked.map(p => p.payload)
      fd.append('payload', JSON.stringify(payloadArray))

      let fileIndex = 0
      picked.forEach(p => {
        if (p.file instanceof File || p.file instanceof Blob) {
          fd.append(`file${fileIndex}`, p.file, p.fileName || `upload_${fileIndex}`)
          fileIndex += 1
        }
      })

      // console.log('[payloadArray]', payloadArray)
      for (const [k, v] of fd.entries()) {
        // console.log('[FD]', k, v instanceof File ? `File(${v.name}, ${v.size} bytes)` : v)
      }

      const res = await fetch(
        'http://192.168.161.79:5010/apiTrackingSystem/manageProjectTracking/InsertProjectTracking',
        { method: 'POST', body: fd }
      )

      const text = await res.text()
      let json = null
      try {
        json = text ? JSON.parse(text) : null
      } catch {}

      if (!res.ok) throw new Error(json?.message || json?.error || text || `HTTP ${res.status}`)

      const ok = json?.success ?? json?.ok ?? true
      if (!ok) throw new Error(json?.message || json?.error || 'Insert failed')

      await Swal.fire({
        icon: 'success',
        title: 'บันทึกสำเร็จและส่งอีเมลแล้ว',
        text: 'ข้อมูลได้ถูกบันทึกและส่งอีเมลไปยังหัวหน้าของคุณ เพื่อการตรวจสอบแล้ว',
        timer: 1200,
        showConfirmButton: false,
        backdrop: 'rgba(15, 23, 42, 0.35)',
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => injectSwalStyle?.()
      })

      await refetchJobRows(jobIpId, { keepActiveTab: true })
    } catch (error) {
      console.error('Error in handleSubmit:', error)
      Swal.fire({
        icon: 'error',
        title: 'ไม่สามารถส่งข้อมูลได้',
        text: error?.message || 'มีข้อผิดพลาดในการส่งข้อมูล'
      })
    }
  }

  const [openRejectReason, setOpenRejectReason] = useState(false)
  const [rejectReasonText, setRejectReasonText] = useState('')
  const [rejectReasonTitle, setRejectReasonTitle] = useState('')

  const handleOpenRejectReason = row => {
    const text = String(row?.reject_reason || row?.__raw?.reject_reason || '').trim()
    setRejectReasonTitle(row?.item_name || 'Reject Reason')
    setRejectReasonText(text || '-')
    setOpenRejectReason(true)
  }

  const handleCloseRejectReason = () => {
    setOpenRejectReason(false)
    setRejectReasonText('')
    setRejectReasonTitle('')
  }

  return (
    <>
      <style>{`
        .mui-14d6ur4-MuiChip-root{ padding: 16px 10px !important; }
        .mui-z78e41-MuiChip-root{ padding: 16px 10px !important; }
      `}</style>

      <Box sx={{ position: 'relative' }}>
        <Box sx={{ mb: 4 }}>
          <Typography variant='h3' fontWeight={800}>
            Project Tracking
          </Typography>
          <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mt: 1.5 }}>
            <i className='ri-checkbox-multiple-line text-[26px] text-primary' />
            <Breadcrumbs separator='›' aria-label='breadcrumb'>
              <Link href='' className='no-underline'>
                <Typography variant='h5' component='span' color='primary' fontWeight={600}>
                  Manage
                </Typography>
              </Link>
              <Typography variant='h5' component='span' color='text.primary'>
                Project Tracking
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
                      onExited: () => setModelSearch3('')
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
                          value={modelSearch3}
                          onChange={e => setModelSearch3(e.target.value)}
                          onMouseDown={e => e.stopPropagation()}
                          onClick={e => e.stopPropagation()}
                          onKeyDown={e => e.stopPropagation()}
                        />
                      </MenuItem>
                    )}

                    <MenuItem value='0'>Select All Model</MenuItem>

                    {modelOptions
                      .filter(m => {
                        const q = (modelSearch3 || '').trim().toLowerCase()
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

          <StatusHeaderPills
            title='Status Project'
            statusFilter={statusFilter}
            onChange={handleClickStatus}
            statusCounts={statusCounts}
          />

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
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button variant='outlined' color='secondary' onClick={handleExport}>
                <i className='ri-upload-2-line text-[20px] me-2'></i> Export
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
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Project Code</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Project Model</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Part No.</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Status Project</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Status Approve</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Last Updated</th>
                  <th style={{ fontWeight: '700', textAlign: 'center' }}>Action</th>
                </tr>
              </thead>

              <tbody>
                {paged.map((row, index) => {
                  const stApprove = statusApproveInfo(row.statusApprove)
                  const stProject = statusProjectInfo(row.statusProject)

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

                          <Typography
                            style={{
                              fontWeight: 700,
                              fontSize: 14,
                              letterSpacing: 0.6,
                              color: '#1e3a8a'
                            }}
                          >
                            {row.projectCode}
                          </Typography>
                        </div>
                      </td>

                      <td className='!plb-1' style={{ textAlign: 'center' }}>
                        <div className='inline-flex items-center justify-center gap-2 px-4 py-1 rounded-full bg-[#E8F4FF]'>
                          <Typography className='text-[#2B7CD3] font-medium'>{row.projectName || '-'}</Typography>
                        </div>
                      </td>

                      <td className='!plb-1' style={{ textAlign: 'center' }}>
                        <Typography variant='body2'>{row.partNo || '-'}</Typography>
                      </td>

                      <td className='!plb-1' style={{ textAlign: 'center' }}>
                        <Chip
                          className='capitalize'
                          variant='tonal'
                          color={stProject.color}
                          label={stProject.label}
                          size='small'
                          style={{ height: '32px', fontWeight: '700' }}
                        />
                      </td>

                      <td className='!plb-1' style={{ textAlign: 'center' }}>
                        <Chip
                          className='capitalize'
                          variant='tonal'
                          color={stApprove.color}
                          label={stApprove.label}
                          size='small'
                          style={{ height: '32px', fontWeight: '700' }}
                        />
                      </td>

                      <td className='!plb-1' style={{ textAlign: 'center' }}>
                        <div className='flex items-center justify-center gap-3'>
                          <CustomAvatar src={row.avatarSrcUpdate} size={34} />
                          <div className='flex flex-col' style={{ textAlign: 'left' }}>
                            <Typography color='text.primary' className='font-medium'>
                              {row.fullName || '-'}
                            </Typography>
                            <Typography variant='body2' color='text.secondary'>
                              {formatDateTime(row.updatedAt)}
                            </Typography>
                          </div>
                        </div>
                      </td>

                      <td className='!pb-1' style={{ textAlign: 'center' }}>
                        <div className='flex items-center gap-4' style={{ justifyContent: 'center' }}>
                          <style>{`
                            .setting-btn{ position: relative; background: transparent; cursor: pointer; }
                            .setting-btn i{ transition: color 0.25s ease, transform 0.25s ease; }
                            .setting-btn:hover .setting-ic{ color: #1c9ff7ff !important; }
                            @keyframes bellShake{ 0%{transform: rotate(0deg);}25%{transform: rotate(10deg);}50%{transform: rotate(-10deg);}75%{transform: rotate(6deg);}100%{transform: rotate(0deg);} }
                            .bell-notify{ position:absolute; top:-4px; right:-5px; font-size:14px; color:#ff3d00; animation: bellShake 1.5s infinite; transform-origin: top center; }
                          `}</style>

                          <button
                            type='button'
                            className='text-textSecondary setting-btn'
                            title='Change & Upload Files'
                            onClick={() => handleOpenJobForYou(row)}
                          >
                            <i className='ri-settings-5-fill text-[24px] text-primary setting-ic' />
                            <i className='ri-notification-3-fill bell-notify' />
                          </button>
                        </div>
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

      <>
        <style>{`
          .mui-1iysvul {
            width: 45px;
            height: 45px;
            border-radius: 12px;
            display: grid;
            place-items: center;
            background: #012046;
            box-shadow: 0 10px 22px rgb(0 8 41 / 20%);
            border: 1px solid rgba(29, 78, 216, 0.18);
          }
          .up-viewHQ{
            margin-top: -6px;
            height: 23px;
            padding: 0 5px;
            border-radius: 6px;
            border: 1px solid rgb(23 130 225 / 25%);
            background: #4f66d0;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            font-weight: 700;
            font-size: 11px;
            color: #fbfbfb;
            box-shadow: 0 12px 22px rgba(2, 6, 23, 0.08);
            transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
          }
          .up-viewHQ i{ font-size: 12px; }
          .up-viewHQ:hover{
            transform: translateY(-1px);
            box-shadow: 0 18px 30px rgba(2,6,23,0.12);
            border-color: rgba(29,78,216,0.25);
          }
          .up-viewHQ:disabled{
            opacity: 0.45;
            cursor: not-allowed;
            transform: none;
            box-shadow: none;
          }

          .up-cell{
            display: flex;
            align-items: center;
            justify-content: left;
            gap: 10px;
          }

          .up-meta{
            display:flex;
            flex-direction:column;
            align-items:flex-start;
            gap:2px;
          }

          .up-btnHQ{
            width: 40px;
            height: 40px;
            border-radius: 10px;
            border: 1px solid rgb(0 0 0 / 8%);
            background: rgb(67 83 127 / 15%);
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            display: grid;
            place-items: center;
            cursor: pointer;
            box-shadow: 0 18px 34px rgba(2, 6, 23, 0.12), inset 0 0 0 1px rgb(255 255 255 / 26%);
            transition: transform .22s ease, box-shadow .22s ease, border-color .22s ease;
          }

          .up-btnHQ:hover{
            transform: translateY(-2px) scale(1.02);
            box-shadow: 0 26px 52px rgba(2,6,23,0.16);
            border-color: rgba(29,78,216,0.22);
          }

          .up-btnHQ:active{ transform: translateY(0px) scale(1); }

          .up-btnHQ:disabled{
            cursor:not-allowed;
            opacity: 0.85;
            transform:none;
          }

          .up-icHQ{
            font-size: 23px;
            color: #464646;
          }

          .up-btnHQ.is-done{
            border-color: rgba(16,185,129,0.28);
            box-shadow: 0 26px 52px rgba(16,185,129,0.16);
            background: #21d68b;
          }

          .up-btnHQ.is-done .up-icHQ{ color:#ffffff; }

          .up-btnHQ.is-error{
            border-color: rgba(239,68,68,0.28);
            box-shadow: 0 26px 52px rgba(239,68,68,0.14);
            background: #f7d9d8;
          }
          .up-btnHQ.is-error .up-icHQ{ color:#ef4444; }

          .up-spinnerHQ{
            width:24px;
            height:24px;
            border-radius:999px;
            border:3px solid rgba(15,23,42,0.12);
            border-top-color: rgba(29,78,216,0.9);
            animation: upSpinHQ 0.85s linear infinite;
          }
          @keyframes upSpinHQ{ to{ transform: rotate(360deg);} }

          .up-filename{
            display:flex;
            align-items:center;
            gap:0px;
            color:#334155;
          }

          .up-attachHQ{
            font-size: 16px;
            color: #244bb3;
            line-height: 1;
          }

          .up-filename-text{
            margin-top: -2px;
            font-size: 13px;
            color: #244bb3;
            font-weight: 700;
            line-height: 1.1;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .up-actions{
            display:flex;
            align-items:center;
            gap:5px;
            margin-top:6px;
          }

          .up-tag{
            display:inline-flex;
            align-items:center;
            justify-content:center;
            height:23px;
            padding:0 14px;
            border-radius:5px;
            font-weight:700;
            font-size:11px;
            background:#eef2ff;
            color:#3730a3;
          }

          .up-tag.ok{
            background: #e6f7ef;
            color: #13b981;
            border: 1px solid #bae8d3;
          }

          .up-tag.err{
            background:#ffecec;
            color:#b42318;
          }

          .up-msg{
            font-size:12px;
            font-weight:800;
            max-width: 360px;
          }
          .up-msg.err{ color:#dc2626; }

          .up-clearHQ{
            height: 23px;
            padding: 0 6px;
            border-radius: 5px;
            border: 1px solid rgba(15, 23, 42, 0.08);
            background: #00000013;
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            display: inline-flex;
            align-items: center;
            gap: 8px;
            font-weight: 950;
            font-size: 10px;
            color: #334155;
            box-shadow: 0 12px 22px rgba(2, 6, 23, 0.08);
            transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
          }

          .up-clearHQ:hover{
            transform: translateY(-1px);
            box-shadow: 0 18px 30px rgba(2,6,23,0.12);
            border-color: rgba(15,23,42,0.16);
          }

          .up-clearHQ:disabled{
            opacity: 0.45;
            cursor:not-allowed;
            transform:none;
            box-shadow:none;
          }

          .up-trashHQ{
            font-size:12px;
            opacity:0.85;
          }

          .job-modal { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial; }
          .job-header{
            display:flex; align-items:center; justify-content:space-between;
            padding:18px 20px;
            border-bottom: 1px solid rgba(15,23,42,0.08);
          }
          .job-header-left{ display:flex; align-items:center; gap:14px; }
          .job-badge{
            width: 56px;
            height: 56px;
            border-radius: 14px;
            display: grid;
            place-items: center;
            background: linear-gradient(180deg, #012046, #012046);
            border: 1px solid rgba(99, 102, 241, 0.18);
            box-shadow: 0 10px 22px rgb(0 8 41 / 20%);
          }
          .job-badge i{ font-size:27px; color:#ffffffe0; }
          .job-title{ font-size:28px; font-weight:800; color: #303030ff; letter-spacing:-0.3px; }
          .job-subtitle{ margin-top:0px; font-size:14px; color:#303030ff; font-weight:700; }
          .job-subtitle span{ color: #444444ff; font-weight:700; }

          .job-header-right{ display:flex; align-items:center; gap:10px; }
          .job-pill{
            display:inline-flex; align-items:center; gap:8px;
            height:34px; padding:0 12px; border-radius:999px;
            background:#f8fafc; border:1px solid rgba(15,23,42,0.08);
            color:#334155; font-weight:800; font-size:13px;
          }
          .job-pill i{ font-size:16px; opacity:0.75; }
          .job-close-x{
            width:38px; height:38px; border-radius:12px;
            border:1px solid rgba(15,23,42,0.10);
            background:#ffffff;
            display:grid; place-items:center;
            cursor:pointer;
            transition: transform .18s ease, box-shadow .18s ease;
          }
          .job-close-x i{ font-size:18px; color:#334155; }
          .job-close-x:hover{ transform: translateY(-1px); box-shadow:0 12px 26px rgba(2,6,23,0.12); }

          .job-body{ display:flex; height: calc(100% - 78px); }
          .job-sidemenu{
            width: 270px;
            border-right: 1px solid rgba(15,23,42,0.08);
            background: linear-gradient(180deg, #ffffff, #fbfdff);
            padding: 16px;
          }
          .job-sidemenu-head{ display:flex; align-items:baseline; justify-content:space-between; padding: 4px 6px 10px; }
          .job-sidemenu-title{ font-weight:800; color: #484848ff; letter-spacing:-0.2px; }
          .job-sidemenu-hint{ font-size:12px; color:#94a3b8; font-weight:800; text-transform:uppercase; }

          .job-sidemenu-list{ display:flex; flex-direction:column; gap:10px; margin-top:6px; }

          .job-sidebtn{
            width:100%;
            border-radius:14px;
            border: 1px solid rgba(15,23,42,0.10);
            background:#ffffff;
            padding: 12px 12px;
            display:flex; align-items:center; justify-content:space-between;
            cursor:pointer;
            transition: transform .16s ease, box-shadow .16s ease, border-color .16s ease;
            position: relative;
          }
          .job-sidebtn:hover{ transform: translateY(-1px); box-shadow: 0 16px 30px rgba(2,6,23,0.10); }
          .job-sidebtn.is-active{
            border: 1.5px solid #0d6eff4d;
            box-shadow: 0 20px 34px rgb(99 177 241 / 14%);
            background: #0091ff3b;
          }
          .job-sidebtn-left{ display:flex; align-items:center; gap:10px; }
          .job-sidebtn-label {
            font-weight: 900;
            color: #0f172a;
            font-size: 16px;
            font-family: 'poppins', sans-serif;
          }
          .job-count{
            min-width:34px; height:28px; padding:0 10px;
            border-radius:999px;
            display:inline-flex; align-items:center; justify-content:center;
            background:#f1f5f9; color:#334155;
            font-weight:900; font-size:13px;
            border: 1px solid rgba(15,23,42,0.08);
          }
          .job-count.is-active{
            background: #3a6dea;
            color: #ffffff;
            border-color: rgba(29, 78, 216, 0.18);
          }

          .job-bell{
            width: 30px;
            height: 30px;
            border-radius: 999px;
            display: grid;
            place-items: center;
            background: rgba(255, 61, 0, 0.12);
            border: 1px solid rgba(255, 61, 0, 0.25);
            position: absolute;
            right: 52px;
            top: 11px;
          }
          .job-bell i{
            font-size:16px; color:#ff3d00;
            animation: bellShake 1.5s infinite;
            transform-origin: top center;
          }
          @keyframes bellShake{
            0%{transform: rotate(0deg);}
            25%{transform: rotate(10deg);}
            50%{transform: rotate(-10deg);}
            75%{transform: rotate(6deg);}
            100%{transform: rotate(0deg);}
          }

          .job-empty-side{
            margin-top: 18px;
            padding: 16px 12px;
            border-radius: 14px;
            border:1px dashed rgba(15,23,42,0.16);
            color:#64748b;
            text-align:center;
            font-weight:800;
          }
          .job-empty-side i{ font-size:20px; margin-bottom:-19px; display:block; opacity:0.8; }

          .job-content{ flex:1; padding: 18px 18px 16px; overflow:auto; }
          .job-content-head{
            display:flex; align-items:flex-end; justify-content:space-between;
            gap: 14px; margin-bottom: 14px;
          }
          .job-content-title{ font-size:22px; font-weight:800; color: #264dbaff; letter-spacing:-0.3px; }
          .job-content-desc{ font-size:13px; color: #505050ff; font-weight:700; margin-top:3px; }

          .job-content-actions{ display:flex; gap:10px; align-items:center; }
          .job-ghost-btn{
            height:38px; padding:0 14px;
            border-radius:12px;
            background:#ffffff;
            border:1px solid rgba(15,23,42,0.10);
            cursor:pointer;
            font-weight:900;
            color:#334155;
            display:inline-flex; align-items:center; gap:8px;
            transition: transform .16s ease, box-shadow .16s ease;
          }
          .job-ghost-btn i{ font-size:18px; opacity:0.85; }
          .job-ghost-btn:hover{ transform: translateY(-1px); box-shadow: 0 16px 26px rgba(2,6,23,0.10); }

          .job-primary-btn{
            height:38px; padding:0 18px;
            border-radius:12px;
            border:none;
            background: linear-gradient(180deg, #2f7cf6, #1d4ed8);
            color:#fff;
            cursor:pointer;
            font-weight:950;
            box-shadow: 0 18px 30px rgba(29,78,216,0.18);
          }

          .job-table-card{
            border: 1px solid rgba(15,23,42,0.10);
            border-radius: 16px;
            background:#ffffff;
            box-shadow: 0 16px 34px rgba(2,6,23,0.08);
            overflow:hidden;
            margin-bottom: 20px;
          }
          .job-table-wrap{ overflow:auto; }
          .job-table thead th {
            position: sticky;
            top: 0;
            background: #012045 !important;
            z-index: 1;
            font-weight: 700 !important;
            color: #ffffffff !important;
            border-bottom: 1px solid rgba(15, 23, 42, 0.08) !important;
            text-transform: uppercase;
            letter-spacing: .6px;
            font-size: 12px !important;
          }
          .job-row:hover{ background: rgba(99,102,241,0.05) !important; }

          .job-no{
            display:inline-flex; align-items:center; justify-content:center;
            width:32px; height:32px; border-radius:10px;
            background:#f1f5f9; border:1px solid rgba(15,23,42,0.08);
            font-weight:950; color:#0f172a;
          }

          .job-name-title{ font-weight:700; color:#515151; font-size: 15px; }
          .job-name-sub{ margin-top:2px; font-size:12px; color:#94a3b8; font-weight:800; }
          .job-name-sub span{ color:#64748b; }

          .job-dept{
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 30px;
            padding: 0 12px;
            border-radius: 999px;
            border: 1px solid rgba(15, 23, 42, 0.10);
            font-weight: 600;
            font-size: 13px;
            line-height: 1;
            background-color: rgba(137, 102, 226, 0.2);
            color: rgb(123, 111, 227);
          }

          .job-pic{ font-weight:800; color:#334155; }

          .job-status{
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 34px;
            font-size: 13px;
            padding: 0 18px;
            border-radius: 999px;
            font-weight: 700;
            border: 1px solid rgb(255 172 0 / 40%);
          }

          .job-upload-btn{
            width:44px; height:44px; border-radius:14px;
            border: 1px solid rgba(15,23,42,0.10);
            background:#ffffff;
            cursor:pointer;
            display:grid; place-items:center;
            transition: transform .16s ease, box-shadow .16s ease;
          }
          .job-upload-btn i{ font-size:22px; color:#0f172a; }
          .job-upload-btn:hover{ transform: translateY(-1px); box-shadow: 0 16px 26px rgba(2,6,23,0.12); }
          .job-upload-btn:active{ transform: translateY(0px); }

          .job-loading{
            margin-top: 18px;
            border: 1px solid rgba(15,23,42,0.10);
            border-radius: 16px;
            background:#ffffff;
            box-shadow: 0 16px 34px rgba(2,6,23,0.08);
            padding: 26px;
            display:flex; gap:14px; align-items:center;
          }
          .job-spinner{
            width:22px; height:22px; border-radius:999px;
            border:3px solid rgba(15,23,42,0.12);
            border-top-color: rgba(29,78,216,0.8);
            animation: spin 0.9s linear infinite;
          }
          @keyframes spin{ to{ transform: rotate(360deg);} }
          .job-loading-title{ font-weight:950; color:#0f172a; }
          .job-loading-sub{ font-size:13px; color:#64748b; font-weight:700; margin-top:2px; }

          .job-empty{
            padding: 28px 10px;
            text-align:center;
            color:#64748b;
            font-weight:800;
          }
          .job-empty i{ font-size:22px; display:block; margin-bottom:6px; opacity:0.9; }
          .job-empty-title{ font-weight:950; color:#0f172a; }
          .job-empty-sub{ font-size:13px; margin-top:2px; color:#94a3b8; font-weight:800; }

          @media (max-width: 900px){
            .job-sidemenu{ width: 220px; }
            .job-content-title{ font-size: 20px; }
          }
          @media (max-width: 720px){
            .job-body{ flex-direction: column; }
            .job-sidemenu{ width: 100%; border-right:none; border-bottom:1px solid rgba(15,23,42,0.08); }
            .job-sidemenu-list{ flex-direction: row; flex-wrap: wrap; }
            .job-sidebtn{ width: calc(50% - 6px); }
            .job-bell{ right: 46px; }
          }
      `}</style>
      </>

      <Modal
        open={openJobModal}
        onClose={handleCloseJobModal}
        aria-labelledby='job-for-you-title'
        sx={{ zIndex: theme => theme.zIndex.modal + 60 }}
      >
        <Box
          className='job-modal'
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 'min(1540px, 95vw)',
            height: 'min(960px, 90vh)',
            bgcolor: 'background.paper',
            borderRadius: 4,
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.55)'
          }}
        >
          <Box className='job-header'>
            <Box className='job-header-left'>
              <Box className='job-badge'>
                <i className='ri-briefcase-4-line' />
              </Box>
              <Box>
                <Typography id='job-for-you-title' className='job-title'>
                  Job For you
                </Typography>
                <Typography className='job-subtitle'>
                  Project Tracking tasks by phase <span>( งานตามเฟส )</span>
                </Typography>
              </Box>
            </Box>

            <Box className='job-header-right'>
              <span className='job-pill'>
                <i className='ri-hashtag' />
                IP: {jobIpId ?? '-'}
              </span>

              <button className='job-close-x' onClick={handleCloseJobModal} title='Close'>
                <i className='ri-close-line' />
              </button>
            </Box>
          </Box>

          <Box className='job-body'>
            <Box className='job-sidemenu'>
              <div className='job-sidemenu-head'>
                <span className='job-sidemenu-title'>APQP & PPAP</span>
                <span className='job-sidemenu-hint'>select to view</span>
              </div>

              <Box className='job-sidemenu-list'>
                {tabSummary.map(t => {
                  const active = t.key === activeTab

                  return (
                    <button
                      key={t.key}
                      type='button'
                      className={`job-sidebtn ${active ? 'is-active' : ''}`}
                      onClick={() => setActiveTab(t.key)}
                    >
                      <span className='job-sidebtn-left'>
                        <span className='job-sidebtn-label'>{t.label}</span>

                        {t.bell && (
                          <span className='job-bell' title='Has pending items'>
                            <i className='ri-notification-3-fill' />
                          </span>
                        )}
                      </span>

                      <span className={`job-count ${active ? 'is-active' : ''}`}>{t.count}</span>
                    </button>
                  )
                })}

                {!jobLoading && tabSummary.length === 0 && (
                  <Box className='job-empty-side'>
                    <i className='ri-inbox-2-line' />
                    <div>No tasks</div>
                  </Box>
                )}
              </Box>
            </Box>

            <Box className='job-content'>
              <Box className='job-content-head'>
                <Box>
                  <Typography className='job-content-title'>
                    {tabSummary.find(t => t.key === activeTab)?.label || 'Phase'} Planning & Define Program
                  </Typography>
                  <Typography className='job-content-desc'>
                    Review your tasks and upload related files ( ตรวจสอบงานและอัปโหลดไฟล์ )
                  </Typography>
                </Box>
                <Box className='job-content-actions'>
                  <button
                    className='job-ghost-btn'
                    onClick={() => refetchJobRows(jobIpId, { keepActiveTab: true })}
                    type='button'
                    title='Refresh'
                  >
                    <i className='ri-refresh-line' />
                    Refresh
                  </button>
                </Box>
              </Box>

              {jobLoading ? (
                <Box className='job-loading'>
                  <span className='job-spinner' />
                  <div>
                    <div className='job-loading-title'>Loading…</div>
                    <div className='job-loading-sub'>กำลังโหลดข้อมูลจากระบบ</div>
                  </div>
                </Box>
              ) : (
                <Box className='job-table-card'>
                  <div className='job-table-wrap'>
                    <table className={`${tableStyles.table} job-table`}>
                      <thead>
                        <tr>
                          <th style={{ textAlign: 'center' }}>APQP NO.</th>
                          <th style={{ textAlign: 'center' }}>APQP NAME</th>
                          <th style={{ textAlign: 'center' }}>DEPARTMENT</th>
                          <th style={{ textAlign: 'center' }}>START DATE</th>
                          <th style={{ textAlign: 'center' }}>END DATE</th>
                          <th style={{ textAlign: 'center' }}>STATUS</th>
                          <th style={{ textAlign: 'center' }}>ACTION</th>
                        </tr>
                      </thead>

                      <tbody>
                        {jobFilteredByTab.map((r, idx) => {
                          const st = statusApproveInfoo(r.status_approve)
                          const viewState =
                            uploadStateByKey[r.key] ||
                            (r.itf_file_name
                              ? { status: 'done', fileName: r.itf_file_name, msg: '' }
                              : { status: 'idle', fileName: '', msg: '' })
                          const inputId = `up-${r.key}`

                          return (
                            <tr key={r.key} className='job-row'>
                              <td style={{ textAlign: 'center' }}>
                                <span style={{ fontWeight: 700, color: '#515151' }}>
                                  {r.__raw?.apqp_no ?? r.__raw?.apqp_no_text ?? idx + 1}
                                </span>
                              </td>

                              <td>
                                <div className='job-name'>
                                  <div className='job-name-title' title={r.item_name || ''}>
                                    {truncate(r.item_name, 30)}
                                  </div>
                                </div>
                              </td>

                              <td style={{ textAlign: 'center' }}>
                                <span className='job-dept'>{r.department ?? '-'}</span>
                              </td>
                              <td style={{ textAlign: 'center', fontWeight: 500 }}>{fmtDMY2(r.start_date)}</td>
                              <td style={{ textAlign: 'center', fontWeight: 500 }}>{fmtDMY2(r.end_date)}</td>
                              <td style={{ textAlign: 'center' }}>
                                <span
                                  className='job-status'
                                  style={{
                                    background: st.bg,
                                    color: st.color,
                                    borderColor: st.bd
                                  }}
                                >
                                  {st.label}
                                </span>
                              </td>
                              <td style={{ textAlign: 'left' }}>
                                <input
                                  id={inputId}
                                  type='file'
                                  accept='.xlsx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                                  style={{ display: 'none' }}
                                  onChange={e => {
                                    const file = e.target.files?.[0]
                                    e.target.value = ''
                                    if (!file) return

                                    if (!isAllowedFile(file)) {
                                      Swal.fire({
                                        icon: 'warning',
                                        title: 'File type not allowed',
                                        text: 'อนุญาตเฉพาะไฟล์ .xlsx และ .pdf เท่านั้น'
                                      })
                                      return
                                    }

                                    uploadFileForRow(r, file)
                                  }}
                                />

                                <UploadActionCell
                                  rowItem={r}
                                  state={viewState}
                                  onPickFile={() => document.getElementById(inputId)?.click()}
                                  onClear={() => clearUploadState(r.key)}
                                  onView={() => {
                                    const fileState = uploadStateByKey?.[r.key]
                                    const fileObj = fileState?.file || null
                                    const fileName = fileObj?.name || fileState?.fileName || r.itf_file_name || ''
                                    const filePath = r.itf_file_path || (fileName ? `uploads/apqpppap/${fileName}` : '')

                                    handleOpenViewer({ fileName, filePath, fileObj })
                                  }}
                                  onViewReason={() => handleOpenRejectReason(r)}
                                />
                              </td>
                            </tr>
                          )
                        })}

                        {jobFilteredByTab.length === 0 && (
                          <tr>
                            <td colSpan={8}>
                              <Box className='job-empty'>
                                <div className='job-empty-title'>No data</div>
                                <div className='job-empty-sub'>ไม่มีข้อมูลใน Phase นี้</div>
                              </Box>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        width: '100%',
                        padding: '20px',
                        borderTop: '1px solid #e9e9e9'
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          gap: '14px'
                        }}
                      >
                        <button
                          className='job-submit-btn'
                          onClick={handleSubmit}
                          style={{
                            backgroundColor: '#ff9d00',
                            color: '#fff',
                            padding: '12px 22px',
                            borderRadius: '8px',
                            border: 'none',
                            cursor: 'pointer',
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            boxShadow: '0 3px 10px rgba(255,157,0,0.35)',
                            transition: 'all .2s ease'
                          }}
                        >
                          <i
                            className='ri-draft-line'
                            style={{
                              marginRight: '10px',
                              fontSize: '18px'
                            }}
                          />
                          Draft ( บันทึกแต่ยังไม่ส่งอีเมล )
                        </button>

                        <button
                          className='job-submit-btn'
                          onClick={handleSubmit}
                          style={{
                            backgroundColor: '#3f51b5',
                            color: '#fff',
                            padding: '12px 22px',
                            borderRadius: '8px',
                            border: 'none',
                            cursor: 'pointer',
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            boxShadow: '0 3px 10px rgba(63,81,181,0.35)',
                            transition: 'all .2s ease'
                          }}
                        >
                          <i
                            className='ri-mail-send-line'
                            style={{
                              marginRight: '10px',
                              fontSize: '18px'
                            }}
                          />
                          Submit & Send Mail ( บันทึกเเละส่งอีเมลให้หัวหน้า )
                        </button>
                      </Box>
                    </Box>
                  </div>
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Modal>

      <Modal open={openViewer} onClose={handleCloseViewer} sx={{ zIndex: theme => theme.zIndex.modal + 80 }}>
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 'min(1400px, 95vw)',
            height: 'min(820px, 90vh)',
            bgcolor: '#fff',
            borderRadius: 4,
            overflow: 'hidden',
            border: '1px solid rgba(15,23,42,0.10)',
            boxShadow: '0 30px 80px rgba(2, 6, 23, 0.35)'
          }}
        >
          <Box
            sx={{
              px: 4.5,
              py: 4.5,
              borderBottom: '1px solid rgba(15,23,42,0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <Box
                sx={{
                  width: 45,
                  height: 45,
                  borderRadius: 2,
                  display: 'grid',
                  placeItems: 'center',
                  background: '#012046',
                  border: '1px solid rgba(29,78,216,0.18)',
                  boxShadow: '0 10px 22px rgb(0 8 41 / 20%)'
                }}
              >
                <i className='ri-file-3-line' style={{ fontSize: 20, color: '#e0e0e0' }} />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 900, fontSize: 19, color: '#0f172a' }}>
                  Viewer ( ดูเอกสารที่แนบมา )
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 12, color: '#64748b' }}>{viewerName || '-'}</Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant='outlined'
                size='small'
                onClick={() => viewerUrl && window.open(viewerUrl, '_blank', 'noopener,noreferrer')}
                disabled={!viewerUrl}
                sx={{ borderRadius: 2, fontWeight: 700 }}
              >
                <i className='ri-upload-cloud-2-line' style={{ marginRight: 6 }} />
                Download File.
              </Button>

              <Button
                variant='contained'
                size='small'
                onClick={handleCloseViewer}
                sx={{ borderRadius: 2, fontWeight: 700 }}
              >
                Close
              </Button>
            </Box>
          </Box>

          <Box sx={{ height: 'calc(100% - 64px)', display: 'flex', flexDirection: 'column' }}>
            {viewerExt === 'xlsx' && (
              <Box
                sx={{
                  px: 2.2,
                  py: 1.2,
                  borderBottom: '1px solid rgba(15,23,42,0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.2
                }}
              >
                <Typography sx={{ fontWeight: 900, fontSize: 12, color: '#334155' }}>Sheet:</Typography>

                <Select
                  size='small'
                  value={activeSheet || ''}
                  onChange={e => handleChangeSheet(e.target.value)}
                  sx={{ minWidth: 220, borderRadius: 2, fontWeight: 800 }}
                >
                  {sheetNames.map(s => (
                    <MenuItem key={s} value={s}>
                      {s}
                    </MenuItem>
                  ))}
                </Select>

                {viewerLoading && (
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      ml: 1,
                      color: '#64748b',
                      fontWeight: 800,
                      fontSize: 12
                    }}
                  >
                    <span className='job-spinner' />
                    Loading…
                  </Box>
                )}
              </Box>
            )}

            <Box sx={{ flex: 1, overflow: 'auto', background: '#fbfdff' }}>
              {viewerExt === 'pdf' && viewerUrl && (
                <iframe src={viewerUrl} title='pdf-viewer' style={{ width: '100%', height: '100%', border: 'none' }} />
              )}

              {viewerExt === 'xlsx' && (
                <Box sx={{ p: 2 }}>
                  {viewerLoading ? (
                    <Box sx={{ p: 6, textAlign: 'center', color: '#64748b', fontWeight: 900 }}>Loading…</Box>
                  ) : sheetTable?.length ? (
                    <div
                      style={{
                        overflow: 'auto',
                        borderRadius: 12,
                        border: '1px solid rgba(15,23,42,0.10)',
                        background: '#fff'
                      }}
                    >
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                        <tbody>
                          {sheetTable.slice(0, 300).map((row, rIdx) => (
                            <tr key={rIdx} style={{ background: rIdx === 0 ? 'rgba(1,32,69,0.06)' : '#fff' }}>
                              {Array.isArray(row)
                                ? row.slice(0, 30).map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      style={{
                                        borderBottom: '1px solid rgba(15,23,42,0.06)',
                                        borderRight: '1px solid rgba(15,23,42,0.06)',
                                        padding: '8px 10px',
                                        fontWeight: rIdx === 0 ? 900 : 600,
                                        color: rIdx === 0 ? '#0f172a' : '#334155',
                                        whiteSpace: 'nowrap'
                                      }}
                                    >
                                      {String(cell ?? '')}
                                    </td>
                                  ))
                                : null}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <Box sx={{ p: 6, textAlign: 'center', color: '#64748b', fontWeight: 900 }}>No preview data</Box>
                  )}
                </Box>
              )}

              {viewerExt !== 'pdf' && viewerExt !== 'xlsx' && (
                <Box sx={{ p: 6, textAlign: 'center', color: '#64748b', fontWeight: 900 }}>
                  Unsupported file type: {viewerExt || '-'}
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Modal>

      <Modal
        open={openRejectReason}
        onClose={handleCloseRejectReason}
        sx={{ zIndex: theme => theme.zIndex.modal + 90 }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 'min(700px, 95vw)',
            bgcolor: '#fff',
            borderRadius: 2,
            overflow: 'hidden',
            border: '1px solid rgba(15,23,42,0.10)',
            boxShadow: '0 30px 80px rgba(2, 6, 23, 0.35)'
          }}
        >
          <Box
            sx={{
              px: 4,
              py: 6,
              borderBottom: '1px solid rgba(15,23,42,0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 2,
                  display: 'grid',
                  placeItems: 'center',
                  background: '#ff4c511a',
                  border: '1px solid rgba(255, 76, 81, 0.25)'
                }}
              >
                <i className='ri-error-warning-line' style={{ fontSize: 20, color: '#ff4c51' }} />
              </Box>

              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: 18, color: '#232323' }}>
                  View Reason Reject (ดูเหตุผล Reject)
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: 12, color: '#64748b' }}>
                  {rejectReasonTitle || '-'}
                </Typography>
              </Box>
            </Box>

            <Button
              variant='contained'
              size='small'
              onClick={handleCloseRejectReason}
              sx={{ borderRadius: 1, fontWeight: 800 }}
            >
              Close
            </Button>
          </Box>
          <Box sx={{ p: 5 }}>
            <Box
              sx={{
                p: 3.5,
                borderRadius: 2,
                border: '1px solid rgba(15,23,42,0.10)',
                background: '#fbfdff',
                whiteSpace: 'pre-wrap',
                fontWeight: 700,
                color: '#474747',
                lineHeight: 1.6
              }}
            >
              {rejectReasonText}
            </Box>
          </Box>
        </Box>
      </Modal>
    </>
  )
}

export default FormManageProject
