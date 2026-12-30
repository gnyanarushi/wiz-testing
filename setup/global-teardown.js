const { getConnection } = require("../src/helpers/database");

const {
  getInstitutionIds,
  clearRegistry
} = require("./test-data-registry");

async function globalTeardown() {
  const institutionIds = getInstitutionIds();

  if (institutionIds.length === 0) {
    console.log("No test institutions to clean.");
    return;
  }

  const connection = await getConnection();

  try {
    await connection.beginTransaction();

    const placeholders = institutionIds.map(() => "?").join(",");

    // Delete logins
    const [loginResult] = await connection.execute(`
      DELETE l FROM logins l
      INNER JOIN users u ON l.uid = u.uid
      WHERE u.iid IN (${placeholders})
    `, institutionIds);

    // Delete users
    const [userResult] = await connection.execute(`
      DELETE FROM users
      WHERE iid IN (${placeholders})
    `, institutionIds);

    // Delete institutions
    const [institutionResult] = await connection.execute(`
      DELETE FROM institutions
      WHERE iid IN (${placeholders})
    `, institutionIds);

    await connection.commit();

    console.log("Test data cleanup successful:", {
      institutions: institutionResult.affectedRows,
      users: userResult.affectedRows,
      logins: loginResult.affectedRows
    });

    clearRegistry();

  } catch (error) {
    await connection.rollback();
    console.error("Cleanup failed:", error.message);
    throw error;

  } finally {
    await connection.end();
  }
}

module.exports = globalTeardown;