import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbName = process.env.DB_NAME || 'task_management_db';

async function initializeDatabase() {
  console.log('Starting database initialization...');

  // 1. Connect without database parameter to create DB if not exists
  const initConnection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3306,
  });

  console.log(`Ensuring database '${dbName}' exists...`);
  await initConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  await initConnection.end();
  console.log(`Database '${dbName}' verified/created.`);

  // 2. Connect directly to the target database
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: dbName,
    port: process.env.DB_PORT || 3306,
    multipleStatements: true // Enable multiple statements for running full schema
  });

  // 3. Read and execute schema.sql
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  
  console.log('Executing table creation schemas...');
  await connection.query(schemaSql);
  console.log('Tables created successfully.');

  // 4. Seed basic default users if empty
  const [rows] = await connection.query('SELECT COUNT(*) as count FROM users');
  if (rows[0].count === 0) {
    console.log('No users found. Seeding default roles...');

    const salt = await bcrypt.genSalt(10);
    const adminPasswordHash = await bcrypt.hash('admin123', salt);
    const employeePasswordHash = await bcrypt.hash('employee123', salt);

    // Insert Admin User
    const [adminResult] = await connection.query(
      'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
      ['admin@company.com', adminPasswordHash, 'admin']
    );
    const adminUserId = adminResult.insertId;

    // Insert Admin Employee Profile
    await connection.query(
      'INSERT INTO employees (user_id, first_name, last_name, phone, department) VALUES (?, ?, ?, ?, ?)',
      [adminUserId, 'System', 'Admin', '1234567890', 'Administration']
    );

    // Insert Employee User
    const [employeeResult] = await connection.query(
      'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
      ['employee@company.com', employeePasswordHash, 'employee']
    );
    const employeeUserId = employeeResult.insertId;

    // Insert Employee Profile
    await connection.query(
      'INSERT INTO employees (user_id, first_name, last_name, phone, department) VALUES (?, ?, ?, ?, ?)',
      [employeeUserId, 'John', 'Doe', '9876543210', 'Engineering']
    );

    console.log('Database seeding finished successfully.');
    console.log('Credentials created:');
    console.log('  Admin User: admin@company.com / admin123');
    console.log('  Employee User: employee@company.com / employee123');
  } else {
    console.log('Database already has users. Seeding skipped.');
  }

  await connection.end();
  console.log('Database initialization sequence completed.');
}

// Run the function
initializeDatabase().catch((error) => {
  console.error('Critical database initialization error:', error);
  process.exit(1);
});
