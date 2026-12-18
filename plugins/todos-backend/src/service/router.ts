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

import express from 'express';
import Router from 'express-promise-router';
import { InputError } from '@backstage/errors';
import { HttpAuthService, LoggerService } from '@backstage/backend-plugin-api';
import { addTodo, deleteTodo, listTodos, updateTodo } from './todos';

export interface RouterOptions {
  logger: LoggerService;
  httpAuth: HttpAuthService;
}

export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const { logger, httpAuth } = options;
  const router = Router();
  router.use(express.json());

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/todos', async (req, res) => {
    const credentials = await httpAuth.credentials(req, {
      allow: ['user', 'service'],
    });
    const author =
      credentials.principal.type === 'user'
        ? credentials.principal.userEntityRef
        : undefined;

    // Show the caller's todos plus seed items (no author) for a friendly demo.
    const items = listTodos().filter(
      todo => !todo.author || todo.author === author,
    );
    res.json(items);
  });

  router.post('/todos', async (req, res) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });

    if (!isCreateBody(req.body)) {
      throw new InputError('Expected JSON body with a string "title"');
    }
    if (!req.body.title.trim()) {
      throw new InputError('Title must not be empty');
    }

    const todo = addTodo({
      title: req.body.title,
      author: credentials.principal.userEntityRef,
    });
    logger.info(`Created todo ${todo.id}`);
    res.status(201).json(todo);
  });

  router.patch('/todos/:id', async (req, res) => {
    await httpAuth.credentials(req, { allow: ['user'] });

    if (!isPatchBody(req.body)) {
      throw new InputError(
        'Expected JSON body with optional "title" and/or "completed"',
      );
    }

    const todo = updateTodo(req.params.id, req.body);
    res.json(todo);
  });

  router.delete('/todos/:id', async (req, res) => {
    await httpAuth.credentials(req, { allow: ['user'] });
    deleteTodo(req.params.id);
    res.status(204).end();
  });

  return router;
}

function isCreateBody(body: unknown): body is { title: string } {
  return (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as { title?: unknown }).title === 'string'
  );
}

function isPatchBody(
  body: unknown,
): body is { title?: string; completed?: boolean } {
  if (typeof body !== 'object' || body === null) {
    return false;
  }
  const { title, completed } = body as {
    title?: unknown;
    completed?: unknown;
  };
  const titleOk = title === undefined || typeof title === 'string';
  const completedOk =
    completed === undefined || typeof completed === 'boolean';
  return titleOk && completedOk && (title !== undefined || completed !== undefined);
}
