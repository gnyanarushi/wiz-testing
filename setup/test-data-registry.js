const fs = require("fs");
const path = require("path");

const runId = process.env.WIZ_TEST_RUN_ID;

if (!runId) {
  throw new Error("WIZ_TEST_RUN_ID is not configured.");
}

const registryDirectory = path.join(__dirname, "../../test-results");
const registryFile = path.join(
  registryDirectory,
  `test-data-${runId}.jsonl`
);

function saveInstitutionId(iid) {
  if (!Number.isInteger(iid) || iid <= 2) {
    throw new Error(`Invalid test institution ID: ${iid}`);
  }

  fs.mkdirSync(registryDirectory, { recursive: true });

  // One JSON record per line; safe to append without rewriting
  // the shared registry from parallel workers.
  fs.appendFileSync(
    registryFile,
    JSON.stringify({ iid }) + "\n",
    "utf8"
  );

  console.log(`Tracked test institution: ${iid}`);
}

function getInstitutionIds() {
  if (!fs.existsSync(registryFile)) {
    return [];
  }

  const lines = fs.readFileSync(registryFile, "utf8")
    .split("\n")
    .filter(Boolean);

  return [
    ...new Set(
      lines
        .map(line => JSON.parse(line).iid)
        .filter(iid => Number.isInteger(iid) && iid > 2)
    )
  ];
}

function clearRegistry() {
  if (fs.existsSync(registryFile)) {
    fs.unlinkSync(registryFile);
  }
}

module.exports = {
  saveInstitutionId,
  getInstitutionIds,
  clearRegistry
};