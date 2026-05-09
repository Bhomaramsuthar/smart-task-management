# Smart Task Management System

A creative Flask-based task management web app built for the assignment requirements. It includes authentication, REST APIs, PostgreSQL integration, Pandas and NumPy analytics, Socket.IO live updates, and a colorful responsive dashboard.

## Features

- User registration, login, and logout
- REST APIs for add, update, delete, and fetch tasks
- PostgreSQL-ready schema for users and tasks
- Analytics module powered by Pandas and NumPy
- WebSocket-based real-time task updates and notifications
- Artistic responsive frontend with interactive task cards and live dashboard metrics

## Tech Stack

- Python
- Flask
- PostgreSQL
- Flask-SQLAlchemy
- Flask-SocketIO
- Pandas
- NumPy
- HTML, CSS, JavaScript

## Project Structure

```text
smart-task-management-system/
|-- app/
|   |-- __init__.py
|   |-- api.py
|   |-- auth.py
|   |-- main.py
|   |-- models.py
|   |-- utils.py
|-- static/
|   |-- css/style.css
|   |-- js/app.js
|-- templates/
|   |-- base.html
|   |-- dashboard.html
|   |-- landing.html
|   |-- login.html
|   |-- register.html
|-- app.py
|-- config.py
|-- requirements.txt
|-- schema.sql
|-- .env.example
```

## Setup Steps

1. Create a PostgreSQL database named `smart_tasks`.
2. Update `.env` using `.env.example` values for your machine.
3. Install dependencies:

```bash
pip install -r requirements.txt
```

4. Run the PostgreSQL schema manually if needed:

```sql
\i schema.sql
```

5. Start the Flask app:

```bash
python app.py
```

6. Open `http://127.0.0.1:5000`

## REST API Endpoints

- `GET /api/tasks` - fetch all tasks for the logged-in user
- `POST /api/tasks` - create a task
- `PUT /api/tasks/<task_id>` - update a task
- `DELETE /api/tasks/<task_id>` - delete a task
- `GET /api/analytics` - get analytics summary

### Example Task Payload

```json
{
  "title": "Prepare assignment demo",
  "description": "Record a short 2 minute project walkthrough",
  "priority": "High",
  "status": "In Progress"
}
```

## Analytics Logic

Pandas converts task records into a DataFrame and NumPy evaluates completion state to calculate:

- Total tasks
- Completed tasks
- Pending tasks
- Completion percentage

## WebSocket Feature

The app uses Socket.IO to push live task updates to each logged-in user session. When a task is created, edited, or deleted, the dashboard refreshes automatically and the analytics summary updates in real time.

## Submission Checklist

- GitHub repository link
- `schema.sql` database schema
- `README.md` with setup instructions
- Demo video showing auth, CRUD, analytics, and live updates

## Demo Video Tips

Record a 2 to 3 minute demo covering:

1. User registration and login
2. Task creation, editing, and deletion
3. Live analytics updates
4. Real-time notification behavior
5. PostgreSQL-backed data persistence
