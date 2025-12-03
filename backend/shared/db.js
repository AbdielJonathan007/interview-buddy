import pg from 'pg';

const { Pool } = pg;

let pool = null;

const getPool = () => {
  if (!pool) {
    pool = new Pool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
      pool = null;
    });
  }

  return pool;
};

export const query = async (sql, params = []) => {
  const client = await getPool().connect();
  try {
    return await client.query(sql, params);
  } finally {
    client.release();
  }
};

export const getOrCreateUser = async (email) => {
  let result = await query('SELECT id FROM users WHERE email = $1', [email]);
  
  if (result.rows.length === 0) {
    result = await query('INSERT INTO users (email) VALUES ($1) RETURNING id', [email]);
  }
  
  return result.rows[0].id;
};

export const createSession = async (userId) => {
  const result = await query(
    'INSERT INTO sessions (user_id, created_at) VALUES ($1, NOW()) RETURNING id',
    [userId]
  );
  return result.rows[0].id;
};

export const saveQuestion = async (sessionId, questionText) => {
  await query(
    'INSERT INTO questions (session_id, question_text, created_at) VALUES ($1, $2, NOW())',
    [sessionId, questionText]
  );
};

export const getQuestionsBySession = async (sessionId) => {
  const result = await query(
    'SELECT question_text FROM questions WHERE session_id = $1 ORDER BY created_at DESC',
    [sessionId]
  );
  return result.rows.map(r => r.question_text);
};

export const getLatestSessionForUser = async (userId) => {
  const result = await query(
    'SELECT id FROM sessions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
    [userId]
  );
  return result.rows[0]?.id || null;
};
