Versions (December 2026)
- Current: Spring AI 2.1 (2.1.1), which needs Spring Boot 4.2 and Java 17+. Spring AI 2.0 is for Boot 4.0/4.1; the 1.x line (1.1) is for Boot 3.
- My Spring lessons use Spring Boot 3.5. A lesson that shows Spring AI code says once, in one sentence, that it uses Spring AI 2.1 on Spring Boot 4.2. Do not explain the Boot upgrade.
- Import the BOM `org.springframework.ai:spring-ai-bom`; provider starters are named `spring-ai-starter-model-openai`, `-anthropic`, `-ollama` and so on. Properties: `spring.ai.openai.api-key`, `spring.ai.openai.chat.model`, `spring.ai.openai.chat.temperature` (no `.options.` part any more).
- Model names, prices, context sizes and benchmark scores change monthly. Never state one as a fact. Write "a small fast model" / "a large model", use a placeholder such as `${CHAT_MODEL}`, and mark every number in a cost calculation as an invented example.
- API keys come from the environment, never from code or git.

Spring AI basics
- Spring Boot auto-configures a `ChatClient.Builder` (package `org.springframework.ai.chat.client`); inject it and call `build()`.
- `chatClient.prompt().system("…").user("…").call().content()` returns a String. `.call().chatResponse().getMetadata().getUsage()` has the token counts.
- Models are not deterministic. In PREDICT_OUTPUT questions never ask what a model answers: use plain Java code whose output is certain, or a stubbed model.
- To compile samples: a scratch Maven project with parent `spring-boot-starter-parent` 4.2.1, the BOM 2.1.1 and Java 21. Never call a real model and never ask for a key.
