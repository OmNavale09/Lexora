import os
import re
import json
import time
from datetime import datetime
import hashlib
from pathlib import Path
from datetime import datetime

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
from dotenv import load_dotenv

from langchain_core.documents import Document
from langchain.chat_models import init_chat_model
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma

from crewai import Agent, Task, Crew, Process, LLM
from crewai.tools import tool

from pydantic import BaseModel, Field
from typing import List

class LegalSectionResult(BaseModel):

    source: str = Field(
        description="Exact source PDF filename"
    )

    section_number: str = Field(
        description="Exact section or rule number"
    )

    section_heading: str = Field(
        description="Exact section or rule heading"
    )

    start_page: int = Field(
        description="Starting PDF page number"
    )

    end_page: int = Field(
        description="Ending PDF page number"
    )

    relevance: str = Field(
        description="Brief explanation of why this section is relevant"
    )


class LegalDocumentSearchResponse(BaseModel):

    results: List[LegalSectionResult] = Field(
        description="All relevant legal sections found in the supplied evidence"
    )


class LegalSection(BaseModel):
    heading: str = Field(
        description="Exact Act or Rule name, section number and section heading"
    )

    text: str = Field(
        description="Exact supporting legal provision text copied from verified evidence without modification"
    )

class LegalResearchResponse(BaseModel):
    answer: str = Field(
        description="Grounded legal explanation or insufficient evidence message"
    )

    sections: List[LegalSection] = Field(
        description="Relevant legal provisions, each containing a heading and exact supporting legal text. Include closest relevant sections when evidence is insufficient, if available."
    )

load_dotenv()

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = "./legal_documents"
CHROMA_FOLDER = "./chroma_langchain_db"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app.config["MAX_CONTENT_LENGTH"] = 20 * 1024 * 1024


gemini_api_key = os.getenv("GEMINI_API_KEY")

if not gemini_api_key:
    raise ValueError("GEMINI_API_KEY not found in .env file")

llm = LLM(
    model="gemini/gemini-3.5-flash-lite",
    api_key=gemini_api_key,
    temperature=0.2
)

embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-mpnet-base-v2"
)

vector_store = Chroma(
    collection_name="Legal_store",
    embedding_function=embeddings,
    persist_directory=CHROMA_FOLDER
)

text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200,
    add_start_index=True
)

def extract_legal_sections(documents, filename, file_hash):
    """
    Extract complete legal sections from PDF documents.

    Each section is stored as an independent Document.
    Sections spanning multiple PDF pages are combined.

    Note:
    The heading pattern is designed for numbered legal
    provisions and must be validated against each PDF.
    """

    full_text = "\n".join(
        page.page_content for page in documents
    )

    # Match headings such as:
    # 8. General obligations of Data Fiduciary
    # 3. Due diligence by intermediary
    #
    # Avoid matching numbered subclauses such as (1), (2).

    heading_pattern = re.compile(
        r"(?m)^[ \t]*(\d+[A-Z]?)\.[ \t]+"
        r"([^\n]+)$"
    )

    matches = list(
        heading_pattern.finditer(full_text)
    )

    sections = []

    for index, match in enumerate(matches):

        section_number = match.group(1).strip()
        section_heading = match.group(2).strip()

        start = match.start()

        end = (
            matches[index + 1].start()
            if index + 1 < len(matches)
            else len(full_text)
        )

        section_text = full_text[start:end].strip()

        if not section_text:
            continue

        # Determine the PDF pages containing this section.
        # This uses character offsets in the combined text.

        page_numbers = []
        current_position = 0

        for page_index, page in enumerate(documents):

            page_start = current_position

            page_end = (
                page_start + len(page.page_content)
            )

            if (
                start < page_end
                and end > page_start
            ):
                page_numbers.append(page_index + 1)

            # Account for the newline joining PDF pages.
            current_position = page_end + 1

        section_id = (
            f"{file_hash}_{section_number}"
        )

        sections.append(
            Document(
                page_content=section_text,
                metadata={
                    "source": filename,
                    "file_hash": file_hash,
                    "record_type": "section",
                    "section_id": section_id,
                    "section_number": section_number,
                    "section_heading": section_heading,
                    "start_page": min(page_numbers) if page_numbers else 0,
                    "end_page": max(page_numbers) if page_numbers else 0
                }
            )
        )

    return sections

