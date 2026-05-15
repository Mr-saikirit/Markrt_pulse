import sys
import os
import traceback
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from ml_engine import _load_models

try:
    res = _load_models()
    print("Loaded?", res)
except Exception as e:
    with open('load_error.log', 'w') as f:
        traceback.print_exc(file=f)
    print("Wrote stacktrace to load_error.log")
