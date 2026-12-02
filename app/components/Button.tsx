'use client'
import classNames from 'classnames'
import Link from 'next/link'

import { ButtonHTMLAttributes, ReactNode, useState } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  className?: string
  children: ReactNode
  onClick?: (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => void | Promise<void>
  disabled?: boolean
  variant?: 'default' | 'danger' | 'alert' | 'secondary'
}

export default function Button({ 
  className,
  children, 
  onClick, 
  disabled,
  variant, 
  ...props }: ButtonProps) {
  const [busy, setBusy] = useState(false)
  const baseStyles = 'px-1 py-1 font-medium transition border-0 rounded'.split(' ')
  const class_enabled = {
    default: 'bg-blue-600 text-white hover:bg-blue-700'.split(' '),
    danger: 'bg-red-600 text-white hover:bg-red-700'.split(' '),
    alert: 'bg-yellow-600 text-white hover:bg-yellow-700'.split(' '),
    secondary: 'bg-amber-800 text-white hover:bg-amber-900'.split(' '),
  }
  const class_disabled = {
    default: 'bg-gray-300 text-gray-500 cursor-not-allowed'.split(' '),
    danger: 'bg-red-300 text-red-500 cursor-not-allowed'.split(' '),
    alert: 'bg-yellow-300 text-yellow-500 cursor-not-allowed'.split(' '),
    secondary: 'bg-amber-200 text-amber-500 cursor-not-allowed'.split(' '),
  }
  disabled = disabled || busy
  variant = variant || 'default'

  return <button
      className={classNames(...baseStyles, ...(disabled ? class_disabled[variant] : class_enabled[variant]), ...className ? className.split(' ') : [])}
      onClick={onClickSync}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>

  async function onClickSync(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) {
    if (!onClick) return
    if (isAsync(onClick)) {
      setBusy(true)
      await onClick(e)
      setBusy(false)
    } else {
      onClick(e)
    }
  }
}

function isAsync(fn: unknown) {
  return fn instanceof Object && fn.constructor.name === 'AsyncFunction'
}

// A link that looks like the default (blue) button: for navigation, so that
// Ctrl+click and «open in a new tab» work. Disabled: a grey label, no link.
// plain: an <a> instead of next/link, for files served by a route (downloads):
// no client navigation and no prefetch, which would count as a download.
// No prefetch in any case: LinkButton is used in tables, and prefetching one
// row per link (hundreds of sheets in a workbook) gets the client rate limited.
export function LinkButton({ href, className, children, disabled, title, plain }: {
  href: string, className?: string, children: ReactNode, disabled?: boolean, title?: string, plain?: boolean
}) {
  if (disabled) return <span role="link" aria-disabled="true" title={title}
    className={classNames('inline-block px-1 py-1 font-medium rounded bg-gray-300 text-gray-500 cursor-not-allowed', className)}>
    {children}
  </span>
  const enabledClass = classNames('inline-block px-1 py-1 font-medium transition rounded bg-blue-600 text-white hover:bg-blue-700 hover:text-white', className)
  if (plain) return <a href={href} title={title} className={enabledClass}>{children}</a>
  return <Link href={href} prefetch={false} title={title} className={enabledClass}>
    {children}
  </Link>
}
