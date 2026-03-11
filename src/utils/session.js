let _cachedUser = null

// ฟังก์ชันดึงข้อมูล user จาก localStorage
export const getUser = () => {
  try {
    if (typeof window === 'undefined') return null

    const userData = localStorage.getItem('userInfo')
    _cachedUser = userData ? JSON.parse(userData) : null

    // console.log('Get User:', _cachedUser) // เพิ่ม log เพื่อแสดงข้อมูลที่ดึงมา

    return _cachedUser
  } catch (err) {
    console.error('Error reading user from localStorage', err)
    return null
  }
}

// ฟังก์ชันตั้งค่า user ใน localStorage
export const setUser = user => {
  try {
    if (typeof window === 'undefined') return

    if (user == null) {
      localStorage.removeItem('userInfo')
      _cachedUser = null
      // // console.log('User cleared.') // เพิ่ม log เมื่อเคลียร์ข้อมูล
    } else {
      localStorage.setItem('userInfo', JSON.stringify(user))
      _cachedUser = user
      // // console.log('User set:', user) // เพิ่ม log เมื่อมีการตั้งค่าผู้ใช้ใหม่
    }
  } catch (err) {
    console.error('Error writing user to localStorage', err)
  }
}

// ฟังก์ชันเคลียร์ user จาก localStorage
export const clearUser = () => {
  try {
    if (typeof window === 'undefined') return

    // เคลียร์ข้อมูล user และ token ใน localStorage และ sessionStorage
    localStorage.removeItem('userInfo')
    localStorage.removeItem('token')
    sessionStorage.clear() // เคลียร์ sessionStorage ด้วย

    _cachedUser = null

    // // console.log('User session cleared.') // เพิ่ม log เมื่อเคลียร์ข้อมูล
  } catch (err) {
    console.error('Error clearing user session', err)
  }
}

// ฟังก์ชันเคลียร์ค่า cache ของ user
export const clearUserCache = () => {
  _cachedUser = null
  // // console.log('User cache cleared.') // เพิ่ม log เมื่อเคลียร์ cache
}
