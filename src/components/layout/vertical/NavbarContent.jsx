import IconButton from '@mui/material/IconButton'
import classnames from 'classnames'
import NavToggle from './NavToggle'
import NavSearch from '@components/layout/shared/search'
import ModeDropdown from '@components/layout/shared/ModeDropdown'
import UserDropdown from '@components/layout/shared/UserDropdown'
import { verticalLayoutClasses } from '@layouts/utils/layoutClasses'
const NavbarContent = () => {
  return (
    <div 
      className={classnames(verticalLayoutClasses.navbarContent, 'flex items-center justify-between gap-4 is-full')}
    
    >
      <div className='flex items-center gap-2 sm:gap-4' >
        <NavToggle />
        <NavSearch />
      </div>
      <div className='flex items-center' style={{    background: '#4f66d0', display: 'flex', padding: '4px 19px',
    width: 'auto',
    justifyContent: 'flex-end',
    borderRadius: '42px',
    boxShadow: '3px 3px 8px 3px #0000002a'}}>
        <ModeDropdown />
        <IconButton className='text-textPrimary'>
          <i className='ri-notification-2-line' style={{color: '#ffffff'}} />
        </IconButton>
        <UserDropdown />
      </div>
    </div>
  )
}

export default NavbarContent
