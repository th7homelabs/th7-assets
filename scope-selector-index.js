'use strict';

var https = require('https');

var INCLUSIONS = [
  'Thermal envelope: premium insulation, vapour control layers, air-gap battens, and internal timber cladding.',
  'Furniture package: benches, supports, fascia trims, and backrests in nominated timber.',
  'Sauna-rated LED lighting with concealed mounting tracks.',
  'Controller and sensor low-voltage setup by TH7 as scoped.',
  'Onsite labour, coordination, QA and clean-down.',
  'Red-line coordination: TH7 issues annotated drawings showing electrical connection points, cable sizes/routes, heater/power-unit positions.'
];

var EXCLUSIONS = [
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

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toIndexArray(raw, maxLen) {
  var arr = [];
  var i, n;
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'string') {
    try { arr = JSON.parse(raw); } catch (e) { arr = raw.split(','); }
  }
  var out = [];
  for (i = 0; i < arr.length; i++) {
    n = parseInt(arr[i], 10);
    if (!isNaN(n) && n >= 0 && n < maxLen) out.push(n);
  }
  return out;
}

function apiRequest(path, method, token, body, cb) {
  var req = https.request({
    hostname: 'api.servicem8.com',
    path: path,
    method: method,
    headers: {
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json'
    }
  }, function(res) {
    var data = '';
    res.on('data', function(c) { data += c; });
    res.on('end', function() {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        if (!data) return cb(null, null);
        try { return cb(null, JSON.parse(data)); } catch (e) { return cb(null, data); }
      }
      cb(new Error('HTTP ' + res.statusCode + ' ' + data));
    });
  });

  req.on('error', cb);
  if (body) req.write(JSON.stringify(body));
  req.end();
}

function wrapPage(innerHtml, innerJs) {
  return '' +
  '<!doctype html><html><head>' +
  '<meta charset="utf-8" />' +
  '<meta name="viewport" content="width=device-width, initial-scale=1" />' +
  '<link rel="stylesheet" href="https://platform.servicem8.com/sdk/1.0/sdk.css">' +
  '<script src="https://platform.servicem8.com/sdk/1.0/sdk.js"></script>' +
  '<style>' +
  'body{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;margin:0;background:#f6f8fb;}' +
  '.wrap{max-width:760px;margin:0 auto;padding:14px;}' +
  '.card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:14px;margin-bottom:10px;}' +
  'h1{font-size:18px;margin:0 0 8px;}h2{font-size:14px;margin:0 0 8px;color:#111827;}' +
  '.muted{color:#6b7280;font-size:12px;margin:0 0 10px;}' +
  '.tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;}' +
  'button{border:0;border-radius:8px;padding:10px 12px;font-weight:600;cursor:pointer;}' +
  '.s{background:#e5e7eb;color:#111827;}.g{background:#2563eb;color:#fff;width:100%;margin-top:10px;}' +
  'label{display:block;padding:8px;border:1px solid #eef2f7;border-radius:8px;margin:6px 0;font-size:13px;background:#fff;}' +
  'input[type=checkbox]{margin-right:8px;}.row{display:grid;grid-template-columns:1fr;gap:10px;}' +
  '#status{font-size:12px;color:#374151;margin-top:10px;min-height:16px;}' +
  '@media(min-width:720px){.row{grid-template-columns:1fr 1fr;}}' +
  '</style></head><body>' + innerHtml + '<script>' + innerJs + '</script></body></html>';
}

function renderResult(ok, title, msg) {
  var icon = ok ? '✅' : '❌';
  return '' +
    '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head>' +
    '<body style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;background:#f6f8fb;padding:16px;">' +
    '<div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:16px;text-align:center;">' +
    '<div style="font-size:32px">' + icon + '</div>' +
    '<h2 style="margin:8px 0 6px">' + escapeHtml(title) + '</h2>' +
    '<p style="color:#4b5563;line-height:1.4">' + escapeHtml(msg) + '</p>' +
    '<a href="smapp://navigate/back" style="display:inline-block;margin-top:10px;background:#2563eb;color:white;text-decoration:none;padding:10px 14px;border-radius:8px">Back to Job</a>' +
    '</div></body></html>';
}

