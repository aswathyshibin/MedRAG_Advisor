import os
from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS


BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PDF_DIR = os.path.join(BASE_DIR, "data", "protocols")
VECTOR_DB_PATH = os.path.join(BASE_DIR, "data", "vector_store", "faiss_index")


def ingest_pdfs():
    documents = []

    print(" Loading medical protocol PDFs...")

    for file in os.listdir(PDF_DIR):
        if file.endswith(".pdf"):
            loader = PyPDFLoader(os.path.join(PDF_DIR, file))
            documents.extend(loader.load())

    print(f" Loaded {len(documents)} pages")

    
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=50
    )
    chunks = splitter.split_documents(documents)

    print(f" Split into {len(chunks)} chunks")

    
    embeddings = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2"
    )

   
    vector_db = FAISS.from_documents(chunks, embeddings)

    os.makedirs(os.path.dirname(VECTOR_DB_PATH), exist_ok=True)
    vector_db.save_local(VECTOR_DB_PATH)

    print(" FAISS vector database created successfully!")

if __name__ == "__main__":
    ingest_pdfs()
