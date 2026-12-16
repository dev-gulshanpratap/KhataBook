# KhataBook — Digital Ledger & Transaction System

[![CI](https://github.com/dev-gulshanpratap/KhataBook/actions/workflows/ci.yml/badge.svg)](https://github.com/dev-gulshanpratap/KhataBook/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-059669?style=flat-square)](./LICENSE)
![Java](https://img.shields.io/badge/Java-17-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.2.0-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-18-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)

A full-stack digital ledger application for managing customer credit/debit accounts, transaction history, and financial summaries. Built with a **Java 17 + Spring Boot 3.2** REST backend and a **React 18 + Vite 5** frontend.

---

## UI Preview

![KhataBook Dashboard Preview](./docs/khatabook-preview.png)

---

## System Architecture

```mermaid
flowchart LR
    UI["React 18 + Vite Frontend (Port 5173)"] -->|"/api Proxy"| API["KhataController (Spring Boot 3.2 :8080)"]
    API --> SVC["KhataService (Business Logic & Balance Calc)"]
    SVC --> REPO["FileHandler Repository"]
    REPO --> STORE["khata_data/ (customers.txt, transactions.txt, counters.txt)"]
```

---

## Features

- **Customer Management**: Add, search, view, and delete customer accounts (`name`, `phone`, `address`).
- **Credit / Debit Transactions**: Record `CREDIT` and `DEBIT` entries with amounts and descriptions.
- **Per-Customer Ledger**: Inspect complete transaction timelines and net balances for individual customers.
- **Financial Summary Dashboard**: Aggregated metrics across customers and transactions via `/api/summary`.
- **Zero-Database Local Persistence**: Lightweight file-backed storage under `backend/khata_data/`.

---

## Tech Stack

| Component | Stack |
| :--- | :--- |
| **Backend** | Java 17, Spring Boot `3.2.0` (`spring-boot-starter-web`), Jackson, Maven |
| **Frontend** | React `^18.2.0`, Vite `^5.0.0`, CSS |
| **Storage** | File-based repository (`FileHandler.java`) |

---

## API Endpoints

Base URL: `http://localhost:8080/api` (proxied automatically from Vite on `http://localhost:5173/api`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/customers` | List all customers |
| `GET` | `/api/customers/{id}` | Get customer by ID |
| `GET` | `/api/customers/search?q=` | Search customers by query |
| `POST` | `/api/customers` | Create a new customer |
| `DELETE` | `/api/customers/{id}` | Delete customer & linked transactions |
| `GET` | `/api/customers/{id}/ledger` | Get full customer ledger |
| `GET` | `/api/transactions` | List all transactions |
| `POST` | `/api/transactions` | Record a `CREDIT` or `DEBIT` transaction |
| `GET` | `/api/summary` | Get overall ledger summary metrics |

---

## Getting Started

### Prerequisites
- **Java 17+** & **Maven**
- **Node.js 18+** & **npm**

### 1. Start the Spring Boot Backend
```bash
cd backend
mvn spring-boot:run
```
The API server starts on `http://localhost:8080`.

### 2. Start the React Frontend
```bash
cd frontend
npm install
npm run dev
```
The frontend starts on `http://localhost:5173` and proxies `/api` requests to `localhost:8080`.

---

## Running Automated Tests

`ash
cd backend
mvn -B test
`
Includes isolated @TempDir JUnit 5 service tests (KhataServiceTest) and Spring MockMvc REST controller tests (KhataControllerTest).

---

## License

Licensed under the [MIT License](./LICENSE).