"""Pytest configuration — sets up sys.path for backend imports."""
import sys
import os

# Add backend package root to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))
