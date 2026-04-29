import mongoose from 'mongoose'

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/jushi_agent'

if (!MONGODB_URI) {
  throw new Error('请在 .env.local 文件中定义 MONGODB_URI 环境变量')
}

interface MongooseCache {
  conn: typeof mongoose | null
  promise: Promise<typeof mongoose> | null
}

type GlobalWithMongooseCache = typeof globalThis & {
  mongooseCache?: MongooseCache
}

const globalWithMongooseCache = globalThis as GlobalWithMongooseCache
const cached = globalWithMongooseCache.mongooseCache || { conn: null, promise: null }

if (!globalWithMongooseCache.mongooseCache) {
  globalWithMongooseCache.mongooseCache = cached
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    }

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongooseInstance) => {
      console.log('✅ MongoDB 连接成功')
      return mongooseInstance
    })
  }

  try {
    cached.conn = await cached.promise
  } catch (e) {
    cached.promise = null
    console.error('❌ MongoDB 连接失败:', e)
    throw e
  }

  return cached.conn
}

export default connectDB
