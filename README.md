# UniversalCV

UniversalCV is a Windows desktop workspace for adapting your resume and drafting a cover letter for each job application. It uses Ollama on the same computer for all model inference.

## Open the app

On the development PC, open `dist\UniversalCV-win32-x64\UniversalCV.exe` once the Windows build has been created. Keep the executable alongside the other files in that directory.

For a source checkout, use Node.js 22.13 or newer and run the following from the repository:

```powershell
npm.cmd ci
npm.cmd start
```

To create the Windows app folder from source, run `npm.cmd run package:win`. Run `npm.cmd test` for the workflow checks.

## Local model

Install [Ollama for Windows](https://ollama.com/download/windows) if it is missing. UniversalCV can start a standard Windows Ollama installation when its local server is offline. In **Settings**, check the connection and select **Download Qwen3 8B**, or run `ollama pull qwen3:8b`. The model download is about 5.2 GB. You can select any supported model installed in the local Ollama library.

Qwen3 runs in thinking mode with either Medium or High reasoning selected. Ollama models that offer graded reasoning, such as `gpt-oss:20b`, use the exact setting. GPT‑6.3 Astra is available via [OpenAI’s hosted API](https://developers.openai.com/api/docs/models/gpt-6.3-astra) and is unavailable as a downloadable local model.

## Prepare an application

1. Add a **Base resume** by selecting a PDF, DOCX, TXT, or Markdown file, or paste the text. Scanned PDFs require text that can be copied into the app.
2. Import a public job URL or paste the posting text. Review imported text before generating. Postings that require a login or render their content entirely in JavaScript may need the paste workflow.
3. Select **Generate application drafts**. Open the **Resume** and **Cover letter** tabs to review or edit the drafts. The agent checks candidate claims against your base resume. When a resume rewrite introduces unsupported details, UniversalCV uses the original entries and prioritizes relevant bullets.
4. Use **Revision chat** to request targeted changes to one or both drafts. You can include up to two public reference URLs in a request. Review the suggested text and choose **Apply revision** to update the drafts.
5. Set your output folder and preferred format in **Settings**. The default is `Documents\UniversalCV` with automatic Word export after generation and accepted revisions. Use **Export** to save manual edits. Each export creates a separate folder with both documents.

The **Applications** view lists your work in progress and previous drafts. Generating a new version creates a separate entry for that version. The workspace, settings, base resume, and revision messages are stored locally in `%APPDATA%\UniversalCV\workspace.json` by default. Public page imports use direct HTTP requests from the app. Resume text, revision prompts, and draft content are sent only to the Ollama server on the PC.
