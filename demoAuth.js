import { demo } from './src/demo.js'
import { randomBytes, scryptSync, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)

// Local UI demo only. Accounts expire when the Vite process exits.
export function installDemo(server) {
  const salt = randomBytes(16)
  const accounts = new Map([[demo.email, {
    name: 'Student', salt, hash: scryptSync(demo.password, salt, 64),
  }]])
  const sessions = new Map()
  server.middlewares.use('/api', async (req, res, next) => {
    if (!['/login', '/signup', '/session', '/logout', '/delete-account'].includes(req.url)) return next()
    function reply(status, body) {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(body))
    }
    if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
      return reply(400, { error: 'Expected a JSON form.' })
    }
    res.setHeader('Cache-Control', 'no-store')
    const token = req.headers.cookie?.match(/(?:^|; )draftSession=([a-f0-9]+)/)?.[1]
    if (req.url === '/session') {
      const email = sessions.get(token)
      return reply(200, { name: accounts.get(email)?.name, email })
    }
    if (req.url === '/logout') {
      sessions.delete(token)
      res.setHeader('Set-Cookie', 'draftSession=; Max-Age=0; Path=/api; HttpOnly; SameSite=Strict')
      return reply(200, {})
    }
    try {
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 8192) return reply(413, { error: 'Form too long.' })
      }
      const data = JSON.parse(body)
      if (req.url === '/delete-account') {
        const owner = sessions.get(token)
        if (!owner || owner !== data.email || data.confirm !== 'DELETE') {
          return reply(403, { error: 'Account confirmation required.' })
        }
        accounts.delete(owner)
        for (const [id, email] of sessions) {
          if (email === owner) sessions.delete(id)
        }
        res.setHeader('Set-Cookie', 'draftSession=; Max-Age=0; Path=/api; HttpOnly; SameSite=Strict')
        return reply(200, {})
      }
      const email = data.email.trim().toLowerCase()
      const password = data.password
      if (!/^\S+@\S+$/.test(email) || typeof password !== 'string') throw Error()
      if (req.url === '/signup') {
        const name = data.name.trim()
        if (!name || name.length > 80) return reply(400, { error: 'Enter your name.' })
        if (password.length < 8) return reply(400, { error: 'Use at least 8 characters.' })
        const salt = randomBytes(16)
        const hash = await derive(password, salt, 64)
        if (accounts.has(email)) return reply(409, { error: 'Account already exists. Please log in.' })
        accounts.set(email, { name, salt, hash })
        return reply(201, { name })
      }
      const account = accounts.get(email)
      const hash = await derive(password, account?.salt ?? randomBytes(16), 64)
      if (!account || !timingSafeEqual(hash, account.hash)) {
        return reply(401, { error: 'Incorrect email or password.' })
      }
      sessions.delete(token)
      const id = randomBytes(32).toString('hex')
      sessions.set(id, email)
      res.setHeader('Set-Cookie', 'draftSession=' + id + '; Path=/api; HttpOnly; SameSite=Strict')
      reply(200, { name: account.name, email })
    } catch {
      reply(400, { error: 'Please check your details.' })
    }
  })
}


