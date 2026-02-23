from transformers import pipeline

def get_llm():
    """
    Returns a local text generation pipeline (NO API)
    """
    qa_pipeline = pipeline(
        "text2text-generation",
        model="google/flan-t5-base",
        max_length=256
    )

    def llm_call(prompt: str) -> str:
        result = qa_pipeline(prompt)
        return result[0]["generated_text"]

    return llm_call