const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const source = path.join(root, 'projects', 'cita-bonita', 'dist')
const destination = path.join(root, 'public', 'para-ti', 'cita')

fs.mkdirSync(destination, { recursive: true })
fs.cpSync(source, destination, { recursive: true })
const version = fs.readFileSync(path.join(root, 'projects', 'cita-bonita', 'VERSION'), 'utf8').trim()
console.log(`Invitación v${version} preparada en public/para-ti/cita/ (/portafolio/para-ti/cita/).`)
