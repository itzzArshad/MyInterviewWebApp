# All topics

Every topic in the curriculum, in learning order. Generate a lesson for any of them with the master prompt
([LESSON_PROMPT.md](LESSON_PROMPT.md)) — or, easier, open the topic in the app and press **Copy prompt**,
which fills in the topic, its chapter and the right section template for you.

App URL for a topic: `https://learn.arshadarif.in/learn/<slug>` · editor: `…/learn/<slug>/edit`

**189 topics.** The app shows which of them already have a lesson.

## Core Java

The language and the runtime underneath it — how Java really works.

### Fundamentals & the JVM

| # | Topic | Slug | Template |
|---|---|---|---|
| 1 | JDK, JRE and JVM | `jdk-jre-jvm` | Concept |
| 2 | JVM architecture | `jvm-architecture` | Concept |
| 3 | Data types and variables | `data-types-variables` | Concept |
| 4 | Operators and expressions | `operators` | Concept |

### Object-Oriented Programming

| # | Topic | Slug | Template |
|---|---|---|---|
| 5 | OOP principles | `oop-principles` | Concept |
| 6 | Classes, objects and constructors | `classes-objects-constructors` | Concept |
| 7 | Inheritance | `inheritance` | Concept |
| 8 | Polymorphism | `polymorphism` | Concept |
| 9 | Abstraction and encapsulation | `abstraction-encapsulation` | Concept |
| 10 | Interfaces vs abstract classes | `interfaces-vs-abstract-classes` | Concept |

### Strings

| # | Topic | Slug | Template |
|---|---|---|---|
| 11 | Strings and immutability | `string-immutability` | Concept |
| 12 | StringBuilder and StringBuffer | `stringbuilder` | Concept |

### Exception Handling

| # | Topic | Slug | Template |
|---|---|---|---|
| 13 | Exception hierarchy | `exception-hierarchy` | Concept |
| 14 | Checked vs unchecked exceptions | `checked-vs-unchecked` | Concept |
| 15 | try-with-resources | `try-with-resources` | Concept |

### Collections Framework

| # | Topic | Slug | Template |
|---|---|---|---|
| 16 | Collections Framework overview | `collections-overview` | Concept |
| 17 | List, ArrayList and LinkedList | `list-arraylist-linkedlist` | Concept |
| 18 | Set implementations | `set-implementations` | Concept |
| 19 | Map implementations | `map-overview` | Concept |
| 20 | equals() and hashCode() | `equals-hashcode` | Concept |
| 21 | HashMap internal implementation | `hashmap-internals` | Concept |
| 22 | Queue and Deque | `queue-deque` | Concept |
| 23 | Comparable and Comparator | `comparable-comparator` | Concept |
| 24 | Fail-fast vs fail-safe iterators | `fail-fast-fail-safe` | Concept |

### Generics

| # | Topic | Slug | Template |
|---|---|---|---|
| 25 | Generics basics | `generics-basics` | Concept |
| 26 | Type erasure | `type-erasure` | Concept |
| 27 | Wildcards and PECS | `wildcards-pecs` | Concept |

### Java 8 and Functional Programming

| # | Topic | Slug | Template |
|---|---|---|---|
| 28 | Lambda expressions | `lambda-expressions` | Concept |
| 29 | Functional interfaces | `functional-interfaces` | Concept |
| 30 | Method references | `method-references` | Concept |
| 31 | Stream API | `stream-api` | Concept |
| 32 | Stream internals and laziness | `stream-internals` | Concept |
| 33 | Optional | `optional` | Concept |

### Multithreading and Concurrency

| # | Topic | Slug | Template |
|---|---|---|---|
| 34 | Threads and the thread lifecycle | `threads-basics` | Concept |
| 35 | synchronized and intrinsic locks | `synchronization` | Concept |
| 36 | volatile and the Java Memory Model | `volatile-jmm` | Concept |
| 37 | Lock, ReentrantLock and ReadWriteLock | `locks` | Concept |
| 38 | ExecutorService and thread pools | `executor-service` | Concept |
| 39 | Concurrent collections | `concurrent-collections` | Concept |
| 40 | CompletableFuture | `completable-future` | Concept |
| 41 | Virtual threads | `virtual-threads` | Concept |

### JVM Internals

