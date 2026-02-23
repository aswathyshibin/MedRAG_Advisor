import os
from langchain_community.vectorstores import FAISS
from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from app.services.embedder import get_embeddings

DATA_DIR = "data/protocols"
VECTOR_DIR = "data/vector_store"

def build_vector_store():
    print(" Loading PDFs from:", os.path.abspath(DATA_DIR))

    documents = []

    for file in os.listdir(DATA_DIR):
        if file.endswith(".pdf"):
            loader = PyPDFLoader(os.path.join(DATA_DIR, file))
            documents.extend(loader.load())

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=50
    )

    docs = splitter.split_documents(documents)

    embeddings = get_embeddings()
    db = FAISS.from_documents(docs, embeddings)

    os.makedirs(VECTOR_DIR, exist_ok=True)
    db.save_local(VECTOR_DIR)

    print(" Vector store created successfully")

if __name__ == "__main__":
    build_vector_store()