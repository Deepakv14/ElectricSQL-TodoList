'use client'

import { useEffect, useState} from 'react'
import { PGlite } from '@electric-sql/pglite'
import { electricSync } from '@electric-sql/pglite-sync'
import { type PGliteWithLive } from '@electric-sql/pglite/live';
import { live } from '@electric-sql/pglite/live';


type Todo = {
  id: number
  text: string
  status: boolean
}


export default function Page() {
  const [pg, setPg] = useState<PGlite | null>(null);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTask, setNewTask] = useState('');
  const [shape, setShape] = useState<any>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | null = null

    const init = async () => {
      const db = await PGlite.create({
        extensions: { electric: electricSync() },
      })

      await db.exec(`
        CREATE TABLE IF NOT EXISTS todo (
          id SERIAL PRIMARY KEY,
          text TEXT,
          status BOOLEAN
        )
      `)

      // Subscribe to ElectricSQL shape for real-time updates
      const shapeHandle = await db.electric.syncShapeToTable({
        shape: {
          url: 'http://localhost:3000/v1/shape',
          params: { table: 'todo' },
        },
        table: 'todo',
        primaryKey: ['id'],
        shapeKey: 'todo',
        onMustRefetch: async (tx: any) => {
          // tx is a Transaction provided by pglite-sync; run a query to fetch current rows
          const { rows } = await tx.query('SELECT * FROM todo ORDER BY id DESC;')
          setTodos(rows as Todo[])
        },
      })

      // Load initial todos
      const { rows } = await db.query('SELECT * FROM todo ORDER BY id DESC;')
      setTodos(rows as Todo[])

      setPg(db)
      setShape(shapeHandle)
      unsubscribe = shapeHandle.unsubscribe
    }

    init()

    return () => {
      if (unsubscribe) unsubscribe()
    }
  }, [])

  const addTodo = async () => {
    if (!pg || !newTask.trim()) return
    const safeTask = newTask.replace(/'/g, "''")

    await pg.exec(`
      INSERT INTO todo (text, status)
      VALUES ('${safeTask}', false)
    `)

    setNewTask('')
    // No manual fetch needed; onChange handles updates
  }

  const toggleDone = async (todo: Todo) => {
    if (!pg) return
    const safeTask = todo.text.replace(/'/g, "''")

    await pg.exec(`
      UPDATE todo SET text='${safeTask}', status=${!todo.status} WHERE id=${todo.id}
    `)
    // Real-time sync will automatically update state
  }

  return (
    <div className="p-4 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-4">ElectricSQL Todo List</h1>

      <div className="flex mb-4">
        <input
          type="text"
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          placeholder="New task"
          className="border p-2 flex-1 mr-2"
        />
        <button onClick={addTodo} className="bg-blue-500 text-white px-4 rounded">
          Add
        </button>
      </div>

      <ul>
        {todos.map((todo) => (
          <li key={todo.id} className="flex items-center mb-2">
            <input
              type="checkbox"
              checked={todo.status}
              onChange={() => toggleDone(todo)}
              className="mr-2"
            />
            <span className={todo.status ? 'line-through text-gray-400' : ''}>
              {todo.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
