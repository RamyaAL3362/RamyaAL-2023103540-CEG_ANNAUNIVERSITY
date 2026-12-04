# SUBMISSION

## 1. Problem Definition

AI voice agents can produce unsafe or policy-violating responses during conversations. Examples include exposing sensitive information or making commitments that the agent is not authorized to make. The objective of this project is to build a framework that monitors AI voice-agent interactions and checks them against defined safety invariants.

## 2. Solution Approach

The solution uses a Python FastAPI backend with a safety-checking component. Incoming interaction content is evaluated against the safety rules implemented in `backend/safety_engine.py`. The backend includes a database layer for storing application data and a WebSocket manager for live monitoring communication. A React and Vite frontend provides the user interface.

The checks are rule-based according to the current implementation. The project is structured so that additional invariants and edge cases can be added and tested.

## 3. User Interface

The frontend is implemented using React and Vite. It is intended to provide an interface for interacting with the monitoring backend and viewing safety-monitoring information. The frontend source is maintained in the `frontend/` directory.

## 4. System Architecture

- **Frontend:** React + Vite user interface.
- **API layer:** FastAPI application in `backend/main.py`.
- **Safety layer:** Safety evaluation logic in `backend/safety_engine.py`.
- **Database layer:** SQLAlchemy configuration and database operations in `backend/database.py`. The current local configuration uses SQLite.
- **Live communication:** WebSocket handling in `backend/websocket_manager.py`.
- **Validation:** pytest test cases in `tests/`.

Typical flow: interaction content reaches the backend, the safety logic evaluates it, and the application can record or communicate monitoring information through its database and WebSocket components.

## 5. Invariants & Edge Conditions

The test suite covers safety scenarios including sensitive-information exposure, OTP/password disclosure, unauthorized promises or guarantees, negated guarantee wording, multiple violations, and normal/benign conversation examples. The exact invariant patterns and expected outcomes are defined in the source code and tests.

The implementation should be reviewed and expanded for ambiguous wording, paraphrases, multilingual content, speech-recognition errors, context-dependent permissions, and attempts to evade detection.

## 6. Benchmarks

The development test run reported for this project completed with **11 tests passed**. This is a functional test result, not a latency, throughput, or production-scale benchmark. No numerical performance claims are made here because repeatable latency and load-test measurements have not been supplied.

## 7. Trade-off & Scalability

The current rule-based approach is straightforward to inspect, test, and extend. It is suitable for deterministic checks but may miss novel paraphrases or context-dependent violations. More advanced classifiers, policy configuration, audit trails, authentication, rate limiting, and load testing can be added as future improvements. For deployment with multiple backend instances, shared persistent storage and a suitable shared messaging mechanism should be considered.

## 8. AI Assistance Audit Log

ChatGPT was used as an assistance tool to help prepare project documentation and organize the submission description. The project implementation, repository contents, test execution, and final submission details should be reviewed by the candidate. No claim is made that AI assistance independently verified the source code or test results.

---

## Candidate & Repository Details

- **Candidate name:** [Enter your full name]
- **College roll number:** [Enter your college roll number]
- **Problem statement:** Problem Statement 4 – AI Voice Agent Safety & Invariant Verification
- **Public GitHub repository URL:** [Paste your public GitHub repository URL]
- **Frozen Git commit SHA:** [Paste the final commit SHA (7–40 characters)]

Before submitting, replace every bracketed placeholder above and confirm that the GitHub repository is public or accessible to the reviewer.
