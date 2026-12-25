# ⚖️ Lexora – AI-Powered Legal Research Assistant

**Lexora** is an AI-powered legal research assistant designed to help legal associates research Indian Information Technology and data protection laws efficiently.

Built using Retrieval-Augmented Generation (RAG), CrewAI, and Google's Gemini API, Lexora retrieves relevant legal provisions, verifies supporting evidence, and generates structured answers with references to the applicable Acts, Sections, and Rules.

Unlike a general-purpose AI chatbot, Lexora focuses on **evidence-backed legal research**, prioritizing accuracy, traceability, and transparency.

---

## 🚀 Key Features

- **AI-Powered Legal Research:** Ask natural-language questions about Indian IT and data protection laws.
- **Retrieval-Augmented Generation (RAG):** Retrieves relevant legal provisions from an indexed legal document collection using ChromaDB.
- **Multi-Agent AI Orchestration:** Uses CrewAI to coordinate specialized agents for research planning, evidence retrieval, verification, and answer generation.
- **Evidence Verification:** Checks retrieved legal evidence before generating the final response.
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
| Deployment | Docker, Docker Compose |

---

## ⚖️ Supported Legal Documents

The current legal knowledge base focuses on Indian IT and data protection legislation.

1. **Information Technology Act, 2000**
2. **Digital Personal Data Protection Act, 2023**
3. **Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021**

The document ingestion pipeline processes legal PDFs, generates embeddings, and stores searchable document chunks in ChromaDB.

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
│   └── .env.example
│
├── backend/
│   ├── middleware/
│   ├── config/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── ai-server/
│   ├── legal_documents/
│   ├── app.py
│   ├── requirements.txt
│   └── .env.example
│
├── docker-compose.yml
├── .gitignore
└── README.md
```


---

## ⚙️ Environment Variables

Create `.env` files in the respective application directories.

### Backend

```env
PORT=5001
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_jwt_secret
AI_SERVER_URL=http://localhost:5000
```

### AI Server

```env
GEMINI_API_KEY=your_gemini_api_key
```

### Frontend

```env
VITE_API_URL=http://localhost:5001
```

**Important:** Never commit actual API keys, database credentials, or JWT secrets to GitHub.

---
## 🐳 Docker Setup & Deployment

Lexora supports Docker-based deployment using Docker Compose, allowing developers to build and run the application services in containers.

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

Create your environment configuration file:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**Linux / macOS:**
```bash
cp .env.example .env
```

Add the required configuration values, including your Gemini API key and database credentials.

### 3. Build and Start Lexora

Run the following command from the project root:

```bash
docker compose up --build
```

Docker Compose builds and starts the configured application services, including:

- React frontend
- Node.js backend
- Flask AI server
- PostgreSQL database

### 4. Access the Application

Once all services are running, open the application in your browser:

```text
http://localhost:8080
```

*The URL and port depend on your Docker Compose configuration.*

### 5. Useful Docker Commands

| Command | Description |
|---|---|
| `docker compose up --build` | Build and start all services |
| `docker compose up -d` | Start services in the background |
| `docker compose down` | Stop and remove containers |
| `docker compose logs -f` | View logs from all services |
| `docker compose ps` | Check running services |
| `docker compose restart` | Restart services |
| `docker compose build` | Rebuild application images |


### 7. Important Notes

- Configure your own Gemini API key before starting the application.
- Ensure the required legal PDF documents are available and indexed before performing legal research.
- Never commit `.env` files or expose API keys and database credentials.
- Ensure Docker Desktop or Docker Engine is running before executing Docker commands.

## 💻 Running Locally

### Prerequisites

- Node.js and npm
- Python 3.10+
- PostgreSQL
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/OmNavale09/Lexora.git
cd Lexora
```

### 2. Configure Environment Variables

Create the required `.env` files using the environment variable templates provided in each service.

### 3. Start the Backend

```bash
cd backend
npm install
npm start
```

### 4. Start the AI Server

```bash
cd ai-server

python -m venv venv
```

Activate the virtual environment:

**Windows:**
```bash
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

### 5. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the frontend URL displayed in your terminal.

*Ensure PostgreSQL is running, the database is configured, and the required legal documents have been indexed before starting research.*

---

## 🔐 Security

- JWT-based authentication.
- Role-based access control for administrators and associates.
- Environment-based secret management.
- Protected API routes.
- User-specific research matters and conversation history.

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

## ⚠️ Disclaimer

Lexora is an AI-assisted legal research tool intended for informational and research purposes.

Its generated responses should be independently verified against the original legislation and applicable legal authorities. It does not replace professional legal advice or the judgment of a qualified legal practitioner.

---

## 👨‍💻 Developer

**Om Suresh Navale**

Computer Engineering Student | Full-Stack & AI/LLM Developer

- GitHub: [OmNavale09](https://github.com/OmNavale09)
- LinkedIn: [Om Navale](https://www.linkedin.com/in/omnavale/)

---

**Built with ❤️ for smarter and evidence-backed legal research.**
