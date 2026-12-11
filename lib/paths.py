# -*- coding: utf-8 -*-
"""项目路径约定：所有落盘位置都从本文件取，脚本不再写死相对路径。

    resource-dashboard/
    ├── collect_day.py / emit_archive_js.py / agg_projects.py / retry_cluster.py
    ├── lib/            ← 本文件
    ├── config/         ← 社区↔仓库映射等静态配置
    ├── tools/          ← 探针与校验脚本
    └── out/
        ├── raw/<date>/       原始层（不提交）：<cluster>.json / _capacity.json / _day.json(天级归档)
        ├── archive/<YYYY>/<YYYY-MM>/<date>.js   页面数据包（入库/上传）
        ├── parts/      ← 旧聚合分片
        ├── work/       ← 试验/临时产物
        └── logs/
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out")

RAW_DIR = os.path.join(OUT, "raw")
ARCHIVE_DIR = os.path.join(OUT, "archive")
PARTS_DIR = os.path.join(OUT, "parts")
WORK_DIR = os.path.join(OUT, "work")
LOG_DIR = os.path.join(OUT, "logs")
TOOLS_DIR = os.path.join(ROOT, "tools")
CONFIG_DIR = os.path.join(ROOT, "config")
COMMUNITY_MAP = os.path.join(CONFIG_DIR, "community_repos.json")


def archive_path(date_str, tag):
    """out/archive/2026/2026-11/2026-11-30_1600-1630.json"""
    return os.path.join(ARCHIVE_DIR, date_str[:4], date_str[:7], "%s.json" % tag)


def raw_tag_dir(date_str):
    """out/raw/2026-11-30"""
    return os.path.join(RAW_DIR, date_str)


def day_json_path(date_str):
    """out/raw/2026-11-30/_day.json —— 天级归档（原始层，不入库）"""
    return os.path.join(RAW_DIR, date_str, "_day.json")
