from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from transformers import pipeline



embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)



db = FAISS.load_local(
    "data/vector_store",
    embeddings,
    allow_dangerous_deserialization=True
)



generator = pipeline(
    task="text2text-generation",
    model="google/flan-t5-base",
    max_new_tokens=256
)



def format_medical_answer(text: str) -> str:
    points = text.split(". ")
    formatted = "<ul>"
    for p in points:
        if p.strip():
            formatted += f"<li>{p.strip()}</li>"
    formatted += "</ul>"
    return formatted



def answer_question(question: str) -> str:
    
    docs = db.similarity_search(question, k=3)
    context = "\n".join([d.page_content for d in docs])

    
    prompt = f"""
You are a medical protocol assistant.
Answer strictly using the protocol below.
Use clear, clinical, step-by-step guidance.

Protocol:
{context}

Question:
{question}

Answer:
"""

    
    result = generator(prompt)[0]["generated_text"]

    
    return format_medical_answer(result)