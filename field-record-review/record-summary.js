'use strict';
// Record packaging only. No calculation, network request or persistent storage.
(() => {
  const BUILD = 'field-record-20261213';
  const REFERENCE = 'approved-20261009-622952a27038';
  const clean = value => String(value ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
  function formatRecord({body, mode = 'reference', jobReference = '', verified = false, appliance = '', applianceVerified = false, inputs = [], at = new Date().toISOString()}) {
    if (!String(body ?? '').trim()) throw Error('Calculate a result first.');
    if (!['reference', 'job'].includes(mode)) throw Error('Choose a record destination.');
    const job = clean(jobReference);
    if (mode === 'job' && (!job || verified !== true)) throw Error('Enter the job reference and confirm the destination first.');
    if (mode === 'job' && (!clean(appliance) || applianceVerified !== true)) throw Error('Describe and confirm the appliance, fuel or installation first.');
    return [
      mode === 'job' ? 'JOB REF: ' + job + ' — MANUAL TRANSFER, NOT SAVED TO SERVICEM8' : 'GENERAL REFERENCE — NO CONFIRMED JOB',
      'STAG FIELD RECORD — manual transfer',
      mode === 'job' ? 'Job reference is engineer-entered; not validated against ServiceM8 by this app.' : '',
      'Appliance / installation (engineer entered): ' + (clean(appliance) || 'Not recorded'),
      'Prepared (UTC): ' + at,
      'App: ' + BUILD + ' | Calculation builds: pipe-inputs-20261213 / radiator-btu-20261020',
      'Core NG reference set: ' + REFERENCE + ' | Room heat-loss sources are listed with that result.',
      'Status: not saved to ServiceM8. Check the destination job before pasting; verify the diary entry after saving.',
      'Use applicable manufacturer instructions and current regulations; this calculation aid does not replace them or certify the installation.',
      inputs.length ? '\nInputs shown when the summary was opened:\n' + inputs.join('\n') : '',
      '\nResult / source notes:\n' + String(body).trim()
    ].filter(Boolean).join('\n');
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {formatRecord};
  if (typeof document === 'undefined') return;
  const dialog = document.createElement('dialog');
  dialog.id = 'fieldRecordDialog';
  dialog.setAttribute('aria-labelledby', 'fieldRecordTitle');
  dialog.innerHTML = '<h2 id="fieldRecordTitle">Review before copying</h2><p>This app does not save to ServiceM8. Check the job before pasting, then check the saved diary entry.</p><label for="fieldRecordMode">Destination</label><select id="fieldRecordMode"><option value="reference">General reference — no confirmed job</option><option value="job">A job I have checked in ServiceM8</option></select><div id="fieldRecordJobFields" hidden><label for="fieldRecordJob">ServiceM8 job reference</label><input id="fieldRecordJob" maxlength="100" autocomplete="off" placeholder="e.g. ST1234"><label class="field-record-check"><input id="fieldRecordVerified" type="checkbox"> I checked the destination job in ServiceM8.</label></div><label for="fieldRecordAppliance">Appliance / installation (required for a job copy; no customer details)</label><input id="fieldRecordAppliance" maxlength="100" autocomplete="off" placeholder="Make/model and fuel, or installation description"><label id="fieldRecordApplianceCheck" class="field-record-check" hidden><input id="fieldRecordApplianceVerified" type="checkbox"> I checked the actual appliance, model and fuel or the installation, as applicable.</label><p class="small">The app does not validate the job reference. Do not enter customer names or addresses. After saving, replace the clipboard where practical.</p><label for="fieldRecordText">Record preview</label><textarea id="fieldRecordText" readonly rows="12" spellcheck="false"></textarea><p id="fieldRecordStatus" role="status" aria-live="polite"></p><div class="field-record-actions"><button id="fieldRecordCopy" type="button">Copy reviewed summary</button><button id="fieldRecordClose" type="button">Close</button></div>';
  document.body.appendChild(dialog);
  const get = id => document.getElementById('fieldRecord' + id);
  let snapshot = null;
  function visibleInputs() {
    const panel = document.querySelector('.panel.on');
    if (!panel) return [];
    return [...panel.querySelectorAll('input,select')].filter(e => e.getClientRects().length && !['button','submit','checkbox','radio'].includes(e.type)).map(e => {
      const label = e.labels?.[0]?.textContent || (e.previousElementSibling?.tagName === 'LABEL' ? e.previousElementSibling.textContent : '') || e.getAttribute('aria-label') || e.id;
      const value = e.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e.value;
      return clean(label) + ': ' + (clean(value) || '(blank)');
    });
  }
  function render() {
    if (!snapshot) return null;
    const mode = get('Mode').value;
    get('JobFields').hidden = mode !== 'job'; get('ApplianceCheck').hidden = mode !== 'job';
    try {
      const text = formatRecord({...snapshot, mode, jobReference: get('Job').value, verified: get('Verified').checked, appliance: get('Appliance').value, applianceVerified: get('ApplianceVerified').checked});
      get('Text').value = text; get('Copy').disabled = false; get('Status').textContent = '';
      return text;
    } catch (error) {
      get('Copy').disabled = true;
      get('Text').value = 'NO COPY READY — ' + error.message + '\n\n' + snapshot.body;
      get('Status').textContent = error.message;
      return null;
    }
  }
  function clear() {
    snapshot = null; get('Mode').value = 'reference'; get('Job').value = ''; get('Verified').checked = false; get('ApplianceVerified').checked = false; get('ApplianceCheck').hidden = true; get('Appliance').value = ''; get('Text').value = ''; get('Status').textContent = ''; get('JobFields').hidden = true;
  }
  function open(body) {
    if (!String(body ?? '').trim()) { alert('Calculate a result first.'); return; }
    clear(); snapshot = {body: String(body), inputs: visibleInputs(), at: new Date().toISOString()};
    render(); dialog.showModal(); get('Mode').focus();
  }
  ['Mode','Job','Verified','Appliance','ApplianceVerified'].forEach(id => get(id).addEventListener('input', render));
  get('Copy').addEventListener('click', async () => {
    const text = render(); if (!text) return;
    try { await navigator.clipboard.writeText(text); get('Status').textContent = 'Copied. Not saved to ServiceM8. Check the job before pasting and the diary after saving.'; }
    catch { get('Status').textContent = 'Automatic copy is unavailable. Select and copy the preview below; it has not been saved to ServiceM8.'; get('Text').focus(); get('Text').select(); }
  });
  get('Close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', clear);
  window.StagRecordSummary = Object.freeze({open});
})();
