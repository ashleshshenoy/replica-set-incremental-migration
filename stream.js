import { MongoClient } from "mongodb";

const MONGO_URI = "mongodb://localhost:27017";
const FROM_DB = "from_db";
const TO_DB = "to_db";

async function incrementalMigrate() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();

  const fromDb = client.db(FROM_DB);
  const toDb = client.db(TO_DB);

  const collections = await fromDb.listCollections().toArray();

  for (const { name } of collections) {
    const fromColl = fromDb.collection(name);
    const toColl = toDb.collection(name);

    console.log(`Migrating collection: ${name}`);

    // STEP 1: Initial migration (only once)
    const docs = await fromColl.find().toArray();
    if (docs.length > 0) {
      await toColl.deleteMany({});
      await toColl.insertMany(docs);
      console.log(`Copied ${docs.length} docs from ${FROM_DB}.${name} to ${TO_DB}.${name}`);
    }

    // STEP 2: Watch for changes
    const changeStream = fromColl.watch([], { fullDocument: "updateLookup" });

    changeStream.on("change", async (change) => {
      const { operationType, documentKey, fullDocument } = change;

      try {
        switch (operationType) {
          case "insert":
          case "replace":
          case "update":
            await toColl.updateOne(
              { _id: documentKey._id },
              { $set: fullDocument },
              { upsert: true }
            );
            console.log(`[${name}] ${operationType}: ${documentKey._id}`);
            break;

          case "delete":
            await toColl.deleteOne({ _id: documentKey._id });
            console.log(`[${name}] delete: ${documentKey._id}`);
            break;
        }
      } catch (err) {
        console.error(`[${name}] error applying change:`, err);
      }
    });

    changeStream.on("error", (err) => {
      console.error(`[${name}] stream error:`, err);
    });

    console.log(`Listening for changes on ${FROM_DB}.${name}`);
  }
}

incrementalMigrate().catch(console.error);
