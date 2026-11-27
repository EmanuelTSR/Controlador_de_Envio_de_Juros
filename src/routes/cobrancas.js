const {buildMessage,checkRecipient,send,bearer,verifySender}=require('../services/email');
module.exports=(express,store,cfg)=>{const r=express.Router();
 r.get('/',(_,res)=>res.json(store.charges()));
 r.post('/conexao',async(req,res)=>{if(cfg.mode!=='graph')return res.status(409).json({message:'Modo simulado ativo.'});const profile=await verifySender(cfg,bearer(req.get('authorization')));res.json(profile);});
 r.post('/enviar',async(req,res)=>{
 const token=cfg.mode==='graph'?bearer(req.get('authorization')):null;
 const profile=await verifySender(cfg,token);
 const msg=store.reserve(req.body.items,cfg.mode,rows=>{const message=buildMessage(rows);checkRecipient(cfg,message.to);return message;},profile?.address||null);
 const result=await send(cfg,msg,token);const charge=store.finish(msg.id,result.status,result.error);
 res.status(['accepted','simulated'].includes(result.status)?200:502).json({charge,message:result.error||(result.status==='accepted'?'Graph aceitou a solicitação; entrega não confirmada.':'Envio simulado; nenhum e-mail enviado.')});});return r;};
