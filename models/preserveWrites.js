/**
 * Keep Sequelize's static writers before repository methods reuse create/update.
 * @param {import('sequelize').ModelStatic<any>} Model
 */
function preserveWrites(Model) {
    Model.rawCreate = Model.create.bind(Model);
    Model.rawUpdate = Model.update.bind(Model);
    Model.rawDestroy = Model.destroy.bind(Model);
    return Model;
}

/**
 * @param {number | [number, unknown]} result
 * @returns {boolean}
 */
function wasUpdated(result) {
    const count = Array.isArray(result) ? result[0] : result;
    return Number(count) > 0;
}

module.exports = { preserveWrites, wasUpdated };
