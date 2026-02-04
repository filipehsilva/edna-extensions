# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Bitrix24 plugin that integrates with Edna.IO API to send WhatsApp message templates. The app registers as a Bitrix24 bizproc (business process) activity, allowing CRM workflows to trigger WhatsApp messages via Edna.IO. The project uses NextJS 16

## Development Commands

```bash
npm run dev      # Start development server (http://localhost:3000)
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run ESLint
```

## Architecture

### Request Flow

1. Bitrix24 CRM workflow triggers POST request to API endpoint with FormData
2. Route handler extracts auth parameters, workflow data, and message properties
3. Creates B24 client using singleton pattern and CRMService instance
4. Sends message to Edna API with retry logic (p-retry: 3 attempts, exponential backoff, no retry on 4xx)
5. Adds success/error comment to CRM timeline with WhatsApp branding
6. Returns 200 OK response

### Key Directories

- `src/app/api/edna/` - API endpoints for each message type (send-text, send-image, send-pdf, send-video, verify-chat-window)
- `src/app/api/onappinstall/` - Bitrix24 installation webhook
- `src/app/onappinstall/` - Installation page that registers 5 bizproc activities
- `src/lib/` - Service classes and utilities

### Core Services

- **BitrixCRMService** (`src/lib/bitrix-service.ts`): Wraps Bitrix24 CRM operations (timeline comments, file retrieval, bizproc events)
- **B24 Singleton** (`src/lib/b24.ts`): Manages single B24 client instance across requests
- **bitrix-auth.ts**: Extracts auth parameters from FormData and creates B24 client
- **edna-utils.ts**: Edna-specific utilities including phone number formatting (Portugal 351 country code)

### Types

- `src/types/edna.ts` - TypeScript interfaces for all Edna API payloads (CascadeMessagePayload, MessageContentType, ButtonsContent, etc.)

## Environment Variables

Required in `.env.local`:
```
NEXT_PUBLIC_APP_DOMAIN=https://your-domain.com
BITRIX24_CLIENT_ID=your_client_id
BITRIX24_CLIENT_SECRET=your_client_secret
```

## Message Types

| Endpoint | Description |
|----------|-------------|
| `/api/edna/send-text` | Text messages with optional keyboard buttons |
| `/api/edna/send-image` | Images from Bitrix24 drive |
| `/api/edna/send-pdf` | PDF documents from Bitrix24 drive |
| `/api/edna/send-video` | Video files from Bitrix24 drive |
| `/api/edna/verify-chat-window` | Checks if customer messaged in last 24h (for template cost optimization) |

## External APIs

- **Edna.IO**: `https://app.edna.io/api/cascade/schedule` (send messages), `/api/messages/history` (message history)
- **Bitrix24**: Uses `@bitrix24/b24jssdk` for CRM operations (crm.timeline.comment.add, disk.file.get, bizproc.event.send)

## UI Stack

- shadcn/ui components (New York style) in `src/components/ui/`
- Tailwind CSS v4 with CSS variables
- lucide-react for icons
