import { Pool } from 'pg'

// const pool = new Pool({
//   user: 'debug14',
//   host: 'localhost',
//   database: 'electric',
//   password: 'password',
//   port: 5432,
// })

const pool = new Pool({
  user: 'debug14',
  host: 'localhost',
  database: 'electric',
  password: 'password',
  port: 54321, // 👈 This is the Docker Postgres port (check with `docker ps`)
})


type Change = {
  id: string
  operation: 'insert' | 'update' | 'delete'
  value: any
  write_id: string
  transaction_id: string
}

export async function POST(req: Request) {
  console.log("🛰️ Received POST /api/todo")

  console.log("🛰️ Received POST /api/todo")

  let transactions = []
  try {
    transactions = await req.json()
  } catch {
    console.warn("⚠️ No JSON body provided")
    return new Response("No JSON body", { status: 400 })
  }

  if (!transactions?.length) {
    return new Response("No transactions to process", { status: 200 })
  }

  try {
    // const transactions: { id: string; changes: Change[] }[] = await req.json()
    console.log("🛰️ Received transaction batch:", transactions)

    for (const txn of transactions) {
      for (const change of txn.changes) {
        const { operation, value } = change

        switch (operation) {
          case 'insert':
            await pool.query(
              `INSERT INTO todo (id, text, status)
               VALUES ($1, $2, $3)
               ON CONFLICT (id) DO NOTHING`,
              [value.id, value.text, value.status]
            )
            break

          case 'update':
            await pool.query(
              `UPDATE todo SET text=$1, status=$2 WHERE id=$3`,
              [value.text, value.status, value.id]
            )
            break

          case 'delete':
            await pool.query(`DELETE FROM todo WHERE id=$1`, [value.id])
            break
        }
      }
    }

    return Response.json({ status: 'ok' })
  } catch (err) {
    console.error("❌ Error handling POST /api/todo:", err)
    return Response.json({ status: 'error', error: String(err) }, { status: 500 })
  }
}