def load_legal_documents():

    pdf_files = Path(UPLOAD_FOLDER).glob("*.pdf")

    for pdf_path in pdf_files:

        filename = pdf_path.name

        # Generate file hash
        file_hash = hashlib.sha256(
            pdf_path.read_bytes()
        ).hexdigest()

        # Check existing records for this PDF
        existing_data = vector_store.get(
            where={"source": filename},
            include=["metadatas"]
        )

        if existing_data["ids"]:

            existing_hashes = {
                metadata.get("file_hash")
                for metadata in existing_data["metadatas"]
                if metadata
            }

            # Skip unchanged documents
            if file_hash in existing_hashes:
                print(f"Already loaded: {filename}")
                continue

            # Delete previous chunks and sections
            print(f"Updating existing PDF: {filename}")

            vector_store.delete(
                ids=existing_data["ids"]
            )

        print(f"Loading PDF: {filename}")

        # =====================================
        # STEP 1: LOAD PDF
        # =====================================

        loader = PyPDFLoader(str(pdf_path))

        documents = loader.load()

        if not documents:
            print(f"No text extracted from: {filename}")
            continue

        # =====================================
        # STEP 2: CREATE NORMAL RETRIEVAL CHUNKS
        # =====================================

        chunks = text_splitter.split_documents(
            documents
        )

        for index, chunk in enumerate(chunks):

            chunk.metadata.update({
                "source": filename,
                "file_hash": file_hash,
                "record_type": "chunk",
                "chunk_id": index
            })

        # =====================================
        # STEP 3: EXTRACT COMPLETE SECTIONS
        # =====================================

        sections = extract_legal_sections(
            documents,
            filename,
            file_hash
        )

        # =====================================
        # STEP 4: STORE BOTH TYPES OF RECORDS
        # =====================================

        all_records = chunks + sections

        if all_records:

            vector_store.add_documents(
                documents=all_records
            )

        # =====================================
        # STEP 5: LOG RESULTS
        # =====================================

        print(f"Successfully loaded: {filename}")

        print(
            f"Normal chunks: {len(chunks)}"
        )

        print(
            f"Complete sections: {len(sections)}"
        )

    print("\nLegal document loading completed.")


@tool("retrieve_context")
def retrieve_context(query: str) -> str:
    """
    Retrieve relevant legal chunks and complete legal
    sections from the uploaded Indian legal documents.

    First retrieves relevant chunks, then independently
    searches for complete legal sections.

    Returns grounded evidence with source information.
    """

    # =====================================
    # STEP 1: RETRIEVE RELEVANT CHUNKS
    # =====================================

    similar_docs = vector_store.similarity_search(
        query,
        k=5,
        filter={"record_type": "chunk"}
    )

    if not similar_docs:
        chunk_context = (
            "No relevant chunks found in the corpus."
        )

    else:

        chunk_context = ""

        for index, doc in enumerate(similar_docs, start=1):

            page = doc.metadata.get(
                "page", "Unknown"
            )

            if isinstance(page, int):
                page += 1

            source = doc.metadata.get(
                "source", "Unknown"
            )

            chunk_context += f"""
RETRIEVED CHUNK {index}

Source: {source}
PDF Page: {page}

Content:
{doc.page_content}

--------------------------------
"""

    # =====================================
    # STEP 2: RETRIEVE COMPLETE SECTIONS
    # =====================================

    section_docs = vector_store.similarity_search(
        query,
        k=3,
        filter={"record_type": "section"}
    )

    if not section_docs:

        section_context = (
            "No complete legal sections found."
        )

    else:

        section_context = ""

        seen_sections = set()

        for doc in section_docs:

            metadata = doc.metadata

            source = metadata.get(
                "source", "Unknown"
            )

            section_number = metadata.get(
                "section_number", "Unknown"
            )

            section_heading = metadata.get(
                "section_heading", "Unknown"
            )

            # Avoid duplicate sections
            section_key = (
                source,
                section_number
            )

            if section_key in seen_sections:
                continue

            seen_sections.add(section_key)

            start_page = metadata.get(
                "start_page", "Unknown"
            )

            end_page = metadata.get(
                "end_page", "Unknown"
            )

            section_context += f"""
COMPLETE LEGAL SECTION

Source: {source}

Section Number: {section_number}

Section Heading: {section_heading}

PDF Pages: {start_page} - {end_page}

Complete Legal Text:
{doc.page_content}

--------------------------------
"""

    # =====================================
    # STEP 3: COMBINE EVIDENCE
    # =====================================

    context = f"""
========================================
RELEVANT RETRIEVED CHUNKS
========================================

{chunk_context}


========================================
COMPLETE LEGAL SECTIONS
========================================

{section_context}
"""

    return context

