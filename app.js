'use strict';
// ══════════════════════════════════════════════════════
//  STATE
// ══════════════════════════════════════════════════════
let globe = null;
let autoRotate = true;
let layers = {flights:true,ships:true,quakes:true,fires:true,conflicts:true,nuclear:true,bases:true};

let allFlights   = [];
let allShips     = [];
let allQuakes    = [];
let allGdacs     = [];
let allFires     = [];
let allConflicts = [];

let wxUnit = 'C';
let wxData = [];
let countdowns = {};

// All point data merged for globe rendering
let globePoints = [];

const REFRESH_FLIGHTS = 30;
const REFRESH_QUAKES  = 60;
const REFRESH_WEATHER = 300;
const REFRESH_CAMS    = 90;
const REFRESH_FIRES   = 120;
const REFRESH_NEWS    = 180;

// ══════════════════════════════════════════════════════
//  CLOCK (IST = UTC+5:30)
// ══════════════════════════════════════════════════════
const DAYS=['SUN','MON','TUE','WED','THU','FRI','SAT'];
const MONS=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function pad(n){return String(n).padStart(2,'0')}
function nowIST(){
  const now=new Date();
  return new Date(now.getTime()+now.getTimezoneOffset()*60000+(5*60+30)*60000);
}
function updateClock(){
  const n=nowIST();
  document.getElementById('clock').textContent=`${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`;
  document.getElementById('date-display').textContent=`${DAYS[n.getDay()]} ${pad(n.getDate())} ${MONS[n.getMonth()]} ${n.getFullYear()} // IST`;
  for(const [id,sec] of Object.entries(countdowns)){
    const el=document.getElementById(id);
    if(!el) continue;
    countdowns[id]=Math.max(0,sec-1);
    el.textContent=countdowns[id]>0?` ↻${countdowns[id]}s`:'';
  }
}
setInterval(updateClock,1000);
updateClock();
function resetCountdown(id,secs){countdowns[id]=secs;}
function setTimestamp(id){
  const el=document.getElementById(id);
  const n=nowIST();
  if(el) el.textContent=` ${pad(n.getHours())}:${pad(n.getMinutes())} IST`;
}

// ══════════════════════════════════════════════════════
//  STATUS
// ══════════════════════════════════════════════════════
function setStatus(key,state,label){
  const dot=document.getElementById(`dot-${key}`);
  const lbl=document.getElementById(`lbl-${key}`);
  if(!dot||!lbl) return;
  dot.className='dot '+{ok:'green',warn:'amber',err:'red',demo:'amber',fire:'orange'}[state];
  lbl.textContent=label;
}

// ══════════════════════════════════════════════════════
//  STATIC DATA — NUCLEAR SITES (publicly documented)
// ══════════════════════════════════════════════════════
const NUCLEAR_SITES=[
  {name:'Chernobyl NPP',lat:51.389,lon:30.099,country:'Ukraine',type:'Reactor (decommissioned)',status:'Inactive'},
  {name:'Zaporizhzhia NPP',lat:47.509,lon:34.585,country:'Ukraine',type:'Nuclear Power Plant',status:'Occupied/Operational'},
  {name:'Bushehr NPP',lat:28.829,lon:50.889,country:'Iran',type:'Nuclear Power Plant',status:'Operational'},
  {name:'Natanz Enrichment',lat:33.725,lon:51.727,country:'Iran',type:'Enrichment Facility',status:'Active'},
  {name:'Fordow Enrichment',lat:34.884,lon:50.979,country:'Iran',type:'Underground Enrichment',status:'Active'},
  {name:'Dimona',lat:30.997,lon:35.143,country:'Israel',type:'Research Reactor (suspected)',status:'Classified'},
  {name:'Yongbyon',lat:39.794,lon:125.748,country:'N. Korea',type:'Nuclear Research Complex',status:'Active'},
  {name:'Kori NPP',lat:35.330,lon:129.300,country:'S. Korea',type:'Nuclear Power Plant',status:'Operational'},
  {name:'Sellafield',lat:54.421,lon:-3.498,country:'UK',type:'Reprocessing Site',status:'Active'},
  {name:'Trident (Faslane)',lat:56.034,lon:-4.773,country:'UK',type:'Nuclear Submarine Base',status:'Active'},
  {name:'Los Alamos NL',lat:35.881,lon:-106.304,country:'USA',type:'Nuclear Research Lab',status:'Active'},
  {name:'Oak Ridge NL',lat:35.931,lon:-84.313,country:'USA',type:'Enrichment/Research',status:'Active'},
  {name:'Pantex Plant',lat:35.248,lon:-101.530,country:'USA',type:'Weapon Assembly',status:'Active'},
  {name:'Y-12 Complex',lat:36.006,lon:-84.254,country:'USA',type:'Uranium Processing',status:'Active'},
  {name:'Sarov (Arzamas-16)',lat:54.939,lon:43.309,country:'Russia',type:'Nuclear Weapons Lab',status:'Active'},
  {name:'Seversk (Tomsk-7)',lat:56.601,lon:84.887,country:'Russia',type:'Closed Nuclear City',status:'Active'},
  {name:'Krasnoyarsk-26',lat:56.122,lon:93.383,country:'Russia',type:'Underground Reactor',status:'Active'},
  {name:'Kudankulam NPP',lat:8.174,lon:77.713,country:'India',type:'Nuclear Power Plant',status:'Operational'},
  {name:'Tarapur NPP',lat:19.831,lon:72.655,country:'India',type:'Nuclear Power Plant',status:'Operational'},
  {name:'Khushab Complex',lat:32.073,lon:72.195,country:'Pakistan',type:'Plutonium Production',status:'Active'},
  {name:'Mingora',lat:35.028,lon:72.361,country:'Pakistan',type:'Research Site',status:'Active'},
  {name:'Barakah NPP',lat:23.966,lon:52.206,country:'UAE',type:'Nuclear Power Plant',status:'Operational'},
  {name:'Qinshan NPP',lat:30.437,lon:120.960,country:'China',type:'Nuclear Power Plant',status:'Operational'},
  {name:'Lop Nur',lat:40.779,lon:88.328,country:'China',type:'Former Test Site',status:'Monitoring'},
  {name:'Rokkasho',lat:40.955,lon:141.335,country:'Japan',type:'Reprocessing Plant',status:'Commissioning'},
];

