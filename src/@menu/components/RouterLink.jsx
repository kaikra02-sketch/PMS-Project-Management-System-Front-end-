'use client'

// React Imports
import { forwardRef } from 'react'

import Link from 'next/link'

// Next Imports

export const RouterLink = forwardRef((props, ref) => {
  // Props
  const { href, className, ...other } = props

  return (
    <Link ref={ref} href={href} className={className} {...other}>
      {props.children}
    </Link>
  )
})
