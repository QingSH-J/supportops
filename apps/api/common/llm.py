import os 
from openai import OpenAI

client = OpenAI(
    api_key=os.getenv("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com"
)

def generate_answer(system_prompt: str, user_prompt: str) -> str:
    """
    Generate an answer using the LLM based on the provided system and user prompts.
    For RAG use case, the system prompt should include the retrieved context and instructions for how to use it, while the user prompt should contain the actual question or query.

    Args:
        system_prompt (str): The system prompt that sets the context for the LLM.
        user_prompt (str): The user prompt containing the question or query.

    Returns:
        str: The generated answer from the LLM.
    """
    response = client.chat.completions.create(
        model="deepseek-v4-pro",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        stream=False,
        reasoning_effort="high",
        extra_body={"thinking": {"type": "enabled"}},
    )
    return response.choices[0].message.content.strip()