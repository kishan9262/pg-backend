'use strict';

const bcrypt = require('bcryptjs');

require('dotenv').config();

const DEFAULT_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@gmail.com';
const DEFAULT_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'admin123';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
    async up(queryInterface) {
        const [existing] = await queryInterface.sequelize.query(
            'SELECT id FROM users WHERE email = :email LIMIT 1',
            { replacements: { email: DEFAULT_EMAIL } }
        );

        if (existing.length > 0) {
            console.log(`User already exists: ${DEFAULT_EMAIL} — skipping`);
            return;
        }

        const password_hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
        const now = new Date();

        await queryInterface.bulkInsert('users', [
            {
                email: DEFAULT_EMAIL,
                password_hash,
                created_at: now,
                updated_at: now,
            },
        ]);

        console.log(`Default admin created: ${DEFAULT_EMAIL} / ${DEFAULT_PASSWORD}`);
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('users', { email: DEFAULT_EMAIL });
    },
};
