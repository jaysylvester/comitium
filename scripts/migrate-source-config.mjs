#!/usr/bin/env node

import fs from 'node:fs'
import path from 'node:path'

const sourcePath = process.argv[2]

if ( !sourcePath ) {
  console.error('Usage: node scripts/migrate-source-config.mjs /protected/path/to/comitium.json')
  process.exit(1)
}

for ( const target of ['.env'] ) {
  if ( fs.existsSync(target) ) {
    console.error('Refusing to overwrite existing ' + path.resolve(target))
    process.exit(1)
  }
}

const source = JSON.parse(fs.readFileSync(sourcePath, 'utf8'))
const comitium = source.comitium
const quote = (value) => JSON.stringify(String(value))

if ( !comitium?.db?.password ) {
  throw new Error('Source configuration does not contain comitium.db.password')
}

const appEnvironment = [
  'NODE_ENV=development',
  'BROWSERSYNC_ORIGIN=https://dev.comitium.com',
  'DB_DATABASE=' + quote(comitium.db.database || 'comitium'),
  'DB_USER=' + quote(comitium.db.user || 'comitium'),
  'DB_PASSWORD=' + quote(comitium.db.password),
  'POSTGRES_IMAGE=postgres:17-bookworm',
  'POSTGRES_INITDB_ARGS=' + quote('--encoding=UTF8 --locale=en_US.UTF-8'),
  'POSTGRES_TIMEZONE=US/Eastern',
  'POSTICO_PORT=5433',
  'GULP_USE_POLLING=true',
  'GULP_POLLING_INTERVAL=500',
  ''
].join('\n')

fs.writeFileSync('.env', appEnvironment, { flag: 'wx', mode: 0o600 })

console.log('Created protected .env without copying mail or database administrator credentials.')
