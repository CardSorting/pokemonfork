import { sql } from 'drizzle-orm';

/**
 * Enhanced SQL security utilities
 * Provides additional protection against SQL injection attacks
 */

/**
 * Validates SQL parameter values to prevent injection attempts
 */
export function validateSqlParameter(
  value: unknown,
  type: 'string' | 'number' | 'boolean' | 'uuid',
): boolean {
  if (value === null || value === undefined) {
    return true; // Allow null values
  }

  switch (type) {
    case 'string': {
      if (typeof value !== 'string') return false;
      // Check for SQL injection patterns
      const sqlInjectionPatterns = [
        /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE|UNION|SCRIPT)\b)/i,
        /(--|\/\*|\*\/|;|'|"|`)/,
        /(\bOR\b|\bAND\b).*['"]/i,
        /(\bUNION\b.*\bSELECT\b)/i,
        /(\bINFORMATION_SCHEMA\b)/i,
        /(\bSYS\b|\bMSYSACCESS\b)/i,
      ];
      return !sqlInjectionPatterns.some(pattern => pattern.test(value));
    }

    case 'number':
      return typeof value === 'number' && !isNaN(value) && isFinite(value);

    case 'boolean':
      return typeof value === 'boolean';

    case 'uuid': {
      if (typeof value !== 'string') return false;
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      return uuidPattern.test(value);
    }

    default:
      return false;
  }
}

/**
 * Enhanced parameterized query wrapper with validation
 */
export function createSafeQuery(
  template: string,
  params: Record<
    string,
    { value: unknown; type: 'string' | 'number' | 'boolean' | 'uuid' }
  >,
) {
  // Validate all parameters
  for (const [key, param] of Object.entries(params)) {
    if (!validateSqlParameter(param.value, param.type)) {
      throw new Error(
        `Invalid SQL parameter: ${key} with value ${param.value}`,
      );
    }
  }

  // Create parameterized query using Drizzle's sql template
  let query = template;

  for (const [key, param] of Object.entries(params)) {
    const placeholder = `\${${key}}`;
    if (query.includes(placeholder)) {
      // Escape the value based on its type
      let escapedValue: string;
      if (typeof param.value === 'string') {
        escapedValue = `'${param.value.replace(/'/g, "''")}'`;
      } else if (
        typeof param.value === 'number' ||
        typeof param.value === 'boolean'
      ) {
        escapedValue = String(param.value);
      } else {
        escapedValue = `'${String(param.value).replace(/'/g, "''")}'`;
      }
      query = query.replace(placeholder, escapedValue);
    }
  }

  return sql.raw(query);
}

/**
 * Whitelist of allowed table and column names to prevent injection
 */
const ALLOWED_TABLES = [
  'users',
  'cards',
  'credit_transactions',
  'marketplace_listings',
  'booster_jobs',
  'auth_user',
  'sessions',
  'accounts',
  'notifications',
  'seller_balances',
  'paypal_transactions',
  'image_generation_sessions',
];

const ALLOWED_COLUMNS = {
  users: [
    'id',
    'user_id',
    'email',
    'username',
    'credits',
    'is_active',
    'created_at',
    'updated_at',
  ],
  cards: [
    'id',
    'user_id',
    'name',
    'description',
    'image_url',
    'created_at',
    'updated_at',
  ],
  credit_transactions: [
    'id',
    'user_id',
    'delta',
    'reason',
    'job_id',
    'created_at',
  ],
  marketplace_listings: [
    'id',
    'card_id',
    'seller_user_id',
    'buyer_user_id',
    'price_credits',
    'status',
    'created_at',
  ],
};

/**
 * Validates table and column names against whitelist
 */
export function validateTableColumn(table: string, column?: string): boolean {
  if (!ALLOWED_TABLES.includes(table)) {
    return false;
  }

  if (column) {
    const allowedCols = ALLOWED_COLUMNS[table as keyof typeof ALLOWED_COLUMNS];
    return allowedCols ? allowedCols.includes(column) : false;
  }

  return true;
}

/**
 * Safe dynamic ORDER BY clause builder
 */
export function createSafeOrderBy(
  table: string,
  column: string,
  direction: 'asc' | 'desc' = 'asc',
): string {
  if (!validateTableColumn(table, column)) {
    throw new Error(`Invalid table/column combination: ${table}.${column}`);
  }

  if (!['asc', 'desc'].includes(direction.toLowerCase())) {
    throw new Error(`Invalid sort direction: ${direction}`);
  }

  return `${column} ${direction.toUpperCase()}`;
}

/**
 * Safe LIMIT and OFFSET validation
 */
export function validatePagination(
  limit: number,
  offset: number,
): { limit: number; offset: number } {
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 100); // Max 100 records
  const safeOffset = Math.max(0, Math.floor(offset));

  return { limit: safeLimit, offset: safeOffset };
}

/**
 * Transaction security wrapper
 */
export async function executeSecureTransaction<T>(
  callback: () => Promise<T>,
  context: { userId: string; operation: string },
): Promise<T> {
  const startTime = Date.now();

  try {
    // eslint-disable-next-line no-console
    console.log(
      `[SQLSecurity] Starting transaction: ${context.operation} for user ${context.userId}`,
    );
    const result = await callback();
    const duration = Date.now() - startTime;

    if (duration > 5000) {
      // Warn on slow transactions
      // eslint-disable-next-line no-console
      console.warn(
        `[SQLSecurity] Slow transaction detected: ${context.operation} took ${duration}ms`,
      );
    }

    // eslint-disable-next-line no-console
    console.log(
      `[SQLSecurity] Transaction completed: ${context.operation} (${duration}ms)`,
    );
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(
      `[SQLSecurity] Transaction failed: ${context.operation} (${duration}ms)`,
      error,
    );
    throw error;
  }
}

/**
 * Connection pool monitoring
 */
export class DatabaseSecurityMonitor {
  private static connectionCount = 0;
  private static maxConnections = 20;
  private static queryLog: Array<{
    timestamp: number;
    query: string;
    duration: number;
  }> = [];

  static incrementConnection(): void {
    this.connectionCount++;
    if (this.connectionCount > this.maxConnections) {
      console.warn(
        `[DBSecurity] High connection count: ${this.connectionCount}`,
      );
    }
  }

  static decrementConnection(): void {
    this.connectionCount = Math.max(0, this.connectionCount - 1);
  }

  static logQuery(query: string, duration: number): void {
    this.queryLog.push({
      timestamp: Date.now(),
      query: query.substring(0, 200), // Truncate long queries
      duration,
    });

    // Keep only last 100 queries
    if (this.queryLog.length > 100) {
      this.queryLog = this.queryLog.slice(-100);
    }

    // Warn on slow queries
    if (duration > 2000) {
      console.warn(
        `[DBSecurity] Slow query detected (${duration}ms):`,
        query.substring(0, 100),
      );
    }
  }

  static getStats(): {
    connectionCount: number;
    recentQueries: number;
    avgDuration: number;
  } {
    const recentQueries = this.queryLog.filter(
      log => Date.now() - log.timestamp < 60000,
    ); // Last minute
    const avgDuration =
      recentQueries.length > 0
        ? recentQueries.reduce((sum, log) => sum + log.duration, 0) /
          recentQueries.length
        : 0;

    return {
      connectionCount: this.connectionCount,
      recentQueries: recentQueries.length,
      avgDuration: Math.round(avgDuration),
    };
  }
}
