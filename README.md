# ⚖️ Lexora – AI-Powered Legal Research Assistant

**Lexora** is an AI-powered legal research assistant designed to help legal associates research Indian Information Technology and data protection laws efficiently.

Built using Retrieval-Augmented Generation (RAG), CrewAI, and Google's Gemini API, Lexora retrieves relevant legal provisions, verifies supporting evidence, and generates structured answers with references to applicable Acts, Sections, and Rules.

Unlike a general-purpose AI chatbot, Lexora focuses on **evidence-backed legal research**, prioritizing accuracy, traceability, and transparency.

---
## 🔐 Demo Access

You can explore Lexora using the following demo accounts:

### 👤 Demo User Account

| Field | Credentials |
|---|---|
| Email | `om@example.com` |
| Password | `password123` |
| Role | User |

### 🛡️ Admin Account

| Field | Credentials |
|---|---|
| Email | `admin@lexora.com` |
| Password | `admin123` |
| Role | Administrator |


## 🚀 Key Features

- **AI-Powered Legal Research:** Ask natural-language questions about Indian IT and data protection laws.
- **Retrieval-Augmented Generation (RAG):** Retrieves relevant legal provisions from an indexed legal document collection using ChromaDB.
- **Multi-Agent AI Orchestration:** Uses CrewAI to coordinate specialized agents for research planning, evidence retrieval, verification, and answer generation.
- **Evidence Verification:** Evaluates retrieved legal evidence before generating the final response.
- **Legal Citations:** Provides references to relevant Acts, Sections, and Rules along with supporting legal extracts.
- **Evidence-Based Responses:** Avoids unsupported legal claims and communicates when sufficient evidence is unavailable.
- **Research History:** Organizes research conversations into matters and threads.
- **Pinned Legal Sections:** Save important legal provisions for quick reference.
- **Document Management:** Upload and manage legal PDF documents.
- **Authentication & Authorization:** Secure login and registration with role-based access for associates and administrators.
- **Admin Dashboard:** Separate administrative access and functionality.

---

## 🧠 AI Research Architecture

Lexora uses a multi-stage AI research pipeline powered by CrewAI.

### Research Workflow

1. **Research Planner:** Understands the user's question, identifies the research intent, and plans the retrieval process.
2. **Evidence Retrieval Agent:** Searches the ChromaDB vector database for relevant legal provisions using semantic similarity search.
3. **Evidence Verifier:** Evaluates retrieved evidence to ensure that the supporting legal provisions are relevant to the question.
4. **Answer Generator:** Produces a structured legal explanation based on verified evidence, including relevant citations and supporting extracts.

### Architecture Overview

```text
             User Question
                   |
                   v
            Research Planner
                   |
                   v
           Evidence Retrieval
                   |
                   v
           ChromaDB Vector DB
                   |
                   v
           Evidence Verifier
                   |
                   v
            Answer Generator
                   |
                   v
         Structured Legal Answer
          + Citations + Extracts
```

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, CSS |
| Routing | React Router |
| Backend | Node.js, Express.js |
| AI Server | Python, Flask |
| AI Orchestration | CrewAI |
| LLM | Google Gemini API |
| RAG Framework | LangChain |
| Vector Database | ChromaDB |
| Embeddings | HuggingFace Embeddings |
| Database | PostgreSQL |
| Authentication | JWT, Cookies |
| Document Processing | PDF document loaders |
| Containerization | Docker, Docker Compose |

---

## ⚖️ Supported Legal Documents

The current legal knowledge base focuses on Indian IT and data protection legislation.

1. **Information Technology Act, 2000**
2. **Digital Personal Data Protection Act, 2023**
3. **Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021**

The document ingestion pipeline processes legal PDFs, generates embeddings, and stores searchable document chunks in ChromaDB.

The knowledge base can be extended by adding and indexing additional legal documents.

---

## 📂 Project Structure

```text
Lexora/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   └── index.css
│   ├── package.json
│   └── Dockerfile
│
├── backend/
│   ├── middleware/
│   ├── config/
│   ├── server.js
│   ├── package.json
│   └── Dockerfile
│
├── ai-server/
│   ├── legal_documents/
│   ├── chroma_langchain_db/
│   ├── app.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── database/
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

*Local environment files, vector database data, private legal documents, and database backups are excluded from Git.*

---

## ⚙️ Environment Variables

Lexora uses environment variables to configure its application services.

Create the root `.env` file using the supplied template:

```powershell
Copy-Item .env.example .env
```

Configure the required values.

### Root / Docker Configuration

```env
# Gemini API
GEMINI_API_KEY=your_gemini_api_key

# Authentication
JWT_SECRET=your_jwt_secret
ADMIN_REGISTER_SECRET=your_admin_registration_secret

