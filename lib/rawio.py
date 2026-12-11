# -*- coding: utf-8 -*-
"""原始归档读写：同时认 .json 和 .json.gz。

2026-11-30 起 raw/ 下的文件全部改为明文 .json（不再 gzip），
但历史批次可能仍是 .json.gz，所以读的时候两种都要认。
"""
import gzip
import json
import os

SUFFIXES = (".json", ".json.gz")


def load_rows(path):
    """读一份原始归档（顶层是 env 记录数组），返回 list。"""
    if path.endswith(".json.gz"):
        with gzip.open(path, "rt", encoding="utf-8") as fp:
            return json.load(fp)
    with open(path, encoding="utf-8") as fp:
        return json.load(fp)


def load_json(path):
    """读任意 JSON（含 gz），返回原始对象。"""
    return load_rows(path)


def find_raw_file(dirpath, stem):
    """在 dirpath 下找 <stem>.json 或 <stem>.json.gz，优先明文。"""
    for suf in SUFFIXES:
        p = os.path.join(dirpath, stem + suf)
        if os.path.exists(p):
            return p
    return None


def raw_files(dirpath):
    """列出目录下所有原始归档文件（跳过 _capacity.json 等下划线开头的系统文件）。"""
    if not os.path.isdir(dirpath):
        return []
    out = []
    for fn in sorted(os.listdir(dirpath)):
        if fn.startswith("_"):
            continue
        if fn.endswith(SUFFIXES):
            out.append(os.path.join(dirpath, fn))
    return out


def write_rows(path, rows):
    """写原始归档：一律明文 JSON，缩进 2，便于直接查看/筛选。"""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as fp:
        json.dump(rows, fp, ensure_ascii=False, indent=2)
        fp.write("\n")
    return path
