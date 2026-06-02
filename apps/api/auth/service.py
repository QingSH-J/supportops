from sqlalchemy.orm import Session

from apps.api.auth.schemas import UserCreate, UserLogin
from apps.api.auth.models import User
from apps.api.auth.dependencies import hash_password, verify_password, create_access_token
from apps.api.auth.repository import create_user, get_user_by_username, get_user_by_email

def register_user(db: Session, payload: UserCreate) -> User:
    """
    Register a new user in the system.

    Args:
        db (Session): The database session to use for the query.
        payload (UserCreate): The user creation data.

    Returns:
        User: The newly created user object.
    """
    existing_user = get_user_by_username(username=payload.username, db=db) or get_user_by_email(email=payload.email, db=db)
    if existing_user:
        raise ValueError("Username or email already exists")
    


    hashed_password = hash_password(payload.password)
    user = User(username=payload.username, email=payload.email, hashed_password=hashed_password)
    return create_user(db=db, user=user)


def authenticate_user(db: Session, payload: UserLogin) -> User:
    """
    Verify a login payload against the stored credentials.

    Args:
        db (Session): The database session to use for the query.
        payload (UserLogin): The login credentials (email + password).

    Returns:
        User: The authenticated user.

    Raises:
        ValueError: If the email is unknown or the password does not match.
    """
    user = get_user_by_email(email=payload.email, db=db)
    if not user or not verify_password(payload.password, user.hashed_password):
        raise ValueError("Invalid email or password")
    return user


def login_user(db: Session, payload: UserLogin) -> str:
    """
    Authenticate a user and issue a JWT access token.

    Args:
        db (Session): The database session to use for the query.
        payload (UserLogin): The login credentials (email + password).

    Returns:
        str: A signed JWT access token whose `sub` claim is the username.
    """
    user = authenticate_user(db=db, payload=payload)
    return create_access_token({"sub": user.username})