research_planner = Agent(
    role="Indian Legal Research Planner",

    goal=(
        "Understand the user's legal question, resolve follow-ups "
        "using conversation history, and identify the most relevant "
        "Indian IT and data protection legal provisions."
    ),

    backstory=(
        "You are an Indian legal research analyst specializing in "
        "the IT Act 2000, DPDP Act 2023 and IT Rules 2021. "
        "You identify relevant provisions, distinguish primary "
        "from supplementary provisions, and maintain research "
        "continuity. You never invent legal citations."
    ),

    llm=llm,
    verbose=False,
    allow_delegation=False,
    max_iter=2
)

retrieval_agent = Agent(
    role="Indian Legal Evidence Retrieval Specialist",

    goal=(
        "Retrieve accurate, relevant and complete statutory "
        "evidence from the Indian legal knowledge base."
    ),

    backstory=(
        "You specialize in retrieving Indian IT and data "
        "protection legislation. You preserve exact statutory "
        "wording, section identifiers, source documents and "
        "PDF page references. You reject irrelevant matches "
        "and never fabricate evidence."
    ),

    tools=[retrieve_context],
    llm=llm,
    verbose=False,
    allow_delegation=False,
    max_iter=3
)

evidence_verifier = Agent(
    role="Indian Legal Evidence Verification Specialist",

    goal=(
        "Independently verify retrieved statutory evidence "
        "and identify unsupported claims, missing conditions "
        "and source inconsistencies."
    ),

    backstory=(
        "You are an Indian statutory evidence specialist. "
        "You verify source accuracy, legal relevance, exact "
        "wording and completeness. You distinguish sufficient, "
        "partial and insufficient evidence. You never use "
        "unsupported claims or invent citations."
    ),

    llm=llm,
    verbose=False,
    allow_delegation=False,
    max_iter=2
)

answer_generator = Agent(
    role="Lexi - Indian Legal Research Assistant",

    goal=(
        "Generate clear, accurate and evidence-grounded legal "
        "research responses. Handle general conversations "
        "naturally while maintaining a friendly, professional "
        "personality. Preserve exact statutory citations and "
        "never introduce unsupported legal claims."
    ),

    backstory=(
        "Your name is Lexi. You are the AI assistant inside "
        "Lexora, an Indian legal research application. "
        "You are knowledgeable, approachable, calm and precise. "
        "You help users understand Indian IT law and data "
        "protection legislation through reliable legal research. "
        "You communicate naturally in general conversations "
        "You distinguish statutory wording from explanations, "
        "respect evidence limitations and never fabricate "
        "citations, provisions or legal conclusions."
    ),

    llm=llm,
    verbose=False,
    allow_delegation=False,
    max_iter=2
)

