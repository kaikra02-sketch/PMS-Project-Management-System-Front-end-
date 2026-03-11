// MasterPlanMatrix.jsx
'use client'

import React, { useEffect, useMemo, useState } from 'react'

const API_URL = 'http://192.168.161.79:5010/apiTrackingSystem/dashboard/MasterPlanSummary'
const ALL = 'ALL'

// ✅ base keys (not milestone columns)
const BASE_KEYS = new Set(['ip_id', 'ip_customer_name', 'ip_model', 'ip_part_name', 'ip_sop_date'])

const LABEL_MAP = {
  kick_off: 'Kick Off',
  supplier_kick_off: 'Supplier Kick off',
  mold_and_mc_tooling_review: 'Mold & M/C Tooling',
  mold_po: 'Mold PO',
  tooling_po: 'Tooling PO',
  ots_off_tools_sample: 'OTS',
  initial_ppk: 'Initial PPK',
  ops_off_process_sample: 'OPS',
  result_ppk_pass: 'Result PPK Pass',
  pre_ra_r: 'Pre-R@R',
  r_a_r: 'R@R',
  internal_audit_iatf_safety: 'Internal Audit IATF Safety',
  tbkk_ppap_submitt: 'TBKK PPAP Submit',
  customer_audit_ppap: 'Customer Audit PPAP',
  customer_ppap_approved: 'Customer PPAP Approved',
  assessment_project_sign_off: 'Assessment (Project Sign-off)',
  pp_pre_product: 'PP : Pre Product',
  tbkk_sop_start_of_production: 'TBKK SOP : Start Of Production',
  initial_control_3_month: 'Initial Control 3 Month'
}
const titleCaseFromKey = key =>
  String(key)
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase())
const W_CUSTOMER = 150
const W_MODEL = 150
const W_PART = 250
const W_SOP = 140
const LEFT_0 = 0
const LEFT_1 = W_CUSTOMER
const LEFT_2 = W_CUSTOMER + W_MODEL
const LEFT_3 = W_CUSTOMER + W_MODEL + W_PART

