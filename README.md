# AI Icon Finder Development Server

## Setup

1.  **Install Dependencies**:
    `npm install`

2.  **API Keys**:
    - Ensure `GEMINI_API_KEY` is set in your environment or `.env` file.
    - You can get a free key from [Google AI Studio](https://aistudio.google.com/app/apikey).

3.  **Run Development Server**:
    `npm run dev`

4.  **Open in Browser**:
    Visit `http://localhost:3000`.

## Architecture
- **Frontend**: React + Vite + Tailwind CSS + Framer Motion.
- **Backend**: Express (serving frontend + proxying if needed).
- **AI**: Gemini API (client-side for direct integration).
- **Icons**: Iconify API for SVG retrieval.
