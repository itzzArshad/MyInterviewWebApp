Testing and evaluation
- Three layers: ordinary unit tests with a stubbed `ChatModel` (fast, no key), a fixed set of example questions scored on every change, and monitoring in production. Exact text comparison does not work for model answers.
- `new RelevancyEvaluator(ChatClient.builder(judgeModel)).evaluate(new EvaluationRequest(question, documents, answer)).isPass()`; `EvaluationRequest` is in `org.springframework.ai.evaluation`, the evaluators in `org.springframework.ai.chat.evaluation`. `FactCheckingEvaluator.builder(chatClientBuilder).build()` checks an answer against documents. A model as judge can be wrong too, so compare it with human ratings.

Security
- Use the OWASP Top 10 for LLM Applications 2025: LLM01 Prompt Injection, LLM02 Sensitive Information Disclosure, LLM03 Supply Chain, LLM04 Data and Model Poisoning, LLM05 Improper Output Handling, LLM06 Excessive Agency, LLM07 System Prompt Leakage, LLM08 Vector and Embedding Weaknesses, LLM09 Misinformation, LLM10 Unbounded Consumption. Do not claim it is the newest list for ever.
- Direct injection comes from the user; indirect injection hides in a web page, a document or a tool result. No prompt fully prevents it: limit the damage with least privilege, checks in code, approval for dangerous actions, and by treating model output as untrusted (escape HTML, never run it as SQL or code).
- A system prompt is not a secret and not an access control.

Guardrails and privacy
- `SafeGuardAdvisor.builder().sensitiveWords(List.of("…")).failureResponse("…").build()` is only a case-insensitive word search over the whole prompt, history and system text included: a first step, not real protection. Providers offer moderation models for harmful content.
- Send only the personal data that is needed, mask the rest, and check the provider's contract for storage, training use and region. Rules such as GDPR still apply. Say "check with your legal team" instead of giving legal advice.

Cost and reliability
- Input and output tokens are billed separately; output usually costs more. Levers: a smaller model for easy work, shorter prompts and history, a limit on output tokens, provider prompt caching for a repeated beginning of the prompt, a response cache, batch processing for work that can wait.
- A semantic cache compares meaning with embeddings and can return a wrong answer for a similar question. Never share cached personal answers between users.
- Retries: the OpenAI and Anthropic integrations use the provider SDK's own retries (`spring.ai.openai.max-retries`, 3 by default). `spring.ai.retry.*` applies to others such as Ollama, Mistral AI and DeepSeek. Set `spring.ai.openai.timeout`. Adding Resilience4j retries on top multiplies the attempts.
- Retry only errors that pass by themselves (429, 5xx, timeouts), never a 400 or 401. Fallbacks: another model or provider, a simpler answer, a person. Do not hold a database transaction or connection open during a model call.

Observability
- Spring AI records Micrometer observations: `spring.ai.chat.client`, `spring.ai.advisor`, `gen_ai.client.operation` (the model call), `spring.ai.tool`, `db.vector.client.operation`, and the token counter `gen_ai.client.token.usage` (tag `gen_ai.token.type`: input, output, total). In Prometheus the counter is `gen_ai_client_token_usage_total`; do not add `total` to input and output, or tokens count twice.
- Prompts and answers are not recorded by default, because they can hold personal data; the switches are `spring.ai.chat.client.observations.log-prompt` and `log-completion`.

AI coding assistants
- Keep it independent of any product: name no best tool and quote no productivity numbers. What matters: small tasks with context and tests, read every line before it is merged, check that suggested dependencies really exist, keep secrets and customer code out of tools that are not approved, and be able to explain all of it in an interview. The developer is responsible for the code.