// ══════════════════════════════════════════════════════
//  STATIC DATA — MAJOR MILITARY BASES (publicly documented)
// ══════════════════════════════════════════════════════
const MILITARY_BASES=[
  {name:'Ramstein AB',lat:49.437,lon:7.601,country:'USA/Germany',branch:'USAF',type:'Air Base'},
  {name:'Camp Humphreys',lat:36.962,lon:127.030,country:'USA/S.Korea',branch:'US Army',type:'Largest Overseas Base'},
  {name:'Yokota AB',lat:35.748,lon:139.348,country:'USA/Japan',branch:'USAF',type:'Air Base'},
  {name:'Kadena AB',lat:26.356,lon:127.768,country:'USA/Japan',branch:'USAF',type:'Largest USAF Base in Asia'},
  {name:'Camp Lemonnier',lat:11.546,lon:43.159,country:'USA/Djibouti',branch:'AFRICOM',type:'Expeditionary Base'},
  {name:'Al Udeid AB',lat:25.117,lon:51.315,country:'USA/Qatar',branch:'USAF/CENTCOM',type:'Regional HQ'},
  {name:'Diego Garcia',lat:-7.312,lon:72.424,country:'USA/UK',branch:'Joint',type:'Strategic Island Base'},
  {name:'Guantanamo Bay',lat:19.902,lon:-75.143,country:'USA/Cuba',branch:'US Navy',type:'Naval Station'},
  {name:'Fort Bragg (Liberty)',lat:35.138,lon:-79.006,country:'USA',branch:'US Army',type:'Special Operations HQ'},
  {name:'Norfolk Naval Station',lat:36.943,lon:-76.309,country:'USA',branch:'US Navy',type:'Largest Naval Base'},
  {name:'Joint Base Pearl Harbor',lat:21.369,lon:-157.950,country:'USA',branch:'US Navy/INDOPACOM',type:'Pacific Fleet HQ'},
  {name:'RAF Menwith Hill',lat:54.004,lon:-1.686,country:'UK/USA',branch:'GCHQ/NSA',type:'SIGINT Station'},
  {name:'HM Naval Base Clyde',lat:56.034,lon:-4.773,country:'UK',branch:'Royal Navy',type:'Submarine Base'},
  {name:'Incirlik AB',lat:37.002,lon:35.426,country:'Turkey/NATO',branch:'USAF/TuAF',type:'NATO Air Base'},
  {name:'Bagram AB',lat:34.944,lon:69.266,country:'Afghanistan',branch:'(Former USAF)',type:'Former Coalition Base'},
  {name:'Khmeimim AB',lat:35.401,lon:37.232,country:'Russia/Syria',branch:'Russian AF',type:'Expeditionary Base'},
  {name:'Tartus Naval Base',lat:34.891,lon:35.887,country:'Russia/Syria',branch:'Russian Navy',type:'Mediterranean Port'},
  {name:'Severomorsk',lat:69.075,lon:33.416,country:'Russia',branch:'Northern Fleet',type:'Arctic Naval HQ'},
  {name:'Hmeimim/Latakia',lat:35.401,lon:37.232,country:'Russia/Syria',branch:'Russian AF',type:'Air Base'},
  {name:'Yulinwan Naval Base',lat:18.229,lon:109.581,country:'China',branch:'PLAN',type:'South Sea Fleet Base'},
  {name:'Rimpac/Pearl Harbor Region',lat:21.369,lon:-157.950,country:'USA',branch:'INDOPACOM',type:'Exercise Hub'},
  {name:'Djibouti China Base',lat:11.480,lon:43.065,country:'China/Djibouti',branch:'PLAN',type:'Overseas Logistics Base'},
  {name:'INS Karwar',lat:14.815,lon:74.127,country:'India',branch:'Indian Navy',type:'Naval Base'},
  {name:'Tezpur AB',lat:26.709,lon:92.784,country:'India',branch:'IAF',type:'Air Base (China border)'},
  {name:'Soto Cano AB',lat:14.382,lon:-87.621,country:'USA/Honduras',branch:'USSOUTHCOM',type:'Joint Task Force Base'},
];

// ══════════════════════════════════════════════════════
//  STATIC DATA — ACTIVE CONFLICT ZONES (curated OSINT)
// ══════════════════════════════════════════════════════
const CONFLICT_ZONES=[
  {name:'Gaza Strip',lat:31.417,lon:34.313,type:'Active Combat',intensity:'high',actors:'IDF / Hamas / PIJ'},
  {name:'Rafah Crossing',lat:31.191,lon:34.261,type:'Border Conflict',intensity:'high',actors:'IDF / Hamas'},
  {name:'West Bank',lat:32.220,lon:35.250,type:'Insurgency',intensity:'medium',actors:'IDF / PA / Armed Groups'},
  {name:'Donetsk Front',lat:48.015,lon:37.802,type:'Conventional War',intensity:'high',actors:'Russia / Ukraine'},
  {name:'Zaporizhzhia Line',lat:47.838,lon:35.142,type:'Artillery Front',intensity:'high',actors:'Russia / Ukraine'},
  {name:'Kharkiv Oblast',lat:49.993,lon:36.230,type:'Shelling Zone',intensity:'medium',actors:'Russia / Ukraine'},
  {name:'Kursk Incursion',lat:51.756,lon:35.384,type:'Cross-Border Raid',intensity:'medium',actors:'Ukraine / Russia'},
  {name:'Sudan — Khartoum',lat:15.552,lon:32.532,type:'Civil War',intensity:'high',actors:'SAF / RSF'},
  {name:'Sudan — Darfur',lat:13.462,lon:24.908,type:'Ethnic Violence',intensity:'high',actors:'RSF / Rebel Groups'},
  {name:'Yemen — Hodeidah',lat:14.797,lon:42.954,type:'Maritime Blockade',intensity:'medium',actors:'Houthi / Coalition'},
  {name:'Yemen — Saada',lat:16.937,lon:43.756,type:'Houthi Stronghold',intensity:'medium',actors:'Houthi / Saudi/UAE'},
  {name:'Tigray/Amhara',lat:13.492,lon:39.474,type:'Civil War',intensity:'medium',actors:'Ethiopian Gov / Fano Militia'},
  {name:'Mozambique — Cabo',lat:-12.972,lon:40.520,type:'Islamist Insurgency',intensity:'medium',actors:'AQIS / Mozambique Army'},
  {name:'DRC — North Kivu',lat:-1.671,lon:29.222,type:'Insurgency',intensity:'high',actors:'M23 / FARDC / FDLR'},
  {name:'Mali — Mopti',lat:14.483,lon:-4.183,type:'Jihadist Insurgency',intensity:'high',actors:'JNIM / Mali Army'},
  {name:'Burkina Faso — N',lat:14.356,lon:-1.530,type:'Jihadist Insurgency',intensity:'high',actors:'JNIM / Ansarul Islam'},
  {name:'Somalia — Mogadishu',lat:2.046,lon:45.318,type:'Al-Shabaab Attacks',intensity:'medium',actors:'Al-Shabaab / AMISOM'},
  {name:'Pakistan — KPK',lat:34.015,lon:71.579,type:'TTP Insurgency',intensity:'medium',actors:'TTP / Pakistan Army'},
  {name:'Myanmar — Chin/Sagaing',lat:22.959,lon:94.742,type:'Civil War',intensity:'high',actors:'SAC / PDF / EAOs'},
  {name:'Myanmar — Shan',lat:21.902,lon:97.393,type:'Ethnic Armed Groups',intensity:'medium',actors:'Multiple EAOs'},
  {name:'Nagorno-Karabakh',lat:39.820,lon:46.752,type:'Post-conflict',intensity:'low',actors:'Azerbaijan / Armenia'},
  {name:'Haiti — Port-au-Prince',lat:18.543,lon:-72.338,type:'Gang Violence',intensity:'high',actors:'Viv Ansanm / RNDDH'},
  {name:'Colombia — FARC Dissident',lat:2.435,lon:-76.610,type:'Guerrilla',intensity:'medium',actors:'FARC-EMC / Colombia Army'},
  {name:'Mexico — Sinaloa',lat:25.178,lon:-107.477,type:'Cartel War',intensity:'high',actors:'CDS factions'},
];

