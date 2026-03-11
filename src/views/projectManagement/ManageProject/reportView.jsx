'use client'

import React, { useMemo, useEffect, useState } from 'react'

import dayjs from 'dayjs'

import 'dayjs/locale/en'
import { useSearchParams, usePathname } from 'next/navigation'

// ---------- helpers ----------
const fmtDMY = d => (d ? dayjs(d).format('DD-MMM-YY') : '')
const clamp = (n, a, b) => Math.max(a, Math.min(b, n))

function normStatus(v) {
  const s = String(v ?? '')
    .trim()
    .toLowerCase()

  if (s.includes('done') || s.includes('finish') || s.includes('complete')) return 'done'
  if (s.includes('delay')) return 'delay'
  if (s.includes('waiting')) return 'waiting'
  if (s.includes('reject')) return 'reject'
  if (s.includes('progress') || s.includes('process') || s.includes('in progress') || s.includes('inprocess'))
    return 'inprogress'

  return 'other'
}

function getWeekStarts(start, end) {
  let s = dayjs(start).startOf('week').add(1, 'day') // Monday-ish
  const e = dayjs(end).endOf('day')

  const weeks = []

  while (s.isBefore(e) || s.isSame(e, 'day')) {
    weeks.push(s)
    s = s.add(7, 'day')
  }

  return weeks
}

function monthBuckets(weeks) {
  const buckets = []
  let cur = null

  weeks.forEach(w => {
    const key = w.format('MMM-YY')

    if (!cur || cur.key !== key) {
      cur = { key, label: key, count: 1 }
      buckets.push(cur)
    } else {
      cur.count += 1
    }
  })

  return buckets
}

function statusColor(status) {
  const s = String(status || '')
    .trim()
    .toLowerCase()

  if (s === 'done') return { bg: '#44b34aff', fg: '#fff', pd: '6px 29px' }
  if (s === 'delay') return { bg: '#f2ff00ff', fg: '#ff0000ff', pd: '6px 28px' }
  if (s === 'in progress' || s === 'inprogress') return { bg: '#ff9d00ff', fg: '#ffffff' }

  return { bg: '#ff9d00ff', fg: '#fff', pd: '6px 22px' }
}

function barColor(status) {
  const s = String(status || '')
    .trim()
    .toLowerCase()

  if (s === 'done') return 'linear-gradient(45deg, rgba(29, 196, 64, 0.76), rgb(95 206 118))'
  if (s === 'delay') return '#f50000b5'
  if (s === 'in progress' || s === 'inprogress')
    return 'linear-gradient(45deg, rgba(255, 154, 2, 0.73), rgb(245 157 11 / 86%))'

  return '#0c193ebd'
}

function normalizeRangeDate(start, end) {
  const s = dayjs(start)
  const e = dayjs(end)

  if (!s.isValid() || !e.isValid()) return { start: s, end: e }
  if (e.isBefore(s)) return { start: e, end: s }

  return { start: s, end: e }
}

function calcPhaseSummary(tasks) {
  const total = tasks.length || 1
  const c = { done: 0, inprogress: 0, delay: 0, waiting: 0, reject: 0, other: 0 }

  tasks.forEach(t => {
    const k = normStatus(t.status)

    c[k] = (c[k] ?? 0) + 1
  })
  const pct = k => Math.round((c[k] / total) * 100)

  return {
    done: pct('done'),
    inprogress: pct('inprogress'),
    delay: pct('delay'),
    waiting: pct('waiting'),
    reject: pct('reject')
  }
}

function normalizeStatusLabel(status) {
  const s = String(status || '')
    .toLowerCase()
    .trim()
  if (s === 'inprogress' || s === 'in_progress' || s === 'in progress') return 'In Progress'
  if (s === 'done' || s === 'complete' || s === 'finished') return 'Done'
  if (s === 'delay' || s === 'delayed') return 'Delay'
  if (s === 'waiting') return 'Waiting'
  if (s === 'reject' || s === 'rejected') return 'Reject'
  return status
}
// ---------- APIs ----------
const CUSTOMER_EVT_GANTT_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/CustomerEventGanttChart'
const INTERNAL_EVT_GANTT_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/InternalEventGanttChart'
const INFO_GANTT_API = 'http://192.168.161.79:5010/apiTrackingSystem/manageProject/GetinfoGanttchart'

