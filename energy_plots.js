const sfData = [
  {year:2008, annual:2338.0, cumulative:59851.9},
  {year:2009, annual:2389.7, cumulative:62241.6},
  {year:2010, annual:2062.6, cumulative:64304.2},
  {year:2011, annual:2313.7, cumulative:66617.9},
  {year:2012, annual:2410.8, cumulative:69028.7},
  {year:2013, annual:1940.7, cumulative:70969.4},
  {year:2014, annual:2339.4, cumulative:73308.8},
  {year:2015, annual:2272.5, cumulative:75581.3},
  {year:2016, annual:1969.2, cumulative:77550.5},
  {year:2017, annual:2274.6, cumulative:79825.1}
];

const lcoeBase = [
  {tech:'Utility Solar PV', min:38, max:78},
  {tech:'Onshore Wind', min:37, max:86},
  {tech:'Offshore Wind', min:70, max:157},
  {tech:'U.S. Nuclear', min:141, max:220}
].map(d => ({...d, mid:(d.min+d.max)/2, spread:d.max-d.min}));

function linePath(points) {
  return points.map((p, i) => `${i===0?'M':'L'} ${p[0]} ${p[1]}`).join(' ');
}
function fmt(n){ return '$' + n; }

function renderSpentFuel(mode='both') {
  const svg = document.getElementById('spentFuel');
  if (!svg) return;
  svg.innerHTML = '';
  const W=1100,H=560,m={t:60,r:100,b:80,l:100};
  const cw=W-m.l-m.r, ch=H-m.t-m.b;
  const years = sfData.map(d=>d.year);
  const x = i => m.l + i*(cw/(sfData.length-1));
  const yA = v => m.t + ch - (v/2800)*ch;
  const yC = v => m.t + ch - ((v-56000)/(83000-56000))*ch;

  // Title moved to HTML or styled better here
  svg.insertAdjacentHTML('beforeend', `<text x="${W/2}" y="30" text-anchor="middle" font-size="28" font-weight="700" fill="#111827">U.S. Spent Nuclear Fuel Accumulation</text>`);
  svg.insertAdjacentHTML('beforeend', `<text x="${W/2}" y="55" text-anchor="middle" font-size="16" fill="#6b7280">Bars: Annual Discharged (MTU) | Line: Cumulative Inventory (MTU)</text>`);

  for(let i=0;i<=5;i++){
    const y = m.t + (ch/5)*i;
    svg.insertAdjacentHTML('beforeend', `<line x1="${m.l}" y1="${y}" x2="${W-m.r}" y2="${y}" stroke="#f3f4f6" stroke-width="1"/>`);
  }

  years.forEach((yr,i)=>{
    svg.insertAdjacentHTML('beforeend', `<text x="${x(i)}" y="${H-45}" text-anchor="middle" font-size="14" fill="#4b5563">${yr}</text>`);
  });
  svg.insertAdjacentHTML('beforeend', `<text x="${W/2}" y="${H-15}" text-anchor="middle" font-size="16" font-weight="600" fill="#374151">Year</text>`);
  svg.insertAdjacentHTML('beforeend', `<text x="30" y="${H/2}" text-anchor="middle" font-size="16" font-weight="600" fill="#374151" transform="rotate(-90 30 ${H/2})">Annual (MTU)</text>`);
  svg.insertAdjacentHTML('beforeend', `<text x="${W-30}" y="${H/2}" text-anchor="middle" font-size="16" font-weight="600" fill="#374151" transform="rotate(90 ${W-30} ${H/2})">Cumulative (MTU)</text>`);

  if (mode !== 'cumulative') {
    sfData.forEach((d,i)=>{
      const bw = 50;
      const h = m.t + ch - yA(d.annual);
      svg.insertAdjacentHTML('beforeend', `<rect x="${x(i)-bw/2}" y="${yA(d.annual)}" width="${bw}" height="${Math.max(0, h)}" rx="6" fill="#93c5fd" opacity="0.8"/>`);
    });
  }
  if (mode !== 'annual') {
    const pts = sfData.map((d,i)=>[x(i), yC(d.cumulative)]);
    svg.insertAdjacentHTML('beforeend', `<path d="${linePath(pts)}" fill="none" stroke="#1e40af" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`);
    pts.forEach((p,i)=>{
      svg.insertAdjacentHTML('beforeend', `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#1e40af" stroke="white" stroke-width="2"/>`);
    });
    
    const last = pts[pts.length-1];
    // Moved annotation further left and slightly higher to avoid overlapping the curve and the point
    const annX = 660;
    const annY = 100;
    svg.insertAdjacentHTML('beforeend', `<path d="M ${last[0]} ${last[1]} Q ${last[0]} ${last[1]-80} ${annX+160} ${annY+20}" fill="none" stroke="#ef4444" stroke-width="2" stroke-dasharray="4,4"/>`);
    svg.insertAdjacentHTML('beforeend', `<text x="${annX}" y="${annY}" font-size="16" fill="#ef4444" font-weight="700" text-anchor="start">No permanent U.S. disposal</text>`);
    svg.insertAdjacentHTML('beforeend', `<text x="${annX}" y="${annY+22}" font-size="14" fill="#374151" text-anchor="start">2017 total: 79,825 MTU</text>`);
  }
}

function setSF(mode){
  document.querySelectorAll('.sf-btn').forEach(b=>b.classList.remove('active'));
  const btnId = mode==='both'?'sf-both':mode==='annual'?'sf-annual':'sf-cum';
  const btn = document.getElementById(btnId);
  if(btn) btn.classList.add('active');
  renderSpentFuel(mode);
}

