const webpush=require('web-push');
const SUPABASE_URL=process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY=process.env.SUPABASE_SERVICE_ROLE_KEY;
module.exports=async function handler(req,res){
  if(req.method!=='POST'&&req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
  if(!process.env.AZAAN_CRON_SECRET||req.headers.authorization!=='Bearer '+process.env.AZAAN_CRON_SECRET)return res.status(401).json({error:'Unauthorized'});
  if(!SUPABASE_URL||!SERVICE_KEY||!process.env.VAPID_PUBLIC_KEY||!process.env.VAPID_PRIVATE_KEY||!process.env.VAPID_SUBJECT)return res.status(503).json({error:'Push sender is not configured'});
  webpush.setVapidDetails(process.env.VAPID_SUBJECT,process.env.VAPID_PUBLIC_KEY,process.env.VAPID_PRIVATE_KEY);
  try{const r=await fetch(SUPABASE_URL+'/rest/v1/azaan_push_subscriptions?enabled=eq.true&select=*',{headers:{apikey:SERVICE_KEY,Authorization:'Bearer '+SERVICE_KEY}});if(!r.ok)throw Error('Subscription query failed: '+r.status);const rows=await r.json();let sent=0,removed=0,failed=0;
    for(const row of rows){try{const parts=new Intl.DateTimeFormat('en-GB',{timeZone:row.timezone||'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const v=Object.fromEntries(parts.map(p=>[p.type,p.value]));const hhmm=v.hour+':'+v.minute;const day=v.year+'-'+v.month+'-'+v.day;const names=['Fajr',null,'Dhuhr','Asr','Maghrib','Isha'];const idx=(row.times||[]).findIndex((t,i)=>i!==1&&t===hhmm);if(idx<0)continue;const key=day+'-'+names[idx];if(row.last_sent?.[key])continue;
      const payload=JSON.stringify({title:names[idx]+' Adhaan',body:"It's "+names[idx]+" Time, Please pray 🤲 on time.",tag:'prayer-'+key});
      try{await webpush.sendNotification(row.subscription,payload);sent++;const last={...(row.last_sent||{}),[key]:new Date().toISOString()};await fetch(SUPABASE_URL+'/rest/v1/azaan_push_subscriptions?endpoint=eq.'+encodeURIComponent(row.endpoint),{method:'PATCH',headers:{apikey:SERVICE_KEY,Authorization:'Bearer '+SERVICE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({last_sent:last,updated_at:new Date().toISOString()})})}
      catch(err){if(err.statusCode===404||err.statusCode===410){await fetch(SUPABASE_URL+'/rest/v1/azaan_push_subscriptions?endpoint=eq.'+encodeURIComponent(row.endpoint),{method:'DELETE',headers:{apikey:SERVICE_KEY,Authorization:'Bearer '+SERVICE_KEY}});removed++}else{failed++;console.error('Push delivery failed',err.statusCode||err.message)}}
    }catch(err){failed++;console.error('Subscription processing failed',err.message)}}
    return res.status(200).json({ok:true,subscriptions:rows.length,sent,removed,failed});
  }catch(e){console.error(e);return res.status(500).json({error:'Push dispatch failed'})}
};