| # | Topic | Slug | Template |
|---|---|---|---|
| 42 | JVM memory areas | `jvm-memory` | Concept |
| 43 | Garbage collection | `garbage-collection` | Concept |
| 44 | Class loading | `class-loading` | Concept |
| 45 | Reflection | `reflection` | Concept |
| 46 | Annotations | `annotations` | Concept |

### Modern Java

| # | Topic | Slug | Template |
|---|---|---|---|
| 47 | Records | `records` | Concept |
| 48 | Sealed classes | `sealed-classes` | Concept |
| 49 | Pattern matching (instanceof and switch) | `pattern-matching` | Concept |
| 50 | var and text blocks | `text-blocks-var` | Concept |

## Spring & Spring Boot

Dependency injection to production-grade REST APIs, data access and security.

### Spring Framework Core

| # | Topic | Slug | Template |
|---|---|---|---|
| 51 | Why Spring was introduced | `why-spring` | Concept |
| 52 | Inversion of Control and Dependency Injection | `ioc-di` | Concept |
| 53 | The Spring container and ApplicationContext | `spring-container` | Concept |
| 54 | Bean lifecycle | `bean-lifecycle` | Concept |
| 55 | Bean scopes | `bean-scopes` | Concept |
| 56 | Component scanning and configuration | `component-scanning-config` | Concept |
| 57 | Autowiring | `autowiring` | Concept |
| 58 | Spring AOP | `spring-aop` | Concept |
| 59 | Proxies (JDK dynamic vs CGLIB) | `spring-proxies` | Concept |
| 60 | Spring MVC and the DispatcherServlet | `spring-mvc` | Concept |

### Spring Boot

| # | Topic | Slug | Template |
|---|---|---|---|
| 61 | Why Spring Boot exists | `why-spring-boot` | Concept |
| 62 | Auto-configuration internals | `auto-configuration` | Concept |
| 63 | Starter dependencies | `starters` | Concept |
| 64 | Spring Boot application lifecycle | `boot-lifecycle` | Concept |
| 65 | Properties, YAML and profiles | `properties-yaml-profiles` | Concept |
| 66 | REST API development | `rest-controllers` | Concept |
| 67 | Controllers, services and repositories | `layered-architecture` | Concept |
| 68 | DTOs and entity mapping | `dtos-mapping` | Concept |
| 69 | Validation | `validation` | Concept |
| 70 | Global exception handling | `global-exception-handling` | Concept |
| 71 | Logging | `logging` | Concept |
| 72 | Actuator | `actuator` | Concept |
| 73 | Testing Spring Boot applications | `testing-spring-boot` | Concept |

### Spring Data JPA and Hibernate

| # | Topic | Slug | Template |
|---|---|---|---|
| 74 | JPA and Spring Data JPA | `jpa-basics` | Concept |
| 75 | Hibernate internals and the persistence context | `hibernate-internals` | Concept |
| 76 | Transactions and @Transactional | `transactions-spring` | Concept |
| 77 | Lazy and eager loading | `lazy-eager-loading` | Concept |
| 78 | The N+1 query problem | `n-plus-one` | Concept |
| 79 | Pagination and sorting | `pagination-sorting` | Concept |
| 80 | Connection pooling with HikariCP | `connection-pooling-hikari` | Concept |

### Spring Security

| # | Topic | Slug | Template |
|---|---|---|---|
| 81 | Authentication and authorization | `authn-vs-authz` | Concept |
| 82 | The security filter chain | `security-filter-chain` | Concept |
| 83 | SecurityContext | `security-context` | Concept |
| 84 | Password encoding | `password-encoding` | Concept |
| 85 | JWT authentication | `jwt-auth` | Concept |
| 86 | OAuth 2.0 | `oauth2` | Concept |
| 87 | Role-based and method-level security | `rbac-method-security` | Concept |
| 88 | CORS and CSRF | `cors-csrf` | Concept |

## Backend Engineering

Networking, APIs, databases, messaging and distributed-systems building blocks.

### Web and Networking Fundamentals

| # | Topic | Slug | Template |
|---|---|---|---|
| 89 | HTTP and HTTPS | `http-https` | Concept |
| 90 | HTTP methods and status codes | `http-methods-status` | Concept |
| 91 | DNS and TCP/IP | `dns-tcp-ip` | Concept |
| 92 | Cookies, sessions and tokens | `cookies-sessions-tokens` | Concept |
| 93 | Reverse proxies and load balancers | `reverse-proxy-load-balancer` | Concept |

