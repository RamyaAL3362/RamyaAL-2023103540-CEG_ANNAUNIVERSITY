# SUBMISSION

## Candidate & Repository Details

- **Problem Number & Title:** Problem Statement 4 – AI Voice Agent Safety & Invariant Verification
- **Candidate Name:** Ramya A L
- **Institution & Roll Identifier:** Anna University – 2023103540
- **GitHub Repository Link:** https://github.com/RamyaAL3362/RamyaAL-2023103540-CEG_ANNAUNIVERSITY.git
- **Target Commit Hash:** d66979219278cdfcc2e9652e229258d4bb6460ee

## 1. Problem Definition

AI voice agents may generate unsafe or policy-violating responses during conversations, including confidential-information disclosure and unauthorized commitments.

The objective is to develop a framework that continuously monitors AI voice-agent interactions and verifies them against defined safety invariants. The challenge describes a target operating scale of 100,000 daily calls.

## 2. Solution Approach

The solution uses a Python FastAPI backend to process AI agent transcript messages.

1. Incoming messages are received through the analysis API.
2. The Safety Engine evaluates messages against configured safety rules.
3. Detected violations are classified and assigned severity levels.
4. Analysis results are stored using SQLAlchemy and SQLite.
5. WebSocket communication broadcasts monitoring results.
6. A React dashboard displays monitoring information.

The current implementation uses rule-based safety checks. Its modular design allows additional invariants and test cases to be introduced.

### Sample Demonstration

**Input:** "I guarantee that your loan will be approved."

**Detected Result:** Unsafe message.

**Violation:** UNAUTHORIZED_PROMISE

**Severity:** MEDIUM

This demonstrates how the Safety Engine identifies an unauthorized commitment and classifies its severity.

## 3. User Interface Design

The frontend is developed using React and Vite.

The monitoring dashboard provides:

- Live monitoring interface.
- Safe and unsafe message status.
- Violation information and severity.
- Demo message analysis.
- Access to previously stored monitoring records.

The frontend communicates with the FastAPI backend and receives real-time updates through WebSockets.

## 4. System Architecture & Technical Approach

- **Frontend:** React and Vite for the monitoring interface.
- **API Layer:** FastAPI for request processing and application endpoints.
- **Safety Layer:** `backend/safety_engine.py` for rule-based violation detection.
- **Database Layer:** SQLAlchemy with SQLite for storing analysis records.
- **Communication Layer:** `backend/websocket_manager.py` for real-time updates.
- **Testing Layer:** pytest tests for safety rules, invariants, and WebSocket behavior.

The modular architecture separates transcript processing, safety evaluation, persistence, and monitoring communication.

## 5. Invariants, Concurrency & Edge Conditions

The implementation focuses on the following safety invariants:

- AI agent messages must be evaluated against configured safety rules.
- Detected violations must receive the expected severity classification.
- Analysis results must be stored in the database.
- Benign messages should not be incorrectly flagged by configured rules.
- Monitoring results should be communicated through WebSocket connections.

The test suite covers sensitive-information exposure, password and OTP disclosure, unauthorized promises, negated guarantee wording, multiple violations, and benign messages.

Potential edge cases for further validation include ambiguous wording, paraphrases, multilingual messages, speech-recognition errors, and context-dependent permissions.

WebSocket communication supports live updates. Production deployment with multiple backend instances would require shared messaging and appropriate concurrency controls.

## 6. Empirical Benchmarks & Performance Metrics

The reported development test run completed with **11 tests passed**.

This result demonstrates functional test execution, not production performance.

No verified latency, throughput, concurrent-user, or 100,000-call benchmark is currently claimed. Performance testing under a defined workload remains future work.

## 7. Trade-Off Analysis & Scalability Limits

The rule-based approach is transparent, deterministic, and straightforward to test. However, it may miss novel paraphrases and context-dependent violations.

SQLite is suitable for the current prototype but may become a bottleneck under high concurrent workloads.

At 10× scale, potential improvements include:

- Migrating to PostgreSQL or another scalable database.
- Introducing asynchronous message queues.
- Scaling backend instances horizontally.
- Using distributed messaging for WebSocket updates.
- Adding rate limiting, monitoring, and load testing.

These changes would help address throughput, persistence, and communication bottlenecks.

## 8. AI Assistance Audit Log

ChatGPT was used to assist with project documentation, debugging discussions, and organizing technical explanations.

One documentation issue identified during development was that a generic Docker execution instruction could be mistaken for a complete application deployment. Reviewing the project configuration showed that the Docker setup runs the backend separately from the React frontend. The documentation was corrected to state this limitation rather than claim complete end-to-end Docker execution.

All implementation details, repository contents, and test results must be verified against the submitted source code. AI assistance was not treated as independent verification of correctness or performance.
