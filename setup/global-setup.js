
const { getConnection } = require("../src/helpers/database");

async function globalSetup() {
  const connection = await getConnection();

  try {
    const [rows] = await connection.execute(`
      SELECT iid, name
      FROM institutions
      WHERE iid IN (1, 2)
    `);

    if (rows.length !== 2) {
      throw new Error(
        "Required institutions KEPL (1) and JCM (2) are missing."
      );
    }

    console.log("Database setup verified:", rows);
  } finally {
    await connection.end();
  }
}

module.exports = globalSetup;
