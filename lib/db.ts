declare module 'postgres';

import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

const sql = postgres(process.env.DATABASE_URL! || 'postgresql://debug14:password@postgres:5432/electric?sslmode=disable')

export const db = drizzle(sql)
