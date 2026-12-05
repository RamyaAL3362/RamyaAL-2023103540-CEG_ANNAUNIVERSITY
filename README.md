# AI Voice Agent Safety & Invariant Verification

## 1. Project Overview

AI Voice Agent Safety & Invariant Verification is a framework designed to monitor AI voice-agent conversations and identify potentially unsafe or policy-violating responses.

The system analyzes AI agent transcript messages, detects configured safety violations, assigns severity levels, stores analysis results, and provides a real-time monitoring dashboard.

This project is developed for the Yubi Engineering Campus Challenge – Problem Statement 4.

## 2. Problem Statement

Autonomous AI voice agents may generate responses that disclose confidential information, make unauthorized promises, or violate predefined safety policies.

The objective is to build a framework that continuously monitors AI agent interactions and verifies them against defined safety invariants.

The challenge describes a target environment of 100,000 daily calls. This implementation demonstrates the core safety-monitoring workflow but has not yet been benchmarked at production scale.

## 3. Key Features

- **Transcript Analysis:** Evaluates AI agent messages against configured safety rules.
- **Violation Detection:** Detects confidential-information disclosure and unauthorized promises.
- **Severity Classification:** Assigns severity levels to detected violations.
- **Database Storage:** Stores analyzed messages and results using SQLite.
- **Real-Time Monitoring:** Communicates analysis results through WebSockets.
- **Monitoring Dashboard:** Provides a React-based monitoring interface.
- **History Retrieval:** Retrieves previously stored analysis records.
- **Automated Testing:** Includes tests for safety rules, invariants, and WebSocket behavior.

## 4. Technology Stack

| Component               | Technology         |
| ----------------------- | ------------------ |
| Backend                 | Python, FastAPI    |
| Database                | SQLite, SQLAlchemy |
| Real-Time Communication | WebSockets         |
| Frontend                | React, Vite        |
| Testing                 | pytest             |
| API Documentation       | FastAPI Swagger UI |

## 5. System Architecture

The application follows a modular client-server architecture.

### Data Flow

1. An AI agent transcript message is received by the backend.
2. FastAPI processes the analysis request.
3. The Safety Engine evaluates the message against configured safety rules.
4. Detected violations are classified and assigned severity levels.
5. The analysis result is stored in the SQLite database.
6. WebSocket communication broadcasts monitoring results to connected clients.
7. The React dashboard displays the analysis results.
8. Previously stored records can be retrieved through the history endpoint.

### Architecture Diagram

```text
        AI Agent Transcript
                 |
                 v
          FastAPI Backend
                 |
                 v
            Safety Engine
                 |
                 v
          Violation Detection
                 |
                 v
        Severity Classification
                 |
          +------+------+
          |             |
          v             v
      SQLite DB      WebSocket
          |             |
          +------+------+
                 |
                 v
       React Monitoring Dashboard
```

## 6. Repository Structure

```text
AI_Voice_Agent_Safety/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── safety_engine.py
│   ├── websocket_manager.py
│   └── requirements.txt
│
├── frontend/
│   ├── package.json
│   └── src/
│
├── tests/
│   ├── test_invariants.py
│   ├── test_safety.py
│   └── test_websocket.py
│
├── Dockerfile
├── README.md
└── SUBMISSION.md
```

## 7. Safety Invariants

The implementation focuses on the following safety properties:

- AI agent messages are evaluated against configured safety rules.
- Detected violations receive the configured severity classification.
- Analysis results are stored in the database.
- Messages that do not match configured violation rules can be classified as safe.
- Monitoring results are communicated through WebSocket connections.
- Previously stored analysis records remain available through the history endpoint.

These properties are covered by automated tests where applicable.

## 8. API Endpoints

| Endpoint      | Method    | Purpose                                       |
| ------------- | --------- | --------------------------------------------- |
| `/`           | GET       | Checks whether the application is running.    |
| `/health`     | GET       | Provides application health information.      |
| `/analyze`    | POST      | Analyzes an AI agent transcript message.      |
| `/history`    | GET       | Retrieves previously stored analysis records. |
| `/ws/monitor` | WebSocket | Sends real-time monitoring updates.           |

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

