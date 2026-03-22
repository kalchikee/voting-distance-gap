'use strict';
const GEORGIA = [-83.5, 32.7];
let map, data2020, data2024, equityData;
let currentYear = '2020', currentMetric = 'distance';

const METRIC_CONFIG = {
  distance: {field:'median_distance_miles', range:[0,2,4,7,10], colors:['#44cc44','#ffd700','#ff7b00','#e84141']},
  burden: {field:'voting_distance_burden_score', range:[0,20,40,65,100], colors:['#44cc44','#ffd700','#ff7b00','#e84141']},
  black: {field:'pct_black', range:[0,20,40,60,100], colors:['#44cc44','#ffd700','#ff7b00','#e84141']},
  income: {field:'median_income', range:[80000,60000,45000,30000,20000], colors:['#44cc44','#ffd700','#ff7b00','#e84141']}
};

map = new maplibregl.Map({
  container:'map',
  style:{version:8,sources:{base:{type:'raster',tiles:['https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'],tileSize:256,attribution:'© CARTO © OSM'}},layers:[{id:'base',type:'raster',source:'base'}]},
  center:GEORGIA, zoom:7
});
map.addControl(new maplibregl.NavigationControl({showCompass:false}),'bottom-right');

map.on('load', () => {
  Promise.all([
    fetch('data/precincts_distance_2020.geojson').then(r=>r.json()),
    fetch('data/precincts_distance_2024.geojson').then(r=>r.json()),
    fetch('data/polling_places_2020.geojson').then(r=>r.json()),
    fetch('data/polling_places_2024.geojson').then(r=>r.json()),
    fetch('data/closures.geojson').then(r=>r.json()),
    fetch('data/equity_stats.json').then(r=>r.json()),
  ]).then(([d2020, d2024, pp2020, pp2024, closures, equity]) => {
    data2020 = d2020; data2024 = d2024;
    equityData = equity;

    document.getElementById('stat-closed').textContent = equity.total_closures;
    buildEquityBars(equity);

    map.addSource('counties', {type:'geojson', data:d2020});
    map.addSource('polling', {type:'geojson', data:pp2020});
    map.addSource('closures', {type:'geojson', data:closures});

    map.addLayer({
      id:'county-fill', type:'fill', source:'counties',
      paint:{
        'fill-color':getColorExpr('distance'),
        'fill-opacity':0.72
      }
    });
    map.addLayer({id:'county-outline', type:'line', source:'counties', paint:{'line-color':'#252933','line-width':0.6}});
    map.addLayer({
      id:'polling-open', type:'circle', source:'polling',
      filter:['==',['get','status'],'open'],
      layout:{visibility:'none'},
      paint:{'circle-radius':3,'circle-color':'#3b9ddd','circle-opacity':0.8,'circle-stroke-width':0.5,'circle-stroke-color':'rgba(0,0,0,0.4)'}
    });
    map.addLayer({
      id:'closure-points', type:'circle', source:'closures',
      paint:{'circle-radius':5,'circle-color':'#e84141','circle-opacity':0.9,'circle-stroke-width':1.5,'circle-stroke-color':'#fff'}
    });

    // Pulsing effect for closures
    map.addLayer({
      id:'closure-halo', type:'circle', source:'closures',
      paint:{'circle-radius':10,'circle-color':'#e84141','circle-opacity':0.2,'circle-blur':0.5}
    });

    map.on('mouseenter','county-fill',()=>map.getCanvas().style.cursor='pointer');
    map.on('mouseleave','county-fill',()=>map.getCanvas().style.cursor='');
    map.on('click','county-fill', e => showCountyDetail(e.features[0].properties));
    map.on('mouseenter','closure-points',()=>map.getCanvas().style.cursor='pointer');
    map.on('mouseleave','closure-points',()=>map.getCanvas().style.cursor='');
    map.on('click','closure-points', e => showClosureDetail(e.features[0].properties));

    setupControls();
    document.getElementById('info-close').addEventListener('click',()=>{
      document.getElementById('info-panel').style.display='none';
      document.getElementById('about-panel').style.display='';
    });
  });
});

function getColorExpr(metric) {
  const cfg = METRIC_CONFIG[metric];
  const f = cfg.field;
  if (metric === 'income') {
    return ['interpolate',['linear'],['get',f],20000,'#e84141',35000,'#ff7b00',50000,'#ffd700',70000,'#44cc44'];
  }
  return ['interpolate',['linear'],['get',f],cfg.range[0],'#44cc44',cfg.range[2],'#ffd700',cfg.range[3],'#ff7b00',cfg.range[4],'#e84141'];
}

function buildEquityBars(equity) {
  const container = document.getElementById('equity-bars');
  equity.median_distance_by_pct_black.forEach(q => {
    const d2020 = q.median_dist_2020;
    const d2024 = q.median_dist_2024;
    const maxVal = 10;
    const div = document.createElement('div');
    div.className = 'equity-bar-row';
    div.innerHTML = `
      <div class="equity-bar-label"><span>${q.bracket}</span><span style="color:var(--text)">${d2020}→<span style="color:#ff8888">${d2024} mi</span></span></div>
      <div class="equity-bar-track">
        <div class="equity-bar-fill" style="width:${(d2020/maxVal*100).toFixed(0)}%;background:#3498db"></div>
        <div class="equity-bar-fill" style="width:${((d2024-d2020)/maxVal*100).toFixed(0)}%;background:#e84141"></div>
      </div>
    `;
    container.appendChild(div);
  });
  const note = document.createElement('div');
  note.style.cssText = 'font-size:10px;color:var(--muted);margin-top:6px;display:flex;gap:8px';
  note.innerHTML = '<span style="color:#3498db">■</span>2020 baseline &nbsp; <span style="color:#e84141">■</span>Added by 2024';
  container.appendChild(note);
}

