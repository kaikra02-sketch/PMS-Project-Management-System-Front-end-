// DatePickerField.jsx

// React
import { useState } from 'react'

// Emotion
import styled from '@emotion/styled'
import { Global, css } from '@emotion/react'

// React Datepicker
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'

// ===== Styled Components =====

const Wrapper = styled.div`
  display: inline-block;
  font-family: 'poppins', sans-serif;
`

const Label = styled.div`
  font-size: 14px;
  color: #7a7686;
  margin-bottom: 4px;
`

const StyledDatePicker = styled(DatePicker)`
  width: 260px;
  border-radius: 12px;
  border: 1px solid #dedde5;
  padding: 10px 14px;
  font-size: 16px;
  color: #181320;
  background-color: #ffffff;
  box-shadow: 0 0 0 0 rgba(0, 0, 0, 0);
  transition:
    box-shadow 0.15s ease,
    border-color 0.15s ease;
  cursor: pointer;

  &:focus-visible {
    outline: none;
  }

  &:focus,
  &:hover {
    border-color: #7b61ff;
    box-shadow: 0 0 0 3px rgba(123, 97, 255, 0.18);
  }

  &::placeholder {
    color: #b2acba;
  }
`

// ===== Component หลัก =====

const DateOfPicker = () => {
  const [selectedDate, setSelectedDate] = useState(new Date())

  return (
    <>
      {/* Global CSS สำหรับ react-datepicker ให้หน้าตาเหมือนในรูป */}
      <Global
        styles={css`
          .react-datepicker {
            border: none;
            border-radius: 16px;
            box-shadow: 0 18px 45px rgba(15, 10, 50, 0.28);
            padding: 8px 0 14px;
            font-family: 'poppins', sans-serif;
          }

          .react-datepicker__triangle {
            display: none;
          }

          .react-datepicker__header {
            background-color: #ffffff;
            border-bottom: none;
            padding-top: 10px;
          }

          .react-datepicker__current-month {
            font-size: 18px;
            font-weight: 600;
            color: #3b355f;
            margin-bottom: 6px;
          }

          .react-datepicker__day-name {
            color: #a6a1b5;
            font-weight: 500;
            width: 2.4rem;
          }

          .react-datepicker__day {
            width: 2.4rem;
            line-height: 2.4rem;
            margin: 0.1rem;
            border-radius: 999px;
            font-size: 14px;
            color: #3b355f;
          }

          .react-datepicker__day--outside-month {
            color: #d2cedd;
          }

          .react-datepicker__day--selected,
          .react-datepicker__day--keyboard-selected {
            background: #7b61ff;
            color: #ffffff !important;
          }

          .react-datepicker__day--today {
            font-weight: 600;
            border: 1px solid rgba(123, 97, 255, 0.4);
          }

          .react-datepicker__navigation {
            top: 16px;
          }

          .react-datepicker__navigation-icon::before {
            border-color: #7b61ff;
          }

          .react-datepicker__month {
            margin: 0.4rem 0 0;
          }

          .react-datepicker__day--highlighted {
            background: rgba(123, 97, 255, 0.15);
            color: #5a46d1;
          }
        `}
      />

      <Wrapper>
        <Label>Custom Date Format</Label>
        <StyledDatePicker selected={selectedDate} onChange={date => setSelectedDate(date)} dateFormat='MMMM d, yyyy' />
      </Wrapper>
    </>
  )
}

export default DateOfPicker
