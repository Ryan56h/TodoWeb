const { sql, poolPromise } = require('./db');

async function test() {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query("SELECT name FROM sys.tables");
        console.log(result.recordset);
    } catch (err) {
        console.log(err);
    }
}

test();
