import logging

logger = logging.getLogger(__name__)


class CreateCategoryUseCase:
    def __init__(self, category_repo):
        self.category_repo = category_repo

    async def execute(self, name: str, parent_id: int | None = None):
        logger.info("Creating category: name=%s, parent_id=%s", name, parent_id)
        # Business rule validation
        if not name or name.strip() == "":
            logger.warning("Create category failed: name cannot be empty")
            raise ValueError("Category name cannot be empty")

        # Reject duplicate names (case-insensitive)
        existing = await self.category_repo.get_by_name(name.strip())
        if existing is not None:
            logger.warning("Create category failed: duplicate name=%s", name)
            raise ValueError("This category name is already in use")

        # Optional: validate parent exists
        if parent_id is not None:
            parent = await self.category_repo.get_by_id(parent_id)
            if parent is None:
                logger.warning("Create category failed: parent not found for parent_id=%d", parent_id)
                raise ValueError("Parent category does not exist")

        # Persist
        created = await self.category_repo.create(
            name=name,
            parent_id=parent_id
        )
        logger.info("Category created successfully with id=%d", created.id)
        return created