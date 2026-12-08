import database from "infra/database.js";
import migrationsRunner from "node-pg-migrate";
import { join } from "node:path";

export default async function migrations(req, res) {
	const allowedMethods = ["GET", "POST"];
	if (!allowedMethods.includes(req.method)) {
		return res.status(405).end();
	}

	let dbClient;

	try {
		dbClient = await database.getNewClient();

		const baseMigrationOptions = {
			dbClient,
			databaseUrl: process.env.DATABASE_URL,
			dir: join("infra", "migrations"),
			direction: "up",
			verbose: true,
			migrationsTable: "pgmigrations",
		};

		if (req.method === "GET") {
			const pendingMigrations = await migrationsRunner({
				...baseMigrationOptions,
				dryRun: true,
			});

			return res.status(200).json(pendingMigrations);
		}

		const migratedMigrations = await migrationsRunner({
			...baseMigrationOptions,
			dryRun: false,
		});

		if (migratedMigrations.length) {
			return res.status(201).json(migratedMigrations);
		}

		return res.status(200).json(migratedMigrations);
	} catch (error) {
		console.error(error);
		throw error;
	} finally {
		await dbClient?.end();
	}
}
