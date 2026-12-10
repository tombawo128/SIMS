export type IntegrationApiKeyState = {
  revoked_at?: string | null;
  expires_at?: string | null;
  scopes?: unknown;
};

const SCOPE_BY_PATH: Record<string, string> = {
  '/v1/organisation': 'organisation:read',
  '/v1/opportunities': 'opportunities:read',
  '/v1/applications': 'applications:read',
  '/v1/placements': 'placements:read',
};

export function extractIntegrationApiKey(authorization: string | null): string | null {
  const token = (authorization ?? '').replace(/^Bearer\s+/i, '').trim();
  return token.startsWith('sims_live_') ? token : null;
}

export function isIntegrationApiKeyUsable(
  key: IntegrationApiKeyState | null | undefined,
  nowMs = Date.now(),
): boolean {
  if (!key || key.revoked_at) return false;
  if (key.expires_at) {
    const expiresAt = Date.parse(key.expires_at);
    if (!Number.isFinite(expiresAt) || expiresAt <= nowMs) return false;
  }
  return true;
}

export function resolveIntegrationTenant(
  organizationType: unknown,
  universityId: unknown,
  companyId: unknown,
): { organizationType: 'university' | 'company'; table: 'universities' | 'companies'; id: string } | null {
  if (organizationType === 'university' && typeof universityId === 'string' && universityId.length > 0 && (companyId === null || companyId === undefined)) {
    return { organizationType: 'university', table: 'universities', id: universityId };
  }
  if (organizationType === 'company' && typeof companyId === 'string' && companyId.length > 0 && (universityId === null || universityId === undefined)) {
    return { organizationType: 'company', table: 'companies', id: companyId };
  }
  return null;
}

export function requiredIntegrationApiScope(path: string): string | null {
  return SCOPE_BY_PATH[path] ?? null;
}

export function hasIntegrationApiScope(scopes: unknown, requiredScope: string): boolean {
  return Array.isArray(scopes) && scopes.includes(requiredScope);
}

export function parseIntegrationApiLimit(value: string | null): number {
  const parsed = Number(value ?? '50');
  return Number.isFinite(parsed) ? Math.min(Math.max(Math.floor(parsed), 1), 100) : 50;
}