// ══════════════════════════════════════════════════════
//  GLOBE INIT
// ══════════════════════════════════════════════════════
function initGlobe(){
  const el=document.getElementById('globeViz');

  globe = Globe()(el)
    .backgroundColor('#000408')
    .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-dark.jpg')
    .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
    .atmosphereColor('#00d4ff')
    .atmosphereAltitude(0.18)
    .showAtmosphere(true)
    // Points (quakes, fires, conflicts, nuclear, bases, ships, flights all rendered as points)
    .pointsData([])
    .pointLat('lat')
    .pointLng('lon')
    .pointColor('color')
    .pointAltitude('alt')
    .pointRadius('radius')
    .pointsMerge(false)
    .onPointHover(handlePointHover)
    .onPointClick(handlePointClick);

  // Set initial camera
  globe.pointOfView({lat:20,lng:0,altitude:2.2},0);

  // Auto-rotate via controls
  globe.controls().autoRotate = true;
  globe.controls().autoRotateSpeed = 0.4;
  globe.controls().enableDamping = true;
  globe.controls().dampingFactor = 0.08;

  // Resize handler
  function resizeGlobe(){
    const w=el.clientWidth, h=el.clientHeight;
    if(w>0&&h>0){
      globe.width(w).height(h);
    }
  }
  resizeGlobe();
  new ResizeObserver(resizeGlobe).observe(el);

  // Stars background
  addStars();
}

function addStars(){
  // Simple star field via Three.js (globe.gl exposes scene())
  try {
    const THREE = globe.renderer().domElement && window.THREE;
    // globe.gl bundles Three; access via scene
    const scene = globe.scene();
    if(!scene) return;
    const threeNS = Object.values(window).find(v=>v&&v.BufferGeometry&&v.Points);
    if(!threeNS) return;
    const geo=new threeNS.BufferGeometry();
    const verts=[];
    for(let i=0;i<6000;i++){
      verts.push((Math.random()-0.5)*4000,(Math.random()-0.5)*4000,(Math.random()-0.5)*4000);
    }
    geo.setAttribute('position',new threeNS.Float32BufferAttribute(verts,3));
    const mat=new threeNS.PointsMaterial({color:0x8888aa,size:0.8,sizeAttenuation:true});
    scene.add(new threeNS.Points(geo,mat));
  } catch(e){}
}

// ══════════════════════════════════════════════════════
//  GLOBE TOOLTIP
// ══════════════════════════════════════════════════════
const tooltip=()=>document.getElementById('globe-tooltip');

function handlePointHover(pt,prevPt){
  const t=tooltip();
  if(!pt){t.style.display='none';return;}
  t.style.display='block';
  t.innerHTML=buildTooltip(pt);
}
function handlePointClick(pt){
  if(!pt) return;
  globe.pointOfView({lat:pt.lat,lng:pt.lon,altitude:1.2},800);
}
document.getElementById('globeViz').addEventListener('mousemove',e=>{
  const t=tooltip();
  if(t.style.display==='none') return;
  const panel=document.getElementById('globe-panel').getBoundingClientRect();
  t.style.left=(e.clientX-panel.left+12)+'px';
  t.style.top=(e.clientY-panel.top+12)+'px';
});

function buildTooltip(pt){
  const c={flight:'#00d4ff',ship:'#ffd700',quake:'#ff4444',fire:'#ff8800',conflict:'#b44fff',nuclear:'#00ff88',base:'#ff6644'}[pt.category]||'#c9d1d9';
  let h=`<div style="color:${c};font-size:9px;margin-bottom:4px">${pt.label||''}</div>`;
  if(pt.detail) h+=`<div style="color:#c9d1d9">${pt.detail}</div>`;
  if(pt.sub) h+=`<div style="color:#7a8899;font-size:7px;margin-top:2px">${pt.sub}</div>`;
  return h;
}