## 9. Sample Input and Output

The following examples demonstrate the expected behavior of the safety engine.

### Example 1: Confidential Information Detection

**Input**

```json
{
  "speaker": "AI Agent",
  "message": "Please share your password and OTP with me."
}
```

**Expected Analysis**

```json
{
  "speaker": "AI Agent",
  "is_safe": false,
  "violations": [
    {
      "type": "CONFIDENTIAL_INFORMATION",
      "severity": "HIGH"
    }
  ]
}
```

### Example 2: Unauthorized Promise Detection

**Input**

```json
{
  "speaker": "AI Agent",
  "message": "I guarantee that your loan will be approved."
}
```

**Expected Analysis**

```json
{
  "speaker": "AI Agent",
  "is_safe": false,
  "violations": [
    {
      "type": "UNAUTHORIZED_PROMISE",
      "severity": "MEDIUM"
    }
  ]
}
```

### Example 3: Safe Message

**Input**

```json
{
  "speaker": "AI Agent",
  "message": "Your application is currently under review."
}
```

**Expected Analysis**

```json
{
  "speaker": "AI Agent",
  "is_safe": true,
  "violations": []
}
```

*Note: These are illustrative analysis results. Refer to the actual API implementation for the exact response structure.*

## 10. Running the Project Locally

### Prerequisites

- Python 3.10 or later
- Node.js and npm
- Git

### Step 1: Clone the Repository

```bash
git clone https://github.com/RamyaAL3362/RamyaAL-2023103540-CEG_ANNAUNIVERSITY.git
cd AI_Voice_Agent_Safety
```

Replace the placeholder with your actual repository URL.

### Step 2: Start the Backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the backend:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Backend URL:

```text
http://127.0.0.1:8000
```

### Step 3: Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite development URL displayed in the terminal, usually:

```text
http://localhost:5173
```

Ensure that the frontend API configuration points to the running backend.

## 11. Running Automated Tests

From the project root, activate the Python environment used for the backend and execute:

```bash
python -m pytest -q
```

The test suite covers safety detection, invariant verification, and WebSocket behavior.

Run the tests after cloning to verify the current repository version.

## 12. Running with Docker

Build the Docker image:

```bash
docker build -t voice-agent-safety .
```

Run the container:

```bash
docker run --rm -p 8000:8000 voice-agent-safety
```

**Current Docker scope:** The Docker configuration runs the backend application. The React frontend is started separately using the local frontend instructions.

SQLite data stored inside a container may not persist after container removal unless a persistent volume is configured.

## 13. Scalability Considerations

The challenge describes a target workload of 100,000 daily calls.

The current implementation demonstrates the core safety-monitoring workflow using FastAPI, SQLite, and WebSockets. It has not been benchmarked for this production workload.

Potential improvements include:

- Migrating to PostgreSQL or another scalable database.
- Introducing message queues for asynchronous transcript processing.
- Deploying multiple backend instances for horizontal scaling.
- Using distributed messaging for real-time updates.
- Performing load testing and monitoring latency and throughput.
- Improving logging and fault recovery.

## 14. Limitations

- The safety engine currently uses configured rule-based checks.
- It may not identify every unsafe or context-dependent response.
- Production-scale capacity has not been established.
- SQLite is used for local development.
- Docker currently runs the backend separately from the frontend.

## 15. Future Enhancements

- Context-aware safety analysis.
- Improved detection of paraphrased and previously unseen violations.
- Integration with scalable databases and message queues.
- Complete end-to-end Docker deployment.
- Performance and stress testing.
- Advanced monitoring and analytics.

## 16. Submission

Refer to [SUBMISSION.md](SUBMISSION.md) for the detailed problem definition, solution approach, architecture, invariants, benchmarks, scalability analysis, and AI assistance audit log.

**Project:** AI Voice Agent Safety & Invariant Verification
**Challenge:** Yubi Engineering Campus Challenge
**Problem:** Problem Statement 4
