import credentials from '../credentials.json'

const TOKEN_KEY = 'auth_token'
const USER_KEY = 'auth_user'

function base64UrlEncode(str) {
  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/')
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4))
  return atob(padded + pad)
}

function randomTokenPart() {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

async function signJwt(payload) {
  const header = { alg: 'HS256', typ: 'JWT' }
  const data = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(payload))}`
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode('clave-local-facturacion'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data))
  const signature = base64UrlEncode(String.fromCharCode(...new Uint8Array(sig)))
  return `${data}.${signature}`
}

export async function login(username, password) {
  await new Promise((r) => setTimeout(r, 400))
  const user = credentials.users.find(
    (u) => u.username === username && u.password === password,
  )
  if (!user) {
    return { success: false, message: 'Usuario o contraseña incorrectos' }
  }
  const now = Math.floor(Date.now() / 1000)
  const token = await signJwt({
    sub: user.username,
    name: user.name,
    random: randomTokenPart(),
    iat: now,
    exp: now + 8 * 60 * 60,
  })
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify({ username: user.username, name: user.name }))
  return { success: true }
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

function decodePayload(token) {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    return JSON.parse(base64UrlDecode(parts[1]))
  } catch {
    return null
  }
}

export function isAuthenticated() {
  const token = getToken()
  if (!token) return false
  const payload = decodePayload(token)
  if (!payload) return false
  return payload.exp * 1000 > Date.now()
}
