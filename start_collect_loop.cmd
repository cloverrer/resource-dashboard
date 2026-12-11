@echo off
rem Double-click launcher for the resident collector loop (bypasses PS execution policy).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0run_collect_loop.ps1"
