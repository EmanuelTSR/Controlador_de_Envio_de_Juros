const {test}=require('node:test');
const assert=require('node:assert/strict');
const {localRequestOrigin,codespaceOrigin,originGuard}=require('../src/server');
function request(options={}, env={}) {
  const {method,host,origin,site,json,...extra}={method:'PATCH',host:'localhost:3000',origin:'http://localhost:3000',site:'same-origin',json:true,...options};
  const headers={host,origin,'sec-fetch-site':site,...extra};
  let status=200,body,passed=false;
  const req={method,get:key=>headers[key],is:type=>json&&type==='application/json'};
  const res={set(){},status(s){status=s;return this;},json(b){body=b;return this;}};
  originGuard(req,res,()=>{passed=true;},env);
  return {status,body,passed};
}
test('operações POST, PUT e PATCH no localhost e 127.0.0.1',()=>{
  for(const method of ['POST','PUT','PATCH'])for(const host of ['localhost:3000','127.0.0.1:3000'])assert.equal(request({method,host,origin:'http://'+host}).passed,true);
});
test('porta da autoridade real, inclusive porta local alternativa e HTTP padrão',()=>{
  for(const host of ['localhost:5173','127.0.0.1:4080','localhost','localhost:80','[::1]:3000'])assert.equal(request({host,origin:new URL('http://'+host).origin}).passed,true);
});
test('nega origens externas, opacas, portas diferentes e protocolo incompatível',()=>{
  for(const origin of ['https://externo.example','null','http://localhost:5500','http://127.0.0.1:3000','https://localhost:3000',''])assert.equal(request({origin}).status,403);
});
test('nega fetch cross-site e same-site de outra origem mesmo sem cabeçalho Origin',()=>{
  for(const site of ['cross-site','same-site'])assert.equal(request({site,origin:undefined}).status,403);
  assert.equal(request({site:'cross-site',origin:'http://localhost:3000'}).status,403);
});
test('nega host não local, cabeçalho encaminhado não confiável e autoridade inválida',()=>{
  for(const host of ['externo.example:3000','localhost.evil.example','127.0.0.1:99999','localhost:3000/','localhost@evil.example']){
    assert.equal(localRequestOrigin(host),null);
    assert.equal(request({method:'GET',host,'x-forwarded-host':'localhost:3000'}).status,403);
  }
});
test('permite consulta local e requisição local sem Origin; exige JSON nas mutações',()=>{
  assert.equal(request({method:'GET',json:false}).passed,true);
  assert.equal(request({origin:undefined,site:undefined}).passed,true);
  assert.equal(request({json:false}).status,415);
});

const cs={CODESPACES:'true',CODESPACE_NAME:'maestro-test-123',GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:'app.github.dev',PORT:'3000'};
const remote='https://maestro-test-123-3000.app.github.dev';
test('Codespaces: reproduz o log HTTPS localhost e permite mutações JSON',()=>{
  for(const method of ['POST','PUT','PATCH']) assert.equal(request({method,origin:'https://localhost:3000'},cs).passed,true);
});
test('Codespaces: endereço encaminhado específico, host local ou remoto',()=>{
  assert.equal(codespaceOrigin(cs),remote);
  for(const host of ['localhost:3000','maestro-test-123-3000.app.github.dev','maestro-test-123-3000.app.github.dev:443']) assert.equal(request({host,origin:remote},cs).passed,true);
});
test('Codespaces: outros codespaces, portas e origens externas continuam bloqueados',()=>{
  for(const origin of ['https://other-3000.app.github.dev','https://maestro-test-123-3001.app.github.dev','https://localhost:3001','https://localhost.evil.com','null']) assert.equal(request({origin},cs).status,403);
  assert.equal(request({host:'other-3000.app.github.dev',origin:remote},cs).status,403);
});
test('Codespaces: bloqueia cross-site, HTTPS sem same-origin e cabeçalhos encaminhados forjados',()=>{
  for(const site of ['cross-site','same-site',undefined]) assert.equal(request({origin:'https://localhost:3000',site},cs).status,403);
  assert.equal(request({origin:'https://evil.example','x-forwarded-proto':'https','x-forwarded-host':'evil.example'},cs).status,403);
  assert.equal(request({origin:'https://localhost:3000',json:false},cs).status,415);
});
