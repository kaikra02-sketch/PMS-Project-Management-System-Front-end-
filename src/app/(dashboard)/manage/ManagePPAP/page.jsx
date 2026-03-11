// MUI Imports
import dynamic from 'next/dynamic'
// Component Imports
import FormManagePPAP from '@/views/manage/ManagePPAP'
const ManagePPAPTap = dynamic(() => import('@/views/manage/ManagePPAP/ManagePPAP'))
const ManageCustomerEventTap = dynamic(() => import('@/views/manage/ManagePPAP/ManageCustomerEvent'))
const ManageModelTap = dynamic(() => import('@/views/manage/ManagePPAP/ManageModel'))

const tabContentList = () => ({
  ManagePPAP: <ManagePPAPTap />,
  ManageCustomerEvent: <ManageCustomerEventTap />,
  ManageModel: <ManageModelTap />
})
const FormLayouts = () => {
  return <FormManagePPAP tabContentList={tabContentList()} />
}

export default FormLayouts
