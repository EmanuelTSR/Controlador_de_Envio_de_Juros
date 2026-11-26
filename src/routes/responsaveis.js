module.exports=(express,store)=>{const r=express.Router();r.get('/',(_,res)=>res.json(store.responsibles()));return r;};