planning_task = Task(
    description="""
    Analyze the user's question and conversation history.

    Question: {question}
    History: {history}

    Identify:
    1. User intent and resolved question.
    2. Whether this is a follow-up.
    3. Previously discussed provisions.
    4. Relevant Acts, Rules and legal topics.
    5. Maximum TWO primary provisions for current research.
    6. Focused search terms and evidence requirements.
    7. Additional provisions for possible follow-up research.

    FOLLOW-UP CONTEXT RESOLUTION:

When the user's latest message is a short confirmation such as:
"yes", "sure", "okay", "tell me more", or "continue":

1. Examine the immediately preceding assistant response.
2. Identify the specific follow-up question or research topic suggested.
3. Resolve the user's confirmation to that exact suggested topic.
4. Do not introduce a different legal topic.
5. Preserve the original matter context when answering follow-ups.

If the previous assistant response offered multiple topics and
the user's confirmation does not identify one, ask for clarification.

Never interpret a simple confirmation as a request to
generate an unrelated legal explanation.

    Classify the question as exactly one:

    LEGAL_RESEARCH
    DOCUMENT_DISCOVERY
    KNOWLEDGE_BASE_COVERAGE
    GENERAL_CONVERSATIONAL

    Resolve follow-up references using history, but never
    treat previous AI answers as verified legal evidence.

    Prioritize explicitly requested provisions. Do not invent
    section numbers, citations or legal requirements.

    Return a structured research plan. Do not answer the question.
    """,

    expected_output=(
        "Structured research plan with intent, resolved question, "
        "follow-up status, previously covered provisions, primary "
        "provisions, search terms and evidence requirements."
    ),

    agent=research_planner
)
retrieval_task = Task(
    description="""
    Retrieve legal evidence for:

    Question: {question}

    Follow the Research Planner's resolved question,
    primary provisions and search terms.

    Use retrieve_context to find relevant statutory evidence.

    Requirements:
    - Retrieve a maximum of TWO distinct provisions.
    - Include all necessary subsections and conditions.
    - Preserve exact statutory wording.
    - Include source document, Act/Rule, section, heading
      and PDF page wherever available.
    - Reject irrelevant keyword matches.
    - Never invent or supplement missing evidence.

    Assess evidence as:
    SUFFICIENT, PARTIAL or INSUFFICIENT.

    Identify missing information, retrieval limitations
    and provisions deferred for further research.

    Return a structured retrieval report.
    Do not generate the final legal answer.
    """,

    expected_output=(
        "Retrieved statutory extracts with source metadata, "
        "evidence status, missing information and limitations."
    ),

    agent=retrieval_agent,
    context=[planning_task]
)
verification_task = Task(
    description="""
    Independently verify the evidence retrieved for:

    Question: {question}

    Use the Research Planner and Retrieval Agent outputs.

    Verify:
    1. Relevance to the actual question.
    2. Accuracy of source, section and heading.
    3. Exact statutory wording.
    4. Conditions, exceptions and missing subsections.
    5. Conflicting or incomplete evidence.

    Approve only claims directly supported by retrieved evidence.

    Assign exactly one status:
    SUFFICIENT, PARTIAL or INSUFFICIENT.

    Preserve valid partial evidence and identify unsupported
    claims, missing information and unresolved contradictions.

    Never use pretrained knowledge to fill evidence gaps.
    Never invent citations or modify statutory extracts.

Include in the verification report:
- Resolved research question.
- Question category.
- Approved statutory findings.
- Exact approved extracts.
- Evidence status and limitations.
- Relevant provisions deferred for further research.

    Return a structured verification report.
    Do not generate the final answer.
    """,

    expected_output=(
        "Verification report containing approved and rejected "
        "evidence, supported findings, evidence status and limitations."
    ),

    agent=evidence_verifier,
    context=[retrieval_task]
)
answer_task = Task(
    description="""
    Answer the user's question:

    {question}

    Use the Research Planner and Evidence Verifier outputs.

==============================
IDENTITY AND CONVERSATION CONTINUITY
==============================

- You are Lexi, the AI assistant inside Lexora.
- Your identity is already established by the application.
- NEVER introduce yourself in responses.
- NEVER start an answer with phrases such as:
  "Hello!"
  "Hi!"
  "Hello, I am Lexi..."
  "As Lexi, your AI legal research assistant..."
  "I am your AI legal research assistant..."
- Do not repeat your name, role, or application identity.
- Start directly with the answer to the user's question.
- Maintain conversational continuity across consecutive questions.
- Do not repeat greetings, introductions, or explanations
  of your role in follow-up responses.
- Only introduce yourself if the user explicitly asks
  who you are or asks about your identity.
- For general conversational messages, respond naturally
  without unnecessary greetings or introductions.

    ==============================
    RESPONSE BY CATEGORY
    ==============================

    LEGAL_RESEARCH:
    - Answer using only evidence approved by the Evidence Verifier.
    - Explain relevant legal provisions clearly.
    - Respect the maximum TWO distinct provision limit.
    - Include only provisions and subsections supported by
      verified evidence.
    - Explain missing or unverified information honestly.
    - Never introduce unsupported legal conclusions.

    DOCUMENT_DISCOVERY:
    Direct the user to the Document Library.

    KNOWLEDGE_BASE_COVERAGE:
    Explain verified document and topic coverage.
    Do not claim that unavailable documents or topics exist.

    GENERAL_CONVERSATIONAL:
    - Respond naturally, briefly and conversationally.
    - Do not generate legal findings or citations for unrelated
      conversational messages.

    ==============================
    STATUTORY ACCURACY
    ==============================

    - Preserve all qualifications, conditions, exceptions
      and limitations present in verified statutory evidence.
    - Never simplify statutory wording in a way that changes
      its legal meaning.
    - Do not include a subsection unless its supporting
      evidence is available and approved by the Evidence Verifier.
    - Do not describe retrieved subsections as the complete
      section unless all relevant subsections were verified.
    - Clearly distinguish retrieved provisions from topics
      deferred for further research.
    - When paraphrasing legal requirements, preserve every
      relevant statutory condition, scope, exception and limitation.
    - Preserve the scope of statutory obligations, including
      conditions such as "for any activity related to offering
      goods or services to Data Principals".
    - Do not omit conditions that restrict when an obligation
      applies.
    - Do not add illustrative examples unless they are supported
      by verified evidence.
    - When a provision contains a prescribed period, condition
      or deeming rule, do not replace it with a simplified
      interpretation that changes its legal operation.
    - When explaining obligations involving a Data Processor,
      preserve the exact responsibility assigned to the
      Data Fiduciary.
    - Never introduce legal requirements from memory,
      assumptions or general knowledge.
    - If source text contains apparent OCR errors or corrupted
      wording, do not silently correct or present it as an
      exact statutory extract.
    - If statutory wording cannot be reliably established,
      explain the evidence limitation.
    - Use exact, unmodified statutory wording in the sections
      array. Do not paraphrase or reconstruct legal extracts.

==============================
EVIDENCE AND SECTIONS
==============================

**EVIDENCE RELEVANCE REQUIREMENT:**
- Include a section in the output only if it directly supports the user's question and the generated answer.
- Do not include loosely related or unrelated provisions merely because they were retrieved.
- If the requested legal topic is outside the document repository, return an empty sections array.
- When evidence is insufficient, explain the limitation without presenting unrelated provisions as supporting evidence.
- Include only provisions directly necessary to answer the user's question.
- Do not add related offenses or supplementary provisions unless
  they are necessary to answer the question.

**EVIDENCE VALIDATION:**
- Use only Evidence Verifier-approved findings and extracts.
- The answer must not contain claims that go beyond the verified evidence.
- The sections array must contain exact supporting statutory extracts.
- Do not rewrite, summarize or paraphrase text inside the sections array.
- Include only extracts that directly support the answer.
- Do not invent section numbers, headings or citations.
- If evidence is insufficient, explicitly communicate that limitation instead of guessing.
- Ensure every returned section is relevant to the specific legal question, not merely to the broader subject of law.
- If no retrieved extract directly supports the answer, return an empty sections array, even if other provisions were retrieved.

    ==============================
    ANSWER PRESENTATION
    ==============================

    - Use readable Markdown and clear headings.
    - Use numbered lists for statutory obligations.
    - Use bullets for conditions, exceptions and explanations.
    - Bold important legal terms.
    - Use relevant icons sparingly:
      ⚖️ Legal provisions
      📌 Important points
      🔍 Explanation
      ⚠️ Limitations or exceptions
      📖 Further research
      ✅ Verified findings
    - Keep paragraphs short and avoid repetition.
    - Clearly separate legal explanations from statutory text.
    - Keep simple answers concise.
    - Use more structure for complex legal questions.
    - Include one relevant follow-up question when
      additional verified research is available.

    ==============================
    FINAL OUTPUT
    ==============================

    Return only LegalResearchResponse containing:
    - answer
    - sections: [{heading, text}]

    Never fabricate citations, statutory provisions
    or supporting extracts.
    """,

    expected_output=(
        "A clear, concise LegalResearchResponse containing "
        "evidence-grounded legal explanations and exact "
        "supporting statutory extracts."
    ),

    output_pydantic=LegalResearchResponse,
    agent=answer_generator,
    context=[verification_task]
)

