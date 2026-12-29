import Settings from './Settings'
import Help from './Help'
import MyProjects from './MyProjects'
import { delMany } from 'idb-keyval'
import { useEffect, useRef, useState } from 'react'

import './Dashboard.css'
import { defaults, stages, projectStatus } from './report'
import ProjectForm from './ProjectForm'

const icons = {
  Dashboard: 'M2 11L12 2l10 9M5 9v12h14V9M10 21v-7h4v7',
  'My Projects': 'M2 8l10-5 10 5-10 5zM2 15l10 6 10-6',
  Templates: 'M2 8l10-5 10 5-10 5zM2 15l10 6 10-6',
  file: 'M4 2h11l5 5v15H4zM14 2v6h6M8 12h8M8 16h6',
  Help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 0-1 2M12 17v.1',
  Settings: 'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 5l1-3h4l1 3 3 1 2-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1z',
  shield: 'M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM8 12l3 3 5-6',
  signout: 'M10 3H4v18h6M8 12h14m-5-5 5 5-5 5',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',
  down: 'M5 9l7 7 7-7',
  bell: 'M4 18h16l-2-4v-4a6 6 0 0 0-12 0v4zM10 21h4M12 2v2',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z',
}
function Icon({ id }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[id]} /></svg>
}

function AccountActions({ user, project, settings, logout, view }) {
  const header = useRef(null)
  const [open, setOpen] = useState({ bell:false, profile:false })
  const key = 'notifications:' + user.email
  const [readAt, setReadAt] = useState(()=>Number(localStorage.getItem(key) || 0))
  const unread = project && (!readAt || project.savedAt > readAt)
  const step = project?.step ?? 2
  const title = project?.title || 'Untitled project'
  const reminder = ['Enter project information', 'Complete project details', 'Choose a template',
    'Review your report', 'Your report is ready'][step-1]

  function close() {
    setOpen({ bell:false, profile:false })
  }
  function toggle(name) {
    const { width, bottom } = header.current.getBoundingClientRect()
    header.current.style.setProperty('--menu-top', (bottom + 16) + 'px')
    const compact = width < 530
    setOpen(previous=>({
      ...(compact ? { bell:false, profile:false } : previous),
      [name]:!previous[name],
    }))
  }
  function markRead() {
    const now = Date.now()
    setReadAt(now)
    localStorage.setItem(key,String(now))
  }
  useEffect(()=>{
    function outside(event) {
      if (!header.current?.contains(event.target)) close()
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    window.addEventListener('resize',close)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
      window.removeEventListener('resize',close)
    }
  },[])

  return <header className="account-actions" ref={header} onKeyDown={event=>{
    if (event.key==='Escape') {
      event.target.closest('.account-control')?.querySelector('button')?.focus()
      close()
    }
  }}>
    <div className="account-control">
      <button className="bell-toggle" aria-label="Notifications" aria-expanded={open.bell}
        aria-controls="notifications" onClick={()=>toggle('bell')}>
        <Icon id="bell"/>{unread && <i className="unread-dot"/>}
      </button>
      <section hidden={!open.bell} className="account-popup notices" id="notifications" aria-label="Notifications">
        <div className="notice-title">
          <h2>Notifications</h2>
          <button disabled={!unread} onClick={markRead}>{unread?'Mark all as read':'All read'}</button>
        </div>
        {project ? <>
          <div className="notice-item">
            <Icon id="check"/>
            <div><strong>{project.savedAt?'Your draft was saved':'Your draft is available'}</strong>
              <span>{project.savedAt ? new Date(project.savedAt).toLocaleString() : title}</span>
            </div>
            {unread && <i className="unread-dot"/>}
          </div>
          <div className="notice-item">
            <Icon id="file"/>
            <div><strong>{reminder}</strong><span>{step===2?'Add key information for '+title+'.':title}</span></div>
            {unread && <i className="unread-dot"/>}
          </div>
          <button className="solid" onClick={()=>{markRead();close();view()}}>View project →</button>
        </> : <p>No new notifications.</p>}
      </section>
    </div>
    <div className="account-control profile-control">
      <button className="profile-toggle" aria-expanded={open.profile} aria-controls="profile-options"
        onClick={()=>toggle('profile')}>
        <Icon id="user"/><span>{user.name}</span><Icon id="down"/>
      </button>
      <div hidden={!open.profile} id="profile-options" className="account-popup profile-options">
        <button onClick={()=>{close();settings()}}><Icon id="user"/>Profile &amp; settings</button>
        <button onClick={()=>{close();logout()}}><Icon id="signout"/>Sign out</button>
      </div>
    </div>
  </header>
}

const steps = stages.slice(1)
const sample = { ...defaults, step: 2 }
const templates = ['Project Report', 'Research Paper', 'M.Tech Thesis']

