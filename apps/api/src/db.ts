import mongoose from 'mongoose';

export async function connectDb(uri: string): Promise<void> {
  // Si una consulta usa un campo que no está en el schema, que falle en vez de ignorarlo.
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
