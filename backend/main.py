import time
import json
import asyncio
from fastapi import FastAPI, Depends, HTTPException, Request, Body
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.sql import func

from pydantic import BaseModel
from database import get_db, engine
from models import Base, APIEndpoint, APILog
from forge_utils import encrypt_key, decrypt_key, call_llm

app = FastAPI(title="Prompt Forge API")

# Schemas
class EndpointCreate(BaseModel):
    path: str
    model: str
    prompt_template: str
    api_key: str | None = None

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup event to create tables if they don't exist
@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

# Health Check & Root Route
@app.get("/")
async def root():
    return {
        "message": "Welcome to Prompt Forge API",
        "status": "online",
        "docs": "/docs",
        "endpoints": "/api/endpoints"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": time.time()}

# CRUD Endpoints for Dashboard
@app.get("/api/endpoints")
async def list_endpoints(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(APIEndpoint))
    endpoints = result.scalars().all()
    # We don't want to send back the encrypted key here, or at least mask it? 
    # Maybe only for creation.
    return endpoints

@app.post("/api/endpoints")
async def create_endpoint(
    data: EndpointCreate,
    db: AsyncSession = Depends(get_db)
):
    # Separate variables from data
    path = data.path
    model = data.model
    prompt_template = data.prompt_template
    api_key = data.api_key
    # Smart default API key selection based on provider
    if not api_key or api_key.strip() == "":
        import os
        if "groq" in model.lower():
            api_key = os.getenv("GROQ_API_KEY")
        elif "gemini" in model.lower():
            api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
        
        if not api_key:
             raise HTTPException(status_code=400, detail=f"No API Key provided and system key for provider '{model.split('/')[0]}' not set in .env")
    # Ensure path starts with /
    if not path.startswith("/"):
        path = "/" + path
    
    # Check if path already exists
    existing = await db.execute(select(APIEndpoint).where(APIEndpoint.path == path))
    if existing.scalar_one_or_none():
         raise HTTPException(status_code=400, detail="Path already exists")

    encrypted_key = encrypt_key(api_key)
    new_endpoint = APIEndpoint(
        path=path,
        model=model,
        encrypted_api_key=encrypted_key,
        prompt_template=prompt_template
    )
    db.add(new_endpoint)
    await db.commit()
    await db.refresh(new_endpoint)
    return new_endpoint

@app.delete("/api/endpoints/{endpoint_id}")
async def delete_endpoint(endpoint_id: int, db: AsyncSession = Depends(get_db)):
    # Find endpoint
    endpoint = await db.get(APIEndpoint, endpoint_id)
    if not endpoint:
        raise HTTPException(status_code=404, detail="Endpoint not found")
    
    # Delete related logs
    # Using execute with delete is more efficient for related logs
    # Or just let DB cascade if we defined it (we didn't, but let's do it manually for safety).
    await db.delete(endpoint)
    await db.commit()
    return {"message": "Endpoint deleted successfully"}

# Analytics View for Dashboard
@app.get("/api/analytics/summary")
async def get_summary_analytics(db: AsyncSession = Depends(get_db)):
    """
    Returns aggregated metrics for the dashboard.
    """
    # Total Calls, Cost, Latency, Tokens
    total_result = await db.execute(
        select(
            func.count(APILog.id).label("calls"),
            func.sum(APILog.estimated_cost).label("cost"),
            func.avg(APILog.latency_ms).label("latency"),
            func.sum(APILog.prompt_tokens + APILog.completion_tokens).label("tokens")
        )
    )
    total_row = total_result.one()
    total_calls = total_row.calls or 0
    total_cost = total_row.cost or 0.0
    avg_latency = total_row.latency or 0.0
    total_tokens = total_row.tokens or 0

    # Trend stats
    trend_result = await db.execute(
        select(
            func.date(APILog.timestamp).label("date"),
            func.count(APILog.id).label("calls"),
            func.sum(APILog.estimated_cost).label("cost")
        ).group_by("date").order_by("date")
    )
    trends = [{"date": str(row.date), "calls": row.calls, "cost": row.cost} for row in trend_result]

    # Metrics per endpoint
    # JOIN with APIEndpoint to get paths
    endpoint_stats_result = await db.execute(
        select(
            APIEndpoint.path,
            func.count(APILog.id).label("total_calls"),
            func.avg(APILog.latency_ms).label("avg_latency"),
            func.sum(APILog.estimated_cost).label("total_cost")
        ).join(APILog).group_by(APIEndpoint.path)
    )
    endpoint_stats = [
        {
            "path": row.path, 
            "calls": row.total_calls, 
            "latency": row.avg_latency, 
            "cost": row.total_cost
        } for row in endpoint_stats_result
    ]

    return {
        "total_calls": total_calls,
        "total_cost": total_cost,
        "avg_latency": avg_latency,
        "total_tokens": total_tokens,
        "trends": trends,
        "endpoint_stats": endpoint_stats
    }

@app.get("/api/logs")
async def get_recent_logs(limit: int = 50, db: AsyncSession = Depends(get_db)):
    """
    Returns recent API logs with endpoint path integration.
    """
    # Join with APIEndpoint to get the path for each log
    result = await db.execute(
        select(
            APILog.id,
            APILog.timestamp,
            APILog.latency_ms,
            APILog.estimated_cost,
            APILog.prompt_tokens,
            APILog.completion_tokens,
            APIEndpoint.path.label("endpoint_path")
        ).join(APIEndpoint).order_by(APILog.timestamp.desc()).limit(limit)
    )
    
    logs = [
        {
            "id": row.id,
            "timestamp": row.timestamp,
            "latency": row.latency_ms,
            "cost": row.estimated_cost,
            "tokens": row.prompt_tokens + row.completion_tokens,
            "path": row.endpoint_path
        } for row in result
    ]
    return logs


# The Dynamic Catch-All Router (MUST be defined LAST to not conflict with /api/* routes)
@app.post("/{path:path}")
async def handle_dynamic_request(
    path: str, 
    request: Request,
    db: AsyncSession = Depends(get_db),
    body: dict = Body(...)
):
    # Ensure path starts with /
    full_path = "/" + path
    
    # Look up the path in the database
    result = await db.execute(select(APIEndpoint).where(APIEndpoint.path == full_path))
    endpoint = result.scalar_one_or_none()
    
    if not endpoint:
        raise HTTPException(status_code=404, detail="API Endpoint not found")

    # Start timing
    start_time = time.time()
    
    try:
        # Decrypt API Key
        decrypted_api_key = decrypt_key(endpoint.encrypted_api_key)

        # Validate the body against prompt placeholders: templates use {variable} syntax
        # Replace variables in the prompt template
        prompt = endpoint.prompt_template
        try:
            # Check for missing variables
            import string
            placeholders = [tup[1] for tup in string.Formatter().parse(prompt) if tup[1] is not None]
            for p in placeholders:
                if p not in body:
                    raise HTTPException(status_code=400, detail=f"Missing required parameter in JSON body: '{p}'")
            
            # Format the prompt
            formatted_prompt = prompt.format(**body)
        except KeyError as e:
            raise HTTPException(status_code=400, detail=f"Variable replacement error in template: {str(e)}")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error parsing prompt/body: {str(e)}")

        # Call LLM
        llm_response = await call_llm(endpoint.model, decrypted_api_key, formatted_prompt)
        
        # Calculate latency
        latency_ms = (time.time() - start_time) * 1000
        
        # Log usage to database
        new_log = APILog(
            endpoint_id=endpoint.id,
            latency_ms=latency_ms,
            prompt_tokens=llm_response["prompt_tokens"],
            completion_tokens=llm_response["completion_tokens"],
            estimated_cost=llm_response["estimated_cost"]
        )
        db.add(new_log)
        await db.commit()
        
        # Return response to client
        return {
            "result": llm_response["content"],
            "usage": {
                "prompt_tokens": llm_response["prompt_tokens"],
                "completion_tokens": llm_response["completion_tokens"],
                "cost": llm_response["estimated_cost"],
                "latency_ms": latency_ms
            }
        }
    except Exception as e:
        import traceback
        error_msg = f"ERROR: {str(e)}\n{traceback.format_exc()}"
        print(error_msg)
        with open("error_log.txt", "a") as f:
            f.write(error_msg + "\n")
        raise HTTPException(status_code=500, detail=f"AI model invocation error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
