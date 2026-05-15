import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from ml_engine import _predict_sync

try:
    res = _predict_sync("RELIANCE")
    print(res)
except Exception as e:
    import traceback
    traceback.print_exc()
