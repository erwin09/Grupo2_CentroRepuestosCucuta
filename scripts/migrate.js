const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
require('dotenv').config();

const migrationsDirectory = path.join(__dirname, '..', 'migrations');

function createPool() {
    return mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
        queueLimit: 0,
        timezone: 'Z'
    });
}

function splitStatements(sql) {
    return sql
        .split(';')
        .map(statement => statement.trim())
        .filter(Boolean);
}

async function getMigrationFiles() {
    const entries = await fs.readdir(migrationsDirectory, { withFileTypes: true });
    return entries
        .filter(entry => entry.isFile() && entry.name.endsWith('.sql'))
        .map(entry => entry.name)
        .sort();
}

async function ensureMigrationTable(connection) {
    await connection.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(255) NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (version)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  `);
}

async function getAppliedMigrations(connection) {
    const [rows] = await connection.query(
        'SELECT version FROM schema_migrations ORDER BY version'
    );
    return new Set(rows.map(row => row.version));
}

async function runMigration(connection, fileName) {
    const filePath = path.join(migrationsDirectory, fileName);
    const sql = await fs.readFile(filePath, 'utf8');
    const statements = splitStatements(sql);

    console.log(`Aplicando ${fileName}...`);
    for (const statement of statements) {
        await connection.query(statement);
    }

    await connection.query(
        'INSERT INTO schema_migrations (version) VALUES (?)',
        [fileName]
    );
    console.log(`Aplicada ${fileName}`);
}

async function printStatus(connection, migrationFiles) {
    const applied = await getAppliedMigrations(connection);
    for (const fileName of migrationFiles) {
        console.log(`${applied.has(fileName) ? '[x]' : '[ ]'} ${fileName}`);
    }
}

async function main() {
    const pool = createPool();
    const connection = await pool.getConnection();

    try {
        await ensureMigrationTable(connection);
        const migrationFiles = await getMigrationFiles();

        if (process.argv.includes('--status')) {
            await printStatus(connection, migrationFiles);
            return;
        }

        const applied = await getAppliedMigrations(connection);
        const pending = migrationFiles.filter(fileName => !applied.has(fileName));

        if (pending.length === 0) {
            console.log('No hay migraciones pendientes.');
            return;
        }

        for (const fileName of pending) {
            await runMigration(connection, fileName);
        }

        console.log('Migraciones completadas.');
    } finally {
        connection.release();
        await pool.end();
    }
}

main().catch(error => {
    console.error('Error ejecutando migraciones:', error.message);
    process.exitCode = 1;
});
