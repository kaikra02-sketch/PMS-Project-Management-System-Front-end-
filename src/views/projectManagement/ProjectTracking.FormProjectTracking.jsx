import { useEffect, useState } from 'react'

import * as XLSX from 'xlsx'

import { getUser } from '@/utils/session'

const FormManageProject = () => {
  const [user, setUser] = useState(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    try {
      const u = getUser()

      setUser(u ?? null)
    } catch (e) {
      setUser(null)
    }
  }, [])

  // ...existing code...
}

export default FormManageProject
