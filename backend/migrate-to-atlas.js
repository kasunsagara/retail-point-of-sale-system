const { MongoClient } = require('mongodb');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const localUri = "mongodb://127.0.0.1:27017/pos_system";

console.log("====================================================");
console.log(" MongoDB Local to Atlas Migration Tool ");
console.log("====================================================\n");

rl.question('Please paste your MongoDB Atlas Connection String here:\n> ', async (atlasUri) => {
  if (!atlasUri.includes('mongodb+srv') && !atlasUri.includes('mongodb://')) {
    console.log('Error: Invalid URI. Please provide a valid MongoDB connection string.');
    process.exit(1);
  }

  // Ensure the database name is pos_system
  if (atlasUri.includes('mongodb.net/?')) {
    atlasUri = atlasUri.replace('mongodb.net/?', 'mongodb.net/pos_system?');
  } else if (atlasUri.endsWith('mongodb.net/')) {
    atlasUri = atlasUri + 'pos_system';
  }

  console.log('\n[1/3] Connecting to databases...');
  const localClient = new MongoClient(localUri);
  const atlasClient = new MongoClient(atlasUri);

  try {
    await localClient.connect();
    await atlasClient.connect();
    console.log('[2/3] Connected to both Local and Atlas databases successfully!');

    const localDb = localClient.db();
    const atlasDb = atlasClient.db('pos_system');

    const collections = await localDb.listCollections().toArray();
    console.log(`\n[3/3] Found ${collections.length} collections. Starting migration...`);

    for (let colInfo of collections) {
      const colName = colInfo.name;
      const localCollection = localDb.collection(colName);
      const atlasCollection = atlasDb.collection(colName);

      const docs = await localCollection.find({}).toArray();
      
      if (docs.length > 0) {
        process.stdout.write(`Migrating '${colName}' (${docs.length} records)... `);
        // Clean target collection before inserting to prevent duplicates
        await atlasCollection.deleteMany({});
        await atlasCollection.insertMany(docs);
        console.log(`✓ Done`);
      } else {
        console.log(`Skipping '${colName}' (0 records)`);
      }
    }

    console.log('\n====================================================');
    console.log(' ✅ All data migrated successfully to MongoDB Atlas!');
    console.log('====================================================');
    console.log('👉 දැන් ඔයාගේ .env file එකේ තියෙන DB_URI එක අලුත් Atlas link එකට මාරු කරන්න.');
    
  } catch (error) {
    console.error('\n❌ An error occurred during migration:', error.message);
  } finally {
    await localClient.close();
    await atlasClient.close();
    rl.close();
  }
});