const safeParseJson = text => {
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const formatSop = v => {
  if (!v) return '-'
  try {
    const d = new Date(v)
    if (Number.isNaN(d.getTime())) return String(v)
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const yy = String(d.getFullYear())
    return `${dd}/${mm}/${yy}`
  } catch {
    return String(v)
  }
}

// normalize status from API -> UI status (green/yellow/fail/"")
const normalizeStatus = raw => {
  const v = (raw ?? '').toString().trim().toLowerCase()
  if (!v) return ''

  if (['done', 'complete', 'completed', 'pass', 'passed', 'success', 'onplan', 'on_plan', 'green'].includes(v))
    return 'green'
  if (['inprogress', 'in_progress', 'progress', 'working', 'wip', 'pending', 'yellow'].includes(v)) return 'yellow'
  if (
    ['delay', 'delayed', 'overplan', 'over_plan', 'fail', 'failed', 'blocked', 'reject', 'rejected', 'red'].includes(v)
  )
    return 'fail'

  if (['green', 'yellow', 'fail'].includes(v)) return v
  return ''
}

// ✅ Slash cell ( / ) for gap cells only
const SlashMark = () => (
  <span className='inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white shadow-sm'>
    <svg viewBox='0 0 24 24' className='h-7 w-7'>
      <line x1='4' y1='20' x2='20' y2='4' stroke='#cbd5e1' strokeWidth='2.2' />
    </svg>
  </span>
)

const normalizeStageValue = v => {
  const s = String(v ?? '')
    .trim()
    .toLowerCase()

  // set states
  if (s === 'green' || s === 'g' || s === '1' || s === 'true' || s === 'done') return 'green'
  if (s === 'yellow' || s === 'y' || s === '2' || s === 'warning' || s === 'delay') return 'yellow'
  if (s === 'fail' || s === 'x' || s === '0' || s === 'false' || s === 'ng') return 'fail'

  return ''
}

const StatusCell = ({ status, showSlash = false }) => {
  const st = String(status ?? '')
    .trim()
    .toLowerCase() // ตอนนี้ควรเป็น green/yellow/fail หรือ ''

  if (!st) {
    return (
      <td className='px-3 py-5 text-center border-b border-r border-slate-200'>{showSlash ? <SlashMark /> : null}</td>
    )
  }

  if (st === 'fail') {
    return (
      <td className='px-3 py-5 text-center border-b border-r border-slate-200'>
        <span className='inline-flex items-center justify-center text-2xl font-extrabold text-red-500'>✕</span>
      </td>
    )
  }

  const colorMap = { green: 'bg-green-500', yellow: 'bg-yellow-400' }

  return (
    <td className='px-3 py-5 text-center border-b border-r border-slate-200'>
      <span
        className={[
          'inline-block h-9 w-9 rounded-full',
          colorMap[st] || 'bg-gray-200',
          'shadow-sm ring-2 ring-white'
        ].join(' ')}
      />
    </td>
  )
}

export default function MasterPlanMatrix() {
  const [selectedModel, setSelectedModel] = useState(ALL)
  const [rows, setRows] = useState([])
  const [dynColumns, setDynColumns] = useState([])
  const [loading, setLoading] = useState(true)
  const [errMsg, setErrMsg] = useState('')

  useEffect(() => {
    const ac = new AbortController()

    const fetchData = async () => {
      setLoading(true)
      setErrMsg('')

      try {
        const url = `${API_URL}?_ts=${Date.now()}`
        const res = await fetch(url, { signal: ac.signal, cache: 'no-store' })
        const text = await res.text()
        const json = safeParseJson(text)

        let list = []
        if (Array.isArray(json)) list = json
        else if (Array.isArray(json?.data)) list = json.data
        else if (Array.isArray(json?.data?.list)) list = json.data.list
        else list = []

        // build dynamic columns from API keys
        const keySet = new Set()
        list.forEach(item => {
          if (!item || typeof item !== 'object') return
          Object.keys(item).forEach(k => {
            if (!BASE_KEYS.has(k)) keySet.add(k)
          })
        })

        const preferredOrder = Object.keys(LABEL_MAP)
        const keys = Array.from(keySet)
        keys.sort((a, b) => {
          const ia = preferredOrder.indexOf(a)
          const ib = preferredOrder.indexOf(b)
          const pa = ia === -1 ? 9999 : ia
          const pb = ib === -1 ? 9999 : ib
          if (pa !== pb) return pa - pb
          return a.localeCompare(b)
        })

        const builtColumns = keys.map(k => ({ key: k, label: LABEL_MAP[k] || titleCaseFromKey(k) }))
        setDynColumns(builtColumns)

        const mapped = list.map((item, idx) => {
          const stages = {}
          builtColumns.forEach(c => {
            stages[c.key] = normalizeStatus(item?.[c.key])
          })

          return {
            id: String(item?.ip_id ?? idx),
            customer: item?.ip_customer_name ?? '',
            model: item?.ip_model ?? '',
            partName: item?.ip_part_name ?? '',
            sop: formatSop(item?.ip_sop_date),
            stages
          }
        })

        setRows(mapped)
        setSelectedModel(prev => prev || ALL)
      } catch (e) {
        if (e?.name !== 'AbortError') {
          setErrMsg(e?.message || 'Load data failed')
          setRows([])
          setDynColumns([])
        }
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
      const m = (r.model || '').trim()
      if (m) set.add(m)
    })
    return [ALL, ...Array.from(set)]
  }, [rows])

  useEffect(() => {
    if (!modelOptions.includes(selectedModel)) setSelectedModel(ALL)
  }, [modelOptions, selectedModel])

  const filteredRows = useMemo(() => {
    if (selectedModel === ALL) return rows
    return rows.filter(r => (r.model || '').trim() === selectedModel)
  }, [rows, selectedModel])

  const uniqueModelCount = useMemo(() => {
    const s = new Set()
    rows.forEach(r => {
      const m = (r.model || '').trim()
      if (m) s.add(m)
    })
    return s.size
  }, [rows])

  return (
    <div className='w-full'>
      {/* Header */}
      <div className='mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
        <div className='flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-slate-900 to-slate-700 px-5 py-4'>
          {/* LEFT */}
          <div className='flex items-center gap-4'>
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

            <div>
              <div className='text-lg font-extrabold text-white'>Project Management Master Plan Matrix</div>
              <div className='text-xs font-medium text-slate-200'>Milestone status by model & part</div>
            </div>
          </div>

          {/* RIGHT */}
          <div className='flex items-center gap-2'>
            <span className='text-xs font-semibold text-slate-200'>Model</span>

            <div className='relative'>
              <select
                value={selectedModel}
                onChange={e => setSelectedModel(e.target.value)}
                className='h-10 min-w-[240px] appearance-none rounded-xl border border-white/20 bg-white/10 px-3 pr-12 text-sm font-semibold text-white outline-none backdrop-blur focus:ring-2 focus:ring-white/40'
              >
                {modelOptions.map(m => (
                  <option key={m} value={m} className='text-slate-900'>
                    {m === ALL ? 'All Models' : m}
                  </option>
                ))}
              </select>
              <i className='ri-arrow-down-s-line pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-lg text-white/80' />
            </div>

            <div className='ml-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white'>
              Project - {filteredRows.length} / {rows.length} | Models: {uniqueModelCount} | Columns:{' '}
              {dynColumns.length}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className='flex flex-wrap items-center gap-4 px-5 py-3 text-xs font-semibold text-slate-700'>
          <div className='flex items-center gap-2'>
            <span className='h-3 w-3 rounded-full bg-green-500 ring-2 ring-white shadow-sm' />
            <span>Done ( On Plan )</span>
          </div>
          <div className='flex items-center gap-2'>
            <span className='h-3 w-3 rounded-full bg-yellow-400 ring-2 ring-white shadow-sm' />
            <span>In Progress ( กำลังดำเนินการ )</span>
          </div>
          <div className='flex items-center gap-2'>
            <span className='text-red-500 text-base font-extrabold'>✕</span>
            <span>Delay ( Over Plan )</span>
          </div>

          <div className='ml-auto flex items-center gap-2'>
            {loading && <span className='text-slate-500'>Loading…</span>}
            {!loading && errMsg && <span className='text-red-600'>Error: {errMsg}</span>}
          </div>
        </div>
      </div>
      <style jsx>{`
        /* ===== Modern Scrollbar (Chrome/Edge/Safari) ===== */
        .modern-scrollbar::-webkit-scrollbar {
          height: 15px; /* แนวนอน */
          width: 15px; /* แนวตั้ง (ถ้ามี) */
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
        .py-5 {
        }
      `}</style>
      {/* Table */}
      <div className='overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'>
        <div className='w-full modern-scrollbar overflow-auto'>
          <table className='w-full min-w-[1400px] table-fixed border-separate border-spacing-0 text-sm'>
            <colgroup>
              <col style={{ width: W_CUSTOMER }} />
              <col style={{ width: W_MODEL }} />
              <col style={{ width: W_PART }} />
              <col style={{ width: W_SOP }} />
              {dynColumns.map(c => (
                <col key={c.key} style={{ width: 100 }} />
              ))}
            </colgroup>

            <thead className='sticky top-0 z-20'>
              <tr style={{ borderColor: 'rgb(226 232 240)' }}>
                <th
                  className='bg-slate-900 text-white px-4 py-4 text-xs font-bold border-t border-b border-r border-slate-700 whitespace-nowrap'
                  style={{
                    position: 'sticky',
                    left: LEFT_0,
                    zIndex: 40,
                    textAlign: 'center',
                    borderColor: 'rgb(226 232 240)'
                  }}
                >
                  Customer
                </th>
                <th
                  className='bg-slate-900 text-white px-4 py-4 text-xs font-bold border-t border-b border-r border-slate-700 whitespace-nowrap'
                  style={{
                    position: 'sticky',
                    left: LEFT_1,
                    zIndex: 40,
                    textAlign: 'center',
                    borderColor: 'rgb(226 232 240)'
                  }}
                >
                  Model
                </th>
                <th
                  className='bg-slate-900 text-white px-4 py-4 text-xs font-bold border-t border-b border-r border-slate-700 whitespace-nowrap'
                  style={{
                    position: 'sticky',
                    left: LEFT_2,
                    zIndex: 40,
                    textAlign: 'center',
                    borderColor: 'rgb(226 232 240)'
                  }}
                >
                  Part No.
                </th>
                <th
                  className='bg-slate-900 text-white px-4 py-4 text-xs font-bold border-t border-b border-r border-slate-700 whitespace-nowrap'
                  style={{
                    position: 'sticky',
                    left: LEFT_3,
                    zIndex: 40,
                    textAlign: 'center',
                    borderColor: 'rgb(226 232 240)'
                  }}
                >
                  SOP
                </th>

                {dynColumns.map(c => (
                  <th
                    key={c.key}
                    className='bg-blue-700 text-white px-3 py-3 text-center text-[11px] font-bold border-t border-b border-r border-slate-200
                               whitespace-normal break-words leading-tight'
                    style={{ maxWidth: 100 }}
                  >
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredRows.map((row, idx) => {
                // ✅ หา index ของ milestone ที่มีค่า
                const normByIdx = dynColumns.map(c => normalizeStageValue(row?.stages?.[c.key]))

                const filledIdx = []
                normByIdx.forEach((st, i) => {
                  if (st) filledIdx.push(i)
                })

                const hasAny = filledIdx.length > 0
                const lastFilled = hasAny ? filledIdx[filledIdx.length - 1] : -1

                // ✅ ใส่ log ตรงนี้

                return (
                  <tr key={`${row.id}_${idx}`} className={idx % 2 ? 'bg-slate-50' : 'bg-white'}>
                    <td
                      className='px-4 py-5 text-slate-700 font-semibold border-b border-r border-slate-200 whitespace-nowrap'
                      style={{
                        position: 'sticky',
                        left: LEFT_0,
                        zIndex: 10,
                        background: 'inherit',
                        textAlign: 'center',
                        paddingTop: '0.25rem !important',
                        paddingBottom: '0.25rem !important'
                      }}
                    >
                      {row.customer || '-'}
                    </td>

                    <td
                      className='px-4 py-5 border-b border-r border-slate-200 whitespace-nowrap text-slate-700'
                      style={{
                        position: 'sticky',
                        left: LEFT_1,
                        zIndex: 10,
                        background: 'inherit',
                        textAlign: 'center',
                        paddingTop: '0.25rem !important',
                        paddingBottom: '0.25rem !important'
                      }}
                    >
                      {row.model || '-'}
                    </td>

                    <td
                      className='px-4 py-5 border-b border-r border-slate-200 whitespace-nowrap text-slate-900 font-semibold'
                      style={{
                        position: 'sticky',
                        left: LEFT_2,
                        zIndex: 10,
                        background: 'inherit',
                        textAlign: 'center',
                        paddingTop: '0.25rem !important',
                        paddingBottom: '0.25rem !important'
                      }}
                    >
                      {row.partName || '-'}
                    </td>

                    <td
                      className='px-4 py-5 border-b border-r border-slate-200 whitespace-nowrap'
                      style={{
                        position: 'sticky',
                        left: LEFT_3,
                        zIndex: 10,
                        background: 'inherit',
                        textAlign: 'center',
                        paddingTop: '0.25rem !important',
                        paddingBottom: '0.25rem !important'
                      }}
                    >
                      <span className='inline-flex rounded-lg bg-purple-50 px-2 py-1 text-xs font-extrabold text-purple-700 ring-1 ring-purple-200'>
                        {row.sop || '-'}
                      </span>
                    </td>

                    {dynColumns.map((c, i) => {
                      const st = normByIdx[i]
                      const isSet = !!st

                      const showSlash = !isSet && hasAny && i <= lastFilled

                      return <StatusCell key={c.key} status={st} showSlash={showSlash} />
                    })}
                  </tr>
                )
              })}

              {!loading && filteredRows.length === 0 && (
                <tr>
                  <td
                    colSpan={4 + dynColumns.length}
                    className='px-6 py-10 text-center text-sm font-semibold text-slate-500'
                  >
                    No data for selected model.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td
                    colSpan={4 + Math.max(dynColumns.length, 1)}
                    className='px-6 py-10 text-center text-sm font-semibold text-slate-500'
                  >
                    Loading data…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
