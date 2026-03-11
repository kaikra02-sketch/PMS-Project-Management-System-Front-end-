
import dynamic from 'next/dynamic'
import FormManageMasterPlan from '@/views/manage/ManageMasterPlan'
const TemplateTap = dynamic(() => import('@/views/manage/ManageMasterPlan/Template'))
const ManageTemplateTap = dynamic(() => import('@/views/manage/ManageMasterPlan/ManageTemplate'))
const ManageMasterPlanTap = dynamic(() => import('@/views/manage/ManageMasterPlan/MasterPlan'))
const ManageAPQPTap = dynamic(() => import('@/views/manage/ManageMasterPlan/ManageAPQP'))
const ManagePhaseTap = dynamic(() => import('@/views/manage/ManageMasterPlan/ManagePhase'))

const tabContentList = () => ({
  ManageTemplate: <TemplateTap />,
  ManageTemplateDetail: <ManageTemplateTap />,
  MasterPlan: <ManageMasterPlanTap />,
  ManageAPQP: <ManageAPQPTap />,
  ManagePhase: <ManagePhaseTap />
})

const FormLayouts = () => {
  return <FormManageMasterPlan tabContentList={tabContentList()} />
}

export default FormLayouts