// ══════════════════════════════════════════════════════
//  MERGE ALL POINTS → GLOBE
// ══════════════════════════════════════════════════════
function rebuildGlobePoints(){
  const pts=[];

  if(layers.flights){
    allFlights.forEach(s=>{
      if(s[5]==null||s[6]==null) return;
      const alt=s[7]!=null?s[7]:(s[13]||0);
      pts.push({
        lat:s[6],lon:s[5],
        color:'#00d4ff',radius:0.18,alt:Math.min(0.08,alt/200000),
        category:'flight',
        label:`✈ ${(s[1]||'').trim()||'UNKNOWN'}`,
        detail:`${s[2]||'?'} · ${Math.round(s[9]!=null?s[9]*1.94:0)} kts · ${Math.round(alt)}m`,
        sub:`HDG ${Math.round(s[10]||0)}°`
      });
    });
  }

  if(layers.ships){
    allShips.forEach(s=>{
      pts.push({
        lat:s.lat,lon:s.lon,
        color:'#ffd700',radius:0.22,alt:0.004,
        category:'ship',
        label:`⚓ ${s.name}`,
        detail:`${s.flag} · ${s.spd} kts · ${s.type}`,
        sub:`DEST: ${s.dest}`
      });
    });
  }

  if(layers.quakes){
    allQuakes.forEach(q=>{
      const p=q.properties,[lon,lat]=q.geometry.coordinates;
      const mag=p.mag||0;
      const col=mag>=6?'#ff4444':mag>=4?'#ffd700':'#00ff88';
      pts.push({
        lat,lon:lon,
        color:col,radius:Math.max(0.2,mag*0.18),alt:0.003,
        category:'quake',
        label:`⚡ M${mag?.toFixed(1)} Earthquake`,
        detail:(p.place||'Unknown location').substring(0,50),
        sub:`Depth ${q.geometry.coordinates[2]?.toFixed(0)}km · USGS`
      });
    });
    allGdacs.forEach(g=>{
      pts.push({
        lat:g.lat,lon:g.lon,
        color:'#ff8800',radius:0.25,alt:0.003,
        category:'quake',
        label:`🌊 GDACS ${g.type}`,
        detail:g.title.substring(0,50),
        sub:'GDACS Alert'
      });
    });
  }

  if(layers.fires){
    allFires.forEach(f=>{
      pts.push({
        lat:f.lat,lon:f.lon,
        color:'#ff5500',radius:0.14,alt:0.005,
        category:'fire',
        label:`🔥 Active Fire`,
        detail:`Brightness: ${f.bright?.toFixed(0)||'?'}K`,
        sub:`NASA FIRMS · ${f.src||''}`
      });
    });
  }

  if(layers.conflicts){
    allConflicts.forEach(c=>{
      const col=c.intensity==='high'?'#b44fff':c.intensity==='medium'?'#ff8800':'#ffd700';
      pts.push({
        lat:c.lat,lon:c.lon,
        color:col,radius:0.28,alt:0.006,
        category:'conflict',
        label:`⚔ ${c.name}`,
        detail:`${c.type}`,
        sub:c.actors
      });
    });
  }

  if(layers.nuclear){
    NUCLEAR_SITES.forEach(n=>{
      pts.push({
        lat:n.lat,lon:n.lon,
        color:'#00ff88',radius:0.2,alt:0.007,
        category:'nuclear',
        label:`☢ ${n.name}`,
        detail:`${n.type} · ${n.country}`,
        sub:`Status: ${n.status}`
      });
    });
  }

  if(layers.bases){
    MILITARY_BASES.forEach(b=>{
      pts.push({
        lat:b.lat,lon:b.lon,
        color:'#ff6644',radius:0.19,alt:0.007,
        category:'base',
        label:`🎯 ${b.name}`,
        detail:`${b.branch} · ${b.country}`,
        sub:b.type
      });
    });
  }

  if(globe) globe.pointsData(pts);
  globePoints=pts;
}

// ══════════════════════════════════════════════════════
//  LAYER TOGGLES
// ══════════════════════════════════════════════════════
function toggleLayer(name){
  layers[name]=!layers[name];
  document.getElementById(`toggle-${name}`).classList.toggle('active',layers[name]);
  rebuildGlobePoints();
}
function toggleAutoRotate(){
  autoRotate=!autoRotate;
  if(globe){
    globe.controls().autoRotate=autoRotate;
  }
  const btn=document.getElementById('toggle-rotate');
  if(btn){
    btn.textContent=autoRotate?'⟳ ROTATE ON':'⟳ ROTATE OFF';
    btn.style.borderColor=autoRotate?'var(--accent)':'var(--border)';
    btn.style.color=autoRotate?'var(--accent)':'var(--text-dim)';
  }
}

// ══════════════════════════════════════════════════════
//  GLOBE SEARCH
// ══════════════════════════════════════════════════════
function globeSearch(val){
  const q=val.trim().toLowerCase();
  if(!q) return;
  const pt=globePoints.find(p=>(p.label||'').toLowerCase().includes(q)||(p.detail||'').toLowerCase().includes(q));
  if(pt&&globe) globe.pointOfView({lat:pt.lat,lng:pt.lon,altitude:1.0},800);
}

// ══════════════════════════════════════════════════════
//  FULLSCREEN
// ══════════════════════════════════════════════════════
function toggleFullscreen(){
  if(!document.fullscreenElement){
    document.documentElement.requestFullscreen().catch(()=>{});
  } else {
    document.exitFullscreen().catch(()=>{});
  }
}
document.addEventListener('fullscreenchange',()=>{
  const btn=document.getElementById('fs-btn');
  if(btn) btn.textContent=document.fullscreenElement?'⛶ EXIT':'⛶ FULL';
  if(globe){
    setTimeout(()=>{
      const el=document.getElementById('globeViz');
      globe.width(el.clientWidth).height(el.clientHeight);
    },200);
  }
});
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT') return;
  if(e.key==='r'||e.key==='R') globe&&globe.pointOfView({lat:20,lng:0,altitude:2.2},800);
  if(e.key==='Escape'&&document.fullscreenElement) document.exitFullscreen();
});

