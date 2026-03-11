'use client'

import React, { useEffect, useMemo, useState } from 'react'

const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/dashboard/MasterPlanSummary'
const formatMonthYear = d => {
  if (!d) return '-'
  const date = new Date(d)
  const month = date.toLocaleString('en-US', { month: 'short' })
  const yy = String(date.getFullYear()).slice(-2)
  return `${month}-${yy}`
}
const safeText = v => (v == null ? '' : String(v))

const normStatus = v => {
  const s = String(v ?? '')
    .trim()
    .toLowerCase()

  if (!s) return ''
  if (s === 'done') return 'Done'
  if (s === 'inprogress' || s === 'in progress' || s === 'in-process' || s === 'in process') return 'In Process'
  if (s === 'delay') return 'Delay'
  if (s === 'reject' || s === 'rejected') return 'Reject'
  return String(v)
}

const isDone = status =>
  String(status || '')
    .trim()
    .toLowerCase() === 'done'

const isReject = status => {
  const s = String(status || '')
    .trim()
    .toLowerCase()
  return s === 'delay' || s === 'reject' || s === 'rejected'
}

const formatSop = iso => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return safeText(iso)
  const month = d.toLocaleString('en-US', { month: 'short' })
  const yy = String(d.getFullYear()).slice(-2)
  return `${month}-${yy}`
}

