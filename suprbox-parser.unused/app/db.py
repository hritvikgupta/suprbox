from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from .config import settings


engine = create_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


# ONE new table only.  References existing documents.id (integer).
# user_id and vault_id are denormalised onto every memory row so vault-scoped
# search is a single index lookup and never depends on a join.
SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS memories (
    id           bigserial PRIMARY KEY,
    document_id  integer NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    user_id      integer NOT NULL,
    block_type   text NOT NULL DEFAULT 'paragraph',
    text         text NOT NULL,
    summary      text,
    entities     jsonb NOT NULL DEFAULT '[]'::jsonb,
    page         integer,
    source_meta  jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at   timestamptz NOT NULL DEFAULT now(),
    fts          tsvector GENERATED ALWAYS AS (
                   setweight(to_tsvector('english', coalesce(summary,'')), 'A') ||
                   setweight(to_tsvector('english', coalesce(text,'')),    'B')
                 ) STORED
);

CREATE INDEX IF NOT EXISTS memories_fts_idx       ON memories USING gin (fts);
CREATE INDEX IF NOT EXISTS memories_entities_idx  ON memories USING gin (entities jsonb_path_ops);
CREATE INDEX IF NOT EXISTS memories_user_idx      ON memories (user_id);
CREATE INDEX IF NOT EXISTS memories_doc_idx       ON memories (document_id);
"""


def init_db() -> None:
    with engine.begin() as conn:
        for stmt in SCHEMA_SQL.split(";"):
            s = stmt.strip()
            if s:
                conn.execute(text(s))


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
