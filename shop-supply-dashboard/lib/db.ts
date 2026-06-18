import sql from 'mssql';

const config: sql.config = {
  server:   process.env.DB_SERVER   || 'MYPENM0LSQLV2D\\INST3',
  database: process.env.DB_NAME     || 'RTDF',
  user:     process.env.DB_USER     || 'merit',
  password: process.env.DB_PASSWORD || 'Merit2015',
  options: {
    encrypt:                false,  // no SSL required on internal network
    trustServerCertificate: true,
    enableArithAbort:       true,
  },
  connectionTimeout: 15000,
  requestTimeout:    30000,
};

let pool: sql.ConnectionPool | null = null;

export async function getPool(): Promise<sql.ConnectionPool> {
  if (pool && pool.connected) return pool;
  pool = await new sql.ConnectionPool(config).connect();
  return pool;
}

export { sql };
