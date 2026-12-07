import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Job from '../models/Job.js';
import verifiedJobs from '../data/verifiedJobs.json' with { type: 'json' };

async function seedJobs() {
  if (!Array.isArray(verifiedJobs) || verifiedJobs.length === 0) {
    throw new Error('Verified job seed data must be a non-empty array.');
  }

  await connectDB();

  const operations = verifiedJobs.map((job) => ({
    updateOne: {
      filter: { externalId: job.externalId },
      update: { $set: job },
      upsert: true,
    },
  }));

  const result = await Job.bulkWrite(operations, { ordered: true });
  console.log(
    `Job seed complete: ${result.upsertedCount} inserted, ${result.modifiedCount} updated.`,
  );
}

try {
  await seedJobs();
} catch (error) {
  console.error(`Job seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
