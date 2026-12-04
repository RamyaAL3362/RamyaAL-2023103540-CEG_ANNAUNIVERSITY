# AI Voice Agent Safety & Invariant Verification

## Overview

This project is a safety-monitoring framework for AI voice agents. It is designed to inspect agent interactions and identify potentially unsafe outputs, including disclosure of sensitive information and unauthorized promises or guarantees.

The repository contains:
- **Backend:** FastAPI application, safety-checking logic, database layer, and WebSocket monitoring.
- **Frontend:** React + Vite user interface.
- **Tests:** Automated checks for safety invariants and WebSocket behavior.

## Main capabilities

- Evaluate voice-agent text for configured safety risks.
- Detect sensitive-information disclosure and unsafe commitments.
- Record monitoring information through the backend database layer.
- Provide live monitoring communication through WebSockets.
- Run automated tests for safety and monitoring behavior.

> The exact set of checks is defined by the implementation in `backend/safety_engine.py` and the test cases in `tests/`. Review those files for the authoritative rules.

## Technology stack

| Area | Technology |
|---|---|
| Backend API | Python, FastAPI |
| Database layer | SQLAlchemy |
| Local database | SQLite (as currently configured) |
| Live updates | WebSockets |
| Frontend | React, Vite |
| Testing | pytest |

## Repository structure

```text
AI_Voice_Agent_Safety/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── safety_engine.py
│   ├── websocket_manager.py
│   └── requirements.txt
├── frontend/
│   ├── package.json
│   └── src/
├── tests/
│   ├── test_invariants.py
│   ├── test_safety.py
│   └── test_websocket.py
├── Dockerfile
├── README.md
└── SUBMISSION.md
```

## Run locally

### 1. Backend

From the repository root:

```bash
cd backend
python -m venv venv
```

Activate the environment on Windows:

```bash
venv\Scripts\activate
```

Install dependencies and start the API:

```bash
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

If your FastAPI instance in `main.py` is named something other than `app`, replace `main:app` with the correct module and instance name.

### 2. Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite prints the local frontend URL in the terminal. Open that URL in your browser.

If the frontend uses a configured API base URL, set it to the backend address used in your local environment.

## Run tests

From the repository root, activate the Python environment and run:

```bash
python -m pytest -q
```

The project test run reported during development was **11 passed**. Run the command above again after cloning to verify the current checkout.

## Run with Docker

Build the backend image from the repository root:

```bash
docker build -t voice-agent-safety .
```

Run it:

```bash
docker run --rm -p 8000:8000 voice-agent-safety
```

The Dockerfile starts the FastAPI backend. The React frontend is run separately using the steps above. The current database configuration uses SQLite; configure persistent storage before using the container for data that must survive container removal.

## Safety and limitations

This project checks the interaction content against implemented safety rules. It should be treated as a development and evaluation framework, not as a guarantee that every unsafe response will be detected. Review and extend the invariant rules for the policies and deployment environment in which the system will be used.

## Contribution / submission

This repository was prepared for the Yubi Engineering Campus Challenge, Problem Statement 4: **AI Voice Agent Safety & Invariant Verification**. See [`SUBMISSION.md`](SUBMISSION.md) for the solution summary and submission details.
