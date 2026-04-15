import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

// Dashboard is a redirect entry-point.
// The actual dashboard content lives in Analyse.tsx.
export default function Dashboard() {
  const navigate = useNavigate()

  useEffect(() => {
    navigate('/analyse', { replace: true })
  }, [navigate])

  return null
}
