from sqlalchemy.orm import Session

from apps.api.auth.models import User


def get_user_by_username(username: str, db: Session) -> User:
    """
    Get a user by their username.

    Args:
    - username (str): The username of the user to retrieve.
    - db (Session): The database session to use for the query.

    Returns:
    - User: The user object if found, otherwise None.
    """
    return db.query(User).filter(User.username == username).first()


def get_user_by_email(email: str, db: Session) -> User:
    """
    Get a user by their email.

    Args:
    - email (str): The email of the user to retrieve.
    - db (Session): The database session to use for the query.

    Returns:
    - User: The user object if found, otherwise None.
    """
    return db.query(User).filter(User.email == email).first()


def create_user(db: Session, user: User) -> User:
    """
    Create a new user in the database.

    Args:
    - username (str): The username for the new user.
    - email (str): The email for the new user.
    - hashed_password (str): The hashed password for the new user.
    - db (Session): The database session to use for the query.

    Returns:
    - User: The newly created user object.
    """
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
