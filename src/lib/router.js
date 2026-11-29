import { useEffect, useState } from 'react'

// Hash routes keep the app working from any static folder: #/notes/unit-06?h=socket-options
function parse() {
  const raw = window.location.hash.replace(/^#/, '') || '/home'
  const [path, query = ''] = raw.split('?')
  const parts = path.split('/').filter(Boolean)
  return { page: parts[0] || 'home', param: parts[1] ? decodeURIComponent(parts[1]) : '', query: new URLSearchParams(query) }
}

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const on = () => setRoute(parse())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const go = (href) => { window.location.hash = href.replace(/^#/, '') }