# PostgreSQL
DB_USER=postgres
DB_PASSWORD=your_database_password
DB_NAME=legal_research
```

Use the same PostgreSQL credentials consistently in your Docker Compose configuration.

### Frontend

```env
VITE_API_URL=http://localhost:5001
VITE_AI_SERVER_URL=http://localhost:5000
```

The Docker Compose frontend build configuration should use the appropriate build-time API URLs.

### Important

- Never commit actual API keys, database credentials, or JWT secrets.
- Keep `.env` files private.
- Use `.env.example` to document required configuration variables.
- Configure your own Gemini API key for AI-powered research.

---

## 🐳 Docker Setup

Lexora supports Docker-based execution using Docker Compose.

Docker allows the frontend, backend, AI server, and PostgreSQL database to run in separate containers.

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/macOS) or Docker Engine (Linux).
- Git.
- Google Gemini API key.

### 1. Clone the Repository

```bash
git clone https://github.com/OmNavale09/Lexora.git
cd Lexora
```

### 2. Configure Environment Variables

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS:**

```bash
cp .env.example .env
```

Open `.env` and configure the required secrets and database credentials.

### 3. Prepare the Legal Knowledge Base

The legal PDFs and ChromaDB data are maintained separately from the public Git repository.

Before using legal research functionality:

- Place the required legal PDF documents in `ai-server/legal_documents/`.
- Ensure the documents have been indexed into ChromaDB.
- Ensure the ChromaDB directory is available at `ai-server/chroma_langchain_db/`.

If you are starting with an empty knowledge base, use the application's document ingestion functionality to upload and index the required PDFs.

### 4. Build and Start Lexora

Run this command from the project root:

```bash
docker compose up --build
```

Docker Compose builds and starts the configured services:

- React frontend
- Node.js backend
- Flask AI server
- PostgreSQL database

### 5. Access the Application

Once the services are running, open:

```text
http://localhost:8080
```

The backend is available at:

```text
http://localhost:5001
```

The AI server is available at:

```text
http://localhost:5000
```

### 6. Useful Docker Commands

| Command | Description |
|---|---|
| `docker compose up --build` | Build and start all services |
| `docker compose up -d` | Start services in the background |
| `docker compose down` | Stop and remove containers |
| `docker compose logs -f` | View logs from all services |
| `docker compose ps` | Check running services |
| `docker compose restart` | Restart services |
| `docker compose build` | Rebuild application images |
| `docker compose down -v` | Stop services and remove named volumes |

**Warning:** `docker compose down -v` removes the PostgreSQL named volume and its stored data. Do not use it if you want to preserve your database.

### 7. Important Notes

- Docker Desktop or Docker Engine must be running.
- Configure your Gemini API key before starting the application.
- Ensure the required legal documents are available and indexed.
- PostgreSQL data is persisted through the configured Docker volume.
- ChromaDB and legal documents use the configured bind-mounted directories.
- Never expose API keys or database credentials in your public repository.

---

## 💻 Running Locally (Without Docker)

### Prerequisites

- Node.js and npm
- Python 3.12
- PostgreSQL
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/OmNavale09/Lexora.git
cd Lexora
```

### 2. Configure Environment Variables

Create the required `.env` files using the supplied environment templates.

Configure PostgreSQL, authentication secrets, API URLs, and the Gemini API key.

Ensure the PostgreSQL database exists and the required tables have been initialized.

### 3. Start PostgreSQL

Start your local PostgreSQL service and ensure the database connection settings match your backend configuration.

### 4. Start the Backend

```bash
cd backend
npm install
npm start
```

The backend runs on port `5001`.

### 5. Start the AI Server

```bash
cd ai-server

python -m venv venv
```

Activate the virtual environment.

**Windows:**

```powershell
venv\Scripts\activate
```

**Linux / macOS:**

```bash
source venv/bin/activate
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

Start Flask:

```bash
python app.py
```

The AI server runs on port `5000`.

### 6. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend URL displayed in the terminal, typically:

```text
http://localhost:5173
```

Ensure your backend CORS configuration allows the local Vite origin (`http://localhost:5173`) as well as the Docker frontend origin (`http://localhost:8080`).

---

## 🔐 Security

Lexora incorporates the following security mechanisms:

- JWT-based authentication.
- Role-based access control for administrators and associates.
- Environment-based secret management.
- Protected API routes.
- User-specific research matters and conversation history.
- Separation of application services through Docker containers.

---

## 🎯 Project Objective

The objective of Lexora is to make Indian legal research more accessible and efficient through AI-assisted document retrieval and evidence verification.

By combining multi-agent orchestration with Retrieval-Augmented Generation, Lexora aims to reduce the effort required to locate relevant legal provisions while maintaining transparency about the sources supporting each answer.

---

## 📸 Application Preview

### Login & Authentication

![Lexora Login](screenshots/login.png)

### Admin Dashboard

![Admin Dashboard](screenshots/admin-dashboard.png)

### AI-Powered Legal Research

![Legal Research](screenshots/research.png)

### Responsive Legal Research

![Responsive Research](screenshots/research-responsive.png)

### Document Library

![Document Library](screenshots/documents.png)

### Pinned Legal Sections

![Pinned Sections](screenshots/pinned-sections.png)

### Responsive Pinned Sections

![Responsive Pinned Sections](screenshots/pinned-sections-responsive.png)

### Legal Section Search

![Section Search](screenshots/sections-search.png)

### User Activity Logs

![User Logs](screenshots/user-logs.png)

---

## ⚠️ Disclaimer

Lexora is an AI-assisted legal research tool intended for informational and research purposes.

Its generated responses should be independently verified against the original legislation and applicable legal authorities.

It does not replace professional legal advice or the judgment of a qualified legal practitioner.

---

## 👨‍💻 Developer

**Om Suresh Navale**

Computer Engineering Student | Full-Stack & AI/LLM Developer

- GitHub: [OmNavale09](https://github.com/OmNavale09)
- LinkedIn: [Om Navale](https://www.linkedin.com/in/omnavale/)

---

**Built with ❤️ for smarter and evidence-backed legal research.**