import assert from 'node:assert/strict';
/** Inspect crawler groups for release verification; preserve intentional agent-specific exclusions. */
export function assertSearchCrawlerPolicy(text) {
  const groups=[];let agents=[],rules=[];
  const flush=()=>{if(agents.length)groups.push({agents,rules});agents=[];rules=[];};
  for(const raw of text.split(/\r?\n/)){
    const line=raw.replace(/#.*/,'').trim(),separator=line.indexOf(':');if(separator<0)continue;
    const key=line.slice(0,separator).trim().toLowerCase(),value=line.slice(separator+1).trim();
    if(key==='user-agent'){if(rules.length)flush();agents.push(value.toLowerCase());}
    else if(agents.length)rules.push({key,value});
  }
  flush();const wildcards=groups.filter(group=>group.agents.includes('*'));
  assert.ok(wildcards.length,'General crawler group must exist');
  for(const group of wildcards){assert.ok(!group.rules.some(rule=>rule.key==='disallow'&&rule.value==='/'),'General search crawlers must not be globally blocked');assert.ok(group.rules.some(rule=>rule.key==='allow'&&rule.value==='/'),'General search crawling must be allowed');}
  return {general_groups:wildcards.length,restricted_agents:groups.filter(group=>!group.agents.includes('*')&&group.rules.some(rule=>rule.key==='disallow'&&rule.value==='/')).flatMap(group=>group.agents)};
}
