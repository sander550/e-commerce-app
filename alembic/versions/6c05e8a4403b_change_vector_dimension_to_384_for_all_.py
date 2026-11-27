"""change_vector_dimension_to_384_for_all_minilm

Revision ID: 6c05e8a4403b
Revises: 47d98605f44e
Create Date: 2026-11-25 08:53:53.321843

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '6c05e8a4403b'
down_revision: Union[str, Sequence[str], None] = '47d98605f44e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema - change vector dimension from 1024 to 384 for all-minilm model."""
    # Drop the HNSW index first (if exists)
    op.execute("DROP INDEX IF EXISTS product_embeddings_embedding_hnsw_idx")
    
    # Change vector column from vector(1024) to vector(384)
    # Note: This will truncate existing embeddings if any exist.
    # Since the old model (bge-large) produced 1024-dim and new model (all-minilm) produces 384-dim,
    # existing embeddings are incompatible anyway and should be regenerated.
    op.execute("ALTER TABLE product_embeddings ALTER COLUMN embedding TYPE vector(384) USING embedding::vector(384)")
    
    # Recreate HNSW index for the new dimension
    op.execute("CREATE INDEX IF NOT EXISTS product_embeddings_embedding_hnsw_idx ON product_embeddings USING hnsw (embedding vector_cosine_ops)")


def downgrade() -> None:
    """Downgrade schema - revert to vector(1024) for bge-large model."""
    # Drop the HNSW index
    op.execute("DROP INDEX IF EXISTS product_embeddings_embedding_hnsw_idx")
    
    # Change vector column back to vector(1024)
    op.execute("ALTER TABLE product_embeddings ALTER COLUMN embedding TYPE vector(1024) USING embedding::vector(1024)")
    
    # Recreate HNSW index
    op.execute("CREATE INDEX IF NOT EXISTS product_embeddings_embedding_hnsw_idx ON product_embeddings USING hnsw (embedding vector_cosine_ops)")