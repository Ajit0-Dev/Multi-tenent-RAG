
import os
from typing import List, Optional, Dict
from langchain_postgres import PGVector
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_core.documents import Document
from sqlalchemy.engine import URL
import logging
from database import DATABASE_URL

# Setup logging
logger = logging.getLogger(__name__)

def get_embeddings_from_config(config=None):
    """
    Returns an embeddings object based on the provided AIConfig.
    If no config is provided or attributes are missing, returns default local embeddings.
    """
    if not config:
        return HuggingFaceEmbeddings(
            model_name="sentence-transformers/all-MiniLM-L6-v2",
            model_kwargs={'device': 'cpu'}
        )
    
    provider = config.embedding_provider.lower()
    model = config.embedding_model
    
    if provider == "openai":
        from langchain_openai import OpenAIEmbeddings
        # Use dedicated embedding_api_key, fallback to general api_key
        key = config.embedding_api_key or config.api_key
        return OpenAIEmbeddings(model=model, api_key=key)
    elif provider == "huggingface":
        from langchain_huggingface import HuggingFaceEmbeddings
        key = config.embedding_api_key
        # If key is provided, we can pass it via model_kwargs or environment if needed by the specific loader
        # For HuggingFaceAPI (Inference API), it's a different class
        if key:
            os.environ["HUGGINGFACEHUB_API_TOKEN"] = key
        
        return HuggingFaceEmbeddings(
            model_name=model,
            model_kwargs={'device': 'cpu'}
        )
    else: # Default local
        return HuggingFaceEmbeddings(
            model_name=model or "sentence-transformers/all-MiniLM-L6-v2",
            model_kwargs={'device': 'cpu'}
        )

# Configuration
COLLECTION_NAME = "ragai_vectors"

class VectorDB:
    def __init__(self, connection_string: str = DATABASE_URL, embeddings=None):
        self.connection_string = connection_string
        if embeddings:
            self.embeddings = embeddings
        else:
            self.embeddings = HuggingFaceEmbeddings(
                model_name="sentence-transformers/all-MiniLM-L6-v2",
                model_kwargs={'device': 'cpu'}
            )
        
        self.store = PGVector(
            embeddings=self.embeddings,
            collection_name=COLLECTION_NAME,
            connection=self.connection_string,
            use_jsonb=True,
        )

    def add_documents(self, documents: List[Document], ids: Optional[List[str]] = None) -> List[str]:
        """Add documents to the vector store."""
        try:
            return self.store.add_documents(documents, ids=ids)
        except Exception as e:
            logger.error(f"Failed to add documents to vector store: {e}")
            raise e

    def similarity_search(self, query: str, k: int = 4, filter: Optional[Dict] = None) -> List[Document]:
        """Search for similar documents."""
        try:
            return self.store.similarity_search(query, k=k, filter=filter)
        except Exception as e:
            logger.error(f"Similarity search failed: {e}")
            raise e
    
    def delete_documents(self, filter: Dict):
        """Delete documents matching the filter."""
        try:
            # Note: PGVector delete implementation might vary
            self.store.delete(filter=filter)
        except Exception as e:
            logger.error(f"Failed to delete documents: {e}")
            pass
