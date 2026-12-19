import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/authContext";
import apiClient from "../api/apiClient";

const EMPTY_FORM = { title: "", description: "", dueDate: "" };

function getErrorMessage(error) {
  const response = error.response?.data;
  if (Array.isArray(response?.errors)) {
    return response.errors.join(" ");
  }
  return response?.message || response?.error || "Something went wrong. Please try again.";
}

function inputDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "No due date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid due date";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function TaskSkeleton() {
  return (
    <div className="task-grid" aria-label="Loading tasks" aria-busy="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div className="task-skeleton" key={index}>
          <span className="skeleton-line skeleton-title" />
          <span className="skeleton-line" />
          <span className="skeleton-line skeleton-short" />
          <span className="skeleton-line skeleton-date" />
        </div>
      ))}
    </div>
  );
}

async function requestTasks() {
  const { data } = await apiClient.get("/tasks");
  if (!Array.isArray(data)) {
    throw new Error("The server returned an unexpected task list.");
  }
  return data;
}

export default function Dashboard() {
  const { logout } = useContext(AuthContext);
  const [tasks, setTasks] = useState([]);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState(EMPTY_FORM);
  const [filter, setFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [notice, setNotice] = useState(null);

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setNotice(null);
    try {
      setTasks(await requestTasks());
    } catch (error) {
      setNotice({
        type: "error",
        message: error.response ? getErrorMessage(error) : error.message,
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    requestTasks()
      .then((data) => {
        if (active) {
          setTasks(data);
          setNotice(null);
        }
      })
      .catch((error) => {
        if (active) {
          setNotice({
            type: "error",
            message: error.response ? getErrorMessage(error) : error.message,
          });
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleTasks = useMemo(() => {
    if (filter === "active") return tasks.filter((task) => !task.isCompleted);
    if (filter === "completed") return tasks.filter((task) => task.isCompleted);
    return tasks;
  }, [filter, tasks]);

  const completedCount = tasks.filter((task) => task.isCompleted).length;

  const handleCreateChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setNotice(null);
    setIsCreating(true);
    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      ...(formData.dueDate ? { dueDate: formData.dueDate } : {}),
    };

    try {
      const { data } = await apiClient.post("/tasks", payload);
      setTasks((current) => [data, ...current]);
      setFormData(EMPTY_FORM);
      setNotice({ type: "success", message: "Task added." });
    } catch (error) {
      setNotice({
        type: "error",
        message: error.response ? getErrorMessage(error) : error.message,
      });
    } finally {
      setIsCreating(false);
    }
  };

  const beginEdit = (task) => {
    setNotice(null);
    setEditId(task.id);
    setEditData({
      title: task.title || "",
      description: task.description || "",
      dueDate: inputDate(task.dueDate),
    });
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;
    setEditData((current) => ({ ...current, [name]: value }));
  };

  const handleUpdate = async (event, taskId) => {
    event.preventDefault();
    setNotice(null);
    setUpdatingId(taskId);
    const payload = {
      title: editData.title.trim(),
      description: editData.description.trim(),
      dueDate: editData.dueDate || null,
    };

    try {
      const { data } = await apiClient.patch(`/tasks/${taskId}`, payload);
      setTasks((current) => current.map((task) => (task.id === taskId ? data : task)));
      setEditId(null);
      setNotice({ type: "success", message: "Task updated." });
    } catch (error) {
      setNotice({
        type: "error",
        message: error.response ? getErrorMessage(error) : error.message,
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggle = async (task) => {
    setNotice(null);
    setUpdatingId(task.id);
    try {
      const { data } = await apiClient.patch(`/tasks/${task.id}`, {
        isCompleted: !task.isCompleted,
      });
      setTasks((current) => current.map((item) => (item.id === task.id ? data : item)));
    } catch (error) {
      setNotice({
        type: "error",
        message: error.response ? getErrorMessage(error) : error.message,
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    setNotice(null);
    setDeletingId(task.id);
    try {
      await apiClient.delete(`/tasks/${task.id}`);
      setTasks((current) => current.filter((item) => item.id !== task.id));
      setNotice({ type: "success", message: "Task deleted." });
    } catch (error) {
      setNotice({
        type: "error",
        message: error.response ? getErrorMessage(error) : error.message,
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="dashboard-page">
      <header className="topbar">
        <Link className="brand" to="/dashboard">
          <span className="brand-mark" aria-hidden="true">✓</span>
          <span>Taskline</span>
        </Link>
        <div className="topbar-actions">
          <span className="session-label"><span className="session-dot" /> Your workspace</span>
          <button className="button button-quiet" onClick={logout} type="button">
            Sign out
          </button>
        </div>
      </header>

      <div className="dashboard-content">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">YOUR DAY, IN FOCUS</p>
            <h1>Small steps add up.</h1>
            <p className="dashboard-subtitle">
              {tasks.length === 0
                ? "Make a little space for what you want to get done."
                : `${completedCount} of ${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} complete`}
            </p>
          </div>
          <div className="progress-orb" aria-label={`${completedCount} completed`}>
            <span>{completedCount}</span>
            <small>done</small>
          </div>
        </section>

        {notice && (
          <div
            className={`notice ${notice.type === "error" ? "notice-error" : "notice-success"}`}
            role={notice.type === "error" ? "alert" : "status"}
          >
            <span>{notice.message}</span>
            {notice.type === "error" && (
              <button
                className="notice-close"
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setNotice(null)}
              >
                ×
              </button>
            )}
          </div>
        )}

        <section className="create-panel" aria-labelledby="create-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">START HERE</p>
              <h2 id="create-heading">Add a task</h2>
            </div>
            <span className="heading-spark" aria-hidden="true">✳</span>
          </div>
          <form className="task-form" onSubmit={handleCreate}>
            <div className="form-field form-title">
              <label htmlFor="task-title">Title</label>
              <input
                id="task-title"
                maxLength={100}
                name="title"
                onChange={handleCreateChange}
                placeholder="What needs your attention?"
                required
                value={formData.title}
              />
            </div>
            <div className="form-field form-description">
              <label htmlFor="task-description">Description <span>(optional)</span></label>
              <input
                id="task-description"
                maxLength={1000}
                name="description"
                onChange={handleCreateChange}
                placeholder="Add a few helpful details"
                value={formData.description}
              />
            </div>
            <div className="form-field form-date">
              <label htmlFor="task-due-date">Due date <span>(optional)</span></label>
              <input
                id="task-due-date"
                name="dueDate"
                onChange={handleCreateChange}
                type="date"
                value={formData.dueDate}
              />
            </div>
            <button className="button button-primary add-button" disabled={isCreating}>
              <span aria-hidden="true">+</span>
              {isCreating ? "Adding..." : "Add task"}
            </button>
          </form>
        </section>

        <section className="tasks-section" aria-labelledby="tasks-heading">
          <div className="tasks-toolbar">
            <div>
              <p className="eyebrow">YOUR LIST</p>
              <h2 id="tasks-heading">Tasks <span className="task-count">{tasks.length}</span></h2>
            </div>
            <div className="filter-tabs" aria-label="Filter tasks">
              {[
                ["all", "All"],
                ["active", "In progress"],
                ["completed", "Completed"],
              ].map(([value, label]) => (
                <button
                  aria-pressed={filter === value}
                  className={filter === value ? "filter-tab filter-tab-active" : "filter-tab"}
                  key={value}
                  onClick={() => setFilter(value)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <TaskSkeleton />
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">✳</div>
              <h3>A clear page is a good start.</h3>
              <p>Add your first task above and take it one step at a time.</p>
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="empty-state empty-state-compact">
              <h3>No {filter === "active" ? "in-progress" : "completed"} tasks yet.</h3>
              <p>Try another filter or update a task from your list.</p>
            </div>
          ) : (
            <div className="task-grid">
              {visibleTasks.map((task) => (
                <article
                  className={`task-card${task.isCompleted ? " task-card-completed" : ""}`}
                  key={task.id}
                >
                  {editId === task.id ? (
                    <form className="edit-form" onSubmit={(event) => handleUpdate(event, task.id)}>
                      <label htmlFor={`edit-title-${task.id}`}>Title</label>
                      <input
                        id={`edit-title-${task.id}`}
                        maxLength={100}
                        name="title"
                        onChange={handleEditChange}
                        required
                        value={editData.title}
                      />
                      <label htmlFor={`edit-description-${task.id}`}>Description</label>
                      <textarea
                        id={`edit-description-${task.id}`}
                        maxLength={1000}
                        name="description"
                        onChange={handleEditChange}
                        rows={3}
                        value={editData.description}
                      />
                      <label htmlFor={`edit-date-${task.id}`}>Due date</label>
                      <input
                        id={`edit-date-${task.id}`}
                        name="dueDate"
                        onChange={handleEditChange}
                        type="date"
                        value={editData.dueDate}
                      />
                      <div className="card-actions">
                        <button
                          className="button button-primary button-small"
                          disabled={updatingId === task.id}
                        >
                          {updatingId === task.id ? "Saving..." : "Save changes"}
                        </button>
                        <button
                          className="button button-quiet button-small"
                          onClick={() => setEditId(null)}
                          type="button"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="task-card-heading">
                        <label className="completion-control">
                          <input
                            checked={Boolean(task.isCompleted)}
                            disabled={updatingId === task.id}
                            onChange={() => handleToggle(task)}
                            type="checkbox"
                          />
                          <span className="custom-check" aria-hidden="true" />
                          <span className="visually-hidden">
                            Mark {task.title} {task.isCompleted ? "incomplete" : "complete"}
                          </span>
                        </label>
                        <span className={task.isCompleted ? "status status-done" : "status"}>
                          {task.isCompleted ? "Done" : "In progress"}
                        </span>
                      </div>
                      <h3 className="task-title">{task.title}</h3>
                      <p className="task-description">
                        {task.description || "No description added."}
                      </p>
                      <div className="task-card-footer">
                        <span className="due-date">
                          <span aria-hidden="true">◷</span>
                          {task.dueDate ? (
                            <time dateTime={task.dueDate}>{formatDate(task.dueDate)}</time>
                          ) : (
                            <span>{formatDate(task.dueDate)}</span>
                          )}
                        </span>
                        <div className="task-actions">
                          <button
                            aria-label={`Edit ${task.title}`}
                            className="icon-button"
                            disabled={deletingId === task.id || updatingId === task.id}
                            onClick={() => beginEdit(task)}
                            type="button"
                          >
                            Edit
                          </button>
                          <button
                            aria-label={`Delete ${task.title}`}
                            className="icon-button icon-button-danger"
                            disabled={deletingId === task.id || updatingId === task.id}
                            onClick={() => handleDelete(task)}
                            type="button"
                          >
                            {deletingId === task.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
          )}

          {!isLoading && notice?.type === "error" && tasks.length === 0 && (
            <button
              className="button button-secondary retry-button"
              onClick={() => {
                setIsLoading(true);
                loadTasks();
              }}
              type="button"
            >
              Try loading again
            </button>
          )}
        </section>

        <footer className="dashboard-footer">
          <span>One thing at a time.</span>
          <button className="text-button" onClick={logout} type="button">Sign out</button>
        </footer>
      </div>
    </main>
  );
}
