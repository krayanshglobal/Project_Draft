import { FeatureLine } from './Header'
import './Home.css'

const tools = [
  ['Project Reports', 'Create and format project reports', 'M6 2h12l7 7v21H6z M18 2v8h7 M11 15h9 M11 20h9 M11 25h6'],
  ['Research Papers', 'Draft and organize research papers', 'M16 29H4V2h14l6 6v6 M17 2v7h7 M9 13h7 M9 18h3 M26 22a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M26 27l4 4'],
  ['M.Tech Theses', 'Prepare your M.Tech thesis', 'M1 10l15-7 15 7-15 7z M7 13v10q9 7 18 0V13 M30 11v14'],
  ['Similarity Check', 'Check originality and similarity', 'M16 2Q23 6 28 6V15Q28 25 16 30Q4 25 4 15V6Q9 6 16 2Z M11 15l4 4 7-8'],
]

function Wordmark() {
  return <>Project<span>Draft</span></>
}

export default function Home({ route }) {
  return <>
    <header className="home-header" id="home">
      <div className="topbar">
        <a className="wordmark" href="#home">
          <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
            <path d={tools[0][2]} />
            <path stroke="#009b89" strokeWidth="4" d="M17 24l4 4 10-12" />
          </svg>
          <Wordmark />
        </a>
        <nav>
          {['Home', 'Features', 'Students'].map(label => {
            const href = '#' + label.toLowerCase()
            return <a key={label} href={href} aria-current={(route || '#home') === href ? 'location' : undefined}>{label}</a>
          })}
        </nav>
        <div className="actions">
          <a href="#login">Log in</a>
          <a className="filled" href="#signup">Sign up</a>
        </div>
      </div>
      <FeatureLine />
    </header>
    <main className="landing">
      <section id="students">
        <div className="intro">
          <h1><Wordmark /></h1>
          <h2>Academic Document Platform for Students</h2>
          <p>Create, draft and manage your academic documents with ease.</p>
          <a className="filled" href="#signup">Get Started <span aria-hidden="true">→</span></a>
        </div>
      </section>
      <section id="features" aria-label="Features">
        {tools.map(([title, description, path]) =>
          <a className="tool" href="#signup" key={title}>
            <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
              <path d={path} />
            </svg>
            <h2>{title}</h2>
            <p>{description}</p>
            <span aria-hidden="true">→</span>
          </a>
        )}
      </section>
    </main>
  </>
}
