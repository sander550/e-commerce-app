import logging

logger = logging.getLogger(__name__)


class HybridSearchUseCase:
    def __init__(self, embedding_service, vector_store, product_repo):
        self.embedding_service = embedding_service
        self.vector_store = vector_store
        self.product_repo = product_repo

    async def execute(self, query: str, user_id: int | None = None, session_id: str | None = None):
        log_prefix = f"session_id={session_id} user_id={user_id}"
        logger.info("Executing hybrid search %s query=%s", log_prefix, query)
        # 1. Embed query
        embedding = await self.embedding_service.embed(query)
        if not embedding:
            logger.warning("No embedding generated %s query=%s", log_prefix, query)
            return []

        # 2. Semantic search
        semantic_ids = await self.vector_store.search(embedding, limit=10)
        logger.debug("Semantic search returned %d results %s", len(semantic_ids), log_prefix)

        # 3. Keyword search
        keyword_ids = await self.product_repo.search_keyword(query)
        logger.debug("Keyword search returned %d results %s", len(keyword_ids), log_prefix)

        # 4. Merge results (semantic first, then keyword)
        merged_ids = []
        seen = set()

        for pid in semantic_ids:
            if pid not in seen:
                merged_ids.append(pid)
                seen.add(pid)

        for pid in keyword_ids:
            if pid not in seen:
                merged_ids.append(pid)
                seen.add(pid)

        # Keep the result set focused for both the UI and the LLM prompt
        merged_ids = merged_ids[:10]

        # 5. Fetch domain objects
        products = []
        for pid in merged_ids:
            product = await self.product_repo.get_by_id(pid)
            if product:
                products.append(product)

        logger.info("Hybrid search completed %s query=%s results=%d", log_prefix, query, len(products))
        return products