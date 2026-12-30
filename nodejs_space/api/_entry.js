require('reflect-metadata');
const { AppModule } = require('../dist/app.module');
const { hydrateSecretsFromSupabase } = require('../dist/secrets/hydrate-secrets');
module.exports = { AppModule, hydrateSecretsFromSupabase };
