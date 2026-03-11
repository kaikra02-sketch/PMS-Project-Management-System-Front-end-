// MUI Imports

import dynamic from 'next/dynamic'
import FormWorkFlow from '@/views/administrator/WorkFlow'
const WorkFlowGroupTap = dynamic(() => import('@/views/administrator/WorkFlow/WorkFlowGroup'))
const WorkFlowDetailTap = dynamic(() => import('@/views/administrator/WorkFlow/WorkFlowDetail'))

const tabContentList = () => ({
  WorkFlowGroup: <WorkFlowGroupTap />,
  WorkFlowDetail: <WorkFlowDetailTap />
})

const FormLayouts = () => {
  return <FormWorkFlow tabContentList={tabContentList()} />
}

export default FormLayouts