const parseDate = value => {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

const addDays = (date, days) => {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

const addMonths = (date, months) => {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return d
}

const monthStart = d => new Date(d.getFullYear(), d.getMonth(), 1)
const monthEnd = d => new Date(d.getFullYear(), d.getMonth() + 1, 0)

const sameMonth = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()

const startOfWeekMonday = d => {
  const x = new Date(d)
  const day = x.getDay()
  const diff = day === 0 ? -6 : 1 - day
  x.setDate(x.getDate() + diff)
  x.setHours(0, 0, 0, 0)
  return x
}

const endOfWeekMonday = d => addDays(startOfWeekMonday(d), 6)

const clampDate = (d, min, max) => {
  if (d < min) return min
  if (d > max) return max
  return d
}

const daysBetween = (a, b) => {
  const A = new Date(a.getFullYear(), a.getMonth(), a.getDate())
  const B = new Date(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((B - A) / (1000 * 60 * 60 * 24))
}

const diffMonthsInclusive = (a, b) => (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + 1

const formatShortDate = d => {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('en-GB')
}

const formatDayMonth = d => {
  if (!d) return '-'
  const date = new Date(d)
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = date.toLocaleString('en-US', { month: 'short' })
  return `${dd} ${mm}`
}

const getISOWeek = date => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7)
}

// ---------- phase config ----------
const TASK_DEFS = [
  {
    key: 'kickOff',
    label: 'Kick Off',
    statusField: 'kick_off',
    startField: 'kick_off_start_date',
    endField: 'kick_off_end_date',
    color: '#f6c28b'
  },
  {
    key: 'supplierKickOff',
    label: 'Supplier Kick Off',
    statusField: 'supplier_kick_off',
    startField: 'supplier_kick_off_start_date',
    endField: 'supplier_kick_off_end_date',
    color: '#c9e8a8'
  },
  {
    key: 'moldAndMcToolingReview',
    label: 'Mold & MC Tooling Review',
    statusField: 'mold_and_mc_tooling_review',
    startField: 'mold_and_mc_tooling_review_start_date',
    endField: 'mold_and_mc_tooling_review_end_date',
    color: '#d9c2f0'
  },
  {
    key: 'moldPo',
    label: 'Mold PO',
    statusField: 'mold_po',
    startField: 'mold_po_start_date',
    endField: 'mold_po_end_date',
    color: '#f4b6e5'
  },
  {
    key: 'toolingPo',
    label: 'Tooling PO',
    statusField: 'tooling_po',
    startField: 'tooling_po_start_date',
    endField: 'tooling_po_end_date',
    color: '#f7d7a8'
  },
  {
    key: 'otsOffToolsSample',
    label: 'OTS',
    statusField: 'ots_off_tools_sample',
    startField: 'ots_off_tools_sample_start_date',
    endField: 'ots_off_tools_sample_end_date',
    color: '#b7e3a1'
  },
  {
    key: 'initialPpk',
    label: 'Initial PPK',
    statusField: 'initial_ppk',
    startField: 'initial_ppk_start_date',
    endField: 'initial_ppk_end_date',
    color: '#ffe599'
  },
  {
    key: 'opsOffProcessSample',
    label: 'OPS',
    statusField: 'ops_off_process_sample',
    startField: 'ops_off_process_sample_start_date',
    endField: 'ops_off_process_sample_end_date',
    color: '#9fd5f0'
  },
  {
    key: 'resultPpkPass',
    label: 'Run@Rate',
    statusField: 'result_ppk_pass',
    startField: 'result_ppk_pass_start_date',
    endField: 'result_ppk_pass_end_date',
    color: '#8fd3ff'
  },
  {
    key: 'preRaR',
    label: 'Pre R@R',
    statusField: 'pre_ra_r',
    startField: 'pre_r_a_r_start_date',
    endField: 'pre_r_a_r_end_date',
    color: '#ffd59e'
  },
  {
    key: 'raR',
    label: 'R@R',
    statusField: 'r_a_r',
    startField: 'r_a_r_start_date',
    endField: 'r_a_r_end_date',
    color: '#ffca85'
  },
  {
    key: 'internalAuditIatfSafety',
    label: 'Internal Audit',
    statusField: 'internal_audit_iatf_safety',
    startField: 'internal_audit_iatf_safety_start_date',
    endField: 'internal_audit_iatf_safety_end_date',
    color: '#f8cbad'
  },
  {
    key: 'tbkkPpapSubmitt',
    label: 'TBKK PPAP Submit',
    statusField: 'tbkk_ppap_submitt',
    startField: 'tbkk_ppap_submitt_start_date',
    endField: 'tbkk_ppap_submitt_end_date',
    color: '#c6e0b4'
  },
  {
    key: 'customerAuditPpap',
    label: 'Cust Audit PPAP',
    statusField: 'customer_audit_ppap',
    startField: 'customer_audit_ppap_start_date',
    endField: 'customer_audit_ppap_end_date',
    color: '#f9cb9c'
  },
  {
    key: 'customerPpapApproved',
    label: 'Customer PPAP Approved',
    statusField: 'customer_ppap_approved',
    startField: 'customer_ppap_approved_start_date',
    endField: 'customer_ppap_approved_end_date',
    color: '#b6d7a8'
  },
  {
    key: 'assessmentProjectSignOff',
    label: 'Sign Off',
    statusField: 'assessment_project_sign_off',
    startField: 'assessment_project_sign_off_start_date',
    endField: 'assessment_project_sign_off_end_date',
    color: '#d9ead3'
  },
  {
    key: 'ppPreProduct',
    label: 'PP',
    statusField: 'pp_pre_product',
    startField: 'pp_pre_product_start_date',
    endField: 'pp_pre_product_end_date',
    color: '#b4e7ce'
  },
  {
    key: 'tbkkSopStartOfProduction',
    label: 'SOP',
    statusField: 'tbkk_sop_start_of_production',
    startField: 'tbkk_sop_start_of_production_start_date',
    endField: 'tbkk_sop_start_of_production_end_date',
    color: '#92d050'
  },
  {
    key: 'initialControl3Month',
    label: 'Initial Control 3 Month',
    statusField: 'initial_control_3_month',
    startField: 'initial_control_3_month_start_date',
    endField: 'initial_control_3_month_end_date',
    color: '#d0e0e3'
  }
]

// ---------- mapping ----------
const mapApiToRow = item => {
  const projectCode = item.ip_project_code || item.project_code || item.ip_code || `IP-${item.ip_id}`

  return {
    id: item.ip_id ?? projectCode,
    raw: item,
    code: safeText(projectCode),
    customer: safeText(item.ip_customer_name),
    model: safeText(item.ip_model),
    partName: safeText(item.ip_part_name),
    sop: formatSop(item.ip_sop_date),
    sopDate: item.ip_sop_date || null,

    kickOff: normStatus(item.kick_off),
    supplierKickOff: normStatus(item.supplier_kick_off),
    moldAndMcToolingReview: normStatus(item.mold_and_mc_tooling_review),
    moldPo: normStatus(item.mold_po),
    toolingPo: normStatus(item.tooling_po),
    otsOffToolsSample: normStatus(item.ots_off_tools_sample),
    initialPpk: normStatus(item.initial_ppk),
    opsOffProcessSample: normStatus(item.ops_off_process_sample),
    resultPpkPass: normStatus(item.result_ppk_pass),
    preRaR: normStatus(item.pre_ra_r),
    raR: normStatus(item.r_a_r),
    internalAuditIatfSafety: normStatus(item.internal_audit_iatf_safety),
    tbkkPpapSubmitt: normStatus(item.tbkk_ppap_submitt),
    customerAuditPpap: normStatus(item.customer_audit_ppap),
    customerPpapApproved: normStatus(item.customer_ppap_approved),
    assessmentProjectSignOff: normStatus(item.assessment_project_sign_off),
    ppPreProduct: normStatus(item.pp_pre_product),
    tbkkSopStartOfProduction: normStatus(item.tbkk_sop_start_of_production),
    initialControl3Month: normStatus(item.initial_control_3_month)
  }
}
const sortRows = (rows, orderBy, order) => {
  if (!orderBy) return rows
  const dir = order === 'desc' ? -1 : 1

  return [...rows].sort((a, b) => {
    const av = safeText(a[orderBy]).toLowerCase()
    const bv = safeText(b[orderBy]).toLowerCase()
    if (av < bv) return -1 * dir
    if (av > bv) return 1 * dir
    return 0
  })
}
// ---------- gantt helpers ----------
const getTaskSegments = row => {
  const raw = row?.raw || {}

  return TASK_DEFS.map(def => {
    const statusRaw = raw?.[def.statusField]
    const start = parseDate(raw?.[def.startField])
    const end = parseDate(raw?.[def.endField])

    if (!statusRaw || !start || !end) return null

    return {
      key: def.key,
      label: def.label,
      start,
      end,
      color: def.color,
      status: normStatus(statusRaw)
    }
  })
    .filter(Boolean)
    .sort((a, b) => a.start - b.start || a.end - b.end)
}
const buildTimelineRange = rows => {
  const allDates = []

  rows.forEach(r => {
    const segs = getTaskSegments(r)
    segs.forEach(s => {
      allDates.push(s.start, s.end)
    })

    const sop = parseDate(r.sopDate)
    if (sop) allDates.push(sop)
  })

  let minDate
  let maxDate

  if (allDates.length) {
    minDate = new Date(Math.min(...allDates.map(d => d.getTime())))
    maxDate = new Date(Math.max(...allDates.map(d => d.getTime())))
  } else {
    const today = new Date()
    minDate = new Date(today.getFullYear(), today.getMonth(), 1)
    maxDate = addMonths(minDate, 2)
  }

  minDate = monthStart(minDate)
  maxDate = monthEnd(maxDate)

  const minMonthsToShow = 6
  const naturalMonths = diffMonthsInclusive(minDate, maxDate)

  if (naturalMonths < minMonthsToShow) {
    maxDate = monthEnd(addMonths(minDate, minMonthsToShow - 1))
  }

  return { minDate, maxDate }
}

const buildMonths = (timelineStart, timelineEnd, dayWidth) => {
  const months = []
  let cursor = new Date(timelineStart.getFullYear(), timelineStart.getMonth(), 1)

  while (cursor <= timelineEnd) {
    const start = monthStart(cursor)
    const end = monthEnd(cursor)
    const clampedStart = clampDate(start, timelineStart, timelineEnd)
    const clampedEnd = clampDate(end, timelineStart, timelineEnd)
    const dayCount = daysBetween(clampedStart, clampedEnd) + 1
    months.push({
      year: start.getFullYear(),
      month: start.getMonth(),
      label: formatMonthYear(start),
      start: clampedStart,
      end: clampedEnd,
      left: daysBetween(timelineStart, clampedStart) * dayWidth,
      width: dayCount * dayWidth
    })

    cursor = addMonths(cursor, 1)
  }

  return months
}

const buildYearBuckets = months => {
  const buckets = []

  months.forEach(m => {
    const last = buckets[buckets.length - 1]
    if (!last || last.year !== m.year) {
      buckets.push({
        year: m.year,
        left: m.left,
        width: m.width
      })
    } else {
      last.width += m.width
    }
  })

  return buckets
}

const buildWeeks = (timelineStart, timelineEnd, dayWidth) => {
  const weeks = []
  let cursor = startOfWeekMonday(timelineStart)

  while (cursor <= timelineEnd) {
    const weekStart = cursor
    const weekEnd = endOfWeekMonday(cursor)

    const start = clampDate(weekStart, timelineStart, timelineEnd)
    const end = clampDate(weekEnd, timelineStart, timelineEnd)

    if (start <= end) {
      const dayCount = daysBetween(start, end) + 1

      weeks.push({
        label: String(start.getDate()),
        start,
        end,
        left: daysBetween(timelineStart, start) * dayWidth,
        width: dayCount * dayWidth
      })
    }

    cursor = addDays(cursor, 7)
  }

  return weeks
}

const getBarStyle = (segment, timelineStart, dayWidth) => {
  const dayCount = daysBetween(segment.start, segment.end) + 1
  const left = daysBetween(timelineStart, segment.start) * dayWidth
  const width = Math.max(dayCount * dayWidth, 26)

  return { left, width }
}

const assignLanes = segments => {
  return {
    items: (segments || []).map((seg, idx) => ({
      ...seg,
      lane: 0,
      zIndex: idx + 1
    })),
    laneCount: 1
  }
}

function CustomGantt({ rows }) {
  const LEFT_W = 170
  const DAY_W = 4.5
  const HEADER_H1 = 32
  const HEADER_H2 = 32
  const HEADER_H3 = 30
  const LANE_H = 34
  const ROW_PAD_Y = 15

  const [tooltip, setTooltip] = useState({
    visible: false,
    x: 0,
    y: 0,
    data: null
  })

  const { minDate: timelineStart, maxDate: timelineEnd } = useMemo(() => buildTimelineRange(rows), [rows])

  const totalDays = useMemo(
    () => Math.max(daysBetween(timelineStart, timelineEnd) + 1, 1),
    [timelineStart, timelineEnd]
  )
  const timelineWidth = totalDays * DAY_W

  const months = useMemo(() => buildMonths(timelineStart, timelineEnd, DAY_W), [timelineStart, timelineEnd])
  const yearBuckets = useMemo(() => buildYearBuckets(months), [months])
  const weeks = useMemo(() => buildWeeks(timelineStart, timelineEnd, DAY_W), [timelineStart, timelineEnd])

  const today = useMemo(() => new Date(), [])
  const todayLeft = Math.max(0, Math.min(daysBetween(timelineStart, today) * DAY_W, timelineWidth))

  const formatTipDate = date => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('en-GB')
  }

  const getDurationDays = (start, end) => {
    if (!start || !end) return 0
    return daysBetween(start, end) + 1
  }

  return (
    <div
      className='modern-scrollbar'
      style={{
        overflow: 'auto',
        border: '1px solid #d7deea',
        background: 'linear-gradient(180deg, #ffffff 0%, #fbfcff 100%)',
        position: 'relative',
        borderRadius: 0,
        boxShadow: '0 10px 24px rgba(15, 23, 42, 0.08)'
      }}
    >
      <div style={{ minWidth: LEFT_W + timelineWidth }}>
        {/* Header */}
        <div style={{ display: 'flex', position: 'sticky', top: 0, zIndex: 5 }}>
          <div
            style={{
              width: LEFT_W,
              minWidth: LEFT_W,
              height: HEADER_H1 + HEADER_H2 + HEADER_H3,
              borderRight: '1px solid #d7deea',
              borderBottom: '1px solid #d7deea',
              display: 'flex',
              flexWrap: 'nowrap',
              alignItems: 'center',
              justifyContent: 'center',
              paddingLeft: 0,
              fontWeight: 800,
              fontSize: 15,
              color: '#374151',
              background: 'linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%)',
              position: 'sticky',
              left: 0,
              zIndex: 6
            }}
          >
            Model
          </div>

          <div>
            {/* Year row */}
            <div style={{ display: 'flex' }}>
              {yearBuckets.map(y => (
                <div
                  key={y.year}
                  style={{
                    width: y.width,
                    minWidth: y.width,
                    height: HEADER_H1,
                    borderBottom: '1px solid #d7deea',
                    borderRight: '1px solid #d7deea',
                    background: 'linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%)',
                    fontWeight: 900,
                    fontSize: 15,
                    color: '#4b5563',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    letterSpacing: 0.3
                  }}
                >
                  {y.year}
                </div>
              ))}
            </div>

            {/* Month row */}
            <div style={{ display: 'flex' }}>
              {months.map((m, idx) => {
                const isCurrentMonth = sameMonth(new Date(m.year, m.month, 1), today)

                return (
                  <div
                    key={`${m.year}-${m.month}-${idx}`}
                    style={{
                      width: m.width,
                      minWidth: m.width,
                      height: HEADER_H2,
                      borderBottom: '1px solid #d7deea',
                      borderRight: '1px solid #e5eaf2',
                      background: isCurrentMonth ? 'linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%)' : '#fafbfd',
                      fontSize: 13,
                      fontWeight: isCurrentMonth ? 800 : 700,
                      color: isCurrentMonth ? '#1d4ed8' : '#6b7280',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    {m.label}
                  </div>
                )
              })}
            </div>

            {/* Week / Date row */}
            <div style={{ display: 'flex' }}>
              {weeks.map((w, idx) => (
                <div
                  key={`week-${idx}`}
                  style={{
                    width: w.width,
                    minWidth: w.width,
                    height: HEADER_H3,
                    borderBottom: '1px solid #d7deea',
                    borderRight: '1px solid #eef2f7',
                    background: '#f8fafc',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: '#5b6472'
                    }}
                  >
                    {w.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Rows */}
        {rows.map(r => {
          const segments = getTaskSegments(r)
          const { items, laneCount } = assignLanes(segments)
          const rowHeight = Math.max(laneCount, 1) * LANE_H + ROW_PAD_Y * 2

          return (
            <div key={r.id} style={{ display: 'flex' }}>
              <div
                style={{
                  width: LEFT_W,
                  minWidth: LEFT_W,
                  height: rowHeight,
                  borderRight: '1px solid #d7deea',
                  borderBottom: '1px solid #e8edf5',
                  background: 'linear-gradient(180deg, #ffffff 0%, #f9fbfe 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'column',
                  padding: '25px 5px',
                  position: 'sticky',
                  left: 0,
                  zIndex: 3
                }}
                title={`${r.model} | ${r.code}`}
              >
                <div style={{ fontSize: 15, fontWeight: 800, color: '#4b5563', lineHeight: 0, marginTop: '10px' }}>
                  {r.model || '-'}
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', marginTop: 10 }}>{r.code}</div>
              </div>

              <div
                style={{
                  position: 'relative',
                  width: timelineWidth,
                  minWidth: timelineWidth,
                  height: rowHeight,
                  borderBottom: '1px solid #e8edf5',
                  background: `
                    repeating-linear-gradient(
                      to right,
                      #ffffff 0px,
                      #ffffff ${7 * DAY_W - 1}px,
                      #eef2f7 ${7 * DAY_W}px
                    )
                  `
                }}
              >
                {/* Today line */}
                {todayLeft >= 0 && todayLeft <= timelineWidth && (
                  <>
                    {/* <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: todayLeft,
                        width: 2,
                        height: rowHeight,
                        background: 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)',
                        zIndex: 2,
                        boxShadow: '0 0 0 1px rgba(255,255,255,0.65)'
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: 6,
                        left: todayLeft - 18,
                        minWidth: 36,
                        height: 18,
                        padding: '0 6px',
                        borderRadius: 999,
                        background: '#ef4444',
                        color: '#fff',
                        fontSize: 10,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 3,
                        boxShadow: '0 4px 10px rgba(239,68,68,0.25)'
                      }}
                    >
                      Today
                    </div> */}
                  </>
                )}

                {items.map(seg => {
                  const box = getBarStyle(seg, timelineStart, DAY_W)

                  return (
                    <div
                      key={`${r.id}-${seg.key}`}
                      onMouseEnter={e => {
                        setTooltip({
                          visible: true,
                          x: e.clientX,
                          y: e.clientY,
                          data: {
                            model: r.model,
                            code: r.code,
                            label: seg.label,
                            status: seg.status,
                            start: seg.start,
                            end: seg.end,
                            duration: getDurationDays(seg.start, seg.end),
                            color: seg.color
                          }
                        })
                      }}
                      onMouseMove={e => {
                        setTooltip(prev => ({
                          ...prev,
                          visible: true,
                          x: e.clientX,
                          y: e.clientY
                        }))
                      }}
                      onMouseLeave={() => {
                        setTooltip({
                          visible: false,
                          x: 0,
                          y: 0,
                          data: null
                        })
                      }}
                      style={{
                        position: 'absolute',
                        top: ROW_PAD_Y,
                        left: box.left,
                        width: box.width,
                        height: 30,
                        borderRadius: 8,
                        background: seg.color,
                        color: '#1f2937',
                        fontSize: 11,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        padding: '0 8px',
                        border: '1px solid rgba(0,0,0,0.06)',
                        boxSizing: 'border-box',
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(15,23,42,0.08)',
                        zIndex: seg.zIndex || 1,
                        opacity: 0.96
                      }}
                    >
                      {seg.label}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* Tooltip */}
      {tooltip.visible && tooltip.data && (
        <div
          style={{
            position: 'fixed',
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translateY(-110%)',
            background: 'rgba(15, 23, 42, 0.96)',
            color: '#fff',
            padding: '12px 14px',
            borderRadius: 14,
            minWidth: 230,
            maxWidth: 300,
            boxShadow: '0 14px 30px rgba(0,0,0,0.25)',
            fontSize: 12,
            lineHeight: 1.5,
            zIndex: 99999,
            pointerEvents: 'none',
            border: '1px solid rgba(255,255,255,0.08)',
            backdropFilter: 'blur(8px)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: 999,
                background: tooltip.data.color,
                display: 'inline-block',
                flex: '0 0 auto'
              }}
            />
            <div style={{ fontWeight: 900, fontSize: 13 }}>{tooltip.data.label}</div>
          </div>

          <div>
            <strong>Model:</strong> {tooltip.data.model || '-'}
          </div>
          <div>
            <strong>Project:</strong> {tooltip.data.code || '-'}
          </div>
          <div>
            <strong>Status:</strong> {tooltip.data.status || '-'}
          </div>
          <div>
            <strong>Start:</strong> {formatTipDate(tooltip.data.start)}
          </div>
          <div>
            <strong>End:</strong> {formatTipDate(tooltip.data.end)}
          </div>
          <div>
            <strong>Duration:</strong> {tooltip.data.duration} day(s)
          </div>
        </div>
      )}
    </div>
  )
}

export default function Dashboard1() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const [selectedModel, setSelectedModel] = useState('ALL')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [orderBy, setOrderBy] = useState('')
  const [order, setOrder] = useState('asc')

  const W_CODE = 100
  const W_MODEL = 80
  const W_PART = 200
  const W_SOP = 100
  const W_CUST = 150

  const L0 = 0
  const L1 = W_CODE
  const L2 = W_CODE + W_MODEL
  const L3 = W_CODE + W_MODEL + W_PART
  const L4 = W_CODE + W_MODEL + W_PART + W_SOP
  const FREEZE_W = W_CODE + W_MODEL + W_PART + W_SOP + W_CUST

  const tableStyle = {
    width: 'max-content',
    minWidth: '100%',
    tableLayout: 'fixed',
    borderCollapse: 'separate',
    borderSpacing: '1px 1px'
  }

  const thtdStyle = {
    padding: '12px 16px',
    textAlign: 'center',
    fontSize: 13,
    fontWeight: 600,
    whiteSpace: 'nowrap',
    border: '0px solid #ddd',
    borderRadius: 0
  }

  const headPrimaryStyle = {
    ...thtdStyle,
    background: '#4f6d7a',
    color: '#ffffff',
    fontWeight: 800,
    cursor: 'pointer',
    userSelect: 'none'
  }

  const headPhaseStyle = {
    ...thtdStyle,
    background: '#373737ff',
    color: '#ffffff',
    fontWeight: 800,
    cursor: 'pointer',
    userSelect: 'none'
  }

  const statusDoneStyle = {
    ...thtdStyle,
    color: '#3d8f3d',
    backgroundColor: '#c5e1a5',
    fontWeight: 800
  }

  const statusInProcessStyle = {
    ...thtdStyle,
    color: '#ffb54a',
    backgroundColor: '#ffecb3',
    fontWeight: 800
  }

  const statusRejectStyle = {
    ...thtdStyle,
    color: '#e21818',
    backgroundColor: '#ff040445',
    fontWeight: 800
  }

  const stickyHeader = left => ({
    position: 'sticky',
    left,
    zIndex: 60,
    background: '#4f6d7a',
    backgroundClip: 'padding-box'
  })

  const stickyHeaderLast = left => ({
    ...stickyHeader(left),
    boxShadow: '10px 0 14px rgba(0,0,0,0.12)'
  })

  const stickyCell = left => ({
    position: 'sticky',
    left,
    zIndex: 40,
    background: '#ffffff',
    backgroundClip: 'padding-box'
  })

  const stickyCellLast = left => ({
    ...stickyCell(left),
    boxShadow: '0px 15px 5px 0px rgba(0,0,0,0.10)'
  })

  const controlWrapStyle = {
    display: 'flex',
    gap: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 18px 6px 18px',
    flexWrap: 'wrap'
  }

  const selectStyle = {
    height: 40,
    padding: '0 12px',
    borderRadius: 12,
    border: '1px solid rgba(15, 23, 42, 0.15)',
    outline: 'none',
    fontWeight: 800,
    minWidth: 220
  }

  const pagerBtnStyle = disabled => ({
    height: 36,
    padding: '0 14px',
    borderRadius: 12,
    border: '1px solid rgba(15, 23, 42, 0.15)',
    background: disabled ? 'rgba(15, 23, 42, 0.06)' : '#fff',
    cursor: disabled ? 'not-allowed' : 'pointer',
    fontWeight: 900
  })

  const phaseColumns = [
    { key: 'kickOff', label: 'Kick off' },
    { key: 'supplierKickOff', label: 'Supplier Kick off' },
    { key: 'moldAndMcToolingReview', label: 'Mold & MC Tooling Review' },
    { key: 'moldPo', label: 'Mold PO' },
    { key: 'toolingPo', label: 'Tooling PO' },
    { key: 'otsOffToolsSample', label: 'OTS off tools sample' },
    { key: 'initialPpk', label: 'Initial PPK' },
    { key: 'opsOffProcessSample', label: 'OPS off process sample' },
    { key: 'resultPpkPass', label: 'Result PPK pass' },
    { key: 'preRaR', label: 'Pre R@R' },
    { key: 'raR', label: 'R@R' },
    { key: 'internalAuditIatfSafety', label: 'Internal audit IATF safety' },
    { key: 'tbkkPpapSubmitt', label: 'TBKK PPAP submitt' },
    { key: 'customerAuditPpap', label: 'Customer audit PPAP' },
    { key: 'customerPpapApproved', label: 'Customer PPAP approved' },
    { key: 'assessmentProjectSignOff', label: 'Assessment project sign off' },
    { key: 'ppPreProduct', label: 'PP pre product' },
    { key: 'tbkkSopStartOfProduction', label: 'TBKK SOP start of production' },
    { key: 'initialControl3Month', label: 'Initial control 3 month' }
  ]

  useEffect(() => {
    const ac = new AbortController()

    const fetchData = async () => {
      try {
        setLoading(true)
        setErrorMsg('')

        const res = await fetch(API_URL, { signal: ac.signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)

        const data = await res.json()
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []

        const mapped = list.map(mapApiToRow)
        setRows(mapped)
        setSelectedModel('ALL')
        setPage(0)
      } catch (err) {
        if (err?.name === 'AbortError') return
        setErrorMsg(err?.message || 'Fetch failed')
        setRows([])
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    return () => ac.abort()
  }, [])

  const modelOptions = useMemo(() => {
    const set = new Set()
    rows.forEach(r => {
      const m = safeText(r.model).trim()
      if (m) set.add(m)
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [rows])

  const filteredRows = useMemo(() => {
    if (selectedModel === 'ALL') return rows
    return rows.filter(r => safeText(r.model) === selectedModel)
  }, [rows, selectedModel])

  const sortedRows = useMemo(() => sortRows(filteredRows, orderBy, order), [filteredRows, orderBy, order])

  const total = sortedRows.length
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage))
  const pageSafe = Math.min(page, totalPages - 1)

  const pagedRows = useMemo(() => {
    const start = pageSafe * rowsPerPage
    return sortedRows.slice(start, start + rowsPerPage)
  }, [sortedRows, pageSafe, rowsPerPage])

  const toggleSort = key => {
    setPage(0)
    setOrderBy(prev => {
      if (prev !== key) {
        setOrder('asc')
        return key
      }
      setOrder(o => (o === 'asc' ? 'desc' : 'asc'))
      return key
    })
  }

  const sortMark = key => {
    if (orderBy !== key) return ''
    return order === 'asc' ? ' ▲' : ' ▼'
  }

  const renderStatusCell = (value, key) => {
    const v = safeText(value)

    if (!v) {
      return (
        <td key={key} style={{ ...thtdStyle, background: '#fff' }}>
          -
        </td>
      )
    }

    const lv = v.toLowerCase()
    const style = isReject(lv) ? statusRejectStyle : isDone(lv) ? statusDoneStyle : statusInProcessStyle

    return (
      <td key={key} style={style}>
        {v}
      </td>
    )
  }

  return (
    <>
      <div
        style={{
          width: '100%',
          borderRadius: 14,
          overflow: 'hidden',
          boxShadow: '0 10px 22px rgba(0,0,0,0.08)',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          marginTop: 10,
          marginBottom: 12,
          background: '#fff'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '14px 18px',
            background: 'linear-gradient(270deg, #414858, #1c2533)',
            boxShadow: '0 10px 22px rgba(0,0,0,0.08)',
            border: '1px solid rgba(255,255,255,0.08)'
          }}
        >
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 12,
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.18)',
              boxShadow: '0 6px 14px rgba(0,0,0,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <i className='ri-database-fill' style={{ fontSize: 24, color: '#ffffff' }} />
          </div>

          <div style={{ lineHeight: 1.15 }}>
            <div style={{ fontSize: 18, fontWeight: 900, color: '#ffffff', letterSpacing: 0.2 }}>
              Project Management Progress
            </div>
            <div style={{ marginTop: 4, fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,1)' }}>
              แสดงความคืบหน้าของโครงการในแต่ละขั้นตอน เพื่อการติดตามและบริหารงานอย่างมีประสิทธิภาพ
            </div>
          </div>
        </div>

        <div style={controlWrapStyle}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <select
                value={selectedModel}
                onChange={e => {
                  setSelectedModel(e.target.value)
                  setPage(0)
                }}
                style={{
                  ...selectStyle,
                  appearance: 'none',
                  WebkitAppearance: 'none',
                  MozAppearance: 'none',
                  paddingRight: 46
                }}
              >
                <option value='ALL'>All Models (ทั้งหมด)</option>
                {modelOptions.map(m => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <span
                style={{
                  position: 'absolute',
                  right: 15,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width='18' height='18' viewBox='0 0 24 24' fill='none'>
                  <path d='M6 9L12 15L18 9' stroke='rgba(15,23,42,0.75)' strokeWidth='2.2' strokeLinecap='round' />
                </svg>
              </span>
            </div>

            <div style={{ fontSize: 13, fontWeight: 900, color: 'rgba(15,23,42,0.72)' }}>
              {loading ? 'Loading… (กำลังโหลด)' : `Total: ${total} (ทั้งหมด)`}
              {errorMsg ? ` | Error: ${errorMsg}` : ''}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              value={rowsPerPage}
              onChange={e => {
                setRowsPerPage(Number(e.target.value))
                setPage(0)
              }}
              style={{
                ...selectStyle,
                minWidth: 120,
                height: 36,

                paddingRight: 36, // เพิ่มช่องให้ arrow
                appearance: 'none',
                WebkitAppearance: 'none',
                MozAppearance: 'none',

                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' fill='black' viewBox='0 0 16 16'%3E%3Cpath d='M1.5 5l6 6 6-6' stroke='black' stroke-width='2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E\")",

                backgroundRepeat: 'no-repeat',

                /* 👇 ขยับ arrow เข้ามาซ้าย */
                backgroundPosition: 'calc(100% - 14px) center',

                backgroundSize: '12px'
              }}
            >
              <option value={5}>5 rows</option>
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
            </select>

            <button
              style={pagerBtnStyle(pageSafe <= 0)}
              disabled={pageSafe <= 0}
              onClick={() => setPage(p => Math.max(0, p - 1))}
            >
              Prev
            </button>

            <div style={{ fontSize: 13, fontWeight: 900, color: 'rgba(15,23,42,0.75)' }}>
              Page {pageSafe + 1} / {totalPages}
            </div>

            <button
              style={pagerBtnStyle(pageSafe >= totalPages - 1)}
              disabled={pageSafe >= totalPages - 1}
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            >
              Next
            </button>
          </div>
        </div>

        <style jsx>{`
          .modern-scrollbar::-webkit-scrollbar {
            height: 15px;
            width: 15px;
          }
          .modern-scrollbar::-webkit-scrollbar-track {
            background: rgba(15, 23, 42, 0.08);
            border-radius: 10px;
          }
          .modern-scrollbar::-webkit-scrollbar-thumb {
            background: linear-gradient(90deg, #1c3669d9, rgba(79, 109, 122, 0.75));
            border-radius: 10px;
            border: 1px solid rgba(255, 255, 255, 0.65);
          }
          .modern-scrollbar::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(90deg, #1c3669d9, rgba(79, 109, 122, 0.95));
          }
          .modern-scrollbar {
            scrollbar-color: #1c3669d9 rgba(15, 23, 42, 0.1);
          }
        `}</style>
        {/* Custom Gantt */}
        <div className='modern-scrollbar' style={{ padding: '10px 0px 00px' }}>
          <CustomGantt className='modern-scrollbar' rows={sortedRows} />
        </div>

        {/* Table */}
        <div className='modern-scrollbar' style={{ padding: '0px 0px 0px', overflowX: 'auto', position: 'relative' }}>
          <div
            aria-hidden
            style={{
              position: 'sticky',
              left: 0,
              top: 0,
              width: FREEZE_W + 40,
              height: '100%',
              pointerEvents: 'none',
              zIndex: 10,
              background:
                'linear-gradient(90deg, rgba(255,255,255,1) 0%, rgba(255,255,255,1) 92%, rgba(255,255,255,0) 100%)'
            }}
          />

          <table style={tableStyle}>
            <colgroup>
              <col style={{ width: W_CODE }} />
              <col style={{ width: W_MODEL }} />
              <col style={{ width: W_PART }} />
              <col style={{ width: W_SOP }} />
              <col style={{ width: W_CUST }} />
              {phaseColumns.map(c => (
                <col key={c.key} style={{ width: 220 }} />
              ))}
            </colgroup>

            <thead>
              <tr>
                <th
                  style={{ ...headPrimaryStyle, ...stickyHeader(L0), width: W_CODE }}
                  onClick={() => toggleSort('code')}
                >
                  Project Code{sortMark('code')}
                </th>
                <th
                  style={{ ...headPrimaryStyle, ...stickyHeader(L1), width: W_MODEL }}
                  onClick={() => toggleSort('model')}
                >
                  Model{sortMark('model')}
                </th>
                <th
                  style={{ ...headPrimaryStyle, ...stickyHeader(L2), width: W_PART }}
                  onClick={() => toggleSort('partName')}
                >
                  Part Name{sortMark('partName')}
                </th>
                <th
                  style={{ ...headPrimaryStyle, ...stickyHeader(L3), width: W_SOP }}
                  onClick={() => toggleSort('sop')}
                >
                  Cust SOP{sortMark('sop')}
                </th>
                <th
                  style={{ ...headPrimaryStyle, ...stickyHeaderLast(L4), width: W_CUST }}
                  onClick={() => toggleSort('customer')}
                >
                  Customer{sortMark('customer')}
                </th>

                {phaseColumns.map(c => (
                  <th key={c.key} style={headPhaseStyle} onClick={() => toggleSort(c.key)}>
                    {c.label}
                    {sortMark(c.key)}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {!loading && pagedRows.length === 0 ? (
                <tr>
                  <td style={{ ...thtdStyle, padding: 18, fontWeight: 900 }} colSpan={5 + phaseColumns.length}>
                    No data (ไม่พบข้อมูล)
                  </td>
                </tr>
              ) : (
                pagedRows.map(r => (
                  <tr key={r.id}>
                    <td style={{ ...thtdStyle, ...stickyCell(L0), width: W_CODE }}>{r.code}</td>
                    <td style={{ ...thtdStyle, ...stickyCell(L1), width: W_MODEL }}>{r.model}</td>
                    <td style={{ ...thtdStyle, ...stickyCell(L2), width: W_PART }}>{r.partName}</td>
                    <td style={{ ...thtdStyle, ...stickyCell(L3), width: W_SOP }}>{r.sop}</td>
                    <td style={{ ...thtdStyle, ...stickyCellLast(L4), width: W_CUST }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '6px 16px',
                          borderRadius: 8,
                          border: '1px solid #e9d5ff',
                          background: '#faf5ff',
                          color: '#7e23cf',
                          fontWeight: 800,
                          fontSize: 13,
                          letterSpacing: 0.5,
                          lineHeight: 1
                        }}
                      >
                        {r.customer}
                      </span>
                    </td>

                    {phaseColumns.map(c => renderStatusCell(r[c.key], c.key))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
