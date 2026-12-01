/** Shared pilot defaults. Explicit URL values always take precedence, including invalid values. */
export const LOCAL_PILOT = { zip: '27610', radius: 50, name: 'Wake County, NC' } as const;
export function localSearchParams(params: URLSearchParams) {
  const resolved = new URLSearchParams(params);
  if (!resolved.has('zip')) resolved.set('zip', LOCAL_PILOT.zip);
  if (!resolved.has('radius')) resolved.set('radius', String(LOCAL_PILOT.radius));
  return resolved;
}
