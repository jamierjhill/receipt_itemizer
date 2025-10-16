#!/usr/bin/env python3

"""
WSGI configuration for Receipt Itemizer app on PythonAnywhere

This module contains the WSGI application used by PythonAnywhere to serve your app.
"""

import sys
import os

# Add your project directory to sys.path
project_home = '/home/yourusername/receipt_itemizer'
if project_home not in sys.path:
    sys.path = [project_home] + sys.path

from app import app as application

if __name__ == "__main__":
    application.run()