import { useState } from 'react'
import { delMany, get } from 'idb-keyval'
import { demo } from './demo'
import { departments } from './report'
import './Settings.css'

const paths = {
  Profile: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a9 7 0 0 1 18 0',
  Account: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM2 9h20M6 15h4',
  Privacy: 'M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM8 12l3 3 5-6',
  Download: 'M12 2v13m-6-6 6 6 6-6M3 15v6h18v-6',
  Delete: 'M2 6h20M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
}

function Glyph({ name }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}

function Heading({ title, children }) {
  return <div className="settings-heading">
    <Glyph name={title}/><div><h2>{title}</h2><p>{children}</p></div>
  </div>
}

function attachments(projects) {
  return projects.flatMap(p => [...(p.files || []), ...(p.guidelines || [])])
}

async function exportData(profile, projects) {
  const { zipSync, strToU8 } = await import('fflate')
  const support = JSON.parse(localStorage.getItem('support:' + profile.email)) || []
  const files = {}
  for (const file of attachments(projects)) {
    const data = await get(file.id)
    if (!data) throw Error('An attachment is missing from this browser.')
    files['attachments/' + file.id + '-' + file.name.replaceAll(/[\\/]/g,'_')] = new Uint8Array(await data.arrayBuffer())
  }
  files['ProjectDraft.json'] = strToU8(JSON.stringify({ profile, projects, support }, null, 2))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([zipSync(files,{level:0})],{type:'application/zip'}))
  link.download = 'ProjectDraft-data.zip'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

export default function Settings({ user, projects, project, create, update, logout, signedOut }) {
  const [tab, select] = useState('Profile')
  const [confirm, type] = useState('')
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const key = 'profile:' + user.email
  const profile = {
    name:user.name, contact:user.contact || user.email,
    college:user.college || project?.college || 'Riverside College of Engineering',
    department:user.department || project?.department || departments[0],
  }
  function save(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    data.name = data.name.trim()
    data.college = data.college.trim()
    if (!data.name || !data.college) return setNotice('Enter a name and college.')
    try {
      localStorage.setItem(key, JSON.stringify(data))
      update({...user,...data})
      setNotice('Changes saved in this browser.')
    } catch { setNotice('Could not save changes. Check browser storage.') }
  }
  async function download() {
    setBusy(true)
    setStatus('')
    try { await exportData({...profile,email:user.email},projects) }
    catch { setStatus('Could not prepare the download. Check your saved attachments and storage.') }
    finally { setBusy(false) }
  }
  async function remove(event) {
    event.preventDefault()
    if (confirm !== 'DELETE' || busy) return
    setBusy(true)
    setStatus('')
    let deleted = false
    try {
      const response = await fetch('/api/delete-account', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({confirm,email:user.email}),
      })
      if (!response.ok) throw Error()
      deleted = true
      for (const item of [key,'drafts:'+user.email,'support:'+user.email,'notifications:'+user.email]) localStorage.removeItem(item)
      await delMany(attachments(projects).map(f=>f.id))
      signedOut()
    } catch {
      if (deleted) {
        window.alert('Account removed. Some browser data could not be cleared.')
        signedOut()
      } else setStatus('Unable to delete this account. Sign in again and retry.')
    } finally { setBusy(false) }
  }
  return <section className="settings">
    <div className="welcome">
      <div><h1>Settings</h1><p>Manage your profile, account, and privacy{project?.title && <> for <b>{project.title}</b></>}.</p></div>
      <button className="solid" onClick={()=>create()}>＋ Create Project</button>
    </div>
    <div className="settings-tabs" role="group" aria-label="Settings sections">
      {['Profile','Account','Privacy'].map(name=>
        <button key={name} aria-pressed={tab===name} onClick={()=>{select(name);type('');setStatus('')}}>
          <Glyph name={name}/>{name}
        </button>)}
    </div>
    <div className="settings-grid">
      <section className="box" hidden={tab!=='Profile'}>
        <Heading title="Profile">Update your personal and academic details.</Heading>
        <form onSubmit={save} onChange={()=>setNotice('')}>
          <label>Name<input required maxLength={80} name="name" defaultValue={profile.name}/></label>
          <label>Contact email<input required type="email" name="contact" defaultValue={profile.contact}/></label>
          <label>College<input required name="college" list="colleges" defaultValue={profile.college}/></label>
          <datalist id="colleges">{[...new Set(['Riverside College of Engineering','Greenfield Engineering College',...projects.map(p=>p.college).filter(Boolean)])].map(c=><option key={c} value={c}/>)}</datalist>
          <label>Department<select name="department" defaultValue={profile.department}>
            {departments.map(d=><option key={d}>{d}</option>)}
          </select></label>
          <button className="solid">Save changes</button>
          {notice && <p role="status">{notice}</p>}
        </form>
      </section>
      {tab!=='Profile' && <section className="box">
        <Heading title="Account">Manage your sign-in and session.</Heading>
        <h3>Sign-in email</h3><p>{user.email}</p>
        <p>Your contact email can be changed under Profile. Your sign-in email stays the same.</p>
        <h3>Saved projects</h3><p>{projects.length} in this browser</p>
        <button className="solid" onClick={logout}>Log out</button>
      </section>}
      <section className="box privacy" hidden={tab==='Account'}>
        <Heading title="Privacy">Control your data and account information.</Heading>
        <div className="privacy-item">
          <Glyph name="Download"/>
          <div><h3>Download my data</h3><p>Get a copy of your saved projects, attachments, profile and support requests.</p></div>
          <button onClick={download} disabled={busy}><Glyph name="Download"/>Download</button>
        </div>
        <div className="privacy-item danger">
          <Glyph name="Delete"/>
          <div><h3>Delete account</h3>
            <p>Remove this account and its saved data in this browser{project?.title && <> including <b>{project.title}</b></>}. This cannot be undone.</p>
            {user.email===demo.email && <p>The demo login resets when the server restarts.</p>}
          </div>
          <form onSubmit={remove}>
            <label>Confirm deletion
              <span>Type DELETE to confirm you want to delete your account.</span>
              <input value={confirm} autoComplete="off" placeholder="Type DELETE" onChange={e=>type(e.target.value)}/>
            </label>
            <button className="solid" disabled={confirm!=='DELETE'||busy}><Glyph name="Delete"/>Delete account</button>
          </form>
        </div>
        {status && <p role="alert">{status}</p>}
      </section>
    </div>
  </section>
}

