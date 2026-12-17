const User = require('./User');
const PG = require('./PG');
const Room = require('./Room');
const Bed = require('./Bed');
const Tenant = require('./Tenant');
const Expense = require('./Expense');
const Payment = require('./Payment');
const Complaint = require('./Complaint');
const Deposit = require('./Deposit');
const DepositPayment = require('./DepositPayment');
const { sequelize } = require('./sequelize');

PG.hasMany(Room, { foreignKey: 'pg_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Room.belongsTo(PG, { foreignKey: 'pg_id' });

Room.hasMany(Bed, { foreignKey: 'room_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Bed.belongsTo(Room, { foreignKey: 'room_id' });

Bed.hasMany(Tenant, { foreignKey: 'bed_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Tenant.belongsTo(Bed, { foreignKey: 'bed_id' });

PG.hasMany(Expense, { foreignKey: 'pg_id', onDelete: 'SET NULL', onUpdate: 'CASCADE' });
Expense.belongsTo(PG, { foreignKey: 'pg_id' });

Tenant.hasMany(Payment, { foreignKey: 'tenant_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Payment.belongsTo(Tenant, { foreignKey: 'tenant_id' });

Tenant.hasMany(Complaint, { foreignKey: 'tenant_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Complaint.belongsTo(Tenant, { foreignKey: 'tenant_id' });

Tenant.hasOne(Deposit, { foreignKey: 'tenant_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
Deposit.belongsTo(Tenant, { foreignKey: 'tenant_id' });

Tenant.hasMany(DepositPayment, { foreignKey: 'tenant_id', onDelete: 'CASCADE', onUpdate: 'CASCADE' });
DepositPayment.belongsTo(Tenant, { foreignKey: 'tenant_id' });

// Same bed-status rules as the MySQL triggers in schema.sql.
// TiDB does not support triggers, so the model keeps the rule in the app.
Tenant.addHook('afterCreate', async (tenant) => {
    if (tenant.leave_date == null) {
        await Bed.rawUpdate({ status: 'occupied' }, { where: { id: tenant.bed_id } });
    }
});

Tenant.addHook('afterUpdate', async (tenant) => {
    if (tenant.leave_date != null && tenant.previous('leave_date') == null) {
        await Bed.rawUpdate({ status: 'vacant' }, { where: { id: tenant.bed_id } });
    }
});

Tenant.addHook('afterDestroy', async (tenant) => {
    await Bed.rawUpdate({ status: 'vacant' }, { where: { id: tenant.bed_id } });
});

module.exports = {
    sequelize,
    User,
    PG,
    Room,
    Bed,
    Tenant,
    Expense,
    Payment,
    Complaint,
    Deposit,
    DepositPayment,
};
