const {fail}=require('../database');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function buildMessage(rows){return {to:rows[0].email,subject:'Solicitação de esclarecimentos — juros em pagamentos',html:`<p>Olá, ${esc(rows[0].name)}.</p><p>Identificamos juros nos lançamentos de alguns pagamentos sob sua responsabilidade.</p><p>Solicitamos, por gentileza, esclarecimentos sobre as seguintes ocorrências:</p><table style="border-collapse:collapse" border="1" cellpadding="7"><thead><tr><th>Fornecedor</th><th>NF</th><th>Fluig</th><th>Valor do pagamento</th><th>Valor dos juros</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.supplier)}</td><td>${esc(r.nf)}</td><td>${esc(r.fluig||'—')}</td><td>${money(r.payment)}</td><td>${money(r.interest)}</td></tr>`).join('')}</tbody></table><p><strong>Total de juros: ${money(rows.reduce((s,r)=>s+Math.round(r.interest*100),0)/100)}</strong></p><p>Atenciosamente,<br>Setor Financeiro | Med Mais</p>`};}
const guid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const emails=v=>String(v||'').split(/[,;\s]+/).filter(Boolean).map(x=>x.toLowerCase());
function config(env=process.env){
 const mode=env.EMAIL_MODE||'mock';
 if(!['mock','graph'].includes(mode))fail('EMAIL_MODE inválido.');
 if(mode==='graph'&&(env.GRAPH_ALLOW_REAL!=='true'||!guid.test(env.GRAPH_TENANT_ID||'')||!guid.test(env.GRAPH_CLIENT_ID||'')||!emails(env.GRAPH_ALLOWED_SENDERS).length||!emails(env.GRAPH_ALLOWED_RECIPIENTS).length))fail('Graph delegado: configure Tenant ID, Client ID, remetentes e destinatários de teste, e GRAPH_ALLOW_REAL=true.');
 return {mode,env};
}
function checkRecipient(cfg,to){if(cfg.mode==='graph'&&!emails(cfg.env.GRAPH_ALLOWED_RECIPIENTS).includes(to.toLowerCase()))fail('Destinatário não consta na lista de testes autorizados.',403);}
function publicConfig(cfg){return {emailMode:cfg.mode,graph:cfg.mode==='graph'?{tenantId:cfg.env.GRAPH_TENANT_ID,clientId:cfg.env.GRAPH_CLIENT_ID}:null};}
function bearer(header){const m=typeof header==='string'&&header.match(/^Bearer ([^\s,]+)$/i);if(!m||m[1].length>16000)fail('Conecte sua conta Microsoft antes de enviar.',401);return m[1];}
async function verifySender(cfg,token,fetcher=fetch){
 if(cfg.mode==='mock')return null;
 if(!token)fail('Conecte sua conta Microsoft antes de enviar.',401);
 let response,profile;
 try {response=await fetcher('https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName',{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(15000)});if(response.ok)profile=await response.json();}catch{fail('Não foi possível verificar a conta Microsoft. Tente novamente.',502);}
 if(!response.ok)fail(response.status===401?'Conexão Microsoft expirada. Conecte novamente.':response.status===403?'A Microsoft não autorizou a consulta do perfil (User.Read).':'Falha ao verificar a conta Microsoft.',response.status===401?401:response.status===403?403:502);
 const address=String(profile?.mail||profile?.userPrincipalName||'').trim().toLowerCase();
 if(!address||!emails(cfg.env.GRAPH_ALLOWED_SENDERS).includes(address))fail('Esta conta Microsoft não está autorizada como remetente de teste.',403);
 return {address,name:String(profile?.displayName||address)};
}
async function send(cfg,msg,token,fetcher=fetch){
 if(cfg.mode==='mock')return {status:'simulated'};
 if(!token)return {status:'failed',error:'Conexão Microsoft ausente.'};
 try{const res=await fetcher('https://graph.microsoft.com/v1.0/me/sendMail',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({message:{subject:msg.subject,body:{contentType:'HTML',content:msg.html},toRecipients:[{emailAddress:{address:msg.to}}]},saveToSentItems:true}),signal:AbortSignal.timeout(20000)});
 if(res.status===202)return {status:'accepted'};
 const known={400:'Mensagem recusada pelo Graph.',401:'Conexão Microsoft expirada. Conecte novamente.',403:'Envio não autorizado. Verifique Mail.Send e as políticas da organização.',429:'Limite de requisições do Graph. Aguarde antes de tentar novamente.'};
 return {status:res.status>=500||res.status===408?'uncertain':'failed',error:known[res.status]||`Graph HTTP ${res.status}`};
 }catch{return {status:'uncertain',error:'Resposta do Graph não confirmada. Verificar itens enviados antes de qualquer reenvio.'};}
}
module.exports={buildMessage,config,checkRecipient,publicConfig,bearer,verifySender,send};
