const SUPABASE_URL=process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY=process.env.SUPABASE_SERVICE_ROLE_KEY;
module.exports=async function handler(req,res){
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
  if(req.method==='OPTIONS')return res.status(204).end();
  if(req.method==='GET')return res.status(200).json({publicKey:process.env.VAPID_PUBLIC_KEY||''});
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  if(!SUPABASE_URL||!SERVICE_KEY)return res.status(503).json({error:'Push storage is not configured'});
  try{const {subscription,times,timezone}=req.body||{};if(!subscription?.endpoint||!subscription?.keys?.p256dh||!subscription?.keys?.auth||!Array.isArray(times)||times.length!==6)return res.status(400).json({error:'Invalid subscription or prayer times'});
    const r=await fetch(SUPABASE_URL+'/rest/v1/azaan_push_subscriptions?on_conflict=endpoint',{method:'POST',headers:{apikey:SERVICE_KEY,Authorization:'Bearer '+SERVICE_KEY,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({endpoint:subscription.endpoint,subscription,times,timezone:timezone||'Europe/Berlin',enabled:true,updated_at:new Date().toISOString()})});
    if(!r.ok){const msg=await r.text();console.error('Supabase push save:',msg);return res.status(502).json({error:'Could not save push subscription'})}return res.status(200).json({ok:true});
  }catch(e){console.error(e);return res.status(500).json({error:'Unexpected server error'})}
};