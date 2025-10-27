// app/api/todo/route.ts
import { NextRequest, NextResponse } from "next/server";
import { PGlite } from "@electric-sql/pglite";
import { electricSync } from "@electric-sql/pglite-sync";

let dbPromise: Promise<PGlite> | null = null;

async function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const pg = await PGlite.create({
        extensions: {
          electric: electricSync({
            url: process.env.ELECTRIC_SERVICE_URL ?? "http://localhost:3000/v1",
            debug: true,
          } as any),
        },
      });

      await pg.exec(`
        CREATE TABLE IF NOT EXISTS todo (
          id SERIAL PRIMARY KEY,
          text TEXT,
          status BOOLEAN DEFAULT false
        );
      `);

      return pg;
    })();
  }
  return dbPromise;
}

export async function GET() {
  const db = await getDb();
  const result = await db.query("SELECT * FROM todo;");
  return NextResponse.json({ data: result.rows });
}

export async function POST(req: NextRequest) {
  try {
    const { text, status = false } = await req.json();
    const db = await getDb();
    await db.query("INSERT INTO todo (text, status) VALUES ($1, $2)", [
      text,
      status,
    ]);
    console.log("Inserted todo:", { text, status });
    const result = await db.query("SELECT * FROM todo;");
    return NextResponse.json({ success: true, data: result.rows });
  } catch (err) {
    console.error("POST /api/todo error:", err);
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}
