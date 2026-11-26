import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDb() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
  await dropStaleUniqueIndexes();
}

/*
 * A database used before by an older version of the site can still have "unique" indexes on fields this code
 * never writes (e.g. orders.orderNo). Every new document then has that field empty, and the second one is refused
 * ("This orderNo is already used"), so orders and payments stop working. Such indexes are removed here.
 * Only the index goes, never any data.
 */
async function dropStaleUniqueIndexes() {
  for (const model of Object.values(mongoose.models)) {
    let indexes;
    try { indexes = await model.collection.indexes(); } catch { continue; } // collection not created yet
    for (const index of indexes) {
      if (!index.unique || index.name === '_id_') continue;
      const unknown = Object.keys(index.key).filter((field) => model.schema.pathType(field) === 'adhocOrUndefined');
      if (!unknown.length) continue;
      try {
        await model.collection.dropIndex(index.name);
        console.log(`Removed old unique index "${index.name}" on ${model.collection.name} (field not used by this site: ${unknown.join(', ')})`);
      } catch (error) {
        console.error(`Could not remove old index "${index.name}" on ${model.collection.name}:`, error.message);
      }
    }
  }
}
