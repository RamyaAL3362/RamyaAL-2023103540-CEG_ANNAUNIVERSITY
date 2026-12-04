

import os
import json
from datetime import datetime

from sqlalchemy import (
    create_engine,
    Column,
    Integer,
    String,
    Boolean,
    Text,
    DateTime
)
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./voice_agent.db")

if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace(
        "postgres://",
        "postgresql+psycopg://",
        1
    )
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace(
        "postgresql://",
        "postgresql+psycopg://",
        1
    )

connect_args = (
    {"check_same_thread": False}
    if DATABASE_URL.startswith("sqlite")
    else {}
)

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    speaker = Column(String(100), nullable=False)
    message = Column(Text, nullable=False)
    is_safe = Column(Boolean, nullable=True)
    violations = Column(Text, nullable=False, default="[]")
    created_at = Column(DateTime, default=datetime.utcnow)


def create_database():
    Base.metadata.create_all(bind=engine)


def parse_violations(value):
    if isinstance(value, list):
        return value

    try:
        parsed = json.loads(value or "[]")
        return parsed if isinstance(parsed, list) else []
    except (ValueError, TypeError):
        return []


def serialize_conversation(record):
    return {
        "id": record.id,
        "speaker": record.speaker,
        "message": record.message,
        "is_safe": record.is_safe,
        "violations": parse_violations(record.violations),
        "created_at": (
            record.created_at.isoformat()
            if record.created_at else None
        )
    }


def save_conversation(
    speaker,
    message,
    is_safe=None,
    violations="[]"
):
    db = SessionLocal()

    try:
        if isinstance(violations, list):
            violations = json.dumps(violations)

        record = Conversation(
            speaker=speaker,
            message=message,
            is_safe=is_safe,
            violations=violations
        )

        db.add(record)
        db.commit()
        db.refresh(record)

        return record.id

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


def get_all_conversations():
    db = SessionLocal()

    try:
        records = (
            db.query(Conversation)
            .order_by(Conversation.id.desc())
            .all()
        )

        return [
            serialize_conversation(record)
            for record in records
        ]

    finally:
        db.close()


def delete_all_conversations():
    db = SessionLocal()

    try:
        deleted_count = db.query(Conversation).delete(
            synchronize_session=False
        )

        db.commit()
        return deleted_count

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


def get_analytics():
    db = SessionLocal()

    try:
        records = db.query(Conversation).all()

        total_messages = 0
        safe_messages = 0
        unsafe_messages = 0

        severity_counts = {
            "HIGH": 0,
            "MEDIUM": 0,
            "LOW": 0
        }

        rule_counts = {}
        total_alerts = 0

        for record in records:

            if record.is_safe is None:
                continue

            total_messages += 1

            if record.is_safe:
                safe_messages += 1
            else:
                unsafe_messages += 1

            violations = parse_violations(record.violations)

            for violation in violations:
                total_alerts += 1

                severity = str(
                    violation.get("severity", "LOW")
                ).upper()

                severity_counts[severity] = (
                    severity_counts.get(severity, 0) + 1
                )

                rule = violation.get("rule", "UNKNOWN")

                rule_counts[rule] = (
                    rule_counts.get(rule, 0) + 1
                )

        safety_rate = (
            round(safe_messages / total_messages * 100, 2)
            if total_messages else 0
        )

        return {
            "total_messages": total_messages,
            "safe_messages": safe_messages,
            "unsafe_messages": unsafe_messages,
            "total_alerts": total_alerts,
            "safety_rate": safety_rate,
            "severity_counts": severity_counts,
            "rule_counts": rule_counts
        }

    finally:
        db.close()


def get_report():
    """Generate a report from saved conversation records."""

    analytics = get_analytics()
    records = get_all_conversations()

    return {
        "generated_at": datetime.utcnow().isoformat(),
        "summary": analytics,
        "total_records": len(records),
        "recent_violations": [
            record for record in records
            if record["is_safe"] is False
        ][:10]
    }