### API Design

| # | Topic | Slug | Template |
|---|---|---|---|
| 94 | REST API design | `rest-api-design` | Concept |
| 95 | API versioning | `api-versioning` | Concept |
| 96 | Idempotency | `idempotency` | Concept |
| 97 | Rate limiting | `rate-limiting` | Concept |

### Databases

| # | Topic | Slug | Template |
|---|---|---|---|
| 98 | Relational database concepts | `relational-concepts` | Concept |
| 99 | SQL essentials | `sql-essentials` | Concept |
| 100 | Database indexing | `indexing` | Concept |
| 101 | Query optimization | `query-optimization` | Concept |
| 102 | ACID properties | `acid` | Concept |
| 103 | Isolation levels | `isolation-levels` | Concept |
| 104 | Normalization and denormalization | `normalization` | Concept |

### Caching

| # | Topic | Slug | Template |
|---|---|---|---|
| 105 | Caching strategies | `caching-strategies` | Concept |
| 106 | Redis fundamentals | `redis` | Concept |

### Messaging

| # | Topic | Slug | Template |
|---|---|---|---|
| 107 | Synchronous vs asynchronous communication | `sync-vs-async` | Concept |
| 108 | Message queues | `message-queues` | Concept |
| 109 | Kafka fundamentals | `kafka` | Concept |
| 110 | RabbitMQ fundamentals | `rabbitmq` | Concept |

### Microservices and Resilience

| # | Topic | Slug | Template |
|---|---|---|---|
| 111 | Microservices architecture | `microservices-architecture` | Concept |
| 112 | Service boundaries and bounded contexts (DDD) | `service-boundaries-ddd` | Concept |
| 113 | Service discovery | `service-discovery` | Concept |
| 114 | Centralised configuration (Spring Cloud Config) | `centralized-configuration` | Concept |
| 115 | API gateways | `api-gateway` | Concept |
| 116 | Calling other services: HTTP clients, OpenFeign and gRPC | `feign-grpc` | Concept |
| 117 | Distributed transactions and sagas | `distributed-transactions` | Concept |
| 118 | Event-driven architecture | `event-driven-architecture` | Concept |
| 119 | CQRS and event sourcing | `cqrs-event-sourcing` | Concept |
| 120 | Retries and circuit breakers | `retries-circuit-breakers` | Concept |
| 121 | Observability: logs, metrics and traces | `observability` | Concept |

### Delivery and Operations

| # | Topic | Slug | Template |
|---|---|---|---|
| 122 | Git and GitHub | `git-github` | Concept |
| 123 | Docker | `docker` | Concept |
| 124 | CI/CD | `ci-cd` | Concept |
| 125 | Cloud fundamentals | `cloud-fundamentals` | Concept |
| 126 | Deployment and monitoring | `deployment-monitoring` | Concept |

## System Design

Low-level object design and high-level distributed architecture.

### Low-Level Design Principles

| # | Topic | Slug | Template |
|---|---|---|---|
| 127 | SOLID principles | `solid` | Concept |
| 128 | Creational design patterns | `design-patterns-creational` | Concept |
| 129 | Structural design patterns | `design-patterns-structural` | Concept |
| 130 | Behavioral design patterns | `design-patterns-behavioral` | Concept |
| 131 | UML and class diagrams | `uml-class-diagrams` | Concept |
| 132 | Composition vs inheritance | `composition-vs-inheritance` | Concept |
| 133 | Clean code and maintainable architecture | `clean-code` | Concept |

### LLD Practice Problems

| # | Topic | Slug | Template |
|---|---|---|---|
| 134 | Parking Lot | `lld-parking-lot` | LLD problem |
| 135 | Library Management System | `lld-library-management` | LLD problem |
| 136 | ATM | `lld-atm` | LLD problem |
| 137 | Elevator System | `lld-elevator` | LLD problem |
| 138 | Food Ordering System | `lld-food-ordering` | LLD problem |
| 139 | Notification Service | `lld-notification-service` | LLD problem |
| 140 | Payment Processing System | `lld-payment-processing` | LLD problem |

### High-Level Design Fundamentals