function renderLCOE(){
  const svg = document.getElementById('lcoe');
  if (!svg) return;
  svg.innerHTML='';
  const showMid = document.getElementById('showMid').checked;
  const showBand = document.getElementById('showBand').checked;
  const sortMode = document.getElementById('sortMode').value;
  const W=1100,H=520,m={t:70,r:80,b:70,l:200};
  const cw=W-m.l-m.r, ch=H-m.t-m.b;
  let data = [...lcoeBase];
  if(sortMode==='mid') data.sort((a,b)=>a.mid-b.mid);
  if(sortMode==='max') data.sort((a,b)=>a.max-b.max);
  if(sortMode==='spread') data.sort((a,b)=>a.spread-b.spread);
  const x = v => m.l + (v/240)*cw;
  const yGap = ch/(data.length);

  svg.insertAdjacentHTML('beforeend', `<text x="${W/2}" y="30" text-anchor="middle" font-size="28" font-weight="700" fill="#111827">Energy Generation Cost Comparison</text>`);
  svg.insertAdjacentHTML('beforeend', `<text x="${W/2}" y="55" text-anchor="middle" font-size="16" fill="#6b7280">Unsubsidized Levelized Cost of Energy (LCOE) in $/MWh</text>`);

  if(showBand){
    svg.insertAdjacentHTML('beforeend', `<rect x="${x(0)}" y="${m.t}" width="${x(90)-x(0)}" height="${ch}" fill="#ecfdf5" rx="12"/>`);
    // Moved text label down to avoid overlapping with chart subtitle
    svg.insertAdjacentHTML('beforeend', `<text x="${(x(0)+x(90))/2}" y="${m.t+20}" text-anchor="middle" font-size="14" font-weight="600" fill="#059669">Competitive Renewables Zone</text>`);
  }

  for(let tick=0; tick<=240; tick+=40){
    const tx = x(tick);
    svg.insertAdjacentHTML('beforeend', `<line x1="${tx}" y1="${m.t}" x2="${tx}" y2="${H-m.b}" stroke="#f3f4f6" stroke-width="1"/>`);
    svg.insertAdjacentHTML('beforeend', `<text x="${tx}" y="${H-50}" text-anchor="middle" font-size="14" fill="#4b5563">${tick}</text>`);
  }
  svg.insertAdjacentHTML('beforeend', `<text x="${W/2}" y="${H-15}" text-anchor="middle" font-size="16" font-weight="600" fill="#374151">LCOE ($/MWh)</text>`);

  data.forEach((d,idx)=>{
    const y = m.t + yGap*(idx + 0.5);
    const isNuclear = d.tech==='U.S. Nuclear';
    const color = isNuclear ? '#dc2626' : '#2563eb';
    
    // Track labels
    svg.insertAdjacentHTML('beforeend', `<text x="${m.l-20}" y="${y+5}" text-anchor="end" font-size="16" font-weight="500" fill="#1f2937">${d.tech}</text>`);
    
    // Bar
    svg.insertAdjacentHTML('beforeend', `<line x1="${x(d.min)}" y1="${y}" x2="${x(d.max)}" y2="${y}" stroke="${color}" stroke-width="14" stroke-linecap="round" opacity="0.9"/>`);
    
    // Values
    svg.insertAdjacentHTML('beforeend', `<text x="${x(d.min)-10}" y="${y+5}" text-anchor="end" font-size="13" font-weight="600" fill="${color}">${fmt(d.min)}</text>`);
    svg.insertAdjacentHTML('beforeend', `<text x="${x(d.max)+10}" y="${y+5}" text-anchor="start" font-size="13" font-weight="600" fill="${color}">${fmt(d.max)}</text>`);
    
    if(showMid){
      svg.insertAdjacentHTML('beforeend', `<circle cx="${x(d.mid)}" cy="${y}" r="7" fill="white" stroke="${color}" stroke-width="3"/>`);
      svg.insertAdjacentHTML('beforeend', `<text x="${x(d.mid)}" y="${y-15}" text-anchor="middle" font-size="12" font-weight="700" fill="#374151">${d.mid.toFixed(0)}</text>`);
    }
  });

  const nIdx = data.findIndex(d=>d.tech==='U.S. Nuclear');
  if (nIdx !== -1) {
    const ny = m.t + yGap*(nIdx + 0.5);
    svg.insertAdjacentHTML('beforeend', `<path d="M ${x(210)} ${ny-60} L ${x(190)} ${ny-15}" fill="none" stroke="#dc2626" stroke-width="2" marker-end="url(#arrowhead)"/>`);
    svg.insertAdjacentHTML('beforeend', `<text x="${x(212)}" y="${ny-65}" font-size="14" fill="#dc2626" font-weight="700">Highest Cost Profile</text>`);
  }
}

// Initialization
window.addEventListener('DOMContentLoaded', () => {
  const sfBoth = document.getElementById('sf-both');
  const sfAnnual = document.getElementById('sf-annual');
  const sfCum = document.getElementById('sf-cum');
  const showMid = document.getElementById('showMid');
  const showBand = document.getElementById('showBand');
  const sortMode = document.getElementById('sortMode');

  if(sfBoth) sfBoth.onclick = ()=>setSF('both');
  if(sfAnnual) sfAnnual.onclick = ()=>setSF('annual');
  if(sfCum) sfCum.onclick = ()=>setSF('cumulative');
  if(showMid) showMid.onchange = renderLCOE;
  if(showBand) showBand.onchange = renderLCOE;
  if(sortMode) sortMode.onchange = renderLCOE;

  setSF('both');
  renderLCOE();
});
