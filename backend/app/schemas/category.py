from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

CategoryType = Literal["income", "expense"]
CategoryName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
HexColor = Annotated[str, Field(pattern=r"^#[0-9a-fA-F]{6}$")]


class CategoryCreate(BaseModel):
    name: CategoryName
    type: CategoryType
    color: HexColor = "#6366f1"
    icon: str = Field(default="tag", max_length=40)


class CategoryUpdate(BaseModel):
    name: CategoryName
    color: HexColor
    icon: str = Field(max_length=40)


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    type: str
    color: str
    icon: str
    is_default: bool
    created_at: datetime
