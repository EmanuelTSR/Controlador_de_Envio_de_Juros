'use strict';
const crypto=require('node:crypto');
const TEST_EMAIL='nunesalmeidae@gmail.com';
const rules=require('./responsabilidade');
const {fail}=require('../database');
const str=v=>String(v??'').trim();
const norm=v=>str(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ');
const code=v=>norm(v).replace(/^(\d+)\.0+$/,'$1').replace(/^0+(?=\d+$)/,'');
const filial=v=>code(str(v).split('-')[0]);
const day=v=>{const s=str(v).slice(0,10);return /^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s?s:'';};
const num=v=>{if(v===''||v==null)return null;let s=str(v);if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=Number(s);return Number.isFinite(n)&&Math.abs(n)<=1e10?Math.round(n*100):null;};
const titleKey=r=>JSON.stringify([filial(r.branch),code(r.prefix),code(r.nf),code(r.installment),norm(r.type),norm(r.vendor),day(r.paid)]);
const validId=v=>/^\d+$/.test(code(v))&&Number(code(v))>0?code(v):'';
function index(rows,key){const m=new Map();for(const r of rows){const k=key(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r);}return m;}
function cleanFluig(r){return {launch:rules.date(r.launch),process_end:rules.dateTime(r.process_end),stages:rules.cleanStages(r.stages),id:validId(r.id),name:str(r.name).slice(0,500),sector:str(r.sector).slice(0,500),status:str(r.status).slice(0,100),vendor:code(r.vendor).slice(0,100),nf:code(r.nf).slice(0,100),branch:str(r.branch).slice(0,100)};}
function run(input,base=[],existing=[],{groupTest=false}={}){
 for(const k of ['baixas','titulos','fluig'])if(!Array.isArray(input?.[k])||input[k].length>30000||input[k].some(r=>!r||typeof r!=='object'||Array.isArray(r)))fail('Relatório inválido ou acima de 30.000 linhas: '+k);
 if(!input.baixas.length||!input.titulos.length)fail('Informe os dois relatórios do Protheus.');
 const fresh=input.fluig.map(cleanFluig).filter(r=>r.id);
 const fm=index(fresh,r=>r.id);const bm=index(base.map(cleanFluig),r=>r.id);for(const [k,v] of fm)bm.set(k,v);
 const allFluig=[...bm.values()].flat();const tm=index(input.titulos,titleKey);const fallback=index(allFluig.filter(r=>r.vendor&&r.nf),r=>JSON.stringify([filial(r.branch),r.vendor,r.nf]));
 const prior=new Map(existing.filter(r=>r.source_key).map(r=>[r.source_key,r]));
 const candidates=[];let ignored=0,invalid=0;const seen=new Map();
 for(const b of input.baixas){const interest=num(b.interest);if(interest===null){invalid++;continue;}if(interest<=0){ignored++;continue;}
  const original=num(b.original),payment=num(b.payment),paid=day(b.paid);const k=titleKey(b);const key=crypto.createHash('sha256').update(JSON.stringify([k,norm(b.bordero),norm(b.cc),norm(b.bank),norm(b.agency),norm(b.account),norm(b.origin),norm(b.motive),norm(b.history)])).digest('hex');
  const notes=[];let kind='',id='',name='',sector='',suggestion=null;
  const titles=tm.get(k)||[];
  if(!str(b.nf)||!str(b.vendor)||!paid){kind='dados_invalidos';notes.push('Identificação do título ou data de baixa incompleta.');}
  else if(titles.length===0){kind='titulo_nao_localizado';notes.push('Título não localizado no FINA750.');}
  else if(titles.length>1){kind='titulo_ambiguo';notes.push('Mais de um título corresponde à chave; conferir manualmente.');}
  else if(!(id=validId(titles[0].fluig))){kind='sem_fluig';notes.push('Título localizado sem código Fluig. Caso especial.');}
  else {const f=bm.get(id)||[];if(!f.length){kind='fluig_pendente';notes.push('Código Fluig ausente na base importada.');}else if(f.length!==1){kind='fluig_ambiguo';notes.push('Solicitação repetida na base.');}else if(!norm(f[0].status)||/CANCEL/.test(norm(f[0].status))){kind='fluig_invalido';notes.push('Situação da solicitação ausente ou cancelada.');}else if(!f[0].name||!f[0].sector){kind='fluig_incompleto';name=f[0].name;sector=f[0].sector;notes.push('Nome ou setor não informado no Fluig.');}else{kind='conciliado';name=f[0].name;sector=f[0].sector;}}
  if(kind==='titulo_nao_localizado'){const f=fallback.get(JSON.stringify([filial(b.branch),code(b.vendor),code(b.nf)]))||[];if(f.length===1){suggestion={id:f[0].id,name:f[0].name,sector:f[0].sector};notes.push('Sugestão não confirmada por filial/fornecedor/NF: Fluig '+f[0].id+'; '+f[0].name+'; '+f[0].sector+'.');}}
  const financial=original!==null&&payment!==null&&original>=0&&payment>=0&&payment-original===interest;
  if(!financial)notes.push('Diferença entre total baixado e original não corresponde a Jur/Multa. Conferir retenções, descontos ou outras diferenças.');
  const duplicate=prior.has(key)||existing.some(r=>!r.source_key&&norm(r.supplier)===norm(b.supplier)&&code(r.nf)===code(b.nf)&&r.paid===paid&&Math.round(r.interest*100)===interest);
  if(duplicate)notes.push('Possível lançamento já cadastrado; não será incluído novamente.');
  const matched=kind==='conciliado'?(bm.get(id)||[])[0]:null;
  const due=groupTest?day(b.due):'';
  if(groupTest)notes.push(due?'TESTE: vencimento do FINR190 (Vencto), não confirmado no boleto.':'TESTE: vencimento FINR190 ausente ou inválido.');
  const entry={launch:matched?.launch||'',process_end:matched?.process_end||'',stages:matched?.stages||[],link_confirmed:!!matched,source_key:key,source_kind:kind,name,email:groupTest?TEST_EMAIL:'',sector,due,paid,nf:str(b.nf),supplier:str(b.supplier),original:original===null?null:original/100,payment:payment===null?null:payment/100,interest:interest/100,fluig:id,note:notes.join(' | '),suggestion,financial,duplicate,blocked:!str(b.supplier)||!str(b.nf)||!paid||original===null||payment===null||original<0||payment<0};
  if(seen.has(key)){entry.blocked=true;seen.get(key).blocked=true;entry.note+=' | Chave repetida no relatório: revisar ambas as baixas.';seen.get(key).note+=' | Chave repetida no relatório: revisar ambas as baixas.';}else seen.set(key,entry);
  candidates.push(entry);
 }
 return {rows:candidates,stats:{baixas:input.baixas.length,ignored,invalid,fluig:bm.size,juros:candidates.length,total:candidates.reduce((a,r)=>a+Math.round(r.interest*100),0)/100,conciliados:candidates.filter(r=>r.source_kind==='conciliado').length,duplicados:candidates.filter(r=>r.duplicate).length,blocked:candidates.filter(r=>r.blocked).length},fresh};
}
module.exports={run,cleanFluig,TEST_EMAIL};