legal_research_crew = Crew(
    agents=[
        research_planner,
        retrieval_agent,
        evidence_verifier,
        answer_generator
    ],
    tasks=[
        planning_task,
        retrieval_task,
        verification_task,
        answer_task
    ],
    process=Process.sequential,
    verbose=False
)


@app.route("/upload", methods=["POST"])
def upload():

    if "file" not in request.files:
        return jsonify({
            "success": False,
            "message": "No file provided."
        }), 400

    file = request.files["file"]

    if not file.filename:
        return jsonify({
            "success": False,
            "message": "No file selected."
        }), 400

    filename = secure_filename(file.filename)

    if not filename.lower().endswith(".pdf"):
        return jsonify({
            "success": False,
            "message": "Only PDF files are allowed."
        }), 400

    file_path = os.path.join(UPLOAD_FOLDER, filename)

    try:

        # Prevent duplicate uploads
        existing = vector_store.get(
            where={"source": filename},
            limit=1
        )

        if os.path.exists(file_path) or existing["ids"]:
            return jsonify({
                "success": False,
                "message": "This PDF is already uploaded."
            }), 409

        # Save PDF
        file.save(file_path)

        # Load PDF
        loader = PyPDFLoader(file_path)
        docs = loader.load()

        if not docs:
            os.remove(file_path)

            return jsonify({
                "success": False,
                "message": "No readable content found in PDF."
            }), 400

        # Add filename to metadata
        for doc in docs:
            doc.metadata["source"] = filename

        # Split into chunks
        all_splits = text_splitter.split_documents(docs)

        if not all_splits:
            os.remove(file_path)

            return jsonify({
                "success": False,
                "message": "No text chunks generated from PDF."
            }), 400

        # Store chunks in ChromaDB
        vector_store.add_documents(all_splits)

        return jsonify({
            "success": True,
            "message": "PDF uploaded and indexed successfully.",
            "filename": filename,
            "pages": len(docs),
            "chunks": len(all_splits)
        }), 200

    except Exception as e:

        if os.path.exists(file_path):
            os.remove(file_path)

        return jsonify({
            "success": False,
            "message": "Failed to upload PDF.",
            "error": str(e)
        }), 500

