import React from 'react'
import { useTheme } from './hooks/useTheme.js'
import SupportPage from './components/SupportPage.jsx'

export default function App() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <div className="min-h-dvh bg-[#faf9f6] dark:bg-[#111110] text-[#141413] dark:text-[#f2f0eb] transition-colors duration-200">
      <SupportPage theme={resolvedTheme} setTheme={setTheme} />
    </div>
  )
}
