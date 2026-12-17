require('dotenv').config();

const sslEnabled = process.env.DB_SSL !== 'false';

// TiDB rejects the timezone name "local". Use a numeric offset instead.
function localTimezoneOffset() {
    const offsetMinutes = -new Date().getTimezoneOffset();
    const sign = offsetMinutes >= 0 ? '+' : '-';
    const absoluteMinutes = Math.abs(offsetMinutes);
    const hours = String(Math.floor(absoluteMinutes / 60)).padStart(2, '0');
    const minutes = String(absoluteMinutes % 60).padStart(2, '0');
    return `${sign}${hours}:${minutes}`;
}

const shared = {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD || null,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 4000,
    dialect: 'mysql',
    timezone: process.env.DB_TIMEZONE || localTimezoneOffset(),
    logging: process.env.DB_LOGGING === 'true' ? console.log : false,
    pool: {
        max: 10,
        min: 0,
        acquire: 30000,
        idle: 10000,
    },
    dialectOptions: sslEnabled
        ? {
              ssl: {
                  minVersion: 'TLSv1.2',
              },
          }
        : {},
    define: {
        underscored: true,
        freezeTableName: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    },
};

module.exports = {
    development: shared,
    test: shared,
    production: shared,
};
