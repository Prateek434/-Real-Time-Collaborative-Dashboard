const fs = require('fs');
const path = require('path');
const db = require('../config/db');

async function applySchema() {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    
    console.log('Applying schema...');
    await db.query(schemaSql);
    console.log('Schema applied successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Error applying schema:', error);
    process.exit(1);
  }
}

applySchema();
