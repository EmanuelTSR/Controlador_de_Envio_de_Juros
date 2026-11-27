const path = require('node:path');

// Keep the listener on loopback. Codespaces may terminate HTTPS before
// forwarding HTTP to this server. Never trust X-Forwarded-* headers.
function localRequestOrigin(host) {
  if (typeof host !== 'string' || !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host)) return null;
  try { return new URL(`http://${host}`).origin; } catch { return null; }
}

function codespaceOrigin(env = process.env) {
  if (env.CODESPACES !== 'true') return null;
  const name = env.CODESPACE_NAME || '';
  const domain = env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN || 'app.github.dev';
  const port = Number(env.PORT || 3000);
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(name) || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(domain) || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  return new URL(`https://${name}-${port}.${domain}`).origin;
}

function originGuard(req, res, next, env = process.env) {
  res.set('Cache-Control', 'no-store');
  const host = req.get('host');
  const origin = req.get('origin');
  const site = req.get('sec-fetch-site');
  const local = localRequestOrigin(host);
  const remote = codespaceOrigin(env);
  const remoteHost = remote && new URL(remote).host;
  const isRemoteHost = Boolean(remoteHost && typeof host === 'string' && [remoteHost, `${remoteHost}:443`].includes(host.toLowerCase()));
  const expected = [];
  if (local) {
    expected.push(local);
    if (env.CODESPACES === 'true') {
      // Preserve the authority/port when switching scheme (including :80).
      expected.push(new URL(`https://${host}`).origin);
      if (remote) expected.push(remote);
    }
  } else if (isRemoteHost) expected.push(remote);
  const readOnly = ['GET', 'HEAD'].includes(req.method);
  const blocked = !expected.length || (!readOnly && (
    (site && !['same-origin', 'none'].includes(site)) ||
    (origin !== undefined && !expected.includes(origin)) ||
    (origin !== undefined && origin !== local && site !== 'same-origin')
  ));
  if (blocked) {
    console.warn('[MAESTRO] Origem bloqueada:', JSON.stringify({ host, origin, site, expected }));
    return res.status(403).json({ message: 'Origem não permitida. Abra o MAESTRO pelo endereço local ou pela porta privada do seu Codespace.' });
  }
  if (!readOnly && !req.is('application/json')) {
    return res.status(415).json({ message: 'Use application/json.' });
  }
  next();
}

function start() {
  const express = require('express');
  const { createStore } = require('./database');
  const { config, publicConfig } = require('./services/email');
  const cfg = config({...process.env, EMAIL_MODE: 'mock', GRAPH_ALLOW_REAL: 'false'});
  const root = path.join(__dirname, '..');
  const batchTest = process.env.MAESTRO_BATCH_TEST === '1';
  const groupTest = batchTest || process.env.MAESTRO_GROUP_TEST === '1';
  const seed = !groupTest && process.env.DEMO_SEED === '1' ? require('./seed.json') : [];
  const store = createStore(path.join(root, 'data', batchTest ? 'maestro-teste-lote-v132.db' : groupTest ? 'maestro-teste-agrupamento-v131.db' : process.env.MAESTRO_DEMO === '1' ? 'maestro-demo-v13.db' : 'maestro.db'), seed, undefined, {groupTest,batchTest});
  store.recover();
  const app = express();
  app.disable('x-powered-by');
  app.use((req,res,next)=>{res.set('Referrer-Policy','no-referrer');res.set('X-Content-Type-Options','nosniff');next();});
  app.use('/api', (req, res, next) => originGuard(req, res, next));
  app.use(express.json({ limit: '12mb' }));
  app.post('/api/conciliacao/previa',(req,res)=>res.json(store.native(req.body)));
  app.post('/api/conciliacao/importar',(req,res)=>res.status(201).json(store.native(req.body,true)));
  app.get('/api/config', (_, res) => res.json({...publicConfig(cfg),groupTest,batchTest,testEmail:groupTest?require('./services/conciliacao').TEST_EMAIL:null}));
  app.use('/api/lancamentos', require('./routes/lancamentos')(express, store));
  app.use('/api/responsaveis', require('./routes/responsaveis')(express, store));
  if(groupTest)app.post('/api/cobrancas/enviar',(_,res)=>res.status(409).json({message:'Teste de agrupamento: envio bloqueado, inclusive simulado.'}));
  app.use('/api/cobrancas', require('./routes/cobrancas')(express, store, cfg));
  app.use('/api', (_, res) => res.status(404).json({ message: 'Rota não encontrada.' }));
  app.use(express.static(path.join(root, 'public'), {setHeaders(res){res.setHeader('Cache-Control','no-store');}}));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status >= 400 && err.status < 600 ? err.status : 500;
    if (status === 500) console.error('Erro interno:', err.message);
    res.status(status).json({ message: status === 500 ? 'Erro interno. Consulte o terminal.' : err.message });
  });
  const port = Number(process.env.PORT || 3000);
  return app.listen(port, '127.0.0.1', function () {
    console.log(`MAESTRO 1.3.2 — http://127.0.0.1:${this.address().port} | Email: ${cfg.mode} | escuta local`);
    if (process.env.CODESPACES === 'true') console.log(`Codespaces: ${codespaceOrigin() || 'abra pela aba PORTS'} | mantenha a porta privada`);
  });
}

if (require.main === module) start();
module.exports = { localRequestOrigin, codespaceOrigin, originGuard };
