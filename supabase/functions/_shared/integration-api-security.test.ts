import {
  extractIntegrationApiKey,
  hasIntegrationApiScope,
  isIntegrationApiKeyUsable,
  parseIntegrationApiLimit,
  requiredIntegrationApiScope,
  resolveIntegrationTenant,
} from './integration-api-security.ts';

Deno.test('integration API key extraction accepts the expected bearer token only', () => {
  if (extractIntegrationApiKey('Bearer sims_live_secret') !== 'sims_live_secret') {
    throw new Error('Expected bearer integration key to be extracted');
  }
  if (extractIntegrationApiKey('sims_live_secret') !== 'sims_live_secret') {
    throw new Error('Expected raw integration key to remain supported');
  }
  for (const value of [null, '', 'Bearer ordinary-session-token', 'Basic sims_live_secret']) {
    if (extractIntegrationApiKey(value) !== null) throw new Error('Unexpected authorization value accepted');
  }
});

Deno.test('integration API key rejects revoked credentials', () => {
  if (isIntegrationApiKeyUsable({ revoked_at: '2026-12-01T00:00:00.000Z', expires_at: null }, 0)) {
    throw new Error('Revoked API key must be rejected');
  }
});

Deno.test('integration API key rejects expired and malformed expiry timestamps', () => {
  const now = Date.parse('2026-12-10T12:00:00.000Z');
  if (isIntegrationApiKeyUsable({ expires_at: '2026-12-10T11:59:59.000Z' }, now)) {
    throw new Error('Expired API key must be rejected');
  }
  if (isIntegrationApiKeyUsable({ expires_at: 'not-a-timestamp' }, now)) {
    throw new Error('Malformed expiry must fail closed');
  }
  if (isIntegrationApiKeyUsable({ expires_at: '2026-12-10T12:00:00.000Z' }, now)) {
    throw new Error('Key expiring exactly now must be rejected');
  }
});

Deno.test('integration API key accepts active credentials with no expiry or future expiry', () => {
  const now = Date.parse('2026-12-10T12:00:00.000Z');
  if (!isIntegrationApiKeyUsable({ revoked_at: null, expires_at: null }, now)) {
    throw new Error('Non-expiring active key should be accepted');
  }
  if (!isIntegrationApiKeyUsable({ revoked_at: null, expires_at: '2026-12-10T12:00:01.000Z' }, now)) {
    throw new Error('Future-expiring active key should be accepted');
  }
});

Deno.test('integration API scope mapping is exact and rejects unknown routes', () => {
  const expected: Record<string, string> = {
    '/v1/organisation': 'organisation:read',
    '/v1/opportunities': 'opportunities:read',
    '/v1/applications': 'applications:read',
    '/v1/placements': 'placements:read',
  };
  for (const [path, scope] of Object.entries(expected)) {
    if (requiredIntegrationApiScope(path) !== scope) throw new Error('Unexpected scope mapping for ' + path);
  }
  if (requiredIntegrationApiScope('/v1/admin') !== null) throw new Error('Unknown route must not resolve to a scope');
  if (requiredIntegrationApiScope('/v1/placements/../admin') !== null) throw new Error('Path variants must not inherit a scope');
});

Deno.test('integration API scope checks fail closed for absent or malformed scope lists', () => {
  if (!hasIntegrationApiScope(['placements:read'], 'placements:read')) throw new Error('Expected granted scope');
  for (const scopes of [null, undefined, 'placements:read', {}, ['applications:read']]) {
    if (hasIntegrationApiScope(scopes, 'placements:read')) throw new Error('Missing scope must be denied');
  }
});

Deno.test('integration API pagination limit defaults and clamps safely', () => {
  const cases: Array<[string | null, number]> = [
    [null, 50], ['', 1], ['0', 1], ['1.9', 1], ['100', 100], ['101', 100],
    ['-5', 1], ['NaN', 50], ['Infinity', 50], ['not-a-number', 50],
  ];
  for (const [input, expected] of cases) {
    const actual = parseIntegrationApiLimit(input);
    if (actual !== expected) throw new Error(`Limit ${String(input)} expected ${expected}, received ${actual}`);
  }
});


Deno.test('integration API tenant resolution rejects unknown types and missing tenant IDs', () => {
  if (resolveIntegrationTenant('university', 'university-1', null)?.table !== 'universities') {
    throw new Error('University connection must resolve only to its university tenant');
  }
  if (resolveIntegrationTenant('company', null, 'company-1')?.table !== 'companies') {
    throw new Error('Company connection must resolve only to its company tenant');
  }
  for (const [type, universityId, companyId] of [
    ['unknown', 'university-1', 'company-1'],
    ['university', null, 'company-1'],
    ['company', 'university-1', null],
    ['university', 'university-1', 'company-1'],
    ['company', 'university-1', 'company-1'],
    [null, 'university-1', 'company-1'],
  ] as const) {
    if (resolveIntegrationTenant(type, universityId, companyId) !== null) {
      throw new Error('Invalid tenant configuration must fail closed');
    }
  }
});
