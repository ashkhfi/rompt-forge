import os
import json
import base64
import asyncio
import inspect
from cryptography.fernet import Fernet
from litellm import acompletion, completion_cost
from google import genai
from dotenv import load_dotenv

load_dotenv()

# PRICING TABLE (Price per 1 Million Tokens) - Updated from Groq Docs
GROQ_PRICING = {
    "llama-3.1-8b-instant": {"prompt": 0.05, "completion": 0.08},
    "llama-3.3-70b-versatile": {"prompt": 0.59, "completion": 0.79},
    "openai/gpt-oss-120b": {"prompt": 0.15, "completion": 0.60},
    "openai/gpt-oss-20b": {"prompt": 0.075, "completion": 0.30},
}

def calculate_precision_cost(model: str, p_tk: int, c_tk: int):
    """Calculates precision cost based on Groq official rates."""
    # Handle Gemini defaults
    if "gemini" in model.lower():
        return 0.0 # Gemini is often Free/Tier-based in dev
        
    model_name = model.split("/")[-1].lower()
    for m, rates in GROQ_PRICING.items():
        if m.lower() in model.lower() or model_name in m.lower():
            return ((p_tk / 1_000_000) * rates["prompt"]) + ((c_tk / 1_000_000) * rates["completion"])
            
    # Fallback if not in custom table
    try:
        from litellm import completion_cost
        return completion_cost(model=model, prompt_tokens=p_tk, completion_tokens=c_tk)
    except:
        return 0.0

# Fernet encryption setup
ENCRYPTION_KEY = os.getenv("ENCRYPTION_KEY")
if not ENCRYPTION_KEY:
    ENCRYPTION_KEY = Fernet.generate_key().decode()
    print(f"WARNING: ENCRYPTION_KEY not set. Using generated key: {ENCRYPTION_KEY}")

cipher_suite = Fernet(ENCRYPTION_KEY.encode())

def encrypt_key(api_key: str) -> str:
    return cipher_suite.encrypt(api_key.encode()).decode()

def decrypt_key(encrypted_key: str) -> str:
    return cipher_suite.decrypt(encrypted_key.encode()).decode()

async def call_llm(model: str, api_key: str, prompt: str):
    """
    Asynchronously calls LLM. 
    Uses official Google SDK (google-genai) for Gemini models.
    Uses LiteLLM for all other providers.
    """
    print(f"--- DEBUG: SYSTEM V2.1 STABLE LOADED (PORT 8001) ---")
    print(f"DEBUG: call_llm called for model: {model}")
    try:
        if "gemini" in model.lower():
            # Use new official Google SDK (google-genai)
            client = genai.Client(api_key=api_key)
            
            # Extract just the name (e.g., 'gemini-1.5-flash')
            clean_name = model.split("/")[-1]
            if clean_name == "gemini-1.5-flash-latest":
                clean_name = "gemini-1.5-flash"
            
            # Stability Fix for 2026: Use sync client in thread to avoid potential aio hangs
            def run_sync_gen():
                return client.models.generate_content(
                    model=clean_name,
                    contents=prompt
                )
            
            response = await asyncio.to_thread(run_sync_gen)
            
            # GenAI response has usage_metadata
            p_tk = response.usage_metadata.prompt_token_count if hasattr(response, "usage_metadata") and response.usage_metadata else len(prompt) // 3
            c_tk = response.usage_metadata.candidates_token_count if hasattr(response, "usage_metadata") and response.usage_metadata else len(response.text) // 3
            
            return {
                "content": response.text,
                "prompt_tokens": p_tk,
                "completion_tokens": c_tk,
                "estimated_cost": calculate_precision_cost(model, p_tk, c_tk),
                "model": model,
            }
        else:
            # Fallback to LiteLLM for OpenAI/Claude/Groq/etc.
            # Using the most stable pattern for Windows: Sync call wrapped in to_thread
            from litellm import completion # Local import to ensure the sync version is used
            
            def run_sync_llm():
                return completion(
                    model=model,
                    messages=[{"role": "user", "content": prompt}],
                    api_key=api_key,
                )
            
            try:
                # This guarantees a stable await regardless of LiteLLM version
                response = await asyncio.to_thread(run_sync_llm)
                
                prompt_tokens = response.get("usage", {}).get("prompt_tokens", 0)
                completion_tokens = response.get("usage", {}).get("completion_tokens", 0)
                cost = 0.0
                try:
                    cost = completion_cost(completion_response=response)
                except: pass
                
                return {
                    "content": response.choices[0].message.content,
                    "prompt_tokens": prompt_tokens,
                    "completion_tokens": completion_tokens,
                    "estimated_cost": calculate_precision_cost(model, prompt_tokens, completion_tokens),
                    "model": model,
                }
            except Exception as e:
                print(f"LiteLLM Fatal Error: {str(e)}")
                raise e
    except Exception as e:
        print(f"LLM Call Error: {str(e)}")
        raise e
