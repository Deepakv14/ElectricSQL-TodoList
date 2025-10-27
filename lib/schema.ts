import { pgTable, serial, text, uuid, boolean } from 'drizzle-orm/pg-core'

export const todo = pgTable('todo', {
  id: uuid('id').primaryKey(),
  text: text('text').notNull(),
  status: boolean('status').notNull().default(false),
})
