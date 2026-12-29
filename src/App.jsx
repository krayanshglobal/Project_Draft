import Dashboard from './Dashboard'
import { demo } from './demo'
import { useEffect, useState } from 'react'
import Home from './Home'
import Header from './Header'
import StudyArt from './StudyArt'
import './App.css'

const paths = {
  name: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 6 0 0 1 16 0v2Z',
  email: 'M2 5h20v14H2z M2 6l10 7L22 6',
  password: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
}

function Icon({ name }) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
    <path d={paths[name]} />
  </svg>
}

function AuthForm({ login, onSuccess, registeredEmail }) {
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const action = login ? 'Log in' : 'Sign up'

  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      const res = await fetch(login ? '/api/login' : '/api/signup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await res.json()
      if (res.ok) onSuccess({ email: data.email.trim().toLowerCase(), ...result })
      else setError(result.error)
    } catch {
      setError('Unable to connect. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <form onSubmit={submit}>
    <h1>{login ? 'Welcome Back' : 'Create Your Account'}</h1>
    <p>{login ? 'Log in to manage your academic documents.' : 'Join ProjectDraft and manage your academic documents.'}</p>
    {!login && <div className="field">
      <label htmlFor="name">Name</label>
      <div className="control"><Icon name="name" />
        <input id="name" name="name" autoComplete="name" placeholder="Enter your name" maxLength={80} required />
      </div>
    </div>}
    <div className="field">
      <label htmlFor="email">Email</label>
      <div className="control"><Icon name="email" />
        <input id="email" defaultValue={login ? registeredEmail || demo.email : undefined} name="email" type="email" autoComplete="email" placeholder="Enter your email" required />
      </div>
    </div>
    <div className="field">
      <label htmlFor="password">Password</label>
      <div className="control"><Icon name="password" />
        <input id="password" defaultValue={login && !registeredEmail ? demo.password : undefined} name="password" type={visible ? 'text' : 'password'}
          autoComplete={login ? 'current-password' : 'new-password'} required minLength={login ? 1 : 8}
          placeholder={login ? 'Enter your password' : 'Create a password'} />
        <button className="eye" type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
          <Icon name="eye" />
        </button>
      </div>
      {!login && <small>Use at least 8 characters.</small>}
    </div>
    {error && <p role="alert">{error}</p>}
    <button className="primary" disabled={busy}>{busy ? 'Please wait…' : action}</button>
    <footer>{login ? 'Don’t have an account?' : 'Already have an account?'}{' '}
      <a href={login ? '#signup' : '#login'}>{login ? 'Sign up' : 'Log in'}</a>
    </footer>
  </form>
}

export default function App() {
  const [route, setRoute] = useState(location.hash)
  const [user, setUser] = useState(null)
  const [registeredEmail, setRegisteredEmail] = useState('')
  const [created, setCreated] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    function change() {
      setRoute(location.hash)
      setCreated('')
      setError('')
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])

  useEffect(() => {
    if (route !== '#dashboard' || user) return
    const controller = new AbortController()
    fetch('/api/session', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
    }).then(res => res.json()).then(session => {
      if (session.email) loadProfile(session)
      else location.replace('#login')
    }).catch(() => {
      if (!controller.signal.aborted) location.replace('#login')
    })
    return () => controller.abort()
  }, [route, user])

  function signedOut() {
    location.replace('#login')
    setRoute('#login')
    setUser(null)
  }

  function loadProfile(account) {
    const profile = JSON.parse(localStorage.getItem('profile:' + account.email))
    setUser({ ...account, ...profile, email: account.email })
  }

  async function logout() {
    try {
      const res = await fetch('/api/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
      if (!res.ok) throw Error()
      location.replace('#login')
      setRoute('#login')
      setUser(null)
    } catch {
      setError('Unable to log out. Please try again.')
    }
  }

  if (route === '#dashboard') {
    return user ? <Dashboard user={user} update={setUser} signedOut={signedOut} logout={logout} error={error} /> : <p role="status">Loading dashboard…</p>
  }
  const login = route === '#login'
  if (!login && route !== '#signup') return <Home route={route} />

  function success(result) {
    if (!login) {
      setRegisteredEmail(result.email)
      return setCreated(result.name)
    }
    loadProfile(result)
    location.replace('#dashboard')
  }

  return <>
    <Header />
    <main>
      <StudyArt />
      <section className="card">
        {created ? <>
          <h1>Welcome, {created}!</h1>
          <p>Your account has been created.</p>
          <button className="primary" onClick={() => { location.hash = 'login' }}>Return to login</button>
        </> : <AuthForm key={route} registeredEmail={registeredEmail} login={login} onSuccess={success} />}
      </section>
    </main>
  </>
}

