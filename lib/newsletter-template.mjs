// Email markup is deliberately table-based with inline styles for mail clients.
const SITE = "https://samvadabhiyaan.com";
const KINDS = {
  stories: { table:"stories", fields:"title,slug,excerpt,image,date,(SELECT name FROM people WHERE id=stories.author_id AND status='published') AS author_name", path:"stories", labelHi:"नई कहानी", labelEn:"NEW STORY", repeatHi:"संवाद की कहानी", repeatEn:"FROM SAMVAD", introHi:"संवाद में एक नई कहानी प्रकाशित हुई है।", introEn:"A new story is ready to read on Samvad.", repeatIntroHi:"संवाद की यह कहानी आपके लिए।", repeatIntroEn:"A story from Samvad, selected for you.", actionHi:"हिंदी में पढ़ें", actionEn:"Read in English", summary:"excerpt", image:"image" },
  initiatives: { table:"initiatives", fields:"title,slug,excerpt,image", path:"initiatives", labelHi:"नई पहल", labelEn:"NEW INITIATIVE", repeatHi:"संवाद की पहल", repeatEn:"SAMVAD INITIATIVE", introHi:"हमारी एक नई पहल के बारे में जानिए।", introEn:"Discover a new initiative from Samvad.", repeatIntroHi:"संवाद की इस पहल के बारे में जानिए।", repeatIntroEn:"Discover this initiative from Samvad.", actionHi:"हिंदी में जानें", actionEn:"Explore in English", summary:"excerpt", image:"image" },
  issues: { table:"issues", fields:"title,id,period,text,cover", path:"magazine", labelHi:"पत्रिका का नया अंक", labelEn:"NEW MAGAZINE ISSUE", repeatHi:"संवाद पत्रिका", repeatEn:"SAMVAD MAGAZINE", introHi:"संवाद पत्रिका का नया अंक पढ़ने के लिए उपलब्ध है।", introEn:"A new issue of Samvad magazine is ready to read.", repeatIntroHi:"संवाद पत्रिका का यह अंक पढ़ें।", repeatIntroEn:"Read this issue of Samvad magazine.", actionHi:"हिंदी में देखें", actionEn:"View in English", summary:"text", image:"cover" },
  pathshaala_videos: { table:"pathshaala_videos", fields:"title,id,description,youtube_id", path:"pathshaala", labelHi:"पाठशाला में नया वीडियो", labelEn:"NEW PATHSHAALA VIDEO", repeatHi:"संवाद पाठशाला", repeatEn:"SAMVAD PATHSHAALA", introHi:"पाठशाला में एक नया वीडियो देखिए।", introEn:"Watch a new learning video from PathShaala.", repeatIntroHi:"पाठशाला का यह वीडियो देखिए।", repeatIntroEn:"Watch this learning video from PathShaala.", actionHi:"वीडियो देखें", actionEn:"Watch video", summary:"description" },
};
const clean = (value) => String(value || "").replace(/\{\{\{/g, "｛｛｛").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
const limit = (value, n) => { const chars=Array.from(clean(value)); return chars.length>n ? chars.slice(0,n-1).join("").trimEnd()+"…" : chars.join(""); };
const esc = (value) => String(value).replace(/[&<>"']/g, (c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
function translations(value) {
  try { const v=JSON.parse(value || "{}"); return { hi:clean(v?.hi), en:clean(v?.en) }; }
  catch { return {hi:"",en:clean(value)}; }
}
function imageUrl(value) {
  if (!value || typeof value !== "string") return "";
  try {
    const u = new URL(value, SITE);
    if (u.protocol !== "https:" || !["samvadabhiyaan.com","www.samvadabhiyaan.com"].includes(u.hostname) || !/^\/(?:api\/media\/|images\/)/.test(u.pathname)) return "";
    return u.href;
  } catch { return ""; }
}
function buttons(urlHi,urlEn,cfg,isVideo) {
  const a=(href,label,primary)=>`<td align="center" bgcolor="${primary ? "#8a1c1c" : "#ffffff"}" style="border:1px solid ${primary ? "#8a1c1c" : "#d8cfc2"};border-radius:5px;"><a href="${esc(href)}" style="display:inline-block;padding:12px 18px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;line-height:20px;color:${primary ? "#ffffff" : "#5d241c"};text-decoration:none;">${esc(label)}</a></td>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${a(urlHi,isVideo?`${cfg.actionHi} / ${cfg.actionEn}`:cfg.actionHi,true)}</tr>${isVideo?"":`<tr><td height="8" style="font-size:1px;line-height:1px;">&nbsp;</td></tr><tr>${a(urlEn,cfg.actionEn,false)}</tr>`}</table>`;
}

export async function buildNewsletter(db, job, env) {
  const cfg=KINDS[job.entity];
  if(!cfg) throw new Error("Unknown newsletter content type");
  const marker=String(job.entity_id).lastIndexOf(":manual:");
  const repeat=marker>=0;
  const labelHi=repeat ? cfg.repeatHi : cfg.labelHi, labelEn=repeat ? cfg.repeatEn : cfg.labelEn;
  const introHi=repeat ? cfg.repeatIntroHi : cfg.introHi, introEn=repeat ? cfg.repeatIntroEn : cfg.introEn;
  const sourceId=marker<0 ? job.entity_id : String(job.entity_id).slice(0,marker);
  const row=await db.prepare(`SELECT ${cfg.fields} FROM ${cfg.table} WHERE id = ? AND status = 'published'`).bind(sourceId).first();
  if(!row) throw new Error("Published content is no longer available");
  const titles=translations(row.title || job.title), summaries=translations(row[cfg.summary]);
  const primary=limit(titles.hi || titles.en,180), secondary=limit(titles.hi && titles.en && titles.hi!==titles.en ? titles.en : "",180);
  if(!primary) throw new Error("Newsletter title is empty");
  const detailHi=limit(summaries.hi,260), detailEn=limit(summaries.en && summaries.en!==summaries.hi ? summaries.en : "",260);
  const target=job.entity==="stories" || job.entity==="initiatives" ? row.slug : row.id;
  if(job.entity!=="pathshaala_videos" && (typeof target !== "string" || !target.trim())) throw new Error("Published content has no link");
  let hi=`${SITE}/hi/${cfg.path}`, en=`${SITE}/en/${cfg.path}`;
  if(job.entity!=="pathshaala_videos") { hi+=`/${encodeURIComponent(target)}`; en+=`/${encodeURIComponent(target)}`; }
  let image=imageUrl(row[cfg.image]);
  const isVideo=job.entity==="pathshaala_videos";
  const videoId=clean(row.youtube_id);
  if(isVideo && /^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
    hi=en=`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
    image=`https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
  }
  const period=job.entity==="issues" ? translations(row.period) : {hi:"",en:""};
  let periodText=limit([period.hi,period.en && period.en!==period.hi ? period.en : ""].filter(Boolean).join(" / "),100);
  if(job.entity==="stories") {
    const author=translations(row.author_name), parts=[author.hi || author.en];
    if(/^\d{4}-\d{2}-\d{2}$/.test(row.date || "")) { const [year,month,day]=row.date.split("-"); const m=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(month)-1]; if(m) parts.push(`${Number(day)} ${m} ${year}`); }
    periodText=limit(parts.filter(Boolean).join(" · "),120);
  }
  const headingEn=secondary ? `<p lang="en" style="margin:8px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:18px;line-height:26px;color:#5b514b;">${esc(secondary)}</p>` : "";
  const summaryHi=detailHi ? `<p lang="hi" style="margin:20px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:26px;color:#403a36;">${esc(detailHi)}</p>` : "";
  const summaryEn=detailEn ? `<p lang="en" style="margin:12px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:25px;color:#514b46;">${esc(detailEn)}</p>` : "";
  const imageWidth=job.entity==="issues" ? 320 : 544;
  const cover=image ? `<tr><td align="center" style="padding:0 28px 8px;"><img src="${esc(image)}" width="${imageWidth}" alt="${esc(primary)}" border="0" style="display:block;width:100%;max-width:${imageWidth}px;height:auto;border:0;border-radius:4px;" /></td></tr>` : "";
  const html=`<!DOCTYPE html><html lang="hi"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta http-equiv="X-UA-Compatible" content="IE=edge"><title>${esc(primary)}</title></head><body style="margin:0;padding:0;background-color:#f4f1ec;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f1ec"><tr><td align="center" style="padding:24px 12px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="width:100%;max-width:600px;border:1px solid #e7dfd5;"><tr><td bgcolor="#791f20" style="padding:20px 28px;background-color:#791f20;"><a href="${SITE}/hi" style="font-family:Arial,Helvetica,sans-serif;font-size:21px;line-height:27px;font-weight:bold;letter-spacing:.2px;color:#ffffff;text-decoration:none;">संवाद <span style="font-size:14px;font-weight:normal;">एक अभियान</span></a><p style="margin:5px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:16px;letter-spacing:1px;color:#f2d8c7;">SAMVAD · EK ABHIYAAN</p></td></tr><tr><td style="padding:28px 28px 22px;"><p style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:17px;font-weight:bold;letter-spacing:1px;color:#8a1c1c;">${esc(labelHi)} &nbsp; / &nbsp; ${esc(labelEn)}</p><h1 style="margin:0;font-family:Georgia,'Noto Serif',serif;font-size:25px;line-height:1.4;color:#24201d;">${esc(primary)}</h1>${headingEn}${periodText?`<p style="margin:12px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:20px;color:#796b5d;">${esc(periodText)}</p>`:""}</td></tr>${cover}<tr><td style="padding:16px 28px 30px;"><p lang="hi" style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:25px;color:#403a36;">${esc(introHi)}</p><p lang="en" style="margin:6px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:23px;color:#675e56;">${esc(introEn)}</p>${summaryHi}${summaryEn}<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td height="24" style="font-size:1px;line-height:1px;">&nbsp;</td></tr></table>${buttons(hi,en,cfg,isVideo)}</td></tr><tr><td bgcolor="#f8f5f0" style="padding:22px 28px;background-color:#f8f5f0;border-top:1px solid #e9e1d8;"><p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:21px;font-weight:bold;color:#352a25;">संवाद – एक अभियान &nbsp;|&nbsp; Samvad – Ek Abhiyaan</p><p style="margin:8px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:20px;color:#6c625a;">आपको यह ईमेल संवाद की सदस्यता लेने पर मिला है।<br>You received this email because you subscribed to Samvad updates.</p><p style="margin:12px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:20px;color:#6c625a;"><a href="${SITE}/hi" style="color:#8a1c1c;text-decoration:underline;">Website</a> &nbsp;·&nbsp; <a href="mailto:info@samvadabhiyaan.com" style="color:#8a1c1c;text-decoration:underline;">Contact</a> &nbsp;·&nbsp; <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#8a1c1c;text-decoration:underline;">सदस्यता समाप्त करें / Unsubscribe</a></p></td></tr></table></td></tr></table></body></html>`;
  const text=[`${labelHi} / ${labelEn}`,primary,secondary,periodText,"",introHi,introEn,"",detailHi,detailEn,"",`${cfg.actionHi}: ${hi}`,isVideo?"":`${cfg.actionEn}: ${en}`,"",`संवाद – एक अभियान | Samvad – Ek Abhiyaan`,`सदस्यता समाप्त करें / Unsubscribe: {{{RESEND_UNSUBSCRIBE_URL}}}`].filter((line,index,all)=>line || (index && all[index-1])).join("\n");
  return {segment_id:env.RESEND_SEGMENT_ID,from:env.NEWSLETTER_FROM,name:`Samvad ${job.entity} ${job.entity_id}`.slice(0,70),subject:limit(`${labelHi} | ${primary}`,200),html,text};
}
