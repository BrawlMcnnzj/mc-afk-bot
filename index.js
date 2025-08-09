// index.js
require('dotenv').config()
const mineflayer = require('mineflayer')
const http = require('http')

let reconnectTimeout = null

function start() {
  const V = process.env.MC_VERSION
  const bot = mineflayer.createBot({
    host: process.env.MC_HOST || 'nexounivers.aternos.me',
    // dla Aternos port zostaw pusty (SRV z domeny załatwi port)
    port: process.env.MC_PORT ? parseInt(process.env.MC_PORT, 10) : undefined,
    username: process.env.MC_USERNAME || 'AFK_Bot',
    auth: process.env.MC_AUTH || 'offline', // cracked: 'offline', premium: 'microsoft'
    version: (!V || V === 'auto' || V === 'false') ? false : V // auto wykrywanie wersji
  })

  const pass = process.env.AUTHME_PASSWORD // np. 12612bshes
  let authed = false
  const safeChat = (msg) => { try { bot.chat(msg) } catch {} }

  // Wyłapuj podpowiedzi z AuthMe (/register, /login)
  const handleAuthHints = (raw) => {
    const t = String(raw || '').toLowerCase()
    if (!pass || authed) return
    if (/(register|zarejestr|rejestr)/.test(t)) safeChat(`/register ${pass} ${pass}`)
    if (/(login|zaloguj)/.test(t)) safeChat(`/login ${pass}`)
    if (/(zalogowano|logged in|you are now logged in|already authenticated|pomyślnie)/.test(t)) {
      authed = true
      console.log('Zalogowano (AuthMe).')
    }
  }
  bot.on('messagestr', handleAuthHints)
  bot.on('title', (title) => handleAuthHints(title?.text || title))
  bot.on('actionBar', (text) => handleAuthHints(text))

  bot.once('spawn', () => {
    console.log('Bot online.')

    // Pierwsza próba logowania/rejestracji
    if (pass) {
      setTimeout(() => safeChat(`/login ${pass}`), 1200)
      setTimeout(() => { if (!authed) safeChat(`/register ${pass} ${pass}`) }, 3500)
    }

    // Anti-AFK: co X sekund skok/ruch/rozglądanie
    const min = parseInt(process.env.ANTIAFK_MIN || '60', 10)
    const max = parseInt(process.env.ANTIAFK_MAX || '180', 10)

    function antiAfkTick() {
      try {
        const moves = ['forward', 'back', 'left', 'right', null]
        const m = moves[Math.floor(Math.random() * moves.length)]
        if (m) {
          bot.setControlState(m, true)
          setTimeout(() => bot.setControlState(m, false), 400)
        }
        bot.setControlState('jump', true)
        setTimeout(() => bot.setControlState('jump', false), 250)
        bot.look(bot.yaw + (Math.random() - 0.5) * 1.2, bot.pitch + (Math.random() - 0.5) * 0.3, true)
        if (Math.random() < 0.25) bot.swingArm('right')
      } catch (e) {
        console.log('Anti-AFK błąd:', e.message)
      } finally {
        const delay = (min + Math.random() 