function renderSelector(event) {
  var jobUUID = (event && event.eventArgs && event.eventArgs.jobUUID) ? event.eventArgs.jobUUID : '';
  var i;
  var incHtml = '';
  var excHtml = '';

  for (i = 0; i < INCLUSIONS.length; i++) {
    incHtml += '<label><input type="checkbox" class="inc" value="' + i + '" checked />' + escapeHtml(INCLUSIONS[i]) + '</label>';
  }
  for (i = 0; i < EXCLUSIONS.length; i++) {
    excHtml += '<label><input type="checkbox" class="exc" value="' + i + '" checked />' + escapeHtml(EXCLUSIONS[i]) + '</label>';
  }

  var html = '' +
    '<div class="wrap"><div class="card">' +
    '<h1>✅❌ TH7 Scope Selector</h1>' +
    '<p class="muted">Tick only what you want included for this quote, then Apply.</p>' +
    '<input type="hidden" id="job_uuid" value="' + jobUUID + '" />' +
    '<div class="tools">' +
    '<button class="s" id="all">Select all</button>' +
    '<button class="s" id="none">Clear all</button>' +
    '<button class="s" id="sauna">Sauna default</button>' +
    '</div>' +
    '<div class="row">' +
    '<div class="card"><h2>Inclusions</h2>' + incHtml + '</div>' +
    '<div class="card"><h2>Exclusions</h2>' + excHtml + '</div>' +
    '</div>' +
    '<button class="g" id="apply">Apply to Quote Description</button>' +
    '<div id="status"></div>' +
    '</div></div>';

  var js = '' +
    'var client=SMClient.init();' +
    'function setAll(v){var c=document.querySelectorAll(".inc,.exc");for(var i=0;i<c.length;i++){c[i].checked=v;}}' +
    'function saunaPreset(){setAll(true);var l=document.querySelectorAll("label");for(var i=0;i<l.length;i++){if(/Ice bath structure/i.test(l[i].textContent||"")){var c=l[i].querySelector("input");if(c)c.checked=false;}}}' +
    'function values(sel){var c=document.querySelectorAll(sel+":checked");var o=[];for(var i=0;i<c.length;i++){o.push(c[i].value);}return o;}' +
    'document.getElementById("all").onclick=function(){setAll(true);};' +
    'document.getElementById("none").onclick=function(){setAll(false);};' +
    'document.getElementById("sauna").onclick=function(){saunaPreset();};' +
    'document.getElementById("apply").onclick=function(){' +
      'var s=document.getElementById("status");s.textContent="Applying...";' +
      'var jobUUID=document.getElementById("job_uuid").value;' +
      'client.invoke("apply_selected_scope",{' +
        'job_uuid:jobUUID,' +
        'selected_inclusions:JSON.stringify(values(".inc")),' +
        'selected_exclusions:JSON.stringify(values(".exc"))' +
      '}).then(function(r){s.textContent="Done.";document.body.innerHTML=r;}).catch(function(err){s.textContent="Failed: "+(err&&err.message?err.message:err);});' +
    '};';

  return wrapPage(html, js);
}

function applySelectedScope(event, callback) {
  var token = event && event.auth && event.auth.accessToken;
  var args = event && event.eventArgs ? event.eventArgs : {};
  var jobUUID = args.job_uuid || args.jobUUID;
  if (!token || !jobUUID) return callback(new Error('Missing token or job UUID'));

  var idxIn = toIndexArray(args.selected_inclusions, INCLUSIONS.length);
  var idxEx = toIndexArray(args.selected_exclusions, EXCLUSIONS.length);
  var i;
  var selectedIn = [];
  var selectedEx = [];
  for (i = 0; i < idxIn.length; i++) selectedIn.push(INCLUSIONS[idxIn[i]]);
  for (i = 0; i < idxEx.length; i++) selectedEx.push(EXCLUSIONS[idxEx[i]]);

  apiRequest('/api_1.0/job/' + jobUUID + '.json', 'GET', token, null, function(err, job) {
    if (err) return callback(err);

    var existing = (job && job.work_done_description) ? job.work_done_description : '';
    var marker = 'INCLUSIONS (TH7 TEMPLATE)';
    var preamble = existing.indexOf(marker) >= 0 ? existing.split(marker)[0].trim() : existing.trim();

    var lines = ['INCLUSIONS (TH7 TEMPLATE)'];
    if (selectedIn.length) {
      for (i = 0; i < selectedIn.length; i++) lines.push('- ' + selectedIn[i]);
    } else {
      lines.push('- (None selected)');
    }

    lines.push('');
    lines.push('EXCLUSIONS (TH7 TEMPLATE)');
    if (selectedEx.length) {
      for (i = 0; i < selectedEx.length; i++) lines.push('- ' + selectedEx[i]);
    } else {
      lines.push('- (None selected)');
    }

    var merged = (preamble ? preamble + '\n\n' : '') + lines.join('\n');

    apiRequest('/api_1.0/job/' + jobUUID + '.json', 'POST', token, { work_done_description: merged }, function(err2) {
      if (err2) return callback(err2);
      callback(null, { inc: selectedIn.length, exc: selectedEx.length });
    });
  });
}

exports.handler = function(event, context, callback) {
  var eventName = (event && event.eventName ? String(event.eventName).toLowerCase() : '');

  if (eventName === 'add_inclusions_exclusions') {
    return callback(null, { eventResponse: renderSelector(event) });
  }

  if (eventName === 'apply_selected_scope') {
    return applySelectedScope(event, function(err, result) {
      if (err) {
        return callback(null, { eventResponse: renderResult(false, 'Update failed', err.message || 'Unknown error') });
      }
      return callback(null, { eventResponse: renderResult(true, 'Scope applied', 'Updated quote description with ' + result.inc + ' inclusion(s) and ' + result.exc + ' exclusion(s).') });
    });
  }

  return callback(null, { eventResponse: renderResult(false, 'Unknown event', eventName || 'No event name supplied') });
};
