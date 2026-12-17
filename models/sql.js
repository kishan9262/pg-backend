const { QueryTypes } = require('sequelize');

/**
 * Run a SELECT through Sequelize and return plain rows.
 * @param {import('sequelize').Sequelize} sequelize
 * @param {string} sql
 * @param {unknown[]} [replacements]
 */
function select(sequelize, sql, replacements = []) {
    return sequelize.query(sql, {
        replacements,
        type: QueryTypes.SELECT,
    });
}

module.exports = { select };
