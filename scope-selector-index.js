const https = require('https');

const INCLUSIONS = [
  'Thermal envelope: premium insulation, vapour control layers, air-gap battens, and internal timber cladding.',
  'Furniture package: benches, supports, fascia trims, and backrests in nominated timber.',
  'Sauna-rated LED lighting with concealed mounting tracks.',
  'Controller and sensor low-voltage setup by TH7 as scoped.',
  'Onsite labour, coordination, QA and clean-down.',
  'Red-line coordination: TH7 issues annotated drawings showing electrical connection points, cable sizes/routes, heater/power-unit positions.'
];

const EXCLUSIONS = [
  'Structural framing: base structure (walls, LVLs, lintels, engineer sign-off) by principal builder. TH7 starts from a bare, plumbed, framed shell.',
  'Plumbing & drainage: builder/plumber to rough-in water feeds, drains, tundishes, condensate lines for heaters.',
  'Ceiling framing: builder to complete ceiling framing/substrate ready for TH7 cladding & insulation package.',
  'Mains electrical: licensed electrician to run dedicated circuit(s) from main board to TH7 power unit per supplied load schedule.',
  'Heat-rated cabling: electrician to install specified heat-rated cable between power unit and heaters. TH7 supplies routing + terminations.',
  'Auxiliary wiring: all cabling for lighting, ventilation fans, controls, and automation integration by onsite electrician using TH7 markup.',
  'Floor finishes: builder/tiler to waterproof and tile the sauna floor, including continuous 150 mm skirting tile, prior to TH7 install.',
  'Penetrations & firestopping: core holes, slab penetrations, fire collars and certifications remain under base build scope.',
  'Access & lifting: site to provide clear access, platforms, and any lifting/crane services for heavy equipment.',
  'Make-good & painting: patch/paint to adjoining areas, skirtings, or external walls after TH7 works by builder unless specifically quoted.',
  'Glazing: supply, installation, and sealing of all glass panels, doors, and hardware (e.g., hinges, handles) by builder/glazier, including associated framing modifications.',
  'Ice bath structure: recommend core filled block work for volume - TH7 to line the blockwork in 50mm XPS ready for waterproofing and tiling.'
];

