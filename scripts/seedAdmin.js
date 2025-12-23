const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const readline = require('readline');
require('dotenv').config();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

/**
 * Seed admin user
 * This script creates an admin user with email and password
 * Run: npm run seed
 */
const seedAdmin = async () => {
    let connection;

    try {
        console.log('\n🌱 Admin User Seeder\n');
        console.log('This will create an admin user for the PG Management System.\n');

        // Get user input
        const email = await question('Enter admin email (e.g., admin@pg.com): ');
        const password = await question('Enter admin password (min 6 characters): ');

        // Validate input
        if (!email || !email.includes('@')) {
            console.error('❌ Invalid email address');
            process.exit(1);
        }

        if (!password || password.length < 6) {
            console.error('❌ Password must be at least 6 characters');
            process.exit(1);
        }

        // Connect to database
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT || 3306,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
        });

        console.log('\n✅ Connected to database');

        // Check if user already exists
        const [existingUsers] = await connection.query('SELECT id FROM users WHERE email = ?', [email]);

        if (existingUsers.length > 0) {
            const overwrite = await question('\n⚠️  User with this email already exists. Overwrite? (yes/no): ');

            if (overwrite.toLowerCase() !== 'yes') {
                console.log('❌ Seed cancelled');
                process.exit(0);
            }

            // Delete existing user
            await connection.query('DELETE FROM users WHERE email = ?', [email]);
            console.log('✅ Existing user deleted');
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert admin user
        await connection.query('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, hashedPassword]);

        console.log('\n✅ Admin user created successfully!');
        console.log(`\nEmail: ${email}`);
        console.log(`Password: ${password}`);
        console.log('\n⚠️  Please save these credentials securely and delete this message.\n');
    } catch (error) {
        console.error('\n❌ Error seeding admin user:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
        rl.close();
        process.exit(0);
    }
};

seedAdmin();
