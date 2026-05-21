"""
data_processor.py
-----------------
Core data processing module for the Real-Time Collaborative Dashboard.

Responsibilities:
  - Read CSV or Excel files using pandas
  - Clean the data (drop empty rows, strip whitespace, normalize column names)
  - Generate a per-column statistical summary report
  - Save the cleaned data as a new CSV file

Author: Python Automation Layer
"""

import os
import re
import logging
from pathlib import Path
from typing import Any

import pandas as pd

# ---------------------------------------------------------------------------
# Logging configuration
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
OUTPUT_DIR = Path(__file__).parent / "processed_output"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

SUPPORTED_EXTENSIONS = {".csv", ".xlsx", ".xls"}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _normalize_column_name(name: str) -> str:
    """Convert a raw column header to snake_case.

    Examples:
        "First Name " -> "first_name"
        "Sales (USD)" -> "sales_usd"
    """
    name = name.strip().lower()
    name = re.sub(r"[^a-z0-9]+", "_", name)  # replace non-alphanumeric runs with _
    name = re.sub(r"_+", "_", name).strip("_")  # collapse consecutive underscores
    return name or "column"


def _read_file(file_path: str) -> pd.DataFrame:
    """Read a CSV or Excel file into a pandas DataFrame.

    Args:
        file_path: Absolute or relative path to the input file.

    Returns:
        Raw DataFrame before any cleaning.

    Raises:
        ValueError: If the file extension is not supported.
        FileNotFoundError: If the file does not exist.
    """
    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(f"File not found: {file_path}")

    ext = path.suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file type '{ext}'. Allowed: {', '.join(SUPPORTED_EXTENSIONS)}"
        )

    logger.info("Reading file: %s", path.name)

    if ext == ".csv":
        # Try common encodings to handle files saved on different OS
        for encoding in ("utf-8", "latin-1", "cp1252"):
            try:
                df = pd.read_csv(path, encoding=encoding)
                logger.info("Parsed CSV with encoding '%s'", encoding)
                return df
            except UnicodeDecodeError:
                continue
        raise ValueError("Unable to decode CSV file — unsupported character encoding.")

    # Excel
    df = pd.read_excel(path, engine="openpyxl")
    logger.info("Parsed Excel file successfully")
    return df


def _clean_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    """Apply a standard cleaning pipeline to a raw DataFrame.

    Steps:
        1. Normalize column names to snake_case
        2. Strip leading/trailing whitespace from string columns
        3. Drop rows that are entirely empty (all NaN)
        4. Reset the index

    Args:
        df: Raw DataFrame from ``_read_file``.

    Returns:
        Cleaned DataFrame.
    """
    logger.info("Starting data cleaning. Shape before: %s", df.shape)

    # 1. Normalize column names
    df.columns = [_normalize_column_name(str(col)) for col in df.columns]

    # 2. Strip whitespace in object (string) columns
    str_cols = df.select_dtypes(include="object").columns
    df[str_cols] = df[str_cols].apply(lambda col: col.str.strip())

    # 3. Drop fully-empty rows
    before_rows = len(df)
    df.dropna(how="all", inplace=True)
    dropped = before_rows - len(df)
    if dropped:
        logger.info("Dropped %d fully-empty rows", dropped)

    # 4. Reset index
    df.reset_index(drop=True, inplace=True)

    logger.info("Cleaning complete. Shape after: %s", df.shape)
    return df


def _build_summary(df: pd.DataFrame) -> dict[str, Any]:
    """Generate a statistical summary report from a cleaned DataFrame.

    For each column the report includes:
      - ``dtype``       : pandas dtype as a string
      - ``row_count``   : total non-null values
      - ``null_count``  : number of NaN / empty values
      - ``min``         : minimum value  (numeric columns only)
      - ``max``         : maximum value  (numeric columns only)
      - ``mean``        : arithmetic mean (numeric columns only)
      - ``median``      : median value   (numeric columns only)
      - ``std_dev``     : standard deviation (numeric columns only)
      - ``unique_count``: number of unique values

    Args:
        df: Cleaned DataFrame.

    Returns:
        Dictionary mapping column names to their stat dicts, plus top-level
        ``total_rows`` and ``total_columns`` keys.
    """
    summary: dict[str, Any] = {
        "total_rows": len(df),
        "total_columns": len(df.columns),
        "columns": {},
    }

    for col in df.columns:
        series = df[col]
        col_stats: dict[str, Any] = {
            "dtype": str(series.dtype),
            "row_count": int(series.count()),
            "null_count": int(series.isna().sum()),
            "unique_count": int(series.nunique()),
        }

        # Numeric-only statistics
        if pd.api.types.is_numeric_dtype(series):
            numeric = series.dropna()
            col_stats.update(
                {
                    "min": round(float(numeric.min()), 4) if len(numeric) else None,
                    "max": round(float(numeric.max()), 4) if len(numeric) else None,
                    "mean": round(float(numeric.mean()), 4) if len(numeric) else None,
                    "median": round(float(numeric.median()), 4) if len(numeric) else None,
                    "std_dev": round(float(numeric.std()), 4) if len(numeric) > 1 else None,
                }
            )
        else:
            col_stats.update(
                {"min": None, "max": None, "mean": None, "median": None, "std_dev": None}
            )

        summary["columns"][col] = col_stats

    return summary


def _save_cleaned_csv(df: pd.DataFrame, original_name: str) -> str:
    """Save the cleaned DataFrame as a CSV file in ``OUTPUT_DIR``.

    The output filename is ``cleaned_<original_stem>.csv``.

    Args:
        df: Cleaned DataFrame to save.
        original_name: Original filename (used to derive the output name).

    Returns:
        Absolute path to the saved CSV file.
    """
    stem = Path(original_name).stem
    output_path = OUTPUT_DIR / f"cleaned_{stem}.csv"
    df.to_csv(output_path, index=False)
    logger.info("Saved cleaned CSV to: %s", output_path)
    return str(output_path)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def process_file(file_path: str) -> dict[str, Any]:
    """Full processing pipeline: read → clean → summarise → save.

    This is the single entry point used by ``api.py``.

    Args:
        file_path: Path to the uploaded CSV or Excel file.

    Returns:
        A dictionary with keys:
          - ``summary``       : statistical report (see ``_build_summary``)
          - ``cleaned_rows``  : list of dicts representing the cleaned data
          - ``output_csv``    : absolute path to the saved cleaned CSV
          - ``original_name`` : base name of the input file

    Raises:
        FileNotFoundError: If the input file does not exist.
        ValueError: If the file type is unsupported or cannot be parsed.
    """
    original_name = Path(file_path).name

    # Step 1: Read
    raw_df = _read_file(file_path)

    # Step 2: Clean
    clean_df = _clean_dataframe(raw_df)

    # Step 3: Summarise
    summary = _build_summary(clean_df)

    # Step 4: Save cleaned CSV
    output_csv = _save_cleaned_csv(clean_df, original_name)

    # Convert DataFrame rows to plain Python objects for JSON serialisation
    cleaned_rows = clean_df.where(pd.notnull(clean_df), None).to_dict(orient="records")

    logger.info(
        "Processing complete | rows=%d cols=%d",
        summary["total_rows"],
        summary["total_columns"],
    )

    return {
        "original_name": original_name,
        "summary": summary,
        "cleaned_rows": cleaned_rows,
        "output_csv": output_csv,
    }
