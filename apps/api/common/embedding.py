import httpx

OLLAMA_API_URL = "http://127.0.0.1:11434"
OLLAMA_EMBEDDING_MODEL = "bge-m3:latest"

def embedding_document(texts: list[str]) -> list[list[float]]:
    """
    Get vector embeddings for a list of texts using Ollama API.
    
    Args:
        texts (list[str]): A list of input texts to be embedded.
    Returns:
        list[list[float]]: A list of vector embeddings corresponding to the input texts.

    Raises:
        httpx.HTTPError: If the API request fails or returns an error response.
    """
    if not texts:
        return []
    
    response = httpx.post(
        f"{OLLAMA_API_URL}/api/embed",
        json={
            "model": OLLAMA_EMBEDDING_MODEL,
            "input": texts,
        },
        timeout=30.0,
    )
    response.raise_for_status()
    data = response.json()
    return data["embeddings"]


def embedding_query(text: str) -> list[float]:
    """
    Get a vector embedding for a single query text using Ollama API.
    
    Args:
        text (str): The input query text to be embedded.
    Returns:
        list[float]: A vector embedding corresponding to the input query text.
    """
    if not text:
        return []
    
    response = httpx.post(
        f"{OLLAMA_API_URL}/api/embed",
        json={
            "model": OLLAMA_EMBEDDING_MODEL,
            "input": [text],
        },
        timeout=30.0,
    )
    response.raise_for_status()
    data = response.json()
    return data["embeddings"][0] if data["embeddings"] else []