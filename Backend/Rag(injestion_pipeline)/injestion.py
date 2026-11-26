import os
from dotenv import load_dotenv
from supabase import create_client, Client
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings

from Backend.config import config
from Backend.logging_config import logger

load_dotenv()

SUPABASE_URL = config.SUPABASE_URL
SUPABASE_KEY = config.SUPABASE_SERVICE_ROLE_KEY

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

logger.info("Loading Hugging Face Embedding Model", extra={"model": config.EMBEDDING_MODEL_NAME})
embeddings_model = HuggingFaceEmbeddings(
    model_name=config.EMBEDDING_MODEL_NAME
)

text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=500,
    chunk_overlap=50,
    length_function=len
)

COMPLIANCE_DOCS = [
    {
        "file_path": "../compliance_books/Technical Compliance & Error Remediation Manual.pdf",
        "book_title": "Technical Infrastructure & Error Remediation Manual",
        "category": "technical",
        "citation_source": "Technical Manual v1.0"
    },
    {
        "file_path": "../compliance_books/Billing Subscriptions & Financial Disputes Manual.pdf",
        "book_title": "Billing, Subscriptions & Financial Disputes Manual",
        "category": "billing",
        "citation_source": "Billing Manual v1.0"
    },
    {
        "file_path": "../compliance_books/Corporate Policy Governance & SLA Protocols Manual.pdf",
        "book_title": "Corporate Policy, Governance & SLA Protocols Manual",
        "category": "policy",
        "citation_source": "Policy Manual v1.0"
    }
]

def ingest_compliance_books():
    logger.info("Starting RAG Ingestion Pipeline")

    for doc_info in COMPLIANCE_DOCS:
        file_path = doc_info["file_path"]
        book_title = doc_info["book_title"]
        category = doc_info["category"]
        citation_source = doc_info["citation_source"]

        logger.info("Processing Book", extra={"book_title": book_title, "category": category})

        if not os.path.exists(file_path):
            logger.error("File not found", extra={"path": file_path})
            continue

        try:
            loader = PyPDFLoader(file_path)
            raw_pages = loader.load()

            chunks = text_splitter.split_documents(raw_pages)
            logger.info("Total Chunks created", extra={"count": len(chunks)})

            for i, chunk in enumerate(chunks):
                chunk_text = chunk.page_content

                vector_embedding = embeddings_model.embed_query(chunk_text)

                response = supabase.table("knowledge_chunks").insert({
                    "book_title": book_title,
                    "category": category,
                    "chunk_content": chunk_text,
                    "citation_source": citation_source,
                    "embedding": vector_embedding
                }).execute()

                logger.debug("Inserted chunk", extra={"index": i+1, "total": len(chunks)})

            logger.info("Successfully completed ingestion", extra={"book_title": book_title})

        except Exception as e:
            logger.error("Error while processing book", extra={"book_title": book_title, "error": str(e)})

    logger.info("All Compliance PDFs ingested successfully")

if __name__ == "__main__":
    ingest_compliance_books()