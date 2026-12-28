# Crowd counter: 640 input vs the default (416), measurement tool

Phase `crowd-input640-1229` (OWNER-INBOX 229). Tooling only: no default, page, model or switch changes.

`node tools/crowd-input-bench.mjs run --clips <dir> --model-file <yolox_nano_640.onnx> --out <dir>` runs the existing
harness (`tools/crowd-eval.mjs`) at the default input and at 640, then benches both, then prints pooled numbers:
median / mean absolute error %, bias, the share of frames that undercount, the same per reference-count bucket
(0-10, 11-49, 50+ people), and detector calls (counts) per second at CPU x1 and the emulated x4.
`report --app <file> --bench <file>` pools stored results. It refuses to run if a clip is missing or the load is 6 or more.

Needs, outside the repo: the six public clips of `docs/crowd-count/clips.json` (Wikimedia Commons, licences listed there)
and a copy of `vendor/models/yolox/yolox_nano_416.onnx` whose graph input is set to 640 (see `docs/CROWD-ACCURACY.md`).
Reference: the AI-reviewer rows of `docs/crowd-count/ai-reference.csv`: preliminary, not a human count.
Not measured by the tool: memory, a real phone, a human count.
