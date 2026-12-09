const form = document.getElementById("searchForm");
const input = document.getElementById("midInput");
const button = document.getElementById("searchButton");
const message = document.getElementById("message");
const results = document.getElementById("results");

const labels = {
  nick:"Nickname", mid:"MID", desc:"Açıklama", mbti:"MBTI", country_code:"Ülke kodu",
  region:"Bölge", lang:"Dil", tz:"Saat dilimi", basic_intros:"Temel bilgiler",
  follows:"Takip edilen", fans:"Fans", new_fans:"Yeni fans", friend_num:"Arkadaş sayısı",
  visit_num:"Ziyaretçi", new_visited_num:"Yeni ziyaretçi", room_online_time:"Oda süresi (sn)",
  favor_liveroom_num:"Favori oda", online_status:"Çevrimiçi durumu"
};
const known = new Set([
  "nick","mid","desc","mbti","country_code","region","lang","tz","basic_intros",
  "follows","fans","new_fans","friend_num","visit_num","new_visited_num",
  "room_online_time","favor_liveroom_num","online_status","mbti_info",
  "show_liveroom","avatar","profile_background"
]);

function stringify(value) {
  if (value === null || value === undefined || value === "") return "Bilgi yok";
  if (Array.isArray(value)) return value.join(" / ") || "Bilgi yok";
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
}
function card(label, value) {
  const el = document.createElement("div");
  el.className = "data-card";
  const small = document.createElement("small"); small.textContent = label;
  const strong = document.createElement("strong"); strong.textContent = stringify(value);
  el.append(small, strong); return el;
}
function stat(label, value) {
  const el = document.createElement("div"); el.className = "stat-card";
  const small = document.createElement("small"); small.textContent = label;
  const strong = document.createElement("strong"); strong.textContent = stringify(value);
  el.append(small, strong); return el;
}
function safeImageUrl(value) {
  try { const u = new URL(value); return ["https:", "http:"].includes(u.protocol) ? u.href : null; }
  catch { return null; }
}
function render(profile) {
  results.hidden = false;
  document.getElementById("resultMid").textContent = "MID " + stringify(profile.mid);
  document.getElementById("nickname").textContent = stringify(profile.nick);
  document.getElementById("description").textContent = stringify(profile.desc);
  const avatar = document.getElementById("avatar"); avatar.replaceChildren();
  const avatarUrl = safeImageUrl(profile.avatar);
  if (avatarUrl) { const img = document.createElement("img"); img.src = avatarUrl; img.alt = "Profil avatarı"; img.referrerPolicy = "no-referrer"; avatar.append(img); }
  else { const span = document.createElement("span"); span.textContent = (profile.nick || "N").slice(0,1).toUpperCase(); avatar.append(span); }

  const badge = document.getElementById("onlineBadge");
  const online = Number(profile.online_status) === 1;
  badge.textContent = online ? "● ÇEVRİMİÇİ" : "● ÇEVRİMDIŞI";
  badge.className = "online-badge " + (online ? "online" : "offline");

  const basic = document.getElementById("basicGrid"); basic.replaceChildren();
  const mbtiTitle = profile.mbti_info?.title;
  const basics = [
    ["MID",profile.mid],["Cinsiyet / Burç",profile.basic_intros],
    ["MBTI", [mbtiTitle,profile.mbti].filter(Boolean).join(" / ")],
    ["Ülke / Bölge",[profile.country_code,profile.region].filter(Boolean).join(" / ")],
    ["Dil",profile.lang],["Saat dilimi",profile.tz]
  ];
  basics.forEach(([k,v])=>basic.append(card(k,v)));

  const stats = document.getElementById("statsGrid"); stats.replaceChildren();
  [["Takip edilen",profile.follows],["Fans",profile.fans],["Yeni fans",profile.new_fans],
   ["Arkadaş",profile.friend_num],["Ziyaretçi",profile.visit_num],["Yeni ziyaretçi",profile.new_visited_num],
   ["Oda süresi (sn)",profile.room_online_time],["Favori oda",profile.favor_liveroom_num]
  ].forEach(([k,v])=>stats.append(stat(k,v)));

  const room = profile.show_liveroom || {};
  const category = room.cate?.text;
  const roomGrid = document.getElementById("roomGrid"); roomGrid.replaceChildren();
  [["Oda adı",room.title || "Odada değil"],["Oda ID",room.id],["Oda sahibi MID",room.mid],["Kategori",category]].forEach(([k,v])=>roomGrid.append(card(k,v)));

  const media = document.getElementById("mediaGrid"); media.replaceChildren();
  [["Avatar",profile.avatar],["Profil arka planı",profile.profile_background]].forEach(([label,value])=>{
    const el=document.createElement("div");el.className="media-card";
    const small=document.createElement("small");small.textContent=label;el.append(small);
    const url=safeImageUrl(value);
    if(url){const img=document.createElement("img");img.src=url;img.alt=label;img.loading="lazy";img.referrerPolicy="no-referrer";el.append(img);
      const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Görseli aç";el.append(a);}
    else {const p=document.createElement("div");p.textContent="Görsel bulunmuyor";p.className="muted";el.append(p);}
    media.append(el);
  });

  const other={}; Object.entries(profile).forEach(([k,v])=>{if(!known.has(k))other[k]=v;});
  document.getElementById("otherData").textContent=Object.keys(other).length?JSON.stringify(other,null,2):"Ek profil alanı bulunamadı.";
  results.scrollIntoView({behavior:"smooth",block:"start"});
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const mid=input.value.trim();
  message.textContent="";
  if(!/^\d{1,20}$/.test(mid)){message.textContent="MID yalnızca rakamlardan oluşmalıdır.";return;}
  button.disabled=true;button.classList.add("loading");
  try{
    const response=await fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mid})});
    const data=await response.json();
    if(!response.ok || !data.success) throw new Error(data.message || "Sorgu başarısız.");
    render(data.profile);
    message.textContent="Sorgu tamamlandı.";
    message.style.color="#75dca8";
  }catch(error){
    message.textContent=error.message || "Beklenmeyen bir hata oluştu.";
    message.style.color="#ff9baf";
  }finally{
    button.disabled=false;button.classList.remove("loading");
  }
});
