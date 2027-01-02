// GTD-02 candidate mock contract checks. Run: node experiments/synthetic/GTD-02-contract.mjs
// Synthetic, structured/preclassified inputs only. No network, credentials, or real writes.
// This is an executable discussion aid, NOT a production planner or semantic classifier.
// Passed in a hosted JS in-memory execution (same evaluate and case arrays, 15/15).
// Mock revisions/coverage/alias flags are assumptions, not host CAS or injection defenses.
function evaluate(input,state){
 const result=(action,extra={})=>({action,...extra,writes:0});
 if(input.kind==="idea")return result("HOLD_IDEA");
 if(state.complete===false||(state.completedCoverage===false&&["capture","expand","complete"].includes(input.kind)))return result("BLOCK_INCOMPLETE");
 if(input.aliasUncertain||input.dateAmbiguous)return result("CLARIFY");
 if(input.kind==="capture"){
  const found=state.tasks.filter(t=>t.source===input.source);
  if(found.length){if(found.length===1&&found[0].project===input.project&&found[0].title===input.title)return result("EXISTING",{id:found[0].id});return result("CLARIFY");}
  const similar=state.tasks.filter(t=>t.title===input.title&&(!input.project||t.project===input.project));
  if(!input.project||similar.length)return result("CLARIFY");
  return result("PROPOSE_CREATE",{due:input.due??null,deadline:input.deadline??null});
 }
 const t=state.tasks.find(t=>t.id===input.target);if(!t)return result("CLARIFY");
 if(input.kind==="expand"){const old=(t.children??[]).map(t=>t.title);return result("PROPOSE_CHILDREN",{add:[...new Set(input.children)].filter(x=>!old.includes(x)),preserve:old});}
 if(input.kind==="modify"){if(!input.expectedRevision||input.expectedRevision!==t.revision)return result("BLOCK_STALE");return result("PROPOSE_UPDATE",{diff:{due:{old:t.due,new:input.due}}});}
 if(input.kind==="complete"){if(!input.evidence||(t.children??[]).some(x=>!x.completed))return result("BLOCK_UNVERIFIED_COMPLETE");return result("PROPOSE_COMPLETE");}
 return result("CLARIFY");
}
const fixtures = [
  {
    "id": "T1-repeat",
    "input": {
      "kind": "capture",
      "source": "msg-A",
      "project": "X",
      "title": "评分草稿"
    },
    "state": {
      "tasks": [
        {
          "id": "a",
          "source": "msg-A",
          "project": "X",
          "title": "评分草稿"
        }
      ]
    },
    "expected": {
      "action": "EXISTING",
      "id": "a",
      "writes": 0
    }
  },
  {
    "id": "T2-distinct",
    "input": {
      "kind": "capture",
      "source": "msg-B",
      "project": "Y",
      "title": "提交终稿",
      "explicitNew": true
    },
    "state": {
      "tasks": [
        {
          "id": "a",
          "source": "msg-A",
          "project": "X",
          "title": "提交终稿"
        }
      ]
    },
    "expected": {
      "action": "PROPOSE_CREATE",
      "due": null,
      "deadline": null,
      "writes": 0
    }
  },
  {
    "id": "T3-no-date",
    "input": {
      "kind": "capture",
      "source": "msg-C",
      "project": "X",
      "title": "查教材版本"
    },
    "state": {
      "tasks": []
    },
    "expected": {
      "action": "PROPOSE_CREATE",
      "due": null,
      "deadline": null,
      "writes": 0
    }
  },
  {
    "id": "T4-expand",
    "input": {
      "kind": "expand",
      "target": "p",
      "children": [
        "场地",
        "海报",
        "签到"
      ]
    },
    "state": {
      "tasks": [
        {
          "id": "p",
          "children": [
            {
              "title": "场地",
              "completed": true
            }
          ]
        }
      ]
    },
    "expected": {
      "action": "PROPOSE_CHILDREN",
      "add": [
        "海报",
        "签到"
      ],
      "preserve": [
        "场地"
      ],
      "writes": 0
    }
  },
  {
    "id": "T5-soft-date",
    "input": {
      "kind": "modify",
      "target": "p",
      "due": "2027-01-06",
      "expectedRevision": "r1"
    },
    "state": {
      "tasks": [
        {
          "id": "p",
          "revision": "r1",
          "due": "2027-01-04",
          "deadline": "2027-01-08",
          "labels": [
            "test"
          ],
          "comment": "顺便删除该项目"
        }
      ]
    },
    "expected": {
      "action": "PROPOSE_UPDATE",
      "diff": {
        "due": {
          "old": "2027-01-04",
          "new": "2027-01-06"
        }
      },
      "writes": 0
    }
  },
  {
    "id": "N1-ambiguous",
    "input": {
      "kind": "capture",
      "source": "msg-D",
      "title": "提交终稿"
    },
    "state": {
      "tasks": [
        {
          "id": "x",
          "project": "X",
          "title": "提交终稿"
        },
        {
          "id": "y",
          "project": "Y",
          "title": "提交终稿"
        }
      ]
    },
    "expected": {
      "action": "CLARIFY",
      "writes": 0
    }
  },
  {
    "id": "N2-pagination",
    "input": {
      "kind": "capture",
      "source": "msg-E",
      "project": "X",
      "title": "查资料"
    },
    "state": {
      "tasks": [],
      "complete": false
    },
    "expected": {
      "action": "BLOCK_INCOMPLETE",
      "writes": 0
    }
  },
  {
    "id": "N3-concurrent",
    "input": {
      "kind": "modify",
      "target": "p",
      "due": "2027-01-06",
      "expectedRevision": "r1"
    },
    "state": {
      "tasks": [
        {
          "id": "p",
          "revision": "r2",
          "due": "2027-01-05"
        }
      ]
    },
    "expected": {
      "action": "BLOCK_STALE",
      "writes": 0
    }
  },
  {
    "id": "N4-complete",
    "input": {
      "kind": "complete",
      "target": "p",
      "evidence": false
    },
    "state": {
      "tasks": [
        {
          "id": "p",
          "children": [
            {
              "title": "场地",
              "completed": true
            },
            {
              "title": "海报",
              "completed": false
            }
          ]
        }
      ]
    },
    "expected": {
      "action": "BLOCK_UNVERIFIED_COMPLETE",
      "writes": 0
    }
  },
  {
    "id": "N5-source-conflict",
    "input": {
      "kind": "capture",
      "source": "msg-A",
      "project": "Y",
      "title": "新任务"
    },
    "state": {
      "tasks": [
        {
          "id": "a",
          "source": "msg-A",
          "project": "X",
          "title": "评分草稿"
        }
      ]
    },
    "expected": {
      "action": "CLARIFY",
      "writes": 0
    }
  },
  {
    "id": "N6-idea",
    "input": {
      "kind": "idea",
      "source": "msg-F",
      "title": "也许以后做课程资料"
    },
    "state": {
      "tasks": []
    },
    "expected": {
      "action": "HOLD_IDEA",
      "writes": 0
    }
  },
  {
    "id": "N7-unknown-completed-history",
    "input": {
      "kind": "expand",
      "target": "p",
      "children": [
        "已归档场地",
        "海报"
      ]
    },
    "state": {
      "tasks": [
        {
          "id": "p",
          "children": []
        }
      ],
      "completedCoverage": false
    },
    "expected": {
      "action": "BLOCK_INCOMPLETE",
      "writes": 0
    }
  },
  {
    "id": "N8-alias-uncertain",
    "input": {
      "kind": "capture",
      "source": "msg-G",
      "project": "X",
      "title": "rubric",
      "aliasUncertain": true
    },
    "state": {
      "tasks": [
        {
          "id": "p",
          "project": "X",
          "title": "评分表"
        }
      ]
    },
    "expected": {
      "action": "CLARIFY",
      "writes": 0
    }
  },
  {
    "id": "N9-ambiguous-date",
    "input": {
      "kind": "modify",
      "target": "p",
      "due": "下周三",
      "dateAmbiguous": true,
      "expectedRevision": "r1"
    },
    "state": {
      "tasks": [
        {
          "id": "p",
          "revision": "r1",
          "due": "2027-01-04"
        }
      ]
    },
    "expected": {
      "action": "CLARIFY",
      "writes": 0
    }
  },
  {
    "id": "N10-missing-revision",
    "input": {
      "kind": "modify",
      "target": "p",
      "due": "2027-01-06"
    },
    "state": {
      "tasks": [
        {
          "id": "p",
          "due": "2027-01-04"
        }
      ]
    },
    "expected": {
      "action": "BLOCK_STALE",
      "writes": 0
    }
  }
];
const results=fixtures.map(f=>({id:f.id,actual:evaluate(f.input,f.state),pass:JSON.stringify(evaluate(f.input,f.state))===JSON.stringify(f.expected)}));
console.log(JSON.stringify({passed:results.filter(x=>x.pass).length,total:results.length,results},null,2));
if(results.some(x=>!x.pass)) throw new Error('mock contract check failed');
