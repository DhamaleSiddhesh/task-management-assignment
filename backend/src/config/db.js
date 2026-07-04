import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'task_management_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true // Return date fields as strings directly to handle timezones correctly
});

// Test the connection pool immediately
try {
  const connection = await pool.getConnection();
  console.log('Successfully connected to the MySQL database pool.');
  connection.release();
} catch (error) {
  console.warn('Warning: Database pool connection failed during initialization.');
  console.warn(`Error details: ${error.message}`);
  console.warn('Make sure MySQL server is running and the database specified in .env exists.');
}

export default pool;
