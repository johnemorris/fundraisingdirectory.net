import test from 'node:test';
import assert from 'node:assert/strict';
import {assertQaOrigin} from '../scripts/qa-origin.mjs';
test('production QA needs explicit release opt-in and the exact canonical origin',()=>{
 assert.equal(assertQaOrigin('http://127.0.0.1:8789',{}).production,false);
 assert.equal(assertQaOrigin('https://fundraisingdirectory-net-staging.red-pond-a702.workers.dev',{}).production,false);
 assert.throws(()=>assertQaOrigin('https://fundraisingdirectory.net',{}));
 assert.equal(assertQaOrigin('https://fundraisingdirectory.net',{ALLOW_PRODUCTION_QA:'1'}).production,true);
 for(const url of ['https://evil.example','https://fundraisingdirectory.net.evil.example','http://fundraisingdirectory.net','https://fundraisingdirectory.net/path','https://user@fundraisingdirectory.net'])assert.throws(()=>assertQaOrigin(url,{ALLOW_PRODUCTION_QA:'1'}));
});
