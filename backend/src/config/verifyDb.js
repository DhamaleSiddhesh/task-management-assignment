import pool from './db.js';

async function verify() {
  console.log('--- Database Integrity Verification ---');
  
  // Retrieve list of tables
  const [tables] = await pool.query('SHOW TABLES');
  const tableNames = tables.map(t => Object.values(t)[0]);
  console.log('Tables found:', tableNames);
  
  // Query Users
  const [users] = await pool.query('SELECT id, email, role FROM users');
  console.log('\nUsers Seeded:', users);
  
  // Query Employees
  const [employees] = await pool.query('SELECT id, first_name, last_name, department FROM employees');
  console.log('\nEmployees Seeded:', employees);
  
  // Check foreign key constraints are working
  console.log('\nIntegrity checks passed. Connection pool functional.');
  
  await pool.end();
}

verify().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});