function apiRequest(path, method, token, body) {
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'api.servicem8.com',
      path,
      method,
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json'
      }
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try { resolve(data ? JSON.parse(data) : null); } catch (_) { resolve(data); }
        } else {
          reject(new Error('HTTP ' + res.statusCode + ' ' + data));
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

function wrap(html, js) {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="stylesheet" href="https://platform.servicem8.com/sdk/1.0/sdk.css">
  <script src="https://platform.servicem8.com/sdk/1.0/sdk.js"></script>
  <style>
    body { font-family: -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif; margin: 0; background: #f6f8fb; }
    .wrap { max-width: 760px; margin: 0 auto; padding: 14px; }
    .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 14px; margin-bottom: 10px; }
    h1 { font-size: 18px; margin: 0 0 8px; }
    h2 { font-size: 14px; margin: 0 0 8px; color: #111827; }
    .muted { color: #6b7280; font-size: 12px; margin: 0 0 10px; }
    .tools { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px; }
    button { border: 0; border-radius: 8px; padding: 10px 12px; font-weight: 600; cursor: pointer; }
    .b { background:#111827; color:#fff; }
    .s { background:#e5e7eb; color:#111827; }
    .g { background:#2563eb; color:#fff; width:100%; margin-top:10px; }
    label { display:block; padding:8px; border:1px solid #eef2f7; border-radius:8px; margin:6px 0; font-size:13px; background:#fff; }
    input[type=checkbox] { margin-right:8px; }
    .row { display:grid; grid-template-columns: 1fr; gap:10px; }
    #status { font-size:12px; color:#374151; margin-top:10px; min-height: 16px; }
    @media(min-width:720px){ .row{ grid-template-columns:1fr 1fr; } }
  </style>
</head>
<body>
${html}
<script>${js}</script>
</body>
</html>`;
}

function renderSelector(event) {
  const jobUUID = (event.eventArgs && event.eventArgs.jobUUID) || '';

  const inclusionsHtml = INCLUSIONS.map((t, i) =>
    `<label><input type="checkbox" class="inc" value="${i}" checked />${escapeHtml(t)}</label>`
  ).join('');
  const exclusionsHtml = EXCLUSIONS.map((t, i) =>
    `<label><input type="checkbox" class="exc" value="${i}" checked />${escapeHtml(t)}</label>`
  ).join('');

  const html = `
    <div class="wrap">
      <div class="card">
        <h1>✅❌ TH7 Scope Selector</h1>
        <p class="muted">Tick only what you want included for this quote, then Apply.</p>
        <input type="hidden" id="job_uuid" value="${jobUUID}" />
        <div class="tools">
          <button class="s" id="all">Select all</button>
          <button class="s" id="none">Clear all</button>
          <button class="s" id="sauna">Sauna default</button>
        </div>
        <div class="row">
          <div class="card"><h2>Inclusions</h2>${inclusionsHtml}</div>
          <div class="card"><h2>Exclusions</h2>${exclusionsHtml}</div>
        </div>
        <button class="g" id="apply">Apply to Quote Description</button>
        <div id="status"></div>
      </div>
    </div>`;

  const js = `
    var client = SMClient.init();

    function setAll(v){
      document.querySelectorAll('.inc,.exc').forEach(function(cb){ cb.checked = v; });
    }

    function saunaPreset(){
      setAll(true);
      var labels = Array.from(document.querySelectorAll('label'));
      labels.forEach(function(lbl){
        if (/Ice bath structure/i.test(lbl.textContent || '')) {
          var c = lbl.querySelector('input'); if (c) c.checked = false;
        }
      });
    }

    function values(cls){
      return Array.from(document.querySelectorAll(cls + ':checked')).map(function(x){ return x.value; });
    }

    document.getElementById('all').onclick = function(){ setAll(true); };
    document.getElementById('none').onclick = function(){ setAll(false); };
    document.getElementById('sauna').onclick = function(){ saunaPreset(); };

    document.getElementById('apply').onclick = function(){
      var status = document.getElementById('status');
      status.textContent = 'Applying…';
      var jobUUID = document.getElementById('job_uuid').value;
      client.invoke('apply_selected_scope', {
        job_uuid: jobUUID,
        selected_inclusions: JSON.stringify(values('.inc')),
        selected_exclusions: JSON.stringify(values('.exc'))
      }).then(function(result){
        status.textContent = 'Done.';
        document.body.innerHTML = result;
      }).catch(function(err){
        status.textContent = 'Failed: ' + (err && err.message ? err.message : err);
      });
    };
  `;

  return wrap(html, js);
}

function toIndexArray(raw, maxLen) {
  if (Array.isArray(raw)) return raw.map(x => parseInt(x, 10)).filter(n => Number.isInteger(n) && n >= 0 && n < maxLen);
  if (typeof raw !== 'string') return [];
  try {
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) return arr.map(x => parseInt(x, 10)).filter(n => Number.isInteger(n) && n >= 0 && n < maxLen);
  } catch (_) {}
  return raw.split(',').map(x => parseInt(x, 10)).filter(n => Number.isInteger(n) && n >= 0 && n < maxLen);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderResult(ok, title, msg) {
  const icon = ok ? '✅' : '❌';
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
  <body style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;background:#f6f8fb;padding:16px;">
    <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:16px;text-align:center;">
      <div style="font-size:32px">${icon}</div>
      <h2 style="margin:8px 0 6px">${escapeHtml(title)}</h2>
      <p style="color:#4b5563;line-height:1.4">${escapeHtml(msg)}</p>
      <a href="smapp://navigate/back" style="display:inline-block;margin-top:10px;background:#2563eb;color:white;text-decoration:none;padding:10px 14px;border-radius:8px">Back to Job</a>
    </div>
  </body></html>`;
}

async function applySelectedScope(event) {
  const token = event && event.auth && event.auth.accessToken;
  const jobUUID = (event && event.eventArgs && event.eventArgs.job_uuid) || (event && event.eventArgs && event.eventArgs.jobUUID);
  if (!token || !jobUUID) throw new Error('Missing token or job UUID');

  const selectedInclusionIdx = toIndexArray(event && event.eventArgs ? event.eventArgs.selected_inclusions : null, INCLUSIONS.length);
  const selectedExclusionIdx = toIndexArray(event && event.eventArgs ? event.eventArgs.selected_exclusions : null, EXCLUSIONS.length);

  const selectedInclusions = selectedInclusionIdx.map(i => INCLUSIONS[i]);
  const selectedExclusions = selectedExclusionIdx.map(i => EXCLUSIONS[i]);

  const job = await apiRequest('/api_1.0/job/' + jobUUID + '.json', 'GET', token);
  const existing = (job && job.work_done_description) ? job.work_done_description : '';
  const marker = 'INCLUSIONS (TH7 TEMPLATE)';
  const preamble = existing.indexOf(marker) >= 0 ? existing.split(marker)[0].trim() : existing.trim();

  const lines = ['INCLUSIONS (TH7 TEMPLATE)'];
  if (selectedInclusions.length) {
    selectedInclusions.forEach(x => lines.push('- ' + x));
  } else {
    lines.push('- (None selected)');
  }

  lines.push('', 'EXCLUSIONS (TH7 TEMPLATE)');
  if (selectedExclusions.length) {
    selectedExclusions.forEach(x => lines.push('- ' + x));
  } else {
    lines.push('- (None selected)');
  }

  const merged = [preamble, lines.join('\n')].filter(Boolean).join('\n\n').trim();
  await apiRequest('/api_1.0/job/' + jobUUID + '.json', 'POST', token, { work_done_description: merged });

  return {
    applied_inclusions: selectedInclusions.length,
    applied_exclusions: selectedExclusions.length
  };
}

exports.handler = async (event, context, callback) => {
  const eventName = (event && event.eventName ? event.eventName : '').toLowerCase();
  try {
    if (eventName === 'add_inclusions_exclusions') {
      return callback(null, { eventResponse: renderSelector(event) });
    }

    if (eventName === 'apply_selected_scope') {
      const result = await applySelectedScope(event);
      return callback(null, {
        eventResponse: renderResult(
          true,
          'Scope applied',
          `Updated quote description with ${result.applied_inclusions} inclusion(s) and ${result.applied_exclusions} exclusion(s).`
        )
      });
    }

    return callback(null, { eventResponse: renderResult(false, 'Unknown event', eventName || 'No event name supplied') });
  } catch (err) {
    return callback(null, {
      eventResponse: renderResult(false, 'Update failed', (err && err.message) ? err.message : 'Unknown error')
    });
  }
};
