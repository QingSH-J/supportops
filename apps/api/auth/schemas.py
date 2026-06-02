from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional

class UserCreate(BaseModel):
    """
    Schema for creating a new user.
     - username: The unique username for the user.
     - email: The user's email address.
     - password: The user's password (will be hashed before storage).
    """
    username : str
    email    : EmailStr
    password : str


class UserLogin(BaseModel):
    """
    Schema for user login.
     - email: The email of the user trying to log in.
     - password: The password of the user trying to log in.
    """
    email : EmailStr
    password : str


class UserResponse(BaseModel):
    """
    Schema for user response data.
     - id: The unique identifier of the user.
     - username: The username of the user.
     - email: The email address of the user.
     - is_active: Whether the user's account is active.
     - created_at: The timestamp when the user was created.
     - updated_at: The timestamp when the user was last updated.
    """
    id : int
    username : str
    email : EmailStr
    is_active : bool
    created_at : datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    """
    Schema for authentication token response.
     - access_token: The JWT access token for the authenticated user.
     - token_type: The type of the token (e.g., "bearer").
    """
    access_token : str
    token_type : str = "bearer"


class TokenData(BaseModel):
    """
    Schema for token data extracted from JWT.
     - username: The unique username of the user associated with the token.
    """
    username : Optional[str] = None