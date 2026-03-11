// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import FormLayoutsBasic from '@views/form-layouts/FormLayoutsBasic'
import FormLayoutsIcon from '@views/form-layouts/FormLayoutsIcons'
import FormLayoutsAlignment from '@views/form-layouts/FormLayoutsAlignment'

const FormLayouts = () => {
  return (
    <Grid container spacing={12}>
      <Grid item xs={12} md={12}>
        <FormLayoutsBasic />
      </Grid>
    </Grid>
  )
}

export default FormLayouts
