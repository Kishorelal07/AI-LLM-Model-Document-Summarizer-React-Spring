# OpenAI API Setup Guide

## How to Configure OpenAI API Key

### Option 1: Environment Variable (Recommended for Production)

**Windows (PowerShell):**
```powershell
$env:LLM_API_KEY="sk-your-api-key-here"
```

**Windows (Command Prompt):**
```cmd
set LLM_API_KEY=sk-your-api-key-here
```

**Linux/Mac:**
```bash
export LLM_API_KEY="sk-your-api-key-here"
```

### Option 2: application.properties (Quick for Testing)

Edit `backend/src/main/resources/application.properties` and replace:
```properties
llm.api.key=${LLM_API_KEY:}
```

With:
```properties
llm.api.key=sk-your-api-key-here
```

⚠️ **Warning:** Don't commit your API key to version control!

## Getting Your OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key (starts with `sk-`)
5. Use it in one of the methods above

## Restart the Application

After setting the API key, restart your Spring Boot application:
```bash
mvn spring-boot:run
```

## Verify It's Working

Once configured, you should see:
- ✅ No warning about "LLM API key not configured"
- ✅ Summaries generated using OpenAI GPT-3.5-turbo
- ✅ Better quality summaries compared to fallback

## Current Configuration

- **Model:** gpt-3.5-turbo (configurable in application.properties)
- **Max Chunk Size:** 3000 characters (for large documents)
- **API Endpoint:** https://api.openai.com/v1/chat/completions

