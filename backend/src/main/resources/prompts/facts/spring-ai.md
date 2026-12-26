ChatClient
- User text with parameters: `.user(u -> u.text("Summarise {text}").param("text", value))`. Defaults for every call go on the builder: `defaultSystem`, `defaultTools`, `defaultAdvisors`.
- `ChatClient` is the fluent high-level API; `ChatModel` is the low-level model interface underneath.

Structured output
- `.call().entity(Ticket.class)` or `.entity(new ParameterizedTypeReference<List<Ticket>>() {})`: Spring AI adds a JSON schema made from the type to the prompt and parses the reply. The model is asked, not forced, so parsing can fail.
- `.entity(Ticket.class, spec -> spec.validateSchema())` checks the reply against the schema and asks again with the error, up to 3 repeats (4 model calls). `spec.useProviderStructuredOutput()` uses the provider's own schema enforcement where it exists.
- A valid shape is not a true value: business checks are still needed. `.entity` does not work with `.stream()`.

Streaming
- `.stream().content()` returns `Flux<String>`; from Spring MVC return it with `produces = MediaType.TEXT_EVENT_STREAM_VALUE`. Streaming lowers the time to the first token, not the total time.

Tool calling
- `@Tool(description = "…")` on a method and `@ToolParam(description = "…", required = false)` on a parameter (package `org.springframework.ai.tool.annotation`); pass the object with `.tools(new OrderTools())`.
- The model only asks for a call by name with JSON arguments. My application runs the method and sends the result back, until the model answers with text.
- Since 2.0 that loop is `ToolCallingAdvisor`, which `ChatClient` adds by itself. Calling `ChatModel` directly does not run tools any more.
- Since 2.1: `@Tool(requiresConfirmation = true)` pauses before the call so a person can allow or deny it; `ToolCallDecisions.awaitingDecision(response)` lists what is waiting. Limits per turn: `spring.ai.tools.limits.max-total-tool-calls` (150 by default) and `max-calls-per-tool-default` (40).
- Tool arguments come from a model, so treat them as untrusted input. Take the user's id from the login, never from an argument.

Advisors
- Advisors wrap a call like servlet filters. Implement `CallAdvisor` (`adviseCall(ChatClientRequest, CallAdvisorChain)`, continue with `chain.nextCall(request)`, plus `getName()` and `getOrder()`), and `StreamAdvisor` for streaming. The lowest order goes in first and comes out last.
- `ToolCallingAdvisor` has order HIGHEST_PRECEDENCE + 300. Advisors with a higher number, including the default 0, sit inside the tool loop and run again in every round. To run once per call, use an order below `ToolCallingAdvisor.DEFAULT_ORDER`.
- Built in: `SimpleLoggerAdvisor`, `SafeGuardAdvisor`, `QuestionAnswerAdvisor`, `RetrievalAugmentationAdvisor` and the session advisors.

Conversation memory
- A model remembers nothing between calls: the application sends the earlier messages again every time, which costs tokens.
- `ChatMemory`, `MessageWindowChatMemory` and `MessageChatMemoryAdvisor` are deprecated since 2.1 and will be removed in 3.0. Teach session memory; mention the old names in one sentence, because older code and interviews use them.
- Starter `spring-ai-starter-model-session-jdbc` gives a `SessionService` that stores events in PostgreSQL, MySQL, MariaDB, SQL Server or H2.
- `ChatClient.builder(chatModel).defaultAdvisors(SessionAdvisors.builder(sessionService).compaction(new TurnCountTrigger(20), WindowCompactionStrategy.builder().lastTurns(10).build()).build()).build()`, then on every call `.advisors(SessionAdvisors.session(sessionId))`. Without a session id the call fails with an exception, so histories cannot mix.
- Packages: `org.springframework.ai.session` (`SessionService`), `.session.advisor` (`SessionAdvisors`), `.session.compaction` (`TurnCountTrigger`, `WindowCompactionStrategy`). `InMemorySessionRepository` is for tests only.
- The log is append-only. Compaction changes only what the model sees, not what is stored. Check that the session belongs to the logged-in user.

LangChain4j (1.25)
- An independent library that also works without Spring and with Quarkus. Main idea, "AI Services": declare an interface, get a proxy: `Assistant a = AiServices.create(Assistant.class, chatModel);`, or `AiServices.builder(Assistant.class).chatModel(m).tools(new OrderTools()).chatMemory(memory).build()`. Annotations: `@SystemMessage`, `@UserMessage`, `@V`, `@Tool("…")` from `dev.langchain4j.agent.tool`.
- Spring AI is the Spring team's project, with Boot auto-configuration, advisors and Micrometer built in. Choose by the framework the team runs, not by claims that one is faster.
