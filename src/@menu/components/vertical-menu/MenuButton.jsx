// React Imports
import { forwardRef } from 'react'

// Third-party Imports
import { css } from '@emotion/react'

// Component Imports
import { RouterLink } from '../RouterLink'

// Util Imports
import { menuClasses } from '../../utils/menuClasses'

export const menuButtonStyles = props => {
  // Props
  const { level, disabled, children } = props

  return css({
    display: 'flex',
    alignItems: 'center',
    minBlockSize: '30px',
    textDecoration: 'none',
    color: 'inherit',
    boxSizing: 'border-box',
    cursor: 'pointer',
    paddingInlineEnd: '20px',
    paddingInlineStart: `${level === 0 ? 20 : (level + 1) * 20}px`,
    '&:hover, &[aria-expanded="true"]': {
      backgroundColor: '#f3f3f3'
    },
    '&:focus-visible': {
      outline: 'none',
      backgroundColor: '#f3f3f3'
    },
    ...(disabled && {
      pointerEvents: 'none',
      cursor: 'default',
      color: '#adadad'
    }),

    // All the active styles are applied to the button including menu items or submenu
    [`&.${menuClasses.active}`]: {
      ...(!children && { color: 'white' }),
      background: children ? '#ff0000ff' : 'linear-gradient(45deg, #555ecc, #3880bcff)'
    }
  })
}

// linear-gradient(45deg, #555ecc, #2a92e5)
// linear-gradient(135deg, #2f3c7e 0%, #1f4f7a 100%)
const MenuButton = ({ className, children, ...rest }, ref) => {
  // Prevent forwarding onClick into Link when href exists to avoid duplicate navigation
  const { href, onClick, ...other } = rest

  return href ? (
    <RouterLink ref={ref} className={className} href={href} {...other}>
      {children}
    </RouterLink>
  ) : (
    <a ref={ref} className={className} onClick={onClick} {...other}>
      {children}
    </a>
  )
}

export default forwardRef(MenuButton)
