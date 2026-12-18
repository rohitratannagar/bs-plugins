/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { randomUUID as uuid } from 'node:crypto';
import { NotFoundError } from '@backstage/errors';

export type Todo = {
  id: string;
  title: string;
  completed: boolean;
  author?: string;
  createdAt: number;
  updatedAt: number;
};

const todos = new Map<string, Todo>();

export function addTodo(input: { title: string; author?: string }): Todo {
  const now = Date.now();
  const todo: Todo = {
    id: uuid(),
    title: input.title.trim(),
    completed: false,
    author: input.author,
    createdAt: now,
    updatedAt: now,
  };
  todos.set(todo.id, todo);
  return todo;
}

export function listTodos(author?: string): Todo[] {
  return [...todos.values()]
    .filter(todo => (author ? todo.author === author : true))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function updateTodo(
  id: string,
  patch: { title?: string; completed?: boolean },
): Todo {
  const existing = todos.get(id);
  if (!existing) {
    throw new NotFoundError(`Todo '${id}' not found`);
  }

  const updated: Todo = {
    ...existing,
    title: patch.title?.trim() ?? existing.title,
    completed:
      typeof patch.completed === 'boolean'
        ? patch.completed
        : existing.completed,
    updatedAt: Date.now(),
  };
  todos.set(id, updated);
  return updated;
}

export function deleteTodo(id: string): void {
  if (!todos.delete(id)) {
    throw new NotFoundError(`Todo '${id}' not found`);
  }
}

// Seed a couple of items so the empty state is not the only first impression
// when browsing as guest / before the first create.
addTodo({ title: 'Try the Todos plugin from the sidebar' });
addTodo({ title: 'Mark this item done, then delete it' });
