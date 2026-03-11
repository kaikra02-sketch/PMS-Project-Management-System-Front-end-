import fs from 'fs/promises'
import path from 'path'

import { redirect } from 'next/navigation'

export const runtime = 'nodejs'

export async function POST(req) {
  try {
    const form = await req.formData()
    const file = form.get('file')
    const projectCode = String(form.get('project_code') || 'PROJECT')
    const uploadedBy = String(form.get('uploaded_by') || 'SYSTEM')

    if (!file || typeof file === 'string') {
      return NextResponse.json({ status: false, message: 'No file uploaded' }, { status: 400 })
    }

    const ext = (file.name.split('.').pop() || '').toLowerCase()

    if (!['pdf', 'xlsx'].includes(ext)) {
      return NextResponse.json({ status: false, message: 'Allowed only PDF/XLSX' }, { status: 400 })
    }

    // ✅ ตั้งชื่อไฟล์ให้ปลอดภัย
    const safeCode = projectCode.replace(/[^A-Za-z0-9_-]/g, '_')
    const filename = `${safeCode}_POS_${Date.now()}.${ext}`

    // ✅ โฟลเดอร์ปลายทาง (UNC path บน Windows)
    const destDir = '\\\\192.168.161.205\\projectManagement_dev\\src\\assets\\pos\\'
    const destPath = path.join(destDir, filename)

    // ✅ แปลงไฟล์เป็น Buffer แล้วเขียนจริง
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    await fs.mkdir(destDir, { recursive: true })
    await fs.writeFile(destPath, buffer)

    return NextResponse.json({
      status: true,
      file_name: filename,
      saved_to: destDir,
      file_path: destPath,
      uploaded_by: uploadedBy
    })
  } catch (err) {
    console.error('Upload POS error:', err)

    return NextResponse.json({ status: false, message: err?.message || 'Upload failed' }, { status: 500 })
  }
}