// ---------- demo fallback ----------
function buildDemoRows() {
  return [
    { group: 'Customer EVT Event', name: 'K-KEN#1', start: '2025-03-14', end: '2025-05-25', status: 'Done' },
    { group: 'Customer EVT Event', name: 'K-KEN#2-1', start: '2025-06-18', end: '2025-08-14', status: 'In Progress' },
    { group: 'Customer EVT Event', name: 'K-KEN#2-2', start: '2025-08-06', end: '2025-10-16', status: 'In Progress' },
    { group: 'Customer EVT Event', name: 'K-KEN#2-3', start: '2025-10-15', end: '2025-12-21', status: 'In Progress' },
    { group: 'Customer EVT Event', name: '1PP', start: '2025-01-12', end: '2026-01-15', status: 'In Progress' },
    { group: 'Customer EVT Event', name: '2PP', start: '2026-01-17', end: '2026-02-26', status: 'In Progress' },

    { group: 'TBKK Event', name: 'Kick Off', start: '2025-01-15', end: '2025-01-13', status: 'Done' },
    { group: 'TBKK Event', name: 'Supplier Kick Off', start: '2025-02-01', end: '2025-03-20', status: 'Done' },
    { group: 'TBKK Event', name: 'Mold & WC Tooling Review', start: '2025-02-01', end: '2025-03-31', status: 'Done' },
    { group: 'TBKK Event', name: 'Mold PO', start: '2025-02-01', end: '2025-04-30', status: 'Done' },
    { group: 'TBKK Event', name: 'Tooling PO', start: '2025-02-01', end: '2025-04-30', status: 'Done' },
    { group: 'TBKK Event', name: 'OTS : On Tools Sample', start: '2025-07-01', end: '2025-09-19', status: 'Delay' },
    {
      group: 'TBKK Event',
      name: 'OPS : Off Process Sample',
      start: '2025-10-01',
      end: '2025-10-30',
      status: 'In Progress'
    },
    { group: 'TBKK Event', name: 'Result Ppk Pass', start: '2025-10-14', end: '2025-11-30', status: 'In Progress' },
    { group: 'TBKK Event', name: 'Pre-R@R', start: '2025-01-15', end: '2026-01-18', status: 'In Progress' },
    { group: 'TBKK Event', name: 'R@R', start: '2026-02-01', end: '2026-03-15', status: 'In Progress' }
  ]
}

function buildDemoPhasesRaw() {
  return []
}

