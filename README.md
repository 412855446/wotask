# WOTask

WOTask is a cross-platform task manager that keeps work synchronized across a browser, an Electron desktop app, and an Android app through one REST API server.

## Project overview

The project addresses the problem of maintaining the same task list across devices and interfaces. A shared server is the source of truth, so creating, editing, completing, or deleting a task is immediately reflected by every client.

## Prerequisites and build tools

- Node.js 24
- Android Studio / Android SDK 35
- Java 17
- Electron (installed by npm)

No database or cloud service is required. The server uses an in-memory store and seeds demo tasks on startup.

## Build and run

### 1. Start the server and browser client

```bash
cd server_src/server
npm install
npm start
```

Open `http://127.0.0.1:3000`.

### 2. Start the Electron client

With the server running:

```bash
cd electron_src/electron-client
npm install
npm start
```

The Electron window loads `http://127.0.0.1:3000`.

### 3. Build and run the Android app

1. Open `android_src/android-app` in Android Studio.
2. Allow Gradle to install the Android 35 SDK if prompted.
3. Start an Android Emulator.
4. Build and run the `app` configuration.

The app connects to `http://10.0.2.2:3000/api/tasks`, with cleartext HTTP allowed by the network security configuration.

## API

See [`docs/SPECIFICATIONS.md`](docs/SPECIFICATIONS.md) for routes and data contracts.

## Presentation video

Replace `YOUR_VIDEO_ID` with the final YouTube/Google Drive/Panopto link before submission.

[![Presentation Video](docs/presentation-thumbnail.svg)](https://youtu.be/YOUR_VIDEO_ID)