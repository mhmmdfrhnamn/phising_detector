"""PhishGuard backend package."""
import sys
from pathlib import Path

# Make the shared feature extractor (ml/src/features.py) importable so that
# training and inference use exactly the same code.
ROOT_DIR = Path(__file__).resolve().parents[2]
_ML_SRC = ROOT_DIR / "ml" / "src"
if str(_ML_SRC) not in sys.path:
    sys.path.insert(0, str(_ML_SRC))
