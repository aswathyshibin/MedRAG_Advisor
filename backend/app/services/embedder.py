from langchain_huggingface import HuggingFaceEmbeddings

def get_embeddings():
    """
    Returns a local embedding model (NO API, NO INTERNET after download)
    """
    return HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2"
    )