export default function Dashboard({ user, logout, error, update, signedOut }) {
  const key = 'drafts:' + user.email
  const [projects, setProjects] = useState(() => JSON.parse(localStorage.getItem(key)) ?? [sample])
  const [active, setActive] = useState(() => projects.reduce((latest,p,i) =>
    (p.savedAt ?? 0) > (projects[latest].savedAt ?? 0) ? i : latest, 0))
  const [saveError, setSaveError] = useState('')
  const [panel, setPanel] = useState('')

  const dialog = useRef(null)
  const project = projects[active]
  function show(title) {
    setPanel(title)
    dialog.current.showModal()
  }
  const [draft, setDraft] = useState(null)
  const [page, setPage] = useState('Dashboard')
  function navigate(item) {
    if (item === 'My Projects' || (item === 'Dashboard' && !['Help','Settings'].includes(page))) setDraft(null)
    setPage(item)
    window.scrollTo(0,0)
  }
  const progress = (project?.step ?? 2) * 20
  function edit(index) {
    setActive(index)
    const saved = projects[index]
    setDraft({ ...defaults, step: 2, problem: saved.details || defaults.problem, ...saved })
    window.scrollTo(0, 0)
  }
  function create(template = templates[0]) {
    if (['Help','Settings'].includes(page)) setPage('Dashboard')
    dialog.current.close()
    setDraft({ ...defaults, template, isNew: true,
      student: user.college ? user.name : defaults.student,
      college: user.college || defaults.college,
      department: user.department || defaults.department,
    })
    window.scrollTo(0, 0)
  }
  function persist(next,index) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setSaveError('')
    } catch {
      setSaveError('Unable to update projects. Check available browser storage and try again.')
      return false
    }
    setProjects(next)
    setActive(index)
    return true
  }

  function manage(index,title) {
    if (title !== undefined) {
      const next = [...projects]
      next[index] = {...projects[index], title, savedAt:Date.now(), updated:new Date().toLocaleDateString()}
      return persist(next,active)
    }
    const removed = projects[index]
    const next = projects.filter((_,i)=>i!==index)
    const selected = active === index ? 0 : active > index ? active-1 : active
    if (!persist(next,selected)) return false
    const files = [...(removed.files || []), ...(removed.guidelines || [])]
    if (files.length) delMany(files.map(file=>file.id)).catch(()=>setSaveError('Some local attachments could not be removed.'))
    return true
  }

  function save(destination) {
    const next = [...projects]
    const index = draft.isNew ? next.length : active
    const item = {
      ...draft, unsaved: false, isNew: false, title: draft.title.trim(),
      step: destination || draft.step, savedAt: Date.now(), updated: new Date().toLocaleDateString(),
    }
    next[index] = item
    if (!persist(next,index)) return
    setDraft(destination ? item : null)
    window.scrollTo(0, 0)
  }
  return <div className="desk">
    <aside>
      <a href="#home" className="wordmark"><Icon id="file" />Project<span>Draft</span></a>
      <nav>{['Dashboard', 'My Projects', 'Templates', 'Help', 'Settings'].map(item =>
        <button key={item} aria-current={item === page ? 'page' : undefined} onClick={() => {
          if (['Dashboard', 'My Projects', 'Help', 'Settings'].includes(item)) navigate(item)
          else show(item)
        }}><Icon id={item === 'Templates' ? 'file' : item} />{item}</button>)}</nav>
    </aside>
    <div className="workspace">
      <AccountActions user={user} project={project} logout={logout}
        settings={()=>navigate('Settings')}
        view={()=>{
          setPage('Dashboard')
          if (!draft) edit(active)
          else window.scrollTo(0,0)
        }} />
      {error && <p role="alert">{error}</p>}
      {saveError && <p role="alert">{saveError}</p>}
      {page === 'Settings' ? <Settings {...{user, projects, project, update, logout, signedOut, create}} /> :
       page === 'Help' ? <Help projects={projects} active={active} create={create} user={user} /> :
       draft ? <ProjectForm key={draft.step} draft={draft} change={setDraft} save={save} user={user} create={create} /> :
       page === 'My Projects' ? <MyProjects projects={projects} create={create} edit={edit} manage={manage} /> : <>
      <div className="welcome">
        <div><h1>Welcome back, {user.name}</h1><p>Continue your project report.</p></div>
        <button className="solid" onClick={() => create()}>＋ Create Project</button>
      </div>
      {project ? <><div className="overview">
        <section className="box current">
          <div className="cover"><Icon id="file" /></div>
          <div>
            <h2>{project.title || 'Untitled project'}</h2><small>{projectStatus(project)}</small>
            <p>Step {progress / 20} of 5: {stages[progress / 20 - 1]}</p>
            <div className="meter"><progress value={progress} max="100" aria-label="Project progress" />{progress}%</div>
            <button className="solid" onClick={() => edit(active)}>Continue Project →</button>
          </div>
        </section>
        <section className="box steps"><h2>Your next steps</h2>
          {steps.map((step, i) => <div key={step}><b>{i+1}</b>{step}</div>)}
        </section>
      </div>
      <h2 id="projects">My Projects</h2>
      <section className="box records">
        <div><strong>Project Title</strong><strong>Status</strong><strong>Last Updated</strong><strong>Action</strong></div>
        {projects.map((p,i) => <div key={i}>
          <strong><Icon id="file" />{p.title || 'Untitled project'}</strong><small>{projectStatus(p)}</small>
          <span>{p.updated || 'Updated today'}</span><button onClick={() => edit(i)}>Open →</button>
        </div>)}
      </section>
      </> : <p>No projects yet. Create a project to get started.</p>}
      <div className="shortcuts">
        <button className="box" onClick={() => show('Templates')}><Icon id="Templates" /><span><strong>Templates</strong>Use ready-made structures for your project report.</span>→</button>
        <button className="box" onClick={() => navigate('Help')}><Icon id="Help" /><span><strong>Help &amp; Support</strong>Get guidance on creating your project report.</span>→</button>
        <div className="box"><Icon id="shield" /><span><strong>Similarity Check</strong>Check originality of your document.</span><small>Coming later</small></div>
      </div>
      <em>ⓘ Review all AI-assisted content before submission.</em>
      </>}
    </div>
    <dialog ref={dialog} aria-labelledby="panel-title">
      <button className="close" aria-label="Close" onClick={() => dialog.current.close()}>×</button>
      <h2 id="panel-title">{panel}</h2>
      {panel === 'Templates' && templates.map(t => <button className="choice" key={t} onClick={() => create(t)}>{t} ＋</button>)}
    </dialog>
  </div>
}










