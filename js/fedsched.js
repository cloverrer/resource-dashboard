/* 由 tools/build_fedsched.py 生成，请勿手改；数据源 config/fedsched/federation-*.yaml */
window.RESOURCE_FEDSCHED = {
 "meta": {
  "generatedAt": "2026-12-25 14:36:42",
  "files": [
   "federation-a2-1980.yaml",
   "federation-a3-n.yaml",
   "federation-a5.yaml"
  ],
  "feds": 3,
  "members": 14,
  "scaleSets": 333,
  "memberPool": {
   "ascend-hk-001": "hk-001",
   "karc": "sz-lab",
   "wlcb-001": "wlcb-001",
   "gy-001": "gy-001",
   "aiframework": "aiframework-hb3",
   "cn12-001": "cn12-001",
   "mind-third-ci": "verl-hb3",
   "openmerlin-guiyang-004": "gy-004",
   "openmerlin-guiyang-005": "gy-005",
   "sh-001": "sh-001",
   "sh-002": "sh-002",
   "wlcb-002": "wlcb-002"
  },
  "chipModel": {
   "910B1": [
    "Ascend 910B1"
   ],
   "910B2": [
    "Ascend 910B2"
   ],
   "910B3": [
    "Ascend 910B3"
   ],
   "910B4": [
    "Ascend 910B4"
   ],
   "910B4-1": [
    "Ascend 910B4"
   ],
   "Ascend950PR": [
    "Ascend 950 PR"
   ],
   "Ascend950DT": [
    "Ascend 950 DT"
   ]
  },
  "labelRules": [
   {
    "id": "a3-800i-dyn",
    "desc": "a3 800I 池动态标签 linux-aarch64-a3-800i-<卡数>[-<集群>]-<随机串>",
    "re": "^linux-aarch64-a3-800i-(\\d+)(?:-[a-z0-9][a-z0-9-]*)?-[a-z0-9]{5}$",
    "to": "linux-aarch64-a3-800i-feds-{u}",
    "units": [
     2,
     4,
     8,
     16
    ],
    "note": "800i 多项目合用的泛 scaleSet（成员池 aiframework-hb3 / cn12-001 / verl-hb3，机型 800I/800T）"
   },
   {
    "id": "a3-800t-dyn",
    "desc": "a3 800T 池动态标签 linux-aarch64-a3-800t-<卡数>[-<集群>]-<随机串>",
    "re": "^linux-aarch64-a3-800t-(\\d+)(?:-[a-z0-9][a-z0-9-]*)?-[a-z0-9]{5}$",
    "to": "linux-aarch64-a3-800t-sglang-feds-{u}",
    "units": [
     2,
     4,
     8,
     16
    ],
    "note": "800t 泛 scaleSet（成员池 gy-004 / gy-005）"
   },
   {
    "id": "a3-dyn",
    "desc": "a3 泛池动态标签 linux-aarch64-a3-<卡数>-<集群>-<随机串>",
    "re": "^linux-aarch64-a3-(\\d+)(?:-[a-z0-9][a-z0-9-]*)?-[a-z0-9]{5}$",
    "to": "linux-aarch64-a3-verl-feds-{u}",
    "units": [
     2,
     4,
     8,
     16
    ],
    "note": "a3 泛池里成员池最全的一档（aiframework-hb3 / cn12-001 / verl-hb3 / gy-004 / gy-005 / sz-lab）"
   },
   {
    "id": "a2-dyn",
    "desc": "a2 动态标签 linux-aarch64-a2-<卡数>[-<集群>]-<随机串>",
    "re": "^linux-aarch64-a2-(\\d+)(?:-[a-z0-9][a-z0-9-]*)?-[a-z0-9]{5}$",
    "to": "linux-aarch64-a2-fed-{u}",
    "units": [
     1,
     2,
     4,
     8
    ],
    "note": "a2 泛 scaleSet（机型 910B1/B3/B4，成员池 hk-001 / sz-lab / wlcb-001 / gy-001）"
   },
   {
    "id": "a5-x86-dyn",
    "desc": "a5 amd64 动态标签 linux-amd64-a5-<卡数>[-<集群>]-<随机串>",
    "re": "^linux-amd64-a5-(\\d+)(?:-[a-z0-9][a-z0-9-]*)?-[a-z0-9]{5}$",
    "to": "default-a5-x86-{u}",
    "units": [
     1,
     2,
     4,
     8
    ],
    "note": "a5 x86 默认档（成员池 sh-002）"
   },
   {
    "id": "a5-arm64-dyn",
    "desc": "a5 arm64 动态标签 linux-aarch64-a5-<卡数>[-<集群>]-<随机串>",
    "re": "^linux-aarch64-a5-(\\d+)(?:-[a-z0-9][a-z0-9-]*)?-[a-z0-9]{5}$",
    "to": "default-a5-arm64-{u}",
    "units": [
     1,
     2,
     4,
     8
    ],
    "note": "a5 arm64 默认档（成员池 sh-001，配置只选 Ascend950PR；sh-001 的 950DT 节点按 ADR-0058 不计入，若这些节点有卡会落在「不可达」列，属配置口径而非判定错误）"
   },
   {
    "id": "ascend-sglang-dyn",
    "desc": "多机 sglang 作业标签 ascend-<作业id>-<随机串>-sglang-<node|decode|prefill>-<序号>",
    "re": "^ascend-\\d+-[a-z0-9]+-sglang-(?:node|decode|prefill)-\\d+$",
    "to": "linux-aarch64-a3-800t-ascend-sglang-feds-16",
    "units": null,
    "note": "实测全部 16 卡、落在 gy-004 的 910C，对应 800t 的 ascend-sglang 档（成员池 gy-004 / gy-005）"
   }
  ],
  "note": "资源可达性完全由联邦配置决定：标签=scaleSet -> members+nodeSelector -> 资源池+机型 -> capacity_5min.nodes；动态标签（随机后缀 / 作业 id）先按 meta.labelRules 归一化到标准 scaleSet 再走同一套判定"
 },
 "feds": {
  "a2-1980": {
   "name": "a2-1980",
   "npuType": "huawei.com/ascend-1980",
   "policy": "fifo-reserve-node",
   "file": "federation-a2-1980.yaml",
   "family": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ]
  },
  "a3-n": {
   "name": "a3-n",
   "npuType": "huawei.com/ascend-1980",
   "policy": "fair-share-reserve-node",
   "file": "federation-a3-n.yaml",
   "family": [
    "910C-800I",
    "910C-800T"
   ]
  },
  "a5": {
   "name": "a5",
   "npuType": "huawei.com/npu",
   "policy": "fair-share-reserve-node",
   "file": "federation-a5.yaml",
   "family": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ]
  }
 },
 "members": {
  "a2-1980": {
   "ascend-hk-001": {
    "name": "ascend-hk-001",
    "pool": "hk-001",
    "npuLabel": "accelerator/huawei-npu",
    "npuResource": "huawei.com/ascend-1980",
    "preference": "primary",
    "sel": null,
    "models": [
     "Ascend 910B1",
     "Ascend 910B2",
     "Ascend 910B3",
     "Ascend 910B4"
    ]
   },
   "karc": {
    "name": "karc",
    "pool": "sz-lab",
    "npuLabel": "node.kubernetes.io/npu.chip.name",
    "npuResource": "huawei.com/ascend-1980",
    "preference": "primary",
    "sel": {
     "device-model": "Atlas-800T-A2"
    },
    "models": [
     "Ascend 910B1",
     "Ascend 910B2",
     "Ascend 910B3",
     "Ascend 910B4"
    ]
   },
   "wlcb-001": {
    "name": "wlcb-001",
    "pool": "wlcb-001",
    "npuLabel": "accelerator/huawei-npu",
    "npuResource": "huawei.com/ascend-1980",
    "preference": "primary",
    "sel": null,
    "models": [
     "Ascend 910B1",
     "Ascend 910B2",
     "Ascend 910B3",
     "Ascend 910B4"
    ]
   },
   "gy-001": {
    "name": "gy-001",
    "pool": "gy-001",
    "npuLabel": "accelerator/huawei-npu",
    "npuResource": "huawei.com/ascend-1980",
    "preference": "fallback",
    "sel": null,
    "models": [
     "Ascend 910B1",
     "Ascend 910B2",
     "Ascend 910B3",
     "Ascend 910B4"
    ]
   }
  },
  "a3-n": {
   "aiframework": {
    "name": "aiframework",
    "pool": "aiframework-hb3",
    "npuLabel": "accelerator/huawei-npu",
    "npuResource": "huawei.com/ascend-1980",
    "preference": "primary",
    "sel": null,
    "models": [
     "910C-800I",
     "910C-800T"
    ]
   },
   "cn12-001": {
    "name": "cn12-001",
    "pool": "cn12-001",
    "npuLabel": "accelerator/huawei-npu",
    "npuResource": "huawei.com/ascend-1980",
    "preference": "primary",
    "sel": null,
    "models": [
     "910C-800I",
     "910C-800T"
    ]
   },
   "mind-third-ci": {
    "name": "mind-third-ci",
    "pool": "verl-hb3",
    "npuLabel": "accelerator/huawei-npu",
    "npuResource": "huawei.com/ascend-1980",
    "preference": "primary",
    "sel": null,
    "models": [
     "910C-800I",
     "910C-800T"
    ]
   },
   "openmerlin-guiyang-004": {
    "name": "openmerlin-guiyang-004",
    "pool": "gy-004",
    "npuLabel": "accelerator/huawei-npu",
    "npuResource": "huawei.com/ascend-1980",
    "preference": "fallback",
    "sel": null,
    "models": [
     "910C-800I",
     "910C-800T"
    ]
   },
   "openmerlin-guiyang-005": {
    "name": "openmerlin-guiyang-005",
    "pool": "gy-005",
    "npuLabel": "accelerator/huawei-npu",
    "npuResource": "huawei.com/ascend-1980",
    "preference": "fallback",
    "sel": null,
    "models": [
     "910C-800I",
     "910C-800T"
    ]
   },
   "karc": {
    "name": "karc",
    "pool": "sz-lab",
    "npuLabel": "device-model",
    "npuResource": "huawei.com/ascend-1980",
    "preference": "primary",
    "sel": {
     "device-model": "Atlas-800T-A3"
    },
    "models": [
     "910C-800T"
    ]
   }
  },
  "a5": {
   "sh-001": {
    "name": "sh-001",
    "pool": "sh-001",
    "npuLabel": "node.kubernetes.io/npu.chip.name",
    "npuResource": "huawei.com/npu",
    "preference": "primary",
    "sel": {
     "node.kubernetes.io/npu.chip.name": "Ascend950PR"
    },
    "models": [
     "Ascend 950 PR"
    ]
   },
   "sh-002": {
    "name": "sh-002",
    "pool": "sh-002",
    "npuLabel": "node.kubernetes.io/npu.chip.name",
    "npuResource": "huawei.com/npu",
    "preference": "primary",
    "sel": null,
    "models": [
     "Ascend 950 DT",
     "Ascend 950 PR"
    ]
   },
   "wlcb-002": {
    "name": "wlcb-002",
    "pool": "wlcb-002",
    "npuLabel": "node.kubernetes.io/npu.chip.name",
    "npuResource": "huawei.com/npu",
    "preference": "primary",
    "sel": null,
    "models": [
     "Ascend 950 DT",
     "Ascend 950 PR"
    ]
   },
   "karc": {
    "name": "karc",
    "pool": "sz-lab",
    "npuLabel": "node.kubernetes.io/npu.chip.name",
    "npuResource": "huawei.com/npu",
    "preference": "primary",
    "sel": {
     "accelerator-model": "Ascend-950",
     "kubernetes.io/arch": "arm64"
    },
    "models": [
     "Ascend 950 DT",
     "Ascend 950 PR"
    ]
   }
  }
 },
 "scaleSets": {
  "linux-aarch64-a2-test-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-lab-a2",
   "family": "a2-1980",
   "units": 1,
   "members": null,
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-test-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-lab-a2",
   "family": "a2-1980",
   "units": 2,
   "members": null,
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": null,
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": null,
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": null,
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": null,
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-swift-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-swift-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-swift-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-swift-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-llamafactory-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-llamafactory-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-llamafactory-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-llamafactory-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-fla-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-fla-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-fla-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-fla-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-mojo-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2-mojo-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2-mojo-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2-mojo-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2-triton-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B1"
   },
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "linux-aarch64-a2-triton-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B1"
   },
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "linux-aarch64-a2-triton-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B1"
   },
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "linux-aarch64-a2-triton-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B1"
   },
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "linux-aarch64-a2-verl-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-verl-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-verl-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-verl-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-karc-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b3",
   "units": 1,
   "members": [
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-karc-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b3",
   "units": 2,
   "members": [
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-karc-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b3",
   "units": 4,
   "members": [
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-karc-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b3",
   "units": 8,
   "members": [
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-nightly-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b3-nightly",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-nightly-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b3-nightly",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-nightly-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b3-nightly",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-nightly-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b3-nightly",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b1b3-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B2",
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b1b3-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B2",
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b1b3-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B2",
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b1b3-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B2",
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b1-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B1"
   },
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "linux-aarch64-a2b1-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B1"
   },
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "linux-aarch64-a2b1-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B1"
   },
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "linux-aarch64-a2b1-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B1"
   },
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-omni-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-omni-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-omni-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-omni-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-omni-karc-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b4-omni-karc",
   "units": 1,
   "members": [
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-omni-karc-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b4-omni-karc",
   "units": 2,
   "members": [
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-omni-karc-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b4-omni-karc",
   "units": 4,
   "members": [
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-omni-karc-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2b4-omni-karc",
   "units": 8,
   "members": [
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-omni-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B2",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-omni-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B2",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-omni-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B2",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-omni-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B2",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-mooncake-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-mooncake-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-mooncake-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-sglang-omni-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-sglang-omni-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-sglang-omni-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-sglang-omni-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-uni-agent-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-uni-agent-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-uni-agent-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-uni-agent-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-verl-speco-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2-verl-speco-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2-verl-speco-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2-verl-speco-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-verl-speco-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-verl-speco-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-verl-speco-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b3-verl-speco-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-recipes-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-recipes-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-recipes-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2b4-recipes-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-smoke-fed-1": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-smoke-fed-2": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-smoke-fed-4": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "linux-aarch64-a2-smoke-fed-8": {
   "fed": "a2-1980",
   "ns": "arc-fedsched-a2",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "ascend-hk-001",
    "wlcb-001",
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3",
     "910B4",
     "910B4-1"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "default-npu-1": {
   "fed": "a2-1980",
   "ns": "argo",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "gy-001",
    "wlcb-001",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "default-npu-2": {
   "fed": "a2-1980",
   "ns": "argo",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "gy-001",
    "wlcb-001",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "default-npu-4": {
   "fed": "a2-1980",
   "ns": "argo",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "gy-001",
    "wlcb-001",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "default-npu-8": {
   "fed": "a2-1980",
   "ns": "argo",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "gy-001",
    "wlcb-001",
    "ascend-hk-001",
    "karc"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "default-910B3-2": {
   "fed": "a2-1980",
   "ns": "argo",
   "family": "910B3",
   "units": 2,
   "members": [
    "wlcb-001",
    "ascend-hk-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "default-910B3-8": {
   "fed": "a2-1980",
   "ns": "argo",
   "family": "910B3",
   "units": 8,
   "members": [
    "wlcb-001",
    "ascend-hk-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "default-b4-1": {
   "fed": "a2-1980",
   "ns": "argo",
   "family": "910B4",
   "units": 1,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B4"
   },
   "models": [
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B4"
     ]
    }
   ]
  },
  "drivingsdk-npu-1": {
   "fed": "a2-1980",
   "ns": "drivingsdk",
   "family": "910B1",
   "units": 1,
   "members": [
    "gy-001",
    "wlcb-001",
    "ascend-hk-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3"
     ]
    }
   ]
  },
  "fsdpturbo-npu-8": {
   "fed": "a2-1980",
   "ns": "fsdpturbo",
   "family": "910B1",
   "units": 8,
   "members": [
    "gy-001",
    "wlcb-001",
    "ascend-hk-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": [
     "910B1",
     "910B3"
    ]
   },
   "models": [
    "Ascend 910B1",
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B3"
     ]
    }
   ]
  },
  "fsdptraining-npu-8": {
   "fed": "a2-1980",
   "ns": "fsdptraining",
   "family": "910B3",
   "units": 8,
   "members": [
    "wlcb-001",
    "ascend-hk-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "megatronAdaptor-npu-8": {
   "fed": "a2-1980",
   "ns": "megatronadaptor",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "gy-001",
    "wlcb-001",
    "ascend-hk-001",
    "karc"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "mindspeed-npu-8": {
   "fed": "a2-1980",
   "ns": "mindspeed",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "gy-001",
    "wlcb-001",
    "ascend-hk-001",
    "karc"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "llm-npu-8": {
   "fed": "a2-1980",
   "ns": "mindspeed-llm",
   "family": "910B1",
   "units": 8,
   "members": [
    "gy-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B1"
   },
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "mm-npu-4": {
   "fed": "a2-1980",
   "ns": "mindspeed-mm",
   "family": "910B3",
   "units": 4,
   "members": [
    "wlcb-001",
    "ascend-hk-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "mm-npu-8": {
   "fed": "a2-1980",
   "ns": "mindspeed-mm",
   "family": "910B3",
   "units": 8,
   "members": [
    "wlcb-001",
    "ascend-hk-001",
    "karc"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "mindspeed-ops-npu-1": {
   "fed": "a2-1980",
   "ns": "mindspeed-ops",
   "family": "910B3",
   "units": 1,
   "members": [
    "wlcb-001",
    "ascend-hk-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "msmodelslim-npu-2": {
   "fed": "a2-1980",
   "ns": "mindstudio",
   "family": "910B1",
   "units": 2,
   "members": [
    "gy-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "speculators-npu-2": {
   "fed": "a2-1980",
   "ns": "mindstudio",
   "family": "910B3",
   "units": 2,
   "members": [
    "wlcb-001",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "multimodalsdk-npu-1": {
   "fed": "a2-1980",
   "ns": "multimodalsdk",
   "family": "910B1",
   "units": 1,
   "members": [
    "gy-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "ragsdk-npu-1": {
   "fed": "a2-1980",
   "ns": "ragsdk",
   "family": "910B1",
   "units": 1,
   "members": [
    "gy-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1"
     ]
    }
   ]
  },
  "slime-ascend-npu-8": {
   "fed": "a2-1980",
   "ns": "slime-ascend",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "gy-001",
    "wlcb-001",
    "ascend-hk-001",
    "karc"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "gy-001",
     "member": "gy-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "mindspeed-bridge-npu-8": {
   "fed": "a2-1980",
   "ns": "mindspeed-bridge",
   "family": "910B3",
   "units": 8,
   "members": [
    "wlcb-001",
    "ascend-hk-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B3"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "pytest-npu-1": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "wlcb-001",
    "karc",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-npu-2": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "wlcb-001",
    "karc",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-npu-4": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "wlcb-001",
    "karc",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-npu-8": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "wlcb-001",
    "karc",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-a2-1": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "a2-1980",
   "units": 1,
   "members": [
    "wlcb-001",
    "karc",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-a2-2": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "a2-1980",
   "units": 2,
   "members": [
    "wlcb-001",
    "karc",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-a2-4": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "a2-1980",
   "units": 4,
   "members": [
    "wlcb-001",
    "karc",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-a2-8": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "a2-1980",
   "units": 8,
   "members": [
    "wlcb-001",
    "karc",
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    },
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-hccl-a2-8": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "hccl-a2",
   "units": 8,
   "members": [
    "wlcb-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "wlcb-001",
     "member": "wlcb-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-atb-hk-a2-2": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "atb-hk-a2",
   "units": 2,
   "members": [
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-atb-hk-a2-8": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "atb-hk-a2",
   "units": 8,
   "members": [
    "ascend-hk-001"
   ],
   "sel": null,
   "models": [
    "Ascend 910B1",
    "Ascend 910B2",
    "Ascend 910B3",
    "Ascend 910B4"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B1",
      "Ascend 910B2",
      "Ascend 910B3",
      "Ascend 910B4"
     ]
    }
   ]
  },
  "pytest-a2b3-1": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "910B3",
   "units": 1,
   "members": [
    "ascend-hk-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "pytest-a2b3-2": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "910B3",
   "units": 2,
   "members": [
    "ascend-hk-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "pytest-a2b3-4": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "910B3",
   "units": 4,
   "members": [
    "ascend-hk-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "pytest-a2b3-8": {
   "fed": "a2-1980",
   "ns": "pytest",
   "family": "910B3",
   "units": 8,
   "members": [
    "ascend-hk-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "910B3"
   },
   "models": [
    "Ascend 910B3"
   ],
   "rules": [
    {
     "pool": "hk-001",
     "member": "ascend-hk-001",
     "models": [
      "Ascend 910B3"
     ]
    }
   ]
  },
  "linux-aarch64-a3-vllm-ascend-fed-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-vllm-ascend-fed-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-vllm-ascend-fed-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-vllm-ascend-fed-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-ascend-sglang-fed-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-ascend-sglang-fed-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-ascend-sglang-fed-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-ascend-sglang-fed-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sglang-fed-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sglang-fed-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sglang-fed-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sglang-fed-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sglang-pri-fed-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sglang-pri-fed-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sglang-pri-fed-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sglang-pri-fed-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sgl-kernel-fed-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sgl-kernel-fed-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sgl-kernel-fed-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-sgl-kernel-fed-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-verl-recipe-fed-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-verl-recipe-fed-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-verl-recipe-fed-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-verl-recipe-fed-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-triton-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-triton-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-triton-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-triton-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-triton-test-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-test",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-triton-karc-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 2,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-triton-karc-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 4,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-triton-karc-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 8,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-triton-karc-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 16,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-ascend-sglang-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-ascend-sglang-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-ascend-sglang-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-ascend-sglang-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-pri-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-pri-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-pri-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-pri-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-karc-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 2,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-karc-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 4,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-karc-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 8,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sglang-karc-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 16,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sgl-kernel-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sgl-kernel-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sgl-kernel-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sgl-kernel-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-sgl-kernel-test-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-test",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-pytorch-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-pytorch-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-pytorch-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-pytorch-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-pytorch-test-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-test",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-pytorch-karc-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 2,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-pytorch-karc-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 4,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-pytorch-karc-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 8,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-pytorch-karc-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 16,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-verl-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-verl-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-verl-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-verl-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-verl-karc-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 2,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-verl-karc-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 4,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-verl-karc-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 8,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-verl-karc-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 16,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-verl-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-verl-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-verl-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-verl-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci",
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005",
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-ascend-docs-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-ascend-docs-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-ascend-docs-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-ascend-docs-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-tilelang-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-tilelang-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-tilelang-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-tilelang-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-tilelang-test-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-test",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-areal-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-areal-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-areal-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-areal-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-areal-test-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-test",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-roll-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-roll-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-roll-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-roll-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-roll-test-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-test",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-mojo-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-mojo-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-mojo-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-mojo-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-mojo-test-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-test",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-mooncake-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-mooncake-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-mooncake-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-mooncake-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-mooncake-test-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-test",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-ascend-sglang-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-ascend-sglang-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-ascend-sglang-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-ascend-sglang-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sglang-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sglang-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sglang-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sglang-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sglang-pri-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sglang-pri-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sglang-pri-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sglang-pri-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sgl-kernel-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sgl-kernel-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sgl-kernel-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-sgl-kernel-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "openmerlin-guiyang-004",
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-004",
     "member": "openmerlin-guiyang-004",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-high-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-high-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-high-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-high-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-nightly-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-nightly-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-nightly-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-feds-nightly-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-karc-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 2,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-karc-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 4,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-karc-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 8,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-karc-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n-karc",
   "units": 16,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-recipes-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-recipes-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-recipes-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800i-recipes-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-vllm-ascend-feds-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-vllm-ascend-feds-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-vllm-ascend-feds-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-vllm-ascend-feds-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-feds-nightly-2": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 2,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-feds-nightly-4": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 4,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-feds-nightly-8": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 8,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a3-800t-feds-nightly-16": {
   "fed": "a3-n",
   "ns": "arc-fedsched-a3-n",
   "family": "a3-n",
   "units": 16,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-800i-1": {
   "fed": "a3-n",
   "ns": "pytest-800i",
   "family": "a3-n",
   "units": 1,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-800i-2": {
   "fed": "a3-n",
   "ns": "pytest-800i",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-800i-4": {
   "fed": "a3-n",
   "ns": "pytest-800i",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-800i-8": {
   "fed": "a3-n",
   "ns": "pytest-800i",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-800i-16": {
   "fed": "a3-n",
   "ns": "pytest-800i",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001",
    "mind-third-ci"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "verl-hb3",
     "member": "mind-third-ci",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-a3-1": {
   "fed": "a3-n",
   "ns": "pytest-a3",
   "family": "a3-n",
   "units": 1,
   "members": [
    "aiframework",
    "cn12-001"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-a3-2": {
   "fed": "a3-n",
   "ns": "pytest-a3",
   "family": "a3-n",
   "units": 2,
   "members": [
    "aiframework",
    "cn12-001"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-a3-4": {
   "fed": "a3-n",
   "ns": "pytest-a3",
   "family": "a3-n",
   "units": 4,
   "members": [
    "aiframework",
    "cn12-001"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-a3-8": {
   "fed": "a3-n",
   "ns": "pytest-a3",
   "family": "a3-n",
   "units": 8,
   "members": [
    "aiframework",
    "cn12-001"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-a3-16": {
   "fed": "a3-n",
   "ns": "pytest-a3",
   "family": "a3-n",
   "units": 16,
   "members": [
    "aiframework",
    "cn12-001"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "aiframework-hb3",
     "member": "aiframework",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    },
    {
     "pool": "cn12-001",
     "member": "cn12-001",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-800t-1": {
   "fed": "a3-n",
   "ns": "pytest-800t",
   "family": "a3-n",
   "units": 1,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-800t-2": {
   "fed": "a3-n",
   "ns": "pytest-800t",
   "family": "a3-n",
   "units": 2,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-800t-4": {
   "fed": "a3-n",
   "ns": "pytest-800t",
   "family": "a3-n",
   "units": 4,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-800t-8": {
   "fed": "a3-n",
   "ns": "pytest-800t",
   "family": "a3-n",
   "units": 8,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "pytest-800t-16": {
   "fed": "a3-n",
   "ns": "pytest-800t",
   "family": "a3-n",
   "units": 16,
   "members": [
    "openmerlin-guiyang-005"
   ],
   "sel": null,
   "models": [
    "910C-800I",
    "910C-800T"
   ],
   "rules": [
    {
     "pool": "gy-005",
     "member": "openmerlin-guiyang-005",
     "models": [
      "910C-800I",
      "910C-800T"
     ]
    }
   ]
  },
  "linux-aarch64-a5-fed-1": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 1,
   "members": [
    "sh-001"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "linux-aarch64-a5-fed-2": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 2,
   "members": [
    "sh-001"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "linux-aarch64-a5-fed-4": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 4,
   "members": [
    "sh-001"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "linux-aarch64-a5-fed-8": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 8,
   "members": [
    "sh-001"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-950dt-fed-1": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 1,
   "members": [
    "wlcb-002"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "Ascend950DT"
   },
   "models": [
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "wlcb-002",
     "member": "wlcb-002",
     "models": [
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-950pr-fed-1": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 1,
   "members": [
    "sh-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "Ascend950PR"
   },
   "models": [
    "Ascend 950 PR"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-950dt-fed-2": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 2,
   "members": [
    "wlcb-002"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "Ascend950DT"
   },
   "models": [
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "wlcb-002",
     "member": "wlcb-002",
     "models": [
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-950pr-fed-2": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 2,
   "members": [
    "sh-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "Ascend950PR"
   },
   "models": [
    "Ascend 950 PR"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-950dt-fed-4": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 4,
   "members": [
    "wlcb-002"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "Ascend950DT"
   },
   "models": [
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "wlcb-002",
     "member": "wlcb-002",
     "models": [
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-950pr-fed-4": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 4,
   "members": [
    "sh-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "Ascend950PR"
   },
   "models": [
    "Ascend 950 PR"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-950dt-fed-8": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 8,
   "members": [
    "wlcb-002"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "Ascend950DT"
   },
   "models": [
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "wlcb-002",
     "member": "wlcb-002",
     "models": [
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-950pr-fed-8": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 8,
   "members": [
    "sh-001"
   ],
   "sel": {
    "node.kubernetes.io/npu.chip.name": "Ascend950PR"
   },
   "models": [
    "Ascend 950 PR"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-fed-1": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 1,
   "members": [
    "wlcb-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "wlcb-002",
     "member": "wlcb-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-fed-2": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 2,
   "members": [
    "wlcb-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "wlcb-002",
     "member": "wlcb-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-fed-4": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 4,
   "members": [
    "wlcb-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "wlcb-002",
     "member": "wlcb-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-aarch64-a5-vllm-ascend-fed-8": {
   "fed": "a5",
   "ns": "arc-fedsched-a5-vllm",
   "family": "a5",
   "units": 8,
   "members": [
    "wlcb-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "wlcb-002",
     "member": "wlcb-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-mooncake-fed-2": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 2,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-mooncake-fed-4": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 4,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-mooncake-fed-8": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 8,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-sglang-pri-fed-1": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 1,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-sglang-pri-fed-2": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 2,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-sglang-pri-fed-4": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 4,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-sglang-pri-fed-8": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 8,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-fla-fed-1": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 1,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-fla-fed-2": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 2,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-fla-fed-4": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 4,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "linux-amd64-a5-fla-fed-8": {
   "fed": "a5",
   "ns": "arc-fedsched-a5",
   "family": "a5",
   "units": 8,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "default-a5-x86-1": {
   "fed": "a5",
   "ns": "a5-argo",
   "family": "a5",
   "units": 1,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "default-a5-x86-2": {
   "fed": "a5",
   "ns": "a5-argo",
   "family": "a5",
   "units": 2,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "default-a5-x86-4": {
   "fed": "a5",
   "ns": "a5-argo",
   "family": "a5",
   "units": 4,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "default-a5-x86-8": {
   "fed": "a5",
   "ns": "a5-argo",
   "family": "a5",
   "units": 8,
   "members": [
    "sh-002"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-002",
     "member": "sh-002",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "default-a5-arm64-1": {
   "fed": "a5",
   "ns": "a5-argo",
   "family": "a5",
   "units": 1,
   "members": [
    "sh-001"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "default-a5-arm64-2": {
   "fed": "a5",
   "ns": "a5-argo",
   "family": "a5",
   "units": 2,
   "members": [
    "sh-001"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "default-a5-arm64-4": {
   "fed": "a5",
   "ns": "a5-argo",
   "family": "a5",
   "units": 4,
   "members": [
    "sh-001"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "default-a5-arm64-8": {
   "fed": "a5",
   "ns": "a5-argo",
   "family": "a5",
   "units": 8,
   "members": [
    "sh-001"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sh-001",
     "member": "sh-001",
     "models": [
      "Ascend 950 PR"
     ]
    }
   ]
  },
  "pytest-a5-1": {
   "fed": "a5",
   "ns": "pytest-a5",
   "family": "a5",
   "units": 1,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "pytest-a5-2": {
   "fed": "a5",
   "ns": "pytest-a5",
   "family": "a5",
   "units": 2,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "pytest-a5-4": {
   "fed": "a5",
   "ns": "pytest-a5",
   "family": "a5",
   "units": 4,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "pytest-a5-8": {
   "fed": "a5",
   "ns": "pytest-a5",
   "family": "a5",
   "units": 8,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  },
  "pytest-a5-mindstudio-2": {
   "fed": "a5",
   "ns": "pytest-a5",
   "family": "a5-mindstudio",
   "units": 2,
   "members": [
    "karc"
   ],
   "sel": null,
   "models": [
    "Ascend 950 PR",
    "Ascend 950 DT"
   ],
   "rules": [
    {
     "pool": "sz-lab",
     "member": "karc",
     "models": [
      "Ascend 950 PR",
      "Ascend 950 DT"
     ]
    }
   ]
  }
 }
};