export default function ReportView() {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  // ✅ เก็บ ipId ลง state ก่อน แล้วค่อยซ่อน query
  const [ipId, setIpId] = useState('')

  const [meta, setMeta] = useState({
    projectCode: '',
    projectModel: '',
    partNo: '',
    partName: ''
  })

  useEffect(() => {
    // 1) อ่าน ip_id จาก URL (ครั้งแรก)
    const qIp = searchParams.get('ip_id') || ''

    if (qIp) setIpId(qIp)

    // 2) อ่าน meta จาก window.name (ที่ส่งมาจาก window.open)
    try {
      const rawName = typeof window !== 'undefined' ? window.name : ''

      if (rawName) {
        const parsed = JSON.parse(rawName)

        if (parsed?.__type === 'reportViewMeta' && parsed?.meta) {
          const m = parsed.meta

          setMeta({
            projectCode: m.projectCode ?? '',
            projectModel: m.projectModel ?? '',
            partNo: m.partNo ?? '',
            partName: m.partName ?? ''
          })
        }
      }
    } catch (e) {
      console.error('Cannot read meta from window.name', e)
    }

    // 3) เคลียร์ window.name กันค้างค่า
    try {
      if (typeof window !== 'undefined') window.name = ''
    } catch {}

    // 4) ✅ เคลียร์ URL (ซ่อน ?ip_id=...)
    //    (ipId ถูกเก็บใน state แล้ว ใช้ทำ API ต่อได้)
    try {
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', pathname)
      }
    } catch {}
  }, []) // ✅ ทำครั้งเดียวตอน mount

  // ✅ rows from 2 APIs (Customer + Internal)
  const [rows, setRows] = useState([])

  useEffect(() => {
    if (!ipId) return
    const ac = new AbortController()

    const safeJson = async res => {
      const text = await res.text()

      try {
        return JSON.parse(text)
      } catch {
        return []
      }
    }

    ;(async () => {
      try {
        const urlCustomer = `${CUSTOMER_EVT_GANTT_API}?ip_id=${encodeURIComponent(ipId)}`
        const urlInternal = `${INTERNAL_EVT_GANTT_API}?ip_id=${encodeURIComponent(ipId)}`

        const [resCustomer, resInternal] = await Promise.all([
          fetch(urlCustomer, { method: 'GET', signal: ac.signal }),
          fetch(urlInternal, { method: 'GET', signal: ac.signal })
        ])
        const customerRaw = resCustomer.ok ? await safeJson(resCustomer) : []
        const internalRaw = resInternal.ok ? await safeJson(resInternal) : []
        const customerList = Array.isArray(customerRaw) ? customerRaw : []
        const internalList = Array.isArray(internalRaw) ? internalRaw : []
        const customerRows = customerList.filter(Boolean).map(it => ({
          group: 'Customer EVT Event',
          name: it?.name ?? it?.event_name ?? '-',
          start: it?.start ?? it?.start_date ?? null,
          end: it?.end ?? it?.end_date ?? null,
          status: normalizeStatusLabel(it?.status ?? '')
        }))
        const internalRows = internalList.filter(Boolean).map(it => ({
          group: 'TBKK Event',
          su_id: it?.ip_created_by ?? '',
          name: it?.name ?? it?.event_name ?? '-',
          start: it?.start ?? it?.start_date ?? null,
          end: it?.end ?? it?.end_date ?? null,
          status: normalizeStatusLabel(it?.status ?? ''),
          fullname: `${it?.su_firstname ?? ''} ${it?.su_lastname ?? ''}` // รวมชื่อและนามสกุล
        }))
        // console.log(internalRows)
        const merged = [...customerRows, ...internalRows]
        setRows(merged.length ? merged : buildDemoRows())
      } catch (err) {
        if (err?.name !== 'AbortError') {
          console.error(err)
          setRows(buildDemoRows())
        }
      }
    })()
    return () => ac.abort()
  }, [ipId])

  // ✅ phases from API (GetinfoGanttchart)
  const [phases, setPhases] = useState([])

  useEffect(() => {
    if (!ipId) return
    const ac = new AbortController()

    const safeJson = async res => {
      const text = await res.text()

      try {
        return JSON.parse(text)
      } catch {
        return []
      }
    }

    const pad2 = n => String(n).padStart(2, '0')

    ;(async () => {
      try {
        const url = `${INFO_GANTT_API}?ip_id=${encodeURIComponent(ipId)}`
        const res = await fetch(url, { method: 'GET', signal: ac.signal })

        if (!res.ok) throw new Error(`GetinfoGanttchart HTTP ${res.status}`)

        const data = await safeJson(res)
        const list = Array.isArray(data) ? data : []

        const map = new Map()

        list.forEach(it => {
          const order = Number(it?.mpp_order)
          if (!order || Number.isNaN(order)) return
          if (!map.has(order)) map.set(order, [])
          map.get(order).push(it)
        })

        const built = Array.from(map.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([order, items]) => {
            const mppName = items?.[0]?.mpp_name ?? `Phase ${order}`

            // ตัวแปรใช้สำหรับนับ wbs ใน Phase 6
            let wbsCounter = 1

            return {
              phaseKey: `P${order}`,
              phaseTitle: mppName,
              modelLabel: order === 6 ? 'Customer PPAP Status' : `Phase judgment Phase ${order}`,
              tasks: items.map((x, idx) => {
                // ถ้าเป็น Phase 6 ให้เริ่มนับ wbs ใหม่
                const wbs = order === 6 ? `1.${wbsCounter++}` : `${order}.${pad2(idx + 1)}` // สำหรับ Phase 6 เริ่มที่ 1.1, 1.2, 1.3...

                return {
                  name: `${wbs} ${x?.iai_name ?? '-'}`,
                  dept: x?.sd_dept_aname ?? '',
                  pic: x?.su_firstname ?? '',
                  start: x?.ipid_start_date ?? null,
                  end: x?.ipid_end_date ?? null,
                  status: normalizeStatusLabel(x?.ipid_status)
                }
              })
            }
          })

        setPhases(built)
      } catch (err) {
        if (err?.name !== 'AbortError') {
          console.error(err)
          setPhases(buildDemoPhasesRaw())
        }
      }
    })()

    return () => ac.abort()
  }, [ipId])

  const range = useMemo(() => {
    let min = null
    let max = null

    rows.forEach(r => {
      const s = dayjs(r.start)
      const e = dayjs(r.end)

      if (s.isValid()) min = !min || s.isBefore(min) ? s : min
      if (e.isValid()) max = !max || e.isAfter(max) ? e : max
    })

    phases.forEach(p => {
      p.tasks.forEach(t => {
        const { start, end } = normalizeRangeDate(t.start, t.end)

        if (start.isValid()) min = !min || start.isBefore(min) ? start : min
        if (end.isValid()) max = !max || end.isAfter(max) ? end : max
      })
    })

    const start = (min || dayjs().startOf('month')).startOf('month')
    const end = (max || dayjs().add(6, 'month')).endOf('month')

    return { start, end }
  }, [rows, phases])

  const weeks = useMemo(() => getWeekStarts(range.start, range.end), [range])
  const months = useMemo(() => monthBuckets(weeks), [weeks])
  const grouped = useMemo(() => {
    const map = new Map()
    rows.forEach(r => {
      const key = r.group || 'Other'
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(r)
    })
    return Array.from(map.entries()).map(([k, v]) => ({ group: k, items: v }))
  }, [rows])
  // ===== layout constants =====
  const LEFT_STACK_W = 960
  const MASTER_ROW_H = 32.2
  const COL_W = 22
  const HEADER_H = 58
  const GROUP_H = 36
  const PHASE_H = 36
  const MODEL_H = 36

  const todayInfo = useMemo(() => {
    const today = dayjs()
    const idx = weeks.findIndex(w => (today.isSame(w, 'day') || today.isAfter(w)) && today.isBefore(w.add(7, 'day')))

    if (idx < 0) return null

    return { leftPx: idx * COL_W + COL_W / 2 }
  }, [weeks])

  const progressRows = useMemo(() => {
    const pct3 = tasks => {
      const total = tasks.length || 1
      let done = 0
      let inprocess = 0
      let delay = 0

      tasks.forEach(t => {
        const s = String(t.status || '')
          .toLowerCase()
          .trim()

        if (s.includes('done')) done += 1
        else if (s.includes('delay')) delay += 1
        else if (s.includes('in progress') || s.includes('inprocess') || s.includes('progress')) inprocess += 1
        else inprocess += 1
      })

      const toPct = n => Math.round((n / total) * 100)

      return { done: toPct(done), inprocess: toPct(inprocess), delay: toPct(delay) }
    }

    // เปลี่ยน P0 เป็น P6 และอัพเดทลำดับ
    const order = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']

    const labelMap = {
      P1: 'Phase 1 Planing&Define Program',
      P2: 'Phase 2 Product Design & Development Verification',
      P3: 'Phase 3 Process Design & Development Verification For SOP condition',
      P4: 'Phase 4 Product and Process Validation',
      P5: 'Phase 5 Feedback, Assessment, and Corrective Action',
      P6: 'Customer PPAP Status' // เปลี่ยนชื่อ label สำหรับ P6
    }

    const map = new Map(
      phases.map(p => {
        // console.log('Phase Key:', p.phaseKey) // ตรวจสอบ phaseKey
        return [p.phaseKey, p]
      })
    )

    // กรองเฉพาะเฟสที่มีใน map (P6, P1, P2, P3, P4, P5)
    return order
      .filter(k => map.has(k)) // กรองเฉพาะ key ที่มีใน phases
      .map(k => {
        const p = map.get(k)
        const sum = pct3(p.tasks)
        // console.log('PHASE', k, p.phaseTitle, sum)
        return { key: k, label: labelMap[k] || p.phaseTitle, ...sum }
      })
  }, [phases])

  const cssText = useMemo(() => {
    if (!mounted) return ''
    return `
      :root{
        --topbar-grad: linear-gradient(89deg, #3c4eaf 0%, #3188e2 100%);
        --topbar-text: #ffffff;
        --border-strong: #101010;
        --border-soft: #d7dce6;
        --left-bg: #f6f7fb;
        --head-bg: #e9ecf7;
        --model-bg: #1f2aff;
      }

      .apqp-wrap{
        background:#fff;
        border:4px solid #000000;
        border-radius:10px;
        overflow:hidden;
        box-shadow:0px 0px 7px 1px #000000;
      }

      .apqp-topbar{
        background: var(--topbar-grad);
        border-bottom: 4px solid rgba(0, 0, 0, 0.86);
        padding: 12px 16px;
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:16px;
      }

      .apqp-title{
        color: #deff00;
        font-weight: 900;
        font-size: 30px;
        letter-spacing: .2px;
        white-space: nowrap;
      }

      .issue-by { display:flex; align-items:center; gap:10px; color:#fff; font-weight:900; font-size:16px; }
      .issue-user { display:flex; align-items:center; gap:8px; }
      .avatar-wrap{ position:relative; width:55px; height:55px; border-radius:50%; padding:2px; background:rgba(255,255,255,.35); box-shadow:0 4px 8px rgba(0,0,0,.15); }
      .avatar-img{ width:100%; height:100%; border-radius:50%; object-fit:cover; background:#fff; border:1.5px solid #fff; }
      .avatar-online{ position:absolute; bottom:0px; right:5px; width:15px; height:15px; background:#4cd137; border:1.5px solid #fff; border-radius:50%; }

      .main-grid{ display:grid; grid-template-columns: ${LEFT_STACK_W}px 1fr; }

      .left-stack{ border-right:4px solid var(--border-strong); background: var(--left-bg); }

      .left-head-master{
        height:60px; background:var(--head-bg);
        border-bottom:4px solid var(--border-strong);
        display:grid; grid-template-columns: 1fr 110px 110px 90px;
        font-weight:900; font-size:18px; align-items:center; color:#262626;
      }
      .left-head-master > div{ padding:8px 10px; border-right:1px solid #979dabff; }
      .left-head-master > div:last-child{ border-right:none; }

      .group-row{
        height:${GROUP_H}px; background:#244468; color:#fff;
        font-weight:900; font-size:16px; padding:0 10px;
        display:flex; align-items:center;
      }

      .task-row-master{
        display:grid; grid-template-columns: 1fr 110px 110px 90px;
        border-bottom:1px solid #d9deea; background:#fff;
      }
      .task-row-master:nth-child(even){ background:#fbfcff; }

      .cell{
        padding:6px 10px; font-size:12px; font-weight: 800;display:flex; align-items:center;
        border-right:1px solid #eef1f7; min-height:${MASTER_ROW_H}px;
      }
      .cell:last-child{ border-right:none; }

      .plan-divider{ border-top:4px solid var(--border-strong); }

      .left-head-plan{
        height:62px; background:var(--head-bg);
        border-bottom:4px solid var(--border-strong);
        display:grid; grid-template-columns: 1fr 90px 150px 110px 110px 90px;
        font-weight:900; font-size:18px; align-items:center; color:#262626;
      }
      .left-head-plan > div{ padding:8px 10px; border-right:1px solid #979dabff; text-align:center; }
      .left-head-plan > div:first-child{ text-align:left; }
      .left-head-plan > div:last-child{ border-right:none; }

      .phase-row{
        height:${PHASE_H}px; background:#545454f2; color:#fff;
        font-weight:900; font-size:16px; padding:0 10px; display:flex; align-items:center;
      }

      .task-row-plan{
        display:grid; grid-template-columns: 1fr 90px 150px 110px 110px 90px;
        border-bottom:1px solid #d9deea; background:#fff;
      }
      .task-row-plan:nth-child(even){ background:#fbfcff; }

      .desc{ font-size:14px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#000; }

      .model-row{
        height:${MODEL_H}px; background:var(--model-bg); color:#fff;
        font-weight:900; padding:0 10px; display:flex; align-items:center; gap:12px; border-bottom:2px solid #000;
      }
      .model-right{ margin-left: auto;
    display: flex;
    align-items: center;
    gap: 0px;
    font-size: 14px;
    width: 100%;
    margin-right: -35.2%; }
      .pill{ display:inline-block; min-width:55px; text-align:right; padding:7px 3px 7px 1px; border-radius:0px; background:rgba(255,255,255,.18); font-weight:900; }

      .right-one{ overflow:auto; background:#fff; }
      .gantt{ min-width: ${weeks.length * COL_W + 80}px; }

      .g-head{ position:sticky; top:0; z-index:8; background:#fff; border-bottom:2px solid var(--border-strong); }

      .month-row{
        height:${HEADER_H - 26}px; display:flex; align-items:stretch;
        color:#242424; background:#eaecf7; border-bottom:1px solid #cfd6e6;
        font-weight:800; font-size:15px;
      }
      .month-cell{ display:flex; align-items:center; justify-content:center; border-right:1px solid #cfd6e6; user-select:none; }

      .week-row{
        display:flex; height:26px; color:#616161; background:#f7f8fd;
        border-bottom:2px solid var(--border-strong); font-weight:700; font-size:12px;
      }
      .week-cell{ width:${COL_W}px; border-right:1px solid #e2e6f1; display:flex; align-items:center; justify-content:center; user-select:none; }

      .grid-bg{ position:absolute; inset:0; display:flex; }
      .grid-col{ width:${COL_W}px; border-right:1px solid #edf0f7; }

      .g-row{ position:relative; height:33.25px; border-bottom:1px solid #d9deea; background:#fff; }
      .g-row:nth-child(even){ background:#fbfcff; }

      .g-spacer-group{ position:relative; height:${GROUP_H}px; background:#e6e6e6; }

      .g-subhead{     margin-top: -2px;position:relative; background:#fff; border-top:4px solid var(--border-strong); border-bottom:4px solid var(--border-strong); }
      .g-subhead .month-row{ border-bottom:1px solid #cfd6e6; }
      .g-subhead .week-row{ border-bottom:0px solid transparent; }

      .g-spacer-phase{ position:relative; height:${PHASE_H + 1}px; background:#e6e6e6; }
      .g-spacer-model{ position:relative; height:${MODEL_H}px; background:#fff; }

      .bar{
        position:absolute; top:5px;
        height:${MASTER_ROW_H - 10}px;
        border-radius:6px; display:flex; align-items:center; padding:0 8px;
          font-size: 13px;font-family: 'poppins', sans-serif;
        font-weight: 700; color:#000;
        white-space:nowrap; overflow:visible; text-overflow:clip;
        box-shadow:0 8px 14px rgba(0,0,0,.10);
      }

      .today-marker{ position:absolute; top:0; bottom:0; width:0; z-index:9999; pointer-events:none; }
      .today-marker .today-line{ position:absolute; top:0; bottom:0; left:-3px; width:6px; background:#ff0000bd; opacity:.95; }
      .today-marker .today-badge{
        position:absolute; top:3px; left:0; transform:translateX(-50%);
        background:#ff0000; color:#fff; font-weight:900; font-size:13px;
        padding:5px 25px; border-radius:999px; box-shadow:0 8px 16px rgba(0,0,0,.12);
        z-index:999999999;
      }

      .progress-wrap{
        padding:7px 15px 15px 15px;
        background:#505050;
        border:4px solid #000;
        margin-top:15px;
        border-radius:10px;
        box-shadow:0px 0px 6px 1px #000000;
      }
      .progress-title{ font-weight:900; font-size:24px; color:#deff04; margin:6px 0 10px; }
      .progress-table{ width:100%; border:2px solid #0b0b0b; border-collapse:collapse; font-weight:900; }
      .progress-table th, .progress-table td{ border:2px solid #0b0b0b; padding:8px 13px; font-weight:900; font-size:15px; line-height:1.1; }
      .progress-table thead th.left{ background: var(--topbar-grad); color:#fff; text-align:left; }
      .progress-table thead th.done{ background:#2e9f48; color:#fff; text-align:center; width:150px; }
      .progress-table thead th.inp{ background:#ff9d00; color:#fff; text-align:center; width:150px; }
      .progress-table thead th.delay{ background:#ffef3a; color:#ff0000; text-align:center; width:150px; }
      .progress-table tbody td.label{ background:#d9d9d9; color:#000; text-align:left; }
      .progress-table tbody td.done{ background:#2e9f48; color:#fff; text-align:center; }
      .progress-table tbody td.inp{ background:#ff9d00; color:#fff; text-align:center; }
      .progress-table tbody td.delay{ background:#ffef3a; color:#ff0000; text-align:center; }
    `
  }, [mounted, LEFT_STACK_W, GROUP_H, MASTER_ROW_H, PHASE_H, MODEL_H, weeks.length, COL_W, HEADER_H])

  const padEmp = v => String(v ?? '').padStart(5, '0')

  const issueBy = useMemo(() => {
    // ดึงเฉพาะ TBKK Event ที่มี su_id
    const internalOnly = rows.filter(r => r?.group === 'TBKK Event' && r?.su_id)

    if (!internalOnly.length) return null

    // ✅ เอาแค่ 1 array/1 รายการ: ตัวแรกที่มี fullname (ถ้าไม่มี fullname ก็เอาตัวแรก)
    const first = internalOnly.find(r => String(r?.fullname || '').trim().length > 0) || internalOnly[0]

    const suId = padEmp(first?.su_id)
    const fullName = String(first?.fullname || '').trim()

    return {
      su_id: suId,
      fullname: fullName || '-', // fallback
      photoUrl: suId ? `https://intranet.tbkk.co.th/employee_photos/${suId}.jpg` : ''
    }
  }, [rows])
  return (
    <div
      style={{
        zoom: 1.1,
        transform: 'scale(0.8)',
        transformOrigin: 'top left',
        width: '125%',
        padding: 14
      }}
    >
      {!mounted ? null : (
        <>
          <style>{cssText}</style>

          <div className='apqp-wrap'>
            {/* ===== TOPBAR ===== */}
            <div className='apqp-topbar'>
              <div>
                <div className='apqp-title'>APQP Master Schedule Model ( Report View )</div>
                <div style={{ marginTop: -5, fontSize: 18, fontWeight: 900, color: '#ffffffff' }}>
                  <span> Project Code ▹ </span>
                  <span style={pillStyle}>{meta.projectCode || '-'}</span> <span> | Model ▹ </span>
                  <span style={pillStyle}>{meta.projectModel || '-'}</span> <span> | Part No. ▹ </span>
                  <span style={pillStyle}>{meta.partNo || '-'}</span> <span> | Part Name ▹ </span>
                  <span style={pillStyle}>{meta.partName || '-'}</span>
                </div>
              </div>

              <div className='issue-by'>
                <span className='issue-label'>Issue by:</span>
                <div className='issue-user'>
                  <div className='avatar-wrap'>
                    <img
                      className='avatar-img'
                      src={issueBy?.photoUrl || 'https://via.placeholder.com/55'}
                      alt={issueBy?.fullname || 'Unknown'}
                    />
                    <span className='avatar-online' />
                  </div>

                  <div className='issue-text'>
                    <div className='issue-name'>{issueBy?.fullname || '-'}</div>
                    <div className='issue-code'>({issueBy?.su_id || '-'})</div>
                  </div>
                </div>
              </div>
            </div>

            {/* ===== MAIN GRID ===== */}
            <div className='main-grid'>
              {/* LEFT */}
              <div className='left-stack'>
                <div className='left-head-master'>
                  <div>Description</div>
                  <div style={{ textAlign: 'center' }}>Start</div>
                  <div style={{ textAlign: 'center' }}>End</div>
                  <div style={{ textAlign: 'center' }}>Status</div>
                </div>

                {grouped.map(g => (
                  <React.Fragment key={`L-master-${g.group}`}>
                    <div className='group-row'>{g.group}</div>
                    {g.items.map((r, idx) => {
                      const st = statusColor(r.status)

                      return (
                        <div className='task-row-master' key={`L-master-${g.group}-${idx}-${r.name}`}>
                          <div className='cell'>
                            <span className='name' style={{ fontSize: 13, fontWeight: 600, color: '#000' }}>
                              {r.name}
                            </span>
                          </div>
                          <div
                            className='cell'
                            style={{ justifyContent: 'center', fontSize: 13, fontWeight: 600, color: '#000' }}
                          >
                            {fmtDMY(r.start)}
                          </div>
                          <div
                            className='cell'
                            style={{ justifyContent: 'center', fontSize: 13, fontWeight: 600, color: '#000' }}
                          >
                            {fmtDMY(r.end)}
                          </div>
                          <div className='cell status-cell' style={{ background: st.bg, color: st.fg, padding: st.pd }}>
                            <div className='status-chip'>{normalizeStatusLabel(r.status)}</div>
                          </div>
                        </div>
                      )
                    })}
                  </React.Fragment>
                ))}

                <div className='plan-divider' />

                <div className='left-head-plan'>
                  <div>Description</div>
                  <div>Dept.</div>
                  <div>PIC</div>
                  <div>Start</div>
                  <div>End</div>
                  <div>Status</div>
                </div>

                {phases.map(phase => {
                  const sum = calcPhaseSummary(phase.tasks)

                  return (
                    <React.Fragment key={`L-plan-${phase.phaseKey}`}>
                      <div className='phase-row'>
                        {/* ตรวจสอบว่า phaseKey เป็น P6 หรือไม่ ถ้าใช่ให้แสดงเฉพาะ phaseTitle */}
                        {phase.phaseKey === 'P6' ? (
                          <span>{phase.phaseTitle}</span>
                        ) : (
                          <span>
                            Phase {phase.phaseKey?.replace('P', '')} {phase.phaseTitle}
                          </span>
                        )}
                      </div>

                      {phase.tasks.map((t, idx) => {
                        const st = statusColor(t.status)

                        return (
                          <div className='task-row-plan' key={`L-plan-${phase.phaseKey}-${idx}-${t.name}`}>
                            <div className='cell'>
                              <span className='desc'>{t.name}</span>
                            </div>
                            <div className='cell' style={{ justifyContent: 'center', fontWeight: 600, color: '#000' }}>
                              {t.dept} {/* แสดงข้อมูล Dept. */}
                            </div>
                            <div
                              className='cell'
                              style={{
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                color: '#000'
                              }}
                            >
                              {t.pic} {/* แสดงข้อมูล PIC */}
                            </div>
                            <div className='cell' style={{ justifyContent: 'center', fontWeight: 600, color: '#000' }}>
                              {fmtDMY(t.start)}
                            </div>
                            <div className='cell' style={{ justifyContent: 'center', fontWeight: 600, color: '#000' }}>
                              {fmtDMY(t.end)}
                            </div>
                            <div
                              className='cell status-cell'
                              style={{ background: st.bg, color: st.fg, padding: st.pd }}
                            >
                              <div className='status-chip'>{normalizeStatusLabel(t.status)}</div>
                            </div>
                          </div>
                        )
                      })}

                      <div className='model-row'>
                        {phase.modelLabel}
                        <div className='model-right'>
                          <span
                            style={{
                              fontSize: '14px',
                              background: '#1869bcfa',
                              padding: '0px 0px 0px 10px',
                              textAlign: 'left'
                            }}
                          >
                            Done{' '}
                            <span className='pill' style={{ background: '#43b34ac6' }}>
                              {sum.done}%
                            </span>
                          </span>
                          <span
                            style={{
                              fontSize: '14px',
                              background: '#1869bcfa',
                              padding: '0px 0px 0px 10px',
                              textAlign: 'left'
                            }}
                          >
                            Inprogress{' '}
                            <span className='pill' style={{ background: '#ff9e02cf' }}>
                              {sum.inprogress}%
                            </span>
                          </span>
                          <span
                            style={{
                              fontSize: '14px',
                              background: '#1869bcfa',
                              padding: '0px 0px 0px 10px',
                              textAlign: 'left'
                            }}
                          >
                            Delay{' '}
                            <span className='pill' style={{ background: '#fbff02ed', color: '#fd0707ff' }}>
                              {sum.delay}%
                            </span>
                          </span>
                          <span
                            style={{
                              fontSize: '14px',
                              background: '#1869bcfa',
                              padding: '0px 0px 0px 10px',
                              textAlign: 'left'
                            }}
                          >
                            Waiting PIC{' '}
                            <span className='pill' style={{ background: '#383838ff' }}>
                              {sum.waiting}%
                            </span>
                          </span>
                          <span
                            style={{
                              fontSize: '14px',
                              background: '#1869bcfa',
                              padding: '0px 0px 0px 10px',
                              textAlign: 'left'
                            }}
                          >
                            Reject{' '}
                            <span className='pill' style={{ background: '#0000007b' }}>
                              {sum.reject}%
                            </span>
                          </span>
                        </div>
                      </div>
                    </React.Fragment>
                  )
                })}
              </div>

              {/* RIGHT */}
              <div className='right-one'>
                <div className='gantt'>
                  <div className='g-head'>
                    <div className='month-row'>
                      {months.map(m => (
                        <div key={m.key} className='month-cell' style={{ width: m.count * COL_W }}>
                          {m.label}
                        </div>
                      ))}
                    </div>
                    <div className='week-row'>
                      {weeks.map((w, i) => (
                        <div key={i} className='week-cell'>
                          {w.format('D')}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ position: 'relative' }}>
                    {todayInfo && (
                      <div className='today-marker' style={{ left: todayInfo.leftPx }}>
                        <div className='today-badge'>Here</div>
                        <div className='today-line' />
                      </div>
                    )}
                    {grouped.map(g => (
                      <React.Fragment key={`R-master-${g.group}`}>
                        <div className='g-spacer-group' style={{ height: '36px', marginTop: '-0.5px' }}>
                          <div className='grid-bg'>
                            {weeks.map((_, i) => (
                              <div key={i} className='grid-col' />
                            ))}
                          </div>
                        </div>

                        {g.items.map((r, idx) => {
                          const start = dayjs(r.start)
                          const end = dayjs(r.end)

                          const startIdx = weeks.findIndex(w => start.isAfter(w) && start.isBefore(w.add(7, 'day')))
                          const endIdx = weeks.findIndex(w => end.isAfter(w) && end.isBefore(w.add(7, 'day')))

                          const sI = startIdx >= 0 ? startIdx : 0
                          const eI = endIdx >= 0 ? endIdx : weeks.length - 1

                          const left = clamp(sI, 0, weeks.length - 1) * COL_W + 2
                          const right = clamp(eI, 0, weeks.length - 1) * COL_W + COL_W - 2
                          const width = Math.max(10, right - left)

                          return (
                            <div className='g-row' key={`R-masterbar-${g.group}-${idx}-${r.name}`}>
                              <div className='grid-bg'>
                                {weeks.map((_, i) => (
                                  <div key={i} className='grid-col' />
                                ))}
                              </div>

                              <div
                                className='bar'
                                style={{ left, width, background: barColor(r.status) }}
                                title={`${r.name}\n${fmtDMY(r.start)} → ${fmtDMY(r.end)}\nStatus: ${normalizeStatusLabel(r.status)}`}
                              >
                                {r.name}
                              </div>
                            </div>
                          )
                        })}
                      </React.Fragment>
                    ))}

                    <div className='g-subhead'>
                      <div className='month-row'>
                        {months.map(m => (
                          <div key={`sub-${m.key}`} className='month-cell' style={{ width: m.count * COL_W }}>
                            {m.label}
                          </div>
                        ))}
                      </div>
                      <div className='week-row'>
                        {weeks.map((w, i) => (
                          <div key={`subw-${i}`} className='week-cell'>
                            {w.format('D')}
                          </div>
                        ))}
                      </div>
                    </div>

                    {phases.map(phase => (
                      <React.Fragment key={`R-plan-${phase.phaseKey}`}>
                        <div className='g-spacer-phase'>
                          <div className='grid-bg'>
                            {weeks.map((_, i) => (
                              <div key={i} className='grid-col' />
                            ))}
                          </div>
                        </div>

                        {phase.tasks.map((t, idx) => {
                          const { start, end } = normalizeRangeDate(t.start, t.end)

                          const startIdx = weeks.findIndex(
                            w => (start.isSame(w, 'day') || start.isAfter(w)) && start.isBefore(w.add(7, 'day'))
                          )

                          const endIdx = weeks.findIndex(
                            w => (end.isSame(w, 'day') || end.isAfter(w)) && end.isBefore(w.add(7, 'day'))
                          )

                          const sI = startIdx >= 0 ? startIdx : 0
                          const eI = endIdx >= 0 ? endIdx : weeks.length - 1

                          const left = clamp(sI, 0, weeks.length - 1) * COL_W + 2
                          const right = clamp(eI, 0, weeks.length - 1) * COL_W + COL_W - 2
                          const width = Math.max(10, right - left)

                          return (
                            <div className='g-row' key={`R-planbar-${phase.phaseKey}-${idx}-${t.name}`}>
                              <div className='grid-bg'>
                                {weeks.map((_, i) => (
                                  <div key={i} className='grid-col' />
                                ))}
                              </div>

                              <div
                                className='bar'
                                style={{ left, width, background: barColor(t.status) }}
                                title={`${t.name}\n${fmtDMY(t.start)} → ${fmtDMY(t.end)}\nDept: ${t.dept}\nPIC: ${t.pic}\nStatus: ${normalizeStatusLabel(t.status)}`}
                              >
                                {t.name}
                              </div>
                            </div>
                          )
                        })}

                        <div className='g-spacer-model'>
                          <div className='grid-bg'>
                            {weeks.map((_, i) => (
                              <div key={i} className='grid-col' />
                            ))}
                          </div>
                        </div>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className='progress-wrap'>
            <div className='progress-title'>APQP Progress</div>

            <table className='progress-table'>
              <thead>
                <tr>
                  <th className='left'>APQP Progress Status</th>
                  <th className='done'>Done</th>
                  <th className='inp'>In-Process</th>
                  <th className='delay'>Delay</th>
                </tr>
              </thead>

              <tbody>
                {progressRows.map(r => (
                  <tr key={r.key}>
                    <td className='label'>{r.label}</td>

                    <td className='done'>{r.done}%</td>
                    <td className='inp'>{r.inprocess}%</td>
                    <td className='delay'>{r.delay}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

const pillStyle = {
  marginTop: '8px',
  fontSize: '18px',
  fontWeight: '700',
  color: 'rgb(255, 255, 255)',
  background: '#1da1f140',
  border: '1px solid #31a9e29c',
  boxShadow: '2px 2px 7px 0px #00000012',
  padding: '5px 10px',
  borderRadius: '6px',
  display: 'inline-block'
}
