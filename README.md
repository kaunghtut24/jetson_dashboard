# Jetson Orin Nano Control Panel

This is a full-stack web application designed to provide a clean and responsive user interface for managing and scheduling applications running on an edge device like a Jetson Orin Nano.

The backend is built with Node.js and Express, and it is designed to be easily extended to run real system commands. The frontend is built with React and Tailwind CSS, loaded via CDNs for simplicity.

## Features

-   **Application Control**: View a list of applications and their real-time status (`running`/`stopped`).
-   **Start/Stop**: Immediately start or stop any application with the click of a button.
-   **Task Scheduling**: Schedule future `start` or `stop` actions for any application.
-   **Dynamic Configuration**: Update the list of managed applications directly from the UI by editing a simple JSON configuration.
-   **Responsive UI**: A clean, dark-themed interface that works on both desktop and mobile browsers.

## Tech Stack

-   **Frontend**: React, Tailwind CSS (loaded from CDN)
-   **Backend**: Node.js, Express.js

## Setup and Running

### Prerequisites

-   [Node.js](https://nodejs.org/) (v14 or later)
-   npm (usually comes with Node.js)

### Installation

1.  **Clone the repository or download the files.**
    Place `server.js`, `index.html`, `index.tsx`, `package.json`, and `README.md` in a new directory.

2.  **Navigate to the project directory:**
    ```bash
    cd /path/to/your/project
    ```

3.  **Install backend dependencies:**
    This will install Express, the web server framework.
    ```bash
    npm install
    ```

### Running the Application

1.  **Start the server:**
    ```bash
    npm start
    ```

2.  **Access the control panel:**
    Open your web browser and navigate to `http://localhost:3000`.

    If you are running this on your Jetson and want to access it from another computer on the same network, you can use the Jetson's IP address (e.g., `http://192.168.1.100:3000`).

---

## How to Replace the Simulation Code

The backend in `server.js` is fully functional but uses an in-memory simulation for application state and control. To make it control real applications, you need to replace the placeholder commands with actual shell commands.

The main file to edit is **`server.js`**.

### 1. Controlling Applications (Start/Stop)

The logic for handling start/stop requests is in the `/api/applications/:id/control` endpoint.

Locate this section in `server.js`:

```javascript
// ... inside the POST /api/applications/:id/control endpoint handler

// Simulating the command execution
const command = `echo "Simulating: ${action} ${app.name}"`; // <-- REPLACE THIS LINE

exec(command, (error, stdout, stderr) => {
    // ...
});
```

You need to replace the `const command = ...` line with a command that works for your setup.

#### Example: Using `systemd` services

If your applications are managed as `systemd` services (e.g., `inference-server.service`), you can change the command like this:

```javascript
// Example using systemd:
// NOTE: Make sure the user running the node server has permission to run systemctl,
// which may require configuring sudoers.
const serviceName = `${app.name.toLowerCase().replace(/\s+/g, '-')}.service`;
const command = `systemctl ${action} ${serviceName}`; // e.g., "systemctl start inference-server.service"

console.log(`Executing: ${command}`);

exec(command, /* ... */);
```

#### Example: Using Docker containers

If your applications are Docker containers, you can control them using the Docker CLI.

```javascript
// Example using Docker:
const containerName = `container_for_${app.name.toLowerCase().replace(/\s+/g, '_')}`;
const command = `docker ${action} ${containerName}`; // e.g., "docker start container_for_inference_server"

console.log(`Executing: ${command}`);

exec(command, /* ... */);
```

### 2. Scheduling Tasks

The current scheduling system only stores tasks in memory. When a task's time comes, nothing actually happens. To make this real, you would need a persistent task scheduling system.

A popular choice in the Node.js ecosystem is `node-cron`.

#### Steps to Implement Real Scheduling:

1.  **Install `node-cron`:**
    ```bash
    npm install node-cron
    ```

2.  **Modify the `/api/tasks` endpoint in `server.js`:**
    You would need to use `node-cron` to schedule the command that should be run at the specified time.

    ```javascript
    const cron = require('node-cron');
    
    // ... inside the POST /api/tasks endpoint handler

    const newTask = { /* ... */ };
    scheduledTasks.push(newTask);

    // --- Add Real Scheduling Logic ---
    const scheduleDate = new Date(dateTime);
    // Cron pattern: 'ss mm hh d M day'
    const cronPattern = `${scheduleDate.getSeconds()} ${scheduleDate.getMinutes()} ${scheduleDate.getHours()} ${scheduleDate.getDate()} ${scheduleDate.getMonth() + 1} *`;
    
    const job = cron.schedule(cronPattern, () => {
        console.log(`EXECUTING SCHEDULED TASK: ${action} ${appName}`);
        // Insert the same 'exec' logic from the /control endpoint here
        // const command = `systemctl ${action} my-service.service`;
        // exec(command, ...);
        
        // After running, remove the task from the list and stop the job
        const taskIndex = scheduledTasks.findIndex(t => t.id === newTask.id);
        if(taskIndex > -1) scheduledTasks.splice(taskIndex, 1);
        job.stop();
    });
    // ------------------------------------

    res.status(201).json(newTask);
    ```

    **Note:** This is a basic implementation. A more robust solution would involve saving tasks to a database so they persist if the server restarts. On server startup, you would load all pending tasks from the database and reschedule them with `node-cron`.