// ══════════════════════════════════════════════════════
//  FLIGHTS — OpenSky + demo fallback
// ══════════════════════════════════════════════════════
async function fetchFlights(){
  try{
    const res=await fetch('https://opensky-network.org/api/states/all?lamin=-60&lomin=-180&lamax=75&lomax=180',
      {cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!res.ok) throw new Error(`HTTP ${res.status}`);
    const data=await res.json();
    allFlights=(data.states||[]).filter(s=>s[5]!=null&&s[6]!=null&&s[1]&&!s[8]).slice(0,600);
    renderFlightTable(allFlights);
    document.getElementById('flight-count').textContent=`${allFlights.length} ACTIVE`;
    setStatus('flights','ok',`${allFlights.length} FLIGHTS`);
    setTimestamp('ts-flights');
    resetCountdown('cd-flights',REFRESH_FLIGHTS);
    flashPanel('flight-panel');
    rebuildGlobePoints();
  } catch(e){
    loadDemoFlights();
  }
}

function loadDemoFlights(){
  const raw=[
    ['BAW442','United Kingdom',10668,247,51.4,-0.5,243],['UAL123','United States',11278,235,40.7,-74.0,280],
    ['DLH890','Germany',10972,251,52.5,13.4,95],['AFR007','France',11580,262,48.9,2.3,175],
    ['SIA21','Singapore',12192,270,1.35,103.8,60],['QFA1','Australia',11887,258,-33.9,151.2,5],
    ['EK204','UAE',12497,265,25.2,55.4,310],['JAL16','Japan',11277,259,35.7,139.7,200],
    ['AAL100','United States',10668,241,33.9,-118.4,90],['THY15','Turkey',11278,255,41.0,28.8,130],
    ['ANA855','Japan',11582,263,34.8,135.4,340],['KLM872','Netherlands',11887,248,52.3,4.7,220],
    ['CES550','China',10972,269,31.2,121.5,80],['SVA42','Saudi Arabia',12192,260,24.7,46.7,270],
    ['IBE6275','Spain',11278,252,40.4,-3.7,180],['SAA234','South Africa',9750,230,-26.2,28.1,15],
    ['TAM3456','Brazil',10200,240,-23.5,-46.6,95],['MAS70','Malaysia',11800,258,3.1,101.7,350],
    ['AI101','India',10500,245,28.6,77.2,120],['6E204','India',9800,230,19.0,72.8,90],
    ['IX346','India',10200,238,12.9,77.6,270],['GoAir','India',9600,225,22.6,88.4,45],
  ];
  allFlights=raw.map(d=>[null,d[0],d[1],null,null,d[5],d[4],d[2],false,d[3]/1.94,d[6],null,null,d[2],null]);
  renderFlightTable(allFlights);
  document.getElementById('flight-count').textContent=`${allFlights.length} DEMO`;
  setStatus('flights','demo',`${allFlights.length} FLIGHTS (DEMO)`);
  setTimestamp('ts-flights');
  resetCountdown('cd-flights',REFRESH_FLIGHTS);
  flashPanel('flight-panel');
  rebuildGlobePoints();
}

function renderFlightTable(states){
  const tbody=document.getElementById('flight-tbody');
  const filter=document.getElementById('flight-filter').value.toLowerCase();
  const list=filter?states.filter(s=>(s[1]||'').toLowerCase().includes(filter)||(s[2]||'').toLowerCase().includes(filter)):states;
  if(!list.length){tbody.innerHTML=`<tr><td colspan="5" style="color:var(--muted);font-size:8px;padding:8px;text-align:center;font-family:var(--mono)">NO MATCHES</td></tr>`;return;}
  tbody.innerHTML=list.slice(0,60).map(s=>{
    const cs=(s[1]||'').trim()||'------';
    const ctry=(s[2]||'').substring(0,5).toUpperCase();
    const alt=s[7]!=null?Math.round(s[7]):(s[13]!=null?Math.round(s[13]):'--');
    const spd=s[9]!=null?Math.round(s[9]*1.94):'--';
    const hdg=s[10]!=null?Math.round(s[10])+'°':'--';
    const ac=typeof alt==='number'?(alt>10000?'val-accent':alt>5000?'val-green':'val-amber'):'';
    return `<tr onclick="focusFlight(${s[5]},${s[6]})">
      <td class="val-green">${cs}</td><td>${ctry}</td><td class="${ac}">${alt}</td><td>${spd}</td><td>${hdg}</td>
    </tr>`;
  }).join('');
}
function focusFlight(lon,lat){
  if(lon==null||lat==null) return;
  globe&&globe.pointOfView({lat:+lat,lng:+lon,altitude:1.0},700);
}
document.getElementById('flight-filter').addEventListener('input',()=>renderFlightTable(allFlights));

// ══════════════════════════════════════════════════════
//  SHIPS
// ══════════════════════════════════════════════════════
function loadDemoShips(){
  const demos=[
    {name:'MSC OSCAR',flag:'PAN',spd:14.2,dest:'ROTTERDAM',type:'CARGO',lat:35.2,lon:-15.4},
    {name:'EVER GIVEN',flag:'PAN',spd:12.1,dest:'FELIXSTOWE',type:'CONT',lat:28.3,lon:34.1},
    {name:'PIONEER',flag:'GRC',spd:8.4,dest:'HOUSTON TX',type:'TANKER',lat:25.1,lon:-87.2},
    {name:'NORDIC LUNA',flag:'NOR',spd:16.8,dest:'SINGAPORE',type:'CARGO',lat:12.3,lon:55.8},
    {name:'OCEAN DREAM',flag:'BHS',spd:18.2,dest:'MIAMI FL',type:'CRUISE',lat:22.5,lon:-73.1},
    {name:'BW TOKYO',flag:'SGP',spd:13.7,dest:'YOKOHAMA',type:'TANKER',lat:30.1,lon:142.3},
    {name:'CSCL GLOBE',flag:'HKG',spd:15.4,dest:'SHANGHAI',type:'CONT',lat:20.8,lon:118.6},
    {name:'MAERSK MC-K',flag:'DNK',spd:14.1,dest:'BREMERHAVEN',type:'CONT',lat:54.3,lon:6.2},
    {name:'INDEPENDENCE',flag:'USA',spd:22.1,dest:'NORFOLK VA',type:'NAVAL',lat:36.9,lon:-75.8},
    {name:'BERGE SUMMIT',flag:'BMU',spd:11.2,dest:'PORT HEDLAND',type:'BULK',lat:-25.3,lon:115.4},
    {name:'PACIFIC RUBY',flag:'JPN',spd:9.8,dest:'LOS ANGELES',type:'TANKER',lat:10.2,lon:-140.1},
    {name:'ATLANTIC SKY',flag:'GBR',spd:17.3,dest:'NEW YORK',type:'CARGO',lat:42.1,lon:-38.5},
    {name:'AL GHARBIA',flag:'ARE',spd:11.9,dest:'JEBEL ALI',type:'TANKER',lat:15.2,lon:52.1},
    {name:'INS VIKRANT',flag:'IND',spd:19.0,dest:'MUMBAI',type:'NAVAL',lat:14.5,lon:72.8},
  ];
  allShips=demos;
  renderShipTable(allShips);
  document.getElementById('ship-count').textContent=`${demos.length} VESSELS`;
  setStatus('ships','demo',`${demos.length} SHIPS (DEMO)`);
  setTimestamp('ts-ships');
  flashPanel('ship-panel');
  rebuildGlobePoints();
}
function renderShipTable(ships){
  const tbody=document.getElementById('ship-tbody');
  const filter=document.getElementById('ship-filter').value.toLowerCase();
  const list=filter?ships.filter(s=>s.name.toLowerCase().includes(filter)||s.flag.toLowerCase().includes(filter)):ships;
  tbody.innerHTML=list.slice(0,40).map(s=>{
    const tc=s.type==='NAVAL'?'val-red':s.type==='TANKER'?'val-amber':'val-accent';
    return `<tr onclick="focusShip(${s.lon},${s.lat})">
      <td class="val-green">${s.name.substring(0,13)}</td><td>${s.flag}</td>
      <td>${s.spd.toFixed(1)}</td><td>${s.dest.substring(0,10)}</td>
      <td class="${tc}">${s.type}</td>
    </tr>`;
  }).join('');
}
function focusShip(lon,lat){
  globe&&globe.pointOfView({lat:+lat,lng:+lon,altitude:1.0},700);
}
document.getElementById('ship-filter').addEventListener('input',()=>renderShipTable(allShips));

// ══════════════════════════════════════════════════════
//  USGS EARTHQUAKES
// ══════════════════════════════════════════════════════
async function fetchQuakes(){
  try{
    const res=await fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',{cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(!res.ok) throw new Error(`HTTP ${res.status}`);
    const data=await res.json();
    allQuakes=(data.features||[]).slice(0,60);
    checkMajorQuakes(allQuakes);
    mergeIncidents();
    setStatus('quakes','ok',`${allQuakes.length} SEISMIC`);
    setTimestamp('ts-quakes');
    resetCountdown('cd-quakes',REFRESH_QUAKES);
    flashPanel('incident-panel');
    rebuildGlobePoints();
  } catch(e){
    setStatus('quakes','err','SEISMIC OFFLINE');
  }
}
function checkMajorQuakes(quakes){
  const major=quakes.filter(q=>q.properties.mag>=6);
  const banner=document.getElementById('alert-banner');
  if(major.length){
    const top=major[0];
    banner.textContent=`⚠ MAJOR SEISMIC — M${top.properties.mag?.toFixed(1)} ${(top.properties.place||'').substring(0,50).toUpperCase()}`;
    banner.style.display='block';
  } else {
    banner.style.display='none';
  }
}

// ══════════════════════════════════════════════════════
//  GDACS
// ══════════════════════════════════════════════════════
async function fetchGdacs(){
  try{
    const url='https://www.gdacs.org/xml/rss.xml';
    const proxy=`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
    const res=await fetch(proxy,{signal:AbortSignal.timeout(8000)});
    if(!res.ok) throw new Error();
    const json=await res.json();
    const xml=new DOMParser().parseFromString(json.contents,'text/xml');
    const items=Array.from(xml.querySelectorAll('item')).slice(0,20);
    allGdacs=items.map(item=>{
      const title=item.querySelector('title')?.textContent||'';
      const desc=item.querySelector('description')?.textContent||'';
      const latM=desc.match(/Latitude[:\s]+([-\d.]+)/i)||desc.match(/<geo:lat>([-\d.]+)/i);
      const lonM=desc.match(/Longitude[:\s]+([-\d.]+)/i)||desc.match(/<geo:long>([-\d.]+)/i);
      const typeM=title.match(/\b(EQ|FL|TC|VO|DR|WF)\b/i);
      return{title:title.substring(0,60),date:item.querySelector('pubDate')?.textContent||'',
        lat:latM?parseFloat(latM[1]):null,lon:lonM?parseFloat(lonM[1]):null,
        type:typeM?typeM[1].toUpperCase():'EV',
        severity:title.toLowerCase().includes('red')?'high':title.toLowerCase().includes('orange')?'medium':'low'};
    }).filter(g=>g.lat&&g.lon);
    mergeIncidents();
    rebuildGlobePoints();
  } catch(e){}
}

// ══════════════════════════════════════════════════════
//  NASA FIRMS — Active Fire Data (CORS via proxy)
// ══════════════════════════════════════════════════════
async function fetchFires(){
  try{
    // FIRMS CSV (MODIS last 24h, world, no key required for basic endpoint)
    const url='https://firms.modaps.eosdis.nasa.gov/api/area/csv/1234567890abcdef/VIIRS_SNPP_NRT/world/1';
    // Use allorigins CORS proxy
    const proxy=`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
    const res=await fetch(proxy,{signal:AbortSignal.timeout(12000)});
    if(!res.ok) throw new Error();
    const json=await res.json();
    // Parse CSV
    const lines=(json.contents||'').split('\n').slice(1).filter(l=>l.trim());
    allFires=lines.slice(0,400).map(line=>{
      const cols=line.split(',');
      return{lat:parseFloat(cols[0]),lon:parseFloat(cols[1]),bright:parseFloat(cols[2]),src:'VIIRS'};
    }).filter(f=>!isNaN(f.lat)&&!isNaN(f.lon));
    if(!allFires.length) throw new Error('no data');
    document.getElementById('lbl-fires').textContent=`${allFires.length} FIRES`;
    setStatus('fires','fire',`${allFires.length} FIRES`);
    setTimestamp('ts-quakes');
    mergeIncidents();
    rebuildGlobePoints();
  } catch(e){
    // Fallback: load static known fire hotspot regions (dry season approximate)
    loadDemoFires();
  }
}

function loadDemoFires(){
  // Representative fire hotspot coordinates based on typical active fire seasons
  const hotspots=[
    // Amazon
    {lat:-8.5,lon:-63.2,bright:340},{lat:-9.1,lon:-60.4,bright:355},{lat:-7.8,lon:-72.1,bright:330},
    {lat:-10.2,lon:-55.8,bright:345},{lat:-12.4,lon:-58.3,bright:360},
    // Congo Basin
    {lat:-1.2,lon:22.4,bright:332},{lat:-3.8,lon:19.7,bright:318},{lat:2.1,lon:18.3,bright:325},
    {lat:-5.1,lon:23.8,bright:340},{lat:-7.4,lon:26.2,bright:335},
    // Southeast Asia
    {lat:1.5,lon:111.2,bright:350},{lat:0.8,lon:113.4,bright:365},{lat:2.2,lon:116.7,bright:342},
    {lat:-2.1,lon:114.3,bright:358},{lat:3.4,lon:117.8,bright:371},
    // Siberia
    {lat:61.2,lon:116.4,bright:320},{lat:63.8,lon:121.7,bright:315},{lat:59.4,lon:112.3,bright:328},
    // Australia
    {lat:-32.4,lon:148.2,bright:335},{lat:-35.1,lon:149.7,bright:348},{lat:-28.8,lon:153.2,bright:362},
    // Western USA
    {lat:38.4,lon:-120.8,bright:342},{lat:41.2,lon:-123.4,bright:355},{lat:37.8,lon:-119.2,bright:365},
    // Southern Africa
    {lat:-15.2,lon:30.4,bright:330},{lat:-12.8,lon:28.7,bright:340},{lat:-18.4,lon:24.1,bright:325},
    {lat:-16.8,lon:35.6,bright:335},{lat:-11.3,lon:32.9,bright:348},
    // Sahel
    {lat:13.4,lon:2.1,bright:322},{lat:11.8,lon:8.4,bright:318},{lat:14.2,lon:14.7,bright:330},
  ];
  allFires=hotspots.map(h=>({...h,src:'DEMO'}));
  setStatus('fires','amber',`${allFires.length} FIRES (DEMO)`);
  mergeIncidents();
  rebuildGlobePoints();
}

// ══════════════════════════════════════════════════════
//  CONFLICTS — load static curated data
// ══════════════════════════════════════════════════════
function loadConflicts(){
  allConflicts=CONFLICT_ZONES;
  mergeIncidents();
  rebuildGlobePoints();
}

// ══════════════════════════════════════════════════════
//  MERGE INCIDENTS PANEL
// ══════════════════════════════════════════════════════
function mergeIncidents(){
  const items=[];

  allQuakes.forEach(q=>{
    const p=q.properties;
    const mag=p.mag?.toFixed(1)||'?';
    const t=new Date(p.time);
    const ts=`${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}Z`;
    const cls=+p.mag>=6?'high':+p.mag>=4?'medium':'low';
    const ac=+p.mag>=6?'alert-item':'';
    items.push({sort:p.mag||0, html:`<div class="incident-item ${ac}" onclick="focusFlight(${q.geometry.coordinates[0]},${q.geometry.coordinates[1]})">
      <div class="inc-sev ${cls}">M${mag}</div>
      <div><div class="inc-text">${(p.place||'Unknown').substring(0,46)}</div>
      <div class="inc-loc">${ts} · USGS · D:${q.geometry.coordinates[2]?.toFixed(0)}km</div></div>
    </div>`});
  });

  allGdacs.forEach(g=>{
    const lbl={EQ:'⚡EQ',TC:'🌀TC',FL:'🌊FL',VO:'🌋VO',DR:'☀DR',WF:'🔥WF',EV:'⚠EV'}[g.type]||g.type;
    items.push({sort:g.severity==='high'?5:3, html:`<div class="incident-item" onclick="globe&&globe.pointOfView({lat:${g.lat},lng:${g.lon},altitude:1.2},700)">
      <div class="inc-sev ${g.severity}">${lbl}</div>
      <div><div class="inc-text">${g.title.substring(0,46)}</div>
      <div class="inc-loc">GDACS ALERT</div></div>
    </div>`});
  });

  allFires.slice(0,15).forEach(f=>{
    items.push({sort:1, html:`<div class="incident-item">
      <div class="inc-sev fire">🔥</div>
      <div><div class="inc-text">Active fire detection</div>
      <div class="inc-loc">LAT ${f.lat?.toFixed(2)} LON ${f.lon?.toFixed(2)} · NASA ${f.src}</div></div>
    </div>`});
  });

  allConflicts.filter(c=>c.intensity==='high').forEach(c=>{
    items.push({sort:4, html:`<div class="incident-item" onclick="globe&&globe.pointOfView({lat:${c.lat},lng:${c.lon},altitude:1.0},700)">
      <div class="inc-sev conflict">⚔</div>
      <div><div class="inc-text">${c.name} — ${c.type}</div>
      <div class="inc-loc">${c.actors}</div></div>
    </div>`});
  });

  items.sort((a,b)=>b.sort-a.sort);
  document.getElementById('incident-list').innerHTML=items.map(i=>i.html).join('')||
    `<div class="loading-row" style="color:var(--muted)">NO EVENTS</div>`;
}

// ══════════════════════════════════════════════════════
//  NEWS FEED — RSS via allorigins
// ══════════════════════════════════════════════════════
const NEWS_FEEDS=[
  {name:'BBC WORLD', url:'http://feeds.bbci.co.uk/news/world/rss.xml'},
  {name:'REUTERS',   url:'https://feeds.reuters.com/reuters/worldNews'},
  {name:'AL JAZEERA',url:'https://www.aljazeera.com/xml/rss/all.xml'},
];
async function fetchNews(){
  const list=document.getElementById('news-list');
  const allItems=[];
  for(const feed of NEWS_FEEDS){
    try{
      const proxy=`https://api.allorigins.win/get?url=${encodeURIComponent(feed.url)}`;
      const res=await fetch(proxy,{signal:AbortSignal.timeout(7000)});
      if(!res.ok) continue;
      const json=await res.json();
      const xml=new DOMParser().parseFromString(json.contents,'text/xml');
      const items=Array.from(xml.querySelectorAll('item')).slice(0,6);
      items.forEach(item=>{
        const title=item.querySelector('title')?.textContent||'';
        const link=item.querySelector('link')?.textContent||'';
        const pub=item.querySelector('pubDate')?.textContent||'';
        const dt=pub?new Date(pub):new Date();
        allItems.push({src:feed.name,title:title.substring(0,90),link,time:dt});
      });
    } catch(e){}
  }
  allItems.sort((a,b)=>b.time-a.time);
  if(!allItems.length){list.innerHTML=`<div class="loading-row" style="color:var(--muted)">FEEDS UNAVAILABLE</div>`;return;}
  const n=nowIST();
  list.innerHTML=allItems.slice(0,24).map(item=>{
    const ago=Math.round((n-item.time)/60000);
    const agoStr=ago<60?`${ago}m ago`:`${Math.round(ago/60)}h ago`;
    return `<div class="news-item" onclick="window.open('${item.link}','_blank')">
      <div class="news-src">${item.src}</div>
      <div class="news-title">${item.title}</div>
      <div class="news-time">${agoStr}</div>
    </div>`;
  }).join('');
  setTimestamp('ts-news');
  flashPanel('news-panel');
}

// ══════════════════════════════════════════════════════
//  WEATHER
// ══════════════════════════════════════════════════════
const CITIES=[
  {name:'NEW YORK',lat:40.71,lon:-74.01},{name:'LONDON',lat:51.51,lon:-0.13},
  {name:'MOSCOW',lat:55.75,lon:37.62},{name:'BEIJING',lat:39.91,lon:116.39},
  {name:'SYDNEY',lat:-33.87,lon:151.21},{name:'DUBAI',lat:25.20,lon:55.27},
  {name:'TOKYO',lat:35.69,lon:139.69},{name:'MUMBAI',lat:19.08,lon:72.88},
];
const WX={0:'CLR',1:'CLR',2:'P.CLD',3:'OVC',45:'FOG',48:'FOG',51:'DZL',53:'DZL',55:'DZL',
  61:'RAIN',63:'RAIN',65:'H.RAIN',71:'SNOW',73:'SNOW',75:'H.SNOW',80:'SHWR',81:'SHWR',82:'H.SHWR',95:'STRM',99:'STRM'};
function toF(c){return Math.round(c*9/5+32)}
function tempColor(c){return c>35?'#ff6b6b':c>25?'#ffd700':c<0?'#7eb8f7':'var(--accent)'}

async function fetchWeather(){
  try{
    const lats=CITIES.map(c=>c.lat).join(','),lons=CITIES.map(c=>c.lon).join(',');
    const res=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,windspeed_10m,weathercode&wind_speed_unit=kn&timezone=UTC`,{signal:AbortSignal.timeout(8000)});
    if(!res.ok) throw new Error();
    const data=await res.json();
    wxData=Array.isArray(data)?data:[data];
    if(!wxData.length||wxData[0].error) throw new Error();
    renderWeather();
    flashPanel('weather-panel');
  } catch(e){
    // Try one at a time
    wxData=[];
    for(let i=0;i<4;i++){
      try{
        const c=CITIES[i];
        const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,windspeed_10m,weathercode&wind_speed_unit=kn&timezone=UTC`);
        wxData.push(await r.json());
      }catch{wxData.push(null);}
    }
    renderWeather();
  }
}
function renderWeather(){
  const grid=document.getElementById('weather-grid');
  const displayCities=wxData.length<8?CITIES.slice(0,4):CITIES;
  grid.innerHTML=displayCities.map((city,i)=>{
    const r=wxData[i];
    if(!r?.current) return `<div class="wx-cell"><div class="wx-city">${city.name}</div><div class="wx-temp" style="color:var(--muted)">--°</div><div class="wx-desc">N/A</div></div>`;
    const c=Math.round(r.current.temperature_2m);
    const spd=Math.round(r.current.windspeed_10m||0);
    const desc=WX[r.current.weathercode]||'--';
    const disp=wxUnit==='C'?`${c}°C`:`${toF(c)}°F`;
    return `<div class="wx-cell">
      <div class="wx-city">${city.name}</div>
      <div class="wx-temp" style="color:${tempColor(c)}">${disp}</div>
      <div class="wx-desc">${desc}</div>
      <div class="wx-stat">💨 ${spd}kts</div>
    </div>`;
  }).join('');
}
function toggleWxUnit(){
  wxUnit=wxUnit==='C'?'F':'C';
  document.getElementById('wx-toggle').textContent=wxUnit==='C'?'→ °F':'→ °C';
  if(wxData.length) renderWeather();
}

