const fs = require('fs');
const path = require('path');

// Local Kandi setup can be configured through environment variables.
// The integration-test Docker image continues to use config.json.
if (process.env.KANDI_DB_HOST || process.env.KANDI_DB_NAME || process.env.KANDI_DB_USER) {
    const required = ['KANDI_DB_HOST', 'KANDI_DB_NAME', 'KANDI_DB_USER', 'KANDI_DB_PASSWORD'];
    const missing = required.filter((key) => !process.env[key]);
    if (missing.length) {
        throw new Error(`Missing PostgreSQL environment variables: ${missing.join(', ')}`);
    }

    module.exports = {
        client: 'pg',
        connection: {
            host: process.env.KANDI_DB_HOST,
            port: Number(process.env.KANDI_DB_PORT || 5432),
            database: process.env.KANDI_DB_NAME,
            user: process.env.KANDI_DB_USER,
            password: process.env.KANDI_DB_PASSWORD,
            ...(process.env.KANDI_DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
        },
        migrations: {
            directory: path.join(__dirname, 'migrations'),
        },
    };
} else {
    const configPath = path.resolve(process.env.KNEX_CONFIG || './config.json');
    if (!fs.existsSync(configPath)) {
        throw new Error(
            `Knex config not found at ${configPath}. Set KANDI_DB_HOST, KANDI_DB_NAME, KANDI_DB_USER and KANDI_DB_PASSWORD, or provide config.json.`
        );
    }
    module.exports = JSON.parse(fs.readFileSync(configPath, 'utf8')).knex;
}
