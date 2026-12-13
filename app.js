(()=>{'use strict';
const prayers=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
const fallback=['05:00','06:30','13:00','16:30','19:30','21:00'];
const lang=(navigator.language||'en').toLowerCase();
const L=lang.startsWith('de')?'de':lang.startsWith('bn')?'bn':'en';
const tr={
en:{names:prayers,title:'Madina Azaan',next:'NEXT PRAYER',schedule:'Prayer schedule',save:'Save manual times',notify:'Enable notifications',audio:'Azaan audio (MP3)',test:'Test Azaan',hint:'Prayer times update automatically using your GPS location and the Diyanet calculation method. If location access is unavailable, Mönchengladbach is used. Azaan playback is not guaranteed when the app is closed or the phone is locked.',saved:'Manual times saved.',enabled:'Notifications enabled where supported.',denied:'Location or notification permission was not granted.',loc:'Update using my location',loading:'Getting prayer times…',updated:'Prayer times updated for your location.',fallback:'Using Mönchengladbach. Allow location access to use another city.',failed:'Could not refresh prayer times. Showing the last saved times.',gps:'GPS location',manual:'Manual times'},
de:{names:['Fadschr','Sonnenaufgang','Dhuhr','Asr','Maghrib','Ischaa'],title:'Madina Azaan',next:'NÄCHSTES GEBET',schedule:'Gebetszeiten',save:'Manuelle Zeiten speichern',notify:'Mitteilungen aktivieren',audio:'Azaan-Audio (MP3)',test:'Azaan testen',hint:'Gebetszeiten werden anhand deines GPS-Standorts mit der Diyanet-Berechnung automatisch aktualisiert. Ohne Standortzugriff wird Mönchengladbach verwendet. Bei geschlossener App oder gesperrtem Handy ist Azaan nicht garantiert.',saved:'Manuelle Zeiten gespeichert.',enabled:'Mitteilungen aktiviert, soweit unterstützt.',denied:'Standort- oder Mitteilungsfreigabe wurde nicht erteilt.',loc:'Meinen Standort verwenden',loading:'Gebetszeiten werden geladen…',updated:'Gebetszeiten für deinen Standort aktualisiert.',fallback:'Mönchengladbach wird verwendet. Standortzugriff für andere Städte erlauben.',failed:'Aktualisierung fehlgeschlagen. Letzte gespeicherte Zeiten werden angezeigt.',gps:'GPS-Standort',manual:'Manuelle Zeiten'},
bn:{names:['ফজর','সূর্যোদয়','যোহর','আসর','মাগরিব','ইশা'],title:'মদিনা আযান',next:'পরবর্তী নামাজ',schedule:'নামাজের সময়সূচি',save:'নিজের দেওয়া সময় সংরক্ষণ',notify:'নোটিফিকেশন চালু করুন',audio:'আযানের অডিও (MP3)',test:'আযান পরীক্ষা',hint:'GPS লোকেশন অনুযায়ী Diyanet পদ্ধতিতে নামাজের সময় অটো আপডেট হবে। লোকেশন না পেলে Mönchengladbach ব্যবহার হবে। অ্যাপ বন্ধ বা ফোন লক থাকলে আযান বাজা নিশ্চিত নয়।',saved:'নিজের দেওয়া সময় সংরক্ষিত হয়েছে।',enabled:'নোটিফিকেশন চালু হয়েছে।',denied:'লোকেশন বা নোটিফিকেশনের অনুমতি পাওয়া যায়নি।',loc:'আমার লোকেশন দিয়ে আপডেট',loading:'নামাজের সময় আনা হচ্ছে…',updated:'তোমার লোকেশনের সময় আপডেট হয়েছে।',fallback:'Mönchengladbach-এর সময় ব্যবহার হচ্ছে। অন্য শহরের জন্য লোকেশন অনুমতি দাও।',failed:'সময় আপডেট করা যায়নি। আগের সংরক্ষিত সময় দেখানো হচ্ছে।',gps:'GPS লোকেশন',manual:'নিজের দেওয়া সময়'}
};
const t=tr[L],$=id=>document.getElementById(id);
let times=fallback.slice(),last='',url='',loc={lat:51.1945,lon:6.4358,label:'Mönchengladbach'},isAuto=true;
try{const c=JSON.parse(localStorage.getItem('madina-prayer-cache'));if(c?.times?.length===6)times=c.times;if(c?.loc)loc=c.loc}catch{}
const min=s=>{let [h,m]=s.split(':').map(Number);return h*60+m};
const dateKey=()=>{let d=new Date();return String(d.getDate()).padStart(2,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+d.getFullYear()};
function render(){
$('title').textContent=t.title;$('nextLabel').textContent=t.next;$('scheduleTitle').textContent=t.schedule;$('save').textContent=t.save;$('notify').textContent=t.notify;$('audioLabel').textContent=t.audio;$('test').textContent=t.test;$('hint').textContent=t.hint;$('locate').textContent=t.loc;
$('date').textContent=new Intl.DateTimeFormat(navigator.language||'en',{weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(new Date());
$('prayers').innerHTML=prayers.map((p,i)=>'<div class="prayer" id="p'+i+'"><span>'+t.names[i]+'</span><b>'+times[i]+'</b></div>').join('');
$('fields').innerHTML=prayers.map((p,i)=>'<label class="field"><span>'+t.names[i]+'</span><input type="time" id="t'+i+'" value="'+times[i]+'"></label>').join('');tick()
}
function tick(){let d=new Date(),now=d.getHours()*60+d.getMinutes(),i=times.findIndex((v,j)=>j!==1&&min(v)>now),tom=i<0;if(tom)i=0;let target=new Date(d);if(tom)target.setDate(target.getDate()+1);let [h,m]=times[i].split(':').map(Number);target.setHours(h,m,0,0);let diff=target-d;$('nextName').textContent=t.names[i];$('nextTime').textContent=times[i];$('count').textContent=Math.floor(diff/36e5)+'h '+Math.floor(diff%36e5/6e4)+'m';prayers.forEach((_,j)=>$('p'+j)?.classList.toggle('active',j===i))}
function clean(v){return String(v||'').slice(0,5)}
async function fetchTimes(position, label){
const lat=position.coords.latitude,lon=position.coords.longitude;
const q='https://api.aladhan.com/v1/timings/'+dateKey()+'?latitude='+encodeURIComponent(lat)+'&longitude='+encodeURIComponent(lon)+'&method=13&school=1&latitudeAdjustmentMethod=3';
const res=await fetch(q);if(!res.ok)throw Error('API');const j=await res.json();if(j.code!==200||!j.data?.timings)throw Error('No timings');
const x=j.data.timings;const fresh=[x.Fajr,x.Sunrise,x.Dhuhr,x.Asr,x.Maghrib,x.Isha].map(clean);if(fresh.some(v=>!/^\d{2}:\d{2}$/.test(v)))throw Error('Invalid timings');
times=fresh;loc={lat,lon,label};isAuto=true;localStorage.setItem('madina-prayer-cache',JSON.stringify({times,loc,date:dateKey(),method:13}));render();$('status').textContent=t.updated+' ('+label+')';
}
function fallbackPosition(){return {coords:{latitude:51.1945,longitude:6.4358}}}
function refresh(useGps=true){
$('status').textContent=t.loading;
if(useGps&&navigator.geolocation){navigator.geolocation.getCurrentPosition(p=>fetchTimes(p,t.gps).catch(()=>fetchTimes(fallbackPosition(),'Mönchengladbach').catch(()=>{$('status').textContent=t.failed})),()=>fetchTimes(fallbackPosition(),'Mönchengladbach').then(()=>$('status').textContent=t.fallback).catch(()=>$('status').textContent=t.failed),{enableHighAccuracy:false,timeout:12000,maximumAge:3600000});}
else fetchTimes(fallbackPosition(),'Mönchengladbach').catch(()=>$('status').textContent=t.failed);
}
$('locate').onclick=()=>refresh(true);
$('save').onclick=()=>{times=prayers.map((_,i)=>$('t'+i).value||fallback[i]);isAuto=false;localStorage.setItem('madina-prayer-cache',JSON.stringify({times,loc,date:dateKey(),manual:true}));render();$('status').textContent=t.saved};
$('notify').onclick=async()=>{if(!('Notification'in window))return $('status').textContent=t.denied;let p=await Notification.requestPermission();$('status').textContent=p==='granted'?t.enabled:t.denied};
function db(){return new Promise((ok,no)=>{let r=indexedDB.open('madina-azaan',1);r.onupgradeneeded=()=>r.result.createObjectStore('audio');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function audioFile(){let d=await db();return new Promise((ok,no)=>{let r=d.transaction('audio').objectStore('audio').get('adhan');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
$('audio').onchange=async e=>{let f=e.target.files[0];if(!f)return;let d=await db();let tx=d.transaction('audio','readwrite');tx.objectStore('audio').put(f,'adhan');tx.oncomplete=()=>$('status').textContent=f.name+' saved.'};
async function play(){let f=await audioFile();if(!f)return $('status').textContent='Upload an Azaan MP3 first.';if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);$('player').src=url;try{await $('player').play()}catch{$('status').textContent='Tap Test Azaan to allow audio.'}}
$('test').onclick=play;
function check(){let d=new Date(),k=d.toDateString()+d.getHours()+':'+d.getMinutes();if(d.getSeconds()<20&&k!==last){let i=times.findIndex((v,j)=>j!==1&&min(v)===d.getHours()*60+d.getMinutes());if(i>=0){last=k;if('Notification'in window&&Notification.permission==='granted')new Notification(t.names[i]+' • '+times[i]);play()}}tick()}
render();check();refresh(true);
let lastDate=dateKey();setInterval(()=>{check();if(dateKey()!==lastDate){lastDate=dateKey();refresh(true)}},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(dateKey()!==lastDate){lastDate=dateKey();refresh(true)}else tick()}});
})();