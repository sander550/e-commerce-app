import logging
from sqlalchemy import select, delete
from sqlalchemy.dialects.postgresql import insert as pg_insert
from core.infrastructure.database import async_session_factory
from search.infrastructure.db.embedding_model import ProductEmbeddingModel

logger = logging.getLogger(__name__)


class PgVectorStore:
    def __init__(self, session_factory=async_session_factory):
        self.session_factory = session_factory

    async def add(self, id: int, embedding: list[float]) -> None:
        logger.debug("Adding vector for product_id=%d", id)
        async with self.session_factory() as session:
            model = ProductEmbeddingModel(product_id=id, embedding=embedding)
            session.add(model)
            await session.commit()
        logger.debug("Vector added for product_id=%d", id)

    async def upsert(self, id: int, embedding: list[float]) -> None:
        logger.debug("Upserting vector for product_id=%d", id)
        async with self.session_factory() as session:
            stmt = pg_insert(ProductEmbeddingModel).values(
                product_id=id, embedding=embedding
            )
            stmt = stmt.on_conflict_do_update(
                index_elements=["product_id"],
                set_={"embedding": stmt.excluded.embedding},
            )
            await session.execute(stmt)
            await session.commit()
        logger.debug("Vector upserted for product_id=%d", id)

    async def delete(self, id: int) -> None:
        logger.debug("Deleting vector for product_id=%d", id)
        async with self.session_factory() as session:
            stmt = delete(ProductEmbeddingModel).where(
                ProductEmbeddingModel.product_id == id
            )
            await session.execute(stmt)
            await session.commit()
        logger.debug("Vector deleted for product_id=%d", id)

    async def search(self, embedding: list[float], limit: int = 10) -> list[int]:
        logger.debug("Searching vectors with limit=%d", limit)
        async with self.session_factory() as session:
            stmt = (
                select(ProductEmbeddingModel.product_id)
                .order_by(ProductEmbeddingModel.embedding.cosine_distance(embedding))
                .limit(limit)
            )
            result = await session.execute(stmt)
            ids = [row[0] for row in result.all()]
        logger.debug("Vector search returned %d results", len(ids))
        return ids

    async def search_l2(self, embedding: list[float], limit: int = 10) -> list[int]:
        logger.debug("Searching vectors (L2) with limit=%d", limit)
        async with self.session_factory() as session:
            stmt = (
                select(ProductEmbeddingModel.product_id)
                .order_by(ProductEmbeddingModel.embedding.l2_distance(embedding))
                .limit(limit)
            )
            result = await session.execute(stmt)
            ids = [row[0] for row in result.all()]
        logger.debug("Vector search (L2) returned %d results", len(ids))
        return ids

    async def search_inner_product(self, embedding: list[float], limit: int = 10) -> list[int]:
        logger.debug("Searching vectors (inner product) with limit=%d", limit)
        async with self.session_factory() as session:
            stmt = (
                select(ProductEmbeddingModel.product_id)
                .order_by(ProductEmbeddingModel.embedding.max_inner_product(embedding))
                .limit(limit)
            )
            result = await session.execute(stmt)
            ids = [row[0] for row in result.all()]
        logger.debug("Vector search (inner product) returned %d results", len(ids))
        return ids