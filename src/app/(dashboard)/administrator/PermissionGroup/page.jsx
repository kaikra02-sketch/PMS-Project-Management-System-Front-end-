'use client'

import dynamic from 'next/dynamic'
import FormPermissionGroup from '@/views/administrator/PermissionGroup'
const PermissionTap = dynamic(() => import('@/views/administrator/PermissionGroup/ManagePermission'))
const PermissionGroupTap = dynamic(() => import('@/views/administrator/PermissionGroup/ManagePermissionGroup'))

const tabContentList = () => ({
  ManagePermission: <PermissionTap />,
  ManagePermissionGroup: <PermissionGroupTap />
})

const FormLayouts = () => {
  return <FormPermissionGroup tabContentList={tabContentList()} />
}

export default FormLayouts
