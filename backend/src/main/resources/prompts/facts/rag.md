Vector stores
- `VectorStore` (package `org.springframework.ai.vectorstore`): `add(List<Document>)`, `delete(...)`, `similaritySearch(SearchRequest)`. `add` computes the embeddings with the configured `EmbeddingModel`.
- `SearchRequest.builder().query(q).topK(5).similarityThreshold(0.6).filterExpression("tenant == 'a' && year >= 2025").build()`. topK is 4 by default and the threshold accepts everything (0.0).
- pgvector: starter `spring-ai-starter-vector-store-pgvector`; properties `spring.ai.vectorstore.pgvector.initialize-schema=true` (off by default), `index-type` (HNSW by default), `distance-type` (cosine by default), `dimensions`. SQL: `CREATE EXTENSION vector`, a column `vector(1536)`, and the operators `<=>` cosine distance, `<->` Euclidean distance, `<#>` negative inner product. Smaller distance means more similar.
- HNSW and IVFFlat are approximate indexes: fast, but they can miss a true neighbour. A filter that removes most rows can return fewer results than asked for.
- Documents and questions must use the same embedding model. Changing the model means embedding everything again.

Ingestion
- Pipeline: `DocumentReader` → `DocumentTransformer` → `DocumentWriter`. Readers include `PagePdfDocumentReader`, `TikaDocumentReader` and `TextReader`.
- `TokenTextSplitter.builder().withChunkSize(500).withChunkOverlap(50).build().split(documents)`: 800 tokens and no overlap by default. It cuts at sentence ends where it can.
- `vectorStore.add(chunks)` called again for the same file stores duplicates unless the old chunks are deleted first or ids are stable. Keep source, version and access rights in the metadata of each chunk.

RAG in Spring AI
- Simple: `QuestionAnswerAdvisor.builder(vectorStore).searchRequest(SearchRequest.builder().topK(5).similarityThreshold(0.6).build()).build()`, dependency `spring-ai-vector-store-advisor`, package `org.springframework.ai.chat.client.advisor.vectorstore`. A filter per call: `.advisors(a -> a.param(QuestionAnswerAdvisor.FILTER_EXPRESSION, "tenant == 'a'"))`.
- Modular: `RetrievalAugmentationAdvisor.builder().documentRetriever(VectorStoreDocumentRetriever.builder().vectorStore(store).similarityThreshold(0.5).build()).build()`, dependency `spring-ai-rag`. It also takes query transformers (`RewriteQueryTransformer`), a query expander (`MultiQueryExpander`) and document post-processors, where re-ranking goes. When nothing is found it tells the model not to answer, unless `ContextualQueryAugmenter` allows an empty context.
- Both have order 0, so with tools they run again in each tool round; give them an order below `ToolCallingAdvisor.DEFAULT_ORDER` to search once.
- Access rights are enforced in the search filter, built on the server from the logged-in user. A sentence in the prompt is not access control. A filter value taken from user text must be validated, or built with `FilterExpressionBuilder`.
- Hybrid search means keyword search plus vector search, often merged with reciprocal rank fusion: score = sum of 1 / (k + rank), with k usually 60. The general `VectorStore` interface does vector search only.
- RAG lowers the number of made-up answers; it does not remove them. Measure retrieval (was the right chunk found?) separately from the answer.
