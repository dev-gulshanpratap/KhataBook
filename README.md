# KhataBook — Digital Ledger & Transaction System

[![CI](https://github.com/dev-gulshanpratap/KhataBook/actions/workflows/ci.yml/badge.svg)](https://github.com/dev-gulshanpratap/KhataBook/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-059669?style=flat-square)](./LICENSE)
![Java](https://img.shields.io/badge/Java-17-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.2.0-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-18-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)

A full-stack digital ledger application for managing customer credit/debit accounts (`Udhaar` / `Jamah`), transaction history, payment reminders, exports, and financial summaries. Built with a **Java 17 + Spring Boot 3.2** REST backend and a **React 18 + Vite 5** frontend.

> **Branding note:** The UI brand name is centralized in [`frontend/src/config/brand.js`](./frontend/src/config/brand.js), making it easy to rebrand the application with a unique name.

---

## UI Preview

![KhataBook Dashboard Preview](./docs/khatabook-preview.png)

---

## System Architecture

```mermaid
flowchart LR
    UI["React 18 + Vite Frontend (:5173)"] -->|"/api Proxy"| API["KhataController + ApiExceptionHandler (:8080)"]
    API --> SVC["KhataService (Synchronized, BigDecimal Math)"]
    SVC --> REPO["FileHandler (UTF-8 Atomic Temp-Swap)"]
    REPO --> STORE["khata_data/ (RFC 4180 CSV + counters.txt)"]
```

---

## Key Features

- **Customer Management**: Add, edit, search (name, phone, address), filter (`Owes You`, `You Owe`, `Settled`), sort, and delete accounts with normalized duplicate-phone detection (`+91` / leading `0` safe).
- **Credit / Debit Ledger**: Record, edit, and delete `CREDIT` (`Udhaar`) and `DEBIT` (`Jamah`) entries with optional **payment modes** (`Cash`, `UPI`, `Bank`, `Card`, `Cheque`, `Other`), quick amount chips, and **per-entry running balance**.
- **One-Click Settlement & Reminders**: Settle a customer's net balance in one click, send polite pre-filled **WhatsApp payment reminders**, copy reminder text, or **print** formatted statements (`@media print`).
- **Financial Analytics Dashboard**: Monthly credit vs debit cash-flow chart, receivable/payable split bar, payment-mode breakdown, top pending balances, and live backend health status indicator.
- **CSV Exports & JSON Backup**: Export transactions, balance sheets, or individual customer ledgers as UTF-8 BOM Excel-ready CSVs (with formula-injection protection), or download a full JSON backup snapshot.
- **Hardened Local Persistence**: Thread-safe `synchronized` service layer, exact `BigDecimal` currency arithmetic, RFC 4180 CSV escaping, newline sanitization, UTF-8 atomic temp-file writes, and automatic counter recovery.
- **Responsive UI & Dark Mode**: Mobile slide-over drawer, keyboard-accessible forms (`Enter` submit, `Escape` close), toast notifications, in-app confirmation dialogs, and persistent light/dark mode.

---

## Tech Stack

| Component | Stack |
| :--- | :--- |
| **Backend** | Java 17, Spring Boot `3.2.0` (`spring-boot-starter-web`), Jackson, Maven |
| **Frontend** | React `^18.2.0`, Vite `^5.0.0`, Vanilla CSS (Zero extra runtime dependencies) |
| **Storage** | Atomic UTF-8 RFC 4180 flat-file repository (`FileHandler.java` + `CsvUtils.java`) |

---

## API Endpoints

Base URL: `http://localhost:8080/api` (proxied automatically from Vite on `http://localhost:5173/api`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check & record counts |
| `GET` | `/api/customers` | List all customers |
| `GET` | `/api/customers/{id}` | Get customer by ID (`404` if missing) |
| `GET` | `/api/customers/search?q=` | Search customers by name, phone, or address |
| `POST` | `/api/customers` | Create a new customer (`409` on duplicate phone) |
| `PUT` | `/api/customers/{id}` | Update customer details |
| `DELETE` | `/api/customers/{id}` | Delete customer & linked transactions |
| `GET` | `/api/customers/{id}/ledger` | Get full customer ledger with running balance |
| `GET` | `/api/transactions` | List/filter transactions (`customerId`, `type`, `paymentMode`, `q`) |
| `POST` | `/api/transactions` | Record a `CREDIT` or `DEBIT` transaction |
| `PUT` | `/api/transactions/{id}` | Update an existing transaction |
| `DELETE` | `/api/transactions/{id}` | Delete a single transaction |
| `GET` | `/api/summary` | Summary KPIs, balance sheet, monthly trend & payment modes |
| `GET` | `/api/export/transactions.csv` | Export filtered transactions as CSV |
| `GET` | `/api/export/summary.csv` | Export balance sheet as CSV |
| `GET` | `/api/export/customers/{id}/ledger.csv` | Export customer ledger statement as CSV |
| `GET` | `/api/backup` | Download full JSON backup snapshot |

---

## Configuration

In `backend/src/main/resources/application.properties`:

- `server.port=8080`
- `khata.data.dir=khata_data` (override via `--khata.data.dir=/path/to/data` for isolated testing)
- `khata.cors.origins=http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173`

> **Privacy Note:** Avoid committing real customer phone numbers or personal records inside `backend/khata_data/` on public repositories.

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

```bash
cd backend
mvn -B test
```

Includes isolated `@TempDir` JUnit 5 service tests (`KhataServiceTest`: validation, normalized duplicates, `BigDecimal` precision, CSV escaping & formula neutralization, legacy recovery, counter recovery, concurrency) and Spring MockMvc REST controller tests (`KhataControllerTest`).

---

## License

Licensed under the [MIT License](./LICENSE).
