Workflows and agents
- Workflow: my code fixes the steps and a model works inside them. Agent: the model decides the next step, calling tools in a loop until it is done. Prefer the simplest one that works; workflows are easier to test and predict.
- The five common workflow patterns: prompt chaining, routing, parallelisation, orchestrator-workers, evaluator-optimizer.
- In Spring AI a `ChatClient` with tools, session memory and advisors is the stable way to build an agent. A separate typed `Agent<I, O>` API is incubating for Spring AI 3.0: mention it at most once and show no code for it.
- An agent needs limits: a maximum number of tool calls and turns, a time limit, a budget, the smallest set of tools and rights, and a person's approval before anything that cannot be undone (`@Tool(requiresConfirmation = true)` since 2.1).

MCP (Model Context Protocol)
- An open protocol between an AI application and external tools. Host = the AI application; it holds one client per server; a server offers tools (actions), resources (data to read) and prompts (templates). M applications and N tools need M + N integrations instead of M × N.
- Messages are JSON-RPC 2.0. Transports: stdio for a local process, Streamable HTTP for a remote server. The old HTTP+SSE transport is deprecated.
- The newest specification (2026-07-28) is stateless: no initialize handshake and no session; every request carries the protocol version and capabilities. Up to 2025-11-25, a session starts with `initialize`. Many servers still use the older version, and the two do not understand each other without support for both. Roots, sampling and logging are deprecated in the newest one.
- MCP does not make a tool safe: use only trusted servers, log in with OAuth for remote ones, and remember that tool descriptions and results can carry prompt injection.

MCP with Spring AI 2.1
- Server: `spring-ai-starter-mcp-server-webmvc`. Always set `spring.ai.mcp.server.protocol=STREAMABLE` explicitly; other values are `STATELESS`, `MODERN` for the 2026-07-28 specification, and `SSE` (deprecated). The endpoint is `/mcp`.
- Annotate methods of a Spring bean with `@McpTool(name = "order-status", description = "…")` and `@McpToolParam(description = "…")` from `org.springframework.ai.mcp.annotation`; also `@McpResource` and `@McpPrompt`.
- A stdio server must write nothing but protocol messages to standard output, so console logging and the banner have to be off.
- Client: `spring-ai-starter-mcp-client`; `spring.ai.mcp.client.streamable-http.connections.orders.url=http://localhost:8081`, or `spring.ai.mcp.client.stdio.connections.<name>.command` and `.args`. Inject `SyncMcpToolCallbackProvider` and pass it to `.tools(...)` or `defaultTools(...)`; the tools are not added to a `ChatClient` by themselves. An `McpToolFilter` bean limits which tools are used.
