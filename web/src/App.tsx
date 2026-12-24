import { useSyncExternalStore } from 'react'
import { SharedReportPage } from './doctor/SharedReportPage'
import { StatusPage } from './shared/StatusPage'

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

export function App() {
  // Token # dan keyin turadi: brauzer uni serverga yubormaydi, shuning uchun logga tushmaydi
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  if (window.location.pathname === '/shared') return <SharedReportPage token={hash.slice(1)} />
  return <StatusPage />
}
