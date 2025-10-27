// app/live/api/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { PGlite } from '@electric-sql/pglite'
import { electricSync } from '@electric-sql/pglite-sync'
import { live } from '@electric-sql/pglite/live'

let db: PGlite | null = null

async function initDb() {
  if (db) return db

  // 1️⃣ Create local PGlite DB
  db = await PGlite.create({
    extensions: {
      electric: electricSync({ debug: true }),
      live
    },
  })

  // 2️⃣ Create table locally if it doesn't exist
  await db.exec(`
    CREATE TABLE IF NOT EXISTS todo (
      id TEXT PRIMARY KEY,
      text TEXT,
      status BOOLEAN
    )
  `)

  // 3️⃣ Sync local PGlite table to Postgres via ElectricSQL
  await (db as any).electric.syncShapeToTable({
    shape: { url: 'http://localhost:3000/v1/shape'},
    table: 'todo',
    primaryKey: ['id'],
    shapeKey: 'todo'
  })

  return db
}

export async function POST(req: NextRequest) {
  const { id, text, status } = await req.json()
  const pg = await initDb()

  try {
    // ⚡ Insert into local PGlite and ElectricSQL handles sync to Postgres
    await (pg as any).electric.write(async (tx: any) => {
      await tx.exec(
        `INSERT INTO todo (id, text, status) VALUES ('${id}', '${text.replace(/'/g, "''")}', ${status})`
      )
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Insert error:', err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
