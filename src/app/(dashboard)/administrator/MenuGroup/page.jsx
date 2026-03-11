// MUI Imports

import dynamic from 'next/dynamic'
import FormMenuGroup from '@/views/administrator/MenuGroup'
const MenuTap = dynamic(() => import('@/views/administrator/MenuGroup/ManageMenu'))
const MenuGroupTap = dynamic(() => import('@/views/administrator/MenuGroup/ManageMenuGroup'))

const tabContentList = () => ({
  ManageMenu: <MenuTap />,
  ManageMenuGroup: <MenuGroupTap />
})

const FormLayouts = () => {
  return <FormMenuGroup tabContentList={tabContentList()} />
}

export default FormLayouts
