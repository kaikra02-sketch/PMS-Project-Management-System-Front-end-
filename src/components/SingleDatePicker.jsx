// // React Imports
// import { forwardRef } from 'react'

// // Component Imports
// import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'
// import CustomInput from './PickersCustomInput'

// /**
//  * SingleDatePicker
//  * props:
//  * - id
//  * - label
//  * - selected
//  * - onChange
//  * - dateFormat (optional)
//  * - highlightDates (optional)
//  */
// const SingleDatePicker = forwardRef(
//   ({ id, label, selected, onChange, dateFormat, highlightDates }, ref) => {
//     return (
//       <AppReactDatepicker
//         id={id}
//         selected={selected}
//         onChange={onChange}
//         dateFormat={dateFormat}
//         highlightDates={highlightDates}
//         customInput={<CustomInput label={label} ref={ref} />}
//       />
//     )
//   }
// )

// SingleDatePicker.displayName = 'SingleDatePicker'

// export default SingleDatePicker
