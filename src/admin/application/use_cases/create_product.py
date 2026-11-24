import logging
from catalog.domain.entities.product import Product
from catalog.domain.interfaces.category_repo import ICategoryRepository
from catalog.domain.interfaces.product_repo import IProductRepository

logger = logging.getLogger(__name__)


class CreateProductUseCase:
    def __init__(self,
                 product_repo: IProductRepository,
                 category_repo: ICategoryRepository,
                 embedding_service,
                 vector_store):

        self.product_repo = product_repo
        self.category_repo = category_repo
        self.embedding_service = embedding_service
        self.vector_store = vector_store

    async def execute(
        self,
        name: str,
        description: str | None,
        price: float,
        stock: int,
        category_id: int,
        image_url: str | None
    ):
        logger.info("Creating product: name=%s, price=%.2f, stock=%d, category_id=%d", name, price, stock, category_id)
        if not name or name.strip() == "":
            logger.warning("Create product failed: name cannot be empty")
            raise ValueError("Product name cannot be empty")

        if price <= 0:
            logger.warning("Create product failed: price must be greater than zero")
            raise ValueError("Price must be greater than zero")

        if stock < 0:
            logger.warning("Create product failed: stock cannot be negative")
            raise ValueError("Stock cannot be negative")

        # Reject duplicate names (case-insensitive)
        existing = await self.product_repo.get_by_name(name.strip())
        if existing is not None:
            logger.warning("Create product failed: duplicate name=%s", name)
            raise ValueError("This product name is already in use")

        # Validate category exists
        category = await self.category_repo.get_by_id(category_id)
        if category is None:
            logger.warning("Create product failed: category not found for category_id=%d", category_id)
            raise ValueError("Category does not exist")

        text = (
            f"Name: {name}. "
            f"Description: {description or ''}. "
            f"Category: {category.name if category else ''}. "
            f"Price: {price}. "
        )
        embedding = await self.embedding_service.embed(text)

        # Create domain entity
        product = Product(
            id=None,
            name=name,
            description=description,
            price=price,
            stock=stock,
            category_id=category_id,
            image_url=image_url,
            is_active=True
        )

        # Save to DB
        created = await self.product_repo.create(product)
        logger.info("Product created with id=%d", created.id)

        # Add to Chroma. The DB write has already committed, so compensate if
        # the vector write fails: never keep a product that search cannot see.
        try:
            await self.vector_store.add(created.id, embedding)
        except Exception as e:
            logger.error("Vector store add failed for product_id=%d: %s", created.id, str(e))
            await self.product_repo.delete(created.id)
            raise e

        logger.info("Product created successfully with id=%d", created.id)
        return created