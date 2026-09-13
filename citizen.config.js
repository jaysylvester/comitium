export default {
  citizen: {
    development: {
      watcher: {
        interval: 500,
        usePolling: true
      }
    },
    http: {
      hostname: '',
      port: 8080
    },
    https: {
      secureCookies: true
    },
    layout: {
      controller: '+_layout'
    },
    logs: {
      watcher: {
        interval: 60000,
        usePolling: process.env.NODE_ENV === 'development'
      }
    },
    sessions: {
      enabled: true
    },
    templateEngine: 'pug'
  },
  comitium: {
    mode: {
      status: 'online',
      moderatorBypass: true,
      message: 'The forum is offline for maintenance. We\'ll be back up soon.'
    },
    directories: {
      upload: '/tmp'
    },
    site: {
      name: 'Comitium',
      url: 'https://dev.comitium.com/'
    },
    basePath: '/',
    baseUrl: 'https://dev.comitium.com/',
    staticAssetUrl: '',
    email: 'Comitium Admin <admin@comitium.com>',
    reportEmail: 'admin@comitium.com',
    themes: {
      'Comitium Dark': {
        name: 'Comitium Dark',
        path: {
          css: 'comitium-dark',
          js: 'comitium-light',
          images: 'comitium-dark'
        }
      },
      'Comitium Light': {
        name: 'Comitium Light',
        path: {
          css: 'comitium-light',
          js: 'comitium-light',
          images: 'comitium-light'
        }
      }
    },
    copy: {
      discussionsIntro: 'Welcome to the Comitium forums. Join an existing discussion or start one of your own.',
      editorIntro: 'This editor uses Markdown syntax, which makes it easy to add formatting like *italics*, **bold**, and lists:\n\n- https://duckduckgo.com\n- https://google.com\n- https://bing.com\n\nPreview this post to see the results.\n\nFor more details, see [this Markdown demo](https://markdown-it.github.io/).',
      footerOutro: 'Powered by Comitium.'
    },
    db: {
      host: 'db',
      port: 5432,
      database: process.env.DB_DATABASE || 'comitium',
      user: process.env.DB_USER || 'comitium',
      max: 100
    },
    mail: {
      service: 'SendGrid',
      auth: {
        user: 'apikey'
      }
    },
    userActivation: true
  }
}
