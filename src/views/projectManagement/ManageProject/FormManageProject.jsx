'use client'
import React, { useEffect, useMemo, useState, useRef, useCallback, Fragment } from 'react'
import Link from 'next/link'

import Swal from 'sweetalert2'

import Typography from '@mui/material/Typography'
import Card from '@mui/material/Card'
import Chip from '@mui/material/Chip'
import Autocomplete from '@mui/material/Autocomplete'
import TablePagination from '@mui/material/TablePagination'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import TextField from '@mui/material/TextField'
import Paper from '@mui/material/Paper'
import Divider from '@mui/material/Divider'
import Tooltip from '@mui/material/Tooltip'
import Checkbox from '@mui/material/Checkbox'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import Button from '@mui/material/Button'
import { styled } from '@mui/material/styles'
import Grid from '@mui/material/Grid'
import { FormControl, InputLabel, Select, MenuItem, Menu, Modal, Avatar, InputAdornment } from '@mui/material'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import dayjs from 'dayjs'
import CircularProgress from '@mui/material/CircularProgress'
// import Grid from '@mui/material/Grid'

import { getUser } from '@/utils/session'
import tableStyles from '@core/styles/table.module.css'
import CustomAvatar from '@core/components/mui/Avatar'

const user = getUser()
const APQP_PPAP_ITEM_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/GetListAPQPPPAPItem'

const FILE_BASE_URL = 'http://192.168.161.79/apiTrackingSystem/'

const joinUrl = (base, path) => {
  if (!path) return ''
  const p = String(path).trim()

  if (!p) return ''
  if (/^https?:\/\//i.test(p)) return p
  const cleanBase = String(base).replace(/\/+$/, '')
  const cleanPath = p.replace(/^\/+/, '')

  return `${cleanBase}/${cleanPath}`
}
// ===== ✅ DateCell (MUI DatePicker แบบในรูป) =====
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

const fmtDMY2 = d => {
  if (!d) return '-'
  const x = new Date(d)

  if (Number.isNaN(x.getTime())) return String(d)

  return x.toLocaleDateString('th-TH')
}

// สถานะตามเดิม (ปรับได้ตาม API จริง)
const statusBadge = s => {
  const v = String(s || '').toLowerCase()

  if (v.includes('done') || v.includes('complete'))
    return {
      key: 'done',
      bg: '#ecf8f3',
      text: '#13b981',
      label: 'Done',
      borderColor: '#bae8d3'
    }

  if (v.includes('reject'))
    return {
      key: 'reject',
      bg: '#fde0df',
      text: '#ff4c51',
      label: 'Reject',
      borderColor: '#ffc0c0'
    }

  if (v.includes('waiting'))
    return {
      key: 'waiting',
      bg: '#dfe1fdff',
      text: '#614cffff',
      label: 'Waiting Approve',
      borderColor: '#c0cfffff'
    }

  if (v.includes('inprogress'))
    return {
      key: 'inprogress',
      bg: '#fff3de',
      text: '#f9b007',
      label: 'In Progress',
      borderColor: '#ffd48d'
    }

  return {
    key: 'waiting',
    bg: '#fff3de',
    text: '#f9b007',
    label: 'Waiting',
    borderColor: '#ffd48d'
  }
}

const parseEventCsv = value =>
  String(value || '')
    .split(',')
    .map(v => v.trim())
    .filter(Boolean)
const buildCustomerEventRanges = row => {
  const labels = parseEventCsv(row?.mce_name)
  const starts = parseEventCsv(row?.ice_start_date)
  const ends = parseEventCsv(row?.ice_end_date)

  // รองรับทั้ง customer_events array และ mce_id/mce_ids แบบ csv
  const customerEvents = Array.isArray(row?.customer_events) ? row.customer_events : []
  const csvIds = parseEventCsv(row?.mce_ids || row?.mce_id)

  const ranges = {}
  const idMap = {}

  labels.forEach((label, i) => {
    ranges[label] = {
      start: starts[i] ? dayjs(starts[i]) : null,
      end: ends[i] ? dayjs(ends[i]) : null
    }

    let mceId = null

    // 1) เอาจาก customer_events ตามลำดับ index
    if (customerEvents[i]?.mce_id != null) {
      mceId = customerEvents[i].mce_id
    }

    // 2) fallback หาแบบเทียบชื่อ
    if (!mceId && customerEvents.length > 0) {
      const found = customerEvents.find(ev => {
        const evLabel = String(ev?.mce_name ?? ev?.label ?? ev?.event_name ?? ev?.name ?? '').trim()

        return evLabel === String(label || '').trim()
      })

      if (found?.mce_id != null) {
        mceId = found.mce_id
      }
    }

    // 3) fallback จาก csv mce_id/mce_ids
    if (!mceId && csvIds[i]) {
      mceId = csvIds[i]
    }

    if (mceId != null && mceId !== '') {
      idMap[label] = Number(mceId)
    }
  })

  return { labels, ranges, idMap }
}

const FormManageProject = () => {
  // const [selectedRow, setSelectedRow] = useState(null)
  const [openApqpModal, setOpenApqpModal] = useState(false)
  const [openApqpModalComplete, setOpenApqpModalComplete] = useState(false)
  const [apqpLoading, setApqpLoading] = useState(false)
  const [apqpIpId, setApqpIpId] = useState(null)
  const [apqpRows, setApqpRows] = useState([])
  const [activeApqpTab, setActiveApqpTab] = useState('phase1')
  const [modelSearch2, setModelSearch2] = useState('')
  // แปลง response API ใหม่เป็น row format ที่ตารางเดิมใช้ได้
  const mapApqpItemRow = (it, idx) => ({
    key: String(it?.ipid_id ?? it?.ipidId ?? it?.id ?? `${it?.mpp_id ?? 'null'}-${idx}`),
    __raw: it,

    mpp_id: it?.mpp_id ?? null,

    // คอลัมน์ในตาราง
    apqp_no: it?.apqp_no ?? it?.apqpNo ?? it?.no ?? idx + 1,
    item_name: it?.iai_name ?? it?.item_name ?? it?.apqp_name ?? it?.name ?? '',
    department: it?.sd_dept_aname ?? it?.department ?? it?.dept ?? '-',
    start_date: it?.ipid_start_date ?? it?.start_date ?? it?.startDate ?? '',
    end_date: it?.ipid_end_date ?? it?.end_date ?? it?.endDate ?? '',
    status_approve: it?.ipid_status ?? it?.status_approve ?? it?.status ?? 'waiting',
    status_project: it?.status_project ?? it?.project_status ?? '',
    // ไฟล์แนบ (ถ้ามี)
    itf_file_name: it?.itf_file_name ?? it?.file_name ?? it?.filename ?? '',
    itf_file_path: it?.itf_file_path ?? it?.file_path ?? it?.path ?? ''
  })

  const handleOpenApqpItemModal = async row => {
    const ip_id = row?.__raw?.ip_id ?? row?.id

    if (!ip_id) {
      Swal.fire({ icon: 'warning', title: 'Missing parameter', text: 'ไม่พบ ip_id' })

      return
    }

    setApqpIpId(ip_id)
    setOpenApqpModal(true)
    setApqpLoading(true)

    try {
      const params = new URLSearchParams({ ip_id: String(ip_id) })
      const res = await fetch(`${APQP_PPAP_ITEM_API}?${params.toString()}`)
      const text = await res.text()

      let json = null

      try {
        json = text ? JSON.parse(text) : null
      } catch {
        json = null
      }

      const list = normalizeList(json)
      const mapped = list.map(mapApqpItemRow)

      setApqpRows(mapped)

      // ตั้งแท็บแรกที่มีข้อมูล
      const order = ['phase1', 'phase2', 'phase3', 'phase4', 'phase5', 'ppap']
      const exists = new Set(mapped.map(r => tabFromMppId(r?.mpp_id)))
      const firstTab = order.find(t => exists.has(t)) || 'phase1'

      setActiveApqpTab(firstTab)
    } catch (e) {
      console.error(e)
      Swal.fire({ icon: 'error', title: 'Load failed', text: 'ดึงข้อมูล APQP/PPAP ไม่สำเร็จ' })
      setApqpRows([])
    } finally {
      setApqpLoading(false)
    }
  }
  const handleOpenApqpItemModalComplete = async row => {
    const ip_id = row?.__raw?.ip_id ?? row?.id

    if (!ip_id) {
      Swal.fire({ icon: 'warning', title: 'Missing parameter', text: 'ไม่พบ ip_id' })

      return
    }

    setApqpIpId(ip_id)
    setOpenApqpModalComplete(true)
    setApqpLoading(true)

    try {
      const params = new URLSearchParams({ ip_id: String(ip_id) })
      const res = await fetch(`${APQP_PPAP_ITEM_API}?${params.toString()}`)
      const text = await res.text()

      let json = null

      try {
        json = text ? JSON.parse(text) : null
      } catch {
        json = null
      }

      const list = normalizeList(json)
      const mapped = list.map(mapApqpItemRow)

      setApqpRows(mapped)

      // ตั้งแท็บแรกที่มีข้อมูล
      const order = ['phase1', 'phase2', 'phase3', 'phase4', 'phase5', 'ppap']
      const exists = new Set(mapped.map(r => tabFromMppId(r?.mpp_id)))
      const firstTab = order.find(t => exists.has(t)) || 'phase1'

      setActiveApqpTab(firstTab)
    } catch (e) {
      console.error(e)
      Swal.fire({ icon: 'error', title: 'Load failed', text: 'ดึงข้อมูล APQP/PPAP ไม่สำเร็จ' })
      setApqpRows([])
    } finally {
      setApqpLoading(false)
    }
  }
  const refetchApqpRows = async ipIdParam => {
    const ip_id = ipIdParam ?? apqpIpId

    if (!ip_id) return
    setApqpLoading(true)

    try {
      const params = new URLSearchParams({ ip_id: String(ip_id) })
      const res = await fetch(`${APQP_PPAP_ITEM_API}?${params.toString()}`)
      const json = await res.json()
      const list = normalizeList(json)
      const mapped = list.map(mapApqpItemRow)

      setApqpRows(mapped)

      const order = ['phase1', 'phase2', 'phase3', 'phase4', 'phase5', 'ppap']
      const exists = new Set(mapped.map(r => tabFromMppId(r?.mpp_id)))
      const firstTab = order.find(t => exists.has(t)) || 'phase1'

      if (!exists.has(activeApqpTab)) setActiveApqpTab(firstTab)
    } catch (e) {
      console.error(e)
      Swal.fire({ icon: 'error', title: 'Load failed', text: 'Refresh ไม่สำเร็จ' })
    } finally {
      setApqpLoading(false)
    }
  }
  const handleCloseApqpModal = () => {
    setOpenApqpModal(false)
    setApqpRows([])
    setApqpIpId(null)
    setActiveApqpTab('phase1')
  }
  const handleCloseApqpModalComplete = () => {
    setOpenApqpModalComplete(false)
    setApqpRows([])
    setApqpIpId(null)
    setActiveApqpTab('phase1')
  }
  // สรุปแท็บซ้ายเหมือนเดิม (Phase1–5 + PPAP)
  const apqpTabSummary = useMemo(() => {
    const base = {
      phase1: { key: 'phase1', label: 'Phase 1', total: 0, pending: 0, bell: false },
      phase2: { key: 'phase2', label: 'Phase 2', total: 0, pending: 0, bell: false },
      phase3: { key: 'phase3', label: 'Phase 3', total: 0, pending: 0, bell: false },
      phase4: { key: 'phase4', label: 'Phase 4', total: 0, pending: 0, bell: false },
      phase5: { key: 'phase5', label: 'Phase 5', total: 0, pending: 0, bell: false },
      ppap: { key: 'ppap', label: 'PPAP', total: 0, pending: 0, bell: false }
    }

    const isDone = r => {
      const v = String(r?.status_approve || '').toLowerCase()

      return v.includes('done') || v.includes('approved') || v.includes('complete')
    }

    for (const r of apqpRows) {
      const tab = tabFromMppId(r?.mpp_id)

      if (!base[tab]) continue
      base[tab].total += 1
      if (!isDone(r)) base[tab].pending += 1
    }

    for (const k of Object.keys(base)) base[k].bell = base[k].pending > 0

    const order = ['phase1', 'phase2', 'phase3', 'phase4', 'phase5', 'ppap']

    return order.map(k => base[k]).filter(t => t.total > 0)
  }, [apqpRows])

  const apqpFilteredByTab = useMemo(
    () => apqpRows.filter(r => tabFromMppId(r?.mpp_id) === activeApqpTab),
    [apqpRows, activeApqpTab]
  )

  dayjs.extend(customParseFormat)

  const toDayjs = v => {
    if (!v) return null
    const s = String(v).trim()

    // ลอง parse แบบที่เจอบ่อย
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return dayjs(s) // 2026-01-07 หรือมีเวลา
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return dayjs(s, 'DD/MM/YYYY') // 07/01/2026
    if (/^\d{2}\/\d{2}\/\d{2}$/.test(s)) return dayjs(s, 'DD/MM/YY') // 07/01/26
    const d = dayjs(s)

    return d.isValid() ? d : null
  }

  const getStatusColor = status => {
    const s = (status || '').toLowerCase()

    if (s === 'active') return 'success'
    if (s === 'inactive') return 'secondary'
    if (s === 'added' || s === 'draft') return 'primary'
    if (s === 'inprogress') return 'warning'
    if (s === 'finished') return 'success'
    return 'error'
  }

  const getStatusLabel = status => {
    const s = String(status).toLowerCase()

    if (s === 'added' || s === 'draft') {
      return 'New Project ( Waiting setup master )'
    } else if (s === 'cancel') {
      return 'Cancel ( Cancel Project )'
    } else if (s === 'inprogress') {
      return 'In Progress ( project is in progress )'
    } else if (s === 'finished') {
      return 'Completed ( project is completed )'
    }

    // label เดิมของ status อื่น ๆ
    switch (s) {
      case 'active':
        return 'Active'
      case 'cancel':
        return 'Cancel'
      case 'completed':
        return 'Completed'
      default:
        return status
    }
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

  const fmt = d => {
    if (!d) return null // หรือ '' ถ้า backend ไม่รับ null

    return dayjs(d).format('YYYY-MM-DD')
  }

  const MODEL_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/SelectModel'
  const [modelOptions, setModelOptions] = useState([])
  const [modelLoading, setModelLoading] = useState(false)
  const [selectedModelId, setSelectedModelId] = useState('0')

  const normalizeListModel = json =>
    Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.rows)
          ? json.rows
          : Array.isArray(json?.result)
            ? json.result
            : []

  useEffect(() => {
    const controller = new AbortController()

    const fetchModels = async () => {
      setModelLoading(true)

      try {
        const res = await fetch(MODEL_API, { signal: controller.signal })

        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()
        const list = normalizeListModel(json)

        const cleaned = list
          .map((m, idx) => {
            const id = String(m?.mmm_id ?? m?.id ?? idx)
            const label = String(m?.mmm_model ?? m?.model ?? m?.name ?? '').trim()
            const modelName = String(m?.mmm_customer_name ?? '').trim()

            return label ? { id, label, modelName, raw: m } : null
          })
          .filter(Boolean)

        setModelOptions(cleaned)
        setSelectedModelId(prev => (prev ? prev : (cleaned[0]?.id ?? '')))
      } catch (err) {
        if (err?.name !== 'AbortError') console.error('fetchModels error:', err)
        setModelOptions([])
      } finally {
        setModelLoading(false)
      }
    }

    fetchModels()

    return () => controller.abort()
  }, [])
  const [eventLabels, setEventLabels] = useState([])
  const [, setHasCustomerEvents] = useState(false)
  // const [customerEventsMaster, setCustomerEventsMaster] = useState([])
  // const [openEventPicker, setOpenEventPicker] = useState(null)
  const didInitStep2 = useRef(false)
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [templateOptions, setTemplateOptions] = useState([])
  const [, setIsTemplateOpen] = useState(false)
  const [projectCode, setProjectCode] = useState('')
  const [projectId, setProjectId] = useState('')
  const [modelId, setModelId] = useState('')
  const [projectStep, setProjectStep] = useState(1)
  const [, setProjectStepView] = useState(1)
  const [openPickerId, setOpenPickerId] = useState(null)
  const [templateName, setTemplateName] = useState('')
  const [projectModel, setProjectModel] = useState('')
  const [partNo, setPartNo] = useState('')
  const [partName, setPartName] = useState('')
  const [ipPos, setIpPos] = useState('')
  const [, setStatusProject] = useState('')
  const [, setUpdatedAt] = useState(null)
  const [customerName, setCustomerName] = useState('')
  const [fileName, setFileName] = useState('')
  const hasNewFile = Boolean(file)
  const hasFileFromApi = Boolean(fileName) && fileName !== 'Not have file.'
  const hasFile = hasNewFile || hasFileFromApi
  const handlePick = () => inputRef.current?.click()
  const [, setError] = useState('')
  const handleChange = e => {
    setError('')
    const f = e.target.files?.[0]

    if (!f) return
    const isPdf = f.type === 'application/pdf'

    const isXlsx =
      f.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      f.name.toLowerCase().endsWith('.xlsx')

    if (!isPdf && !isXlsx) {
      setError('Please upload PDF or Excel (.xlsx) only')
      setFile(null)
      e.target.value = ''

      return
    }
    setFile(f)
  }

  const successInputSx = hasValue => ({
    '& .MuiOutlinedInput-root': {
      ...(hasValue && {
        backgroundColor: '#00ff6e10',
        '& fieldset': {
          borderColor: '#6ba76e61'
        },
        '&:hover fieldset': {
          borderColor: '#6ba76e61'
        },
        '&.Mui-focused fieldset': {
          borderColor: '#6ba76e61'
        }
      })
    },
    '& .MuiInputBase-input': {
      WebkitTextFillColor: '#38ad3e',
      fontWeight: 600
    }
  })

  const SuccessIcon = () => (
    <i
      className='ri-checkbox-circle-fill'
      style={{
        color: '#38ad3e',
        fontSize: 18,
        marginRight: 6
      }}
    />
  )
  const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/ListInfoProjects'
  const [rowsData, setRowsData] = useState([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [pageMode, setPageMode] = useState('list') // 'list' | 'newProject'
  const [selectedRow, setSelectedRow] = useState(null)
  const [addTemplateId, setAddTemplateId] = useState(null)

  const normalizeListInfo = json =>
    Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.rows)
          ? json.rows
          : Array.isArray(json?.result)
            ? json.result
            : []
  // ✅ fetch โดยผูกกับ selectedModelId
  const fetchData = async (signal, modelId) => {
    try {
      const params = new URLSearchParams()

      if (modelId && String(modelId) !== '0') {
        params.set('mmm_id', String(modelId))
      }

      const url = params.toString() ? `${API_URL}?${params.toString()}` : API_URL
      const res = await fetch(url, { signal })

      if (!res.ok) throw new Error(`HTTP ${res.status}`)

      const raw = await res.text()

      let parsed = null
      try {
        parsed = JSON.parse(raw)
      } catch {
        parsed = null
      }

      const list = normalizeListInfo(parsed)

      const formatted = list.map((item, index) => ({
        id: item?.ip_id ?? `${index}`,
        No: index + 1,
        mmmId: item?.mmm_id ?? '',
        mdt_id: item?.mdt_id ?? 0,
        mt_name: item?.mt_name ?? '',
        projectCode: item?.ip_code ?? '',
        ipKickoffDate: item?.ip_kickoff_date ?? null,
        ipSopDate: item?.ip_sop_date ?? null,
        projectModel: item?.ip_model ?? '',
        partNo: item?.ip_part_no ?? '',
        partName: item?.ip_part_name ?? '',
        ipPos: item?.ip_pos ?? '',
        mt_id: item?.mt_id ?? '0',
        statusProject: item?.ip_status ?? '',
        updatedAt: item?.ip_updated_at ?? null,
        ip_customer_name: item?.ip_customer_name ?? '',
        mce_name: item?.mce_name ?? '',
        ice_start_date: item?.ice_start_date ?? '',
        ice_end_date: item?.ice_end_date ?? '',
        ipf_file_name: item?.ipf_file_name ?? '',
        updated_by: item?.ip_updated_by ?? '',
        tracking_file_count: item?.tracking_file_count ?? '',
        fullNameUpdate: `${item?.ip_updated_by_firstname ?? ''} ${item?.ip_updated_by_lastname ?? ''}`.trim(),
        avatarSrcUpdate: item?.ip_updated_by
          ? `https://intranet.tbkk.co.th/employee_photos/${item.ip_updated_by}.jpg`
          : '',
        __raw: item
      }))

      setRowsData(formatted)
    } catch (error) {
      if (error?.name !== 'AbortError') {
        console.error('Error fetching project:', error)
      }
    }
  }

  useEffect(() => {
    if (!rowsData?.length) return

    const currentRow =
      rowsData.find(r => String(r.projectCode || '') === String(projectCode || '')) ||
      rowsData.find(r => String(r.projectModel || '') === String(projectModel || ''))

    if (!currentRow) {
      setHasCustomerEvents(false)
      setEventLabels([])
      setEventRanges({})
      setOpenEventPicker(null)
      return
    }

    setCustomerName(currentRow.ip_customer_name || '')

    const { labels, ranges } = buildCustomerEventRanges(currentRow)

    if (!labels.length) {
      setHasCustomerEvents(false)
      setEventLabels([])
      setEventRanges({})
      setOpenEventPicker(null)
      return
    }

    setHasCustomerEvents(true)
    setEventLabels(labels)
    setEventRanges(ranges)
    setOpenEventPicker(null)
  }, [rowsData, projectCode, projectModel])
  // ✅ โหลด/รีโหลดทุกครั้งเมื่อเปลี่ยน selectedModelId
  useEffect(() => {
    const controller = new AbortController()

    fetchData(controller.signal, selectedModelId)
    setPage(0)

    return () => controller.abort()
  }, [selectedModelId])
  const refetchTable = () => {
    const controller = new AbortController()

    fetchData(controller.signal, selectedModelId)

    // ถ้าอยาก clean สามารถ return controller ไว้ให้ abort ได้
    return controller
  }

  const findProjectInfoByModel = modelValue => {
    const modelText = String(modelValue || '')
      .trim()
      .toLowerCase()
    if (!modelText) return null

    return rowsData.find(
      row =>
        String(row?.projectModel || '')
          .trim()
          .toLowerCase() === modelText
    )
  }
  // ✅ เวลา search หรือ rowsData เปลี่ยน รีเซ็ต page
  useEffect(() => {
    if (pageMode === 'newProject') {
      setProjectStep(1)
    } else if (pageMode === 'newProjectView') {
      setProjectStepView(1)
    }
  }, [pageMode])
  const csvEscape = v => {
    const s = v === null || v === undefined ? '' : String(v)

    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const handleExport = () => {
    const header = ['No', 'Project Code', 'Model', 'Part No', 'Part Name', 'Status Project', 'Last Updated']

    const csvRows = [
      header.join(','),
      ...filtered.map(r =>
        [r.No, r.projectCode, r.projectModel, r.partNo, r.partName, r.statusProject, r.updatedAt]
          .map(csvEscape)
          .join(',')
      )
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'listIssueProjectDetail.csv'
    a.click()
    URL.revokeObjectURL(url)
  }
  const [apqpDate, setApqpDate] = useState(null) // dayjs | null
  const [sopDate, setSopDate] = useState(null) // dayjs | null
  const [openApqp, setOpenApqp] = useState(false)
  const [openSop, setOpenSop] = useState(false)

  const EVENT_LABELS = ['Event K-KEN # 1', 'Event K-KEN # 2', 'Event IPP', 'Event 2PP', 'Event PP', 'Event SOP']
  const makeEmptyRanges = () =>
    EVENT_LABELS.reduce((acc, l) => {
      acc[l] = { start: null, end: null }
      return acc
    }, {})
  const [eventRanges, setEventRanges] = useState(makeEmptyRanges())
  const [openEventPicker, setOpenEventPicker] = useState(null) // key: `${label}::start` | `${label}::end`
  const setRangeValue = (label, field, value) => {
    setEventRanges(prev => ({
      ...prev,
      [label]: {
        ...(prev[label] || { start: null, end: null }),
        [field]: value
      }
    }))
  }
  const fetchTemplateOptions = async () => {
    try {
      const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageTemplate/SelectTemplate')
      const raw = await res.text()
      let data = raw

      try {
        data = JSON.parse(raw)
      } catch {}

      const list = Array.isArray(data) ? data : data.data || []

      setTemplateOptions(list)
    } catch (err) {
      console.error('SelectTemplate error =>', err)
    }
  }
  useEffect(() => {
    fetchTemplateOptions()
  }, [])
  const handleSave = async () => {}
  const handleResetAndClose = () => {
    setIsTemplateOpen(false)
    setAddTemplateId('')
    setApqpDate(null)
    setSopDate(null)
    setOpenApqp(false)
    setOpenSop(false)

    // setEventDates({})
    setOpenEventPicker(null)
    setFile(null)
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const PROJECT_STEPS = [
    {
      id: 1,
      title: 'Step 1 : Project Detail',
      desc: 'Enter project information'
    },
    {
      id: 2,
      title: 'Step 2 : TBKK Event',
      desc: 'Setup TBKK Event'
    },
    {
      id: 3,
      title: 'Step 3 : APQP Detail',
      desc: 'Setup APQP Detail'
    },
    {
      id: 4,
      title: 'Step 4 : PPAP Detail & Confirm',
      desc: 'Setup PPAP Detail & submit project'
    }
  ]
  const [checkedMap, setCheckedMap] = useState(0)
  const [, setRefreshKey] = useState(0)
  const ProjectTimeline = ({ step }) => {
    return (
      <Box
        sx={{
          mb: 3,
          p: { xs: 2, md: 4.5 },
          borderRadius: 3,
          padding: '15px 25px',
          background: 'rgba(255,255,255,0.92)',
          border: '0px solid rgba(15, 23, 42, 0.08)',
          boxShadow: '0 0px 5px 0px rgba(15, 23, 42, 0.08)',
          backdropFilter: 'blur(10px)'
        }}
      >
        <Stack direction='row' alignItems='center' spacing={0}>
          {PROJECT_STEPS.map((s, index) => {
            const isActive = step === s.id
            const isDone = step > s.id

            const circleBg = isDone
              ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
              : isActive
                ? 'linear-gradient(135deg, #334155 0%, #0f172a 100%)'
                : 'linear-gradient(135deg, #e5e7eb 0%, #f3f4f6 100%)'

            const circleShadow = isDone
              ? '0 10px 20px rgba(34,197,94,0.25)'
              : isActive
                ? '0 5px 10px rgba(15,23,42,0.18)'
                : 'none'

            const titleColor = isDone ? '#16a34a' : isActive ? '#0f172a' : '#94a3b8'

            const descColor = isDone
              ? 'rgba(22,163,74,0.85)'
              : isActive
                ? 'rgba(15,23,42,0.6)'
                : 'rgba(148,163,184,0.9)'

            return (
              <React.Fragment key={s.id}>
                {/* Step */}
                <Stack direction='row' spacing={1.5} alignItems='center' sx={{ minWidth: 220 }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,

                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: 14,
                      color: isDone || isActive ? '#fff' : '#64748b',
                      background: circleBg,
                      boxShadow: circleShadow,
                      position: 'relative',
                      transition: 'all .22s ease',
                      '&::after': isActive
                        ? {
                            content: '""',
                            position: 'absolute',
                            inset: -4,
                            borderRadius: '50%',
                            border: '2px solid rgba(15,23,42,0.18)'
                          }
                        : undefined
                    }}
                  >
                    {String(s.id).padStart(2, '0')}
                  </Box>

                  <Box sx={{ lineHeight: 1.15 }}>
                    <Typography
                      sx={{
                        fontWeight: 800,
                        fontSize: 16,
                        color: titleColor,
                        letterSpacing: 0.2
                      }}
                    >
                      {s.title}
                    </Typography>
                    <Typography
                      variant='caption'
                      sx={{
                        display: 'block',
                        mt: 0.35,
                        fontWeight: 600,
                        color: descColor
                      }}
                    >
                      {s.desc}
                    </Typography>
                  </Box>
                </Stack>

                {/* Connector (progress bar style) */}
                {index !== PROJECT_STEPS.length - 1 && (
                  <Box sx={{ flex: 1, px: 2 }}>
                    <Box
                      sx={{
                        height: 5,
                        borderRadius: 999,
                        background: 'rgba(148,163,184,0.25)',
                        overflow: 'hidden',
                        position: 'relative'
                      }}
                    >
                      <Box
                        sx={{
                          height: '100%',
                          width: step > s.id ? '100%' : step === s.id ? '55%' : '0%',
                          transition: 'width .28s ease',
                          background:
                            step > s.id
                              ? 'linear-gradient(90deg, #22c55e 0%, #16a34a 100%)'
                              : 'linear-gradient(90deg, rgba(15,23,42,0.65) 0%, rgba(15,23,42,0.95) 100%)'
                        }}
                      />
                    </Box>
                  </Box>
                )}
              </React.Fragment>
            )
          })}
        </Stack>
      </Box>
    )
  }
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [statusMap, setStatusMap] = useState({})
  const [startDateMap, setStartDateMap] = useState({})
  const [endDateMap, setEndDateMap] = useState({})
  const [projectHeader, setProjectHeader] = useState({
    projectCode: '',
    projectModel: '',
    templateName: '',
    mt_id: '0',
    partNo: '',
    partName: ''
  })

  // ✅ FIX: (ip_id, signal) ตามประกาศ
  const fetchMasterPlanStep2T = async (projectId, signal) => {
    setLoading(true)

    try {
      const res = await fetch(
        `http://192.168.161.79:5010/apiTrackingSystem/masterPlan/GetMasterPlanStep2T?ip_id=${encodeURIComponent(
          String(projectId)
        )}`,
        { signal }
      )

      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()

      // ✅ list รองรับหลายแบบ
      const list = Array.isArray(json)
        ? json
        : Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.rows)
            ? json.rows
            : Array.isArray(json?.result)
              ? json.result
              : []

      // ✅ ใช้ id เดียวกันทั้ง rows และ maps
      const getRowId = (x, idx) => String(x?.ipmp_id ?? x?.mmp_id ?? x?.id ?? idx)

      const mapped = list.map((x, idx) => {
        const id = getRowId(x, idx)

        return {
          id,
          mmpId: Number(x?.mmp_id ?? 0) || null,
          name: String(x?.mmp_name ?? x?.ipmp_name ?? '').trim(),
          start: x?.ipmp_start_date ?? null,
          end: x?.ipmp_end_date ?? null,
          ipmp_status: String(x?.ipmp_status ?? '').trim(),
          statusFlag: Number(x?.status ?? 0)
        }
      })

      const checked = {}
      const status = {}
      const start = {}
      const end = {}

      list.forEach((x, idx) => {
        const id = getRowId(x, idx)
        const isEnable = Number(x?.status ?? 0) === 1

        checked[id] = isEnable
        status[id] = isEnable ? x?.ipmp_status : 'Disabled'
        start[id] = isEnable && x?.ipmp_start_date ? dayjs(x.ipmp_start_date) : null
        end[id] = isEnable && x?.ipmp_end_date ? dayjs(x.ipmp_end_date) : null
      })

      setRows(mapped)
      setCheckedMap(checked)
      setStatusMap(status)
      setStartDateMap(start)
      setEndDateMap(end)

      // ✅ สำคัญ: return ออกไปให้ปุ่มใช้ทันที (ไม่ต้องรอ state)
      return { mapped, checked }
    } catch (err) {
      if (err?.name !== 'AbortError') console.error(err)

      return { mapped: [], checked: {} }
    } finally {
      setLoading(false)
    }
  }

  // ✅ FIX: เรียกให้ถูกลำดับ (ip_id, signal)
  useEffect(() => {
    if (!projectId) return

    const controller = new AbortController()

    fetchMasterPlanStep2T(projectId, controller.signal)

    return () => controller.abort()
  }, [projectId])

  // ✅ toggle (ถ้าคุณ "ไม่อยากให้ toggle ได้" บอกผม เดี๋ยวล็อกให้)
  const toggleChecked = useCallback(id => {
    setCheckedMap(prev => {
      const nextChecked = !Boolean(prev?.[id])

      setStatusMap(prevS => ({
        ...prevS,
        [id]: nextChecked ? 'In Progress' : 'Disabled'
      }))

      if (!nextChecked) {
        setStartDateMap(prevSD => ({ ...prevSD, [id]: null }))
        setEndDateMap(prevED => ({ ...prevED, [id]: null }))
      }

      return { ...prev, [id]: nextChecked }
    })
  }, [])

  const datePickerSx = useMemo(
    () => ({
      width: 170,
      '& .MuiOutlinedInput-root': {
        borderRadius: 2,
        backgroundColor: '#fff'
      }
    }),
    []
  )
  const statusChipSx = useCallback(status => {
    const s = String(status || '').toLowerCase()
    if (s.includes('disable')) return { background: '#9e9e9e', color: '#fff' }
    if (s.includes('done')) return { background: '#44b34a', color: '#fff' }
    if (s.includes('delay')) return { background: '#e53935', color: '#fff' }

    return { background: '#ff8b3dff', color: '#fff' } // In Progress
  }, [])

  const getFileNameWithoutExt = f => {
    if (!f?.name) return ''
    const name = f.name
    const lastDot = name.lastIndexOf('.')

    return lastDot > 0 ? name.slice(0, lastDot) : name
  }
  // const getEventIdByLabel = (label, sourceRow = selectedRow) => {
  //   const dynamicEvents =
  //     sourceRow?.customer_events || sourceRow?.mce_list || sourceRow?.mce_items || sourceRow?.customerEvents || []

  //   // ✅ กรณี API ส่ง customer_events เป็น array และมี label/name มาด้วย
  //   if (Array.isArray(dynamicEvents) && dynamicEvents.length) {
  //     const found = dynamicEvents.find(ev => {
  //       const evLabel = String(ev?.mce_name ?? ev?.label ?? ev?.event_name ?? ev?.name ?? '').trim()

  //       return evLabel === String(label || '').trim()
  //     })

  //     if (found?.mce_id != null) return Number(found.mce_id)
  //   }

  //   // ✅ fallback: map จากลำดับ mce_name เดิม
  //   const labelList = parseCsv(sourceRow?.mce_name)
  //   const idList = parseCsv(sourceRow?.mce_id || sourceRow?.mce_ids)

  //   const idx = labelList.findIndex(x => String(x).trim() === String(label || '').trim())

  //   if (idx >= 0 && idList[idx] != null && idList[idx] !== '') {
  //     return Number(idList[idx])
  //   }

  //   return null
  // }

  // const UPDATE_STATUS_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/UpdateStatusProject'

  // const handleCancelProject = async row => {
  //   const projectId = Number(row.ip_id ?? row.id)
  //   const updatedBy = user?.employeeID ?? 'SYSTEM'
  //   const projectCode = row.projectCode

  //   if (!projectId) {
  //     console.warn('Invalid project id')

  //     return
  //   }

  //   // ✅ confirm ก่อน
  //   const confirm = await Swal.fire({
  //     icon: 'warning',
  //     title: 'Cancel Project',
  //     text: `คุณต้องการยกเลิก Project Code: ${projectCode} นี้หรือไม่ ?`,
  //     showCancelButton: true,
  //     confirmButtonText: 'Yes, Cancel',
  //     cancelButtonText: 'No',
  //     backdrop: `rgb(255 255 255 / 0%)`,
  //     customClass: { popup: 'swal2-blur-overlay' },
  //     didOpen: injectSwalStyle
  //   })

  //   if (!confirm.isConfirmed) return

  //   try {
  //     Swal.fire({
  //       title: 'Updating...',
  //       allowOutsideClick: false,
  //       backdrop: `rgb(255 255 255 / 0%)`,
  //       customClass: { popup: 'swal2-blur-overlay' },
  //       didOpen: () => {
  //         injectSwalStyle()
  //         Swal.showLoading()
  //       }
  //     })

  //     const res = await fetch(UPDATE_STATUS_API, {
  //       method: 'POST',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify({
  //         ip_id: projectId,
  //         ip_status: 'cancel', // ✅ status = cancel
  //         ip_updated_by: updatedBy
  //       })
  //     })

  //     const raw = await res.text()

  //     if (!res.ok) throw new Error(`HTTP ${res.status} | ${raw}`)

  //     Swal.close()

  //     await Swal.fire({
  //       icon: 'success',
  //       title: 'Canceled',
  //       text: 'ยกเลิก Project เรียบร้อยแล้ว',
  //       timer: 1200,
  //       showConfirmButton: false,
  //       backdrop: `rgb(255 255 255 / 0%)`,
  //       customClass: { popup: 'swal2-blur-overlay' },
  //       didOpen: injectSwalStyle
  //     })

  //     // ✅ refresh ตาราง / ข้อมูล
  //     if (typeof fetchData === 'function') {
  //       fetchData()
  //     }
  //   } catch (err) {
  //     console.error('UpdateStatusProject error =>', err)
  //     Swal.close()
  //     Swal.fire({
  //       icon: 'error',
  //       title: 'Error',
  //       text: 'ไม่สามารถยกเลิก Project ได้',
  //       confirmButtonText: 'OK',
  //       backdrop: `rgb(255 255 255 / 0%)`,
  //       customClass: { popup: 'swal2-blur-overlay' },
  //       didOpen: injectSwalStyle
  //     })
  //   }
  // }

  const buildProjectMasterPlanPayload = () => {
    const now = dayjs().format('YYYY-MM-DD HH:mm:ss')

    return rows
      .filter(r => Boolean(checkedMap?.[r.id])) // ✅ เอาเฉพาะที่ติ๊ก
      .map(r => ({
        ip_id: projectId || '',
        ipmp_name: r.name,
        ipmp_date: now,
        ipmp_start_date: fmt(startDateMap[r.id]),
        ipmp_end_date: fmt(endDateMap[r.id]),
        ipmp_status: 'in progress',
        ipmp_created_at: now,
        ipmp_created_by: user?.employeeID || 'SYSTEM'
      }))
  }

  const saveProjectMasterPlan = async () => {
    const payload = buildProjectMasterPlanPayload()

    if (!payload.length) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบ',
        text: 'กรุณาเลือกอย่างน้อย 1 TBKK Event'
      })
      throw new Error('No TBKK event selected')
    }

    // ✅ VALIDATION: ติ๊กแล้ว แต่ไม่มีวันที่
    const invalid = payload.find(p => !p.ipmp_start_date || !p.ipmp_end_date)

    if (invalid) {
      await Swal.fire({
        icon: 'warning',
        title: 'ข้อมูลไม่ครบ',
        text: 'กรุณาเลือก Start Date และ End Date ให้ครบ'
      })
      throw new Error('Missing start/end date')
    }

    const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/projectMasterPlan/InsertProjectMasterPlan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    await Swal.fire({
      icon: 'success',
      title: 'Updated',
      text: 'แก้ไข TBKK Event Detail เรียบร้อยแล้ว',
      timer: 1000,
      showConfirmButton: false,
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: injectSwalStyle
    })

    return true

    if (!res.ok) {
      const text = await res.text()

      throw new Error(text || 'Insert failed')
    }

    return true
  }

  const [mmpIds, setMmpIds] = useState([])

  /* =========================================
   ✅ CONSTANTS
========================================= */
  const APQP_PHASE_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageAPQP/GetListAPQPPhase'
  const DEPT_API = 'http://192.168.161.79:5010/apiTrackingSystem/departments/ListDepartments'
  const USER_BY_DEPT_API = 'http://192.168.161.79:5010/apiTrackingSystem/user/GetUserByDepartment'

  const normalizeUserList = json =>
    Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.rows)
          ? json.rows
          : Array.isArray(json?.result)
            ? json.result
            : Array.isArray(json?.items)
              ? json.items
              : []

  const safeParseJson = text => {
    try {
      return text ? JSON.parse(text) : null
    } catch {
      return null
    }
  }
  // ✅ normalize API responses
  const normalizeList = json =>
    Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.rows)
          ? json.rows
          : Array.isArray(json?.result)
            ? json.result
            : Array.isArray(json?.items)
              ? json.items
              : []

  const fullName = u => `${u?.firstName ?? ''} ${u?.lastName ?? ''}`.trim()

  /* =========================================
   ✅ DEPT / USER STATES
========================================= */
  const [deptOptions, setDeptOptions] = useState([]) // [{sd_id, sd_dept_aname, sd_name}]
  const [deptLoading, setDeptLoading] = useState(false)
  const [deptError, setDeptError] = useState(null)

  // ✅ map id->name for display
  const deptNameMap = useMemo(() => {
    const m = {}

    ;(deptOptions || []).forEach(d => {
      const id = String(d?.sd_id ?? d?.id ?? '').trim()
      const name = String(d?.sd_dept_aname ?? d?.name ?? '').trim()

      if (id) m[id] = name
    })

    return m
  }, [deptOptions])

  // ✅ per row multi select
  const [deptByRow, setDeptByRow] = useState({}) // { [rowKey]: string[] }
  const [picByRow, setPicByRow] = useState({}) // { [rowKey]: string[] } multiple PIC
  // ✅ users cache by dept
  const usersByDeptRef = useRef({}) // { [sd_id]: users[] }
  const inFlightRef = useRef({}) // { [sd_id]: Promise<users[]> }

  // optional mirror for UI (ใช้ใน merge)
  const [usersByDept, setUsersByDept] = useState({}) // { [sd_id]: users[] }
  const [usersLoadingByDept, setUsersLoadingByDept] = useState({}) // { [sd_id]: boolean }

  /* =========================================
   ✅ FETCH DEPARTMENTS (ONCE)
========================================= */
  useEffect(() => {
    let alive = true

    const controller = new AbortController()

    ;(async () => {
      setDeptLoading(true)
      setDeptError(null)

      try {
        const res = await fetch(DEPT_API, { signal: controller.signal })

        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()

        const mapped = normalizeList(json)
          .map(d => {
            const sd_id = String(d?.sd_id ?? d?.id ?? '').trim()
            const sd_dept_aname = String(d?.sd_dept_aname ?? d?.sd_dept_name ?? d?.name ?? '').trim()
            const sd_name = String(d?.sd_name ?? d?.full_name ?? '').trim()

            return sd_id && sd_dept_aname ? { sd_id, sd_dept_aname, sd_name } : null
          })
          .filter(Boolean)

        if (alive) setDeptOptions(mapped)
      } catch (e) {
        if (e?.name !== 'AbortError') console.error('fetchDepartments error:', e)

        if (alive) {
          setDeptOptions([])
          setDeptError(e?.message || String(e))
        }
      } finally {
        if (alive) setDeptLoading(false)
      }
    })()

    return () => {
      alive = false
      controller.abort()
    }
  }, [])

  /* =========================================
   ✅ FETCH USERS BY DEPT (CACHE + DEDUPE)
========================================= */
  const fetchUsersByDeptOnce = useCallback(async sd_id => {
    const deptId = String(sd_id ?? '').trim()

    if (!deptId) return []

    // 1) cache hit
    if (Object.prototype.hasOwnProperty.call(usersByDeptRef.current, deptId)) {
      return usersByDeptRef.current[deptId] || []
    }

    // 2) in-flight
    if (inFlightRef.current[deptId]) {
      return inFlightRef.current[deptId]
    }

    setUsersLoadingByDept(prev => ({ ...prev, [deptId]: true }))

    const p = (async () => {
      try {
        let json = null

        // ✅ try GET ก่อน เพราะหลาย API อ่านง่ายกว่า
        try {
          const res = await fetch(`${USER_BY_DEPT_API}?sd_id=${encodeURIComponent(deptId)}`)

          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const text = await res.text()

          json = safeParseJson(text)
        } catch (getErr) {
          console.warn('GET GetUserByDepartment failed, fallback POST =>', getErr)

          const res = await fetch(USER_BY_DEPT_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sd_id: deptId })
          })

          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const text = await res.text()

          json = safeParseJson(text)
        }

        const rawUsers = normalizeUserList(json)

        const users = rawUsers
          .map(u => {
            const id = u?.id ?? u?.user_id ?? u?.su_id ?? u?.employeeID ?? u?.emp_id

            if (id == null || id === '') return null

            const employeeID = String(u?.employeeID ?? u?.employee_id ?? u?.emp_code ?? u?.emp_id ?? id).trim()

            const firstName = String(u?.firstName ?? u?.firstname ?? u?.first_name ?? '').trim()

            const lastName = String(u?.lastName ?? u?.lastname ?? u?.last_name ?? '').trim()

            const label = `${firstName} ${lastName}`.trim() || String(u?.full_name ?? u?.name ?? employeeID).trim()

            return {
              id: String(id),
              employeeID,
              firstName,
              lastName,
              label,
              email: String(u?.email ?? '').trim(),
              department: String(u?.department_name ?? u?.department ?? u?.sd_dept_aname ?? u?.sd_name ?? '').trim()
            }
          })
          .filter(Boolean)

        // ✅ save cache
        usersByDeptRef.current[deptId] = users
        setUsersByDept(prev => ({ ...prev, [deptId]: users }))

        return users
      } catch (e) {
        console.error('fetchUsersByDeptOnce error:', e)

        // ✅ กัน loading ค้าง
        usersByDeptRef.current[deptId] = []
        setUsersByDept(prev => ({ ...prev, [deptId]: [] }))

        return []
      } finally {
        delete inFlightRef.current[deptId]
        setUsersLoadingByDept(prev => ({ ...prev, [deptId]: false }))
      }
    })()

    inFlightRef.current[deptId] = p

    return p
  }, [])

  /* =========================================
   ✅ HANDLERS: DEPT / PIC
========================================= */
  const handleDeptChange = useCallback(
    async (rowKey, sdIds) => {
      const key = String(rowKey)
      const arr = Array.isArray(sdIds) ? sdIds.map(x => String(x).trim()).filter(Boolean) : []

      setDeptByRow(prev => ({ ...prev, [key]: arr }))

      if (arr.length === 0) {
        setPicByRow(prev => ({ ...prev, [key]: [] }))
        return
      }

      // preload users
      await Promise.all(arr.map(id => fetchUsersByDeptOnce(id)))

      setPicByRow(prev => {
        const cur = Array.isArray(prev?.[key]) ? prev[key].map(String) : []

        const merged = (() => {
          const m = new Map()

          arr.forEach(deptId => {
            const list = usersByDeptRef.current?.[String(deptId)] || []
            list.forEach(u => {
              if (!m.has(String(u.id))) m.set(String(u.id), u)
            })
          })

          return Array.from(m.values())
        })()

        const valid = new Set(merged.map(u => String(u.id)))

        return { ...prev, [key]: cur.filter(id => valid.has(String(id))) }
      })
    },
    [fetchUsersByDeptOnce]
  )

  const handlePicChange = useCallback((rowKey, userIds) => {
    const key = String(rowKey)
    const arr = Array.isArray(userIds) ? userIds.map(String) : []

    setPicByRow(prev => ({ ...prev, [key]: arr }))
  }, [])

  /* =========================================
   ✅ APQP PHASE STATES
========================================= */
  const [activePhase, setActivePhase] = useState(1) // 1..5

  const [checkedByRow, setCheckedByRow] = useState({}) // { [ma_id]: boolean }
  const [startDateApqp, setStartDateApqp] = useState({}) // { [ma_id]: dayjs|null }
  const [endDateApqp, setEndDateApqp] = useState({}) // { [ma_id]: dayjs|null }

  /* =========================================
   ✅ FETCH APQP PHASE BY mmpIds
   (ต้องมี state: const [mmpIds, setMmpIds] = useState([])
========================================= */
  useEffect(() => {
    if (!mmpIds || mmpIds.length === 0) {
      setApqpRows([])
      setCheckedByRow({})
      setStartDateApqp({})
      setEndDateApqp({})
      setDeptByRow({})
      setPicByRow({})
      setActivePhase(1)
      setApqpLoading(false)
      return
    }

    setApqpLoading(true)

    const controller = new AbortController()

    ;(async () => {
      try {
        const qs = encodeURIComponent(mmpIds.join(','))
        const url = `${APQP_PHASE_API}?mmp_id=${qs}&ip_id=${projectId}`

        const res = await fetch(url, { signal: controller.signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)

        const json = await res.json()
        const list = normalizeList(json)

        const map = new Map()

        ;(list || []).forEach(x => {
          const ma_id = Number(x?.ma_id ?? x?.apqp_id ?? x?.id)
          if (!ma_id) return

          const mpp_id = Number(x?.mpp_id ?? x?.phase_id ?? x?.phase ?? x?.mppId ?? 0) || null
          const ma_name = String(x?.ma_name ?? x?.apqp_name ?? x?.name ?? '').trim()
          const status = Number(x?.status ?? 0)

          const sd_id = x?.sd_id != null ? String(x.sd_id) : null
          const su_id = x?.su_id != null ? String(x.su_id) : null

          const startRaw = x?.ipid_start_date ?? x?.ipmp_start_date ?? x?.start_date ?? null
          const endRaw = x?.ipid_end_date ?? x?.ipmp_end_date ?? x?.end_date ?? null

          // ✅ normalize flag ให้ชัด
          const ipidStatusFlg = String(x?.ipid_status_flg ?? '')
            .trim()
            .toLowerCase()

          const k = String(ma_id)

          if (!map.has(k)) {
            map.set(k, {
              ma_id,
              mpp_id,
              ma_name,
              status,
              ipid_start_date: startRaw,
              ipid_end_date: endRaw,
              sd_ids: sd_id ? [sd_id] : [],
              su_ids: su_id ? [su_id] : [],
              ipid_status_flg: ipidStatusFlg
            })
          } else {
            const cur = map.get(k)

            if (sd_id && !cur.sd_ids.includes(sd_id)) cur.sd_ids.push(sd_id)
            if (su_id && !cur.su_ids.includes(su_id)) cur.su_ids.push(su_id)

            cur.status = Math.max(Number(cur.status ?? 0), status)

            if (!cur.ipid_start_date && startRaw) cur.ipid_start_date = startRaw
            if (!cur.ipid_end_date && endRaw) cur.ipid_end_date = endRaw

            // ✅ ถ้ามี row ไหนเป็น sendbyphase ให้ถือค่านั้น
            if (ipidStatusFlg === 'sendbyphase') {
              cur.ipid_status_flg = 'sendbyphase'
            } else if (!cur.ipid_status_flg && ipidStatusFlg) {
              cur.ipid_status_flg = ipidStatusFlg
            }
          }
        })

        const rows = Array.from(map.values())
          .filter(r => r.mpp_id >= 1 && r.mpp_id <= 5 && r.ma_name)
          .sort((a, b) => a.mpp_id - b.mpp_id || a.ma_id - b.ma_id)

        setApqpRows(rows)

        // ✅ init checkbox/date/dep/pic จาก API
        const initChecked = {}
        const initStart = {}
        const initEnd = {}
        const initDept = {}
        const initPic = {}

        rows.forEach(r => {
          const key = String(r.ma_id)

          const hasSavedData =
            Number(r.status ?? 0) === 1 ||
            (Array.isArray(r.sd_ids) && r.sd_ids.length > 0) ||
            (Array.isArray(r.su_ids) && r.su_ids.length > 0) ||
            Boolean(r.ipid_start_date) ||
            Boolean(r.ipid_end_date)

          // ✅ ถ้ามีข้อมูลเดิม ให้ checkbox ขึ้น checked
          initChecked[key] = hasSavedData
          initStart[key] = hasSavedData && r.ipid_start_date ? dayjs(r.ipid_start_date) : null
          initEnd[key] = hasSavedData && r.ipid_end_date ? dayjs(r.ipid_end_date) : null
          initDept[key] = hasSavedData ? (Array.isArray(r.sd_ids) ? r.sd_ids.map(String) : []) : []
          initPic[key] = hasSavedData ? (Array.isArray(r.su_ids) ? r.su_ids.map(String) : []) : []
        })

        setCheckedByRow(initChecked)
        setStartDateApqp(initStart)
        setEndDateApqp(initEnd)
        setDeptByRow(initDept)
        setPicByRow(initPic)

        const deptIdsToLoad = Array.from(
          new Set(
            rows
              .flatMap(r => (Array.isArray(r.sd_ids) ? r.sd_ids : []))
              .map(String)
              .filter(Boolean)
          )
        )

        if (deptIdsToLoad.length > 0) {
          await Promise.all(deptIdsToLoad.map(id => fetchUsersByDeptOnce(id)))
        }

        setActivePhase(1)
      } catch (e) {
        if (e?.name !== 'AbortError') console.error('GetListAPQPPhase error:', e)
        setApqpRows([])
      } finally {
        setApqpLoading(false)
      }
    })()

    return () => controller.abort()
  }, [mmpIds, projectId, fetchUsersByDeptOnce])
  const apqpByPhase = useMemo(() => {
    const groups = { 1: [], 2: [], 3: [], 4: [], 5: [] }

    ;(apqpRows || []).forEach(r => {
      if (groups[r.mpp_id]) groups[r.mpp_id].push(r)
    })

    return groups
  }, [apqpRows])
  const isPhaseLocked = useCallback(phaseRows => {
    if (!Array.isArray(phaseRows) || phaseRows.length === 0) return false

    return phaseRows.some(
      r =>
        String(r?.ipid_status_flg ?? '')
          .trim()
          .toLowerCase() === 'sendbyphase'
    )
  }, [])

  const toggleRowChecked = useCallback(rowKey => {
    const key = String(rowKey)

    setCheckedByRow(prev => {
      const next = !Boolean(prev?.[key])

      if (!next) {
        setStartDateApqp(s => ({ ...s, [key]: null }))
        setEndDateApqp(s => ({ ...s, [key]: null }))
        setDeptByRow(s => ({ ...s, [key]: [] }))
        setPicByRow(s => ({ ...s, [key]: [] }))
      }

      return { ...prev, [key]: next }
    })
  }, [])

  const handleStartChange = useCallback((rowKey, v) => {
    const key = String(rowKey)

    setStartDateApqp(prev => ({ ...prev, [key]: v ?? null }))
  }, [])

  const handleEndChange = useCallback((rowKey, v) => {
    const key = String(rowKey)

    setEndDateApqp(prev => ({ ...prev, [key]: v ?? null }))
  }, [])

  /* =========================================
   ✅ PHASE META
========================================= */
  const PHASE_META = {
    1: {
      title: 'Phase 1 Planning & Define Program',
      desc: 'Define start/end date for each Planning & Define Program ( กำหนดวันเริ่ม - จบของแต่ละกิจกรรม เเละผู้รับผิดชอบ )'
    },
    2: {
      title: 'Phase 2 Product Design & Development Verification',
      desc: 'Define start/end date for each Product Design & Development Verification ( กำหนดวันเริ่ม - จบของแต่ละกิจกรรม เเละผู้รับผิดชอบ )'
    },
    3: {
      title: 'Phase 3 Process Design & Development Verification For SOP condition',
      desc: 'Define start/end date for each Process Design & Development Verification For SOP condition ( กำหนดวันเริ่ม - จบของแต่ละกิจกรรม เเละผู้รับผิดชอบ )'
    },
    4: {
      title: 'Phase 4 Product and Process Validation',
      desc: 'Define start/end date for each Product and Process Validation ( กำหนดวันเริ่ม - จบของแต่ละกิจกรรม เเละผู้รับผิดชอบ )'
    },
    5: {
      title: 'Phase 5 Feedback, Assessment, and Corrective Action',
      desc: 'Define start/end date for each Feedback, Assessment, and Corrective Action ( กำหนดวันเริ่ม - จบของแต่ละกิจกรรม เเละผู้รับผิดชอบ )'
    }
  }

  /* =========================================
   ✅ DATE HELPERS (native date input)
========================================= */
  // const fromInputDatePpap = (s, dayjs) => (!s ? null : dayjs(s, 'YYYY-MM-DD'))

  // const toInputDate = d => (d ? dayjs(d).format('YYYY-MM-DD') : '')
  // const fromInputDatePpap = v => (v ? dayjs(v) : null)
  // ✅ รับได้ทั้ง dayjs | Date | string | null
  const toInputDatePpap = v => {
    if (!v) return ''
    const d = dayjs(v)

    return d.isValid() ? d.format('YYYY-MM-DD') : ''
  }

  const fromInputDatePpap = v => {
    if (!v) return null
    const d = dayjs(v) // v = 'YYYY-MM-DD'

    return d.isValid() ? d : null
  }

  const rowDisabledStyle = { opacity: 0.55, background: '#fafbff' }
  const DateCell = React.memo(function DateCell({ value, onChange, min, max, placeholder = 'DD/MM/YYYY', disabled }) {
    const [open, setOpen] = React.useState(false)

    return (
      <div
        style={{
          width: 180,
          cursor: disabled ? 'not-allowed' : 'pointer'
        }}
        onClick={() => {
          if (!disabled) setOpen(true)
        }}
      >
        <DatePicker
          open={open}
          onClose={() => setOpen(false)}
          value={value ? dayjs(value) : null}
          onChange={newVal => {
            const next = newVal ? newVal.toDate() : null
            onChange?.(next)
          }}
          format='DD/MM/YYYY'
          minDate={min ? dayjs(min) : undefined}
          maxDate={max ? dayjs(max) : undefined}
          disabled={disabled}
          slotProps={{
            textField: {
              size: 'small',
              placeholder,
              fullWidth: true,
              onClick: e => {
                e.stopPropagation()
                if (!disabled) setOpen(true)
              },
              sx: {
                '& .MuiOutlinedInput-root': {
                  height: 40,
                  borderRadius: 2.5,
                  backgroundColor: disabled ? '#f5f7fb' : '#fff',
                  '& fieldset': { borderColor: '#cfd7e6' },
                  '&:hover fieldset': { borderColor: '#a9b6cc' },
                  '&.Mui-focused fieldset': {
                    borderColor: '#1976d2',
                    borderWidth: 2
                  }
                },
                '& input': {
                  fontSize: 14,
                  fontWeight: 700,
                  color: disabled ? '#9aa6bf' : '#1f2a44'
                }
              }
            },
            popper: {
              sx: {
                zIndex: theme => theme.zIndex.modal + 200
              }
            }
          }}
        />
      </div>
    )
  })
  /* =========================================
   ✅ ApqpRow (Department + User usable)
========================================= */
  const ApqpRow = React.memo(function ApqpRow({
    r,
    rowNo,
    checked,
    disabled,
    phaseLocked,

    deptArr,
    deptOptions,
    deptNameMap,
    loadingDept,
    deptError,
    onDeptChange,

    userOptions,
    loadingUser,
    selectedUser,
    onUserChange,

    startValue,
    endValue,
    onToggleChecked,
    onStartChange,
    onEndChange
  }) {
    const [localDept, setLocalDept] = useState(Array.isArray(deptArr) ? deptArr.map(String) : [])
    const [localStart, setLocalStart] = useState(startValue || null)
    const [localEnd, setLocalEnd] = useState(endValue || null)
    const [deptAnchorEl, setDeptAnchorEl] = useState(null)
    const [userAnchorEl, setUserAnchorEl] = useState(null)
    useEffect(() => setLocalDept(Array.isArray(deptArr) ? deptArr.map(String) : []), [deptArr])
    useEffect(() => setLocalStart(startValue || null), [startValue])
    useEffect(() => setLocalEnd(endValue || null), [endValue])
    // ✅ สำคัญ: MUI DatePicker ใช้ Date/Dayjs ไม่ใช่ string
    const startMax = localEnd ? localEnd : undefined // maxDate
    const endMin = localStart ? localStart : undefined // minDate
    const toggleDept = id => {
      if (phaseLocked || disabled || loadingDept) return

      const v = String(id)

      setLocalDept(prev => {
        const arr = Array.isArray(prev) ? prev : []
        const active = arr.includes(v)

        const next = active ? arr.filter(x => x !== v) : [...arr, v]

        // ✅ ส่งค่าออกไป parent (เหมือนของเดิม)
        onDeptChange?.(rowNo, next)

        return next
      })
    }
    // ===== (dept/user logic ของเดิมโธมัสใส่ไว้ตามเดิมได้เลย) =====
    const selectedDeptItems = useMemo(() => {
      const arr = Array.isArray(localDept) ? localDept.map(String) : []
      if (!arr.length) return []
      return arr.map(id => ({ id, label: deptNameMap?.[id] || id }))
    }, [localDept, deptNameMap])
    const selectedUserItems = useMemo(() => {
      const ids = Array.isArray(selectedUser) ? selectedUser.map(String) : []
      if (!ids.length) return []
      const map = new Map((userOptions || []).map(u => [String(u.id), u]))
      return ids.map(id => map.get(id)).filter(Boolean)
    }, [selectedUser, userOptions])
    return (
      <tr style={{ ...(disabled ? rowDisabledStyle : {}) }}>
        <td style={{ textAlign: 'center' }}>
          <Checkbox color='primary' checked={checked} onChange={() => onToggleChecked(rowNo)} disabled={phaseLocked} />
        </td>
        <td style={{ textAlign: 'center', fontWeight: 800, display: 'none' }}>{rowNo}</td>
        <td title={r.ma_name}>{r.ma_name?.length > 30 ? `${r.ma_name.slice(0, 30)}...` : r.ma_name}</td>
        {/* ===== Department (multi, ไม่ปิดเมนู) ===== */}
        <td align='center' style={{ padding: 6 }}>
          <TextField
            size='small'
            value=''
            placeholder={loadingDept ? 'Loading...' : selectedDeptItems.length ? '' : 'เลือก Department'}
            inputProps={{ readOnly: true }}
            disabled={phaseLocked || disabled || loadingDept}
            onClick={e => {
              if (!disabled && !loadingDept) setDeptAnchorEl(e.currentTarget)
            }}
            InputProps={{
              startAdornment: selectedDeptItems.length ? (
                <InputAdornment position='start'>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.8,
                      flexWrap: 'nowrap', // ✅ เรียงแนวนอน
                      overflowX: 'auto', // ✅ เลือกหลายอันแล้วเลื่อนได้
                      maxWidth: 170, // ✅ กันล้น
                      py: 0.2
                    }}
                    onMouseDown={e => {
                      e.preventDefault()
                      e.stopPropagation()
                    }}
                  >
                    {selectedDeptItems.map(d => (
                      <Chip
                        key={d.id}
                        label={d.label}
                        size='small'
                        sx={{ height: 28, borderRadius: 999, fontWeight: 700, bgcolor: '#f1f1f1' }}
                      />
                    ))}
                  </Box>
                </InputAdornment>
              ) : null
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                height: 'auto',
                width: 200,
                minHeight: 40,
                borderRadius: 1,
                backgroundColor: '#fff'
              },
              '& input': { width: 1, minWidth: 10 }
            }}
          />

          <Menu
            anchorEl={deptAnchorEl}
            open={Boolean(deptAnchorEl)}
            onClose={(e, reason) => {
              if (reason === 'escapeKeyDown' || reason === 'backdropClick') setDeptAnchorEl(null)
            }}
            disableAutoFocusItem
            MenuListProps={{
              onMouseDown: e => e.stopPropagation(),
              onClick: e => e.stopPropagation()
            }}
            PaperProps={{ sx: { mt: 1, width: 560, maxWidth: '92vw', borderRadius: 2, overflow: 'hidden' } }}
          >
            <Box sx={{ px: 2, py: 1.5, bgcolor: '#c4d5f0ff', borderBottom: '1px solid #dbe7ff' }}>
              <Typography sx={{ fontSize: 14, fontWeight: 500, color: '#4b667aff' }}>Select Department</Typography>
              {deptError ? (
                <Typography sx={{ fontSize: 12, color: '#c62828', mt: 0.3 }}>{String(deptError)}</Typography>
              ) : null}
            </Box>

            <Box
              sx={{
                p: 1.5,
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                gap: 0.8,
                maxHeight: 360,
                overflowY: 'auto'
              }}
            >
              {deptOptions?.length === 0 ? (
                <Typography sx={{ gridColumn: '1 / -1', p: 1, fontSize: 13 }}>No department</Typography>
              ) : (
                deptOptions.map(d => {
                  const id = String(d.sd_id ?? d.id)
                  const label = d.sd_dept_aname ?? d.name ?? id
                  const active = localDept.includes(id)

                  return (
                    <Box
                      key={id}
                      onMouseDown={e => {
                        e.preventDefault()
                        e.stopPropagation()
                      }}
                      onClick={e => {
                        e.preventDefault()
                        e.stopPropagation()
                        toggleDept(id)
                      }}
                      sx={{
                        px: 1,
                        py: 1.7,
                        borderRadius: 1.5,
                        cursor: 'pointer',
                        userSelect: 'none',
                        border: active ? '1px solid #78b0d6ff' : '1px solid transparent',
                        bgcolor: active ? 'rgba(25, 118, 210, 0.19)' : 'transparent',
                        '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.06)' },
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.6
                      }}
                    >
                      <Checkbox
                        checked={active}
                        size='small'
                        sx={{ p: 0 }}
                        onMouseDown={e => {
                          e.preventDefault()
                          e.stopPropagation()
                        }}
                        onClick={e => {
                          e.preventDefault()
                          e.stopPropagation()
                          toggleDept(id)
                        }}
                      />
                      <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#1f2a44' }}>{label}</Typography>
                    </Box>
                  )
                })
              )}
            </Box>
          </Menu>
        </td>

        {/* ===== PIC (multi) ===== */}
        <td align='center' style={{ padding: 6 }}>
          <TextField
            size='small'
            value=''
            placeholder={
              !localDept.length
                ? 'เลือก Department ก่อน'
                : loadingUser
                  ? 'Loading...'
                  : selectedUserItems.length
                    ? ''
                    : 'เลือก PIC'
            }
            inputProps={{ readOnly: true }}
            disabled={phaseLocked || disabled || loadingUser || !localDept.length}
            onClick={e => {
              if (phaseLocked || disabled || loadingUser || !localDept.length) return
              setUserAnchorEl(e.currentTarget)
            }}
            InputProps={{
              startAdornment: selectedUserItems.length ? (
                <InputAdornment position='start' sx={{ mr: 0.5 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.8,
                      flexWrap: 'nowrap',
                      overflowX: 'auto',
                      maxWidth: 170,
                      py: 0.2
                    }}
                    onMouseDown={e => {
                      e.preventDefault()
                      e.stopPropagation()
                    }}
                  >
                    {selectedUserItems.map(u => (
                      <Chip
                        key={String(u.id)}
                        avatar={
                          <CustomAvatar
                            src={`https://intranet.tbkk.co.th/employee_photos/${u.employeeID}.jpg`}
                            size={30}
                          />
                        }
                        label={u.employeeID} // หรือใช้ชื่อ: u.label
                        size='small'
                        sx={{ height: 28, borderRadius: 999, fontWeight: 700 }}
                      />
                    ))}
                  </Box>
                </InputAdornment>
              ) : null
            }}
            sx={{
              width: 200,
              '& .MuiOutlinedInput-root': {
                height: 'auto',
                minHeight: 40,
                borderRadius: 1,
                backgroundColor: disabled ? '#f5f7fb' : '#fff',
                '& fieldset': { borderColor: '#cfd7e6' },
                '&:hover fieldset': { borderColor: '#a9b6cc' },
                '&.Mui-focused fieldset': { borderColor: '#1976d2', borderWidth: 2 }
              },
              '& input': { padding: '10px 12px', width: 1, minWidth: 10 }
            }}
          />

          <Menu
            anchorEl={userAnchorEl}
            open={Boolean(userAnchorEl)}
            onClose={(e, reason) => {
              if (reason === 'escapeKeyDown' || reason === 'backdropClick') setUserAnchorEl(null)
            }}
            disableAutoFocusItem
            MenuListProps={{
              onMouseDown: e => e.stopPropagation(),
              onClick: e => e.stopPropagation()
            }}
            PaperProps={{ sx: { mt: 1, width: 640, maxWidth: '92vw', borderRadius: 2, overflow: 'hidden' } }}
          >
            <Box sx={{ px: 2, py: 1.5, bgcolor: '#c4d5f0ff', borderBottom: '1px solid #dbe7ff' }}>
              <Typography sx={{ fontSize: 14, fontWeight: 500, color: '#4b667aff' }}>Select User</Typography>
            </Box>

            <Box
              sx={{
                p: 1.5,
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 0.8,
                maxHeight: 280,
                overflowY: 'auto'
              }}
            >
              {loadingUser ? (
                <Typography sx={{ gridColumn: '1 / -1', p: 1, fontSize: 13 }}>Loading...</Typography>
              ) : (userOptions || []).length === 0 ? (
                <Typography sx={{ gridColumn: '1 / -1', p: 1, fontSize: 13 }}>ไม่พบ User</Typography>
              ) : (
                (userOptions || []).map(u => {
                  const id = String(u.id)
                  const cur = Array.isArray(selectedUser) ? selectedUser.map(String) : []
                  const active = cur.includes(id)

                  const toggleUser = () => {
                    const next = active ? cur.filter(x => x !== id) : [...cur, id]
                    onUserChange?.(rowNo, next)
                  }

                  return (
                    <Box
                      key={id}
                      onMouseDown={e => {
                        e.preventDefault()
                        e.stopPropagation()
                      }}
                      onClick={e => {
                        e.preventDefault()
                        e.stopPropagation()
                        toggleUser()
                      }}
                      sx={{
                        px: 1,
                        py: 1.9,
                        borderRadius: 1.5,
                        cursor: 'pointer',
                        userSelect: 'none',
                        border: active ? '1px solid #1976d2' : '1px solid transparent',
                        bgcolor: active ? 'rgba(25,118,210,0.08)' : 'transparent',
                        '&:hover': { bgcolor: 'rgba(0,0,0,0.04)' },
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.0
                      }}
                    >
                      <Checkbox
                        checked={active}
                        size='small'
                        sx={{ p: 0 }}
                        onMouseDown={e => {
                          e.preventDefault()
                          e.stopPropagation()
                        }}
                        onClick={e => {
                          e.preventDefault()
                          e.stopPropagation()
                          toggleUser()
                        }}
                      />

                      <CustomAvatar src={`https://intranet.tbkk.co.th/employee_photos/${u.employeeID}.jpg`} size={35} />

                      <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#1f2a44', lineHeight: 1.1 }} noWrap>
                          {u.label || id}
                        </Typography>

                        {u.department ? (
                          <Typography sx={{ fontSize: 11, color: '#6b7a99' }} noWrap>
                            {u.employeeID || '-'} ({u.department || '-'})
                          </Typography>
                        ) : null}
                      </Box>
                    </Box>
                  )
                })
              )}
            </Box>
          </Menu>
        </td>
        <td style={{ textAlign: 'center', fontWeight: 800, display: 'none' }}>{rowNo}</td>

        {/* ===== Department (ของเดิมโธมัส) ===== */}
        {/* ... */}

        {/* ===== PIC (ของเดิมโธมัส) ===== */}
        {/* ... */}

        {/* ===== ✅ START DATE ===== */}
        <td align='center' style={{ padding: 6 }}>
          <DateCell
            value={localStart}
            max={startMax}
            disabled={disabled}
            onChange={next => {
              // ✅ lock: Start ห้ามมากกว่า End
              if (next && localEnd) {
                if (dayjs(next).isAfter(dayjs(localEnd), 'day')) return
              }
              setLocalStart(next)
              onStartChange?.(rowNo, next)
            }}
          />
        </td>

        {/* ===== ✅ END DATE ===== */}
        <td align='center' style={{ padding: 6 }}>
          <DateCell
            value={localEnd}
            min={endMin}
            disabled={disabled}
            onChange={next => {
              // ✅ lock: End ห้ามก่อน Start
              if (next && localStart) {
                if (dayjs(next).isBefore(dayjs(localStart), 'day')) return
              }
              setLocalEnd(next)
              onEndChange?.(rowNo, next)
            }}
          />
        </td>
      </tr>
    )
  })
  /* =========================================
   ✅ PhaseCardWizard (ใช้งาน dept/user ได้)
  ========================================= */
  const PhaseCardWizard = React.memo(function PhaseCardWizard({ phaseId, rows, loading, phaseLocked }) {
    const meta = PHASE_META[phaseId]

    return (
      <Card
        sx={{
          borderRadius: 3,
          border: '1px solid #e6eefb',
          background: 'linear-gradient(180deg,#fbfdff 0%,#f6f9ff 100%)',
          boxShadow: '0 10px 25px rgba(31,79,122,0.06)',
          mb: 2.5
        }}
      >
        <Box sx={{ p: 2.8 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 2.4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2 }}>
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#1f4f7a'
                }}
              >
                <i className='ri-file-list-3-line' style={{ fontSize: 22, color: '#ffffff' }} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 18, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                  {meta?.title}
                </Typography>
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>{meta?.desc}</Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              <Chip
                label={`Phase ${phaseId} / 5`}
                sx={{ fontWeight: 700, fontSize: '15px', height: '43px', background: '#1f4f7a', color: '#ffffffff' }}
              />
            </Box>
          </Box>
          <Box sx={{ alignItems: 'right', gap: 1.2 }}>
            {phaseLocked && (
              <Box
                sx={{
                  mb: 2,
                  px: 2,
                  py: 3,
                  borderRadius: 2,
                  background: '#fff7e6',
                  border: '1px solid #ffd591',
                  display: 'flex',
                  alignItems: 'right',
                  gap: 1.2
                }}
              >
                <i className='ri-lock-2-fill' style={{ fontSize: 18, color: '#ec9617' }} />
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#ec9617' }}>
                  This phase has been locked because it was already sent by phase. You can only use Back or Next.
                </Typography>
              </Box>
            )}
          </Box>
          <Box sx={{ border: '1px solid #e0e0e0', borderRadius: 2.5, overflow: 'hidden', background: '#fff' }}>
            <table className={tableStyles.table} style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead style={{ background: '#eef3ff' }}>
                <tr>
                  <th
                    style={{
                      width: 40,
                      fontSize: 20,
                      textAlign: 'center',
                      background: '#2f6ec6ff',
                      color: '#fff'
                    }}
                  >
                    ✓
                  </th>
                  <th
                    style={{
                      background: '#012044',
                      color: '#fff',
                      fontWeight: 600,
                      textAlign: 'center',
                      display: 'none'
                    }}
                  >
                    APQP ID
                  </th>
                  <th style={{ background: '#012044', color: '#fff', fontWeight: 600 }}>APQP Name</th>
                  <th style={{ background: '#012044', color: '#fff', fontWeight: 600, textAlign: 'center' }}>
                    Department
                  </th>
                  <th style={{ background: '#012044', color: '#fff', fontWeight: 600, textAlign: 'center' }}>PIC</th>
                  <th style={{ background: '#012044', color: '#fff', fontWeight: 600, textAlign: 'center' }}>
                    Start Date
                  </th>
                  <th style={{ background: '#012044', color: '#fff', fontWeight: 600, textAlign: 'center' }}>
                    End Date
                  </th>
                </tr>
              </thead>

              <tbody>
                {(loading ? [] : rows || []).map(r => {
                  const rowKey = String(r.ma_id)
                  const dArr = Array.isArray(deptByRow?.[rowKey]) ? deptByRow[rowKey].map(String) : []
                  const selectedUser = Array.isArray(picByRow?.[rowKey]) ? picByRow[rowKey].map(String) : []
                  const startVal = startDateApqp?.[rowKey] || null
                  const endVal = endDateApqp?.[rowKey] || null
                  const hasSavedData =
                    Number(r?.status ?? 0) === 1 ||
                    dArr.length > 0 ||
                    selectedUser.length > 0 ||
                    Boolean(startVal) ||
                    Boolean(endVal)
                  // ✅ ถ้ามีข้อมูลเดิม ต้องโชว์ checked
                  const ck = Boolean(checkedByRow?.[rowKey]) || hasSavedData
                  // ✅ lock field ทั้งแถวเมื่อ phaseLocked
                  const disabled = phaseLocked || !ck
                  const mergedUsers = (() => {
                    const m = new Map()
                    dArr.forEach(deptId => {
                      const list = usersByDept?.[deptId] || []
                      list.forEach(u => {
                        if (!m.has(String(u.id))) m.set(String(u.id), u)
                      })
                    })
                    return Array.from(m.values())
                  })()
                  const loadingUser =
                    !phaseLocked &&
                    dArr.length > 0 &&
                    dArr.some(deptId => Boolean(usersLoadingByDept?.[deptId])) &&
                    mergedUsers.length === 0

                  return (
                    <ApqpRow
                      key={rowKey}
                      r={r}
                      rowNo={rowKey}
                      checked={ck}
                      disabled={disabled}
                      phaseLocked={phaseLocked}
                      deptArr={dArr}
                      deptOptions={deptOptions}
                      deptNameMap={deptNameMap}
                      loadingDept={deptLoading}
                      deptError={deptError}
                      onDeptChange={handleDeptChange}
                      userOptions={mergedUsers}
                      loadingUser={loadingUser}
                      selectedUser={selectedUser}
                      onUserChange={handlePicChange}
                      startValue={startVal}
                      endValue={endVal}
                      onToggleChecked={toggleRowChecked}
                      onStartChange={handleStartChange}
                      onEndChange={handleEndChange}
                    />
                  )
                })}

                {!loading && (!rows || rows.length === 0) ? (
                  <tr>
                    <td colSpan={7} style={{ padding: 14, textAlign: 'center', color: '#6b7a99', fontWeight: 700 }}>
                      No data in this phase ( ไม่มีรายการในเฟสนี้ )
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>

            {loading ? (
              <Box sx={{ p: 2 }}>
                <Typography sx={{ fontSize: 13, color: '#6b7a99' }}>Loading... (กำลังโหลด)</Typography>
              </Box>
            ) : null}
          </Box>
        </Box>
      </Card>
    )
  })
  const INSERT_STEP3_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/InsertProjectStep3'
  const [savingStep3, setSavingStep3] = useState(false)
  // =========================
  // API + helpers
  // =========================
  const PPAP_STEP4_API = 'http://192.168.161.79:5010/apiTrackingSystem/managePPAP/GetListPPAPStep4'
  // =========================
  // States (PPAP Step4)
  // =========================
  const USER_BY_DEPT_PPAP_API = 'http://192.168.161.79:5010/apiTrackingSystem/user/GetUserByDepartment'
  // ====== helpers ======
  const normalizeListPpap = json =>
    Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : Array.isArray(json?.rows) ? json.rows : []
  const DEPT_PPAP_API = 'http://192.168.161.79:5010/apiTrackingSystem/departments/ListDepartments'
  const [ppapItems, setPpapItems] = useState([]) // [{mpi_id, mpi_name, status}]
  const [ppapLoading, setPpapLoading] = useState(false)
  const [ppapError, setPpapError] = useState(null)
  const [usersByRowPpap, setUsersByRowPpap] = useState({}) // { [rowNo]: users[] }
  const [usersLoadingByRowPpap, setUsersLoadingByRowPpap] = useState({}) // { [rowNo]: boolean }
  const [startDatePpap, setStartDatePpap] = useState({}) // { [rowNo]: dayjs|null }
  const [endDatePpap, setEndDatePpap] = useState({}) // { [rowNo]: dayjs|null }
  const [deptByRowPpap, setDeptByRowPpap] = useState({}) // { [rowNo]: string[] }
  const [deptAnchorElByRowPpap, setDeptAnchorElByRowPpap] = useState({}) // { [rowNo]: HTMLElement|null }
  const [deptLoadingPpap, setDeptLoadingPpap] = useState(false)
  const [deptOptionsPpap, setDeptOptionsPpap] = useState([]) // [{sd_id, sd_dept_aname, sd_name}]
  const [picByRowPpap, setPicByRowPpap] = useState({}) // { [rowNo]: string[] }  ✅ multiple
  const [picAnchorElByRowPpap, setPicAnchorElByRowPpap] = useState({})
  const [checkedByRowPpap, setCheckedByRowPpap] = useState({}) // { [rowNo]: boolean }
  const toggleRowCheckedPpap = useCallback(rowNo => {
    const key = String(rowNo)

    setCheckedByRowPpap(prev => {
      const next = !Boolean(prev?.[key])

      // ✅ ถ้ากำลัง "ปิด" (next=false) => เคลียร์ค่าทั้งแถว
      if (!next) {
        setDeptByRowPpap(s => ({ ...s, [key]: [] }))
        setPicByRowPpap(s => ({ ...s, [key]: [] }))
        setStartDatePpap(s => ({ ...s, [key]: null }))
        setEndDatePpap(s => ({ ...s, [key]: null }))

        // ✅ ปิดเมนูค้าง (กัน UI ค้าง)
        closeDeptMenuPpap?.(key)
        closePicMenuPpap?.(key)
      }

      return { ...prev, [key]: next }
    })
  }, [])
  useEffect(() => {
    const controller = new AbortController()

    ;(async () => {
      setDeptLoadingPpap(true)

      try {
        const res = await fetch(DEPT_PPAP_API, { signal: controller.signal })

        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()
        const list = normalizeListPpap(json)

        const mapped = list
          .map(d => {
            const sd_id = String(d?.sd_id ?? d?.id ?? '').trim()
            const sd_dept_aname = String(d?.sd_dept_aname ?? d?.sd_dept_name ?? d?.name ?? '').trim()
            const sd_name = String(d?.sd_name ?? '').trim()

            if (!sd_id || !sd_dept_aname) return null

            return { sd_id, sd_dept_aname, sd_name }
          })
          .filter(Boolean)

        setDeptOptionsPpap(mapped)
      } catch (e) {
        if (e.name !== 'AbortError') {
          console.error('fetch deptOptionsPpap error:', e)
        }

        setDeptOptionsPpap([])
      } finally {
        setDeptLoadingPpap(false)
      }
    })()

    return () => controller.abort()
  }, [])

  // ====== cache refs (กันยิงซ้ำ + ไม่ทำให้ re-render) ======
  const usersByDeptRefPpap = useRef({}) // { [sd_id]: users[] }
  const inFlightRefPpap = useRef({}) // { [sd_id]: Promise<users[]> }
  const openDeptMenuPpap = useCallback((rowNo, el) => {
    setDeptAnchorElByRowPpap(prev => ({ ...prev, [rowNo]: el }))
  }, [])

  const closeDeptMenuPpap = useCallback(rowNo => {
    setDeptAnchorElByRowPpap(prev => ({ ...prev, [rowNo]: null }))
  }, [])

  const openPicMenuPpap = useCallback((rowNo, el) => {
    setPicAnchorElByRowPpap(prev => ({ ...prev, [rowNo]: el }))
  }, [])

  const closePicMenuPpap = useCallback(rowNo => {
    setPicAnchorElByRowPpap(prev => ({ ...prev, [rowNo]: null }))
  }, [])

  const fetchUsersByDepartmentPpap = useCallback(async sd_id => {
    const deptId = String(sd_id ?? '').trim()

    if (!deptId) return []

    // ✅ cache hit เฉพาะกรณีมี user จริง
    const cached = usersByDeptRefPpap.current[deptId]

    if (Array.isArray(cached) && cached.length > 0) {
      return cached
    }

    // ✅ in-flight dedupe
    if (inFlightRefPpap.current[deptId]) {
      return inFlightRefPpap.current[deptId]
    }

    const p = (async () => {
      try {
        const res = await fetch(`${USER_BY_DEPT_PPAP_API}?sd_id=${encodeURIComponent(deptId)}`)

        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()

        const users = normalizeListPpap(json)
          .map(u => {
            const id = u?.id

            if (id == null) return null

            return {
              id: String(id),
              employeeID: String(u?.employeeID ?? '').trim(),
              firstName: String(u?.firstName ?? '').trim(),
              lastName: String(u?.lastName ?? '').trim(),
              department: String(u?.department_name ?? u?.department ?? '').trim()
            }
          })
          .filter(Boolean)

        // ✅ cache เฉพาะผลลัพธ์จริง
        usersByDeptRefPpap.current[deptId] = users

        return users
      } catch (e) {
        console.error('fetchUsersByDepartmentPpap error:', e)
        usersByDeptRefPpap.current[deptId] = []

        return []
      } finally {
        delete inFlightRefPpap.current[deptId]
      }
    })()

    inFlightRefPpap.current[deptId] = p

    return p
  }, [])

  // ====== load users for row (multi dept => unique users) ======
  const loadUsersForRowPpap = useCallback(
    async (rowNo, deptIds) => {
      const arr = Array.isArray(deptIds) ? deptIds.map(x => String(x).trim()).filter(Boolean) : []

      if (!arr.length) {
        setUsersByRowPpap(prev => ({ ...prev, [rowNo]: [] }))

        return
      }

      setUsersLoadingByRowPpap(prev => ({ ...prev, [rowNo]: true }))

      try {
        const results = await Promise.all(arr.map(fetchUsersByDepartmentPpap))

        const seen = new Set()
        const uniq = []

        for (const list of results) {
          for (const u of list) {
            const key = String(u.id)

            if (!seen.has(key)) {
              seen.add(key)
              uniq.push(u)
            }
          }
        }

        setUsersByRowPpap(prev => ({ ...prev, [rowNo]: uniq }))
      } finally {
        setUsersLoadingByRowPpap(prev => ({ ...prev, [rowNo]: false }))
      }
    },
    [fetchUsersByDepartmentPpap]
  )

  // ====== Dept change (reset PIC + load users) ======
  const handleChangeDeptPpap = useCallback(
    async (rowNo, deptIds) => {
      const arr = Array.isArray(deptIds) ? deptIds.map(x => String(x).trim()).filter(Boolean) : []

      setDeptByRowPpap(prev => ({ ...prev, [rowNo]: arr }))

      // ✅ reset PIC (แนะนำ)
      setPicByRowPpap(prev => ({ ...prev, [rowNo]: [] }))

      // ✅ reload users (multi dept)
      await loadUsersForRowPpap(rowNo, arr)
    },
    [loadUsersForRowPpap]
  )

  // ====== PIC change ======
  const handleChangePicPpap = useCallback((rowNo, picIds) => {
    const arr = Array.isArray(picIds) ? picIds.map(x => String(x).trim()).filter(Boolean) : []

    setPicByRowPpap(prev => ({ ...prev, [rowNo]: arr }))
  }, [])

  // =========================
  // build rowNo (เหมือนเดิมคุณ)
  // =========================
  const buildApqpNo = useCallback((mpi_id, index) => {
    // จะได้ 1.1 1.2 ... ตาม index (คุณใช้ `1.${index+1}` ใน UI)
    // ถ้าคุณอยากยึด mpi_id ก็ทำ `${mpi_id}.${index+1}` ได้
    return `1.${index + 1}`
  }, [])

  // =========================
  // FETCH: GetListPPAPStep4
  // =========================
  const fetchPpapStep4 = useCallback(
    async (mmm_id, signal) => {
      const modelId = Number(mmm_id)

      if (!modelId) {
        setPpapItems([])
        setCheckedByRowPpap({})
        setDeptByRowPpap({})
        setPicByRowPpap({})
        setStartDatePpap({})
        setEndDatePpap({})
        setUsersByRowPpap({})

        return
      }

      setPpapLoading(true)
      setPpapError(null)

      try {
        const url = `${PPAP_STEP4_API}?mmm_id=${encodeURIComponent(modelId)}&ip_id=${projectId}`
        const res = await fetch(url, { signal })

        if (!res.ok) throw new Error(`HTTP ${res.status}`)

        const json = await res.json()
        const list = normalizeListPpap(json) || []

        // ======================================================
        // ✅ GROUP BY mpi_id -> รวม su_id หลายคนให้เป็นแถวเดียว
        // ======================================================
        const byMpi = new Map() // mpi_id -> aggregate

        for (let i = 0; i < list.length; i++) {
          const x = list[i]
          const mpi_id = Number(x?.mpi_id ?? x?.id ?? 0)
          const mpi_name = String(x?.mpi_name ?? x?.name ?? '').trim()

          if (!mpi_id || !mpi_name) continue

          const status = Number(x?.status ?? 0)
          const sd_id = x?.sd_id == null ? null : String(x.sd_id)
          const su_id = x?.su_id == null ? null : String(x.su_id)

          const ipid_line_code = String(x?.ipid_line_code ?? '')
          const ipid_start_date = x?.ipid_start_date ?? null
          const ipid_end_date = x?.ipid_end_date ?? null

          if (!byMpi.has(mpi_id)) {
            byMpi.set(mpi_id, {
              mpi_id,
              mpi_name,
              status, // จะอัปเดตเป็น max
              sdSet: new Set(),
              suSet: new Set(),
              ipid_line_code,
              ipid_start_date,
              ipid_end_date,
              _firstIndex: i
            })
          }

          const agg = byMpi.get(mpi_id)

          // ✅ status: ถ้ามีหลาย record เอา 1 ชนะ 0
          agg.status = Math.max(Number(agg.status ?? 0), status)

          // ✅ รวม dept/pic เป็น unique list
          if (sd_id) agg.sdSet.add(String(sd_id))
          if (su_id) agg.suSet.add(String(su_id))

          // ✅ date: เก็บค่าแรกที่ไม่ null (ถ้าจะเอาล่าสุด เปลี่ยน logic ได้)
          if (!agg.ipid_start_date && ipid_start_date) agg.ipid_start_date = ipid_start_date
          if (!agg.ipid_end_date && ipid_end_date) agg.ipid_end_date = ipid_end_date
        }

        // ✅ แปลงกลับเป็น array ตามลำดับเดิม
        const mapped = Array.from(byMpi.values())
          .sort((a, b) => a._firstIndex - b._firstIndex)
          .map(a => ({
            mpi_id: a.mpi_id,
            mpi_name: a.mpi_name,
            status: Number(a.status ?? 0),

            // ✅ multi values
            sd_ids: Array.from(a.sdSet), // string[]
            su_ids: Array.from(a.suSet), // string[]

            ipid_line_code: a.ipid_line_code ?? '',
            ipid_start_date: a.ipid_start_date ?? null,
            ipid_end_date: a.ipid_end_date ?? null
          }))

        // ✅ ppapItems ใช้สำหรับ render table
        setPpapItems(
          mapped.map(m => ({
            mpi_id: m.mpi_id,
            mpi_name: m.mpi_name,
            status: m.status
          }))
        )

        // ✅ init states by rowNo
        const nextChecked = {}
        const nextDeptByRow = {}
        const nextPicByRow = {}
        const nextStart = {}
        const nextEnd = {}

        // ✅ เก็บ dept ids ไว้โหลด users
        const deptToLoadSet = new Set()

        mapped.forEach((item, index) => {
          const rowNo = buildApqpNo(item.mpi_id, index)
          const enabled = Number(item.status) === 1

          // ✅ status=1 -> checkbox เปิด
          nextChecked[rowNo] = enabled

          // ✅ status=1 -> dept/pic โชว์ค่าเดิม (multi chip)
          const deptArr = enabled ? item.sd_ids || [] : []
          const picArr = enabled ? item.su_ids || [] : []

          nextDeptByRow[rowNo] = deptArr
          nextPicByRow[rowNo] = picArr

          // ✅ dates
          nextStart[rowNo] = item.ipid_start_date ? dayjs(item.ipid_start_date) : null
          nextEnd[rowNo] = item.ipid_end_date ? dayjs(item.ipid_end_date) : null

          // ✅ dept ที่ต้องโหลด user
          deptArr.forEach(did => deptToLoadSet.add(String(did)))
        })

        setCheckedByRowPpap(nextChecked)
        setDeptByRowPpap(nextDeptByRow)
        setPicByRowPpap(nextPicByRow)
        setStartDatePpap(nextStart)
        setEndDatePpap(nextEnd)

        // ======================================================
        // ✅ โหลด users ของ dept ที่เกี่ยวข้อง -> ให้ PIC แสดงได้
        // ======================================================
        if (deptToLoadSet.size) {
          const deptIds = Array.from(deptToLoadSet)

          const usersByDept = await Promise.all(deptIds.map(fetchUsersByDepartmentPpap))

          const deptUsersMap = {}

          deptIds.forEach((did, idx) => {
            deptUsersMap[String(did)] = usersByDept[idx] || []
          })

          // ✅ usersByRowPpap ต่อแถว (รวม user จากหลาย dept แบบ unique)
          const nextUsersByRow = {}

          mapped.forEach((item, index) => {
            const rowNo = buildApqpNo(item.mpi_id, index)
            const deptArr = nextDeptByRow[rowNo] || []

            if (!deptArr.length) {
              nextUsersByRow[rowNo] = []

              return
            }

            const seen = new Set()
            const uniq = []

            for (const did of deptArr) {
              const users = deptUsersMap[String(did)] || []

              for (const u of users) {
                const key = String(u.id)

                if (!seen.has(key)) {
                  seen.add(key)
                  uniq.push(u)
                }
              }
            }

            nextUsersByRow[rowNo] = uniq
          })

          setUsersByRowPpap(prev => ({ ...prev, ...nextUsersByRow }))
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          console.error('fetchPpapStep4 error:', err)
          setPpapError(err)
          setPpapItems([])
        }
      } finally {
        setPpapLoading(false)
      }
    },
    [PPAP_STEP4_API, projectId, buildApqpNo, fetchUsersByDepartmentPpap]
  )

  useEffect(() => {
    const controller = new AbortController()
    // alert(modelId)
    const mmm_id = modelId || selectedModelId

    fetchPpapStep4(mmm_id, controller.signal)

    return () => controller.abort()
  }, [fetchPpapStep4])

  const PPAP_STEP4_SAVE_API = 'http://192.168.161.79:5010/apiTrackingSystem/managePPAP/InsertPPAPItemStep4'

  const PPAP_STEP4_DRAFT_API = 'http://192.168.161.79:5010/apiTrackingSystem/managePPAP/InsertPPAPItemStep4Draft'

  const toYmd = v => {
    try {
      if (!v) return null
      const d = dayjs(v)

      if (!d.isValid()) return null

      return d.format('YYYY-MM-DD')
    } catch {
      return null
    }
  }

  const [savingPpapStep4, setSavingPpapStep4] = useState(false)

  useEffect(() => {
    const init = {}

    ppapItems.forEach((item, index) => {
      const rowNo = buildApqpNo(item.mpi_id, index)

      init[rowNo] = Number(item?.status ?? 0) === 1
    })
    setCheckedByRowPpap(init)
  }, [ppapItems])

  const submitPpapStep4 = async mode => {
    if (savingPpapStep4) return

    const isSave = mode === 'save'
    const apiUrl = isSave ? PPAP_STEP4_SAVE_API : PPAP_STEP4_DRAFT_API

    // ✅ Confirm
    const confirm = await Swal.fire({
      icon: 'warning',
      title: isSave ? 'Confirm Save' : 'Confirm Draft',
      text: isSave ? 'ต้องการบันทึก PPAP Detail & Project หรือไม่?' : 'ต้องการบันทึก PPAP Detail เป็น Draft หรือไม่?',
      showCancelButton: true,
      confirmButtonText: 'Yes, Update',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
    })

    if (!confirm.isConfirmed) return

    try {
      setSavingPpapStep4(true)

      if (typeof showLoadingSwal === 'function') {
        showLoadingSwal('Saving...', isSave ? 'Saving PPAP Step 4' : 'Saving Draft PPAP Step 4')
      }

      // ✅ เลือกเฉพาะรายการที่ checked
      const picked = (ppapItems || []).filter((item, index) => {
        const rowNo = buildApqpNo(item.mpi_id, index)
        const defaultChecked = Number(item?.status ?? 0) === 1

        const checked = Boolean(
          Object.prototype.hasOwnProperty.call(checkedByRowPpap || {}, rowNo) ? checkedByRowPpap[rowNo] : defaultChecked
        )

        return checked === true
      })

      // ✅ ยอมให้ save ได้ แม้ไม่ได้เลือก PPAP เลย
      // Allow save even when no PPAP item is selected

      // ✅ Validate เฉพาะแถวที่เลือกเท่านั้น
      const missing = []

      picked.forEach(item => {
        const idx = (ppapItems || []).indexOf(item)
        const rowNo = buildApqpNo(item.mpi_id, idx)

        const name = String(item?.mpi_name ?? `Row ${idx + 1}`).trim()

        const deptArr = Array.isArray(deptByRowPpap?.[rowNo]) ? deptByRowPpap[rowNo] : []
        const picArr = Array.isArray(picByRowPpap?.[rowNo]) ? picByRowPpap[rowNo] : []

        const s = startDatePpap?.[rowNo]
        const ed = endDatePpap?.[rowNo]

        const fields = []

        if (!deptArr.length) fields.push('Department (แผนก)')
        if (!picArr.length) fields.push('PIC (ผู้รับผิดชอบ)')
        if (!toYmd(s)) fields.push('Start Date (วันเริ่ม)')
        if (!toYmd(ed)) fields.push('End Date (วันจบ)')

        const sYmd = toYmd(s)
        const eYmd = toYmd(ed)

        if (sYmd && eYmd && eYmd < sYmd) {
          fields.push('End Date ต้องมากกว่าหรือเท่ากับ Start Date')
        }

        if (fields.length) missing.push({ name, fields })
      })

      if (missing.length > 0) {
        const html = `
        <div style="text-align:left; line-height:1.6;">
          <div style="font-weight:700; margin-bottom:8px;">
            พบข้อมูลว่าง (Missing fields) กรุณากรอกให้ครบ:
          </div>
          <ul style="margin:0; padding-left:18px;">
            ${missing
              .map(m => `<li><b>${m.name}</b> : ${m.fields.map(f => `<span>${f}</span>`).join(', ')}</li>`)
              .join('')}
          </ul>
        </div>
      `

        await Swal.fire({
          icon: 'warning',
          title: 'กรอกข้อมูลไม่ครบ',
          html,
          confirmButtonText: 'OK',
          showConfirmButton: true,
          allowOutsideClick: false,
          allowEscapeKey: false,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
        })

        return
      }

      // ✅ payload: ถ้าไม่เลือกอะไรเลย จะส่ง array ว่างได้
      const payload = {
        ip_id: Number(projectId),

        ipi_name: picked.map(x => String(x?.mpi_name ?? '').trim()),

        sd_id: picked.map(item => {
          const rowNo = buildApqpNo(item.mpi_id, (ppapItems || []).indexOf(item))
          const deptArr = Array.isArray(deptByRowPpap?.[rowNo]) ? deptByRowPpap[rowNo].map(String) : []
          return deptArr.length ? deptArr.join(',') : null
        }),

        ipid_line_code: picked.map(() => null),

        su_id: picked.map(item => {
          const rowNo = buildApqpNo(item.mpi_id, (ppapItems || []).indexOf(item))
          const picArr = Array.isArray(picByRowPpap?.[rowNo]) ? picByRowPpap[rowNo].map(String) : []
          return picArr.length ? picArr.join(',') : null
        }),

        ipid_start_date: picked.map(item => {
          const rowNo = buildApqpNo(item.mpi_id, (ppapItems || []).indexOf(item))
          return toYmd(startDatePpap?.[rowNo])
        }),

        ipid_end_date: picked.map(item => {
          const rowNo = buildApqpNo(item.mpi_id, (ppapItems || []).indexOf(item))
          return toYmd(endDatePpap?.[rowNo])
        }),

        created_by: user?.employeeID || ''
      }

      // console.log('submitPpapStep4 payload =>', payload)

      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const text = await res.text().catch(() => '')

      if (!res.ok) throw new Error(`PPAP Step4 failed: HTTP ${res.status} ${text}`)

      await Swal.fire({
        icon: 'success',
        title: 'Success',
        text: isSave ? 'บันทึกข้อมูล PPAP สำเร็จแล้ว' : 'บันทึกเป็น Draft สำเร็จแล้ว',
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
      })

      setPageMode('list')

      if (typeof refetchTable === 'function') {
        setTimeout(() => {
          try {
            refetchTable()
          } catch (err) {
            console.error('refetchTable error =>', err)
          }
        }, 0)
      }
    } catch (err) {
      console.error('submitPpapStep4 error =>', err)

      await Swal.fire({
        icon: 'error',
        title: 'Save failed',
        text: err?.message || 'กรุณาตรวจสอบข้อมูล',
        confirmButtonText: 'OK',
        showConfirmButton: true,
        allowOutsideClick: false,
        allowEscapeKey: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
      })
    } finally {
      setSavingPpapStep4(false)
      Swal.close()
    }
  }
  // ===============================
  // ✅ Status Filter
  // ===============================
  // ===============================
  // ✅ Status Filter (ตามรูป)
  // ===============================
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'added' | 'inprogress' | 'cancel' | 'finished'
  // ✅ normalize ให้คืนค่าเป็น key มาตรฐานเท่านั้น (ตรงกับข้อความในรูป)
  const normalizeStatus = v => {
    const raw = String(v ?? '')
      .trim()
      .toLowerCase()

    // ---- New Project ----
    if (raw.includes('new project') || raw.includes('waiting setup master') || raw.includes('waiting setup'))
      return 'added'

    // ---- In Progress ----
    if (raw.includes('in progress') || raw.includes('project is in progress') || raw.includes('progress'))
      return 'inprogress'

    // ---- Finished ----
    if (raw.includes('finished') || raw.includes('finish') || raw.includes('completed') || raw.includes('done'))
      return 'finished'

    // ---- Cancel ----
    if (raw.includes('cancel')) return 'cancel'

    // fallback: ถ้า data เก็บเป็น key อยู่แล้ว
    if (raw === 'added' || raw === 'inprogress' || raw === 'finished' || raw === 'cancel') return raw

    return '' // unknown
  }

  // ✅ คำนวณ count ของแต่ละสถานะ (ใช้โชว์บน pill + ใช้ disable ได้)
  const statusCounts = useMemo(() => {
    const base = { all: 0, added: 0, inprogress: 0, cancel: 0, finished: 0 }
    for (const r of rowsData || []) {
      base.all += 1
      const k = normalizeStatus(r?.statusProject)
      if (k && base[k] !== undefined) base[k] += 1
    }
    return base
  }, [rowsData])

  // ✅ คลิก status (กดซ้ำ = กลับ all)
  const handleClickStatus = key => {
    const next = statusFilter === key ? 'all' : key

    // ถ้าเลือก all → ไม่ต้องเช็ค
    if (next === 'all') {
      setStatusFilter('all')

      return
    }

    // ✅ กันกรณีไม่มีข้อมูลจริง (ป้องกันกดแล้วตารางว่างแบบงง)
    const hasData = (rowsData || []).some(r => normalizeStatus(r?.statusProject) === next)

    if (!hasData) {
      Swal.fire({
        icon: 'info',
        title: 'ไม่พบข้อมูล',
        text: 'สถานะนี้ยังไม่มีรายการในระบบ (No items in this status)'
      })

      return
    }

    setStatusFilter(next)
  }
  // ✅ เวลา search / rowsData / statusFilter เปลี่ยน รีเซ็ต page กลับหน้าแรก
  useEffect(() => {
    setPage(0)
  }, [search, rowsData, statusFilter])
  // ===============================
  // ✅ รวม Search + Status filter
  // ===============================
  const filtered = useMemo(() => {
    const q = String(search ?? '')
      .trim()
      .toLowerCase()

    return (rowsData || []).filter(r => {
      // ---- status filter ----
      if (statusFilter !== 'all') {
        const stKey = normalizeStatus(r?.statusProject)

        if (stKey !== statusFilter) return false
      }

      // ---- search filter ----
      if (!q) return true

      const hay = `${r.No ?? ''} ${r.projectCode ?? ''} ${r.projectModel ?? ''} ${r.partNo ?? ''} ${
        r.partName ?? ''
      } ${r.statusProject ?? ''} ${r.fullNameUpdate ?? ''}`
        .toLowerCase()
        .trim()

      return hay.includes(q)
    })
  }, [rowsData, search, statusFilter])

  // ✅ paginate จาก filtered
  const paged = useMemo(() => {
    const start = page * rowsPerPage

    return filtered.slice(start, start + rowsPerPage)
  }, [filtered, page, rowsPerPage])
  const handleChangePage = (_, newPage) => setPage(newPage)
  const handleChangeRowsPerPage = e => {
    setRowsPerPage(parseInt(e.target.value, 10))
    setPage(0)
  }
  // ===============================
  // ✅ UI Buttons
  // ===============================

  const UPDATE_STATUS_FILE_API =
    'http://192.168.161.79:5010/apiTrackingSystem/manageProject/UpdateStatusProjectItemDetail'

  // helper ดึง ipid_id ให้ชัวร์
  const pickIpidId = rowItem =>
    rowItem?.__raw?.ipid_id ??
    rowItem?.__raw?.ipidId ??
    rowItem?.__raw?.ipidID ??
    rowItem?.ipid_id ??
    rowItem?.ipidId ??
    rowItem?.ipidID ??
    ''
  const updateProjectItemStatus = async (rowItem, nextStatus, note = '') => {
    const ipid_id = pickIpidId(rowItem)
    if (!ipid_id) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing ipid_id',
        text: 'ไม่พบ ipid_id ของรายการนี้'
      })
      return
    }
    const label = nextStatus === 'done' ? 'Done' : 'Reject'
    const icon = nextStatus === 'done' ? 'question' : 'warning'
    const confirm = await Swal.fire({
      icon,
      title: `Confirm ${label}`,
      html: `คุณต้องการอัปเดตสถานะรายการนี้เป็น <b>${label}</b> ใช่ไหม?`,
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
      fd.append('status', String(nextStatus)) // done | reject
      // ตรวจสอบว่า user มี employeeID หรือไม่
      const employeeID = user?.employeeID || user?.id || 'default_user' // ถ้าไม่มี employeeID ให้ใช้ fallback
      fd.append('updateBy', employeeID)
      if (note && String(note).trim()) {
        fd.append('note', String(note).trim())
      }
      const res = await fetch(UPDATE_STATUS_FILE_API, {
        method: 'POST',
        body: fd
      })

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
        timer: 1200,
        showConfirmButton: false,
        backdrop: 'rgba(15, 23, 42, 0.35)'
      })

      if (typeof refetchApqpRows === 'function') {
        await refetchApqpRows(apqpIpId)
      }
    } catch (e) {
      console.error('UPDATE STATUS ERROR:', e)
      Swal.fire({
        icon: 'error',
        title: 'Update failed',
        text: e?.message || 'อัปเดตไม่สำเร็จ',
        backdrop: 'rgba(15, 23, 42, 0.35)'
      })
    }
  }
  // ===== Reject Reason Modal =====
  const [openRejectModal, setOpenRejectModal] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectRow, setRejectRow] = useState(null)
  const handleOpenRejectModal = row => {
    setRejectRow(row)
    setRejectReason('')
    setOpenRejectModal(true)
  }
  const handleCloseRejectModal = () => {
    setOpenRejectModal(false)
    setRejectReason('')
    setRejectRow(null)
  }
  const handleSaveReject = async () => {
    const reason = String(rejectReason || '').trim()

    if (!reason) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing reason',
        text: 'Please provide a reason for rejection (กรุณาระบุเหตุผลการ Reject)',
        backdrop: 'rgba(15, 23, 42, 0.35)',
        didOpen: injectSwalStyle
      })
      return
    }

    await updateProjectItemStatus(rejectRow, 'reject', reason) // ✅ ส่ง note
    handleCloseRejectModal()
  }
  const [allApproved, setAllApproved] = useState(false)
  useEffect(() => {
    const allDone = apqpFilteredByTab.every(item => item.status_approve === 'done')
    setAllApproved(allDone)
  }, [apqpFilteredByTab]) // ทุกครั้งที่ apqpFilteredByTab เปลี่ยนสถานะ
  const UPDATE_STATUS_PROJECT_API =
    'http://192.168.161.79:5010/apiTrackingSystem/manageProject/UpdateStatusCompleteProject'

  const handleSaveProjectClosure = async apqpIpId => {
    const result = await Swal.fire({
      title: 'Do you want to close this project?',
      text: 'You will not be able to edit it again!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Close Project',
      cancelButtonText: 'Cancel',
      backdrop: `rgb(255 255 255 / 0%)`,
      customClass: { popup: 'swal2-blur-overlay' },
      didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
    })

    if (result.isConfirmed) {
      try {
        const response = await fetch(UPDATE_STATUS_PROJECT_API, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ip_id: apqpIpId, // ใช้ apqpIpId ที่ส่งมาจากปุ่ม
            updated_by: user?.employeeID // user ที่ทำการอัปเดต
          })
        })
        const text = await response.text()
        // console.log('Response text:', text)

        let json = null
        try {
          json = text ? JSON.parse(text) : null
          // console.log('Parsed JSON:', json)
        } catch (e) {
          console.error('Error parsing JSON:', e)
        }

        if (!response.ok) {
          throw new Error(json?.message || json?.error || 'เกิดข้อผิดพลาด')
        }

        // เช็คค่าที่ได้จาก response
        // alert(text)
        if (text == 1) {
          // ถ้าได้ค่ากลับเป็น 1 จะถือว่า success
          Swal.fire({
            icon: 'success',
            title: 'โปรเจคได้ถูกปิดเรียบร้อย',
            text: 'สถานะของโปรเจคนี้ถูกอัพเดตเป็น "Complete" แล้ว!',
            timer: 600,
            showConfirmButton: false,
            backdrop: 'rgba(15, 23, 42, 0.35)',
            didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
          })
          refetchTable()
        } else {
          throw new Error(json?.message || json?.error || 'เกิดข้อผิดพลาด')
        }
      } catch (error) {
        console.error('Error closing project:', error)
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: error?.message || 'ไม่สามารถปิดโปรเจคได้',
          backdrop: 'rgba(15, 23, 42, 0.35)'
        })
      }
    }
  }

  const [inpModel, setInpModel] = useState(null)
  const [modelInput, setModelInput] = useState('')
  const [loadingModel, setLoadingModel] = useState(false)
  const [hasLoadedAllModels, setHasLoadedAllModels] = useState(false)
  const [, setProjectmodelId] = useState('')
  const [eventIdMap, setEventIdMap] = useState({}) // ✅ key = label, value = mce_id
  const fetchModelss = async (keyword = '') => {
    setLoadingModel(true)
    try {
      const url = `http://192.168.161.79:5010/apiTrackingSystem/manageProject/SelectModel?q=${encodeURIComponent(keyword)}`
      const res = await fetch(url)
      const data = await res.json()

      const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []

      setModelOptions(list)
    } catch (e) {
      console.error('SelectModel error =>', e)
      setModelOptions([])
    } finally {
      setLoadingModel(false)
    }
  }
  const handleOpenModel = async () => {
    if (!hasLoadedAllModels) {
      await fetchModelss('')
      setHasLoadedAllModels(true)
    }
  }
  useEffect(() => {
    const kw = modelInput.trim()
    if (kw.length === 0) return

    const t = setTimeout(() => fetchModelss(kw), 300)
    return () => clearTimeout(t)
  }, [modelInput])
  const parseCsv = value =>
    String(value || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
  /**
   * ✅ helper: สร้าง idMap จากหลายแหล่ง
   * priority:
   * 1) row.customer_events[]
   * 2) csv mce_id / mce_ids
   * 3) fallback index only = null
   */
  const buildEventMetaFromRow = row => {
    const labels = parseCsv(row?.mce_name)
    const starts = parseCsv(row?.ice_start_date)
    const ends = parseCsv(row?.ice_end_date)
    const csvIds = parseCsv(row?.mce_id || row?.mce_ids)
    const customerEvents = Array.isArray(row?.customer_events) ? row.customer_events : []

    const ranges = {}
    const idMap = {}

    labels.forEach((label, idx) => {
      ranges[label] = {
        start: starts[idx] ? dayjs(starts[idx]) : null,
        end: ends[idx] ? dayjs(ends[idx]) : null
      }

      let mceId = null

      // 1) จาก customer_events ตามลำดับ
      if (customerEvents[idx]?.mce_id != null) {
        mceId = customerEvents[idx].mce_id
      }

      // 2) จาก customer_events แบบเทียบชื่อ
      if (!mceId && customerEvents.length > 0) {
        const found = customerEvents.find(ev => {
          const evLabel = String(ev?.mce_name ?? ev?.label ?? ev?.event_name ?? ev?.name ?? '').trim()

          return evLabel === String(label).trim()
        })

        if (found?.mce_id != null) {
          mceId = found.mce_id
        }
      }

      // 3) จาก csv mce_id / mce_ids
      if (!mceId && csvIds[idx]) {
        mceId = csvIds[idx]
      }

      if (mceId != null && mceId !== '') {
        idMap[label] = Number(mceId)
      }
    })

    return { labels, ranges, idMap }
  }
  const buildEventRangesFromApiRow = row => {
    return buildEventMetaFromRow(row)
  }
  const hasModelValue = Boolean(inpModel?.mmm_model || inpModel?.label || projectModel)
  const fetchCustomerEventByModelId = async mmmId => {
    if (!mmmId) {
      setCustomerName('')
      setHasCustomerEvents(false)
      setEventLabels([])
      setEventRanges({})
      setEventIdMap({})
      setOpenEventPicker(null)
      return
    }

    try {
      setLoadingModel(true)

      const url = `http://192.168.161.79:5010/apiTrackingSystem/manageProject/SelectModel?q=${encodeURIComponent('')}`
      const res = await fetch(url)
      const data = await res.json()

      const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []
      const modelRow = list.find(x => String(x?.mmm_id) === String(mmmId))

      if (!modelRow) {
        setCustomerName('')
        setHasCustomerEvents(false)
        setEventLabels([])
        setEventRanges({})
        setEventIdMap({})
        setOpenEventPicker(null)
        return
      }

      const { labels, ranges, idMap } = buildEventRangesFromApiRow(modelRow)

      setCustomerName(modelRow?.mmm_customer_name || modelRow?.ip_customer_name || '')
      setHasCustomerEvents(labels.length > 0)
      setEventLabels(labels)
      setEventRanges(ranges)
      setEventIdMap(idMap)
      setOpenEventPicker(null)
    } catch (error) {
      console.error('fetchCustomerEventByModelId error =>', error)

      setCustomerName('')
      setHasCustomerEvents(false)
      setEventLabels([])
      setEventRanges({})
      setEventIdMap({})
      setOpenEventPicker(null)
    } finally {
      setLoadingModel(false)
    }
  }

  const buildEventRangesFromProject = item => {
    return buildEventMetaFromRow(item)
  }
  const getProjectDetailFresh = async ipId => {
    if (!ipId) throw new Error('ไม่พบ ip_id')

    const params = new URLSearchParams()
    params.set('ip_id', String(ipId))

    const url = `${API_URL}?${params.toString()}`
    const res = await fetch(url)

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }

    const raw = await res.text()

    let parsed = null
    try {
      parsed = JSON.parse(raw)
    } catch {
      parsed = null
    }

    const list = normalizeListInfo(parsed)
    const found = list.find(item => String(item?.ip_id || '') === String(ipId)) || list[0] || null

    if (!found) {
      throw new Error('ไม่พบข้อมูล project ล่าสุด')
    }

    return found
  }
  const safeJsonParse = value => {
    if (!value) return null
    if (typeof value === 'object') return value

    try {
      return JSON.parse(value)
    } catch {
      return null
    }
  }

  const normalizeCustomerEvents = row => {
    // รองรับหลายรูปแบบ: array ตรง ๆ / stringified json / field อื่น
    const raw = row?.customer_events ?? row?.ip_customer_events ?? row?.events ?? []

    const parsed = safeJsonParse(raw)
    const list = Array.isArray(parsed) ? parsed : Array.isArray(raw) ? raw : []

    return list
      .map(ev => ({
        mce_id: ev?.mce_id ?? ev?.id ?? null,
        mce_name: String(ev?.mce_name ?? ev?.label ?? ev?.event_name ?? ev?.name ?? '').trim(),
        ice_start_date: ev?.ice_start_date ?? ev?.start_date ?? null,
        ice_end_date: ev?.ice_end_date ?? ev?.end_date ?? null
      }))
      .filter(ev => ev.mce_id || ev.mce_name || ev.ice_start_date || ev.ice_end_date)
  }
  const applyProjectToEditForm = item => {
    setAddTemplateId(item?.mt_id || '0')
    setTemplateName(item?.mt_name == '' || item?.mt_name == '0' ? 'NOT USE TEMPLATE' : item?.mt_name || '')

    setSelectedRow(item)
    setProjectStep(1)
    setPageMode('newProject')

    setModelId(item?.mmm_id || '')
    setProjectId(item?.ip_id || '')
    setProjectCode(item?.ip_code || '')
    setProjectModel(item?.ip_model || '')
    setPartNo(item?.ip_part_no || '')
    setPartName(item?.ip_part_name || '')
    setIpPos(item?.ip_pos || '')
    setStatusProject(item?.ip_status || '')
    setCustomerName(item?.ip_customer_name || '')
    setUpdatedAt(toDayjs(item?.ip_updated_at))
    setFileName(item?.ipf_file_name || 'Not have file.')
    setApqpDate(toDayjs(item?.ip_kickoff_date))
    setSopDate(toDayjs(item?.ip_sop_date))

    // ✅ สำคัญ: ดึง labels + ranges + mce_id map จากข้อมูลที่เพิ่งโหลด
    const { labels, ranges, idMap } = buildCustomerEventStateFromRow(item)

    setEventLabels(labels || [])
    setHasCustomerEvents(Boolean(labels?.length))
    setEventRanges(ranges || {})
    setEventIdMap(idMap || {})
    setOpenEventPicker(null)

    // sync autocomplete model
    const matchedModel = modelOptions.find(m => String(m?.mmm_id || m?.id || '') === String(item?.mmm_id || '')) || null

    setInpModel(
      matchedModel
        ? {
            ...matchedModel,
            mmm_id: matchedModel?.mmm_id ?? matchedModel?.id ?? '',
            mmm_model: matchedModel?.mmm_model ?? matchedModel?.label ?? '',
            mmm_customer_name: matchedModel?.mmm_customer_name ?? matchedModel?.modelName ?? ''
          }
        : item?.mmm_id
          ? {
              mmm_id: item?.mmm_id || '',
              mmm_model: item?.ip_model || '',
              mmm_customer_name: item?.ip_customer_name || ''
            }
          : null
    )

    setModelInput('')
  }
  const handleUpdateInfoProject = async () => {
    try {
      let finalSelectedRow = selectedRow
      let freshProject = null

      // helper: รวม idMap จากหลาย source
      const mergeIdMaps = (...maps) => {
        const merged = {}
        maps.forEach(map => {
          if (!map || typeof map !== 'object') return
          Object.entries(map).forEach(([k, v]) => {
            if (v != null && v !== '' && !merged[k]) {
              merged[k] = Number(v)
            }
          })
        })
        return merged
      }

      const currentModelRow = modelOptions.find(m => String(m?.mmm_id || m?.id || '') === String(modelId || '')) || null

      // ✅ ดึงข้อมูลล่าสุดใหม่ก่อน ถ้ามี projectId
      if (projectId) {
        try {
          freshProject = await getProjectDetailFresh(projectId)
          if (freshProject) {
            finalSelectedRow = freshProject
            setSelectedRow(freshProject)
          }
        } catch (e) {
          console.warn('getProjectDetailFresh warning =>', e)
        }
      }

      // ✅ สร้าง idMap จากหลายแหล่ง
      const selectedRowMeta = selectedRow ? buildEventMetaFromRow(selectedRow) : { idMap: {} }
      const freshProjectMeta = freshProject ? buildEventMetaFromRow(freshProject) : { idMap: {} }
      const inpModelMeta = inpModel ? buildEventMetaFromRow(inpModel) : { idMap: {} }
      const currentModelMeta = currentModelRow ? buildEventMetaFromRow(currentModelRow) : { idMap: {} }

      let finalEventIdMap = mergeIdMaps(
        eventIdMap,
        selectedRowMeta?.idMap,
        freshProjectMeta?.idMap,
        inpModelMeta?.idMap,
        currentModelMeta?.idMap
      )

      // sync state
      setEventIdMap(finalEventIdMap)

      const labels = Array.isArray(eventLabels) ? eventLabels : []

      // ✅ 1) ไม่มี customer event เลย
      if (!labels.length) {
        await Swal.fire({
          icon: 'warning',
          title: 'Customer Event not found',
          text: 'กรุณาเปลี่ยน Model หรือไปตั้งค่า Model Customer และ Customer Event ก่อน',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: injectSwalStyle
        })
        return false
      }

      // ✅ 2) start / end date ต้องไม่ว่าง
      const missingDateLabels = labels.filter(label => {
        const start = eventRanges?.[label]?.start ?? null
        const end = eventRanges?.[label]?.end ?? null
        return !start || !end
      })

      if (missingDateLabels.length > 0) {
        await Swal.fire({
          icon: 'warning',
          title: 'Customer Event Date is required',
          html: `
          <div style="text-align:left;">
            <div style="margin-bottom:8px;">
              กรุณากรอก Start Date และ End Date ของ Customer Event ให้ครบทุกรายการ
            </div>
            <div style="font-weight:700; color:#d32f2f;">
              ${missingDateLabels.join('<br/>')}
            </div>
          </div>
        `,
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: injectSwalStyle
        })
        return false
      }

      // ✅ 3) build payload ของ customer_events
      let customer_events = labels
        .map((label, idx) => {
          const start = eventRanges?.[label]?.start ?? null
          const end = eventRanges?.[label]?.end ?? null

          // ✅ 1) หา mce_id จาก eventIdMap ก่อน
          let mce_id = finalEventIdMap?.[label] ?? null

          // ✅ 2) fallback จาก finalSelectedRow.customer_events ตามลำดับ index
          if (!mce_id && Array.isArray(finalSelectedRow?.customer_events)) {
            const rowEventByIndex = finalSelectedRow.customer_events[idx]
            if (rowEventByIndex?.mce_id != null) {
              mce_id = rowEventByIndex.mce_id
            }
          }

          // ✅ 3) fallback จาก finalSelectedRow.customer_events แบบเทียบ label/name
          if (!mce_id && Array.isArray(finalSelectedRow?.customer_events)) {
            const matched = finalSelectedRow.customer_events.find(ev => {
              const evLabel = String(ev?.mce_name ?? ev?.label ?? ev?.event_name ?? ev?.name ?? '').trim()

              return evLabel === String(label || '').trim()
            })

            if (matched?.mce_id != null) {
              mce_id = matched.mce_id
            }
          }

          // ✅ 4) ถ้ายังไม่มี mce_id ให้ return null ไว้ก่อน
          if (!mce_id) return null

          return {
            mce_id: Number(mce_id),
            ice_start_date: fmt(start),
            ice_end_date: fmt(end)
          }
        })
        .filter(Boolean)

      // ✅ 4) มี event ในจอ แต่ยัง map mce_id ไม่ได้จริง
      // ✅ 4) มี event ในจอ แต่ยัง map mce_id ไม่ได้
      if (!customer_events.length) {
        const confirmNoEventId = await Swal.fire({
          icon: 'warning',
          title: 'Customer Event ID not found',
          html: `
            <div style="text-align:left;">
              <div style="margin-bottom:8px;">
                พบ Customer Event อยู่ในฟอร์มแล้ว แต่ไม่พบรหัสอ้างอิง <b>mce_id</b>
              </div>
              <div style="margin-bottom:8px;">
                ระบบจะไม่สามารถอัปเดต Customer Event ได้ครบถ้วน
              </div>
              <div>
                ต้องการบันทึกเฉพาะข้อมูล Project ก่อนหรือไม่?
              </div>
            </div>
          `,
          showCancelButton: true,
          confirmButtonText: 'Save without Customer Event',
          cancelButtonText: 'Cancel',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: injectSwalStyle
        })

        if (!confirmNoEventId.isConfirmed) {
          return false
        }

        // ✅ อนุญาตให้ save ต่อได้ แต่จะไม่ส่ง customer_events
        customer_events = []
      }

      const payload = {
        ip_code: projectCode || '',
        ip_customer_name: customerName || '',
        ip_id: Number(projectId || 0),
        ip_kickoff_date: fmt(apqpDate),
        ip_model: projectModel || '',
        ip_part_name: partName || '',
        ip_part_no: partNo || '',
        ip_pos: ipPos || '',
        ip_sop_date: fmt(sopDate),
        ip_updated_at: dayjs().format('YYYY-MM-DD HH:mm:ss'),
        ip_updated_by: user?.employeeID || 'SYSTEM',
        ipf_file_name: file ? getFileNameWithoutExt(file) : '',
        ipf_file_path: file?.name ? `src/assets/pos/${file.name}` : '',
        mt_id: addTemplateId === '0' ? 0 : Number(addTemplateId),
        customer_events
      }

      console.group('📦 UpdateInfoProject payload')
      // console.log('selectedRow =>', selectedRow)
      // console.log('freshProject =>', freshProject)
      // console.log('inpModel =>', inpModel)
      // console.log('currentModelRow =>', currentModelRow)
      // console.log('eventLabels =>', eventLabels)
      // console.log('eventRanges =>', eventRanges)
      // console.log('selectedRowMeta.idMap =>', selectedRowMeta?.idMap)
      // console.log('freshProjectMeta.idMap =>', freshProjectMeta?.idMap)
      // console.log('inpModelMeta.idMap =>', inpModelMeta?.idMap)
      // console.log('currentModelMeta.idMap =>', currentModelMeta?.idMap)
      // console.log('finalEventIdMap =>', finalEventIdMap)
      // console.log('customer_events =>', customer_events)
      // console.log(JSON.stringify(payload, null, 2))
      console.groupEnd()

      const res = await fetch('http://192.168.161.79:5010/apiTrackingSystem/manageProject/UpdateInfoProject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const text = await res.text()
      let result

      try {
        result = JSON.parse(text)
      } catch {
        result = text
      }

      if (!res.ok) {
        Swal.close()
        console.error('❌ Server error:', result)

        await Swal.fire({
          icon: 'error',
          title: 'Save failed',
          text: typeof result === 'string' ? result : 'Please check console',
          backdrop: `rgb(255 255 255 / 0%)`,
          customClass: { popup: 'swal2-blur-overlay' },
          didOpen: injectSwalStyle
        })

        return false
      }

      Swal.close()
      await Swal.fire({
        icon: 'success',
        title: 'Updated',
        text: 'แก้ไข Template Detail เรียบร้อยแล้ว',
        timer: 1000,
        showConfirmButton: false,
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })

      return true
    } catch (err) {
      Swal.close()
      console.group('🔥 CATCH ERROR')
      console.error('Error object:', err)
      console.error('Error name:', err?.name)
      console.error('Error message:', err?.message)
      console.error('Stack:', err?.stack)
      console.groupEnd()

      await Swal.fire({
        icon: 'error',
        title: 'Save failed (Exception)',
        text: err?.message || 'Unknown error – check console',
        backdrop: `rgb(255 255 255 / 0%)`,
        customClass: { popup: 'swal2-blur-overlay' },
        didOpen: injectSwalStyle
      })

      return false
    }
  }
  const buildCustomerEventStateFromRow = row => {
    const customerEvents = normalizeCustomerEvents(row)

    // ✅ ใช้ customer_events ก่อน เพราะมี mce_id ชัดที่สุด
    if (customerEvents.length > 0) {
      const labels = []
      const ranges = {}
      const idMap = {}

      customerEvents.forEach((ev, idx) => {
        const label = ev.mce_name || `Event ${idx + 1}`

        labels.push(label)
        ranges[label] = {
          start: ev.ice_start_date ? dayjs(ev.ice_start_date) : null,
          end: ev.ice_end_date ? dayjs(ev.ice_end_date) : null
        }

        if (ev.mce_id != null && ev.mce_id !== '') {
          idMap[label] = Number(ev.mce_id)
        }
      })

      return { labels, ranges, idMap }
    }

    // ✅ fallback เดิม: csv fields
    const labels = parseCsv(row?.mce_name)
    const starts = parseCsv(row?.ice_start_date)
    const ends = parseCsv(row?.ice_end_date)
    const ids = parseCsv(row?.mce_ids || row?.mce_id)

    const ranges = {}
    const idMap = {}

    labels.forEach((label, idx) => {
      ranges[label] = {
        start: starts[idx] ? dayjs(starts[idx]) : null,
        end: ends[idx] ? dayjs(ends[idx]) : null
      }

      if (ids[idx]) {
        idMap[label] = Number(ids[idx])
      }
    })

    return { labels, ranges, idMap }
  }
  const currentPhaseRows = apqpByPhase[activePhase] || []
  const phaseLocked = isPhaseLocked(currentPhaseRows)
  const reloadApqpPhaseAll = useCallback(
    async overrideMmpIds => {
      const targetMmpIds = Array.isArray(overrideMmpIds) && overrideMmpIds.length > 0 ? overrideMmpIds : mmpIds

      if (!targetMmpIds || targetMmpIds.length === 0) {
        setApqpRows([])
        setCheckedByRow({})
        setStartDateApqp({})
        setEndDateApqp({})
        setDeptByRow({})
        setPicByRow({})
        setActivePhase(1)
        setApqpLoading(false)
        return
      }

      setApqpLoading(true)

      try {
        const qs = encodeURIComponent(targetMmpIds.join(','))
        const url = `${APQP_PHASE_API}?mmp_id=${qs}&ip_id=${projectId}`

        const res = await fetch(url)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)

        const json = await res.json()
        const list = normalizeList(json)

        // ✅ dedup ma_id + เก็บค่า flag ล่าสุด
        const map = new Map()

        ;(list || []).forEach(x => {
          const ma_id = Number(x?.ma_id ?? x?.apqp_id ?? x?.id)
          if (!ma_id) return

          const mpp_id = Number(x?.mpp_id ?? x?.phase_id ?? x?.phase ?? x?.mppId ?? 0) || null
          const ma_name = String(x?.ma_name ?? x?.apqp_name ?? x?.name ?? '').trim()
          const status = Number(x?.status ?? 0)

          const sd_id = x?.sd_id != null ? String(x.sd_id) : null
          const su_id = x?.su_id != null ? String(x.su_id) : null

          const startRaw = x?.ipid_start_date ?? x?.ipmp_start_date ?? x?.start_date ?? null
          const endRaw = x?.ipid_end_date ?? x?.ipmp_end_date ?? x?.end_date ?? null
          const ipidStatusFlg = String(x?.ipid_status_flg ?? '')
            .trim()
            .toLowerCase()

          const k = String(ma_id)

          if (!map.has(k)) {
            map.set(k, {
              ma_id,
              mpp_id,
              ma_name,
              status,
              ipid_start_date: startRaw,
              ipid_end_date: endRaw,
              sd_ids: sd_id ? [sd_id] : [],
              su_ids: su_id ? [su_id] : [],
              ipid_status_flg: ipidStatusFlg
            })
          } else {
            const cur = map.get(k)

            if (sd_id && !cur.sd_ids.includes(sd_id)) cur.sd_ids.push(sd_id)
            if (su_id && !cur.su_ids.includes(su_id)) cur.su_ids.push(su_id)

            cur.status = Math.max(Number(cur.status ?? 0), status)

            if (!cur.ipid_start_date && startRaw) cur.ipid_start_date = startRaw
            if (!cur.ipid_end_date && endRaw) cur.ipid_end_date = endRaw

            // ✅ ถ้ามี sendbyphase มาแม้แต่รายการเดียว ให้ phase นั้น lock ได้
            if (!cur.ipid_status_flg && ipidStatusFlg) {
              cur.ipid_status_flg = ipidStatusFlg
            } else if (ipidStatusFlg === 'sendbyphase') {
              cur.ipid_status_flg = 'sendbyphase'
            }
          }
        })

        const rows = Array.from(map.values())
          .filter(r => r.mpp_id >= 1 && r.mpp_id <= 5 && r.ma_name)
          .sort((a, b) => a.mpp_id - b.mpp_id || a.ma_id - b.ma_id)

        setApqpRows(rows)

        // ✅ init state ทั้งชุดจาก API ใหม่
        const initChecked = {}
        const initStart = {}
        const initEnd = {}
        const initDept = {}
        const initPic = {}

        rows.forEach(r => {
          const key = String(r.ma_id)
          const hasValue =
            (Array.isArray(r.sd_ids) && r.sd_ids.length > 0) ||
            (Array.isArray(r.su_ids) && r.su_ids.length > 0) ||
            !!r.ipid_start_date ||
            !!r.ipid_end_date

          const enabled = Number(r.status ?? 0) === 1 || hasValue

          initChecked[key] = enabled
          initStart[key] = enabled && r.ipid_start_date ? dayjs(r.ipid_start_date) : null
          initEnd[key] = enabled && r.ipid_end_date ? dayjs(r.ipid_end_date) : null
          initDept[key] = enabled ? (Array.isArray(r.sd_ids) ? r.sd_ids.map(String) : []) : []
          initPic[key] = enabled ? (Array.isArray(r.su_ids) ? r.su_ids.map(String) : []) : []
        })

        setCheckedByRow(initChecked)
        setStartDateApqp(initStart)
        setEndDateApqp(initEnd)
        setDeptByRow(initDept)
        setPicByRow(initPic)

        // ✅ preload users ใหม่ทั้งหมดตาม dept ที่มี
        const deptIdsToLoad = Array.from(
          new Set(
            rows
              .flatMap(r => (Array.isArray(r.sd_ids) ? r.sd_ids : []))
              .map(String)
              .filter(Boolean)
          )
        )

        if (deptIdsToLoad.length > 0) {
          await Promise.all(deptIdsToLoad.map(id => fetchUsersByDeptOnce(id)))
        }
      } catch (e) {
        console.error('reloadApqpPhaseAll error:', e)
        throw e
      } finally {
        setApqpLoading(false)
      }
    },
    [mmpIds, projectId, APQP_PHASE_API, fetchUsersByDeptOnce]
  )
  useEffect(() => {
    reloadApqpPhaseAll()
  }, [reloadApqpPhaseAll])
  return pageMode === 'newProject' ? (
    <>
      <Box sx={{ position: 'relative' }}>
        <Box>
          <Box sx={{ mb: 2 }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                width: '100%',
                mb: 1
              }}
            >
              {/* ===== LEFT : Title + Breadcrumb ===== */}
              <Box>
                <Typography variant='h3' fontWeight={800}>
                  Manage Project ( View )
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
                      Manage Project View
                    </Typography>
                  </Breadcrumbs>
                </Stack>
              </Box>
              {/* ===== RIGHT : VIEW MODE + BUTTON ===== */}
              <Box
                sx={{
                  ml: 'auto', // ✅ ดันทั้งกล่องไปขวาสุด
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end', // ✅ ชิดขวา
                  gap: 1.5
                }}
              >
                {/* VIEW MODE */}
                <Box
                  sx={{
                    px: 3.4,
                    py: 3,
                    borderRadius: 2,
                    bgcolor: '#dcebfb',
                    border: '1px solid #dcebfb',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 1
                  }}
                >
                  <i className='ri-eye-fill' style={{ color: '#1981e1' }} />
                  <Typography
                    sx={{
                      fontWeight: 800,
                      color: '#1981e1',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    EDIT MODE ( เพิ่มข้อมูล Master อื่นๆ )
                  </Typography>
                </Box>

                {/* Back to List */}
                <Button
                  variant='outlined'
                  onClick={() => setPageMode('list')}
                  sx={{
                    height: 44,
                    borderRadius: 1,
                    fontWeight: 800,
                    letterSpacing: 0.3,
                    borderColor: '#cfe0f3',
                    color: '#1f4f7a',
                    backgroundColor: '#ffffff',
                    '&:hover': {
                      borderColor: '#9fc0e6',
                      backgroundColor: '#f7f9fc'
                    },
                    gap: 1.5
                  }}
                >
                  <i className='ri-arrow-left-line' />
                  Back to List
                </Button>
              </Box>
            </Box>
          </Box>
          <ProjectTimeline step={projectStep} />
          {projectStep === 1 && (
            <Card style={{ borderRadius: 20, padding: '25px  25px' }}>
              <Grid item xs={12} style={{ width: '33%' }}>
                <Grid item xs={4}>
                  <Stack direction='row' spacing={1.2} alignItems='center'>
                    <FormControl fullWidth size='small' sx={{ mb: 1, flex: 1 }}>
                      <InputLabel
                        id='permission-group-label'
                        sx={{
                          fontSize: 15,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.8,
                          backgroundColor: '#fff',
                          px: 0.8,
                          py: 0.4
                        }}
                      >
                        {addTemplateId ? (
                          <i className='ri-check-line' style={{ color: 'green', fontSize: 16 }} />
                        ) : (
                          <i className='ri-asterisk' style={{ color: '#5f5f5fff', fontSize: 12 }} />
                        )}
                        <span>Select Template Name</span>
                      </InputLabel>
                      <Select
                        labelId='permission-group-label'
                        label='Select Template Name'
                        value={addTemplateId}
                        onChange={e => {
                          const selectedId = e.target.value

                          setAddTemplateId(selectedId)

                          if (selectedId === '0') {
                            setTemplateName('NOT USE TEMPLATE')
                          } else {
                            const selectedTpl = templateOptions.find(tpl => String(tpl.mt_id) === String(selectedId))

                            setTemplateName(selectedTpl?.mt_name || 'NOT USE TEMPLATE')
                          }
                        }}
                        sx={{
                          borderRadius: 1,
                          '& .MuiSelect-select': { py: 2.5, fontSize: 14 }
                        }}
                      >
                        {/* 🔹 Not Selected */}
                        <MenuItem value='0'>- NOT USE TEMPLATE -</MenuItem>

                        {/* 🔹 Template list */}
                        {templateOptions.map(tpl => (
                          <MenuItem key={tpl.mt_id} value={tpl.mt_id}>
                            {tpl.mt_name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <Tooltip title='Reset (รีเซ็ต)' arrow>
                      <span>
                        <Button
                          variant='contained'
                          onClick={handleResetAndClose}
                          disableElevation
                          sx={{
                            height: 43,
                            minWidth: 54,
                            px: 5,
                            mb: 0.1,
                            cursor: addTemplateId ? 'pointer' : 'not-allowed',

                            backgroundColor: '#f85802 !important', // สีปกติ (normal)
                            color: '#fff !important',

                            '&:hover': {
                              backgroundColor: '#ff7300ff !important' // ✅ สีแดงตอน hover (red on hover)
                            },

                            '&.Mui-disabled': {
                              cursor: 'not-allowed',
                              backgroundColor: '#00000015 !important',
                              color: '#fff !important'
                            }
                          }}
                        >
                          <i className='ri-reset-left-line' style={{ fontSize: 18, color: 'inherit' }} />
                        </Button>
                      </span>
                    </Tooltip>
                  </Stack>
                  <Typography
                    sx={{
                      fontSize: 12,
                      color: 'text.secondary',
                      mb: 3,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.8,
                      color: '#ff9500ff',
                      fontWeight: 700,
                      py: 1
                    }}
                  >
                    <i className='ri-information-line' style={{ fontSize: 16 }} />
                    Select a template to continue, or you can choose not to.
                  </Typography>
                </Grid>
              </Grid>
              <Grid item xs={12}>
                <Divider sx={{ borderStyle: 'dashed' }} />
              </Grid>
              <Grid item xs={12}>
                <Divider sx={{ borderStyle: 'dashed' }} />
              </Grid>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 5 }}>
                <Box
                  sx={{
                    borderBottomRightRadius: '10px',
                    borderBottomLeftRadius: '10px',
                    borderTopLeftRadius: '5px',
                    borderTopRightRadius: '5px',
                    border: '1px solid #e6ecf5',
                    background: 'linear-gradient(180deg, #ffffff 0%, #f7f9fc 100%)',
                    boxShadow: '0 10px 28px rgba(25, 45, 90, 0.08)',
                    p: { xs: 5.5, sm: 6 },
                    overflow: 'hidden',
                    position: 'relative'
                  }}
                >
                  {/* subtle top accent line */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 10,
                      background: 'linear-gradient(45deg, #555ecc, #2a92e5)'
                    }}
                  />
                  <Box className='flex justify-between gap-6 flex-col sm:flex-row' sx={{ mt: 1 }}>
                    {/* LEFT */}
                    <Box className='flex flex-col gap-2' sx={{ minWidth: 320 }}>
                      <Box className='flex items-center'>
                        <Box
                          sx={{
                            width: 46,
                            height: 46,
                            borderRadius: 2.5,
                            display: 'grid',
                            placeItems: 'center',
                            background: 'linear-gradient(135deg, #2f3c7e 0%, #1f4f7a 100%)',
                            boxShadow: '0 10px 18px rgba(194, 195, 200, 0.25)'
                          }}
                        >
                          <i className='ri-file-list-3-line' style={{ color: '#fff', fontSize: 24 }} />
                        </Box>

                        <Box sx={{ ml: 2.5 }}>
                          <Typography sx={{ fontSize: 22, fontWeight: 900, color: '#1d2a57', lineHeight: 1.1 }}>
                            New Project
                          </Typography>
                          <Typography sx={{ fontSize: 13, color: '#6b7a99', fontWeight: 600, mt: 0.3 }}>
                            Please set the project start date.
                          </Typography>
                        </Box>
                      </Box>
                      {/* Watermark / Template */}
                      <Box sx={{ position: 'relative', height: 64, display: 'flex', alignItems: 'center' }}>
                        <Typography
                          sx={{
                            fontSize: 40,
                            fontWeight: 900,
                            color: '#1d2a57',
                            opacity: 0.3,
                            letterSpacing: 2,
                            userSelect: 'none',
                            textTransform: 'uppercase'
                          }}
                        >
                          {templateName}
                        </Typography>
                      </Box>
                      {/* status chip like PO */}
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        <Box
                          sx={{
                            px: 1.2,
                            py: 0.6,
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 800,
                            color: '#1f4f7a',
                            backgroundColor: '#eaf2fb',
                            border: '1px solid #d8e6f7'
                          }}
                        >
                          DRAFT
                        </Box>

                        <Box
                          sx={{
                            px: 1.2,
                            py: 0.6,
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 800,
                            color: '#2f3c7e',
                            backgroundColor: '#eef0ff',
                            border: '1px solid #dfe3ff'
                          }}
                        >
                          APQP
                        </Box>
                      </Box>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        minWidth: { xs: '100%', sm: 470 }
                      }}
                    >
                      <Box
                        sx={{
                          borderRadius: 2.5,
                          border: '1px solid #e6ecf5',
                          backgroundColor: '#ffffff',
                          p: 2.2
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.6 }}>
                          <Typography
                            sx={{
                              minWidth: 190,
                              fontWeight: 900,
                              color: '#1f4f7a',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1
                            }}
                          >
                            <i className='ri-hashtag' style={{ fontSize: 18, color: '#2f3c7e' }} />
                            PROJECT CODE
                          </Typography>

                          <TextField
                            size='small'
                            disabled
                            sx={{ width: 260 }}
                            InputProps={{
                              sx: {
                                borderRadius: 2,
                                fontWeight: 700,
                                color: '#6b7a99',
                                backgroundColor: '#f6f8fc'
                              },
                              startAdornment: (
                                <span style={{ marginRight: 6, color: '#6b7a99', fontWeight: 800 }}>#</span>
                              )
                            }}
                            value={projectCode}
                          />
                        </Box>

                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                          {/* Row: APQP Kick Off */}
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.6 }}>
                            <Typography
                              sx={{
                                minWidth: 190,
                                fontWeight: 900,
                                color: '#1f4f7a',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1
                              }}
                            >
                              <i className='ri-calendar-check-line' style={{ fontSize: 18, color: '#2f3c7e' }} />
                              APQP Kick Off Date
                            </Typography>

                            <DatePicker
                              value={apqpDate}
                              onChange={newValue => setApqpDate(newValue)}
                              open={openApqp}
                              onOpen={() => setOpenApqp(true)}
                              onClose={() => setOpenApqp(false)}
                              format='DD/MM/YYYY'
                              slotProps={{
                                field: { clearable: false },
                                textField: {
                                  size: 'small',
                                  sx: {
                                    width: 260,
                                    '& .MuiOutlinedInput-root': {
                                      borderRadius: 2,
                                      backgroundColor: '#ffffff'
                                    }
                                  },
                                  onClick: () => setOpenApqp(true),
                                  inputProps: { readOnly: true },
                                  InputProps: { sx: { cursor: 'pointer' } }
                                },
                                openPickerButton: { edge: 'end' }
                              }}
                            />
                          </Box>
                          {/** change next */}
                          {/* Row: SOP */}
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Typography
                              sx={{
                                minWidth: 190,
                                fontWeight: 900,
                                color: '#1f4f7a',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1
                              }}
                            >
                              <i className='ri-calendar-event-line' style={{ fontSize: 18, color: '#2f3c7e' }} />
                              Planned SOP Date
                            </Typography>

                            <DatePicker
                              value={sopDate}
                              onChange={newValue => setSopDate(newValue)}
                              open={openSop}
                              onOpen={() => setOpenSop(true)}
                              onClose={() => setOpenSop(false)}
                              format='DD/MM/YYYY'
                              slotProps={{
                                field: { clearable: false },
                                textField: {
                                  size: 'small',
                                  sx: {
                                    width: 260,
                                    '& .MuiOutlinedInput-root': {
                                      borderRadius: 2,
                                      backgroundColor: '#ffffff'
                                    }
                                  },
                                  onClick: () => setOpenSop(true),
                                  inputProps: { readOnly: true },
                                  InputProps: { sx: { cursor: 'pointer' } }
                                },
                                openPickerButton: { edge: 'end' }
                              }}
                            />
                          </Box>
                        </LocalizationProvider>
                      </Box>
                    </Box>
                  </Box>
                </Box>
                <Box
                  className='flex justify-between flex-col gap-6 flex-wrap sm:flex-row'
                  style={{
                    padding: '20px 25px',
                    borderBottomRightRadius: '10px',
                    borderBottomLeftRadius: '10px',
                    borderTopLeftRadius: '10px',
                    borderTopRightRadius: '10px',
                    border: '1px solid #e6ecf5',
                    background: 'linear-gradient(180deg, #ffffff 0%, #f7f9fc 100%)',
                    boxShadow: '0 10px 28px rgba(25, 45, 90, 0.08)',
                    p: { xs: 5.5, sm: 6 },
                    overflow: 'hidden',
                    position: 'relative'
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 360 }}>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2.5,
                        mb: 2.8,
                        pb: 3.2,
                        borderBottom: '1px dashed #cfe0f3'
                      }}
                    >
                      {/* step badge */}
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: 2,
                          display: 'grid',
                          placeItems: 'center',
                          background: '#5f7ebd',
                          color: '#fff',
                          fontWeight: 900,
                          fontSize: 16,
                          boxShadow: '0 6px 14px rgba(47, 60, 126, 0)'
                        }}
                      >
                        1
                      </Box>

                      {/* title + detail */}
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          lineHeight: 1.15
                        }}
                      >
                        <Typography
                          sx={{
                            fontWeight: 900,
                            fontSize: 20,
                            color: '#1d2a57'
                          }}
                        >
                          Project Detail
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: 13.5,
                            fontWeight: 500,
                            color: '#7b88a8',
                            mt: -1
                          }}
                        >
                          Project information & basic configuration
                        </Typography>
                      </Box>

                      {/* subtle line fill */}
                      <Box
                        sx={{
                          flex: 1,
                          height: 1,
                          backgroundColor: '#e6ecf5',
                          ml: 1
                        }}
                      />
                    </Box>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.6, mt: 1 }}>
                      <Box>
                        <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Model</Typography>
                        <Autocomplete
                          options={modelOptions}
                          loading={loadingModel}
                          value={inpModel}
                          inputValue={
                            inpModel
                              ? `${inpModel?.mmm_model || inpModel?.label || ''}`
                              : modelInput || projectModel || ''
                          }
                          onOpen={handleOpenModel}
                          disableClearable
                          forcePopupIcon={false}
                          onInputChange={(e, newInput, reason) => {
                            if (reason === 'reset') return

                            setModelInput(newInput)

                            if (reason === 'input') {
                              setInpModel(null)
                              setProjectModel(newInput)
                              setCustomerName('')
                              setHasCustomerEvents(false)
                              setEventLabels([])
                              setEventRanges({})
                              setOpenEventPicker(null)
                            }
                          }}
                          onChange={async (e, newValue) => {
                            setInpModel(newValue || null)
                            setModelInput('')

                            const nextModelName = newValue?.mmm_model || newValue?.label || ''
                            const nextModelId = newValue?.mmm_id || newValue?.id || ''

                            setProjectModel(nextModelName)
                            setModelId(nextModelId)

                            if (!newValue) {
                              setCustomerName('')
                              setHasCustomerEvents(false)
                              setEventLabels([])
                              setEventRanges({})
                              setOpenEventPicker(null)
                              return
                            }

                            const selectedMmmId = String(nextModelId || '')
                            const originalMmmId = String(selectedRow?.mmm_id || modelId || '')
                            const isSameOriginalModel = selectedMmmId === originalMmmId

                            // ✅ model เดิม -> ใช้ค่า customer event เดิมของ project
                            if (isSameOriginalModel && selectedRow) {
                              const { labels, ranges } = buildEventRangesFromProject(selectedRow)

                              setCustomerName(
                                selectedRow?.ip_customer_name ||
                                  newValue?.mmm_customer_name ||
                                  newValue?.modelName ||
                                  ''
                              )
                              setHasCustomerEvents(labels.length > 0)
                              setEventLabels(labels)
                              setEventRanges(ranges)
                              setOpenEventPicker(null)
                              return
                            }

                            // ✅ model ใหม่ -> ดึง customer event ใหม่จาก API ทุกครั้ง
                            await fetchCustomerEventByModelId(nextModelId)
                          }}
                          isOptionEqualToValue={(option, value) =>
                            String(option?.mmm_id || option?.id) === String(value?.mmm_id || value?.id)
                          }
                          getOptionLabel={option => `${option?.mmm_model || option?.label || ''}`}
                          filterOptions={options => options}
                          renderOption={(props, option) => (
                            <li {...props} key={option?.mmm_id || option?.id}>
                              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                                <span style={{ fontWeight: 800 }}>{option?.mmm_model || option?.label || ''}</span>
                                <span style={{ fontSize: 12, opacity: 0.75 }}>
                                  {option?.mmm_customer_name || option?.modelName || ''}
                                </span>
                              </div>
                            </li>
                          )}
                          renderInput={params => (
                            <TextField
                              {...params}
                              fullWidth
                              size='small'
                              placeholder='Fill or Select Model'
                              InputProps={{
                                ...params.InputProps,
                                endAdornment: (
                                  <>
                                    {hasModelValue && (
                                      <i
                                        className='ri-checkbox-circle-fill'
                                        style={{ color: '#38ad3e', fontSize: 17, marginRight: 10 }}
                                      />
                                    )}
                                    {loadingModel && <CircularProgress size={18} />}
                                    {params.InputProps.endAdornment}
                                  </>
                                )
                              }}
                              sx={{
                                '& .MuiOutlinedInput-root': {
                                  borderRadius: 1,
                                  ...(hasModelValue && {
                                    backgroundColor: '#00ff6e10',
                                    '& fieldset': { borderColor: '#6ba76e61' },
                                    '&:hover fieldset': { borderColor: '#6ba76e79' },
                                    '&.Mui-focused fieldset': { borderColor: '#6ba76e70' }
                                  })
                                },
                                '& .MuiInputBase-input': {
                                  WebkitTextFillColor: hasModelValue ? '#38ad3e' : 'inherit',
                                  fontWeight: hasModelValue ? 700 : 600
                                }
                              }}
                            />
                          )}
                          ListboxProps={{ style: { maxHeight: 360 } }}
                        />
                      </Box>
                      {/* Part No + Part Name */}
                      <Box sx={{ display: 'flex', gap: 2 }}>
                        <Box sx={{ flex: 1 }}>
                          <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Part No</Typography>
                          <TextField
                            fullWidth
                            size='small'
                            placeholder='Fill Part No'
                            value={partNo}
                            onChange={e => setPartNo(e.target.value)}
                            InputProps={{
                              endAdornment: partNo && <SuccessIcon />
                            }}
                            sx={successInputSx(Boolean(partNo))}
                          />
                        </Box>
                      </Box>
                      <Box sx={{ flex: 1 }}>
                        <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Part Name</Typography>
                        <TextField
                          fullWidth
                          size='small'
                          placeholder='Fill Part Name'
                          value={partName}
                          onChange={e => setPartName(e.target.value)}
                          InputProps={{
                            endAdornment: partName && <SuccessIcon />
                          }}
                          sx={successInputSx(Boolean(partName))}
                        />
                      </Box>
                      {/* POS + Upload */}
                      <Box sx={{ display: 'flex', gap: 2 }}>
                        <Box sx={{ flex: 1 }}>
                          <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>POS</Typography>
                          <TextField
                            fullWidth
                            size='small'
                            value={ipPos}
                            placeholder='Fill POS. No.'
                            onChange={e => setIpPos(e.target.value)}
                            InputProps={{
                              endAdornment: ipPos && <SuccessIcon />
                            }}
                            sx={successInputSx(Boolean(ipPos))}
                          />
                        </Box>
                      </Box>
                      <Box sx={{ flex: 1 }}>
                        <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Upload File</Typography>
                        <Paper
                          variant='outlined'
                          sx={{
                            p: 2,
                            borderRadius: 2,
                            borderStyle: 'dashed',
                            borderWidth: 2,
                            borderColor: hasFile ? 'success.main' : 'primary.main',
                            bgcolor: hasFile ? 'success.lighter' : 'background.paper',
                            transition: '0.2s'
                          }}
                        >
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems='center'>
                            <input
                              ref={inputRef}
                              type='file'
                              accept='.pdf,.xlsx'
                              onChange={handleChange}
                              style={{ display: 'none' }}
                            />

                            <Button variant='contained' onClick={handlePick} style={{ background: '#506cd1' }}>
                              Choose File
                            </Button>

                            {hasNewFile || hasFileFromApi ? (
                              <Stack spacing={0.9} sx={{ flex: 1 }}>
                                <Typography
                                  sx={{
                                    fontWeight: 700,
                                    color: 'success.main',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 0.8
                                  }}
                                >
                                  <i className='ri-checkbox-circle-fill' style={{ color: '#38ad3e', fontSize: 18 }} />
                                  File selected successfully
                                </Typography>

                                <Stack direction='row' spacing={1} alignItems='center' flexWrap='wrap'>
                                  <Chip label={hasNewFile ? file.name : fileName} color='success' variant='outlined' />

                                  {hasNewFile && (
                                    <Typography variant='caption' color='text.secondary'>
                                      ({Math.round(file.size / 1024)} KB)
                                    </Typography>
                                  )}
                                </Stack>

                                <Typography variant='body2' color='text.secondary'>
                                  You can submit or change the file.
                                </Typography>
                              </Stack>
                            ) : (
                              <Stack spacing={0.4} sx={{ flex: 1 }}>
                                <Typography sx={{ fontWeight: 700 }}>Click “Choose File” to upload</Typography>
                                <Typography variant='body2' color='text.secondary'>
                                  Allowed file types: PDF / Excel (.xlsx)
                                </Typography>
                              </Stack>
                            )}
                          </Stack>
                        </Paper>
                      </Box>
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      width: '1px',
                      backgroundColor: 'divider',
                      display: { xs: 'none', sm: 'block' }
                    }}
                  />
                  <Box sx={{ flex: 1, minWidth: 420 }}>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2.5,
                        mb: 2.8,
                        pb: 3.2,
                        borderBottom: '1px dashed #cfe0f3'
                      }}
                    >
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: 2,
                          display: 'grid',
                          placeItems: 'center',
                          background: '#5f7ebd',
                          color: '#fff',
                          fontWeight: 900,
                          fontSize: 16,
                          boxShadow: '0 6px 14px rgba(47, 60, 126, 0)'
                        }}
                      >
                        2
                      </Box>

                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          lineHeight: 1.15
                        }}
                      >
                        <Typography
                          sx={{
                            fontWeight: 900,
                            fontSize: 20,
                            color: '#1d2a57'
                          }}
                        >
                          Master Plan Customer
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: 13.5,
                            fontWeight: 500,
                            color: '#7b88a8',
                            mt: -1
                          }}
                        >
                          Customer master planning & requirement definition
                        </Typography>
                      </Box>

                      <Box
                        sx={{
                          flex: 1,
                          height: 1,
                          backgroundColor: '#e6ecf5',
                          ml: 1
                        }}
                      />
                    </Box>

                    <Box sx={{ mb: 2.4 }}>
                      <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Customer Name</Typography>
                      <TextField
                        fullWidth
                        size='small'
                        placeholder='Auto To Fill Model'
                        value={customerName}
                        onChange={e => setCustomerName(e.target.value)}
                        InputProps={{
                          endAdornment: customerName && <SuccessIcon />
                        }}
                        sx={successInputSx(Boolean(customerName))}
                      />
                    </Box>

                    {!eventLabels.length ? (
                      <Box
                        sx={{
                          mt: 1,
                          p: 3,
                          borderRadius: 2,
                          border: '1px dashed #ffb3b3',
                          backgroundColor: '#fff5f5',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.5
                        }}
                      >
                        <i className='ri-error-warning-line' style={{ color: '#ff4d4f', fontSize: 20 }} />
                        <Typography sx={{ fontWeight: 700, color: '#d32f2f', fontSize: 14 }}>
                          Please Select Customer Event
                        </Typography>
                      </Box>
                    ) : (
                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.7 }}>
                          {eventLabels.map(label => {
                            const startVal = eventRanges?.[label]?.start ?? null
                            const endVal = eventRanges?.[label]?.end ?? null

                            const hasStart = Boolean(startVal)
                            const hasEnd = Boolean(endVal)

                            const openKeyStart = `${label}::start`
                            const openKeyEnd = `${label}::end`

                            const dateSuccessSx = hasValue => ({
                              width: '100%',
                              '& .MuiOutlinedInput-root': {
                                borderRadius: 1,
                                ...(hasValue && {
                                  backgroundColor: '#f3fbf5',
                                  '& fieldset': {
                                    borderColor: '#6ba76e !important',
                                    borderWidth: '1.5px'
                                  },
                                  '&:hover fieldset': {
                                    borderColor: '#58a05c !important'
                                  },
                                  '&.Mui-focused fieldset': {
                                    borderColor: '#38ad3e !important',
                                    borderWidth: '2px'
                                  }
                                }),
                                ...(!hasValue && {
                                  backgroundColor: '#00ff6e08'
                                })
                              },
                              '& .MuiInputBase-input': hasValue
                                ? {
                                    color: '#38ad3e !important',
                                    fontWeight: 800
                                  }
                                : {},
                              '& input::placeholder': {
                                color: '#38ad3e',
                                opacity: 0.45,
                                fontWeight: 600
                              }
                            })

                            return (
                              <Box
                                key={label}
                                sx={{
                                  display: 'flex',
                                  alignItems: { xs: 'flex-start', sm: 'center' },
                                  gap: 2,
                                  mt: 1,
                                  flexDirection: { xs: 'column', sm: 'row' }
                                }}
                              >
                                <Typography
                                  sx={{
                                    fontWeight: 800,
                                    mb: { xs: 0.5, sm: 0.9 },
                                    color: '#324a6d',
                                    minWidth: 140,
                                    whiteSpace: 'normal',
                                    wordBreak: 'break-word'
                                  }}
                                >
                                  {label}
                                </Typography>

                                <Box
                                  sx={{
                                    flex: 1,
                                    width: '100%',
                                    display: 'flex',
                                    gap: 1.5,
                                    alignItems: 'center',
                                    flexDirection: { xs: 'column', sm: 'row' }
                                  }}
                                >
                                  {/* START */}

                                  <Box
                                    sx={{
                                      flex: 1,
                                      minWidth: 0,
                                      width: '100%',
                                      position: 'relative',
                                      ...(hasStart && {
                                        '& .MuiInputBase-root, & .MuiOutlinedInput-root, & .MuiPickersInputBase-root, & .MuiPickersOutlinedInput-root':
                                          {
                                            backgroundColor: '#f3fbf5 !important'
                                          },
                                        '& .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '&:hover .MuiOutlinedInput-notchedOutline, &:hover .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '& .Mui-focused .MuiOutlinedInput-notchedOutline, & .Mui-focused .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '& input': { color: '#3b7f3f !important', fontWeight: 800, fontSize: 16 },
                                        '& .MuiInputBase-input': { color: '#38ad3e !important', fontWeight: 800 }
                                      })
                                    }}
                                  >
                                    <DatePicker
                                      value={startVal}
                                      onChange={newValue => setRangeValue(label, 'start', newValue)}
                                      open={openEventPicker === openKeyStart}
                                      onOpen={() => setOpenEventPicker(openKeyStart)}
                                      onClose={() => setOpenEventPicker(null)}
                                      format='DD/MM/YYYY'
                                      maxDate={endVal ? dayjs(endVal) : undefined}
                                      slotProps={{
                                        field: { clearable: false },
                                        textField: {
                                          fullWidth: true,
                                          size: 'small',
                                          placeholder: 'DD/MM/YYYY',
                                          onClick: () => setOpenEventPicker(openKeyStart),
                                          inputProps: { readOnly: true },
                                          sx: dateSuccessSx(hasStart)
                                        },
                                        openPickerButton: { edge: 'end' }
                                      }}
                                    />

                                    {hasStart && (
                                      <i
                                        className='ri-checkbox-circle-fill'
                                        style={{
                                          position: 'absolute',
                                          right: 46,
                                          top: '50%',
                                          transform: 'translateY(-50%)',
                                          color: '#38ad3e',
                                          fontSize: 18,
                                          pointerEvents: 'none'
                                        }}
                                      />
                                    )}
                                  </Box>

                                  {/* END */}
                                  <Box
                                    sx={{
                                      flex: 1,
                                      minWidth: 0,
                                      width: '100%',
                                      position: 'relative',
                                      ...(hasEnd && {
                                        '& .MuiInputBase-root, & .MuiOutlinedInput-root, & .MuiPickersInputBase-root, & .MuiPickersOutlinedInput-root':
                                          {
                                            backgroundColor: '#f3fbf5 !important'
                                          },
                                        '& .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '&:hover .MuiOutlinedInput-notchedOutline, &:hover .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '& .Mui-focused .MuiOutlinedInput-notchedOutline, & .Mui-focused .MuiPickersOutlinedInput-notchedOutline':
                                          {
                                            borderColor: '#6ba76e61 !important'
                                          },
                                        '& input': { color: '#3b7f3f !important', fontWeight: 800, fontSize: 16 },
                                        '& .MuiInputBase-input': { color: '#38ad3e !important', fontWeight: 800 }
                                      })
                                    }}
                                  >
                                    <DatePicker
                                      value={endVal}
                                      onChange={newValue => setRangeValue(label, 'end', newValue)}
                                      open={openEventPicker === openKeyEnd}
                                      onOpen={() => setOpenEventPicker(openKeyEnd)}
                                      onClose={() => setOpenEventPicker(null)}
                                      format='DD/MM/YYYY'
                                      minDate={startVal ? dayjs(startVal) : undefined}
                                      slotProps={{
                                        field: { clearable: false },
                                        textField: {
                                          fullWidth: true,
                                          size: 'small',
                                          placeholder: 'DD/MM/YYYY',
                                          onClick: () => setOpenEventPicker(openKeyEnd),
                                          inputProps: { readOnly: true },
                                          sx: dateSuccessSx(hasEnd)
                                        },
                                        openPickerButton: { edge: 'end' }
                                      }}
                                    />

                                    {hasEnd && (
                                      <i
                                        className='ri-checkbox-circle-fill'
                                        style={{
                                          position: 'absolute',
                                          right: 46,
                                          top: '50%',
                                          transform: 'translateY(-50%)',
                                          color: '#38ad3e',
                                          fontSize: 18,
                                          pointerEvents: 'none'
                                        }}
                                      />
                                    )}
                                  </Box>
                                </Box>
                              </Box>
                            )
                          })}
                        </Box>
                      </LocalizationProvider>
                    )}
                  </Box>
                </Box>
                <Grid item xs={12}>
                  <Divider sx={{ borderStyle: 'dashed' }} />
                </Grid>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mt: 4
                  }}
                >
                  {/* Back - Left */}
                  <Button
                    variant='outlined'
                    onClick={() => {
                      if (projectStep === 1) {
                        setPageMode('list') // ⬅ กลับหน้า list
                      } else {
                        setProjectStep(prev => prev - 1) // ⬅ กลับ card ก่อนหน้า
                      }
                    }}
                    sx={{
                      height: 46,
                      borderRadius: 1,
                      fontWeight: 800,
                      letterSpacing: 0.3,
                      borderColor: '#cfe0f3',
                      color: '#1f4f7a',
                      backgroundColor: '#ffffff',
                      '&:hover': {
                        borderColor: '#9fc0e6',
                        backgroundColor: '#f7f9fc'
                      },
                      gap: 2
                    }}
                  >
                    <i className='ri-arrow-left-line' style={{ fontSize: 18 }} />
                    Back
                  </Button>
                  <Button
                    variant='contained'
                    onClick={async () => {
                      const controller = new AbortController() // Initialize the controller
                      const signal = controller.signal // Get the signal
                      try {
                        // Trigger the fetchMasterPlanStep2T function again with the signal
                        await fetchMasterPlanStep2T(projectId, signal) // Pass projectId and signal
                        const ok = await handleUpdateInfoProject()
                        if (!ok) return

                        const { mapped, checked } = await fetchMasterPlanStep2T(projectId, signal)

                        // (optional) ถ้าต้องการ log ผลทันทีโดยไม่รอ state
                        // console.log('Step2 mapped:', mapped)
                        // console.log('Step2 checked:', checked)
                        didInitStep2.current = false
                        setProjectHeader({
                          projectCode: projectCode || '',
                          mt_id: addTemplateId || '0',
                          templateName: templateName || '',
                          projectModel: projectModel || '',
                          partNo: partNo || '',
                          partName: partName || ''
                        })

                        // 🔹 Go to step 2
                        if (projectStep === 1) {
                          setProjectStep(2)
                        } else {
                          handleSave()
                        }

                        setRefreshKey(k => k + 1) // Trigger refresh
                      } catch (err) {
                        // 🔴 Error handling
                        alert('Save project failed กรุณาตรวจสอบข้อมูล')
                      }
                    }}
                    sx={{
                      height: 46,
                      borderRadius: 1,
                      fontWeight: 800,
                      letterSpacing: 0.3,
                      background: 'linear-gradient(135deg, #506cd1 0%, #506cd1 100%)',
                      boxShadow: '0 12px 22px rgba(47, 60, 126, 0.25)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #3450b5ff 0%, #3450b5ff 100%)',
                        boxShadow: '0 14px 26px rgba(47, 60, 126, 0.32)'
                      },
                      gap: 2
                    }}
                  >
                    Next
                    <i className='ri-arrow-right-line' style={{ fontSize: 18 }} />
                  </Button>
                </Box>
              </Box>
            </Card>
          )}
          {projectStep === 2 && (
            <Card style={{ borderRadius: 20, padding: '25px  25px' }}>
              <Card
                sx={{
                  borderRadius: 3,
                  border: '1px solid #e6eefb',
                  background: 'linear-gradient(180deg, #fbfdff 0%, #f6f9ff 100%)',
                  boxShadow: '0 10px 25px rgba(31,79,122,0.06)',
                  mb: 2.5
                }}
              >
                <Box sx={{ p: 3.2 }}>
                  {/* Title */}
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 3.4 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2 }}>
                      <Box
                        sx={{
                          width: 42,
                          height: 42,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: '#1f4f7a',
                          padding: '5px 5px'
                        }}
                      >
                        <i className='ri-information-line' style={{ fontSize: 22, color: '#ffffffff' }} />
                      </Box>

                      <Box sx={{ gap: 1.2 }}>
                        <Typography sx={{ fontSize: 20, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                          Project Detail
                        </Typography>
                        <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>
                          Header information for project detail ( ข้อมูลของโปรเจค )
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                  <Box sx={{ borderBottom: '1px dashed #d7e3f5', mb: 1.6 }} />
                  {/* Content */}
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 500, color: '#1f4f7a', mb: 0.4 }}>
                          PROJECT CODE
                        </Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          # {projectHeader.projectCode || '-'}
                        </Typography>
                      </Box>
                    </Grid>
                    {/* ---- */}
                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>MODEL</Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          {projectHeader.projectModel || '-'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                          TEMPLATE
                        </Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          {projectHeader.templateName || 'NOT USE TEMPLATE'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                          PART NO
                        </Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          {projectHeader.partNo || '-'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={8}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                          PART NAME
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: 14,
                            fontWeight: 900,
                            color: '#2d7db7ff',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {projectHeader.partName || '-'}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </Box>
              </Card>

              <Card
                sx={{
                  borderRadius: 3,
                  border: '1px solid #e6eefb',
                  boxShadow: '0 10px 25px rgba(31,79,122,0.06)'
                }}
              >
                <Box sx={{ p: 2.2 }}>
                  {/* Title */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2, mb: 2, padding: '8px 5px' }}>
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#1f4f7a'
                      }}
                    >
                      <i className='ri-file-list-3-line' style={{ fontSize: 22, color: '#ffffffff' }} />
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 19, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                        TBKK Event Detail
                      </Typography>
                      <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>
                        Define start/end date for each TBKK event ( กำหนดวันเริ่ม - จบของแต่ละกิจกรรม )
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ border: '1px solid #e6eefb', borderRadius: 2.5, overflow: 'hidden', background: '#fff' }}>
                    <table className={tableStyles.table} style={{ margin: 0 }}>
                      <thead>
                        <tr>
                          <th style={{ width: 14, background: '#012044ff' }} />
                          <th
                            style={{
                              width: 40,
                              fontSize: 20,
                              textAlign: 'center',
                              background: '#2f6ec6ff',
                              color: '#fff'
                            }}
                          >
                            ✓
                          </th>
                          <th
                            style={{
                              background: '#012044',
                              color: '#fff',
                              textAlign: 'center',
                              fontWeight: 600,
                              display: 'none'
                            }}
                          >
                            id
                          </th>
                          <th style={{ background: '#012044', color: '#fff', textAlign: 'center', fontWeight: 600 }}>
                            TBKK EVENT
                          </th>
                          <th style={{ background: '#012044', color: '#fff', textAlign: 'center', fontWeight: 600 }}>
                            START DATE
                          </th>
                          <th style={{ background: '#012044', color: '#fff', textAlign: 'center', fontWeight: 600 }}>
                            END DATE
                          </th>
                          <th style={{ background: '#012044', color: '#fff', textAlign: 'center', fontWeight: 600 }}>
                            STATUS
                          </th>
                        </tr>
                      </thead>
                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <tbody>
                          {rows.map((r, idx) => {
                            const checked = Boolean(checkedMap?.[r.id])
                            const enabled = checked // ✅ ใช้ตรง ๆ
                            const rowStyle = !checked ? { opacity: 0.6 } : undefined

                            return (
                              <tr key={r.id} style={rowStyle}>
                                {idx === 0 && (
                                  <td
                                    rowSpan={rows.length}
                                    style={{
                                      background: 'rgb(56 62 94 / 93%)',
                                      verticalAlign: 'middle'
                                    }}
                                  >
                                    <div style={{ transform: 'rotate(-90deg)', fontWeight: 900, color: '#fff' }}>
                                      TBKK EVENT ( กิจกรรมภายในบริษัท )
                                    </div>
                                  </td>
                                )}
                                <td align='center' style={{ padding: '0px' }}>
                                  <Checkbox
                                    checked={checked}
                                    onChange={() => toggleChecked(r.id)}
                                    disabled={loading} // ใช้ loading ตัวเดียวพอ
                                  />
                                </td>
                                <td align='center' style={{ fontWeight: 700, display: 'none' }}>
                                  {r.mmpId}
                                </td>

                                <td align='center' style={{ fontWeight: 700 }}>
                                  {r.name}
                                </td>

                                <td align='center'>
                                  <DatePicker
                                    value={startDateMap[r.id] || null}
                                    // ✅ Lock: Start ต้องไม่เกิน End
                                    maxDate={endDateMap[r.id] ? dayjs(endDateMap[r.id]) : undefined}
                                    onChange={v => {
                                      const nextStart = v
                                      const currEnd = endDateMap[r.id] || null

                                      // ✅ กันหลุด (ถ้า somehow เลือกได้/พิมพ์ได้)
                                      if (nextStart && currEnd) {
                                        const sD = dayjs(nextStart)
                                        const eD = dayjs(currEnd)
                                        if (sD.isAfter(eD, 'day')) {
                                          // จะใช้ Swal ก็ได้ แต่ไม่บังคับ
                                          // Swal.fire({ icon:'warning', title:'Invalid Date', text:'Start Date ห้ามมากกว่า End Date' })
                                          return
                                        }
                                      }

                                      setStartDateMap(prev => ({ ...prev, [r.id]: nextStart }))
                                    }}
                                    format='DD/MM/YYYY'
                                    disabled={!enabled}
                                    open={openPickerId === `start_${r.id}`}
                                    onOpen={() => setOpenPickerId(`start_${r.id}`)}
                                    onClose={() => setOpenPickerId(null)}
                                    slotProps={{
                                      textField: {
                                        size: 'small',
                                        placeholder: 'DD/MM/YYYY',
                                        sx: datePickerSx,
                                        inputProps: { readOnly: true },
                                        onClick: () => {
                                          if (enabled) setOpenPickerId(`start_${r.id}`)
                                        }
                                      }
                                    }}
                                  />
                                </td>

                                <td align='center'>
                                  <DatePicker
                                    value={endDateMap[r.id] || null}
                                    // ✅ Lock: End ต้องไม่ต่ำกว่า Start
                                    minDate={startDateMap[r.id] ? dayjs(startDateMap[r.id]) : undefined}
                                    onChange={v => {
                                      const nextEnd = v
                                      const currStart = startDateMap[r.id] || null

                                      // ✅ กันหลุด
                                      if (nextEnd && currStart) {
                                        const sD = dayjs(currStart)
                                        const eD = dayjs(nextEnd)
                                        if (eD.isBefore(sD, 'day')) {
                                          // Swal.fire({ icon:'warning', title:'Invalid Date', text:'End Date ห้ามน้อยกว่า Start Date' })
                                          return
                                        }
                                      }

                                      setEndDateMap(prev => ({ ...prev, [r.id]: nextEnd }))
                                    }}
                                    format='DD/MM/YYYY'
                                    disabled={!enabled}
                                    open={openPickerId === `end_${r.id}`}
                                    onOpen={() => setOpenPickerId(`end_${r.id}`)}
                                    onClose={() => setOpenPickerId(null)}
                                    slotProps={{
                                      textField: {
                                        size: 'small',
                                        placeholder: 'DD/MM/YYYY',
                                        sx: datePickerSx,
                                        inputProps: { readOnly: true },
                                        onClick: () => {
                                          if (enabled) setOpenPickerId(`end_${r.id}`)
                                        }
                                      }
                                    }}
                                  />
                                </td>

                                <td align='center'>
                                  <Chip
                                    label={statusMap[r.id] || 'In Progress'}
                                    sx={{
                                      ...statusChipSx(statusMap[r.id]),
                                      fontWeight: 800,
                                      minWidth: 140
                                    }}
                                  />
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </LocalizationProvider>
                    </table>
                  </Box>
                </Box>
              </Card>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mt: 4
                }}
              >
                <Button
                  variant='outlined'
                  onClick={() => setProjectStep(prev => prev - 1)}
                  sx={{
                    height: 46,
                    borderRadius: 1,
                    fontWeight: 800,
                    letterSpacing: 0.3,
                    borderColor: '#cfe0f3',
                    color: '#1f4f7a',
                    backgroundColor: '#ffffff',
                    '&:hover': {
                      borderColor: '#9fc0e6',
                      backgroundColor: '#f7f9fc'
                    },
                    gap: 2
                  }}
                >
                  <i className='ri-arrow-left-line' />
                  Back
                </Button>
                <Button
                  variant='contained'
                  onClick={async e => {
                    e.stopPropagation?.()
                    const controller = new AbortController()

                    try {
                      await saveProjectMasterPlan()

                      const ip_id = Number(ipPos?.ip_id ?? projectId)

                      if (!ip_id) throw new Error('ip_id not found (ไม่พบ ip_id)')

                      // ✅ ได้ค่ากลับมาจริง
                      const { mapped: step2Rows, checked: checkedStep2 } = await fetchMasterPlanStep2T(
                        ip_id,
                        controller.signal
                      )

                      // // console.log('[Step2] rows =>', step2Rows)
                      // // console.log('[Step2] checked =>', checkedStep2)
                      // alert('[Step2] rows =>\n' + JSON.stringify(step2Rows, null, 2))

                      if (!Array.isArray(step2Rows) || step2Rows.length === 0) {
                        Swal.fire({ icon: 'warning', title: 'ไม่พบข้อมูล Step 2', text: 'Step2 list ว่าง (empty)' })

                        return
                      }

                      // ✅ เอาเฉพาะแถวที่ enable/checked เท่านั้น
                      const picked = step2Rows.filter(x => Boolean(checkedStep2?.[String(x.id)]) === true)

                      // console.log('[Step2] picked =>', picked)

                      // alert('[Step2] picked =>\n' + JSON.stringify(picked, null, 2))

                      // ✅ ดึง mmp_id จากแถวที่เลือก (ใช้ mmpId)
                      const mmpIds = Array.from(
                        new Set(picked.map(x => Number(x?.mmpId ?? 0)).filter(n => Number.isFinite(n) && n > 0))
                      )

                      // console.log('[Step2] mmpIds =>', mmpIds)
                      // alert('Selected mmp_id => ' + mmpIds.join(','))
                      if (mmpIds.length === 0) {
                        Swal.fire({
                          icon: 'warning',
                          title: 'ไม่พบ mmp_id ที่เลือก',
                          text: 'กรุณาเลือก/Enable checkbox ใน Step 2 ก่อน'
                        })

                        return
                      }

                      setMmpIds(mmpIds)

                      // ✅ call APQP_PHASE_API ด้วย mmp_id=1,2,3
                      const qs = encodeURIComponent(mmpIds.join(','))
                      const url = `${APQP_PHASE_API}?mmp_id=${qs}&ip_id=${projectId}`

                      // console.log('[Step3] call =>', url)
                      setApqpLoading(true)
                      const r2 = await fetch(url, { signal: controller.signal })

                      if (!r2.ok) throw new Error(`GetListAPQPPhase failed: HTTP ${r2.status}`)
                      const json2 = await r2.json()
                      const list2 = normalizeList(json2)
                      const mappedApqp = (list2 || [])
                        .map(x => ({
                          ma_id: Number(x?.ma_id ?? x?.apqp_id ?? x?.id),
                          mpp_id: Number(x?.mpp_id ?? x?.phase_id ?? x?.phase),
                          ma_name: String(x?.ma_name ?? x?.apqp_name ?? x?.name ?? '').trim(),
                          ipid_status_flg: String(
                            x?.ipid_status_flg ?? x?.ipid_status_flg ?? x?.ipid_status_flg ?? ''
                          ).trim()
                        }))
                        .filter(x => x.ma_id && x.ma_name)
                      const dedup = Array.from(new Map(mappedApqp.map(x => [String(x.ma_id), x])).values())
                      setApqpRows(dedup)
                      setProjectStep(prev => prev + 1)
                    } catch (err) {
                      // console.error(err)
                      // Swal.fire({
                      //   icon: 'error',
                      //   title: 'Save Master Plan failed',
                      //   text: err?.message || 'กรุณาตรวจสอบข้อมูล'
                      // })
                    } finally {
                      controller.abort()
                      setApqpLoading(false)
                    }
                  }}
                  sx={{
                    height: 46,
                    borderRadius: 1,
                    fontWeight: 800,
                    letterSpacing: 0.3,
                    background: 'linear-gradient(135deg, #506cd1 0%, #506cd1 100%)',
                    boxShadow: '0 12px 22px rgba(47, 60, 126, 0.25)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #3450b5ff 0%, #3450b5ff 100%)',
                      boxShadow: '0 14px 26px rgba(47, 60, 126, 0.32)'
                    },
                    gap: 2
                  }}
                >
                  Next
                  <i className='ri-arrow-right-line' />
                </Button>
              </Box>
            </Card>
          )}
          {projectStep === 3 && (
            <Card style={{ borderRadius: 20, padding: '25px  25px' }}>
              <Card
                sx={{
                  borderRadius: 3,
                  border: '1px solid #e6eefb',
                  background: 'linear-gradient(180deg, #fbfdff 0%, #f6f9ff 100%)',
                  boxShadow: '0 10px 25px rgba(31,79,122,0.06)',
                  mb: 2.5
                }}
              >
                <Box sx={{ p: 3.2 }}>
                  {/* Title */}
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 3.4 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2 }}>
                      <Box
                        sx={{
                          width: 42,
                          height: 42,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: '#1f4f7a',
                          padding: '5px 5px'
                        }}
                      >
                        <i className='ri-information-line' style={{ fontSize: 22, color: '#ffffffff' }} />
                      </Box>

                      <Box sx={{ gap: 1.2 }}>
                        <Typography sx={{ fontSize: 20, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                          Project Detail
                        </Typography>
                        <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>
                          Header information for project detail ( ข้อมูลของโปรเจค )
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                  <Box sx={{ borderBottom: '1px dashed #d7e3f5', mb: 1.6 }} />
                  {/* Content */}
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 500, color: '#1f4f7a', mb: 0.4 }}>
                          PROJECT CODE
                        </Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          # {projectHeader.projectCode || '-'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>MODEL</Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          {projectHeader.projectModel || '-'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                          TEMPLATE
                        </Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          {projectHeader.templateName || 'NOT USE TEMPLATE'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                          PART NO
                        </Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          {projectHeader.partNo || '-'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={8}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                          PART NAME
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: 14,
                            fontWeight: 900,
                            color: '#2d7db7ff',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {projectHeader.partName || '-'}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </Box>
              </Card>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <PhaseCardWizard
                  phaseId={activePhase}
                  rows={apqpByPhase[activePhase] || []}
                  loading={apqpLoading}
                  phaseLocked={isPhaseLocked(apqpByPhase[activePhase] || [])}
                />
              </LocalizationProvider>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 4 }}>
                <Button
                  variant='outlined'
                  onClick={e => {
                    e.stopPropagation()

                    // ✅ ถ้าอยู่ phase > 1 ให้ถอย phase, ถ้าอยู่ phase1 ให้ถอย step
                    setActivePhase(p => {
                      if (p > 1) return p - 1
                      setProjectStep(prev => prev - 1)

                      return p
                    })
                  }}
                  sx={{
                    height: 46,
                    borderRadius: 1,
                    fontWeight: 800,
                    letterSpacing: 0.3,
                    borderColor: '#cfe0f3',
                    color: '#1f4f7a',
                    backgroundColor: '#ffffff',
                    '&:hover': { borderColor: '#9fc0e6', backgroundColor: '#f7f9fc' },
                    gap: 2
                  }}
                >
                  <i className='ri-arrow-left-line' />
                  Back
                </Button>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Button
                    disabled={savingPpapStep4 || phaseLocked}
                    onClick={async e => {
                      e.stopPropagation()

                      if (savingPpapStep4 || phaseLocked) {
                        if (phaseLocked) {
                          await Swal.fire({
                            icon: 'warning',
                            title: 'Phase Locked',
                            text: `Phase ${activePhase} ถูกส่งแล้ว ไม่สามารถ Submit ซ้ำได้`,
                            confirmButtonText: 'OK',
                            showConfirmButton: true,
                            allowOutsideClick: false,
                            allowEscapeKey: false,
                            backdrop: `rgb(255 255 255 / 0%)`,
                            customClass: { popup: 'swal2-blur-overlay' },
                            didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
                          })
                        }
                        return
                      }

                      try {
                        setSavingPpapStep4(true)

                        const phaseNo = Number(activePhase) || 1
                        const phaseRows = (apqpRows || []).filter(r => Number(r?.mpp_id) === phaseNo)

                        if (!phaseRows.length) {
                          await Swal.fire({
                            icon: 'warning',
                            title: 'ไม่มีข้อมูลใน Phase นี้',
                            text: `Phase ${phaseNo} ไม่มีรายการสำหรับส่งเมล`,
                            confirmButtonText: 'OK',
                            showConfirmButton: true,
                            allowOutsideClick: false,
                            allowEscapeKey: false,
                            backdrop: `rgb(255 255 255 / 0%)`,
                            customClass: { popup: 'swal2-blur-overlay' },
                            didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
                          })
                          return
                        }

                        const picked = phaseRows
                          .map(r => ({ r, key: String(r.ma_id) }))
                          .filter(x => Boolean(checkedByRow?.[x.key]) === true)

                        if (picked.length === 0) {
                          await Swal.fire({
                            icon: 'warning',
                            title: 'กรุณาเลือกอย่างน้อย 1 รายการ',
                            text: `Please select at least one item in Phase ${phaseNo}.`,
                            confirmButtonText: 'OK',
                            showConfirmButton: true,
                            allowOutsideClick: false,
                            allowEscapeKey: false,
                            backdrop: `rgb(255 255 255 / 0%)`,
                            customClass: { popup: 'swal2-blur-overlay' },
                            didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
                          })
                          return
                        }

                        const missing = []

                        picked.forEach(x => {
                          const key = x.key
                          const name = String(x.r?.ma_name ?? `MA#${key}`)

                          const deptArr = Array.isArray(deptByRow?.[key]) ? deptByRow[key] : []
                          const picArr = Array.isArray(picByRow?.[key]) ? picByRow[key] : []
                          const s = startDateApqp?.[key]
                          const ed = endDateApqp?.[key]

                          const fields = []

                          if (!deptArr.length) fields.push('Department')
                          if (!picArr.length) fields.push('PIC')
                          if (!s) fields.push('Start Date')
                          if (!ed) fields.push('End Date')

                          if (s && ed) {
                            const sD = dayjs(s)
                            const eD = dayjs(ed)
                            if (eD.isBefore(sD, 'day')) {
                              fields.push('End Date ต้องมากกว่าหรือเท่ากับ Start Date')
                            }
                          }

                          if (fields.length) missing.push({ name, fields })
                        })

                        if (missing.length) {
                          await Swal.fire({
                            icon: 'warning',
                            title: 'ข้อมูลไม่ครบ',
                            html: `
            <div style="text-align:left">
              <ul style="margin:0; padding-left:18px;">
                ${missing.map(m => `<li><b>${m.name}</b> : ${m.fields.join(', ')}</li>`).join('')}
              </ul>
            </div>
          `,
                            confirmButtonText: 'OK',
                            showConfirmButton: true,
                            allowOutsideClick: false,
                            allowEscapeKey: false,
                            backdrop: `rgb(255 255 255 / 0%)`,
                            customClass: { popup: 'swal2-blur-overlay' },
                            didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
                          })
                          return
                        }

                        const ma_name = picked.map(x => x.r?.ma_name ?? '')
                        const mpp_id = picked.map(x => Number(x.r?.mpp_id ?? null))

                        const sd_id = picked.map(x => {
                          const deptArr = Array.isArray(deptByRow?.[x.key]) ? deptByRow[x.key] : []
                          return deptArr.length ? Number(deptArr[0]) : null
                        })

                        const su_id = picked.map(x => {
                          const userArr = Array.isArray(picByRow?.[x.key]) ? picByRow[x.key].map(String) : []
                          return userArr.length ? userArr.join(',') : null
                        })

                        const ipid_start_date = picked.map(x => {
                          const s = startDateApqp?.[x.key]
                          return s ? dayjs(s).format('YYYY-MM-DD') : null
                        })

                        const ipid_end_date = picked.map(x => {
                          const ed = endDateApqp?.[x.key]
                          return ed ? dayjs(ed).format('YYYY-MM-DD') : null
                        })

                        const payload = {
                          ip_id: projectId,
                          phaseNo,
                          ma_name,
                          mpp_id,
                          sd_id,
                          su_id,
                          ipid_start_date,
                          ipid_end_date,
                          created_by: user?.employeeID || ''
                        }

                        const res = await fetch(
                          'http://192.168.161.79:5010/apiTrackingSystem/manageProject/InsertAPQPByPhase',
                          {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(payload)
                          }
                        )

                        const text = await res.text().catch(() => '')

                        if (!res.ok) {
                          throw new Error(`InsertAPQPByPhase failed ${res.status} ${text}`)
                        }

                        await Swal.fire({
                          icon: 'success',
                          title: 'Success',
                          text: `Submit Phase ${phaseNo} เรียบร้อย`,
                          timer: 1000,
                          showConfirmButton: false,
                          backdrop: `rgb(255 255 255 / 0%)`,
                          customClass: { popup: 'swal2-blur-overlay' },
                          didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
                        })

                        // ✅ รีเฟรสทั้งชุดหลัง Send Phase
                        await reloadApqpPhaseAll()

                        // ✅ ถ้าต้องการให้อยู่ phase เดิมแล้วเห็น lock ทันที ใช้บรรทัดนี้พอ
                        setActivePhase(phaseNo)
                      } catch (err) {
                        console.error(err)

                        await Swal.fire({
                          icon: 'error',
                          title: 'Submit Failed',
                          text: err?.message || 'กรุณาตรวจสอบข้อมูล',
                          confirmButtonText: 'OK',
                          showConfirmButton: true,
                          allowOutsideClick: false,
                          allowEscapeKey: false,
                          backdrop: `rgb(255 255 255 / 0%)`,
                          customClass: { popup: 'swal2-blur-overlay' },
                          didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
                        })
                      } finally {
                        setSavingPpapStep4(false)
                      }
                    }}
                    sx={{
                      height: 46,
                      borderRadius: 1,
                      fontWeight: 800,
                      background: phaseLocked ? '#e5e7eb' : '#00ff082c',
                      color: phaseLocked ? '#9ca3af' : '#44b530',
                      border: phaseLocked ? '1px solid #d1d5db' : '1px solid #29a2144b',
                      cursor: phaseLocked ? 'not-allowed' : 'pointer',
                      '&:hover': {
                        background: phaseLocked ? '#e5e7eb' : '#00ff0814',
                        border: phaseLocked ? '1px solid #d1d5db' : '1px solid #29a2143c'
                      },
                      '&.Mui-disabled': {
                        background: phaseLocked ? '#e5e7eb' : '#f3f4f6',
                        color: phaseLocked ? '#9ca3af' : '#bdbdbd',
                        border: phaseLocked ? '1px solid #d1d5db' : '1px solid #e5e7eb'
                      },
                      gap: 2
                    }}
                  >
                    {savingPpapStep4
                      ? 'Saving...'
                      : phaseLocked
                        ? `Phase ${activePhase} Locked`
                        : `Submit Phase ${activePhase} (บันทึกและส่งเมลเฉพาะ phase นี้)`}
                    <i className={phaseLocked ? 'ri-lock-2-fill' : 'ri-mail-send-fill'} />
                  </Button>
                  <Button
                    variant='contained'
                    disabled={savingStep3}
                    onClick={async e => {
                      e.stopPropagation()
                      if (savingStep3) return

                      // ✅ Wizard: ถ้ายังไม่ถึง phase5 ให้ไป phase ถัดไปก่อน (ยังไม่ส่ง payload)
                      if (activePhase < 5) {
                        setActivePhase(p => p + 1)

                        return
                      }

                      // ✅ ถึง phase5 แล้วค่อย Save รวมทุก phase ทีเดียว
                      try {
                        setSavingStep3(true)

                        // ✅ picked = เลือกเฉพาะที่ checked
                        const picked = (apqpRows || [])
                          .map(r => ({ r, key: String(r.ma_id) }))
                          .filter(x => Boolean(checkedByRow?.[x.key]) === true)

                        // ✅ 0) ต้องเลือกอย่างน้อย 1 รายการ
                        if (picked.length === 0) {
                          await Swal.fire({
                            icon: 'warning',
                            title: 'กรุณาเลือกอย่างน้อย 1 รายการ',
                            text: 'Please select at least one APQP item.',
                            confirmButtonText: 'OK',
                            showConfirmButton: true,
                            allowOutsideClick: false,
                            allowEscapeKey: false,
                            backdrop: `rgb(255 255 255 / 0%)`,
                            customClass: { popup: 'swal2-blur-overlay' },
                            didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
                          })

                          return
                        }

                        // ✅ 1) Validate: ห้ามมีค่าว่าง + บอกว่าอะไรว่าง
                        const missing = [] // { name, fields[] }

                        picked.forEach(x => {
                          const key = x.key
                          const name = String(x.r?.ma_name ?? `MA#${key}`).trim()

                          const deptArr = Array.isArray(deptByRow?.[key]) ? deptByRow[key] : []
                          const picArr = Array.isArray(picByRow?.[key]) ? picByRow[key] : []
                          const s = startDateApqp?.[key]
                          const ed = endDateApqp?.[key]

                          const fields = []

                          if (!deptArr.length) fields.push('Department (แผนก)')
                          if (!picArr.length) fields.push('PIC (ผู้รับผิดชอบ)')
                          if (!s) fields.push('Start Date (วันเริ่ม)')
                          if (!ed) fields.push('End Date (วันจบ)')

                          // (Option) ถ้าต้องการบังคับวัน: End Date >= Start Date
                          if (s && ed) {
                            const sD = dayjs(s)
                            const eD = dayjs(ed)

                            if (eD.isBefore(sD, 'day')) fields.push('End Date ต้องมากกว่าหรือเท่ากับ Start Date')
                          }

                          if (fields.length) missing.push({ name, fields })
                        })
                        if (missing.length > 0) {
                          const html = `
                              <div style="text-align:left; line-height:1.6;">
                                <div style="font-weight:700; margin-bottom:8px;">
                                  พบข้อมูลว่าง (Missing fields) กรุณากรอกให้ครบ:
                                </div>
                                <ul style="margin:0; padding-left:18px;">
                                  ${missing
                                    .map(
                                      m =>
                                        `<li><b>${m.name}</b> : ${m.fields.map(f => `<span>${f}</span>`).join(', ')}</li>`
                                    )
                                    .join('')}
                                </ul>
                              </div>
                            `
                          await Swal.fire({
                            icon: 'warning',
                            title: 'กรอกข้อมูลไม่ครบ',
                            html,
                            confirmButtonText: 'OK',
                            showConfirmButton: true,
                            allowOutsideClick: false,
                            allowEscapeKey: false,
                            backdrop: `rgb(255 255 255 / 0%)`,
                            customClass: { popup: 'swal2-blur-overlay' },
                            didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
                          })

                          return
                        }
                        // ✅ ผ่าน validation แล้วค่อย build payload
                        const ma_name = picked.map(x => x.r?.ma_name ?? '')
                        const mpp_id = picked.map(x => Number(x.r?.mpp_id ?? null))

                        // ✅ เลือก 1 แผนก (เอาตัวแรก)
                        const sd_id = picked.map(x => {
                          const deptArr = Array.isArray(deptByRow?.[x.key]) ? deptByRow[x.key] : []

                          return deptArr.length ? Number(deptArr[0]) : null
                        })

                        // ✅ PIC: เก็บหลายคนเป็น "2,6"
                        const su_id = picked.map(x => {
                          const userArr = Array.isArray(picByRow?.[x.key]) ? picByRow[x.key].map(String) : []

                          return userArr.length ? userArr.join(',') : null
                        })

                        const ipid_line_code = picked.map(() => null)

                        const ipid_start_date = picked.map(x => {
                          const s = startDateApqp?.[x.key]

                          return s ? dayjs(s).format('YYYY-MM-DD') : null
                        })

                        const ipid_end_date = picked.map(x => {
                          const ed = endDateApqp?.[x.key]

                          return ed ? dayjs(ed).format('YYYY-MM-DD') : null
                        })

                        const payload = {
                          ip_id: projectId,
                          ma_name,
                          mpp_id,
                          sd_id,
                          su_id,
                          ipid_line_code,
                          ipid_start_date,
                          ipid_end_date,
                          created_by: user?.employeeID || ''
                        }

                        // console.log('[InsertProjectStep3] payload =>', payload)

                        const res = await fetch(
                          'http://192.168.161.79:5010/apiTrackingSystem/manageProject/InsertProjectStep3',
                          {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(payload)
                          }
                        )

                        const text = await res.text().catch(() => '')

                        if (!res.ok) throw new Error(`InsertProjectStep3 failed: HTTP ${res.status} ${text}`)

                        await Swal.fire({
                          icon: 'success',
                          title: 'Updated',
                          text: 'แก้ไข APQP Detail เรียบร้อยแล้ว',
                          timer: 1000,
                          showConfirmButton: false,
                          backdrop: `rgb(255 255 255 / 0%)`,
                          customClass: { popup: 'swal2-blur-overlay' },
                          didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
                        })

                        setProjectStep(prev => prev + 1)
                      } catch (err) {
                        console.error(err)

                        await Swal.fire({
                          icon: 'error',
                          title: 'Save failed',
                          text: err?.message || 'กรุณาตรวจสอบข้อมูล',
                          confirmButtonText: 'OK',
                          showConfirmButton: true,
                          allowOutsideClick: false,
                          allowEscapeKey: false,
                          backdrop: `rgb(255 255 255 / 0%)`,
                          customClass: { popup: 'swal2-blur-overlay' },
                          didOpen: () => typeof injectSwalStyle === 'function' && injectSwalStyle()
                        })
                      } finally {
                        setSavingStep3(false)
                      }
                    }}
                    sx={{
                      height: 46,
                      borderRadius: 1,
                      fontWeight: 800,
                      letterSpacing: 0.3,
                      background: 'linear-gradient(135deg, #506cd1 0%, #506cd1 100%)',
                      boxShadow: '0 12px 22px rgba(47, 60, 126, 0.25)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #3450b5ff 0%, #3450b5ff 100%)',
                        boxShadow: '0 14px 26px rgba(47, 60, 126, 0.32)'
                      },
                      gap: 2
                    }}
                  >
                    {savingStep3 ? 'Saving...' : activePhase < 5 ? 'Next Phase' : 'Save & Next'}
                    <i className='ri-arrow-right-line' />
                  </Button>
                </Box>
              </Box>
            </Card>
          )}
          {projectStep === 4 && (
            <Card style={{ borderRadius: 20, padding: '25px  25px' }}>
              <Card
                sx={{
                  borderRadius: 3,
                  border: '1px solid #e6eefb',
                  background: 'linear-gradient(180deg, #fbfdff 0%, #f6f9ff 100%)',
                  boxShadow: '0 10px 25px rgba(31,79,122,0.06)',
                  mb: 2.5
                }}
              >
                <Box sx={{ p: 3.2 }}>
                  {/* Title */}
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 3.4 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2 }}>
                      <Box
                        sx={{
                          width: 42,
                          height: 42,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: '#1f4f7a',
                          padding: '5px 5px'
                        }}
                      >
                        <i className='ri-information-line' style={{ fontSize: 22, color: '#fcfcfcff' }} />
                      </Box>

                      <Box sx={{ gap: 1.2 }}>
                        <Typography sx={{ fontSize: 20, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                          Project Detail
                        </Typography>
                        <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>
                          Header information for project detail ( ข้อมูลของโปรเจค )
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                  <Box sx={{ borderBottom: '1px dashed #d7e3f5', mb: 1.6 }} />
                  {/* Content */}
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 500, color: '#1f4f7a', mb: 0.4 }}>
                          PROJECT CODE
                        </Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          # {projectHeader.projectCode || '-'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>MODEL</Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          {projectHeader.projectModel || '-'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                          TEMPLATE
                        </Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          {projectHeader.templateName || 'NOT USE TEMPLATE'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                          PART NO
                        </Typography>
                        <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                          {projectHeader.partNo || '-'}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={8}>
                      <Box
                        sx={{
                          p: 1.3,
                          borderRadius: 2,
                          background: '#ffffff',
                          border: '1px solid #e8effb',
                          padding: '8px 15px'
                        }}
                      >
                        <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                          PART NAME
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: 14,
                            fontWeight: 900,
                            color: '#2d7db7ff',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {projectHeader.partName || '-'}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </Box>
              </Card>
              <Card style={{ borderRadius: 20, padding: '10px  10px' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2, mb: 2, padding: '8px 5px' }}>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: '#1f4f7a'
                    }}
                  >
                    <i className='ri-file-list-3-line' style={{ fontSize: 22, color: '#ffffffff' }} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: 19, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                      PPAP Customer Requirement
                    </Typography>
                    <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>
                      Define start/end date for each PPAP Customer Requirement ( กำหนดวันเริ่ม - จบของแต่ละกิจกรรม
                      เเละผู้รับผิดชอบ )
                    </Typography>
                  </Box>
                </Box>
                <div style={{ border: '1px solid #e0e0e0', borderRadius: 12, overflow: 'hidden' }}>
                  <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <table className={tableStyles.table} style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead style={{ background: '#eef3ff' }}>
                        <tr>
                          <th
                            style={{
                              width: 40,
                              fontSize: 20,
                              textAlign: 'center',
                              background: '#2f6ec6ff',
                              color: '#fff'
                            }}
                          >
                            ✓
                          </th>
                          <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                            PPAP NO.
                          </th>
                          <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                            PPAP Name
                          </th>
                          <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                            Department
                          </th>
                          <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                            PIC
                          </th>
                          <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                            Start Date
                          </th>
                          <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                            End Date
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {ppapItems.map((item, index) => {
                          const rowNo = buildApqpNo(item.mpi_id, index)

                          // ✅ ใช้ status เป็นค่าเริ่มต้นเท่านั้น (ไม่ล็อก)
                          const defaultChecked = Number(item?.status ?? 0) === 1

                          // ✅ checkbox state: ถ้า state ยังไม่มี ให้ใช้ defaultChecked
                          const checked = Boolean(
                            Object.prototype.hasOwnProperty.call(checkedByRowPpap || {}, rowNo)
                              ? checkedByRowPpap[rowNo]
                              : defaultChecked
                          )

                          // ✅ ตัวคุม input ทั้งแถว
                          const disabledRow = !checked

                          // ✅ จางเมื่อปิด (แต่ checkbox ยังคลิกได้)
                          const rowInactiveStyle = disabledRow ? { opacity: 0.55, background: '#fafbff' } : {}

                          return (
                            <tr key={`${item.mpi_id}-${index}`} style={{ ...rowInactiveStyle }}>
                              {/* ✅ checkbox: เปิด/ปิด แถวได้เสมอ */}
                              <td style={{ textAlign: 'center' }}>
                                <Checkbox
                                  color='primary'
                                  checked={checked}
                                  onChange={() => toggleRowCheckedPpap(rowNo)}
                                />
                              </td>

                              {/* NO. */}
                              <td style={{ textAlign: 'center', fontWeight: 800 }}>{`1.${index + 1}`}</td>

                              {/* Name */}
                              <td style={{ textAlign: 'center' }}>{item.mpi_name}</td>

                              {/* =========================
          Department (multi)
      ========================= */}
                              <td align='center' style={{ padding: 6 }}>
                                {(() => {
                                  const loadingDept = Boolean(deptLoadingPpap)
                                  const localDept = Array.isArray(deptByRowPpap?.[rowNo]) ? deptByRowPpap[rowNo] : []

                                  const selectedDeptItems = localDept.map(id => {
                                    const d = deptOptionsPpap?.find(x => String(x.sd_id) === String(id))

                                    return d
                                      ? { id: String(id), label: d.sd_dept_aname }
                                      : { id: String(id), label: String(id) }
                                  })

                                  const deptAnchorEl = deptAnchorElByRowPpap?.[rowNo] ?? null

                                  // ✅ disabled ตาม checkbox + loading
                                  const disabledField = disabledRow || loadingDept

                                  const toggleDept = id => {
                                    if (disabledField) return
                                    const sid = String(id)

                                    const next = localDept.includes(sid)
                                      ? localDept.filter(x => x !== sid)
                                      : [...localDept, sid]

                                    handleChangeDeptPpap(rowNo, next)
                                    closeDeptMenuPpap(rowNo)
                                  }

                                  return (
                                    <>
                                      <TextField
                                        size='small'
                                        value=''
                                        placeholder={
                                          loadingDept
                                            ? 'Loading...'
                                            : selectedDeptItems.length
                                              ? ''
                                              : 'เลือก Department'
                                        }
                                        inputProps={{ readOnly: true }}
                                        disabled={disabledField}
                                        onClick={e => {
                                          if (!disabledField) openDeptMenuPpap(rowNo, e.currentTarget)
                                        }}
                                        InputProps={{
                                          startAdornment: selectedDeptItems.length ? (
                                            <InputAdornment position='start'>
                                              <Box
                                                sx={{
                                                  display: 'flex',
                                                  alignItems: 'center',
                                                  gap: 0.8,
                                                  flexWrap: 'nowrap',
                                                  overflowX: 'auto',
                                                  maxWidth: 170,
                                                  py: 0.2
                                                }}
                                                onMouseDown={e => {
                                                  e.preventDefault()
                                                  e.stopPropagation()
                                                }}
                                              >
                                                {selectedDeptItems.map(d => (
                                                  <Chip
                                                    key={d.id}
                                                    label={d.label}
                                                    size='small'
                                                    sx={{
                                                      height: 28,
                                                      borderRadius: 999,
                                                      fontWeight: 700,
                                                      bgcolor: '#f1f1f1'
                                                    }}
                                                  />
                                                ))}
                                              </Box>
                                            </InputAdornment>
                                          ) : null
                                        }}
                                        sx={{
                                          '& .MuiOutlinedInput-root': {
                                            height: 'auto',
                                            width: 200,
                                            minHeight: 40,
                                            borderRadius: 1,
                                            backgroundColor: disabledField ? '#f5f7fb' : '#fff',
                                            '& fieldset': { borderColor: '#cfd7e6' }
                                          },
                                          '& input': { width: 1, minWidth: 10 }
                                        }}
                                      />

                                      <Menu
                                        anchorEl={deptAnchorEl}
                                        open={Boolean(deptAnchorEl)}
                                        onClose={(e, reason) => {
                                          if (reason === 'escapeKeyDown' || reason === 'backdropClick')
                                            closeDeptMenuPpap(rowNo)
                                        }}
                                        disableAutoFocusItem
                                        MenuListProps={{
                                          onMouseDown: e => e.stopPropagation(),
                                          onClick: e => e.stopPropagation()
                                        }}
                                        PaperProps={{
                                          sx: {
                                            mt: 1,
                                            width: 560,
                                            maxWidth: '92vw',
                                            borderRadius: 2,
                                            overflow: 'hidden'
                                          }
                                        }}
                                      >
                                        <Box
                                          sx={{
                                            px: 2,
                                            py: 1.5,
                                            bgcolor: '#c4d5f0ff',
                                            borderBottom: '1px solid #dbe7ff'
                                          }}
                                        >
                                          <Typography sx={{ fontSize: 14, fontWeight: 500, color: '#4b667aff' }}>
                                            Select Department
                                          </Typography>
                                        </Box>

                                        <Box
                                          sx={{
                                            p: 1.5,
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                                            gap: 0.8,
                                            maxHeight: 360,
                                            overflowY: 'auto'
                                          }}
                                        >
                                          {!deptOptionsPpap?.length ? (
                                            <Typography sx={{ gridColumn: '1 / -1', p: 1, fontSize: 13 }}>
                                              No department
                                            </Typography>
                                          ) : (
                                            deptOptionsPpap.map(d => {
                                              const id = String(d.sd_id ?? d.id)
                                              const label = d.sd_dept_aname ?? d.name ?? id
                                              const active = localDept.includes(id)

                                              return (
                                                <Box
                                                  key={id}
                                                  onMouseDown={e => {
                                                    e.preventDefault()
                                                    e.stopPropagation()
                                                  }}
                                                  onClick={e => {
                                                    e.preventDefault()
                                                    e.stopPropagation()
                                                    toggleDept(id)
                                                  }}
                                                  sx={{
                                                    px: 1,
                                                    py: 1.7,
                                                    borderRadius: 1.5,
                                                    cursor: disabledField ? 'not-allowed' : 'pointer',
                                                    userSelect: 'none',
                                                    opacity: disabledField ? 0.6 : 1,
                                                    border: active ? '1px solid #78b0d6ff' : '1px solid transparent',
                                                    bgcolor: active ? 'rgba(25, 118, 210, 0.19)' : 'transparent',
                                                    '&:hover': {
                                                      bgcolor: disabledField ? 'transparent' : 'rgba(0, 0, 0, 0.06)'
                                                    },
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 0.6
                                                  }}
                                                >
                                                  <Checkbox
                                                    checked={active}
                                                    disabled={disabledField}
                                                    size='small'
                                                    sx={{ p: 0 }}
                                                  />
                                                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#1f2a44' }}>
                                                    {label}
                                                  </Typography>
                                                </Box>
                                              )
                                            })
                                          )}
                                        </Box>
                                      </Menu>
                                    </>
                                  )
                                })()}
                              </td>

                              {/* =========================
          PIC (multi)
      ========================= */}
                              <td align='center' style={{ padding: 6 }}>
                                {(() => {
                                  const deptArr = Array.isArray(deptByRowPpap?.[rowNo]) ? deptByRowPpap[rowNo] : []
                                  const picOptions = usersByRowPpap?.[rowNo] || []
                                  const loadingPic = Boolean(usersLoadingByRowPpap?.[rowNo])
                                  const localPic = Array.isArray(picByRowPpap?.[rowNo]) ? picByRowPpap[rowNo] : []

                                  const picAnchorEl = picAnchorElByRowPpap?.[rowNo] ?? null

                                  // ✅ disabled ตาม checkbox + ยังไม่เลือก dept + loading
                                  const disabledField = disabledRow || deptArr.length === 0 || loadingPic

                                  const selectedPicItems = localPic.map(id => {
                                    const u = picOptions.find(x => String(x.id) === String(id))

                                    return {
                                      id: String(id),
                                      employeeID: u ? String(u.employeeID ?? '') : String(id)
                                    }
                                  })

                                  const togglePic = id => {
                                    if (disabledField) return
                                    const sid = String(id)

                                    const next = localPic.includes(sid)
                                      ? localPic.filter(x => x !== sid)
                                      : [...localPic, sid]

                                    handleChangePicPpap(rowNo, next)
                                    closePicMenuPpap(rowNo)
                                  }

                                  return (
                                    <>
                                      <TextField
                                        size='small'
                                        value=''
                                        placeholder={
                                          disabledRow
                                            ? 'เลือก Department ก่อน'
                                            : deptArr.length === 0
                                              ? 'เลือก Department ก่อน'
                                              : loadingPic
                                                ? 'Loading...'
                                                : selectedPicItems.length
                                                  ? ''
                                                  : 'Select Employee'
                                        }
                                        inputProps={{ readOnly: true }}
                                        disabled={disabledField}
                                        onClick={e => {
                                          if (!disabledField) openPicMenuPpap(rowNo, e.currentTarget)
                                        }}
                                        InputProps={{
                                          startAdornment: selectedPicItems.length ? (
                                            <InputAdornment position='start'>
                                              <Box
                                                sx={{
                                                  display: 'flex',
                                                  alignItems: 'center',
                                                  gap: 0.8,
                                                  flexWrap: 'nowrap',
                                                  overflowX: 'auto',
                                                  maxWidth: 170,
                                                  py: 0.2
                                                }}
                                                onMouseDown={e => {
                                                  e.preventDefault()
                                                  e.stopPropagation()
                                                }}
                                              >
                                                {selectedPicItems.map(p => (
                                                  <Chip
                                                    key={p.id}
                                                    avatar={
                                                      <CustomAvatar
                                                        src={`https://intranet.tbkk.co.th/employee_photos/${p.employeeID}.jpg`}
                                                        size={30}
                                                      />
                                                    }
                                                    label={p.employeeID}
                                                    size='small'
                                                    sx={{ height: 28, borderRadius: 999, fontWeight: 700 }}
                                                  />
                                                ))}
                                              </Box>
                                            </InputAdornment>
                                          ) : null
                                        }}
                                        sx={{
                                          width: 200,
                                          '& .MuiOutlinedInput-root': {
                                            height: 'auto',
                                            minHeight: 40,
                                            borderRadius: 1,
                                            backgroundColor: disabledField ? '#f5f7fb' : '#fff',
                                            '& fieldset': { borderColor: '#cfd7e6' }
                                          },
                                          '& input': { padding: '10px 12px', width: 1, minWidth: 10 }
                                        }}
                                      />

                                      <Menu
                                        anchorEl={picAnchorEl}
                                        open={Boolean(picAnchorEl)}
                                        onClose={(e, reason) => {
                                          if (reason === 'escapeKeyDown' || reason === 'backdropClick')
                                            closePicMenuPpap(rowNo)
                                        }}
                                        disableAutoFocusItem
                                        MenuListProps={{
                                          onMouseDown: e => e.stopPropagation(),
                                          onClick: e => e.stopPropagation()
                                        }}
                                        PaperProps={{
                                          sx: {
                                            mt: 1,
                                            width: 640,
                                            maxWidth: '92vw',
                                            borderRadius: 2,
                                            overflow: 'hidden'
                                          }
                                        }}
                                      >
                                        <Box
                                          sx={{
                                            px: 2,
                                            py: 1.5,
                                            bgcolor: '#c4d5f0ff',
                                            borderBottom: '1px solid #dbe7ff'
                                          }}
                                        >
                                          <Typography sx={{ fontSize: 14, fontWeight: 500, color: '#4b667aff' }}>
                                            Select Employee
                                          </Typography>
                                        </Box>

                                        <Box
                                          sx={{
                                            p: 1.5,
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                                            gap: 0.8,
                                            maxHeight: 280,
                                            overflowY: 'auto'
                                          }}
                                        >
                                          {loadingPic ? (
                                            <Typography sx={{ gridColumn: '1 / -1', p: 1, fontSize: 13 }}>
                                              Loading...
                                            </Typography>
                                          ) : !picOptions.length ? (
                                            <Typography sx={{ gridColumn: '1 / -1', p: 1, fontSize: 13 }}>
                                              ไม่พบ User
                                            </Typography>
                                          ) : (
                                            picOptions.map(u => {
                                              const id = String(u.id)
                                              const active = localPic.includes(id)

                                              return (
                                                <Box
                                                  key={id}
                                                  onMouseDown={e => {
                                                    e.preventDefault()
                                                    e.stopPropagation()
                                                  }}
                                                  onClick={e => {
                                                    e.preventDefault()
                                                    e.stopPropagation()
                                                    togglePic(id)
                                                  }}
                                                  sx={{
                                                    px: 1,
                                                    py: 0.9,
                                                    borderRadius: 1.5,
                                                    cursor: disabledField ? 'not-allowed' : 'pointer',
                                                    userSelect: 'none',
                                                    opacity: disabledField ? 0.6 : 1,
                                                    border: active ? '1px solid #1976d2' : '1px solid transparent',
                                                    bgcolor: active ? 'rgba(25,118,210,0.08)' : 'transparent',
                                                    '&:hover': {
                                                      bgcolor: disabledField ? 'transparent' : 'rgba(0,0,0,0.04)'
                                                    },
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 1.0
                                                  }}
                                                >
                                                  <Checkbox
                                                    checked={active}
                                                    disabled={disabledField}
                                                    size='small'
                                                    sx={{ p: 0 }}
                                                  />
                                                  <Avatar
                                                    src={`https://intranet.tbkk.co.th/employee_photos/${u.employeeID}.jpg`}
                                                    sx={{ width: 30, height: 30 }}
                                                  />
                                                  <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                                                    <Typography
                                                      sx={{
                                                        fontSize: 13,
                                                        fontWeight: 800,
                                                        color: '#1f2a44',
                                                        lineHeight: 1.1
                                                      }}
                                                      noWrap
                                                    >
                                                      {fullName(u) || 'No Name'}
                                                    </Typography>
                                                    <Typography
                                                      variant='caption'
                                                      sx={{ fontSize: 11, color: '#6b7a99' }}
                                                    >
                                                      {u.employeeID || '-'} ( {u.department || '-'} )
                                                    </Typography>
                                                  </Box>
                                                </Box>
                                              )
                                            })
                                          )}
                                        </Box>
                                      </Menu>
                                    </>
                                  )
                                })()}
                              </td>
                              {/* ===== Start Date ===== */}
                              <td align='center' style={{ padding: 6 }}>
                                {(() => {
                                  const disabledField = disabledRow
                                  const value = startDatePpap?.[rowNo] ?? null

                                  // ✅ maxStart: start ห้ามเกิน end
                                  const maxStart = endDatePpap?.[rowNo] ?? null

                                  return (
                                    <DateCell
                                      value={value}
                                      disabled={disabledField}
                                      max={maxStart}
                                      onChange={nextStart => {
                                        // ✅ lock: Start ห้ามมากกว่า End
                                        if (nextStart && maxStart && dayjs(nextStart).isAfter(dayjs(maxStart), 'day'))
                                          return

                                        setStartDatePpap(prev => ({ ...prev, [rowNo]: nextStart }))
                                      }}
                                    />
                                  )
                                })()}
                              </td>

                              {/* ===== End Date (MUI DatePicker แบบ Step 3) ===== */}
                              <td align='center' style={{ padding: 6 }}>
                                {(() => {
                                  const disabledField = disabledRow
                                  const value = endDatePpap?.[rowNo] ?? null

                                  // ✅ minEnd: end ห้ามก่อน start
                                  const minEnd = startDatePpap?.[rowNo] ?? null

                                  return (
                                    <DateCell
                                      value={value}
                                      disabled={disabledField}
                                      min={minEnd}
                                      onChange={nextEnd => {
                                        // ✅ lock: End ห้ามก่อน Start
                                        if (nextEnd && minEnd && dayjs(nextEnd).isBefore(dayjs(minEnd), 'day')) return

                                        setEndDatePpap(prev => ({ ...prev, [rowNo]: nextEnd }))
                                      }}
                                    />
                                  )
                                })()}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </LocalizationProvider>
                </div>
              </Card>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mt: 4
                }}
              >
                {/* Back */}
                <Button
                  variant='outlined'
                  onClick={() => setProjectStep(prev => prev - 1)}
                  sx={{
                    height: 46,
                    borderRadius: 1,
                    fontWeight: 800,
                    letterSpacing: 0.3,
                    borderColor: '#cfe0f3',
                    color: '#1f4f7a',
                    backgroundColor: '#ffffff',
                    '&:hover': { borderColor: '#9fc0e6', backgroundColor: '#f7f9fc' },
                    gap: 2
                  }}
                >
                  <i className='ri-arrow-left-line' />
                  Back
                </Button>

                {/* Draft + Save (อยู่ข้างกัน) */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Button
                    variant='contained'
                    disabled={savingPpapStep4}
                    onClick={() => submitPpapStep4('draft')}
                    sx={{
                      height: 46,
                      width: 250,
                      borderRadius: 1,
                      fontWeight: 800,
                      letterSpacing: 0,
                      background: '#ff99002c',
                      color: '#ffa000',
                      border: '1px solid #ffa20069',
                      '&:hover': {
                        background: '#ff99001c',
                        border: '1px solid #ffa20069'
                        // boxShadow: '0 14px 26px rgba(255, 152, 0, 0.28)'
                      },
                      gap: 2
                    }}
                  >
                    {savingPpapStep4 ? 'Saving...' : 'Draft ( บันทึกแบบร่างไว้ )'}
                    <i className='ri-draft-line' />
                  </Button>
                  <Button
                    variant='contained'
                    disabled={savingPpapStep4}
                    onClick={() => submitPpapStep4('save')}
                    sx={{
                      height: 46,
                      borderRadius: 1,
                      fontWeight: 800,
                      letterSpacing: 0.3,
                      background: 'linear-gradient(135deg, #50d168ff 0%, #60d57bff 100%)',
                      // boxShadow: '0 12px 22px rgba(47, 126, 73, 0.25)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #2db846ff 0%, #2db846ff 100%)'
                        // boxShadow: '0 14px 26px rgba(47, 126, 73, 0.25)'
                      },
                      gap: 2
                    }}
                  >
                    {savingPpapStep4 ? 'Saving...' : 'Submit ( บันทึก เเละส่งเมล )'}
                    <i className='ri-add-line' />
                  </Button>
                </Box>
              </Box>
            </Card>
          )}
        </Box>
      </Box>
    </>
  ) : pageMode === 'newProjectView' ? (
    <Box sx={{ position: 'relative' }}>
      <Box>
        <Box sx={{ mb: 2 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              width: '100%',
              mb: 1
            }}
          >
            {/* ===== LEFT : Title + Breadcrumb ===== */}
            <Box>
              <Typography variant='h3' fontWeight={800}>
                Manage Project ( View )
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
                    Manage Project View
                  </Typography>
                </Breadcrumbs>
              </Stack>
            </Box>

            {/* ===== RIGHT : VIEW MODE + BUTTON ===== */}
            <Box
              sx={{
                ml: 'auto', // ✅ ดันทั้งกล่องไปขวาสุด
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end', // ✅ ชิดขวา
                gap: 1.5
              }}
            >
              {/* VIEW MODE */}
              <Box
                sx={{
                  px: 3.4,
                  py: 3,
                  borderRadius: 2,
                  bgcolor: '#fff0d4',
                  border: '1px solid #ffeadbff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 1
                }}
              >
                <i className='ri-eye-fill' style={{ color: '#ff7700c6' }} />
                <Typography
                  sx={{
                    fontWeight: 800,
                    color: '#ffb400',
                    whiteSpace: 'nowrap'
                  }}
                >
                  VIEW MODE ( ดูข้อมูลได้อย่างเดียว ไม่สามารถแก้ไขข้อมูลได้ )
                </Typography>
              </Box>

              {/* Back to List */}
              <Button
                variant='outlined'
                onClick={() => setPageMode('list')}
                sx={{
                  height: 44,
                  borderRadius: 1,
                  fontWeight: 800,
                  letterSpacing: 0.3,
                  borderColor: '#cfe0f3',
                  color: '#1f4f7a',
                  backgroundColor: '#ffffff',
                  '&:hover': {
                    borderColor: '#9fc0e6',
                    backgroundColor: '#f7f9fc'
                  },
                  gap: 1.5
                }}
              >
                <i className='ri-arrow-left-line' />
                Back to List
              </Button>
            </Box>
          </Box>
        </Box>
        <ProjectTimeline step={projectStep} style={{ marginTop: '-10px' }} />
        {projectStep === 1 && (
          <Card style={{ borderRadius: 20, padding: '5px  25px 20px 25px' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 5 }}>
              <Box
                sx={{
                  borderBottomRightRadius: '10px',
                  borderBottomLeftRadius: '10px',
                  borderTopLeftRadius: '5px',
                  borderTopRightRadius: '5px',
                  border: '1px solid #e6ecf5',
                  background: 'linear-gradient(180deg, #ffffff 0%, #f7f9fc 100%)',
                  boxShadow: '0 10px 28px rgba(25, 45, 90, 0.08)',
                  p: { xs: 5.5, sm: 6 },
                  overflow: 'hidden',
                  position: 'relative'
                }}
              >
                {/* subtle top accent line */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 10,
                    background: 'linear-gradient(45deg, #555ecc, #2a92e5)'
                  }}
                />
                <Box className='flex justify-between gap-6 flex-col sm:flex-row' sx={{ mt: 1 }}>
                  {/* LEFT */}
                  <Box className='flex flex-col gap-2' sx={{ minWidth: 320 }}>
                    <Box className='flex items-center'>
                      <Box
                        sx={{
                          width: 46,
                          height: 46,
                          borderRadius: 2.5,
                          display: 'grid',
                          placeItems: 'center',
                          background: 'linear-gradient(135deg, #2f3c7e 0%, #1f4f7a 100%)',
                          boxShadow: '0 10px 18px rgba(194, 195, 200, 0.25)'
                        }}
                      >
                        <i className='ri-file-list-3-line' style={{ color: '#fff', fontSize: 24 }} />
                      </Box>

                      <Box sx={{ ml: 2.5 }}>
                        <Typography sx={{ fontSize: 22, fontWeight: 900, color: '#1d2a57', lineHeight: 1.1 }}>
                          New Project
                        </Typography>
                        <Typography sx={{ fontSize: 13, color: '#6b7a99', fontWeight: 600, mt: 0.3 }}>
                          Please set the project start date.
                        </Typography>
                      </Box>
                    </Box>

                    {/* Watermark / Template */}
                    <Box sx={{ position: 'relative', height: 64, display: 'flex', alignItems: 'center' }}>
                      <Typography
                        sx={{
                          fontSize: 40,
                          fontWeight: 900,
                          color: '#1d2a57',
                          opacity: 0.3,
                          letterSpacing: 2,
                          userSelect: 'none',
                          textTransform: 'uppercase'
                        }}
                      >
                        {templateName}
                      </Typography>
                    </Box>

                    {/* status chip like PO */}
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Box
                        sx={{
                          px: 1.2,
                          py: 0.6,
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 800,
                          color: '#1f4f7a',
                          backgroundColor: '#eaf2fb',
                          border: '1px solid #d8e6f7'
                        }}
                      >
                        DRAFT
                      </Box>

                      <Box
                        sx={{
                          px: 1.2,
                          py: 0.6,
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 800,
                          color: '#2f3c7e',
                          backgroundColor: '#eef0ff',
                          border: '1px solid #dfe3ff'
                        }}
                      >
                        APQP
                      </Box>
                    </Box>
                  </Box>

                  {/* RIGHT */}
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      minWidth: { xs: '100%', sm: 470 }
                    }}
                  >
                    {/* PO-style rows */}
                    <Box
                      sx={{
                        borderRadius: 2.5,
                        border: '1px solid #e6ecf5',
                        backgroundColor: '#ffffff',
                        p: 2.2
                      }}
                    >
                      {/* Row: Project Code */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.6 }}>
                        <Typography
                          sx={{
                            minWidth: 190,
                            fontWeight: 900,
                            color: '#1f4f7a',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1
                          }}
                        >
                          <i className='ri-hashtag' style={{ fontSize: 18, color: '#2f3c7e' }} />
                          PROJECT CODE
                        </Typography>

                        <TextField
                          size='small'
                          disabled
                          sx={{ width: 260 }}
                          InputProps={{
                            sx: {
                              borderRadius: 2,
                              fontWeight: 700,
                              color: '#6b7a99',
                              backgroundColor: '#f6f8fc'
                            },
                            startAdornment: <span style={{ marginRight: 6, color: '#6b7a99', fontWeight: 800 }}>#</span>
                          }}
                          value={projectCode}
                        />
                      </Box>

                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        {/* Row: APQP Kick Off */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.6 }}>
                          <Typography
                            sx={{
                              minWidth: 190,
                              fontWeight: 900,
                              color: '#1f4f7a',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1
                            }}
                          >
                            <i className='ri-calendar-check-line' style={{ fontSize: 18, color: '#2f3c7e' }} />
                            APQP Kick Off Date
                          </Typography>

                          <DatePicker
                            value={apqpDate}
                            onChange={newValue => setApqpDate(newValue)}
                            open={openApqp}
                            onOpen={() => setOpenApqp(true)}
                            onClose={() => setOpenApqp(false)}
                            format='DD/MM/YYYY'
                            slotProps={{
                              field: { clearable: false },
                              textField: {
                                size: 'small',
                                sx: {
                                  width: 260,
                                  '& .MuiOutlinedInput-root': {
                                    borderRadius: 2,
                                    backgroundColor: '#ffffff'
                                  }
                                },
                                onClick: () => setOpenApqp(true),
                                inputProps: { readOnly: true },
                                InputProps: { sx: { cursor: 'pointer' } }
                              },
                              openPickerButton: { edge: 'end' }
                            }}
                          />
                        </Box>

                        {/* Row: SOP */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Typography
                            sx={{
                              minWidth: 190,
                              fontWeight: 900,
                              color: '#1f4f7a',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1
                            }}
                          >
                            <i className='ri-calendar-event-line' style={{ fontSize: 18, color: '#2f3c7e' }} />
                            Planned SOP Date
                          </Typography>

                          <DatePicker
                            value={sopDate}
                            onChange={newValue => setSopDate(newValue)}
                            open={openSop}
                            onOpen={() => setOpenSop(true)}
                            onClose={() => setOpenSop(false)}
                            format='DD/MM/YYYY'
                            slotProps={{
                              field: { clearable: false },
                              textField: {
                                size: 'small',
                                sx: {
                                  width: 260,
                                  '& .MuiOutlinedInput-root': {
                                    borderRadius: 2,
                                    backgroundColor: '#ffffff'
                                  }
                                },
                                onClick: () => setOpenSop(true),
                                inputProps: { readOnly: true },
                                InputProps: { sx: { cursor: 'pointer' } }
                              },
                              openPickerButton: { edge: 'end' }
                            }}
                          />
                        </Box>
                      </LocalizationProvider>
                    </Box>
                  </Box>
                </Box>
              </Box>
              {/** change next 1 */}
              <Box
                className='flex justify-between flex-col gap-6 flex-wrap sm:flex-row'
                style={{
                  padding: '20px 25px',
                  borderBottomRightRadius: '10px',
                  borderBottomLeftRadius: '10px',
                  borderTopLeftRadius: '10px',
                  borderTopRightRadius: '10px',
                  border: '1px solid #e6ecf5',
                  background: 'linear-gradient(180deg, #ffffff 0%, #f7f9fc 100%)',
                  boxShadow: '0 10px 28px rgba(25, 45, 90, 0.08)',
                  p: { xs: 5.5, sm: 6 },
                  overflow: 'hidden',
                  position: 'relative'
                }}
              >
                <Box sx={{ flex: 1, minWidth: 360 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2.5,
                      mb: 2.8,
                      pb: 3.2,
                      borderBottom: '1px dashed #cfe0f3'
                    }}
                  >
                    {/* step badge */}
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: 2,
                        display: 'grid',
                        placeItems: 'center',
                        background: '#5f7ebd',
                        color: '#fff',
                        fontWeight: 900,
                        fontSize: 16,
                        boxShadow: '0 6px 14px rgba(47, 60, 126, 0)'
                      }}
                    >
                      1
                    </Box>

                    {/* title + detail */}
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        lineHeight: 1.15
                      }}
                    >
                      <Typography
                        sx={{
                          fontWeight: 900,
                          fontSize: 20,
                          color: '#1d2a57'
                        }}
                      >
                        Project Detail
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 500,
                          color: '#7b88a8',
                          mt: -1
                        }}
                      >
                        Project information & basic configuration
                      </Typography>
                    </Box>

                    {/* subtle line fill */}
                    <Box
                      sx={{
                        flex: 1,
                        height: 1,
                        backgroundColor: '#e6ecf5',
                        ml: 1
                      }}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.6, mt: 1 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Model</Typography>
                      <TextField
                        fullWidth
                        size='small'
                        placeholder='Fill Model No'
                        value={projectModel}
                        onChange={e => setProjectModel(e.target.value)}
                        InputProps={{
                          endAdornment: projectModel && <SuccessIcon />
                        }}
                        sx={successInputSx(Boolean(projectModel))}
                      />
                    </Box>
                    {/* Part No + Part Name */}
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Box sx={{ flex: 1 }}>
                        <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Part No</Typography>
                        <TextField
                          fullWidth
                          size='small'
                          placeholder='Fill Part No'
                          value={partNo}
                          onChange={e => setPartNo(e.target.value)}
                          InputProps={{
                            endAdornment: partNo && <SuccessIcon />
                          }}
                          sx={successInputSx(Boolean(partNo))}
                        />
                      </Box>
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Part Name</Typography>

                      <TextField
                        fullWidth
                        size='small'
                        placeholder='Fill Part Name'
                        value={partName}
                        onChange={e => setPartName(e.target.value)}
                        InputProps={{
                          endAdornment: partName && <SuccessIcon />
                        }}
                        sx={successInputSx(Boolean(partName))}
                      />
                    </Box>
                    {/* POS + Upload */}
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Box sx={{ flex: 1 }}>
                        <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>POS</Typography>
                        <TextField
                          fullWidth
                          size='small'
                          value={ipPos}
                          placeholder='Fill POS. No.'
                          onChange={e => setIpPos(e.target.value)}
                          InputProps={{
                            endAdornment: ipPos && <SuccessIcon />
                          }}
                          sx={successInputSx(Boolean(ipPos))}
                        />
                      </Box>
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Upload File</Typography>
                      <Paper
                        variant='outlined'
                        sx={{
                          p: 2,
                          borderRadius: 2,
                          borderStyle: 'dashed',
                          borderWidth: 2,
                          borderColor: hasFile ? 'success.main' : 'primary.main',
                          bgcolor: hasFile ? 'success.lighter' : 'background.paper',
                          transition: '0.2s'
                        }}
                      >
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems='center'>
                          <input
                            ref={inputRef}
                            type='file'
                            accept='.pdf,.xlsx'
                            onChange={handleChange}
                            style={{ display: 'none' }}
                          />

                          <Button variant='contained' onClick={handlePick} style={{ background: '#506cd1' }}>
                            Choose File
                          </Button>

                          {hasNewFile || hasFileFromApi ? (
                            <Stack spacing={0.9} sx={{ flex: 1 }}>
                              <Typography
                                sx={{
                                  fontWeight: 700,
                                  color: 'success.main',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 0.8
                                }}
                              >
                                <i className='ri-checkbox-circle-fill' style={{ color: '#38ad3e', fontSize: 18 }} />
                                File selected successfully
                              </Typography>

                              <Stack direction='row' spacing={1} alignItems='center' flexWrap='wrap'>
                                <Chip label={hasNewFile ? file.name : fileName} color='success' variant='outlined' />

                                {hasNewFile && (
                                  <Typography variant='caption' color='text.secondary'>
                                    ({Math.round(file.size / 1024)} KB)
                                  </Typography>
                                )}
                              </Stack>

                              <Typography variant='body2' color='text.secondary'>
                                You can submit or change the file.
                              </Typography>
                            </Stack>
                          ) : (
                            <Stack spacing={0.4} sx={{ flex: 1 }}>
                              <Typography sx={{ fontWeight: 700 }}>Click “Choose File” to upload</Typography>
                              <Typography variant='body2' color='text.secondary'>
                                Allowed file types: PDF / Excel (.xlsx)
                              </Typography>
                            </Stack>
                          )}
                        </Stack>
                      </Paper>
                    </Box>
                  </Box>
                </Box>
                <Box
                  sx={{
                    width: '1px',
                    backgroundColor: 'divider',
                    display: { xs: 'none', sm: 'block' }
                  }}
                />
                <Box sx={{ flex: 1, minWidth: 420 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2.5,
                      mb: 2.8,
                      pb: 3.2,
                      borderBottom: '1px dashed #cfe0f3'
                    }}
                  >
                    {/* step badge */}
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: 2,
                        display: 'grid',
                        placeItems: 'center',
                        background: '#5f7ebd',
                        color: '#fff',
                        fontWeight: 900,
                        fontSize: 16,
                        boxShadow: '0 6px 14px rgba(47, 60, 126, 0)'
                      }}
                    >
                      2
                    </Box>

                    {/* title + detail (center with badge) */}
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        lineHeight: 1.15
                      }}
                    >
                      <Typography
                        sx={{
                          fontWeight: 900,
                          fontSize: 20,
                          color: '#1d2a57'
                        }}
                      >
                        Master Plan Customer
                      </Typography>

                      <Typography
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 500,
                          color: '#7b88a8',
                          mt: -1
                        }}
                      >
                        Customer master planning & requirement definition
                      </Typography>
                    </Box>

                    {/* subtle line fill */}
                    <Box
                      sx={{
                        flex: 1,
                        height: 1,
                        backgroundColor: '#e6ecf5',
                        ml: 1
                      }}
                    />
                  </Box>
                  <Box sx={{ mb: 2.4 }}>
                    <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d' }}>Customer Name</Typography>
                    <TextField
                      fullWidth
                      size='small'
                      placeholder='Fill Part No'
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      InputProps={{
                        endAdornment: customerName && <SuccessIcon />
                      }}
                      sx={successInputSx(Boolean(customerName))}
                    />
                  </Box>
                  <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.7 }}>
                      {eventLabels.map(label => {
                        const startVal = eventRanges?.[label]?.start ?? null
                        const endVal = eventRanges?.[label]?.end ?? null

                        const hasStart = Boolean(startVal)
                        const hasEnd = Boolean(endVal)

                        const openKeyStart = `${label}::start`
                        const openKeyEnd = `${label}::end`

                        return (
                          <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1 }}>
                            <Typography sx={{ fontWeight: 800, mb: 0.9, color: '#324a6d', minWidth: 140 }}>
                              {label}
                            </Typography>

                            {/* 2 ช่อง: Start / End (ไม่ยืดเต็ม) */}
                            <Box
                              sx={{
                                flex: 1,
                                width: '100%',
                                display: 'flex',
                                gap: 1.5,
                                alignItems: 'center',
                                flexDirection: { xs: 'column', sm: 'row' }
                              }}
                            >
                              {/* ===== Start ===== */}
                              <Box
                                sx={{
                                  flex: 1,
                                  minWidth: 0,
                                  width: '100%',
                                  position: 'relative',
                                  ...(hasStart && {
                                    '& .MuiInputBase-root, & .MuiOutlinedInput-root, & .MuiPickersInputBase-root, & .MuiPickersOutlinedInput-root':
                                      {
                                        backgroundColor: '#f3fbf5 !important'
                                      },
                                    '& .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-notchedOutline': {
                                      borderColor: '#6ba76e61 !important'
                                    },
                                    '&:hover .MuiOutlinedInput-notchedOutline, &:hover .MuiPickersOutlinedInput-notchedOutline':
                                      {
                                        borderColor: '#6ba76e61 !important'
                                      },
                                    '& .Mui-focused .MuiOutlinedInput-notchedOutline, & .Mui-focused .MuiPickersOutlinedInput-notchedOutline':
                                      {
                                        borderColor: '#6ba76e61 !important'
                                      },
                                    '& input': { color: '#3b7f3f !important', fontWeight: 800, fontSize: 16 },
                                    '& .MuiInputBase-input': { color: '#38ad3e !important', fontWeight: 800 }
                                  })
                                }}
                              >
                                <DatePicker
                                  value={startVal}
                                  onChange={newValue => setRangeValue(label, 'start', newValue)}
                                  open={openEventPicker === openKeyStart}
                                  onOpen={() => setOpenEventPicker(openKeyStart)}
                                  onClose={() => setOpenEventPicker(null)}
                                  format='DD/MM/YYYY'
                                  maxDate={endVal ? dayjs(endVal) : undefined}
                                  slotProps={{
                                    field: { clearable: false },
                                    textField: {
                                      fullWidth: true,
                                      size: 'small',
                                      placeholder: 'DD/MM/YYYY',
                                      onClick: () => setOpenEventPicker(openKeyStart),
                                      inputProps: {
                                        readOnly: true,
                                        style: {
                                          color: hasStart ? '#38ad3e' : undefined,
                                          fontWeight: hasStart ? 800 : undefined,
                                          fontSize: 16
                                        }
                                      },
                                      InputProps: {
                                        sx: {
                                          cursor: 'pointer',
                                          '& .MuiInputBase-input': {
                                            color: hasStart ? '#38ad3e !important' : undefined,
                                            fontWeight: hasStart ? 800 : undefined
                                          }
                                        }
                                      },
                                      sx: {
                                        width: '100%',
                                        '& input::placeholder': { color: '#38ad3e', opacity: 0.45, fontWeight: 600 },
                                        '& input::-webkit-input-placeholder': { color: '#38ad3e', opacity: 0.45 },
                                        ...(!hasStart && {
                                          '& .MuiOutlinedInput-root': { backgroundColor: '#00ff6e08' }
                                        })
                                      }
                                    },
                                    openPickerButton: { edge: 'end' }
                                  }}
                                />

                                {hasStart && (
                                  <i
                                    className='ri-checkbox-circle-fill'
                                    style={{
                                      position: 'absolute',
                                      right: 46,
                                      top: '50%',
                                      transform: 'translateY(-50%)',
                                      color: '#38ad3e',
                                      fontSize: 18,
                                      pointerEvents: 'none'
                                    }}
                                  />
                                )}
                              </Box>

                              {/* ===== End ===== */}
                              <Box
                                sx={{
                                  flex: 1,
                                  minWidth: 0,
                                  width: '100%',
                                  position: 'relative',
                                  ...(hasEnd && {
                                    '& .MuiInputBase-root, & .MuiOutlinedInput-root, & .MuiPickersInputBase-root, & .MuiPickersOutlinedInput-root':
                                      {
                                        backgroundColor: '#f3fbf5 !important'
                                      },
                                    '& .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-notchedOutline': {
                                      borderColor: '#6ba76e61 !important'
                                    },
                                    '&:hover .MuiOutlinedInput-notchedOutline, &:hover .MuiPickersOutlinedInput-notchedOutline':
                                      {
                                        borderColor: '#6ba76e61 !important'
                                      },
                                    '& .Mui-focused .MuiOutlinedInput-notchedOutline, & .Mui-focused .MuiPickersOutlinedInput-notchedOutline':
                                      {
                                        borderColor: '#6ba76e61 !important'
                                      },
                                    '& input': { color: '#3b7f3f !important', fontWeight: 800, fontSize: 16 },
                                    '& .MuiInputBase-input': { color: '#38ad3e !important', fontWeight: 800 }
                                  })
                                }}
                              >
                                <DatePicker
                                  value={endVal}
                                  onChange={newValue => setRangeValue(label, 'end', newValue)}
                                  open={openEventPicker === openKeyEnd}
                                  onOpen={() => setOpenEventPicker(openKeyEnd)}
                                  onClose={() => setOpenEventPicker(null)}
                                  format='DD/MM/YYYY'
                                  minDate={startVal ? dayjs(startVal) : undefined}
                                  slotProps={{
                                    field: { clearable: false },
                                    textField: {
                                      fullWidth: true,
                                      size: 'small',
                                      placeholder: 'DD/MM/YYYY',
                                      onClick: () => setOpenEventPicker(openKeyEnd),
                                      inputProps: {
                                        readOnly: true,
                                        style: {
                                          color: hasEnd ? '#38ad3e' : undefined,
                                          fontWeight: hasEnd ? 800 : undefined,
                                          fontSize: 16
                                        }
                                      },
                                      InputProps: {
                                        sx: {
                                          cursor: 'pointer',
                                          '& .MuiInputBase-input': {
                                            color: hasEnd ? '#38ad3e !important' : undefined,
                                            fontWeight: hasEnd ? 800 : undefined
                                          }
                                        }
                                      },
                                      sx: {
                                        width: '100%',
                                        '& input::placeholder': { color: '#38ad3e', opacity: 0.45, fontWeight: 600 },
                                        '& input::-webkit-input-placeholder': { color: '#38ad3e', opacity: 0.45 },
                                        ...(!hasEnd && { '& .MuiOutlinedInput-root': { backgroundColor: '#00ff6e08' } })
                                      }
                                    },
                                    openPickerButton: { edge: 'end' }
                                  }}
                                />

                                {hasEnd && (
                                  <i
                                    className='ri-checkbox-circle-fill'
                                    style={{
                                      position: 'absolute',
                                      right: 46,
                                      top: '50%',
                                      transform: 'translateY(-50%)',
                                      color: '#38ad3e',
                                      fontSize: 18,
                                      pointerEvents: 'none'
                                    }}
                                  />
                                )}
                              </Box>
                            </Box>
                          </Box>
                        )
                      })}
                    </Box>
                  </LocalizationProvider>
                </Box>
              </Box>
              <Grid item xs={12}>
                <Divider sx={{ borderStyle: 'dashed' }} />
              </Grid>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mt: 0
                }}
              >
                <Button
                  variant='outlined'
                  onClick={() => setPageMode('list')}
                  sx={{
                    height: 46,
                    borderRadius: 1,
                    fontWeight: 800,
                    letterSpacing: 0.3,
                    borderColor: '#cfe0f3',
                    color: '#1f4f7a',
                    backgroundColor: '#ffffff',
                    '&:hover': {
                      borderColor: '#9fc0e6',
                      backgroundColor: '#f7f9fc'
                    },
                    gap: 2
                  }}
                >
                  <i className='ri-arrow-left-line' />
                  Back to List
                </Button>

                <Button
                  variant='contained'
                  onClick={async () => {
                    try {
                      didInitStep2.current = false
                      setProjectHeader({
                        projectCode: projectCode || '',
                        mt_id: addTemplateId || '0',
                        templateName: templateName || '',
                        projectModel: projectModel || '',
                        partNo: partNo || '',
                        partName: partName || ''
                      })

                      if (projectStep === 1) {
                        setProjectStep(2)
                      }

                      setRefreshKey(k => k + 1)
                    } catch (err) {
                      alert('Save project failed กรุณาตรวจสอบข้อมูล')
                    }
                  }}
                  sx={{
                    height: 46,
                    borderRadius: 1,
                    fontWeight: 800,
                    letterSpacing: 0.3,
                    background: 'linear-gradient(135deg, #506cd1 0%, #506cd1 100%)',
                    boxShadow: '0 12px 22px rgba(47, 60, 126, 0.25)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #3450b5ff 0%, #3450b5ff 100%)',
                      boxShadow: '0 14px 26px rgba(47, 60, 126, 0.32)'
                    },
                    gap: 2
                  }}
                >
                  Next
                  <i className='ri-arrow-right-line' style={{ fontSize: 18 }} />
                </Button>
              </Box>
            </Box>
          </Card>
        )}
        {projectStep === 2 && (
          <Card style={{ borderRadius: 20, padding: '25px  25px' }}>
            <Card
              sx={{
                borderRadius: 3,
                border: '1px solid #e6eefb',
                background: 'linear-gradient(180deg, #fbfdff 0%, #f6f9ff 100%)',
                boxShadow: '0 10px 25px rgba(31,79,122,0.06)',
                mb: 2.5
              }}
            >
              <Box sx={{ p: 3.2 }}>
                {/* Title */}
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 3.4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2 }}>
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#1f4f7a',
                        padding: '5px 5px'
                      }}
                    >
                      <i className='ri-information-line' style={{ fontSize: 22, color: '#ffffffff' }} />
                    </Box>

                    <Box sx={{ gap: 1.2 }}>
                      <Typography sx={{ fontSize: 20, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                        Project Detail
                      </Typography>
                      <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>
                        Header information for project detail ( ข้อมูลของโปรเจค )
                      </Typography>
                    </Box>
                  </Box>
                </Box>
                <Box sx={{ borderBottom: '1px dashed #d7e3f5', mb: 1.6 }} />
                {/* Content */}
                <Grid container spacing={2}>
                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 500, color: '#1f4f7a', mb: 0.4 }}>
                        PROJECT CODE
                      </Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        # {projectHeader.projectCode || '-'}
                      </Typography>
                    </Box>
                  </Grid>
                  {/* ---- */}
                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>MODEL</Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        {projectHeader.projectModel || '-'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                        TEMPLATE
                      </Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        {projectHeader.templateName || 'NOT USE TEMPLATE'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>PART NO</Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        {projectHeader.partNo || '-'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={8}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                        PART NAME
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: 14,
                          fontWeight: 900,
                          color: '#2d7db7ff',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {projectHeader.partName || '-'}
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
              </Box>
            </Card>

            <Card
              sx={{
                borderRadius: 3,
                border: '1px solid #e6eefb',
                boxShadow: '0 10px 25px rgba(31,79,122,0.06)'
              }}
            >
              <Box sx={{ p: 2.2 }}>
                {/* Title */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2, mb: 2, padding: '8px 5px' }}>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: '#1f4f7a'
                    }}
                  >
                    <i className='ri-file-list-3-line' style={{ fontSize: 22, color: '#ffffffff' }} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: 19, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                      TBKK Event Detail
                    </Typography>
                    <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>
                      Define start/end date for each TBKK event ( กำหนดวันเริ่ม - จบของแต่ละกิจกรรม )
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ border: '1px solid #e6eefb', borderRadius: 2.5, overflow: 'hidden', background: '#fff' }}>
                  <table className={tableStyles.table} style={{ margin: 0 }}>
                    <thead>
                      <tr>
                        <th style={{ width: 14, background: '#012044ff' }} />
                        <th
                          style={{
                            width: 40,
                            fontSize: 20,
                            textAlign: 'center',
                            background: '#2f6ec6ff',
                            color: '#fff'
                          }}
                        >
                          ✓
                        </th>
                        <th
                          style={{
                            background: '#012044',
                            color: '#fff',
                            textAlign: 'center',
                            fontWeight: 600,
                            display: 'none'
                          }}
                        >
                          id
                        </th>
                        <th style={{ background: '#012044', color: '#fff', textAlign: 'center', fontWeight: 600 }}>
                          TBKK EVENT
                        </th>
                        <th style={{ background: '#012044', color: '#fff', textAlign: 'center', fontWeight: 600 }}>
                          START DATE
                        </th>
                        <th style={{ background: '#012044', color: '#fff', textAlign: 'center', fontWeight: 600 }}>
                          END DATE
                        </th>
                        <th style={{ background: '#012044', color: '#fff', textAlign: 'center', fontWeight: 600 }}>
                          STATUS
                        </th>
                      </tr>
                    </thead>
                    <LocalizationProvider dateAdapter={AdapterDayjs}>
                      <tbody>
                        {rows.map((r, idx) => {
                          const checked = Boolean(checkedMap?.[r.id])
                          const enabled = checked // ✅ ใช้ตรง ๆ
                          const rowStyle = !checked ? { opacity: 0.6 } : undefined

                          return (
                            <tr key={r.id} style={rowStyle}>
                              {idx === 0 && (
                                <td
                                  rowSpan={rows.length}
                                  style={{
                                    background: 'rgb(56 62 94 / 93%)',
                                    verticalAlign: 'middle'
                                  }}
                                >
                                  <div style={{ transform: 'rotate(-90deg)', fontWeight: 900, color: '#fff' }}>
                                    TBKK EVENT ( กิจกรรมภายในบริษัท )
                                  </div>
                                </td>
                              )}

                              <td align='center' style={{ padding: '0px' }}>
                                <Checkbox
                                  checked={checked}
                                  onChange={() => toggleChecked(r.id)}
                                  disabled={loading} // ใช้ loading ตัวเดียวพอ
                                />
                              </td>
                              <td align='center' style={{ fontWeight: 700, display: 'none' }}>
                                {r.mmpId}
                              </td>

                              <td align='center' style={{ fontWeight: 700 }}>
                                {r.name}
                              </td>

                              <td align='center'>
                                <DatePicker
                                  value={startDateMap[r.id] || null}
                                  onChange={v => setStartDateMap(prev => ({ ...prev, [r.id]: v }))}
                                  format='DD/MM/YYYY'
                                  disabled={!enabled}
                                  open={openPickerId === `start_${r.id}`}
                                  onOpen={() => setOpenPickerId(`start_${r.id}`)}
                                  onClose={() => setOpenPickerId(null)}
                                  slotProps={{
                                    textField: {
                                      size: 'small',
                                      placeholder: 'DD/MM/YYYY',
                                      sx: datePickerSx,
                                      inputProps: { readOnly: true },
                                      onClick: () => {
                                        if (enabled) setOpenPickerId(`start_${r.id}`)
                                      }
                                    }
                                  }}
                                />
                              </td>

                              <td align='center'>
                                <DatePicker
                                  value={endDateMap[r.id] || null}
                                  onChange={v => setEndDateMap(prev => ({ ...prev, [r.id]: v }))}
                                  format='DD/MM/YYYY'
                                  disabled={!enabled}
                                  open={openPickerId === `end_${r.id}`}
                                  onOpen={() => setOpenPickerId(`end_${r.id}`)}
                                  onClose={() => setOpenPickerId(null)}
                                  slotProps={{
                                    textField: {
                                      size: 'small',
                                      placeholder: 'DD/MM/YYYY',
                                      sx: datePickerSx,
                                      inputProps: { readOnly: true },
                                      onClick: () => {
                                        if (enabled) setOpenPickerId(`end_${r.id}`)
                                      }
                                    }
                                  }}
                                />
                              </td>
                              <td align='center'>
                                <Chip
                                  label={statusMap[r.id] || 'In Progress'}
                                  sx={{
                                    ...statusChipSx(statusMap[r.id]),
                                    fontWeight: 800,
                                    minWidth: 140
                                  }}
                                />
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </LocalizationProvider>
                  </table>
                </Box>
              </Box>
            </Card>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mt: 4
              }}
            >
              <Button
                variant='outlined'
                onClick={() => setProjectStep(prev => prev - 1)}
                sx={{
                  height: 46,
                  borderRadius: 1,
                  fontWeight: 800,
                  letterSpacing: 0.3,
                  borderColor: '#cfe0f3',
                  color: '#1f4f7a',
                  backgroundColor: '#ffffff',
                  '&:hover': {
                    borderColor: '#9fc0e6',
                    backgroundColor: '#f7f9fc'
                  },
                  gap: 2
                }}
              >
                <i className='ri-arrow-left-line' />
                Back
              </Button>
              <Button
                variant='contained'
                onClick={async e => {
                  e.stopPropagation?.()
                  const controller = new AbortController()

                  try {
                    const ip_id = Number(ipPos?.ip_id ?? projectId)

                    if (!ip_id) throw new Error('ip_id not found (ไม่พบ ip_id)')

                    // ✅ ได้ค่ากลับมาจริง
                    const { mapped: step2Rows, checked: checkedStep2 } = await fetchMasterPlanStep2T(
                      ip_id,
                      controller.signal
                    )

                    // console.log('[Step2] rows =>', step2Rows)
                    // console.log('[Step2] checked =>', checkedStep2)

                    // alert('[Step2] rows =>\n' + JSON.stringify(step2Rows, null, 2))

                    if (!Array.isArray(step2Rows) || step2Rows.length === 0) {
                      Swal.fire({ icon: 'warning', title: 'ไม่พบข้อมูล Step 2', text: 'Step2 list ว่าง (empty)' })

                      return
                    }

                    // ✅ เอาเฉพาะแถวที่ enable/checked เท่านั้น
                    const picked = step2Rows.filter(x => Boolean(checkedStep2?.[String(x.id)]) === true)

                    // console.log('[Step2] picked =>', picked)

                    // alert('[Step2] picked =>\n' + JSON.stringify(picked, null, 2))

                    // ✅ ดึง mmp_id จากแถวที่เลือก (ใช้ mmpId)
                    const mmpIds = Array.from(
                      new Set(picked.map(x => Number(x?.mmpId ?? 0)).filter(n => Number.isFinite(n) && n > 0))
                    )

                    // console.log('[Step2] mmpIds =>', mmpIds)

                    // alert('Selected mmp_id => ' + mmpIds.join(','))

                    if (mmpIds.length === 0) {
                      Swal.fire({
                        icon: 'warning',
                        title: 'ไม่พบ mmp_id ที่เลือก',
                        text: 'กรุณาเลือก/Enable checkbox ใน Step 2 ก่อน'
                      })

                      return
                    }

                    setMmpIds(mmpIds)

                    // ✅ call APQP_PHASE_API ด้วย mmp_id=1,2,3
                    const qs = encodeURIComponent(mmpIds.join(','))
                    const url = `${APQP_PHASE_API}?mmp_id=${qs}&ip_id=${projectId}`

                    // console.log('[Step3] call =>', url)
                    setApqpLoading(true)
                    const r2 = await fetch(url, { signal: controller.signal })

                    if (!r2.ok) throw new Error(`GetListAPQPPhase failed: HTTP ${r2.status}`)

                    const json2 = await r2.json()
                    const list2 = normalizeList(json2)

                    const mappedApqp = (list2 || [])
                      .map(x => ({
                        ma_id: Number(x?.ma_id ?? x?.apqp_id ?? x?.id),
                        mpp_id: Number(x?.mpp_id ?? x?.phase_id ?? x?.phase),
                        ma_name: String(x?.ma_name ?? x?.apqp_name ?? x?.name ?? '').trim()
                      }))
                      .filter(x => x.ma_id && x.ma_name)

                    const dedup = Array.from(new Map(mappedApqp.map(x => [String(x.ma_id), x])).values())

                    setApqpRows(dedup)
                    setProjectStep(prev => prev + 1)
                  } catch (err) {
                    console.error(err)
                    Swal.fire({
                      icon: 'error',
                      title: 'Save TBKK Event failed',
                      text: err?.message || 'กรุณาตรวจสอบข้อมูล'
                    })
                  } finally {
                    controller.abort()
                    setApqpLoading(false)
                  }
                }}
                sx={{
                  height: 46,
                  borderRadius: 1,
                  fontWeight: 800,
                  letterSpacing: 0.3,
                  background: 'linear-gradient(135deg, #506cd1 0%, #506cd1 100%)',
                  boxShadow: '0 12px 22px rgba(47, 60, 126, 0.25)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #3450b5ff 0%, #3450b5ff 100%)',
                    boxShadow: '0 14px 26px rgba(47, 60, 126, 0.32)'
                  },
                  gap: 2
                }}
              >
                Next
                <i className='ri-arrow-right-line' />
              </Button>
            </Box>
          </Card>
        )}
        {projectStep === 3 && (
          <Card style={{ borderRadius: 20, padding: '25px  25px' }}>
            <Card
              sx={{
                borderRadius: 3,
                border: '1px solid #e6eefb',
                background: 'linear-gradient(180deg, #fbfdff 0%, #f6f9ff 100%)',
                boxShadow: '0 10px 25px rgba(31,79,122,0.06)',
                mb: 2.5
              }}
            >
              <Box sx={{ p: 3.2 }}>
                {/* Title */}
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 3.4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2 }}>
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#1f4f7a',
                        padding: '5px 5px'
                      }}
                    >
                      <i className='ri-information-line' style={{ fontSize: 22, color: '#ffffffff' }} />
                    </Box>

                    <Box sx={{ gap: 1.2 }}>
                      <Typography sx={{ fontSize: 20, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                        Project Detail
                      </Typography>
                      <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>
                        Header information for project detail ( ข้อมูลของโปรเจค )
                      </Typography>
                    </Box>
                  </Box>
                </Box>
                <Box sx={{ borderBottom: '1px dashed #d7e3f5', mb: 1.6 }} />
                {/* Content */}
                <Grid container spacing={2}>
                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 500, color: '#1f4f7a', mb: 0.4 }}>
                        PROJECT CODE
                      </Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        # {projectHeader.projectCode || '-'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>MODEL</Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        {projectHeader.projectModel || '-'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                        TEMPLATE
                      </Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        {projectHeader.templateName || 'NOT USE TEMPLATE'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>PART NO</Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        {projectHeader.partNo || '-'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={8}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                        PART NAME
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: 14,
                          fontWeight: 900,
                          color: '#2d7db7ff',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {projectHeader.partName || '-'}
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
              </Box>
            </Card>
            <LocalizationProvider dateAdapter={AdapterDayjs}>
              <PhaseCardWizard
                phaseId={activePhase}
                rows={apqpByPhase[activePhase] || []}
                loading={apqpLoading}
                phaseLocked={isPhaseLocked(apqpByPhase[activePhase] || [])}
              />
            </LocalizationProvider>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 4 }}>
              <Button
                variant='outlined'
                onClick={e => {
                  e.stopPropagation()

                  // ✅ ถ้าอยู่ phase > 1 ให้ถอย phase, ถ้าอยู่ phase1 ให้ถอย step
                  setActivePhase(p => {
                    if (p > 1) return p - 1
                    setProjectStep(prev => prev - 1)

                    return p
                  })
                }}
                sx={{
                  height: 46,
                  borderRadius: 1,
                  fontWeight: 800,
                  letterSpacing: 0.3,
                  borderColor: '#cfe0f3',
                  color: '#1f4f7a',
                  backgroundColor: '#ffffff',
                  '&:hover': { borderColor: '#9fc0e6', backgroundColor: '#f7f9fc' },
                  gap: 2
                }}
              >
                <i className='ri-arrow-left-line' />
                Back
              </Button>
              <Button
                variant='contained'
                onClick={e => {
                  e.stopPropagation()

                  // ✅ VIEW: ไม่ยิง InsertProjectStep3
                  if (activePhase < 5) {
                    setActivePhase(p => p + 1)
                  } else {
                    setProjectStep(4)
                  }
                }}
                sx={{
                  height: 46,
                  borderRadius: 1,
                  fontWeight: 800,
                  letterSpacing: 0.3,
                  background: 'linear-gradient(135deg, #506cd1 0%, #506cd1 100%)',
                  boxShadow: '0 12px 22px rgba(47, 60, 126, 0.25)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #3450b5ff 0%, #3450b5ff 100%)',
                    boxShadow: '0 14px 26px rgba(47, 60, 126, 0.32)'
                  },
                  gap: 2
                }}
              >
                {activePhase < 5 ? 'Next Phase' : 'Next'}
                <i className='ri-arrow-right-line' />
              </Button>
            </Box>
          </Card>
        )}
        {projectStep === 4 && (
          <Card style={{ borderRadius: 20, padding: '25px  25px' }}>
            <Card
              sx={{
                borderRadius: 3,
                border: '1px solid #e6eefb',
                background: 'linear-gradient(180deg, #fbfdff 0%, #f6f9ff 100%)',
                boxShadow: '0 10px 25px rgba(31,79,122,0.06)',
                mb: 2.5
              }}
            >
              <Box sx={{ p: 3.2 }}>
                {/* Title */}
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 3.4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2 }}>
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#1f4f7a',
                        padding: '5px 5px'
                      }}
                    >
                      <i className='ri-information-line' style={{ fontSize: 22, color: '#fcfcfcff' }} />
                    </Box>

                    <Box sx={{ gap: 1.2 }}>
                      <Typography sx={{ fontSize: 20, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                        Project Detail
                      </Typography>
                      <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>
                        Header information for project detail ( ข้อมูลของโปรเจค )
                      </Typography>
                    </Box>
                  </Box>
                </Box>
                <Box sx={{ borderBottom: '1px dashed #d7e3f5', mb: 1.6 }} />
                {/* Content */}
                <Grid container spacing={2}>
                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 500, color: '#1f4f7a', mb: 0.4 }}>
                        PROJECT CODE
                      </Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        # {projectHeader.projectCode || '-'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>MODEL</Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        {projectHeader.projectModel || '-'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                        TEMPLATE
                      </Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        {projectHeader.templateName || 'NOT USE TEMPLATE'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>PART NO</Typography>
                      <Typography sx={{ fontSize: 14, fontWeight: 900, color: '#2d7db7ff' }}>
                        {projectHeader.partNo || '-'}
                      </Typography>
                    </Box>
                  </Grid>

                  <Grid item xs={12} md={8}>
                    <Box
                      sx={{
                        p: 1.3,
                        borderRadius: 2,
                        background: '#ffffff',
                        border: '1px solid #e8effb',
                        padding: '8px 15px'
                      }}
                    >
                      <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1f4f7a', mb: 0.4 }}>
                        PART NAME
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: 14,
                          fontWeight: 900,
                          color: '#2d7db7ff',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {projectHeader.partName || '-'}
                      </Typography>
                    </Box>
                  </Grid>
                </Grid>
              </Box>
            </Card>
            <Card style={{ borderRadius: 20, padding: '10px  10px' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.2, mb: 2, padding: '8px 5px' }}>
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#1f4f7a'
                  }}
                >
                  <i className='ri-file-list-3-line' style={{ fontSize: 22, color: '#ffffffff' }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 19, fontWeight: 900, color: '#1f4f7a', lineHeight: 1.1 }}>
                    PPAP Customer Requirement
                  </Typography>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#6b7a99' }}>
                    Define start/end date for each PPAP Customer Requirement ( กำหนดวันเริ่ม - จบของแต่ละกิจกรรม
                    เเละผู้รับผิดชอบ )
                  </Typography>
                </Box>
              </Box>
              <div style={{ border: '1px solid #e0e0e0', borderRadius: 12, overflow: 'hidden' }}>
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  <table className={tableStyles.table} style={{ width: '100%', borderCollapse: 'collapse' }}>
                    {/* ===== Header ===== */}
                    <thead style={{ background: '#eef3ff' }}>
                      <tr>
                        <th
                          style={{
                            width: 40,
                            fontSize: 20,
                            textAlign: 'center',
                            background: '#2f6ec6ff',
                            color: '#fff'
                          }}
                        >
                          ✓
                        </th>
                        <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                          PPAP NO.
                        </th>
                        <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                          PPAP Name
                        </th>
                        <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                          Department
                        </th>
                        <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                          PIC
                        </th>
                        <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                          Start Date
                        </th>
                        <th style={{ background: '#012044', color: '#fff', fontWeight: '600', textAlign: 'center' }}>
                          End Date
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {ppapItems.map((item, index) => {
                        const rowNo = buildApqpNo(item.mpi_id, index)

                        // ✅ ใช้ status เป็นค่าเริ่มต้นเท่านั้น (ไม่ล็อก)
                        const defaultChecked = Number(item?.status ?? 0) === 1

                        // ✅ checkbox state: ถ้า state ยังไม่มี ให้ใช้ defaultChecked
                        const checked = Boolean(
                          Object.prototype.hasOwnProperty.call(checkedByRowPpap || {}, rowNo)
                            ? checkedByRowPpap[rowNo]
                            : defaultChecked
                        )

                        // ✅ ตัวคุม input ทั้งแถว
                        const disabledRow = !checked

                        // ✅ จางเมื่อปิด (แต่ checkbox ยังคลิกได้)
                        const rowInactiveStyle = disabledRow ? { opacity: 0.55, background: '#fafbff' } : {}

                        return (
                          <tr key={`${item.mpi_id}-${index}`} style={{ ...rowInactiveStyle }}>
                            {/* ✅ checkbox: เปิด/ปิด แถวได้เสมอ */}
                            <td style={{ textAlign: 'center' }}>
                              <Checkbox
                                color='primary'
                                checked={checked}
                                onChange={() => toggleRowCheckedPpap(rowNo)}
                              />
                            </td>

                            {/* NO. */}
                            <td style={{ textAlign: 'center', fontWeight: 800 }}>{`1.${index + 1}`}</td>

                            {/* Name */}
                            <td style={{ textAlign: 'center' }}>{item.mpi_name}</td>

                            {/* =========================
          Department (multi)
      ========================= */}
                            <td align='center' style={{ padding: 6 }}>
                              {(() => {
                                const loadingDept = Boolean(deptLoadingPpap)
                                const localDept = Array.isArray(deptByRowPpap?.[rowNo]) ? deptByRowPpap[rowNo] : []

                                const selectedDeptItems = localDept.map(id => {
                                  const d = deptOptionsPpap?.find(x => String(x.sd_id) === String(id))

                                  return d
                                    ? { id: String(id), label: d.sd_dept_aname }
                                    : { id: String(id), label: String(id) }
                                })

                                const deptAnchorEl = deptAnchorElByRowPpap?.[rowNo] ?? null

                                // ✅ disabled ตาม checkbox + loading
                                const disabledField = disabledRow || loadingDept

                                const toggleDept = id => {
                                  if (disabledField) return
                                  const sid = String(id)

                                  const next = localDept.includes(sid)
                                    ? localDept.filter(x => x !== sid)
                                    : [...localDept, sid]

                                  handleChangeDeptPpap(rowNo, next)
                                  closeDeptMenuPpap(rowNo)
                                }

                                return (
                                  <>
                                    <TextField
                                      size='small'
                                      value=''
                                      placeholder={
                                        loadingDept ? 'Loading...' : selectedDeptItems.length ? '' : 'เลือก Department'
                                      }
                                      inputProps={{ readOnly: true }}
                                      disabled={disabledField}
                                      onClick={e => {
                                        if (!disabledField) openDeptMenuPpap(rowNo, e.currentTarget)
                                      }}
                                      InputProps={{
                                        startAdornment: selectedDeptItems.length ? (
                                          <InputAdornment position='start'>
                                            <Box
                                              sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.8,
                                                flexWrap: 'nowrap',
                                                overflowX: 'auto',
                                                maxWidth: 170,
                                                py: 0.2
                                              }}
                                              onMouseDown={e => {
                                                e.preventDefault()
                                                e.stopPropagation()
                                              }}
                                            >
                                              {selectedDeptItems.map(d => (
                                                <Chip
                                                  key={d.id}
                                                  label={d.label}
                                                  size='small'
                                                  sx={{
                                                    height: 28,
                                                    borderRadius: 999,
                                                    fontWeight: 700,
                                                    bgcolor: '#f1f1f1'
                                                  }}
                                                />
                                              ))}
                                            </Box>
                                          </InputAdornment>
                                        ) : null
                                      }}
                                      sx={{
                                        '& .MuiOutlinedInput-root': {
                                          height: 'auto',
                                          width: 200,
                                          minHeight: 40,
                                          borderRadius: 1,
                                          backgroundColor: disabledField ? '#f5f7fb' : '#fff',
                                          '& fieldset': { borderColor: '#cfd7e6' }
                                        },
                                        '& input': { width: 1, minWidth: 10 }
                                      }}
                                    />

                                    <Menu
                                      anchorEl={deptAnchorEl}
                                      open={Boolean(deptAnchorEl)}
                                      onClose={(e, reason) => {
                                        if (reason === 'escapeKeyDown' || reason === 'backdropClick')
                                          closeDeptMenuPpap(rowNo)
                                      }}
                                      disableAutoFocusItem
                                      MenuListProps={{
                                        onMouseDown: e => e.stopPropagation(),
                                        onClick: e => e.stopPropagation()
                                      }}
                                      PaperProps={{
                                        sx: {
                                          mt: 1,
                                          width: 560,
                                          maxWidth: '92vw',
                                          borderRadius: 2,
                                          overflow: 'hidden'
                                        }
                                      }}
                                    >
                                      <Box
                                        sx={{
                                          px: 2,
                                          py: 1.5,
                                          bgcolor: '#c4d5f0ff',
                                          borderBottom: '1px solid #dbe7ff'
                                        }}
                                      >
                                        <Typography sx={{ fontSize: 14, fontWeight: 500, color: '#4b667aff' }}>
                                          Select Department
                                        </Typography>
                                      </Box>

                                      <Box
                                        sx={{
                                          p: 1.5,
                                          display: 'grid',
                                          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                                          gap: 0.8,
                                          maxHeight: 360,
                                          overflowY: 'auto'
                                        }}
                                      >
                                        {!deptOptionsPpap?.length ? (
                                          <Typography sx={{ gridColumn: '1 / -1', p: 1, fontSize: 13 }}>
                                            No department
                                          </Typography>
                                        ) : (
                                          deptOptionsPpap.map(d => {
                                            const id = String(d.sd_id ?? d.id)
                                            const label = d.sd_dept_aname ?? d.name ?? id
                                            const active = localDept.includes(id)

                                            return (
                                              <Box
                                                key={id}
                                                onMouseDown={e => {
                                                  e.preventDefault()
                                                  e.stopPropagation()
                                                }}
                                                onClick={e => {
                                                  e.preventDefault()
                                                  e.stopPropagation()
                                                  toggleDept(id)
                                                }}
                                                sx={{
                                                  px: 1,
                                                  py: 1.7,
                                                  borderRadius: 1.5,
                                                  cursor: disabledField ? 'not-allowed' : 'pointer',
                                                  userSelect: 'none',
                                                  opacity: disabledField ? 0.6 : 1,
                                                  border: active ? '1px solid #78b0d6ff' : '1px solid transparent',
                                                  bgcolor: active ? 'rgba(25, 118, 210, 0.19)' : 'transparent',
                                                  '&:hover': {
                                                    bgcolor: disabledField ? 'transparent' : 'rgba(0, 0, 0, 0.06)'
                                                  },
                                                  display: 'flex',
                                                  alignItems: 'center',
                                                  gap: 0.6
                                                }}
                                              >
                                                <Checkbox
                                                  checked={active}
                                                  disabled={disabledField}
                                                  size='small'
                                                  sx={{ p: 0 }}
                                                />
                                                <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#1f2a44' }}>
                                                  {label}
                                                </Typography>
                                              </Box>
                                            )
                                          })
                                        )}
                                      </Box>
                                    </Menu>
                                  </>
                                )
                              })()}
                            </td>

                            {/* =========================
          PIC (multi)
      ========================= */}
                            <td align='center' style={{ padding: 6 }}>
                              {(() => {
                                const deptArr = Array.isArray(deptByRowPpap?.[rowNo]) ? deptByRowPpap[rowNo] : []
                                const picOptions = usersByRowPpap?.[rowNo] || []
                                const loadingPic = Boolean(usersLoadingByRowPpap?.[rowNo])
                                const localPic = Array.isArray(picByRowPpap?.[rowNo]) ? picByRowPpap[rowNo] : []

                                const picAnchorEl = picAnchorElByRowPpap?.[rowNo] ?? null

                                // ✅ disabled ตาม checkbox + ยังไม่เลือก dept + loading
                                const disabledField = disabledRow || deptArr.length === 0 || loadingPic

                                const selectedPicItems = localPic.map(id => {
                                  const u = picOptions.find(x => String(x.id) === String(id))

                                  return {
                                    id: String(id),
                                    employeeID: u ? String(u.employeeID ?? '') : String(id)
                                  }
                                })

                                const togglePic = id => {
                                  if (disabledField) return
                                  const sid = String(id)

                                  const next = localPic.includes(sid)
                                    ? localPic.filter(x => x !== sid)
                                    : [...localPic, sid]

                                  handleChangePicPpap(rowNo, next)
                                  closePicMenuPpap(rowNo)
                                }

                                return (
                                  <>
                                    <TextField
                                      size='small'
                                      value=''
                                      placeholder={
                                        disabledRow
                                          ? 'เลือก Department ก่อน'
                                          : deptArr.length === 0
                                            ? 'เลือก Department ก่อน'
                                            : loadingPic
                                              ? 'Loading...'
                                              : selectedPicItems.length
                                                ? ''
                                                : 'Select Employee'
                                      }
                                      inputProps={{ readOnly: true }}
                                      disabled={disabledField}
                                      onClick={e => {
                                        if (!disabledField) openPicMenuPpap(rowNo, e.currentTarget)
                                      }}
                                      InputProps={{
                                        startAdornment: selectedPicItems.length ? (
                                          <InputAdornment position='start'>
                                            <Box
                                              sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.8,
                                                flexWrap: 'nowrap',
                                                overflowX: 'auto',
                                                maxWidth: 170,
                                                py: 0.2
                                              }}
                                              onMouseDown={e => {
                                                e.preventDefault()
                                                e.stopPropagation()
                                              }}
                                            >
                                              {selectedPicItems.map(p => (
                                                <Chip
                                                  key={p.id}
                                                  avatar={
                                                    <CustomAvatar
                                                      src={`https://intranet.tbkk.co.th/employee_photos/${p.employeeID}.jpg`}
                                                      size={30}
                                                    />
                                                  }
                                                  label={p.employeeID}
                                                  size='small'
                                                  sx={{ height: 28, borderRadius: 999, fontWeight: 700 }}
                                                />
                                              ))}
                                            </Box>
                                          </InputAdornment>
                                        ) : null
                                      }}
                                      sx={{
                                        width: 200,
                                        '& .MuiOutlinedInput-root': {
                                          height: 'auto',
                                          minHeight: 40,
                                          borderRadius: 1,
                                          backgroundColor: disabledField ? '#f5f7fb' : '#fff',
                                          '& fieldset': { borderColor: '#cfd7e6' }
                                        },
                                        '& input': { padding: '10px 12px', width: 1, minWidth: 10 }
                                      }}
                                    />

                                    <Menu
                                      anchorEl={picAnchorEl}
                                      open={Boolean(picAnchorEl)}
                                      onClose={(e, reason) => {
                                        if (reason === 'escapeKeyDown' || reason === 'backdropClick')
                                          closePicMenuPpap(rowNo)
                                      }}
                                      disableAutoFocusItem
                                      MenuListProps={{
                                        onMouseDown: e => e.stopPropagation(),
                                        onClick: e => e.stopPropagation()
                                      }}
                                      PaperProps={{
                                        sx: {
                                          mt: 1,
                                          width: 640,
                                          maxWidth: '92vw',
                                          borderRadius: 2,
                                          overflow: 'hidden'
                                        }
                                      }}
                                    >
                                      <Box
                                        sx={{
                                          px: 2,
                                          py: 1.5,
                                          bgcolor: '#c4d5f0ff',
                                          borderBottom: '1px solid #dbe7ff'
                                        }}
                                      >
                                        <Typography sx={{ fontSize: 14, fontWeight: 500, color: '#4b667aff' }}>
                                          Select Employee
                                        </Typography>
                                      </Box>

                                      <Box
                                        sx={{
                                          p: 1.5,
                                          display: 'grid',
                                          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                                          gap: 0.8,
                                          maxHeight: 280,
                                          overflowY: 'auto'
                                        }}
                                      >
                                        {loadingPic ? (
                                          <Typography sx={{ gridColumn: '1 / -1', p: 1, fontSize: 13 }}>
                                            Loading...
                                          </Typography>
                                        ) : !picOptions.length ? (
                                          <Typography sx={{ gridColumn: '1 / -1', p: 1, fontSize: 13 }}>
                                            ไม่พบ User
                                          </Typography>
                                        ) : (
                                          picOptions.map(u => {
                                            const id = String(u.id)
                                            const active = localPic.includes(id)

                                            return (
                                              <Box
                                                key={id}
                                                onMouseDown={e => {
                                                  e.preventDefault()
                                                  e.stopPropagation()
                                                }}
                                                onClick={e => {
                                                  e.preventDefault()
                                                  e.stopPropagation()
                                                  togglePic(id)
                                                }}
                                                sx={{
                                                  px: 1,
                                                  py: 0.9,
                                                  borderRadius: 1.5,
                                                  cursor: disabledField ? 'not-allowed' : 'pointer',
                                                  userSelect: 'none',
                                                  opacity: disabledField ? 0.6 : 1,
                                                  border: active ? '1px solid #1976d2' : '1px solid transparent',
                                                  bgcolor: active ? 'rgba(25,118,210,0.08)' : 'transparent',
                                                  '&:hover': {
                                                    bgcolor: disabledField ? 'transparent' : 'rgba(0,0,0,0.04)'
                                                  },
                                                  display: 'flex',
                                                  alignItems: 'center',
                                                  gap: 1.0
                                                }}
                                              >
                                                <Checkbox
                                                  checked={active}
                                                  disabled={disabledField}
                                                  size='small'
                                                  sx={{ p: 0 }}
                                                />
                                                <Avatar
                                                  src={`https://intranet.tbkk.co.th/employee_photos/${u.employeeID}.jpg`}
                                                  sx={{ width: 30, height: 30 }}
                                                />
                                                <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                                                  <Typography
                                                    sx={{
                                                      fontSize: 13,
                                                      fontWeight: 800,
                                                      color: '#1f2a44',
                                                      lineHeight: 1.1
                                                    }}
                                                    noWrap
                                                  >
                                                    {fullName(u) || 'No Name'}
                                                  </Typography>
                                                  <Typography variant='caption' sx={{ fontSize: 11, color: '#6b7a99' }}>
                                                    {u.employeeID || '-'} ( {u.department || '-'} )
                                                  </Typography>
                                                </Box>
                                              </Box>
                                            )
                                          })
                                        )}
                                      </Box>
                                    </Menu>
                                  </>
                                )
                              })()}
                            </td>

                            {/* =========================
          Start Date
      ========================= */}
                            <td align='center'>
                              {(() => {
                                const disabledField = disabledRow
                                const value = startDatePpap?.[rowNo] ?? null
                                const text = value && dayjs(value).isValid() ? dayjs(value).format('DD/MM/YYYY') : ''

                                return (
                                  <div
                                    onClick={e => {
                                      if (disabledField) return
                                      const el = e.currentTarget.querySelector('input[type="date"]')

                                      if (!el) return

                                      if (el.showPicker) el.showPicker()
                                      else {
                                        el.focus()
                                        el.click()
                                      }
                                    }}
                                    style={{
                                      position: 'relative',
                                      width: 170,
                                      height: 40,
                                      cursor: disabledField ? 'not-allowed' : 'pointer'
                                    }}
                                  >
                                    <input
                                      type='text'
                                      readOnly
                                      value={text}
                                      placeholder='DD/MM/YYYY'
                                      style={{
                                        width: '100%',
                                        height: '100%',
                                        padding: '0 40px 0 12px',
                                        borderRadius: 8,
                                        border: '1px solid #cfd7e6',
                                        outline: 'none',
                                        fontSize: 14,
                                        color: disabledField ? '#9aa6bf' : '#1f2a44',
                                        background: disabledField ? '#f5f7fb' : '#fff',
                                        boxSizing: 'border-box'
                                      }}
                                    />
                                    <input
                                      type='date'
                                      value={toInputDatePpap(value)}
                                      disabled={disabledField}
                                      onChange={e => {
                                        const next = fromInputDatePpap(e.target.value)

                                        setStartDatePpap(prev => ({ ...prev, [rowNo]: next }))
                                      }}
                                      style={{ position: 'absolute', inset: 0, opacity: 0 }}
                                    />
                                    <span
                                      style={{
                                        position: 'absolute',
                                        right: 10,
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        width: 24,
                                        height: 24,
                                        display: 'grid',
                                        placeItems: 'center',
                                        pointerEvents: 'none',
                                        opacity: disabledField ? 0.45 : 0.9
                                      }}
                                    >
                                      <svg width='18' height='18' viewBox='0 0 27 27' fill='none'>
                                        <path
                                          d='M7 2v3M17 2v3M3.5 9h17M5 5h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z'
                                          stroke='#616161'
                                          strokeWidth='3'
                                          strokeLinecap='round'
                                        />
                                      </svg>
                                    </span>
                                  </div>
                                )
                              })()}
                            </td>

                            {/* =========================
          End Date
      ========================= */}
                            <td align='center'>
                              {(() => {
                                const disabledField = disabledRow
                                const value = endDatePpap?.[rowNo] ?? null
                                const text = value && dayjs(value).isValid() ? dayjs(value).format('DD/MM/YYYY') : ''

                                return (
                                  <div
                                    onClick={e => {
                                      if (disabledField) return
                                      const el = e.currentTarget.querySelector('input[type="date"]')

                                      if (!el) return

                                      if (el.showPicker) el.showPicker()
                                      else {
                                        el.focus()
                                        el.click()
                                      }
                                    }}
                                    style={{
                                      position: 'relative',
                                      width: 170,
                                      height: 40,
                                      cursor: disabledField ? 'not-allowed' : 'pointer'
                                    }}
                                  >
                                    <input
                                      type='text'
                                      readOnly
                                      value={text}
                                      placeholder='DD/MM/YYYY'
                                      style={{
                                        width: '100%',
                                        height: '100%',
                                        padding: '0 40px 0 12px',
                                        borderRadius: 8,
                                        border: '1px solid #cfd7e6',
                                        outline: 'none',
                                        fontSize: 14,
                                        color: disabledField ? '#9aa6bf' : '#1f2a44',
                                        background: disabledField ? '#f5f7fb' : '#fff',
                                        boxSizing: 'border-box'
                                      }}
                                    />
                                    <input
                                      type='date'
                                      value={toInputDatePpap(value)}
                                      disabled={disabledField}
                                      onChange={e => {
                                        const next = fromInputDatePpap(e.target.value)

                                        setEndDatePpap(prev => ({ ...prev, [rowNo]: next }))
                                      }}
                                      style={{ position: 'absolute', inset: 0, opacity: 0 }}
                                    />
                                    <span
                                      style={{
                                        position: 'absolute',
                                        right: 10,
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        width: 24,
                                        height: 24,
                                        display: 'grid',
                                        placeItems: 'center',
                                        pointerEvents: 'none',
                                        opacity: disabledField ? 0.45 : 0.9
                                      }}
                                    >
                                      <svg width='18' height='18' viewBox='0 0 27 27' fill='none'>
                                        <path
                                          d='M7 2v3M17 2v3M3.5 9h17M5 5h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z'
                                          stroke='#616161'
                                          strokeWidth='3'
                                          strokeLinecap='round'
                                        />
                                      </svg>
                                    </span>
                                  </div>
                                )
                              })()}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </LocalizationProvider>
              </div>
              {/* </Card> */}
            </Card>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mt: 4
              }}
            >
              <Button
                variant='outlined'
                onClick={() => setProjectStep(prev => prev - 1)}
                sx={{
                  height: 46,
                  borderRadius: 1,
                  fontWeight: 800,
                  letterSpacing: 0.3,
                  borderColor: '#cfe0f3',
                  color: '#1f4f7a',
                  backgroundColor: '#ffffff',
                  '&:hover': {
                    borderColor: '#9fc0e6',
                    backgroundColor: '#f7f9fc'
                  },
                  gap: 2
                }}
              >
                <i className='ri-arrow-left-line' />
                Back
              </Button>
            </Box>
          </Card>
        )}
      </Box>
    </Box>
  ) : (
    <>
      <Box sx={{ position: 'relative' }}>
        <Box>
          <Box sx={{ mb: 4 }}>
            <Typography variant='h3' fontWeight={800}>
              Manage Project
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
                  Manage Project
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
              <i className='ri-filter-line text-[26px] ' />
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
                      onChange={e => setSelectedModelId(e.target.value)}
                      disabled={modelLoading}
                      sx={{
                        borderRadius: 1,
                        '& .MuiSelect-select': { fontSize: 15, py: 2.2 },
                        color: selectedModelId !== '0' ? 'text.primary' : 'text.secondary'
                      }}
                      MenuProps={{
                        PaperProps: { sx: { borderRadius: 2, mt: 1, maxHeight: 360 } },
                        onExited: () => setModelSearch2('') // ✅ เคลียร์ search ตอนปิดเมนู
                      }}
                    >
                      {/* 🔎 SEARCH */}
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
                            value={modelSearch2}
                            onChange={e => setModelSearch2(e.target.value)}
                            onMouseDown={e => e.stopPropagation()}
                            onClick={e => e.stopPropagation()}
                            onKeyDown={e => e.stopPropagation()}
                          />
                        </MenuItem>
                      )}

                      {/* ✅ Select All */}
                      <MenuItem value='0'>Select All Model</MenuItem>

                      {/* Filtered list */}
                      {modelOptions
                        .filter(m => {
                          const q = (modelSearch2 || '').trim().toLowerCase()
                          if (!q) return true
                          const label = (m.label || '').toLowerCase()
                          const modelName = (m.modelName || '').toLowerCase()
                          const id = String(m.id || '').toLowerCase()
                          return label.includes(q) || modelName.includes(q) || id.includes(q)
                        })
                        .map(m => (
                          <MenuItem key={m.id} value={String(m.id)}>
                            {m.label} | {m.modelName}
                          </MenuItem>
                        ))}
                    </Select>
                  </FormControl>
                </Box>
              </Grid>
            </Grid>
            <Box sx={{ borderBottom: '1px dotted #7f7f7f60', my: 3 }} />
            <div style={{ padding: '0px 15px' }}>
              {/* Title + subtitle */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 15 }}>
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

                <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
                  <div style={{ fontWeight: 600, fontSize: 19, color: '#484848e6' }}>Status Project</div>
                  <div style={{ marginTop: 4, fontWeight: 500, fontSize: 14, color: '#8b95a7' }}>
                    แสดงสถานะของงาน ( Show job status )
                  </div>
                </div>
              </div>

              {/* Pills */}
              <div className='flex items-center gap-3 flex-wrap'>
                {(() => {
                  // ✅ items (ตามรูป)
                  const items = [
                    { key: 'all', label: 'All', icon: 'ri-filter-3-line', tone: 'gray' },
                    { key: 'added', label: 'New Project', icon: 'ri-apps-2-add-line', tone: 'green' },
                    { key: 'inprogress', label: 'In Progress', icon: 'ri-time-line', tone: 'amber' },
                    { key: 'cancel', label: 'Reject', icon: 'ri-mail-close-line', tone: 'pink' },
                    { key: 'finished', label: 'Completed', icon: 'ri-mail-check-line', tone: 'black' }
                  ]

                  // ✅ โทนสีแบบรูป (pastel circle) + active สีฟ้าเหมือนกันทุกปุ่ม
                  const tone = {
                    gray: {
                      icBg: '#e2e8f0',
                      ic: '#111827',
                      activeBg: '#eaf3ff',
                      activeBd: '#b9d8ff',
                      countBg: '#2f6dff'
                    },
                    green: {
                      icBg: '#034aca36',
                      ic: '#111827',
                      activeBg: '#eaf3ff',
                      activeBd: '#b9d8ff',
                      countBg: '#2f6dff'
                    },
                    amber: {
                      icBg: '#ffb40442',
                      ic: '#111827',
                      activeBg: '#eaf3ff',
                      activeBd: '#b9d8ff',
                      countBg: '#2f6dff'
                    },
                    pink: {
                      icBg: '#ff4c5138',
                      ic: '#111827',
                      activeBg: '#eaf3ff',
                      activeBd: '#b9d8ff',
                      countBg: '#2f6dff'
                    },
                    black: {
                      icBg: '#56ca0029',
                      ic: '#111827',
                      activeBg: '#eaf3ff',
                      activeBd: '#b9d8ff',
                      countBg: '#2f6dff'
                    }
                  }

                  // ✅ toggle: คลิกซ้ำให้กลับ All
                  const toggle = key => {
                    const next = statusFilter === key ? 'all' : key

                    handleClickStatus(next)
                  }

                  return items.map(it => {
                    const active = statusFilter === it.key
                    const t = tone[it.tone] || tone.gray

                    const count = Number(statusCounts?.[it.key] ?? 0)
                    const disabled = it.key !== 'all' && count === 0

                    return (
                      <button
                        key={it.key}
                        type='button'
                        disabled={disabled}
                        onClick={() => {
                          if (disabled) return
                          toggle(it.key)
                        }}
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
                        title={
                          disabled
                            ? 'No data in this status'
                            : active
                              ? 'Click to clear (back to All)'
                              : `Filter: ${it.label}`
                        }
                      >
                        {/* icon circle */}
                        <span
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 999,
                            display: 'grid',
                            placeItems: 'center',
                            background: t.icBg
                          }}
                        >
                          <i className={it.icon} style={{ fontSize: 16, color: t.ic }} />
                        </span>

                        {/* label */}
                        <span style={{ fontWeight: 900, fontSize: 14, color: '#334155' }}>{it.label}</span>

                        {/* count badge */}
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
                          {count}
                        </span>
                      </button>
                    )
                  })
                })()}
              </div>
            </div>

            <Box sx={{ mb: 2 }}>
              <Stack
                direction='row'
                alignItems='center'
                spacing={1.5}
                sx={{ mt: 1.5 }}
                style={{ padding: '15px 15px 0px 15px' }}
              >
                <i className='ri-table-alt-line text-[26px] ' />
                <Typography variant='h5' component='span' fontWeight={600}>
                  Project Detail Data
                </Typography>
              </Stack>
            </Box>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                marginBottom: '10px'
              }}
              style={{ padding: '0px 15px' }}
            >
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Button variant='outlined' color='secondary' onClick={handleExport}>
                  <i className='ri-upload-2-line text-[20px] me-2'></i>
                  Export
                </Button>
                {/* <Button variant='outlined' onClick={refreshTable} disabled={loading}>
                  <i className='ri-refresh-line text-[20px] me-2' /> Refresh
                </Button> */}
              </Box>
              <Box sx={{ flexGrow: 1 }} />
              {/* ===== Status Project Header (New Design like image#2) ===== */}

              {/* ===== Search ===== */}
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
                sx={{ minWidth: 280 }}
              />
            </Box>
            <div className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                  <tr>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>No</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Project Code</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Model</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Part No.</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Part Name</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Last Updated</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Status Project</th>
                    <th style={{ fontWeight: '700', textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((row, index) => {
                    const count = Number(row.tracking_file_count || 0)
                    const hasCount = Number.isFinite(count) && count > 0

                    return (
                      <tr key={row.id}>
                        {/* No */}
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography>{page * rowsPerPage + index + 1}</Typography>
                        </td>

                        {/* Project Code */}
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

                        {/* Project Model */}
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography>{row.projectModel}</Typography>
                        </td>

                        {/* Part No */}
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography>{row.partNo}</Typography>
                        </td>

                        {/* Part Name */}
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Typography>{row.partName}</Typography>
                        </td>

                        <td className='!plb-1'>
                          <div
                            className='flex flex-col items-start justify-center gap-1'
                            style={{ alignItems: 'anchor-center' }}
                          >
                            <div className='flex items-center gap-3'>
                              <CustomAvatar
                                src={`https://intranet.tbkk.co.th/employee_photos/${row.updated_by}.jpg`}
                                size={31}
                              />
                              <div className='flex flex-col'>
                                <Typography color='text.primary' className='font-medium'>
                                  {row.fullNameUpdate ?? ''}
                                </Typography>
                                <Typography variant='body2' color='text.secondary'>
                                  {formatDateTime(row.updatedAt)}
                                </Typography>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className='!plb-1' style={{ textAlign: 'center' }}>
                          <Chip
                            className='capitalize'
                            variant='tonal'
                            color={getStatusColor(row.statusProject)}
                            label={getStatusLabel(row.statusProject)}
                            size='small'
                            style={{ height: '32px', fontWeight: '700' }}
                          />
                        </td>
                        <td className='!pb-1'>
                          <div className='flex items-center gap-4' style={{ justifyContent: 'right' }}>
                            {String(row.statusProject).toLowerCase() === 'added' ||
                            String(row.statusProject).toLowerCase() === 'draft' ? (
                              <>
                                <style>{`
                                .report-btn i {
                                  transition: color 0.2s ease;
                                  color: #2eb86cc1 !important;
                                }
                                .report-btn:hover i {
                                  color: #4fdd8fc1 !important;
                                }

                              `}</style>
                                <button
                                  type='button'
                                  title='View Report'
                                  className='report-btn'
                                  style={{ background: 'transparent', cursor: 'pointer' }}
                                  onClick={() => {
                                    const ipId = row?.__raw?.ip_id || row?.id

                                    if (!ipId) return

                                    const meta = {
                                      projectCode: row?.projectCode ?? '',
                                      projectModel: row?.projectModel ?? '',
                                      partNo: row?.partNo ?? '',
                                      partName: row?.partName ?? ''
                                    }

                                    const url = `/projectManagement_dev/ManageProject/reportView/print?ip_id=${encodeURIComponent(ipId)}`

                                    // ✅ เปิดแท็บใหม่ (ยังไม่ใช้ noopener)
                                    const win = window.open('', '_blank')

                                    if (!win) return // popup ถูก block

                                    // ✅ ส่งข้อมูลก่อน
                                    win.name = JSON.stringify({
                                      __type: 'reportViewMeta',
                                      meta
                                    })

                                    // ✅ ไปหน้าจริง
                                    win.location.href = url

                                    // ✅ ตัดความสัมพันธ์ภายหลัง (ปลอดภัย)
                                    win.opener = null
                                  }}
                                >
                                  <i className='ri-file-chart-fill text-[24px]' />
                                </button>
                                <style>{`
                                .setting-btn {
                                  position: relative;
                                  background: transparent;
                                  cursor: pointer;
                                }
                                .setting-btn i {
                                  transition: color 0.25s ease, transform 0.25s ease;
                                }
                                .setting-btn:hover .setting-ic {
                                  color: #1c9ff7ff !important;
                                }
                                @keyframes bellShake {
                                  0% { transform: rotate(0deg); }
                                  25% { transform: rotate(10deg); }
                                  50% { transform: rotate(-10deg); }
                                  75% { transform: rotate(6deg); }
                                  100% { transform: rotate(0deg); }
                                }
                                .bell-notify {
                                  position: absolute;
                                  top: -4px;
                                  right: -5px;
                                  font-size: 14px;
                                  color: #ff3d00;
                                  animation: bellShake 1.5s infinite;
                                  transform-origin: top center;
                                }
                              `}</style>
                                <button
                                  type='button'
                                  className='text-textSecondary setting-btn'
                                  title='Setting'
                                  onClick={async () => {
                                    const ipId = row?.__raw?.ip_id || row?.id

                                    if (!ipId) {
                                      await Swal.fire({
                                        icon: 'warning',
                                        title: 'Missing Project ID',
                                        text: 'ไม่พบ ip_id ของ project นี้',
                                        backdrop: `rgb(255 255 255 / 0%)`,
                                        customClass: { popup: 'swal2-blur-overlay' },
                                        didOpen: () => injectSwalStyle()
                                      })
                                      return
                                    }

                                    try {
                                      Swal.fire({
                                        title: 'Loading...',
                                        text: 'กำลังดึงข้อมูลล่าสุดของ Project',
                                        allowOutsideClick: false,
                                        allowEscapeKey: false,
                                        backdrop: `rgb(255 255 255 / 0%)`,
                                        customClass: { popup: 'swal2-blur-overlay' },
                                        didOpen: () => {
                                          injectSwalStyle()
                                          Swal.showLoading()
                                        }
                                      })

                                      const freshItem = await getProjectDetailFresh(ipId)

                                      // ✅ reset เฉพาะ customer event เก่าก่อน
                                      setEventLabels([])
                                      setEventRanges({})
                                      setEventIdMap({})
                                      setHasCustomerEvents(false)
                                      setOpenEventPicker(null)

                                      Swal.close()

                                      // ✅ apply ข้อมูลใหม่ทั้งหมด รวม mce_id
                                      applyProjectToEditForm(freshItem)
                                    } catch (err) {
                                      console.error('getProjectDetailFresh error =>', err)
                                      Swal.close()

                                      await Swal.fire({
                                        icon: 'error',
                                        title: 'Load failed',
                                        text: err?.message || 'ไม่สามารถดึงข้อมูลล่าสุดของ Project ได้',
                                        backdrop: `rgb(255 255 255 / 0%)`,
                                        customClass: { popup: 'swal2-blur-overlay' },
                                        didOpen: () => injectSwalStyle()
                                      })
                                    }
                                  }}
                                >
                                  <i className='ri-settings-5-fill text-[24px] text-primary setting-ic' />
                                  <i className='ri-notification-3-fill bell-notify' />
                                </button>

                                <style>{`
                                .cancel-btn i {
                                  transition: color 0.2s ease;
                                }

                                .cancel-btn:hover i {
                                  color: #7c7c7cff !important; /* แดง */
                                }
                              `}</style>
                                {/* <button
                                  type='button'
                                  className='text-textSecondary cancel-btn'
                                  title='Cancel'
                                  style={{ background: 'transparent', cursor: 'pointer' }}
                                  onClick={() => handleCancelProject(row)}
                                >
                                  <i className='ri-delete-bin-5-fill text-[24px]' style={{ color: '#878787ff' }} />
                                </button> */}
                                <style>{`
                                .cancel-btn i {
                                  transition: color 0.2s ease;
                                }
                                .cancel-btn:hover i {
                                  color: #000000ff !important; /* แดง */
                                }
                              `}</style>
                              </>
                            ) : String(row.statusProject).toLowerCase() === 'cancel' ? (
                              <>
                                <style>{`
                                .setting-btn {
                                  position: relative;
                                  background: transparent;
                                  cursor: pointer;

                                }
                                .setting-icinprogress{
                                color: #354593;
                                }
                                .setting-btn i {

                                  transition: color 0.25s ease;
                                }
                                .setting-btn:hover .setting-icinprogress {
                                  color: #212c62 !important;
                                }
                                /* ⏱️ animation หมุน */
                                @keyframes clockSpin {
                                  from { transform: rotate(0deg); }
                                  to { transform: rotate(360deg); }
                                }

                                .clock-notify {
                                  position: absolute;
                                  top: -5px;
                                  right: -4px;
                                  font-size: 16px;
                                  color: #ffb300ff;

                                  animation: clockSpin 1.4s linear infinite;
                                  transform-origin: center center;
                                }
                              `}</style>
                                <button
                                  type='button'
                                  className='setting-btn text-textSecondary'
                                  title='View Infomation'
                                  style={{ background: 'transparent', cursor: 'pointer' }}
                                  onClick={() => {
                                    const item = row.__raw

                                    setAddTemplateId(item.mt_id || '0')
                                    setTemplateName(
                                      item?.mt_name == '' || item?.mt_name == '0'
                                        ? 'NOT USE TEMPLATE'
                                        : item?.mt_name || ''
                                    )
                                    setSelectedRow(item)
                                    setProjectStepView(1)
                                    setPageMode('newProjectView')
                                    setModelId(item?.mmm_id || '')
                                    setProjectId(item?.ip_id || '')
                                    setProjectCode(item?.ip_code || '')
                                    setProjectModel(item?.ip_model || '')
                                    setPartNo(item?.ip_part_no || '')
                                    setPartName(item?.ip_part_name || '')
                                    setIpPos(item?.ip_pos || '')
                                    setStatusProject(item?.ip_status || '')
                                    setCustomerName(item?.ip_customer_name || '')
                                    setUpdatedAt(toDayjs(item?.ip_updated_at))
                                    setFileName(item?.ipf_file_name || 'Not have file.')
                                    setApqpDate(toDayjs(item?.ip_kickoff_date))
                                    setSopDate(toDayjs(item?.ip_sop_date))

                                    // ✅ ส่งทั้ง Start/End เข้า eventRanges
                                    // หมายเหตุ: ถ้า backend ยังไม่มี field *_end_date → end จะ fallback = start
                                    setEventRanges({
                                      'Event K-KEN # 1': {
                                        start: toDayjs(item?.ice_k_ken_1_date),
                                        end: toDayjs(item?.ice_k_ken_1_end_date || item?.ice_k_ken_1_date)
                                      },
                                      'Event K-KEN # 2': {
                                        start: toDayjs(item?.ice_k_ken_2_date),
                                        end: toDayjs(item?.ice_k_ken_2_end_date || item?.ice_k_ken_2_date)
                                      },
                                      'Event IPP': {
                                        start: toDayjs(item?.ice_1pp_date),
                                        end: toDayjs(item?.ice_1pp_end_date || item?.ice_1pp_date)
                                      },
                                      'Event 2PP': {
                                        start: toDayjs(item?.ice_2pp_date),
                                        end: toDayjs(item?.ice_2pp_end_date || item?.ice_2pp_date)
                                      },
                                      'Event PP': {
                                        start: toDayjs(item?.ice_pp_date),
                                        end: toDayjs(item?.ice_pp_end_date || item?.ice_pp_date)
                                      },
                                      'Event SOP': {
                                        start: toDayjs(item?.ice_sop_date),
                                        end: toDayjs(item?.ice_sop_end_date || item?.ice_sop_date)
                                      }
                                    })
                                  }}
                                >
                                  <i className='ri-chat-search-fill text-[24px] setting-icinprogress' />
                                </button>
                              </>
                            ) : String(row.statusProject).toLowerCase() === 'inprogress' ? (
                              <>
                                <style>{`
                              .mail-btn:disabled i {
                                  color: #94a3b8 !important;
                                }
                                .mail-btn:disabled:hover i {
                                  color: #94a3b8 !important;
                                }
                                .mail-btn {
                                  position: relative;
                                  display: inline-flex;
                                  align-items: center;
                                  gap: 6px;
                                  background: transparent;
                                  cursor: pointer;
                                }

                                .mail-btn i {
                                  transition: color 0.2s ease;
                                  color: #4f5482 !important;
                                  position: relative;
                                }

                                .mail-btn:hover i {
                                  color: #525aa4 !important;
                                }

                                /* ===== Count badge (LEFT) ===== */
                                .mail-count {
                                margin-top: -4px;
                                  font-size: 11px;
                                  font-weight: 700;
                                  min-width: 20px;
                                  height: 20px;
                                  line-height: 18px;
                                  text-align: center;
                                  border-radius: 999px;
                                  background: #eef0ff;
                                  color: #4f5482;
                                  box-shadow: 0 0 0 1px rgba(79,84,130,0.25);
                                }

                                /* ===== Red notify dot (TOP-RIGHT) ===== */
                                .notify-dot {
                                  position: absolute;
                                  top: -2px;
                                  right: -2px;
                                  width: 10px;
                                  height: 10px;
                                  border-radius: 50%;
                                  background: #ff3b3b;
                                  box-shadow:
                                    0 0 6px rgba(255,59,59,0.9),
                                    0 0 12px rgba(255,59,59,0.6);
                                  animation: pulseGlow 1.4s infinite;
                                }

                                @keyframes pulseGlow {
                                  0% {
                                    transform: scale(1);
                                    opacity: 1;
                                    box-shadow:
                                      0 0 6px rgba(255,59,59,0.9),
                                      0 0 12px rgba(255,59,59,0.6);
                                  }
                                  50% {
                                    transform: scale(1.20);
                                    opacity: 1;
                                    box-shadow:
                                      0 0 10px rgba(255,59,59,1),
                                      0 0 20px rgba(255,59,59,0.9);
                                  }
                                  100% {
                                    transform: scale(1);
                                    opacity: 1;
                                    box-shadow:
                                      0 0 6px rgba(255,59,59,0.9),
                                      0 0 12px rgba(255,59,59,0.6);
                                  }
                                }
                              `}</style>
                                <button
                                  type='button'
                                  title={hasCount ? 'View Report' : 'No document'}
                                  className='mail-btn'
                                  // disabled={!hasCount}
                                  onClick={() => {
                                    handleOpenApqpItemModal(row)
                                  }}
                                  style={{
                                    cursor: hasCount ? 'pointer' : 'pointer',
                                    opacity: hasCount ? 1 : 0.6
                                  }}
                                >
                                  {/* 🔢 LEFT: count */}
                                  {/* {hasCount && <span className='mail-count'>{count}</span>} */}

                                  {/* ✉️ ICON */}
                                  <span style={{ position: 'relative', display: 'inline-block' }}>
                                    <i
                                      className='ri-mail-unread-fill text-[24px]'
                                      style={{
                                        opacity: hasCount ? 1 : 0.35,
                                        color: hasCount ? '#2b4bd6' : '#94a3b8',
                                        transition: 'opacity .2s ease, color .2s ease'
                                      }}
                                    />
                                    {hasCount && <span className='notify-dot' />}
                                  </span>
                                </button>

                                <style>{`
                                .report-btn i {
                                  transition: color 0.2s ease;
                                  color: #2eb86cc1 !important;
                                }
                                .report-btn:hover i {
                                  color: #4fdd8fc1 !important;
                                }

                              `}</style>
                                <button
                                  type='button'
                                  title='View Report'
                                  className='report-btn'
                                  style={{ background: 'transparent', cursor: 'pointer' }}
                                  onClick={() => {
                                    const ipId = row?.__raw?.ip_id || row?.id

                                    if (!ipId) return

                                    const meta = {
                                      projectCode: row?.projectCode ?? '',
                                      projectModel: row?.projectModel ?? '',
                                      partNo: row?.partNo ?? '',
                                      partName: row?.partName ?? ''
                                    }

                                    const url = `/projectManagement_dev/ManageProject/reportView/print?ip_id=${encodeURIComponent(ipId)}`

                                    // ✅ เปิดแท็บใหม่ (ยังไม่ใช้ noopener)
                                    const win = window.open('', '_blank')

                                    if (!win) return // popup ถูก block

                                    // ✅ ส่งข้อมูลก่อน
                                    win.name = JSON.stringify({
                                      __type: 'reportViewMeta',
                                      meta
                                    })

                                    // ✅ ไปหน้าจริง
                                    win.location.href = url

                                    // ✅ ตัดความสัมพันธ์ภายหลัง (ปลอดภัย)
                                    win.opener = null
                                  }}
                                >
                                  <i className='ri-file-chart-fill text-[24px]' />
                                </button>

                                <style>{`
                                .setting-btn {
                                  position: relative;
                                  background: transparent;
                                  cursor: pointer;

                                }
                                .setting-icinprogress{
                                color: #354593;
                                }
                                .setting-btn i {

                                  transition: color 0.25s ease;
                                }
                                .setting-btn:hover .setting-icinprogress {
                                  color: #212c62 !important;
                                }
                                /* ⏱️ animation หมุน */
                                @keyframes clockSpin {
                                  from { transform: rotate(0deg); }
                                  to { transform: rotate(360deg); }
                                }

                                .clock-notify {
                                  position: absolute;
                                  top: -5px;
                                  right: -4px;
                                  font-size: 16px;
                                  color: #ffb300ff;

                                  animation: clockSpin 1.4s linear infinite;
                                  transform-origin: center center;
                                }
                              `}</style>
                                <button
                                  type='button'
                                  className='setting-btn text-textSecondary'
                                  title='View Infomation'
                                  style={{ background: 'transparent', cursor: 'pointer' }}
                                  onClick={() => {
                                    const item = row.__raw

                                    setAddTemplateId(item.mt_id || '0')
                                    setTemplateName(
                                      item?.mt_name == '' || item?.mt_name == '0'
                                        ? 'NOT USE TEMPLATE'
                                        : item?.mt_name || ''
                                    )
                                    setSelectedRow(item)
                                    setProjectStepView(1)
                                    setPageMode('newProjectView')
                                    setModelId(item?.mmm_id || '')
                                    setProjectId(item?.ip_id || '')
                                    setProjectCode(item?.ip_code || '')
                                    setProjectModel(item?.ip_model || '')
                                    setPartNo(item?.ip_part_no || '')
                                    setPartName(item?.ip_part_name || '')
                                    setIpPos(item?.ip_pos || '')
                                    setStatusProject(item?.ip_status || '')
                                    setCustomerName(item?.ip_customer_name || '')
                                    setUpdatedAt(toDayjs(item?.ip_updated_at))
                                    setFileName(item?.ipf_file_name || 'Not have file.')
                                    setApqpDate(toDayjs(item?.ip_kickoff_date))
                                    setSopDate(toDayjs(item?.ip_sop_date))

                                    // ✅ dynamic customer event
                                    const { labels, ranges } = buildCustomerEventRanges(item)

                                    setEventLabels(labels || [])
                                    setHasCustomerEvents(Boolean(labels?.length))
                                    setEventRanges(ranges || {})
                                    setOpenEventPicker(null)
                                  }}
                                >
                                  <i className='ri-chat-search-fill text-[24px] setting-icinprogress' />
                                  {/* <i className='ri-time-fill clock-notify clock-ic' /> */}
                                </button>
                                {/* <button
                                  type='button'
                                  className='text-textSecondary cancel-btn'
                                  title='Cancel'
                                  style={{ background: 'transparent', cursor: 'pointer' }}
                                  onClick={() => handleCancelProject(row)}
                                >
                                  <i className='ri-delete-bin-5-fill text-[24px]' />
                                </button> */}
                                <style>{`
                                .cancel-btn i {
                                  transition: color 0.2s ease;
                                }
                                .cancel-btn:hover i {
                                  color: #000000c1 !important; /* แดง */
                                }
                              `}</style>
                              </>
                            ) : (
                              <>
                                <style>{`
                              .mail-btn:disabled i {
                                  color: #2b4bd6 !important;
                                }
                                .mail-btn:disabled:hover i {
                                  color: #2b4bd6 !important;
                                }
                                .mail-btn {
                                  position: relative;
                                  display: inline-flex;
                                  align-items: center;
                                  gap: 6px;
                                  background: transparent;
                                  cursor: pointer;
                                }

                                .mail-btn i {
                                  transition: color 0.2s ease;
                                  color: #4f5482 !important;
                                  position: relative;
                                }

                                .mail-btn:hover i {
                                  color: #525aa4 !important;
                                }

                                /* ===== Count badge (LEFT) ===== */
                                .mail-count {
                                margin-top: -4px;
                                  font-size: 11px;
                                  font-weight: 700;
                                  min-width: 20px;
                                  height: 20px;
                                  line-height: 18px;
                                  text-align: center;
                                  border-radius: 999px;
                                  background: #eef0ff;
                                  color: #4f5482;
                                  box-shadow: 0 0 0 1px rgba(79,84,130,0.25);
                                }
                                /* ===== Red notify dot (TOP-RIGHT) ===== */
                                .notify-dott {
                                  position: absolute;
                                  top: -2px;
                                  right: -2px;
                                  width: 10px;
                                  height: 10px;
                                  border-radius: 50%;
                                  background: #2eb86c;
                                  box-shadow:
                                    0 0 6px #2eb86c,
                                    0 0 12px #2eb86c;
                                  animation: pulseGloww 1.4s infinite;
                                }

                                @keyframes pulseGloww {
                                  0% {
                                    transform: scale(1);
                                    opacity: 2;
                                    box-shadow:
                                      0 0 6px #2eb86c,
                                      0 0 12px #2eb86c;
                                  }
                                  50% {
                                    transform: scale(1.20);
                                    opacity: 2;
                                    box-shadow:
                                      0 0 10px #2eb86c,
                                      0 0 20px #2eb86c;
                                  }
                                  100% {
                                    transform: scale(1);
                                    opacity: 2;
                                    box-shadow:
                                      0 0 6px #2eb86c,
                                      0 0 12px #2eb86c;
                                  }
                                }
                              `}</style>
                                <button
                                  type='button'
                                  title={hasCount ? 'View Report' : 'No document'}
                                  className='mail-btn'
                                  // disabled={!hasCount}
                                  onClick={() => {
                                    handleOpenApqpItemModalComplete(row)
                                  }}
                                  style={{
                                    cursor: hasCount ? 'pointer' : 'pointer',
                                    opacity: hasCount ? 1 : 1
                                  }}
                                >
                                  {/* 🔢 LEFT: count */}
                                  {/* {hasCount && <span className='mail-count'>{count}</span>} */}

                                  {/* ✉️ ICON */}
                                  <span style={{ position: 'relative', display: 'inline-block' }}>
                                    <i
                                      className='ri-mail-unread-fill text-[24px]'
                                      style={{
                                        opacity: hasCount ? 1 : 1,
                                        color: hasCount ? '#2b4bd6' : '#94a3b8',
                                        transition: 'opacity 1 ease, color 1 ease'
                                      }}
                                    />
                                    <span className='notify-dott' style={{ opacity: hasCount ? 1 : 1 }} />
                                  </span>
                                </button>
                                <style>{`
                                .report-btn i {
                                  transition: color 0.2s ease;
                                  color: #2eb86cc1 !important;
                                }
                                .report-btn:hover i {
                                  color: #4fdd8fc1 !important;
                                }

                              `}</style>
                                <button
                                  type='button'
                                  title='View Report'
                                  className='report-btn'
                                  style={{ background: 'transparent', cursor: 'pointer' }}
                                  onClick={() => {
                                    const ipId = row?.__raw?.ip_id || row?.id

                                    if (!ipId) return

                                    const meta = {
                                      projectCode: row?.projectCode ?? '',
                                      projectModel: row?.projectModel ?? '',
                                      partNo: row?.partNo ?? '',
                                      partName: row?.partName ?? ''
                                    }

                                    const url = `/projectManagement_dev/ManageProject/reportView/print?ip_id=${encodeURIComponent(ipId)}`

                                    // ✅ เปิดแท็บใหม่ (ยังไม่ใช้ noopener)
                                    const win = window.open('', '_blank')

                                    if (!win) return // popup ถูก block

                                    // ✅ ส่งข้อมูลก่อน
                                    win.name = JSON.stringify({
                                      __type: 'reportViewMeta',
                                      meta
                                    })

                                    // ✅ ไปหน้าจริง
                                    win.location.href = url

                                    // ✅ ตัดความสัมพันธ์ภายหลัง (ปลอดภัย)
                                    win.opener = null
                                  }}
                                >
                                  <i className='ri-file-chart-fill text-[24px]' />
                                </button>

                                <style>{`
                                .setting-btn {
                                  position: relative;
                                  background: transparent;
                                  cursor: pointer;

                                }
                                .setting-icinprogress{
                                color: #354593;
                                }
                                .setting-btn i {

                                  transition: color 0.25s ease;
                                }
                                .setting-btn:hover .setting-icinprogress {
                                  color: #212c62 !important;
                                }
                                /* ⏱️ animation หมุน */
                                @keyframes clockSpin {
                                  from { transform: rotate(0deg); }
                                  to { transform: rotate(360deg); }
                                }

                                .clock-notify {
                                  position: absolute;
                                  top: -5px;
                                  right: -4px;
                                  font-size: 16px;
                                  color: #ffb300ff;

                                  animation: clockSpin 1.4s linear infinite;
                                  transform-origin: center center;
                                }
                              `}</style>
                                <button
                                  type='button'
                                  className='setting-btn text-textSecondary'
                                  title='View Infomation'
                                  style={{ background: 'transparent', cursor: 'pointer' }}
                                  onClick={() => {
                                    const item = row.__raw

                                    setAddTemplateId(item.mt_id || '0')
                                    setTemplateName(
                                      item?.mt_name == '' || item?.mt_name == '0'
                                        ? 'NOT USE TEMPLATE'
                                        : item?.mt_name || ''
                                    )
                                    setSelectedRow(item)
                                    setProjectStepView(1)
                                    setPageMode('newProjectView')
                                    setModelId(item?.mmm_id || '')
                                    setProjectId(item?.ip_id || '')
                                    setProjectCode(item?.ip_code || '')
                                    setProjectModel(item?.ip_model || '')
                                    setPartNo(item?.ip_part_no || '')
                                    setPartName(item?.ip_part_name || '')
                                    setIpPos(item?.ip_pos || '')
                                    setStatusProject(item?.ip_status || '')
                                    setCustomerName(item?.ip_customer_name || '')
                                    setUpdatedAt(toDayjs(item?.ip_updated_at))
                                    setFileName(item?.ipf_file_name || 'Not have file.')
                                    setApqpDate(toDayjs(item?.ip_kickoff_date))
                                    setSopDate(toDayjs(item?.ip_sop_date))

                                    // ✅ dynamic customer event
                                    const { labels, ranges } = buildCustomerEventRanges(item)

                                    setEventLabels(labels || [])
                                    setHasCustomerEvents(Boolean(labels?.length))
                                    setEventRanges(ranges || {})
                                    setOpenEventPicker(null)
                                  }}
                                >
                                  <i className='ri-chat-search-fill text-[24px] setting-icinprogress' />
                                  {/* <i className='ri-time-fill clock-notify clock-ic' /> */}
                                </button>
                              </>
                            )}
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
    margin-top: 0px;
    height: 32px;
    padding: 10px 8px;
    border-radius: 6px;
    border: 1px solid rgb(23 130 225 / 25%);
    background: #4f66d0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
    font-size: 13px;
    color: #fbfbfb;
    box-shadow: 0 12px 22px rgba(2, 6, 23, 0.08);
    transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
}
.up-viewHQ i{ font-size: 16px; }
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

          /* ===== Layout ===== */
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

          /* ===== Upload button (premium glass + balanced) ===== */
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

          /* icon size/weight = balanced */
          .up-icHQ{
                font-size: 23px;
              color: #464646;
          }

          /* status variants */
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

          /* spinner - centered */
          .up-spinnerHQ{
            width:24px;
            height:24px;
            border-radius:999px;
            border:3px solid rgba(15,23,42,0.12);
            border-top-color: rgba(29,78,216,0.9);
            animation: upSpinHQ 0.85s linear infinite;
          }
          @keyframes upSpinHQ{ to{ transform: rotate(360deg);} }

          /* ===== Filename line (no border) ===== */
          .up-filename{
            display:flex;
            align-items:center;        /* ✅ center */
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
  margin-top:0px;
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


          /* message */
          .up-msg{
            font-size:12px;
            font-weight:800;
            max-width: 360px;
          }
          .up-msg.err{ color:#dc2626; }

          /* ===== Clear button (balanced + centered + same height feel) ===== */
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
            font-size:12px;           /* ✅ balanced with attachment icon */
            opacity:0.85;
          }

            /* overall */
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

            /* body layout */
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
            .job-count.is-active{ background: #3a6dea;
          color: #ffffff;
          border-color: rgba(29, 78, 216, 0.18); }

            /* bell */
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

            /* content */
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
            /* table card */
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
        align-items: center;      /* ✅ กึ่งกลางแนวตั้ง */
        justify-content: center;  /* ✅ กึ่งกลางแนวนอน */

        height: 30px;
        padding: 0 12px;
        border-radius: 999px;
        border: 1px solid rgba(15, 23, 42, 0.10);

        font-weight: 600;
        font-size: 13px;          /* (แนะนำ เพิ่มให้อ่านสวยขึ้น) */
        line-height: 1;           /* ✅ กันตัวอักษรลอย */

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

            /* loading */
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

            /* empty state */
            .job-empty{
              padding: 28px 10px;
              text-align:center;
              color:#64748b;
              font-weight:800;
            }
            .job-empty i{ font-size:22px; display:block; margin-bottom:6px; opacity:0.9; }
            .job-empty-title{ font-weight:950; color:#0f172a; }
            .job-empty-sub{ font-size:13px; margin-top:2px; color:#94a3b8; font-weight:800; }

            /* responsive */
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
        open={openApqpModal}
        onClose={handleCloseApqpModal}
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
          {/* Header */}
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
                IP: {apqpIpId ?? '-'}
              </span>

              <button className='job-close-x' onClick={handleCloseApqpModal} title='Close'>
                <i className='ri-close-line' />
              </button>
            </Box>
          </Box>

          {/* Body */}
          <Box className='job-body'>
            {/* Left menu */}
            <Box className='job-sidemenu'>
              <div className='job-sidemenu-head'>
                <span className='job-sidemenu-title'>APQP & PPAP</span>
                <span className='job-sidemenu-hint'>select to view</span>
              </div>

              <Box className='job-sidemenu-list'>
                {apqpTabSummary.map(t => {
                  const active = t.key === activeApqpTab
                  return (
                    <button
                      key={t.key}
                      type='button'
                      className={`job-sidebtn ${active ? 'is-active' : ''}`}
                      onClick={() => setActiveApqpTab(t.key)}
                    >
                      <span className='job-sidebtn-left'>
                        <span className='job-sidebtn-label'>{t.label}</span>

                        {t.bell && (
                          <span className='job-bell' title='Has pending items'>
                            <i className='ri-notification-3-fill' />
                          </span>
                        )}
                      </span>

                      <span className={`job-count ${active ? 'is-active' : ''}`}>{t.pending}</span>
                    </button>
                  )
                })}

                {!apqpLoading && apqpTabSummary.length === 0 && (
                  <Box className='job-empty-side'>
                    <i className='ri-inbox-2-line' />
                    <div>No tasks</div>
                  </Box>
                )}
              </Box>

              {/* Add Close of Job Button under PPAP */}
              {allApproved && !apqpTabSummary.some(t => t.bell) && (
                <Box
                  sx={{
                    marginTop: 2,
                    textAlign: 'left', // ปรับให้ปุ่ม "Close of Job" อยู่ทางซ้าย
                    paddingLeft: 2 // เว้นระยะจากขอบซ้าย
                  }}
                >
                  <Typography
                    variant='h6'
                    sx={{ fontWeight: 'bold', color: '#ff7100', fontWeight: 600, letterSpacing: 0, fontSize: 14 }}
                  >
                    อนุมัติงานให้ครบทั้งหมดเพื่อจบโปรเจค
                  </Typography>

                  <Button
                    variant='contained'
                    color='primary'
                    onClick={() => handleSaveProjectClosure(apqpIpId)} // ส่ง apqpIpId ไปที่ฟังก์ชัน handleSaveProjectClosure
                    sx={{
                      marginTop: 2,
                      fontWeight: 800,
                      letterSpacing: 0.3,
                      background: 'linear-gradient(90deg, #0066cc, #00b0ff)', // สีไล่ระดับ
                      color: 'white',
                      borderRadius: '8px',
                      padding: '10px 30px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center', // กึ่งกลางไอคอนและข้อความ
                      boxShadow: '0px 5px 12px rgba(0, 96, 255, 0.2)',
                      opacity: apqpTabSummary.some(t => t.bell) ? 0.5 : 1, // เช็คสถานะ bell, ถ้ามีให้จาง
                      '&:hover': {
                        background: 'linear-gradient(90deg, #0066cc, #00b0ff)', // สีไล่ระดับเมื่อ hover
                        boxShadow: '0px 8px 20px rgba(0, 96, 255, 0.3)',
                        opacity: apqpTabSummary.some(t => t.bell) ? 0.5 : 1 // ทำให้ปุ่มจางเมื่อมี bell
                      }
                    }}
                    disabled={apqpTabSummary.some(t => t.bell)} // หากมี bell, ปุ่มจะถูก disabled
                  >
                    <i className='ri-check-line' style={{ marginRight: '8px', fontSize: '20px' }} />
                    Closed Of Project
                  </Button>
                </Box>
              )}
            </Box>

            {/* Right content */}
            <Box className='job-content'>
              <Box className='job-content-head'>
                <Box>
                  <Typography className='job-content-title'>
                    {apqpTabSummary.find(t => t.key === activeApqpTab)?.label || 'Phase'} Planning & Define Program
                  </Typography>
                  <Typography className='job-content-desc'>
                    Review the uploaded files and approve or reject them ( Review the uploaded files and approve or
                    reject them. )
                  </Typography>
                </Box>
                <Box className='job-content-actions'>
                  <button
                    className='job-ghost-btn'
                    onClick={() => refetchApqpRows(apqpIpId)}
                    type='button'
                    title='Refresh'
                  >
                    <i className='ri-refresh-line' />
                    Refresh
                  </button>
                </Box>
              </Box>

              {apqpLoading ? (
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
                        {apqpFilteredByTab.map((r, idx) => {
                          // console.log(r.status_project)
                          const st = statusBadge(r.status_approve)
                          const stProject = r.status_project
                          const fileName = r.itf_file_name || ''
                          const filePath = r.itf_file_path || (fileName ? `uploads/apqpppap/${fileName}` : '')
                          const isDone = st.key === 'done'
                          const canView = !!fileName || !!filePath
                          let actionContent = null
                          let actionButtons = []
                          let statusLabel = st.label
                          let statusBg = st.bg
                          let statusTextColor = st.text
                          let statusBorderColor = st.borderColor
                          // ตรวจสอบสถานะของโครงการ (stProject)
                          if (stProject === 0) {
                            // ถ้าไม่มีไฟล์หรือรอ Leader Approve -> ปิดปุ่มทั้งหมด
                            actionContent = (
                              <span
                                style={{
                                  color: '#f9b007',
                                  fontWeight: '600',
                                  padding: '5px 15px',
                                  background: '#fff3de',
                                  border: '1px solid #ffd48e',
                                  borderRadius: '30px',
                                  fontSize: '13px'
                                }}
                              >
                                Waiting upload document
                              </span>
                            )
                            statusLabel = 'In Progress'
                            statusBg = '#fff3de' // สีพื้นหลัง In Progress
                            statusTextColor = '#f9b007' // สีตัวอักษร In Progress
                            statusBorderColor = '#ffd48e'
                          } else if (stProject === 1) {
                            actionContent = (
                              <span
                                style={{
                                  color: '#f9b007',
                                  fontWeight: '600',
                                  padding: '5px 15px',
                                  background: '#fff3de',
                                  border: '1px solid #ffd48e',
                                  borderRadius: '30px',
                                  fontSize: '13px'
                                }}
                              >
                                Waiting leader approve
                              </span>
                            )
                            statusLabel = 'In Progress'
                            statusBg = '#fff3de' // สีพื้นหลัง In Progress
                            statusTextColor = '#f9b007' // สีตัวอักษร In Progress
                            statusBorderColor = '#ffd48e'
                          } else if (stProject === 2) {
                            // ถ้ากำลังรอ PJ Approve -> เปิดปุ่มทั้งหมด
                            statusLabel = 'Waiting Approve'
                            statusBg = '#d1d8ff' // สีพื้นหลัง Waiting Approve
                            statusTextColor = '#3a57ff' // สีตัวอักษร Waiting Approve
                            statusBorderColor = '#3a57ff63'
                            actionButtons = (
                              <>
                                <button
                                  type='button'
                                  className='up-viewHQ'
                                  onClick={() => updateProjectItemStatus(r, 'done')}
                                  disabled={!canView}
                                  title='Mark as DONE'
                                  style={{
                                    border: '1px solid rgb(26, 218, 102)',
                                    background: 'rgb(26, 218, 102)',
                                    cursor: canView ? 'pointer' : 'not-allowed'
                                  }}
                                >
                                  <i className='ri-check-line' />
                                </button>

                                <button
                                  type='button'
                                  className='up-viewHQ'
                                  onClick={() => handleOpenRejectModal(r)} // เปิด modal
                                  disabled={!canView}
                                  title='Mark as REJECT'
                                  style={{
                                    border: '1px solid rgba(239, 68, 68, 0.35)',
                                    background: 'rgb(255, 236, 236)',
                                    color: 'rgb(239, 68, 68)',
                                    cursor: canView ? 'pointer' : 'not-allowed'
                                  }}
                                >
                                  <i className='ri-close-line' />
                                </button>
                                <button
                                  type='button'
                                  className='up-viewHQ'
                                  onClick={() => {
                                    const url = joinUrl(FILE_BASE_URL, filePath)
                                    if (!url) return
                                    window.open(url, '_blank', 'noopener,noreferrer')
                                  }}
                                  disabled={!canView}
                                  title='View file'
                                  style={{ cursor: canView ? 'pointer' : 'not-allowed' }}
                                >
                                  <i className='ri-eye-line' />
                                  View
                                </button>
                              </>
                            )
                          } else if (stProject === 3) {
                            statusLabel = 'Approve Document'
                            statusBg = '#56ca0029' // สีพื้นหลัง Waiting Approve
                            statusTextColor = '#56ca00' // สีตัวอักษร Waiting Approve
                            statusBorderColor = '#56ca0094'
                            actionButtons = (
                              <button
                                type='button'
                                className='up-viewHQ'
                                onClick={() => {
                                  const url = joinUrl(FILE_BASE_URL, filePath)
                                  if (!url) return
                                  window.open(url, '_blank', 'noopener,noreferrer')
                                }}
                                disabled={!canView}
                                title='View file'
                                style={{ cursor: canView ? 'pointer' : 'not-allowed' }}
                              >
                                <i className='ri-eye-line' />
                                View
                              </button>
                            )
                          } else if (stProject === 4) {
                            // ถ้า PJ Reject -> แสดงข้อความว่า Reject Document
                            actionContent = (
                              <span
                                style={{
                                  color: '#f9b007',
                                  fontWeight: '600',
                                  padding: '6px 15px',
                                  background: '#fff3de',
                                  border: '1px solid #ffd48e',
                                  borderRadius: '30px',
                                  fontSize: '13px'
                                }}
                              >
                                Waiting re-upload document
                              </span>
                            )
                            statusLabel = 'Reject Document'
                            statusBg = '#ffebee' // สีพื้นหลัง Reject Document
                            statusTextColor = '#f64538' // สีตัวอักษร Reject Document
                            statusBorderColor = '#f645387a'
                          } else if (stProject === 5) {
                            // ถ้า PJ Reject -> แสดงข้อความว่า Reject Document
                            actionContent = (
                              <span
                                style={{
                                  color: '#f9b007',
                                  fontWeight: '600',
                                  padding: '6px 15px',
                                  background: '#fff3de',
                                  border: '1px solid #ffd48e',
                                  borderRadius: '30px',
                                  fontSize: '13px'
                                }}
                              >
                                Waiting Upload File
                              </span>
                            )
                            statusLabel = 'Reject Document'
                            statusBg = '#ffebee' // สีพื้นหลัง Reject Document
                            statusTextColor = '#f64538' // สีตัวอักษร Reject Document
                            statusBorderColor = '#f645387a'
                          }

                          return (
                            <tr key={r.key} className='job-row'>
                              <td style={{ textAlign: 'center' }}>
                                <span style={{ fontWeight: 700, color: '#515151' }}>{r.apqp_no ?? idx + 1}</span>
                              </td>

                              <td>
                                <div className='job-name'>
                                  <div className='job-name-title' title={r.item_name || ''}>
                                    {String(r.item_name || '').length > 40
                                      ? String(r.item_name).slice(0, 40) + '…'
                                      : r.item_name || '-'}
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
                                    background: statusBg,
                                    color: statusTextColor,
                                    borderColor: statusBorderColor,
                                    fontWeight: '700'
                                  }}
                                >
                                  {statusLabel}
                                </span>
                              </td>
                              <td style={{ textAlign: 'left' }}>
                                <div className='up-meta'>
                                  <div className='up-actions'>{actionContent || actionButtons}</div>
                                </div>
                              </td>
                            </tr>
                          )
                        })}

                        {apqpFilteredByTab.length === 0 && (
                          <tr>
                            <td colSpan={7}>
                              <Box className='job-empty'>
                                {/* <i className='ri-file-list-3-line' /> */}
                                <div className='job-empty-title'>No data</div>
                                <div className='job-empty-sub'>ไม่มีข้อมูลใน Phase นี้</div>
                              </Box>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Modal>
      <Modal
        open={openRejectModal}
        onClose={handleCloseRejectModal}
        aria-labelledby='reject-modal-title'
        aria-describedby='reject-modal-description'
        sx={{
          zIndex: theme => theme.zIndex.modal + 100 // 🔥 สูงกว่า modal อื่นแน่นอน
        }}
      >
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
              justifyContent: 'center', // ✅ จัดกึ่งกลางทั้ง icon + text
              gap: 1.5, // ระยะห่าง icon กับ text
              fontWeight: 800,
              color: '#333',
              mb: '20px',
              fontSize: '24px'
            }}
          >
            <i
              className='ri-mail-close-fill'
              style={{
                fontSize: '35px',
                color: '#0e3997' // น้ำเงินแบบ modern (ปรับได้)
              }}
            />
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

          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
            <Button variant='contained' color='primary' onClick={handleSaveReject}>
              Save
            </Button>
            <Button variant='outlined' color='secondary' onClick={handleCloseRejectModal}>
              Cancel
            </Button>
          </Box>
        </Box>
      </Modal>
      <Modal
        open={openApqpModalComplete}
        onClose={handleCloseApqpModalComplete}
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
          {/* Header */}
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
                IP: {apqpIpId ?? '-'}
              </span>

              <button className='job-close-x' onClick={handleCloseApqpModalComplete} title='Close'>
                <i className='ri-close-line' />
              </button>
            </Box>
          </Box>

          {/* Body */}
          <Box className='job-body'>
            {/* Left menu */}
            <Box className='job-sidemenu'>
              <div className='job-sidemenu-head'>
                <span className='job-sidemenu-title'>APQP & PPAP</span>
                <span className='job-sidemenu-hint'>select to view</span>
              </div>

              <Box className='job-sidemenu-list'>
                {apqpTabSummary.map(t => {
                  const active = t.key === activeApqpTab
                  return (
                    <button
                      key={t.key}
                      type='button'
                      className={`job-sidebtn ${active ? 'is-active' : ''}`}
                      onClick={() => setActiveApqpTab(t.key)}
                    >
                      <span className='job-sidebtn-left'>
                        <span className='job-sidebtn-label'>{t.label}</span>

                        {t.bell && (
                          <span className='job-bell' title='Has pending items'>
                            <i className='ri-notification-3-fill' />
                          </span>
                        )}
                      </span>

                      <span className={`job-count ${active ? 'is-active' : ''}`}>{t.pending}</span>
                    </button>
                  )
                })}

                {!apqpLoading && apqpTabSummary.length === 0 && (
                  <Box className='job-empty-side'>
                    <i className='ri-inbox-2-line' />
                    <div>No tasks</div>
                  </Box>
                )}
              </Box>
              {/* Add Close of Job Button under PPAP */}
              {allApproved && !apqpTabSummary.some(t => t.bell) && (
                <Box
                  sx={{
                    marginTop: 2,
                    textAlign: 'left', // ปรับให้ปุ่ม "Close of Job" อยู่ทางซ้าย
                    paddingLeft: 2 // เว้นระยะจากขอบซ้าย
                  }}
                ></Box>
              )}
            </Box>

            {/* Right content */}
            <Box className='job-content'>
              <Box className='job-content-head'>
                <Box>
                  <Typography className='job-content-title'>
                    {apqpTabSummary.find(t => t.key === activeApqpTab)?.label || 'Phase'} Planning & Define Program
                  </Typography>
                  <Typography className='job-content-desc'>
                    Review the uploaded files and approve or reject them ( Review the uploaded files and approve or
                    reject them. )
                  </Typography>
                </Box>
                <Box className='job-content-actions'>
                  <button
                    className='job-ghost-btn'
                    onClick={() => refetchApqpRows(apqpIpId)}
                    type='button'
                    title='Refresh'
                  >
                    <i className='ri-refresh-line' />
                    Refresh
                  </button>
                </Box>
              </Box>

              {apqpLoading ? (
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
                        {apqpFilteredByTab.map((r, idx) => {
                          // console.log(r.status_project)
                          const st = statusBadge(r.status_approve)
                          const stProject = r.status_project
                          const fileName = r.itf_file_name || ''
                          const filePath = r.itf_file_path || (fileName ? `uploads/apqpppap/${fileName}` : '')
                          const isDone = st.key === 'done'
                          const canView = !!fileName || !!filePath
                          let actionContent = null
                          let actionButtons = []
                          let statusLabel = st.label
                          let statusBg = st.bg
                          let statusTextColor = st.text
                          let statusBorderColor = st.borderColor
                          // ตรวจสอบสถานะของโครงการ (stProject)
                          if (stProject === 0) {
                            // ถ้าไม่มีไฟล์หรือรอ Leader Approve -> ปิดปุ่มทั้งหมด
                            actionContent = (
                              <span
                                style={{
                                  color: '#f9b007',
                                  fontWeight: '600',
                                  padding: '5px 15px',
                                  background: '#fff3de',
                                  border: '1px solid #ffd48e',
                                  borderRadius: '30px',
                                  fontSize: '13px'
                                }}
                              >
                                Waiting upload document
                              </span>
                            )
                            statusLabel = 'In Progress'
                            statusBg = '#fff3de' // สีพื้นหลัง In Progress
                            statusTextColor = '#f9b007' // สีตัวอักษร In Progress
                            statusBorderColor = '#ffd48e'
                          } else if (stProject === 1) {
                            actionContent = (
                              <span
                                style={{
                                  color: '#f9b007',
                                  fontWeight: '600',
                                  padding: '5px 15px',
                                  background: '#fff3de',
                                  border: '1px solid #ffd48e',
                                  borderRadius: '30px',
                                  fontSize: '13px'
                                }}
                              >
                                Waiting leader approve
                              </span>
                            )
                            statusLabel = 'In Progress'
                            statusBg = '#fff3de' // สีพื้นหลัง In Progress
                            statusTextColor = '#f9b007' // สีตัวอักษร In Progress
                            statusBorderColor = '#ffd48e'
                          } else if (stProject === 2) {
                            // ถ้ากำลังรอ PJ Approve -> เปิดปุ่มทั้งหมด
                            statusLabel = 'Waiting Approve'
                            statusBg = '#d1d8ff' // สีพื้นหลัง Waiting Approve
                            statusTextColor = '#3a57ff' // สีตัวอักษร Waiting Approve
                            statusBorderColor = '#3a57ff63'
                            actionButtons = (
                              <>
                                <button
                                  type='button'
                                  className='up-viewHQ'
                                  onClick={() => updateProjectItemStatus(r, 'done')}
                                  disabled={!canView}
                                  title='Mark as DONE'
                                  style={{
                                    border: '1px solid rgb(26, 218, 102)',
                                    background: 'rgb(26, 218, 102)',
                                    cursor: canView ? 'pointer' : 'not-allowed'
                                  }}
                                >
                                  <i className='ri-check-line' />
                                </button>

                                <button
                                  type='button'
                                  className='up-viewHQ'
                                  onClick={() => handleOpenRejectModal(r)} // เปิด modal
                                  disabled={!canView}
                                  title='Mark as REJECT'
                                  style={{
                                    border: '1px solid rgba(239, 68, 68, 0.35)',
                                    background: 'rgb(255, 236, 236)',
                                    color: 'rgb(239, 68, 68)',
                                    cursor: canView ? 'pointer' : 'not-allowed'
                                  }}
                                >
                                  <i className='ri-close-line' />
                                </button>
                                <button
                                  type='button'
                                  className='up-viewHQ'
                                  onClick={() => {
                                    const url = joinUrl(FILE_BASE_URL, filePath)
                                    if (!url) return
                                    window.open(url, '_blank', 'noopener,noreferrer')
                                  }}
                                  disabled={!canView}
                                  title='View file'
                                  style={{ cursor: canView ? 'pointer' : 'not-allowed' }}
                                >
                                  <i className='ri-eye-line' />
                                  View
                                </button>
                              </>
                            )
                          } else if (stProject === 3) {
                            statusLabel = 'Approve Document'
                            statusBg = '#56ca0029' // สีพื้นหลัง Waiting Approve
                            statusTextColor = '#56ca00' // สีตัวอักษร Waiting Approve
                            statusBorderColor = '#56ca0094'
                            actionButtons = (
                              <button
                                type='button'
                                className='up-viewHQ'
                                onClick={() => {
                                  const url = joinUrl(FILE_BASE_URL, filePath)
                                  if (!url) return
                                  window.open(url, '_blank', 'noopener,noreferrer')
                                }}
                                disabled={!canView}
                                title='View file'
                                style={{ cursor: canView ? 'pointer' : 'not-allowed' }}
                              >
                                <i className='ri-eye-line' />
                                View
                              </button>
                            )
                          } else if (stProject === 4) {
                            // ถ้า PJ Reject -> แสดงข้อความว่า Reject Document
                            actionContent = (
                              <span
                                style={{
                                  color: '#f9b007',
                                  fontWeight: '600',
                                  padding: '6px 15px',
                                  background: '#fff3de',
                                  border: '1px solid #ffd48e',
                                  borderRadius: '30px',
                                  fontSize: '13px'
                                }}
                              >
                                Waiting re-upload document
                              </span>
                            )
                            statusLabel = 'Reject Document'
                            statusBg = '#ffebee' // สีพื้นหลัง Reject Document
                            statusTextColor = '#f64538' // สีตัวอักษร Reject Document
                            statusBorderColor = '#f645387a'
                          } else if (stProject === 5) {
                            // ถ้า PJ Reject -> แสดงข้อความว่า Reject Document
                            actionContent = (
                              <span
                                style={{
                                  color: '#f9b007',
                                  fontWeight: '600',
                                  padding: '6px 15px',
                                  background: '#fff3de',
                                  border: '1px solid #ffd48e',
                                  borderRadius: '30px',
                                  fontSize: '13px'
                                }}
                              >
                                Waiting Leader Approve
                              </span>
                            )
                            statusLabel = 'Reject Document'
                            statusBg = '#ffebee' // สีพื้นหลัง Reject Document
                            statusTextColor = '#f64538' // สีตัวอักษร Reject Document
                            statusBorderColor = '#f645387a'
                          }

                          return (
                            <tr key={r.key} className='job-row'>
                              <td style={{ textAlign: 'center' }}>
                                <span style={{ fontWeight: 700, color: '#515151' }}>{r.apqp_no ?? idx + 1}</span>
                              </td>

                              <td>
                                <div className='job-name'>
                                  <div className='job-name-title' title={r.item_name || ''}>
                                    {String(r.item_name || '').length > 40
                                      ? String(r.item_name).slice(0, 40) + '…'
                                      : r.item_name || '-'}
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
                                    background: statusBg,
                                    color: statusTextColor,
                                    borderColor: statusBorderColor,
                                    fontWeight: '700'
                                  }}
                                >
                                  {statusLabel}
                                </span>
                              </td>
                              <td style={{ textAlign: 'left' }}>
                                <div className='up-meta'>
                                  <div className='up-actions'>{actionContent || actionButtons}</div>
                                </div>
                              </td>
                            </tr>
                          )
                        })}

                        {apqpFilteredByTab.length === 0 && (
                          <tr>
                            <td colSpan={7}>
                              <Box className='job-empty'>
                                {/* <i className='ri-file-list-3-line' /> */}
                                <div className='job-empty-title'>No data</div>
                                <div className='job-empty-sub'>ไม่มีข้อมูลใน Phase นี้</div>
                              </Box>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Modal>
    </>
  )
}

export default FormManageProject
