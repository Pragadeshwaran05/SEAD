import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("Please add MONGODB_URI to .env.local");
}

const options = {};

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function createClientPromise(): Promise<MongoClient> {
  const client = new MongoClient(uri as string, options);
  const promise = client.connect().catch((error) => {
    // Clear cached promise on transient connection failures so future requests retry cleanly.
    globalThis._mongoClientPromise = undefined;
    throw error;
  });
  return promise;
}

if (!globalThis._mongoClientPromise) {
  globalThis._mongoClientPromise = createClientPromise();
}

const clientPromise: Promise<MongoClient> = globalThis._mongoClientPromise;

export default clientPromise;