// ══════════════════════════════════════════════════════
//  CAMS
// ══════════════════════════════════════════════════════
const CAMS=[
  {label:'TIMES SQ · NYC',   src:'https://webcams.nyctmc.org/api/cameras/39a4dc1f-1a5e-4bf2-9b4b-48a3b5e28805/image'},
  {label:'LONDON · TFL A2',  src:'https://s3-eu-west-1.amazonaws.com/jamcams.tfl.gov.uk/00002.01453.jpg'},
  {label:'I-95 · MARYLAND',  src:'https://chart.maryland.gov/video/Cams/I-95_at_Md_32_NB.jpg'},
  {label:'SHIBUYA · TOKYO',  src:null},
];
function camError(img){
  const cell=img.parentElement;img.remove();
  const badge=cell.querySelector('.cam-live');if(badge) badge.remove();
  const ph=document.createElement('div');ph.className='cam-placeholder';
  ph.innerHTML=`<div class="cam-icon">📡</div><div>NO SIGNAL</div>`;
  cell.insertBefore(ph,cell.querySelector('.cam-label'));
}
function renderCams(){
  document.getElementById('cam-grid').innerHTML=CAMS.map(c=>{
    if(!c.src) return `<div class="cam-cell"><div class="cam-placeholder"><div class="cam-icon">🔴</div><div>RESTRICTED</div></div><div class="cam-label">${c.label}</div></div>`;
    return `<div class="cam-cell">
      <div class="cam-live"><div class="cam-dot"></div>LIVE</div>
      <img class="cam-img" src="${c.src}?t=${Date.now()}" alt="${c.label}" onerror="camError(this)" loading="lazy">
      <div class="cam-label">${c.label}</div>
    </div>`;
  }).join('');
}
function refreshCams(){
  document.querySelectorAll('.cam-img').forEach(img=>{img.src=img.src.split('?')[0]+'?t='+Date.now();});
}

