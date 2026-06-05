from dataclasses import dataclass
from io import BytesIO
from pypdf import PdfReader

@dataclass
class ParsePage:
    page_number: int
    text: str

def parse_pdf(file_bytes: bytes) -> list[ParsePage]:
    """
    Parse a PDF file and extract text content from each page.

    Args:
        file_bytes (bytes): The raw bytes of the PDF file.
    Returns:
        list[ParsePage]: A list of ParsePage objects containing page numbers and their corresponding text
    """

    reader = PdfReader(BytesIO(file_bytes))
    pages : list[ParsePage] = []
    for i, page in enumerate(reader.pages):
        text = page.extract_text() or ""
        text = " ".join(text.split())

        if text:
            pages.append(ParsePage(page_number=i + 1, text=text))
    
    return pages
