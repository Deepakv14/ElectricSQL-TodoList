'use client'

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import { useState, useOptimistic, useTransition } from 'react'
import { useShape} from '@electric-sql/react'
import {matchBy, matchStream} from '@electric-sql/experimental';
import { v4 as uuidv4 } from 'uuid'

type Todo = {
  id: string
  text: string
  status: boolean
}

type PartialTodo = Partial<Todo> & { id: string }

type Write = {
  operation: 'insert' | 'update' | 'delete'
  value: PartialTodo
}

export default function Component() {
  const [isPending, startTransition] = useTransition()
  const { isLoading, data, stream } = useShape<Todo>({
    url: 'http://localhost:3000/v1/shape',
    params: { table: 'todo' },
  })

  console.log('Shape data:', data);

  const sorted = data ? [...data].sort((a, b) => +new Date(b.id) - +new Date(a.id)) : []

  const [todos, addOptimisticState] = useOptimistic(
    sorted,
    (synced: Todo[], { operation, value }: Write) => {
      switch (operation) {
        case 'insert':
          return synced.some((todo) => todo.id === value.id) ? synced : [...synced, value as Todo]
        case 'update':
          return synced.map((todo) => (todo.id === value.id ? { ...todo, ...value } : todo))
        case 'delete':
          return synced.filter((todo) => todo.id !== value.id)
      }
    }
  )

  const [newTask, setNewTask] = useState('')

  const createTodo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.trim()) return

    const id = uuidv4()
    const data = {
      id,
      text: newTask,
      status: false,
    }

    startTransition(async () => {
      // Optimistic UI
      addOptimisticState({ operation: 'insert', value: data })

      // Send POST request to API that writes to Postgres
      const fetchPromise = fetch('/live/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      // Wait until ElectricSQL stream confirms the insert
      const syncPromise = matchStream(stream, ['insert'], matchBy('id', id))

      await Promise.all([fetchPromise, syncPromise])
    })

    setNewTask('')
  }

  if (isLoading) return <div>Loading...</div>

  return (
    <div className="p-4 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-4">Todo List</h1>
      <form onSubmit={createTodo} className="flex mb-4">
        <input
          type="text"
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          placeholder="New task"
          className="border p-2 flex-1 mr-2"
          required
        />
        <button type="submit" className="bg-blue-500 text-white px-4 rounded">
          Add
        </button>
      </form>

      <ul>
        {todos.map((todo) => (
          <li key={todo.id} className="flex items-center mb-2">
            <input type="checkbox" checked={todo.status} readOnly className="mr-2" />
            <span className={todo.status ? 'line-through text-gray-400' : ''}>{todo.text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
