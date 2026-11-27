import { useEffect, useState } from 'react';
import axios from 'axios';
import api from '../api';
import TaskForm from '../components/TaskForm';
import TaskItem from '../components/TaskItem';
import { getErrorMessage } from '../utils/errors';

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    api
      .get('/tasks', { signal: controller.signal })
      .then((response) => active && setTasks(response.data))
      .catch((requestError) => {
        if (active && !axios.isCancel(requestError)) {
          setError(getErrorMessage(requestError, 'Impossible de charger les tâches.'));
        }
      })
      .finally(() => active && setIsLoading(false));

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const addTask = async (values) => {
    const response = await api.post('/tasks', values);
    setTasks((current) => [response.data, ...current]);
  };

  const updateTask = async (id, values) => {
    const response = await api.put(`/tasks/${id}`, values);
    setTasks((current) =>
      current.map((task) => (task._id === id ? response.data : task))
    );
  };

  const deleteTask = async (id) => {
    await api.delete(`/tasks/${id}`);
    setTasks((current) => current.filter((task) => task._id !== id));
  };

  return (
    <section className="tasks-card" aria-labelledby="tasks-title">
      <div className="tasks-heading">
        <div>
          <p className="eyebrow">Tableau personnel</p>
          <h1 id="tasks-title">Mes tâches</h1>
        </div>
        <span className="task-count">{tasks.length}</span>
      </div>

      <TaskForm onAdd={addTask} />
      {error && <p className="error-message" role="alert">{error}</p>}
      {isLoading ? (
        <p className="status-message">Chargement des tâches…</p>
      ) : tasks.length === 0 ? (
        <p className="empty-state">Aucune tâche pour le moment.</p>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <TaskItem
              key={task._id}
              task={task}
              onUpdate={updateTask}
              onDelete={deleteTask}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export default Tasks;
