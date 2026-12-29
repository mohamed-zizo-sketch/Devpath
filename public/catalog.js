const phasesData = typeof module !== "undefined" ? require("./data") : phases;
const groups = [
  "AI & ML",
  "Development",
  "Data",
  "Cloud & DevOps",
  "Security",
  "Design",
  "Testing",
  "Hardware",
  "Web3",
];
const extra = {
  rag: [
    "Retrieval-augmented generation",
    "Split documents, index embeddings and retrieve passages. Build a question-answering app that cites its sources.",
    [
      [
        "https://www.youtube.com/watch?v=sVcwVQRHIc8",
        "Learn RAG from Scratch · freeCodeCamp",
      ],
    ],
  ],
  eval: [
    "Evaluate an AI application",
    "Write a small reference set. Compare retrieved passages, factual accuracy, latency and cost before shipping.",
    [
      [
        "https://platform.openai.com/docs/guides/evals",
        "Working with evaluations",
      ],
    ],
  ],
  vision: [
    "Image processing with OpenCV",
    "Read frames, transform colors, detect edges and extract contours from a webcam feed.",
    [
      phasesData.ai[5][2][0],
      [
        "https://docs.opencv.org/4.x/d6/d00/tutorial_py_root.html",
        "OpenCV Python tutorials",
      ],
    ],
  ],
  detect: [
    "Detection & segmentation",
    "Fine-tune a detector on a labeled dataset. Inspect false positives and report performance on held-out images.",
    [
      [
        "https://pytorch.org/tutorials/intermediate/torchvision_tutorial.html",
        "TorchVision detection tutorial",
      ],
    ],
  ],
  rn: [
    "Navigation & device data",
    "Build a multi-screen app. Handle back navigation, permissions and offline data.",
    [
      ["https://reactnavigation.org/docs/getting-started/", "React Navigation"],
      ["https://docs.expo.dev/versions/latest/sdk/sqlite/", "Expo SQLite"],
    ],
  ],
  publish: [
    "Release a mobile build",
    "Test on a device and prepare an Android or iOS build with Expo.",
    [["https://docs.expo.dev/build/introduction/", "EAS Build"]],
  ],
  etl: [
    "Data pipelines",
    "Build a repeatable ingestion workflow with retries, validation and scheduled runs.",
    [
      [
        "https://airflow.apache.org/docs/apache-airflow/stable/tutorial/index.html",
        "Apache Airflow tutorial",
      ],
    ],
  ],
  nlp: [
    "Transformers & tokenization",
    "Fine-tune a text classifier and compare errors across languages.",
    phasesData.ai[5][2].slice(1),
  ],
};
const featured = {
  rag: [
    "https://www.youtube.com/watch?v=sVcwVQRHIc8",
    "Learn RAG From Scratch – Python AI Tutorial from a LangChain Engineer",
    "freeCodeCamp.org",
  ],
  eval: [
    "https://www.youtube.com/watch?v=lTfhw_9cJqc",
    "RAG Evaluation (Answer Correctness) | LangSmith Evaluations - Part 12",
    "LangChain",
  ],
  detect: [
    "https://www.youtube.com/watch?v=l0w-neGG2R8",
    "Simple Object Detection with a CNN (From Scratch): Pytorch Deep Learning Tutorial",
    "Luke Ditria",
  ],
  rn: [
    "https://www.youtube.com/watch?v=8336fcFV_T4",
    "How to add navigation to your app with Expo Router | Universal App tutorial #2",
    "Expo",
  ],
  publish: [
    "https://www.youtube.com/watch?v=D612BUtvvl8",
    "How to create and run a cloud build for Android | EAS Tutorial",
    "Expo",
  ],
  etl: [
    "https://www.youtube.com/watch?v=IiczxlbQb8s",
    "Airflow Tutorial For Beginners (2026) | Apache Airflow Full Course",
    "Ansh Lamba",
  ],
  nlp: [
    "https://www.youtube.com/watch?v=VM5ex48VNCM",
    "Text Classification With Hugging Face Transformers | Hugging Face Tutorial | Amit Thinks",
    "Amit Thinks",
  ],
};
for (const [key, lesson] of Object.entries(featured)) {
  extra[key][2] = [
    lesson,
    ...extra[key][2].filter(([u]) => !u.includes("youtu")),
  ];
}
function select(pattern) {
  return pattern.split(" ").flatMap((part) => {
    if (extra[part]) return [extra[part]];
    const [, key, steps] = part.match(/^([a-z]+)(\d+)$/);
    return [...steps].map((n) => phasesData[key][n - 1]);
  });
}
const tracks = [
  [
    "ai",
    "Machine Learning Engineering",
    0,
    "brain-circuit",
    "Python, statistics, deep learning and production models.",
  ],
  [
    "applied",
    "Applied AI Engineering",
    0,
    "bot",
    "Build LLM apps with embeddings, RAG and evaluation.",
    "ai13 nlp rag eval mle5",
  ],
  [
    "vision",
    "Computer Vision",
    0,
    "scan-eye",
    "Image processing, object detection and segmentation.",
    "ai135 vision detect mle5",
  ],
  [
    "fullstack",
    "Full-Stack Development",
    1,
    "code-xml",
    "Build a complete web app from interface to database.",
  ],
  [
    "data",
    "Data Analysis",
    2,
    "chart-no-axes-combined",
    "Use SQL, Python and dashboards to explain trends.",
  ],
  [
    "devops",
    "Cloud & DevOps",
    3,
    "cloud",
    "Deploy and monitor services with AWS and Kubernetes.",
  ],
  [
    "mle",
    "MLOps",
    0,
    "workflow",
    "Track experiments, serve models and detect drift.",
  ],
  [
    "nlp",
    "Natural Language Processing",
    0,
    "network",
    "Train and serve transformer models for text.",
    "ai1345 nlp mle35",
  ],
  [
    "front",
    "Frontend Development",
    1,
    "panels-top-left",
    "Create responsive interfaces and test them in the browser.",
    "fullstack152 uiux6 qa4",
  ],
  [
    "back",
    "Backend Development",
    1,
    "server",
    "Design APIs, connect databases and containerize services.",
    "fullstack534 qa5 devops47",
  ],
  [
    "mobile",
    "Mobile App Development",
    1,
    "smartphone",
    "Explore Flutter, React Native and app publishing.",
  ],
  [
    "flutter",
    "Flutter Development",
    1,
    "smartphone",
    "Build cross-platform apps with Dart and Flutter.",
    "mobile12356789",
  ],
  [
    "reactnative",
    "React Native Development",
    1,
    "smartphone",
    "Build mobile interfaces with React Native and Expo.",
    "fullstack12 mobile4 rn publish",
  ],
  [
    "pipeline",
    "Data Engineering",
    2,
    "database",
    "Model a warehouse and orchestrate reliable pipelines.",
    "data347 etl devops48",
  ],
  [
    "bi",
    "Business Intelligence",
    2,
    "chart-no-axes-combined",
    "Create reporting dashboards for business teams.",
    "data123568",
  ],
  [
    "cloud",
    "Cloud Infrastructure",
    3,
    "cloud",
    "Provision AWS resources with Terraform and monitor them.",
    "devops123689",
  ],
  [
    "platform",
    "Platform Engineering",
    3,
    "layers",
    "Build a container platform with automated delivery.",
    "devops145678",
  ],
  [
    "cybersecurity",
    "Cyber Security",
    4,
    "shield-check",
    "Learn systems, network protection and security fundamentals.",
  ],
  [
    "network",
    "Network Defense",
    4,
    "shield-check",
    "Focus on network fundamentals, monitoring and hardening.",
    "cybersecurity1234 devops89",
  ],
  [
    "uiux",
    "UI/UX Design",
    5,
    "palette",
    "Research user needs, prototype and build design systems.",
  ],
  [
    "ux",
    "UX Research",
    5,
    "search",
    "Turn user interviews into wireframes and case studies.",
    "uiux1238",
  ],
  [
    "ui",
    "Interface Design",
    5,
    "layers",
    "Design accessible screens and reusable Figma components.",
    "uiux345678",
  ],
  [
    "qa",
    "Software Testing & QA",
    6,
    "flask-conical",
    "Plan tests across browsers, APIs and mobile devices.",
  ],
  [
    "automation",
    "Test Automation",
    6,
    "cog",
    "Automate regression suites and run them on every change.",
    "qa123469",
  ],
  [
    "api",
    "API Testing",
    6,
    "test-tube-diagonal",
    "Test API contracts, load and continuous integration.",
    "qa125679",
  ],
  [
    "gamedev",
    "Game Development",
    1,
    "gamepad-2",
    "Create and publish games in C# and Unity.",
  ],
  [
    "unity",
    "Unity 2D Development",
    1,
    "gamepad-2",
    "Build, animate and optimize a 2D game.",
    "gamedev123579",
  ],
  [
    "embedded",
    "Embedded Systems & IoT",
    7,
    "cpu",
    "Program microcontrollers and connect physical sensors.",
  ],
  [
    "iot",
    "IoT Development",
    7,
    "network",
    "Send sensor data to cloud dashboards with MQTT.",
    "embedded1234789",
  ],
  [
    "firmware",
    "Firmware Engineering",
    7,
    "cpu",
    "Work with C, peripheral protocols and real-time scheduling.",
    "embedded12346",
  ],
  [
    "blockchain",
    "Blockchain & Web3",
    8,
    "blocks",
    "Learn Solidity and connect decentralized apps.",
  ],
  [
    "dapp",
    "Web3 Frontend",
    8,
    "box",
    "Connect a web interface to a blockchain application.",
    "fullstack12 blockchain1256",
  ],
].map(([id, title, g, icon, description, pattern]) => ({
  id,
  title,
  group: groups[g],
  icon,
  description,
  steps: pattern ? select(pattern) : phasesData[id],
}));
if (typeof module !== "undefined") module.exports = tracks;
