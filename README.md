# 🚀 Prompt Forge

**Prompt Forge** is a production-ready system for dynamic AI module orchestration. It allows developers to create, deploy, and monitor neural infrastructure modules through a professional dashboard.

## 🌟 Key Features
- **Dynamic Routing**: Instant HTTP endpoint provisioning for AI models.
- **Multi-Model Support**: Integrated with Groq LPU (Llama 3.3/3.1) and Google Gemini (1.5 Pro/Flash).
- **Professional Analytics**: Real-time telemetry, token flow monitoring, and cost tracking.
- **Audit Logs**: Enterprise-grade mission-critical transmission records.

## 🏗️ Architecture
- **Backend**: FastAPI with LiteLLM and SQLAlchemy.
- **Frontend**: React (Vite) with Vanilla CSS and Recharts.
- **Database**: SQLite (`prompt_forge.db`).
- **Provisioning**: Local execution via Python venv (No Docker required).

## 🚀 Quick Start
1.  **Configure Environment**: Add your `GROQ_API_KEY` and `GOOGLE_API_KEY` to `backend/.env`.
2.  **Run System**: Execute `.\run.bat` or `.\run_local.ps1` from the root directory.
3.  **Access Dashboard**: Open `http://localhost:5173` in your browser.

## 📄 Documentation
- **[Panduan Operasional Sistem](docs/PANDUAN_SISTEM.md)**
- **[Log Pemecahan Masalah](problem_solving_log.md)**

---
*Developed with focus on speed, efficiency, and professional aesthetics.*
