'use strict';
// SPA OAuth authorization code + PKCE. Sem client secret, refresh token ou persistência do access token.
const msConnection = (()=>{
 const KEY='maestro.microsoft.pkce.v1';
 const SCOPES='https://graph.microsoft.com/User.Read https://graph.microsoft.com/Mail.Send';
 let settings=null,token=null,expires=0,profile=null;
 const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
 const base=()=>`https://login.microsoftonline.com/${settings.tenantId}/oauth2/v2.0`;
 const redirect=()=>location.origin+'/';
 function configure(cfg){if(settings&&(settings.clientId!==cfg?.clientId||settings.tenantId!==cfg?.tenantId))disconnect();settings=cfg;}
 function disconnect(){token=null;expires=0;profile=null;sessionStorage.removeItem(KEY);}
 function current(){if(!token||Date.now()+30000>=expires){token=null;profile=null;}return profile;}
 function access(){return current()?token:null;}
 async function connect(){
  if(!settings)throw Error('Configure o modo Graph no servidor.');
  if(!crypto.subtle)throw Error('Abra o Codespaces pela porta privada HTTPS.');
  disconnect();const verifier=random(),state=random();
  const challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
  const uri=redirect();sessionStorage.setItem(KEY,JSON.stringify({state,verifier,uri,clientId:settings.clientId,tenantId:settings.tenantId,created:Date.now()}));
  const params=new URLSearchParams({client_id:settings.clientId,response_type:'code',redirect_uri:uri,response_mode:'query',scope:SCOPES,state,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'});
  location.assign(`${base()}/authorize?${params}`);
 }
 async function complete(){
  const query=new URLSearchParams(location.search);
  if(!query.has('code')&&!query.has('error'))return false;
  // Limpa código e erros da barra de endereços antes de qualquer outra operação.
  history.replaceState(null,'',location.pathname);
  let pending;try{pending=JSON.parse(sessionStorage.getItem(KEY)||'null');}finally{sessionStorage.removeItem(KEY);}
  if(!settings||!pending||pending.state!==query.get('state')||pending.uri!==redirect()||pending.clientId!==settings.clientId||pending.tenantId!==settings.tenantId||Date.now()-pending.created>600000)throw Error('Retorno Microsoft inválido ou expirado. Conecte novamente.');
  if(query.has('error'))throw Error('A Microsoft não autorizou a conexão. Verifique o consentimento e as políticas da empresa.');
  const response=await fetch(`${base()}/token`,{method:'POST',body:new URLSearchParams({client_id:settings.clientId,grant_type:'authorization_code',code:query.get('code'),redirect_uri:pending.uri,code_verifier:pending.verifier,scope:SCOPES}),cache:'no-store',credentials:'omit'});
  if(!response.ok){let data={};try{data=await response.json();}catch{}const codes=Array.isArray(data.error_codes)?data.error_codes.filter(Number.isInteger).join(', '):'';throw Error('Falha ao conectar à Microsoft'+(codes?' (AADSTS '+codes+')':'')+'. Confira a URI de retorno cadastrada como SPA.');}
  const data=await response.json();if(!data.access_token||!Number.isFinite(Number(data.expires_in))||Number(data.expires_in)<=30)throw Error('Token Microsoft indisponível.');
  const scopes=String(data.scope||'').toLowerCase().split(/\s+/).map(x=>x.split('/').pop());
  if(!scopes.includes('mail.send')||!scopes.includes('user.read'))throw Error('Autorize Mail.Send e User.Read para conectar.');
  const check=await fetch('/api/cobrancas/conexao',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${data.access_token}`},body:'{}',cache:'no-store'});
  const result=await check.json();if(!check.ok)throw Error(result.message||'Conta não autorizada.');
  token=data.access_token;expires=Date.now()+Number(data.expires_in)*1000;profile=result;return true;
 }
 return {configure,connect,complete,current,access,disconnect,redirect};
})();
