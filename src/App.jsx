import React from 'react'
import { useTheme } from './hooks/useTheme.js'
import SupportPage from './components/SupportPage.jsx'

export default function App() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <div className="min-h-dvh bg-[#f5f2ea] dark:bg-[#141211] text-[#1a1815] dark:text-[#ece5d7] transition-colors duration-200">
      <SupportPage theme={resolvedTheme} setTheme={setTheme} />
    </div>
  )
}