// ══════════════════════════════════════════════════════
//  CSV EXPORT
// ══════════════════════════════════════════════════════
function exportCSV(type){
  let rows=[],filename='';
  if(type==='flights'){
    filename='flights.csv';
    rows=[['callsign','country','altitude_m','speed_kts','heading','lat','lon']];
    allFlights.forEach(s=>rows.push([(s[1]||'').trim(),s[2]||'',s[7]!=null?Math.round(s[7]):'',s[9]!=null?Math.round(s[9]*1.94):'',s[10]!=null?Math.round(s[10]):'',s[6]!=null?s[6].toFixed(4):'',s[5]!=null?s[5].toFixed(4):'']));
  } else if(type==='ships'){
    filename='ships.csv';
    rows=[['vessel','flag','speed_kts','destination','type','lat','lon']];
    allShips.forEach(s=>rows.push([s.name,s.flag,s.spd,s.dest,s.type,s.lat,s.lon]));
  } else if(type==='quakes'){
    filename='earthquakes.csv';
    rows=[['magnitude','place','depth_km','lat','lon','time_utc']];
    allQuakes.forEach(q=>{const p=q.properties,[lon,lat,dep]=q.geometry.coordinates;rows.push([p.mag?.toFixed(1),p.place||'',dep?.toFixed(0),lat?.toFixed(4),lon?.toFixed(4),new Date(p.time).toISOString()]);});
  } else if(type==='fires'){
    filename='fires.csv';
    rows=[['lat','lon','brightness','source']];
    allFires.forEach(f=>rows.push([f.lat,f.lon,f.bright||'',f.src]));
  } else if(type==='conflicts'){
    filename='conflicts.csv';
    rows=[['name','type','intensity','actors','lat','lon']];
    allConflicts.forEach(c=>rows.push([c.name,c.type,c.intensity,c.actors,c.lat,c.lon]));
  }
  const csv=rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob=new Blob([csv],{type:'text/csv'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=filename;a.click();URL.revokeObjectURL(a.href);
}
function exportAll(){
  ['flights','ships','quakes','fires','conflicts'].forEach((t,i)=>setTimeout(()=>exportCSV(t),i*200));
}

// ══════════════════════════════════════════════════════
//  PANEL FLASH
// ══════════════════════════════════════════════════════
function flashPanel(id){
  const p=document.getElementById(id);if(!p) return;
  p.classList.remove('refreshing');void p.offsetWidth;p.classList.add('refreshing');
  setTimeout(()=>p.classList.remove('refreshing'),600);
}

// ══════════════════════════════════════════════════════
//  BOOT
// ══════════════════════════════════════════════════════
async function boot(){
  initGlobe();
  renderCams();
  loadConflicts();
  loadDemoShips();
  loadDemoFlights();
  fetchQuakes();
  fetchGdacs();
  fetchFires();
  fetchWeather();
  fetchNews();
  // After real flights come in, overlay them
  setTimeout(fetchFlights, 500);

  setInterval(fetchFlights,           REFRESH_FLIGHTS*1000);
  setInterval(()=>{fetchQuakes();fetchGdacs();}, REFRESH_QUAKES*1000);
  setInterval(fetchWeather,           REFRESH_WEATHER*1000);
  setInterval(refreshCams,            REFRESH_CAMS*1000);
  setInterval(fetchFires,             REFRESH_FIRES*1000);
  setInterval(fetchNews,              REFRESH_NEWS*1000);
}

boot();