| # | Topic | Slug | Template |
|---|---|---|---|
| 141 | Functional and non-functional requirements | `requirements-nfr` | Concept |
| 142 | Scalability: vertical and horizontal | `scalability` | Concept |
| 143 | Availability and reliability | `availability-reliability` | Concept |
| 144 | Latency and throughput | `latency-throughput` | Concept |
| 145 | Load balancing | `load-balancing` | Concept |
| 146 | Caching at scale | `caching-at-scale` | Concept |
| 147 | SQL vs NoSQL | `sql-vs-nosql` | Concept |
| 148 | Replication and sharding | `replication-sharding` | Concept |
| 149 | CAP theorem | `cap-theorem` | Concept |
| 150 | Consistency models | `consistency-models` | Concept |
| 151 | Fault tolerance | `fault-tolerance` | Concept |

### HLD Practice Problems

| # | Topic | Slug | Template |
|---|---|---|---|
| 152 | URL Shortener | `hld-url-shortener` | HLD problem |
| 153 | Chat application (WhatsApp) | `hld-whatsapp` | HLD problem |
| 154 | Photo sharing (Instagram) | `hld-instagram` | HLD problem |
| 155 | Video streaming (YouTube) | `hld-youtube` | HLD problem |
| 156 | Notification System | `hld-notification-system` | HLD problem |
| 157 | E-commerce backend | `hld-ecommerce` | HLD problem |
| 158 | Ride booking system | `hld-ride-booking` | HLD problem |
| 159 | Distributed rate limiter | `hld-rate-limiter` | HLD problem |

## AI Engineering

Building real AI features in Java backends, from how models work to agents in production.

### AI Foundations

| # | Topic | Slug | Template |
|---|---|---|---|
| 160 | How large language models work | `llm-basics` | Concept |
| 161 | Tokens, context windows and cost | `tokens-context-window` | Concept |
| 162 | Choosing a model | `choosing-a-model` | Concept |
| 163 | Prompt engineering | `prompt-engineering` | Concept |
| 164 | Embeddings and similarity search | `embeddings` | Concept |

### Spring AI

| # | Topic | Slug | Template |
|---|---|---|---|
| 165 | Spring AI setup and your first call | `spring-ai-introduction` | Concept |
| 166 | ChatClient and prompt templates | `chat-client` | Concept |
| 167 | Structured output: answers as Java objects | `structured-output` | Concept |
| 168 | Streaming answers | `streaming-responses` | Concept |
| 169 | Tool calling: letting a model use your Java methods | `tool-calling` | Concept |
| 170 | Advisors | `ai-advisors` | Concept |
| 171 | Conversation memory with sessions | `conversation-memory` | Concept |
| 172 | LangChain4j compared with Spring AI | `langchain4j` | Concept |

### Retrieval-Augmented Generation (RAG)

| # | Topic | Slug | Template |
|---|---|---|---|
| 173 | RAG fundamentals | `rag-fundamentals` | Concept |
| 174 | Vector databases and pgvector | `vector-databases` | Concept |
| 175 | Document ingestion and chunking | `document-ingestion-chunking` | Concept |
| 176 | Building RAG with Spring AI | `rag-spring-ai` | Concept |
| 177 | Better retrieval: hybrid search, query rewriting and re-ranking | `rag-quality` | Concept |

### Agents and MCP

| # | Topic | Slug | Template |
|---|---|---|---|
| 178 | AI workflow patterns | `ai-workflow-patterns` | Concept |
| 179 | AI agents | `ai-agents` | Concept |
| 180 | Model Context Protocol (MCP) | `mcp-fundamentals` | Concept |
| 181 | Building MCP servers and clients with Spring AI | `mcp-spring` | Concept |

### AI in Production

| # | Topic | Slug | Template |
|---|---|---|---|
| 182 | Testing and evaluating AI features | `ai-testing-evaluation` | Concept |
| 183 | AI security: prompt injection and the OWASP LLM Top 10 | `ai-security` | Concept |
| 184 | Guardrails and data privacy | `ai-guardrails-privacy` | Concept |
| 185 | Cost, latency and reliability: caching, timeouts and fallbacks | `ai-cost-reliability` | Concept |
| 186 | Observability for AI calls | `ai-observability` | Concept |
| 187 | Working well with AI coding assistants | `ai-coding-assistants` | Concept |

### AI System Design Problems

| # | Topic | Slug | Template |
|---|---|---|---|
| 188 | AI customer support assistant | `hld-ai-support-assistant` | HLD problem |
| 189 | AI gateway shared by many teams | `hld-ai-gateway` | HLD problem |
