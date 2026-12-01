import test from 'node:test';
import assert from 'node:assert/strict';
import {assertSearchCrawlerPolicy} from '../scripts/qa-robots.mjs';
test('release robots check preserves training-bot restrictions while validating general search access',()=>{
 const text='User-agent: *\nContent-Signal: search=yes,ai-train=no\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: AwarioSmartBot\nUser-agent: AwarioRssBot\nDisallow: /\n\nUser-agent: *\nAllow: /\nSitemap: https://fundraisingdirectory.net/sitemap.xml\n';
 assert.deepEqual(assertSearchCrawlerPolicy(text),{general_groups:2,restricted_agents:['gptbot','awariosmartbot','awariorssbot']});
 assert.throws(()=>assertSearchCrawlerPolicy('User-agent: *\nDisallow: /\n'));
 assert.throws(()=>assertSearchCrawlerPolicy('User-agent: GPTBot\nDisallow: /\n'));
 assert.deepEqual(assertSearchCrawlerPolicy('User-agent: *\nAllow: /\n'),{general_groups:1,restricted_agents:[]});
});