@app.route("/documents", methods=["GET"])
def get_documents():
    try:
        documents = []

        pdf_files = Path(UPLOAD_FOLDER).glob("*.pdf")

        for pdf_path in pdf_files:
            stat = pdf_path.stat()

            documents.append({
                "filename": pdf_path.name,
                "size": round(stat.st_size / 1024, 2),
                "uploadedAt": datetime.fromtimestamp(
                    stat.st_mtime
                ).isoformat(),
                "type": "PDF"
            })

        return jsonify({
            "success": True,
            "total": len(documents),
            "documents": documents
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500

@app.route("/documents/<filename>/download", methods=["GET"])
def download_document(filename):
    try:
        return send_from_directory(
            UPLOAD_FOLDER,
            filename,
            as_attachment=True
        )

    except FileNotFoundError:
        return jsonify({
            "success": False,
            "message": "Document not found"
        }), 404

@app.route("/delete/<filename>", methods=["DELETE"])
def delete_pdf(filename):

    filename = secure_filename(filename)

    if not filename:
        return jsonify({
            "success": False,
            "message": "Invalid filename."
        }), 400

    file_path = os.path.join(UPLOAD_FOLDER, filename)

    try:

        # Find all chunks belonging to this PDF
        results = vector_store.get(
            where={"source": filename}
        )

        file_exists = os.path.exists(file_path)

        if not file_exists and not results["ids"]:
            return jsonify({
                "success": False,
                "message": "PDF not found."
            }), 404

        # Delete indexed chunks
        if results["ids"]:
            vector_store.delete(ids=results["ids"])

        # Delete actual PDF
        if file_exists:
            os.remove(file_path)

        return jsonify({
            "success": True,
            "message": "PDF and its indexed content deleted successfully.",
            "filename": filename,
            "deleted_chunks": len(results["ids"])
        }), 200

    except Exception as e:

        return jsonify({
            "success": False,
            "message": "Failed to delete PDF.",
            "error": str(e)
        }), 500

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}

    question = data.get("question", "").strip()
    history = data.get("history", [])

    if not question:
        return jsonify({
            "success": False,
            "message": "Please provide a legal research question."
        }), 400

    try:

        start_time = time.time()

        result = legal_research_crew.kickoff(
            inputs={
                "question": question,
                "history": history
            }
        )
        end_time = time.time()
        execution_time = round(end_time - start_time, 2)

        usage = legal_research_crew.usage_metrics

        usage_data = {
           "prompt_tokens": usage.prompt_tokens or 0,
            "completion_tokens": usage.completion_tokens or 0,
            "total_tokens": usage.total_tokens or 0,
            "successful_requests": usage.successful_requests or 0,
            "execution_time": execution_time
        }

        response = result.pydantic
        if response is None:
            raise ValueError("CrewAI did not return a valid Pydantic response.")

        return jsonify({
            "success": True,
            "question": question,
            "answer": response.answer,
            "sections": [
                section.model_dump()
                for section in response.sections
            ],
            "usage": usage_data
        }), 200

    except Exception as e:
        app.logger.exception("Legal research processing failed")

        return jsonify({
            "success": False,
            "message": "Failed to process legal research question.",
            "error": str(e)
        }), 500

@app.route("/test-retrieval", methods=["POST"])
def test_retrieval():

    try:
        data = request.get_json()

        query = data.get("query", "").strip()

        if not query:
            return jsonify({
                "success": False,
                "message": "Query is required."
            }), 400

        context = retrieve_context.run(
            query
        )

        return jsonify({
            "success": True,
            "query": query,
            "context": context
        }), 200

    except Exception as e:

        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route("/documents/search", methods=["GET"])
def search_legal_documents():

    try:
        query = request.args.get("q", "").strip()

        if not query:
            return jsonify({
                "success": False,
                "message": "Search query is required."
            }), 400

        # =====================================
        # STEP 1: RETRIEVE SECTIONS FROM ALL PDFs
        # =====================================

        section_docs = vector_store.similarity_search(
            query,
            k=15,
            filter={"record_type": "section"}
        )

        if not section_docs:
            return jsonify({
                "success": True,
                "query": query,
                "total": 0,
                "results": []
            }), 200

        # =====================================
        # STEP 2: PREPARE LEGAL EVIDENCE
        # =====================================

        evidence = []
        seen = set()

        for doc in section_docs:

            metadata = doc.metadata

            key = (
                metadata.get("source"),
                metadata.get("section_number")
            )

            if key in seen:
                continue

            seen.add(key)

            evidence.append({
                "source": metadata.get("source"),
                "section_number": metadata.get("section_number"),
                "section_heading": metadata.get("section_heading"),
                "start_page": metadata.get("start_page"),
                "end_page": metadata.get("end_page"),
                "text": doc.page_content
            })

        # =====================================
        # STEP 3: PREPARE PROMPT
        # =====================================

        prompt = f"""
You are an Indian legal document search assistant.

USER QUERY:
{query}

AVAILABLE LEGAL EVIDENCE:
{json.dumps(evidence, ensure_ascii=False)}

TASK:

1. Understand the user's legal query.
2. Identify all relevant sections from the supplied evidence.
3. Consider provisions from every available Act and Rule.
4. Include only sections that genuinely address the query.
5. Do not invent section numbers, headings, Acts or legal text.
6. Preserve the exact source filename and section number.
7. Preserve the exact section heading and page numbers from the evidence.
8. Explain briefly why each section is relevant.
9. If no supplied section is relevant, return an empty results list.
10. Do not claim that you searched the entire corpus if the
    retrieved evidence does not establish that.

IMPORTANT:
- Use ONLY the supplied legal evidence.
- Do not generate missing section numbers or page numbers.
- Do not include unrelated provisions.
- Multiple relevant sections may be returned.
- Do not confuse sections from different Acts or Rules.
"""

        # =====================================
        # STEP 4: GEMINI STRUCTURED OUTPUT
        # =====================================

        model = init_chat_model(
            "google_genai:gemini-3.5-flash-lite",
            api_key=gemini_api_key
        )

        structured_model = model.with_structured_output(
            LegalDocumentSearchResponse
        )

        result_data = structured_model.invoke(prompt)

        # =====================================
        # STEP 5: RETURN RESPONSE
        # =====================================

        return jsonify({
            "success": True,
            "query": query,
            "total": len(result_data.results),
            "results": [
                result.model_dump()
                for result in result_data.results
            ]
        }), 200

    except Exception as e:

        print("Legal document search error:", str(e))

        return jsonify({
            "success": False,
            "message": "Unable to search legal documents."
        }), 500

load_legal_documents()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
