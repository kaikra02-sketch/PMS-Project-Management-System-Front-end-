import Image from 'next/image'

import styled from '@emotion/styled'

import { verticalNavClasses } from '../../utils/menuClasses'

const StyledNavHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-top: 19px;
  margin-bottom: 5px;
  margin-left: -4px;
  height: 80px;
  background: transparent;
  img {
    object-fit: contain !important;
  }
`

const NavHeader = () => {
  return (
    <StyledNavHeader className={verticalNavClasses.header}>
      <Image
        src='http://192.168.161.205/projectManagement_dev/src/assets/img/Logo48.png'
        alt='PMS Logo'
        width={295}
        height={92}
        quality={100} /* คมชัดสูงสุด */
        priority
      />
    </StyledNavHeader>
  )
}

export default NavHeader
