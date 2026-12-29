import './Header.css'

export default function Header() {
  return (
    <header className="site-header">
      <div className="brand-line">
        <a className="brand-home" href="#home" aria-label="ProjectDraft home"><strong>
          <svg viewBox="0 0 40 32" aria-hidden="true">
            <path fill="currentColor" d="M0 9 20 1 40 9 20 17Z"/>
            <path fill="none" stroke="currentColor" strokeWidth="2.6" d="M4 11v6l16 7 16-7"/>
            <path fill="none" stroke="#09aa98" strokeWidth="2.6" d="M4 18v5l16 7 16-7"/>
          </svg>
          Project<span>Draft</span>
        </strong></a>
        <div>Student Academic Document Platform</div>
      </div>
      <FeatureLine />
    </header>
  )
}

export function FeatureLine() {
  return (
      <div className="features">
        <span>Organize Research</span>
        <span>Upload Documents</span>
        <span>Use Templates</span>
        <span>Draft Academic Papers</span>
      </div>
  )
}

