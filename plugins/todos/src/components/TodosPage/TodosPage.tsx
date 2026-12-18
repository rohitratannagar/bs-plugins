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

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Box from '@material-ui/core/Box';
import Button from '@material-ui/core/Button';
import Checkbox from '@material-ui/core/Checkbox';
import Chip from '@material-ui/core/Chip';
import IconButton from '@material-ui/core/IconButton';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import { makeStyles, Theme } from '@material-ui/core/styles';
import DeleteOutlineIcon from '@material-ui/icons/DeleteOutline';
import PlaylistAddCheckIcon from '@material-ui/icons/PlaylistAddCheck';
import {
  Content,
  ContentHeader,
  Header,
  HeaderLabel,
  Page,
  Progress,
  SupportButton,
} from '@backstage/core-components';
import {
  alertApiRef,
  discoveryApiRef,
  fetchApiRef,
  useApi,
} from '@backstage/core-plugin-api';
import type { Todo } from '../../types';

type Filter = 'all' | 'active' | 'done';

const useStyles = makeStyles((theme: Theme) => ({
  layout: {
    maxWidth: 720,
    margin: '0 auto',
  },
  stats: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(2),
  },
  composer: {
    display: 'flex',
    gap: theme.spacing(1),
    alignItems: 'flex-start',
    marginBottom: theme.spacing(2),
  },
  composerField: {
    flex: 1,
  },
  filters: {
    display: 'flex',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(2),
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1),
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    borderRadius: theme.shape.borderRadius,
    border: `1px solid ${theme.palette.divider}`,
    background:
      theme.palette.type === 'dark'
        ? theme.palette.background.paper
        : theme.palette.background.default,
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
    '&:hover': {
      borderColor: theme.palette.primary.light,
      boxShadow: theme.shadows[1],
    },
  },
  itemDone: {
    opacity: 0.72,
  },
  title: {
    flex: 1,
    paddingRight: theme.spacing(1),
  },
  titleDone: {
    textDecoration: 'line-through',
    color: theme.palette.text.secondary,
  },
  empty: {
    textAlign: 'center',
    padding: theme.spacing(6, 2),
    color: theme.palette.text.secondary,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: theme.spacing(1),
    opacity: 0.45,
  },
  meta: {
    display: 'block',
    marginTop: 2,
    color: theme.palette.text.hint,
  },
}));

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = await response.json();
    return body?.error?.message || body?.message || response.statusText;
  } catch {
    return response.statusText || 'Request failed';
  }
}

export const TodosPage = () => {
  const classes = useStyles();
  const discoveryApi = useApi(discoveryApiRef);
  const { fetch } = useApi(fetchApiRef);
  const alertApi = useApi(alertApiRef);

  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  const baseUrl = useCallback(async () => {
    return discoveryApi.getBaseUrl('todos');
  }, [discoveryApi]);

  const loadTodos = useCallback(async () => {
    try {
      const response = await fetch(`${await baseUrl()}/todos`);
      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }
      const data: Todo[] = await response.json();
      setTodos(data);
    } catch (e: any) {
      alertApi.post({ message: e.message, severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [alertApi, baseUrl, fetch]);

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  const stats = useMemo(() => {
    const done = todos.filter(t => t.completed).length;
    return {
      total: todos.length,
      done,
      active: todos.length - done,
    };
  }, [todos]);

  const visible = useMemo(() => {
    if (filter === 'active') {
      return todos.filter(t => !t.completed);
    }
    if (filter === 'done') {
      return todos.filter(t => t.completed);
    }
    return todos;
  }, [filter, todos]);

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || saving) {
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`${await baseUrl()}/todos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed }),
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }
      setTitle('');
      await loadTodos();
    } catch (e: any) {
      alertApi.post({ message: e.message, severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (todo: Todo) => {
    try {
      const response = await fetch(`${await baseUrl()}/todos/${todo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !todo.completed }),
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }
      await loadTodos();
    } catch (e: any) {
      alertApi.post({ message: e.message, severity: 'error' });
    }
  };

  const handleDelete = async (todo: Todo) => {
    try {
      const response = await fetch(`${await baseUrl()}/todos/${todo.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }
      await loadTodos();
    } catch (e: any) {
      alertApi.post({ message: e.message, severity: 'error' });
    }
  };

  return (
    <Page themeId="tool">
      <Header title="Todos" subtitle="Capture work without leaving the portal">
        <HeaderLabel label="Plugin" value="@rohitratannagar/plugin-todos" />
        <HeaderLabel label="API" value="/api/todos" />
      </Header>
      <Content>
        <ContentHeader title="Your list">
          <SupportButton>
            Frontend + backend demo plugin. Todos are stored in backend memory
            and scoped to the signed-in user.
          </SupportButton>
        </ContentHeader>

        <Box className={classes.layout}>
          <Box className={classes.stats}>
            <Chip size="small" label={`${stats.total} total`} />
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label={`${stats.active} open`}
            />
            <Chip
              size="small"
              color="secondary"
              variant="outlined"
              label={`${stats.done} done`}
            />
          </Box>

          <form className={classes.composer} onSubmit={handleAdd}>
            <TextField
              className={classes.composerField}
              variant="outlined"
              size="small"
              placeholder="What needs doing?"
              value={title}
              onChange={e => setTitle(e.target.value)}
              disabled={saving}
              inputProps={{ 'aria-label': 'New todo title' }}
            />
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={saving || !title.trim()}
            >
              Add
            </Button>
          </form>

          <Box className={classes.filters}>
            {(
              [
                ['all', 'All'],
                ['active', 'Open'],
                ['done', 'Done'],
              ] as const
            ).map(([value, label]) => (
              <Chip
                key={value}
                label={label}
                clickable
                color={filter === value ? 'primary' : 'default'}
                variant={filter === value ? 'default' : 'outlined'}
                onClick={() => setFilter(value)}
              />
            ))}
          </Box>

          {loading && <Progress />}

          {!loading && visible.length === 0 && (
            <Paper className={classes.empty} elevation={0}>
              <PlaylistAddCheckIcon className={classes.emptyIcon} />
              <Typography variant="h6">Nothing here yet</Typography>
              <Typography variant="body2">
                {filter === 'all'
                  ? 'Add your first todo above to try the plugin API.'
                  : 'No todos match this filter.'}
              </Typography>
            </Paper>
          )}

          {!loading && visible.length > 0 && (
            <Box className={classes.list}>
              {visible.map(todo => (
                <Paper
                  key={todo.id}
                  className={`${classes.item} ${
                    todo.completed ? classes.itemDone : ''
                  }`}
                  elevation={0}
                >
                  <Checkbox
                    checked={todo.completed}
                    onChange={() => handleToggle(todo)}
                    color="primary"
                    inputProps={{
                      'aria-label': `Mark "${todo.title}" ${
                        todo.completed ? 'open' : 'done'
                      }`,
                    }}
                  />
                  <Box className={classes.title}>
                    <Typography
                      className={todo.completed ? classes.titleDone : undefined}
                    >
                      {todo.title}
                    </Typography>
                    <Typography variant="caption" className={classes.meta}>
                      Updated {new Date(todo.updatedAt).toLocaleString()}
                    </Typography>
                  </Box>
                  <IconButton
                    aria-label={`Delete ${todo.title}`}
                    onClick={() => handleDelete(todo)}
                    size="small"
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Paper>
              ))}
            </Box>
          )}
        </Box>
      </Content>
    </Page>
  );
};
