# Mila Adaptive Journey — implementation notes

The original prototype was a rule-based React journey. Its steps and branch rules lived in JSON, and a deterministic resolver routed an overwhelmed reflection to a short reset exercise while other moods proceeded to goal setting. That prototype did not call an AI model.

The current version adds an optional Node/Express recommendation service. It sends a user's selected mood and reflection, plus the current step and configured destination IDs, to the backend. The backend uses the official OpenAI Node SDK and Responses API with a strict JSON schema. It validates the returned destination against actual configured transitions and limits the reason to a short string. The model cannot change journey configuration or create UI. The service does not receive a name, account identifier, or other profile information.

The integration requires a valid `OPENAI_API_KEY` in the server's local `.env` file and a working API/model configuration for a live AI recommendation. Without that key, or if the request times out, fails, or produces invalid output, the browser follows the original deterministic resolver. The AI integration is therefore optional; installing the software and passing mocked tests does not establish that a live API request has succeeded.

The model is used only to recommend a configured coaching step. The interface does not present it as a therapist, and the request instructions prohibit diagnosis and medical claims. Automated tests mock responses and exercise validation, failures, and deterministic routing without requiring a key.
