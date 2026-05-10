import { useState, useRef, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import { DAYS, TRAINS, BOOKINGS, SYSTEM_PROMPT } from './data.js'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || '',
  import.meta.env.VITE_SUPABASE_ANON_KEY || ''
)

const P="#8B2635",N="#1C6B8A",G="#C9A84C",D="#1B2533",MID="#666",L="#AAA",BD="#E5DDD5"

const TYPES=[
  {id:"idea",label:"💡 Idea",bg:"#FFFBEB",bd:"#D4A017",tx:"#7A5800"},
  {id:"question",label:"❓ Question",bg:"#EFF6FF",bd:"#3B82F6",tx:"#1D4ED8"},
  {id:"love",label:"❤️ Love it",bg:"#FFF1F2",bd:"#F43F5E",tx:"#9F1239"},
  {id:"note",label:"📝 Note",bg:"#F5F3FF",bd:"#8B5CF6",tx:"#5B21B6"},
]

function ago(ts){
  const d=Date.now()-new Date(ts).getTime()
  if(d<60000)return"just now"
  if(d<3600000)return Math.floor(d/60000)+"m ago"
  if(d<86400000)return Math.floor(d/3600000)+"h ago"
  return Math.floor(d/86400000)+"d ago"
}

export default function App(){
  const [tab,setTab]=useState("days")
  const [openDay,setOpenDay]=useState(null)
  const [openStop,setOpenStop]=useState(null)
  const [name,setName]=useState(()=>localStorage.getItem("tripName")||"")
  const [comments,setComments]=useState({})
  const [forms,setForms]=useState({})
  const [busy,setBusy]=useState(false)
  const [chat,setChat]=useState([{role:"assistant",content:"Hi! I know your full 10-day itinerary. Ask me anything — restaurants, packing, language, train logistics, weather, or alternatives to any stop."}])
  const [ci,setCi]=useState("")
  const [aiLoad,setAiLoad]=useState(false)
  const chatRef=useRef()

  useEffect(()=>{ localStorage.setItem("tripName",name) },[name])

  async function loadStop(id){
    const {data}=await supabase.from("notes").select("*").eq("stop_id",id).order("created_at",{ascending:true})
    if(data) setComments(p=>({...p,[id]:data}))
  }

  async function toggleStop(did,sid){
    const k=did+":"+sid,same=openStop===k
    setOpenStop(same?null:k)
    if(!same) loadStop(sid)
  }

  const gf=id=>forms[id]||{text:"",type:"idea"}
  const sf=(id,p)=>setForms(f=>({...f,[id]:{...gf(id),...p}}))

  async function post(sid){
    const f=gf(sid)
    if(!f.text.trim()||!name.trim()||busy)return
    setBusy(true)
    const {data,error}=await supabase.from("notes").insert({stop_id:sid,author:name,text:f.text.trim(),type:f.type}).select().single()
    if(data){
      setComments(p=>({...p,[sid]:[...(p[sid]||[]),data]}))
      sf(sid,{text:""})
    }
    setBusy(false)
  }

  async function send(){
    if(!ci.trim()||aiLoad)return
    const msg={role:"user",content:ci.trim()}
    const h=[...chat,msg]
    setChat(h);setCi("");setAiLoad(true)
    try{
      const res=await fetch("/api/chat",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:800,system:SYSTEM_PROMPT,messages:h.map(m=>({role:m.role,content:m.content}))})
      })
      const d=await res.json()
      setChat(h=>[...h,{role:"assistant",content:d.content?.find(b=>b.type==="text")?.text||"Try again."}])
    }catch{
      setChat(h=>[...h,{role:"assistant",content:"Connection error — check your API key in environment variables."}])
    }
    setAiLoad(false)
    setTimeout(()=>chatRef.current?.scrollTo(0,9999),100)
  }

  const tabCol={days:P,chat:N,trains:N,book:G}[tab]

  return(
    <div style={{fontFamily:"system-ui,sans-serif",background:"#F7F4F0",minHeight:"100vh",maxWidth:540,margin:"0 auto",color:D}}>

      {/* HEADER */}
      <div style={{background:D,padding:"16px 16px 12px",textAlign:"center",position:"sticky",top:0,zIndex:10}}>
        <div style={{fontSize:11,letterSpacing:".1em",color:G,textTransform:"uppercase",marginBottom:2}}>Jun 22 – Jul 1 · 2026</div>
        <div style={{fontSize:22,fontWeight:700,color:"#FAF7F2"}}>🇫🇷 Paris → Nice 🌊</div>
        <div style={{fontSize:11,color:"rgba(255,255,255,.4)",marginTop:1}}>10 days · Flying from Phoenix</div>
      </div>

      {/* NAME BAR */}
      <div style={{background:"#fff",borderBottom:`1px solid ${BD}`,padding:"7px 14px",display:"flex",gap:8,alignItems:"center",position:"sticky",top:68,zIndex:9}}>
        <span style={{fontSize:11,color:L,whiteSpace:"nowrap"}}>Your name:</span>
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Set to add group notes…"
          style={{flex:1,border:`1px solid ${BD}`,borderRadius:6,padding:"5px 8px",fontSize:12,outline:"none",fontFamily:"system-ui"}}/>
        {name&&<span style={{fontSize:11,color:G,fontWeight:600}}>✓ saved</span>}
      </div>

      {/* NAV */}
      <div style={{display:"flex",background:"#fff",borderBottom:`1px solid ${BD}`,position:"sticky",top:104,zIndex:9}}>
        {[["days","📅 Days"],["chat","💬 Ask AI"],["trains","🚄 Trains"],["book","📌 Book"]].map(([id,lbl])=>(
          <button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:"10px 2px",fontSize:11,fontWeight:tab===id?600:400,border:"none",background:"none",cursor:"pointer",fontFamily:"system-ui",borderBottom:tab===id?`2px solid ${tabCol}`:"2px solid transparent",color:tab===id?tabCol:MID,transition:"color .15s"}}>
            {lbl}
          </button>
        ))}
      </div>

      {/* ── DAYS ── */}
      {tab==="days"&&(
        <div style={{paddingBottom:80}}>
          {DAYS.map(day=>{
            const isOpen=openDay===day.id
            const dc=day.col
            return(
              <div key={day.id}>
                {/* Day Row */}
                <div onClick={()=>setOpenDay(isOpen?null:day.id)}
                  style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",background:"#fff",borderBottom:`1px solid ${BD}`,cursor:"pointer",userSelect:"none",transition:"background .1s"}}>
                  <div style={{width:38,height:38,borderRadius:9,background:dc+"15",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",flexShrink:0,border:`1px solid ${dc}25`}}>
                    <span style={{fontSize:8,fontWeight:700,color:dc,textTransform:"uppercase"}}>{day.label}</span>
                    <span style={{fontSize:7,color:dc,opacity:.7,textAlign:"center",lineHeight:1.2,maxWidth:34,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{day.city}</span>
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{day.title}</div>
                    <div style={{fontSize:11,color:L,marginTop:1}}>{day.date}</div>
                  </div>
                  <span style={{color:L,fontSize:9,transform:isOpen?"rotate(180deg)":"none",transition:"transform .2s",flexShrink:0}}>▼</span>
                </div>

                {/* Day Content */}
                {isOpen&&(
                  <div style={{background:"#FAFAF8",borderBottom:`1px solid ${BD}`,padding:"6px 10px 12px"}}>
                    {day.note&&(
                      <div style={{fontSize:12,color:"#555",background:dc+"0D",borderLeft:`2px solid ${dc}`,padding:"6px 10px",borderRadius:"0 6px 6px 0",margin:"4px 0 8px",lineHeight:1.55}}>
                        {day.note}
                      </div>
                    )}
                    {day.stops.map(stop=>{
                      const k=day.id+":"+stop.id
                      const isStopOpen=openStop===k
                      const sc=comments[stop.id]||[]
                      const f=gf(stop.id)
                      const T=TYPES.find(t=>t.id===f.type)||TYPES[0]
                      return(
                        <div key={stop.id} style={{background:"#fff",borderRadius:10,marginBottom:6,border:`1px solid ${isStopOpen?dc+"55":BD}`,overflow:"hidden",boxShadow:isStopOpen?`0 2px 8px ${dc}12`:"none",transition:"all .15s"}}>
                          {/* Stop Header */}
                          <div onClick={()=>toggleStop(day.id,stop.id)} style={{display:"flex",gap:8,padding:"10px 12px",cursor:"pointer",alignItems:"flex-start"}}>
                            <span style={{fontSize:11,color:L,minWidth:54,paddingTop:2,flexShrink:0}}>{stop.time}</span>
                            <span style={{fontSize:16,flexShrink:0,marginTop:1}}>{stop.icon}</span>
                            <div style={{flex:1,minWidth:0}}>
                              <div style={{fontSize:13.5,fontWeight:500,lineHeight:1.2}}>{stop.name}</div>
                              <div style={{display:"flex",gap:5,marginTop:4,flexWrap:"wrap",alignItems:"center"}}>
                                <span style={{fontSize:10,background:dc+"18",color:dc,padding:"2px 6px",borderRadius:4,fontWeight:600}}>{stop.badge}</span>
                                {sc.length>0&&<span style={{fontSize:10,color:L}}>💬 {sc.length}</span>}
                                {stop.urgent&&<span style={{fontSize:10,color:"#D97706",fontWeight:600}}>⚠️ Book now</span>}
                              </div>
                            </div>
                            <span style={{color:L,fontSize:9,transform:isStopOpen?"rotate(180deg)":"none",transition:"transform .2s",marginTop:4,flexShrink:0}}>▼</span>
                          </div>

                          {/* Stop Detail */}
                          {isStopOpen&&(
                            <div style={{borderTop:`1px solid ${BD}`,padding:"12px 12px"}}>
                              <p style={{fontSize:13.5,color:"#333",lineHeight:1.7,margin:"0 0 8px"}}>{stop.detail}</p>
                              <div style={{background:dc+"0D",borderLeft:`2px solid ${dc}`,padding:"6px 10px",borderRadius:"0 6px 6px 0",fontSize:12,color:"#555",marginBottom:14,lineHeight:1.5}}>
                                {stop.tip}
                              </div>

                              {/* Group Notes */}
                              <div style={{borderTop:`1px solid ${BD}`,paddingTop:10}}>
                                <div style={{fontSize:10,color:L,textTransform:"uppercase",letterSpacing:".06em",fontWeight:500,marginBottom:8}}>
                                  Group Notes {sc.length>0&&`· ${sc.length}`}
                                </div>
                                {sc.length===0&&(
                                  <div style={{fontSize:12,color:L,fontStyle:"italic",marginBottom:10,textAlign:"center"}}>No notes yet — be first!</div>
                                )}
                                {sc.map(c=>{
                                  const CT=TYPES.find(x=>x.id===c.type)||TYPES[0]
                                  return(
                                    <div key={c.id} style={{background:CT.bg,border:`1px solid ${CT.bd}30`,borderRadius:8,padding:"7px 10px",marginBottom:6}}>
                                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                                        <div style={{display:"flex",gap:5,alignItems:"center"}}>
                                          <span style={{fontSize:12,fontWeight:600}}>{c.author}</span>
                                          <span style={{fontSize:10,color:CT.tx,background:CT.bd+"20",padding:"1px 5px",borderRadius:3}}>{CT.label}</span>
                                        </div>
                                        <span style={{fontSize:10,color:L}}>{ago(c.created_at)}</span>
                                      </div>
                                      <div style={{fontSize:13,color:"#333",lineHeight:1.55}}>{c.text}</div>
                                    </div>
                                  )
                                })}

                                {/* Add Note Form */}
                                <div style={{background:"#F7F4F0",border:`1px solid ${BD}`,borderRadius:8,padding:"9px 10px",marginTop:6}}>
                                  <div style={{display:"flex",gap:4,marginBottom:7,flexWrap:"wrap"}}>
                                    {TYPES.map(t=>(
                                      <button key={t.id} onClick={()=>sf(stop.id,{type:t.id})}
                                        style={{fontSize:11,padding:"4px 8px",borderRadius:5,border:`1px solid ${f.type===t.id?t.bd:BD}`,background:f.type===t.id?t.bg:"#fff",color:f.type===t.id?t.tx:MID,cursor:"pointer",fontFamily:"system-ui",fontWeight:f.type===t.id?500:400}}>
                                        {t.label}
                                      </button>
                                    ))}
                                  </div>
                                  {!name&&<div style={{fontSize:11,color:"#E11D48",marginBottom:5}}>↑ Enter your name at the top first</div>}
                                  <textarea value={f.text} onChange={e=>sf(stop.id,{text:e.target.value})}
                                    placeholder="Add a note for the group…"
                                    style={{width:"100%",border:`1px solid ${BD}`,borderRadius:6,padding:"6px 8px",fontSize:13,fontFamily:"system-ui",outline:"none",resize:"vertical",minHeight:50,boxSizing:"border-box",background:"#fff"}}/>
                                  <div style={{display:"flex",justifyContent:"flex-end",marginTop:5}}>
                                    <button onClick={()=>post(stop.id)}
                                      disabled={!f.text.trim()||!name.trim()||busy}
                                      style={{background:f.text.trim()&&name.trim()&&!busy?dc:"#DDD",color:f.text.trim()&&name.trim()&&!busy?"#fff":"#999",border:"none",borderRadius:6,padding:"7px 16px",fontSize:12,fontWeight:500,cursor:f.text.trim()&&name.trim()&&!busy?"pointer":"not-allowed",fontFamily:"system-ui"}}>
                                      {busy?"Posting…":"Post Note"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* ── CHAT ── */}
      {tab==="chat"&&(
        <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 152px)"}}>
          <div style={{background:"#EFF6FF",borderBottom:"1px solid #BFDBFE",padding:"8px 14px",flexShrink:0}}>
            <div style={{fontSize:12,color:"#1D4ED8",fontWeight:600}}>💬 Ask Claude about your trip</div>
            <div style={{fontSize:11,color:"#3B82F6"}}>Restaurants · logistics · packing · language · weather · alternatives</div>
          </div>
          <div ref={chatRef} style={{flex:1,overflowY:"auto",padding:"12px 13px",display:"flex",flexDirection:"column",gap:8}}>
            {chat.map((m,i)=>(
              <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start"}}>
                <div style={{maxWidth:"86%",background:m.role==="user"?P:"#fff",color:m.role==="user"?"#fff":D,borderRadius:m.role==="user"?"14px 14px 3px 14px":"14px 14px 14px 3px",padding:"9px 13px",fontSize:13.5,lineHeight:1.65,border:m.role==="assistant"?`1px solid ${BD}`:"none",whiteSpace:"pre-wrap"}}>
                  {m.content}
                </div>
              </div>
            ))}
            {aiLoad&&(
              <div style={{display:"flex"}}>
                <div style={{background:"#fff",border:`1px solid ${BD}`,borderRadius:"14px 14px 14px 3px",padding:"9px 13px",fontSize:13,color:L}}>
                  Thinking…
                </div>
              </div>
            )}
          </div>
          <div style={{padding:"10px 13px",background:"#fff",borderTop:`1px solid ${BD}`,display:"flex",gap:8,flexShrink:0}}>
            <input value={ci} onChange={e=>setCi(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&send()}
              placeholder="Ask anything about the trip…"
              style={{flex:1,border:`1px solid ${BD}`,borderRadius:10,padding:"9px 12px",fontSize:13,outline:"none",fontFamily:"system-ui"}}/>
            <button onClick={send} disabled={!ci.trim()||aiLoad}
              style={{background:ci.trim()&&!aiLoad?N:"#DDD",color:ci.trim()&&!aiLoad?"#fff":"#999",border:"none",borderRadius:10,padding:"9px 16px",fontSize:14,cursor:ci.trim()&&!aiLoad?"pointer":"not-allowed",fontFamily:"system-ui"}}>
              →
            </button>
          </div>
        </div>
      )}

      {/* ── TRAINS ── */}
      {tab==="trains"&&(
        <div style={{padding:"14px 14px 80px"}}>
          <h2 style={{fontSize:16,fontWeight:700,margin:"0 0 4px"}}>🚄 Getting Around</h2>
          <p style={{fontSize:12,color:MID,marginBottom:16,lineHeight:1.6}}>France's rail is excellent — always faster and easier than driving.</p>

          <div style={{fontSize:10,fontWeight:600,color:MID,textTransform:"uppercase",letterSpacing:".06em",marginBottom:8}}>Your Routes</div>
          {TRAINS.map((t,i)=>(
            <div key={i} style={{background:"#fff",border:`1px solid ${t.urgent?N+"60":BD}`,borderRadius:10,padding:"12px 14px",marginBottom:8}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8}}>
                <div style={{fontSize:13,fontWeight:600}}>{t.route}</div>
                {t.urgent&&<span style={{fontSize:11,color:N,fontWeight:600,flexShrink:0,background:N+"10",padding:"2px 6px",borderRadius:4}}>⚠️ Book now</span>}
              </div>
              <div style={{fontSize:11,color:MID,marginTop:3}}>{t.day} · {t.dur}</div>
              <div style={{fontSize:12.5,color:"#444",lineHeight:1.6,marginTop:6}}>{t.note}</div>
              {t.site!=="—"&&<div style={{fontSize:11,color:G,fontWeight:500,marginTop:5}}>→ {t.site}</div>}
            </div>
          ))}

          <div style={{background:"#F0FDF4",border:"1px solid #86EFAC",borderRadius:10,padding:"12px 14px",marginTop:8}}>
            <div style={{fontSize:12,fontWeight:600,color:"#166534",marginBottom:4}}>🚇 Paris Local Transport</div>
            <div style={{fontSize:12.5,color:"#15803D",lineHeight:1.7}}>
              Buy a <strong>Navigo Découverte</strong> card at any metro station (€5 card + ~€30 weekly pass). Covers all metro, RER, and bus. <strong>Invalides station (RER C)</strong> is a 5-min walk from both hotels — direct to Versailles in 40 min.
            </div>
          </div>

          <div style={{background:"#FFF7ED",border:"1px solid #FED7AA",borderRadius:10,padding:"12px 14px",marginTop:8}}>
            <div style={{fontSize:12,fontWeight:600,color:"#9A3412",marginBottom:4}}>✈️ Flights: Phoenix ↔ France</div>
            <div style={{fontSize:12.5,color:"#7C2D12",lineHeight:1.7}}>
              No direct PHX–CDG or PHX–NCE. Connect via NYC (JFK/EWR), Atlanta, or Chicago. Air France, American, Delta, United all fly this route. ~14–17 hrs total. Flying <strong>into CDG and out of NCE</strong> is a clean routing — smaller airport, less chaos on return.
            </div>
          </div>
        </div>
      )}

      {/* ── BOOK ── */}
      {tab==="book"&&(
        <div style={{padding:"14px 14px 80px"}}>
          <h2 style={{fontSize:16,fontWeight:700,margin:"0 0 4px"}}>📌 Reservations Checklist</h2>
          <p style={{fontSize:12,color:MID,marginBottom:14}}>Red = book this week. These fill up fast in June.</p>
          {BOOKINGS.map((b,i)=>(
            <div key={i} style={{background:"#fff",border:`1px solid ${b.urg.includes("🔴")?P+"50":b.urg.includes("🟡")?"#D97706"+"25":BD}`,borderRadius:10,padding:"11px 14px",marginBottom:7}}>
              <div style={{fontSize:13,fontWeight:500,marginBottom:2}}>{b.name}</div>
              <div style={{fontSize:11,color:MID,marginBottom:6}}>{b.note}</div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontSize:11,fontWeight:600,color:b.urg.includes("🔴")?"#DC2626":b.urg.includes("🟡")?"#D97706":"#16A34A"}}>{b.urg}</span>
                <a href={`https://${b.site}`} target="_blank" rel="noopener noreferrer"
                  style={{fontSize:11,color:G,fontWeight:500,textDecoration:"none"}}>
                  {b.site} →
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
