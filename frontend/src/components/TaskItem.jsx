import { useState } from 'react';
import { getErrorMessage } from '../utils/errors';
import { validateTask } from '../utils/validation';

function TaskItem({ task, onDelete, onUpdate }) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || '');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const runAction = async (action, fallback) => {
    setError('');
    setIsBusy(true);
    try {
      await action();
      return true;
    } catch (requestError) {
      setError(getErrorMessage(requestError, fallback));
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggle = (event) => {
    const isCompleted = event.target.checked;
    runAction(
      () => onUpdate(task._id, { isCompleted }),
      'Impossible de modifier la tâche.'
    );
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const validationError = validateTask(title, description);
    if (validationError) {
      setError(validationError);
      return;
    }

    const saved = await runAction(
      () => onUpdate(task._id, { title: title.trim(), description: description.trim() }),
      'Impossible d’enregistrer la tâche.'
    );
    if (saved) setIsEditing(false);
  };

  const handleDelete = async () => {
    if (!window.confirm('Supprimer cette tâche ?')) return;
    await runAction(() => onDelete(task._id), 'Impossible de supprimer la tâche.');
  };

  if (isEditing) {
    return (
      <li className="task-item">
        <form className="edit-form" onSubmit={handleSave}>
          <label htmlFor={`edit-title-${task._id}`}>Titre</label>
          <input
            id={`edit-title-${task._id}`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            required
          />
          <label htmlFor={`edit-description-${task._id}`}>Description</label>
          <textarea
            id={`edit-description-${task._id}`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={1000}
            rows={3}
          />
          {error && <p className="error-message" role="alert">{error}</p>}
          <div className="task-actions">
            <button className="secondary-button" type="submit" disabled={isBusy}>
              Enregistrer
            </button>
            <button
              className="text-button"
              type="button"
              onClick={() => setIsEditing(false)}
              disabled={isBusy}
            >
              Annuler
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className={`task-item ${task.isCompleted ? 'task-completed' : ''}`}>
      <div className="task-row">
        <input
          type="checkbox"
          checked={task.isCompleted}
          onChange={handleToggle}
          disabled={isBusy}
          aria-label={`Marquer « ${task.title} » comme terminée`}
        />
        <div className="task-content">
          <strong>{task.title}</strong>
          {task.description && <p>{task.description}</p>}
        </div>
        <div className="task-actions">
          <button
            className="text-button"
            type="button"
            onClick={() => setIsEditing(true)}
            disabled={isBusy}
          >
            Modifier
          </button>
          <button
            className="danger-button"
            type="button"
            onClick={handleDelete}
            disabled={isBusy}
          >
            Supprimer
          </button>
        </div>
      </div>
      {error && <p className="error-message" role="alert">{error}</p>}
    </li>
  );
}

export default TaskItem;
