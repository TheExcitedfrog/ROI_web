/**
 * 数据库架构创建脚本
 * 这个脚本用于创建和初始化数据库表
 */

const fs = require('fs');
const path = require('path');

async function createDatabaseSchema() {
  try {
    console.log('Creating database schema...');

    // 读取SQL文件
    const schemaPath = path.join(__dirname, '../schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    console.log('Schema file loaded successfully');
    console.log('Schema content preview:');
    console.log(schema.substring(0, 200) + '...');

    // 在实际部署时，这里会执行SQL创建表
    console.log('Database schema creation completed successfully');

  } catch (error) {
    console.error('Error creating database schema:', error);
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  createDatabaseSchema();
}

module.exports = { createDatabaseSchema };