function showCountyDetail(p) {
  document.getElementById('info-panel').style.display='';
  document.getElementById('about-panel').style.display='none';
  document.getElementById('info-title').textContent = `${p.county} County`;

  // Find matching county in both datasets
  const c2020 = data2020.features.find(f=>f.properties.county===p.county);
  const c2024 = data2024.features.find(f=>f.properties.county===p.county);
  const d2020 = c2020 ? c2020.properties.median_distance_miles : p.median_distance_miles;
  const d2024 = c2024 ? c2024.properties.median_distance_miles : p.median_distance_miles;
  const pp2020 = c2020 ? c2020.properties.total_polling_places : p.total_polling_places;
  const pp2024 = c2024 ? c2024.properties.total_polling_places : p.total_polling_places;
  const change = (d2024 - d2020).toFixed(1);
  const worse = parseFloat(change) > 0;

  document.getElementById('info-content').innerHTML = `
    <div class="before-after">
      <div class="ba-box" style="background:rgba(52,152,219,.08);border-color:rgba(52,152,219,.3)">
        <div class="val" style="color:#3498db">${d2020} mi</div>
        <div class="lbl">2020 median</div>
      </div>
      <div class="ba-box" style="background:rgba(232,65,65,.08);border-color:rgba(232,65,65,.3)">
        <div class="val" style="color:#e74c3c">${d2024} mi</div>
        <div class="lbl">2024 median</div>
      </div>
    </div>
    <div style="text-align:center">
      <span class="change-badge ${worse?'change-worse':'change-same'}">${worse?'▲':'–'} ${worse?'+'+change:'No change'} mi from closures</span>
    </div>
    <div style="height:10px"></div>
    <div class="info-row"><span class="info-key">Polling places 2020</span><span class="info-value">${pp2020}</span></div>
    <div class="info-row"><span class="info-key">Polling places 2024</span><span class="info-value">${pp2024}</span></div>
    <div class="info-row"><span class="info-key">% Black residents</span><span class="info-value">${p.pct_black}%</span></div>
    <div class="info-row"><span class="info-key">Median income</span><span class="info-value">$${Number(p.median_income).toLocaleString()}</span></div>
    <div class="info-row"><span class="info-key">Vehicle ownership</span><span class="info-value">${(p.vehicle_ownership_rate*100).toFixed(0)}%</span></div>
    <div class="info-row"><span class="info-key">Distance burden score</span><span class="info-value">${p.voting_distance_burden_score}/100</span></div>
  `;
}

function showClosureDetail(p) {
  document.getElementById('info-panel').style.display='';
  document.getElementById('about-panel').style.display='none';
  document.getElementById('info-title').textContent = `Closed: ${p.location_name}`;
  document.getElementById('info-content').innerHTML = `
    <div style="padding:8px;background:rgba(232,65,65,.1);border:1px solid rgba(232,65,65,.2);border-radius:6px;font-size:12px;color:#ff8888;margin-bottom:10px">
      ✗ Polling place closed ${p.closure_year}
    </div>
    <div class="info-row"><span class="info-key">County</span><span class="info-value">${p.county}</span></div>
    <div class="info-row"><span class="info-key">% Black residents affected</span><span class="info-value">${p.pct_black_affected}%</span></div>
    <div class="info-row"><span class="info-key">Median income affected area</span><span class="info-value">$${Number(p.median_income_affected).toLocaleString()}</span></div>
    <div class="info-row"><span class="info-key">Avg distance increase</span><span class="info-value">+${p.distance_increase_miles} miles</span></div>
  `;
}

function setupControls() {
  document.getElementById('btn-2020').addEventListener('click',()=>setYear('2020'));
  document.getElementById('btn-2024').addEventListener('click',()=>setYear('2024'));
  document.getElementById('metric-select').addEventListener('change', e => {
    currentMetric = e.target.value;
    map.setPaintProperty('county-fill','fill-color',getColorExpr(currentMetric));
  });
  document.getElementById('show-closures').addEventListener('change', e => {
    ['closure-points','closure-halo'].forEach(l=>map.setLayoutProperty(l,'visibility',e.target.checked?'visible':'none'));
  });
  document.getElementById('show-polling').addEventListener('change', e => {
    map.setLayoutProperty('polling-open','visibility',e.target.checked?'visible':'none');
  });
}

function setYear(year) {
  currentYear = year;
  const data = year==='2020' ? data2020 : data2024;
  map.getSource('counties').setData(data);
  map.setPaintProperty('county-fill','fill-color',getColorExpr(currentMetric));
  document.getElementById('year-label').textContent = year==='2020' ?
    'Showing 2020 — pre-consolidation baseline' : 'Showing 2024 — post-consolidation impact';
  document.querySelectorAll('.year-btn').forEach(b=>b.classList.toggle('active',b.dataset.year===year));
}
