import assert from 'node:assert/strict';
/** Production checks require an explicit release-only opt-in and the exact canonical host. */
export function assertQaOrigin(value, env=process.env) {
  const url=new URL(value);
  const local=['127.0.0.1','localhost','[::1]'].includes(url.hostname)&&['http:','https:'].includes(url.protocol);
  const staging=url.origin==='https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev';
  const production=url.origin==='https://fundraisingdirectory.net'&&env.ALLOW_PRODUCTION_QA==='1';
  assert.ok(url.pathname==='/'&&!url.search&&!url.hash&&!url.username&&!url.password,'QA origin must be a bare origin');
  assert.ok(local||staging||production,'QA requires loopback, isolated staging, or explicitly authorized production');
  return {origin:url.origin,production};
}
