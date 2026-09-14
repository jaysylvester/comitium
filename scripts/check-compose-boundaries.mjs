#!/usr/bin/env node

import childProcess from 'node:child_process'

const render = (command, args, environment = process.env) => {
  const result = childProcess.spawnSync(command, args, {
    encoding: 'utf8',
    env: environment
  })

  if ( result.status !== 0 ) {
    process.stderr.write(result.stderr)
    process.exit(result.status || 1)
  }

  return JSON.parse(result.stdout)
}

const development = render('./scripts/dev', ['compose', 'config', '--format', 'json'])
const production = render('docker', [
  'compose',
  '--env-file', '.env',
  '-p', 'comitium',
  '-f', 'compose.yaml',
  '-f', 'compose.production.yaml',
  'config',
  '--format', 'json'
], {
  ...process.env,
  DB_PASSWORD_FILE: '/tmp/comitium-db-password',
  MAIL_AUTH_PASS_FILE: '/tmp/comitium-mail-password',
  PRODUCTION_CERT_DIRECTORY: '/tmp/comitium-certificates'
})
const forbidden = new Set([
  'DB_ADMIN_PASSWORD',
  'DB_ADMIN_PASSWORD_FILE',
  'POSTGRES_PASSWORD',
  'POSTGRES_PASSWORD_FILE'
])

for ( const [deployment, compose] of Object.entries({ development, production }) ) {
  for ( const serviceName of ['app', 'assets', 'proxy'] ) {
    const service = compose.services[serviceName] || {}
    const environment = service.environment || {}
    const leaked = Object.keys(environment).filter(key => forbidden.has(key))
    const adminSecrets = (service.secrets || [])
      .map(secret => typeof secret === 'string' ? secret : secret.source)
      .filter(secret => /admin/i.test(secret))

    if ( leaked.length || adminSecrets.length ) {
      console.error(deployment + ' ' + serviceName + ' receives a database administrator credential.')
      process.exit(1)
    }
  }
}

for ( const [deployment, compose] of Object.entries({ development, production }) ) {
  const database = compose.services.db || {}
  const databaseEnvironment = database.environment || {}
  const databaseSecrets = (database.secrets || [])
    .map(secret => typeof secret === 'string' ? secret : secret.source)

  if (
    Object.keys(databaseEnvironment).some(key => key === 'POSTGRES_PASSWORD' || key === 'POSTGRES_PASSWORD_FILE')
    || databaseSecrets.some(secret => /admin/i.test(secret))
    || Object.keys(compose.secrets || {}).some(secret => /admin/i.test(secret))
  ) {
    console.error(deployment + ' retains a database administrator credential source.')
    process.exit(1)
  }

  if ( databaseEnvironment.DB_USER === databaseEnvironment.POSTGRES_USER ) {
    console.error(deployment + ' uses the PostgreSQL bootstrap administrator as the application role.')
    process.exit(1)
  }
}

const productionNames = {
  project: production.name,
  database: production.services.db?.environment?.POSTGRES_DB,
  logs: production.volumes['app-logs']?.name,
  avatars: production.volumes['avatar-data']?.name,
  postgres: production.volumes['postgres-data']?.name
}

for ( const [resource, name] of Object.entries(productionNames) ) {
  if ( typeof name === 'string' && name.toLowerCase().includes('production') ) {
    console.error('Production ' + resource + ' name repeats the deployment environment: ' + name)
    process.exit(1)
  }
}

console.log('Compose credential boundaries passed for development and provisional production.')
