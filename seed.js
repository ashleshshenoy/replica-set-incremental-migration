import { MongoClient } from "mongodb";

const MONGO_URI = "mongodb://localhost:27017";
const FROM_DB = "from_db";
const COLLECTION = "users";

async function generateUsers() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  const db = client.db(FROM_DB);
  const users = db.collection(COLLECTION);

  console.log(`Inserting random users into ${FROM_DB}.${COLLECTION}...`);

  let counter = 9;

  setInterval(async () => {
    const user = {
      name: `User_${counter}`,
      email: `user${counter}@example.com`,
      createdAt: new Date(),
      age: Math.floor(Math.random() * 40) + 18,
    };

    await users.insertOne(user);
    console.log(`Inserted: ${user.name}`);
    counter++;
  }, 3000); // every 3 seconds
}

generateUsers().catch(console.error);
