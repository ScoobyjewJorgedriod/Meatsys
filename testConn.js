const { MongoClient } = require('mongodb');
const uri = process.env.MDB_CONNECTION_STRING || process.argv[2];
if (!uri) {
  console.error('No connection string provided. Set MDB_CONNECTION_STRING or pass as the first argument.');
  process.exit(2);
}

(async () => {
  try {
    const client = new MongoClient(uri, { useUnifiedTopology: true });
    await client.connect();
    console.log('Connected to MongoDB successfully');
    // run a quick ping
    const res = await client.db('admin').command({ ping: 1 });
    console.log('Ping response:', res);
    await client.close();
    process.exit(0);
  } catch (err) {
    console.error('Connection failed:', err.message || err);
    process.exit(1);
  }
})();
