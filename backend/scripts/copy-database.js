
import { spawn } from "node:child_process";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { configDotenv } from "dotenv";

configDotenv();

const source = process.env.MONGODB_URL;
const target = process.env.TARGET_MONGODB_URL;

if (!source || !target) {
  console.error("Set MONGODB_URL and TARGET_MONGODB_URL in backend/.env");
  process.exit(1);
}

function getDatabaseName(uri) {
  const parsed = new URL(uri);
  const name = decodeURIComponent(
    parsed.pathname.replace(/^\//, "").split("/")[0] || ""
  );

  if (!name) {
    throw new Error("MongoDB URI must include a database name.");
  }

  return name;
}

const sourceDb = getDatabaseName(source);
const targetDb = getDatabaseName(target);

if (source === target) {
  throw new Error("Source and target URLs must be different.");
}

// Remove the database path from the target URI.
// Namespace options will decide which database receives the data.
function getTargetConnectionUri(uri) {
  const parsed = new URL(uri);
  parsed.pathname = "/";
  return parsed.toString();
}

const targetConnectionUri = getTargetConnectionUri(target);
const allowDrop = process.argv.includes("--drop");

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      shell: false,
    });

    let output = "";

    child.stdout.on("data", (data) => {
      const value = data.toString();
      output += value;
      process.stdout.write(value);
    });

    child.stderr.on("data", (data) => {
      const value = data.toString();
      output += value;
      process.stderr.write(value);
    });

    child.on("error", reject);

    child.on("close", (code) => {
      if (code === 0) {
        resolve(output);
      } else {
        reject(new Error(`${command} exited with code ${code}`));
      }
    });
  });
}

const temp = await mkdtemp(
  path.join(os.tmpdir(), "mystore-mongo-copy-")
);

try {
  console.log("\n1. Exporting source database...");

  await run("mongodump", [
    `--uri=${source}`,
    `--out=${temp}`,
  ]);

  const dumpPath = path.join(temp, sourceDb);
  const files = await readdir(dumpPath);

  const bsonFiles = files.filter((file) =>
    file.toLowerCase().endsWith(".bson")
  );

  if (bsonFiles.length === 0) {
    throw new Error("No BSON files found in the backup.");
  }

  console.log(`Backup verified: ${bsonFiles.length} collections found.`);

  console.log("\n2. Restoring database to target...");

  const args = [
    `--uri=${targetConnectionUri}`,
    `--nsInclude=${sourceDb}.*`,
  ];

  if (sourceDb !== targetDb) {
    args.push(
      `--nsFrom=${sourceDb}.*`,
      `--nsTo=${targetDb}.*`
    );
  }

  if (allowDrop) {
    args.push("--drop");
    console.log("WARNING: Matching target collections will be replaced.");
  } else {
    console.log("Safe mode: target collections will not be dropped.");
  }

  // Run restore exactly once.
  args.push(temp);

  const restoreOutput = await run("mongorestore", args);

  const match = restoreOutput.match(
    /(\d+)\s+document\(s\)\s+restored successfully/i
  );

  if (!match || Number(match[1]) === 0) {
    throw new Error(
      "Restore did not report a successful document count. Check the output."
    );
  }

  console.log("\n================================");
  console.log("DATABASE COPY SUCCESSFUL");
  console.log(`Source database: ${sourceDb}`);
  console.log(`Target database: ${targetDb}`);
  console.log(`Collections in backup: ${bsonFiles.length}`);
  console.log(`Documents restored: ${match[1]}`);
  console.log("================================");

} catch (error) {
  console.error("\nDATABASE COPY FAILED");
  console.error(error.message);
  process.exitCode = 1;

} finally {
  await rm(temp, {
    recursive: true,
    force: true,
  });
}
