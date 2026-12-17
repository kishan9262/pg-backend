const bcrypt = require('bcryptjs');
const readline = require('readline');

require('dotenv').config();

const { sequelize, User } = require('../models');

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
    let exitCode = 0;

    try {
        console.log('\n🌱 Admin User Seeder\n');
        console.log('This will create an admin user for the PG Management System.\n');

        const email = await question('Enter admin email (e.g., admin@pg.com): ');
        const password = await question('Enter admin password (min 6 characters): ');

        if (!email || !email.includes('@')) {
            console.error('❌ Invalid email address');
            exitCode = 1;
            return;
        }

        if (!password || password.length < 6) {
            console.error('❌ Password must be at least 6 characters');
            exitCode = 1;
            return;
        }

        await sequelize.authenticate();
        console.log('\n✅ Connected to database');

        const existingUser = await User.findByEmail(email);

        if (existingUser) {
            const overwrite = await question('\n⚠️  User with this email already exists. Overwrite? (yes/no): ');

            if (overwrite.toLowerCase() !== 'yes') {
                console.log('❌ Seed cancelled');
                return;
            }

            await User.rawDestroy({ where: { email } });
            console.log('✅ Existing user deleted');
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        await User.create({ email, password_hash: hashedPassword });

        console.log('\n✅ Admin user created successfully!');
        console.log(`\nEmail: ${email}`);
        console.log(`Password: ${password}`);
        console.log('\n⚠️  Please save these credentials securely and delete this message.\n');
    } catch (error) {
        console.error('\n❌ Error seeding admin user:', error.message);
        exitCode = 1;
    } finally {
        await sequelize.close();
        rl.close();
        process.exit(exitCode);
    }
};

seedAdmin();
