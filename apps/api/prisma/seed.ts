import { PrismaClient, QuestionDifficulty, QuestionType, TrackGroup, UserRole } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Local dev default. In production set SEED_PASSWORD so the seeded
// admin/instructor accounts don't ship with a publicly-known password.
const SEED_PASSWORD = process.env.SEED_PASSWORD ?? "ChangeMe123!";

async function seedRoleAccount(role: UserRole, envVar: string) {
  const email = (process.env[envVar] ?? "").split(",")[0]?.trim();
  if (!email) {
    console.log(`Skipping ${role} seed account — ${envVar} not set.`);
    return;
  }

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);
  await prisma.user.upsert({
    where: { email },
    update: { role },
    create: {
      email,
      name: `${role[0].toUpperCase()}${role.slice(1)} (seed)`,
      passwordHash,
      role,
    },
  });
  console.log(
    `Seeded ${role} account: ${email} / password: ${SEED_PASSWORD}`,
  );
}

const technicalRubric = {
  name: "Technical answer rubric",
  competencies: [
    { id: "correctness", label: "Technical correctness", weight: 0.3 },
    { id: "completeness", label: "Completeness of answer", weight: 0.2 },
    { id: "communication", label: "Clarity & structure", weight: 0.2 },
    { id: "depth", label: "Depth & concrete examples", weight: 0.2 },
    { id: "problem_solving", label: "Approach / reasoning", weight: 0.1 },
  ],
  scoreBands: {
    "1": "Major gaps, largely incorrect or off-topic",
    "2": "Partial understanding, significant gaps",
    "3": "Adequate, meets baseline bar",
    "4": "Strong, clear, mostly complete",
    "5": "Excellent, expert-level, exceeds expectations",
  },
};

const behavioralRubric = {
  name: "Behavioral (STAR) rubric",
  competencies: [
    { id: "situation_clarity", label: "Situation clarity", weight: 0.2 },
    { id: "action_ownership", label: "Action & ownership", weight: 0.3 },
    { id: "impact_result", label: "Impact & result", weight: 0.3 },
    { id: "reflection", label: "Reflection & learning", weight: 0.2 },
  ],
  scoreBands: {
    "1": "No clear structure, vague or unowned outcome",
    "2": "Partial STAR structure, weak impact",
    "3": "Adequate STAR structure with a measurable result",
    "4": "Strong STAR structure, clear ownership and impact",
    "5": "Exceptional story with quantified impact and genuine reflection",
  },
};

const codeRubric = {
  name: "Code answer rubric",
  competencies: [
    { id: "correctness", label: "Correctness", weight: 0.35 },
    { id: "code_quality", label: "Code quality & readability", weight: 0.2 },
    { id: "complexity", label: "Time/space complexity", weight: 0.2 },
    { id: "edge_cases", label: "Edge case handling", weight: 0.15 },
    { id: "communication", label: "Communication of reasoning", weight: 0.1 },
  ],
  scoreBands: {
    "1": "Does not solve the problem, or major logic errors",
    "2": "Partially correct, significant gaps or bugs",
    "3": "Adequate, works for the common case",
    "4": "Strong, correct with good complexity and few issues",
    "5": "Excellent, correct, efficient, clean, and handles edge cases",
  },
};

interface TrackSeed {
  slug: string;
  name: string;
  group: TrackGroup;
  description: string;
  sortOrder: number;
}

const TRACKS: TrackSeed[] = [
  { slug: "dsa", name: "DSA", group: "dsa", description: "Data structures & algorithms — coding problems across arrays, linked lists, graphs, and more.", sortOrder: 1 },
  { slug: "system-design", name: "System Design", group: "general", description: "Design large-scale systems: tradeoffs, scalability, and architecture.", sortOrder: 2 },
  { slug: "behavioral", name: "Behavioral", group: "general", description: "STAR-style behavioral and situational interview questions.", sortOrder: 3 },
  { slug: "mern-stack", name: "MERN Stack", group: "full_stack", description: "MongoDB, Express, React, and Node.js — full stack JavaScript development.", sortOrder: 4 },
  { slug: "java-backend", name: "Java Backend", group: "full_stack", description: "Java, Spring, and backend engineering fundamentals.", sortOrder: 5 },
  { slug: "python-data-science", name: "Python for Data Science", group: "data_science", description: "Python, pandas, NumPy, and data manipulation fundamentals.", sortOrder: 6 },
  { slug: "sql", name: "SQL", group: "data_science", description: "Relational databases and SQL query writing.", sortOrder: 7 },
  { slug: "tableau", name: "Tableau", group: "data_science", description: "Data visualization and dashboarding with Tableau.", sortOrder: 8 },
  { slug: "power-bi", name: "Power BI", group: "data_science", description: "Business intelligence and reporting with Power BI.", sortOrder: 9 },
  { slug: "ml-ai", name: "Machine Learning & AI", group: "data_science", description: "Core ML concepts, model evaluation, and applied AI.", sortOrder: 10 },
  { slug: "aptitude-puzzles", name: "Aptitude & Puzzles", group: "aptitude", description: "Quantitative aptitude, logical reasoning, and brain-teaser puzzles.", sortOrder: 11 },
];

interface QuestionSeed {
  title: string;
  prompt: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  idealAnswerPoints?: string[];
  codeLanguage?: string;
  mcqOptions?: string[];
  mcqCorrectIndex?: number;
  mcqExplanation?: string;
}

const dsaQuestions: QuestionSeed[] = [
  {
    title: "Two Sum",
    prompt:
      "Given an array of integers and a target, write code (or describe your approach in detail) to find two numbers that add up to the target. Discuss the time and space complexity of your approach.",
    type: "code",
    difficulty: "easy",
    idealAnswerPoints: [
      "Uses a hash map to store seen values and complements",
      "Achieves O(n) time, O(n) space",
      "Handles duplicate values and no-solution case",
    ],
    codeLanguage: "javascript",
  },
  {
    title: "Detect a cycle in a linked list",
    prompt:
      "Write code (or describe your approach) to determine whether a singly linked list contains a cycle, without using extra space proportional to the list length.",
    type: "code",
    difficulty: "easy",
    idealAnswerPoints: [
      "Uses Floyd's tortoise and hare (slow/fast pointers)",
      "O(n) time, O(1) space",
      "Explains why the pointers must eventually meet if a cycle exists",
    ],
    codeLanguage: "javascript",
  },
  {
    title: "LRU cache design",
    prompt:
      "Implement (or describe in detail) a Least Recently Used (LRU) cache with O(1) get and put operations. Walk through the data structures you'd use and why.",
    type: "code",
    difficulty: "medium",
    idealAnswerPoints: [
      "Combines a hash map with a doubly linked list",
      "Explains how get/put update recency in O(1)",
      "Discusses eviction of the least recently used entry",
    ],
    codeLanguage: "javascript",
  },
  {
    title: "Merge k sorted lists",
    prompt:
      "Given k sorted linked lists, write code (or describe an efficient algorithm) to merge them into one sorted list. Analyze the time complexity.",
    type: "code",
    difficulty: "medium",
    idealAnswerPoints: [
      "Uses a min-heap of size k",
      "O(N log k) time where N is total elements",
      "Considers divide-and-conquer merge as an alternative",
    ],
    codeLanguage: "javascript",
  },
  {
    title: "Longest substring without repeating characters",
    prompt:
      "Given a string, write code (or explain in detail) how to find the length of the longest substring without repeating characters.",
    type: "code",
    difficulty: "medium",
    idealAnswerPoints: [
      "Sliding window with a set or map of last-seen indices",
      "O(n) time, O(min(n, charset)) space",
      "Handles window shrink correctly on repeat",
    ],
    codeLanguage: "javascript",
  },
  {
    title: "Word ladder shortest transformation",
    prompt:
      "Given a start word, end word, and a dictionary, describe or implement how to find the shortest transformation sequence changing one letter at a time, where each intermediate word must exist in the dictionary.",
    type: "code",
    difficulty: "hard",
    idealAnswerPoints: [
      "Models the problem as a graph and BFS for shortest path",
      "Discusses building adjacency efficiently (wildcard buckets)",
      "Analyzes time complexity in terms of word length and dictionary size",
    ],
    codeLanguage: "javascript",
  },
];

const systemDesignQuestions: QuestionSeed[] = [
  {
    title: "Design a URL shortener",
    prompt:
      "Design a URL shortening service like bit.ly. Cover the API, data model, ID generation strategy, and how you'd handle scale.",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Discusses base62 encoding or counter-based ID generation",
      "Covers read-heavy traffic pattern and caching",
      "Addresses data model and collision handling",
    ],
  },
  {
    title: "Design a rate limiter",
    prompt:
      "Design a rate limiter that can be used across multiple services in a distributed system. What algorithm would you use and why?",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Compares token bucket, sliding window, and fixed window algorithms",
      "Discusses where state is stored (Redis) in a distributed setup",
      "Covers tradeoffs of accuracy vs performance",
    ],
  },
  {
    title: "Design a notification system",
    prompt:
      "Design a system that sends push, email, and SMS notifications to millions of users, with retry and delivery tracking.",
    type: "subjective",
    difficulty: "hard",
    idealAnswerPoints: [
      "Uses a message queue to decouple producers from senders",
      "Discusses retry/backoff and dead-letter handling",
      "Covers delivery tracking and idempotency",
    ],
  },
  {
    title: "Design an interview scheduling system",
    prompt:
      "Design the backend for a system where instructors publish availability and learners book live interview slots. Cover data model and how you'd prevent double-booking.",
    type: "subjective",
    difficulty: "hard",
    idealAnswerPoints: [
      "Discusses optimistic locking or transactions to prevent double-booking",
      "Covers timezone handling",
      "Addresses notification/reminder flow",
    ],
  },
];

const behavioralQuestions: QuestionSeed[] = [
  {
    title: "Tell me about a time you disagreed with a teammate",
    prompt:
      "Describe a situation where you disagreed with a teammate or manager on a technical decision. How did you handle it, and what was the outcome?",
    type: "subjective",
    difficulty: "easy",
    idealAnswerPoints: [
      "Clear situation and specific disagreement",
      "Describes concrete actions taken to resolve it",
      "States the measurable outcome and what was learned",
    ],
  },
  {
    title: "Describe a project that failed",
    prompt:
      "Tell me about a project or initiative that did not go as planned. What was your role, what went wrong, and what did you take away from it?",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Owns the failure honestly rather than deflecting blame",
      "Explains specific root cause",
      "Describes a concrete change made afterward",
    ],
  },
  {
    title: "A time you had to persuade stakeholders",
    prompt:
      "Describe a time you had to convince skeptical stakeholders to support your technical approach. How did you build the case?",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Describes the stakeholders' initial objections",
      "Explains the evidence or framing used to persuade them",
      "States the outcome and impact",
    ],
  },
  {
    title: "Handling a production incident",
    prompt:
      "Tell me about a time you were involved in resolving a production incident. Walk through what happened, your role, and how it was resolved.",
    type: "subjective",
    difficulty: "hard",
    idealAnswerPoints: [
      "Clear timeline of detection, diagnosis, and resolution",
      "Describes specific actions the candidate personally took",
      "Includes a follow-up/prevention step after the incident",
    ],
  },
];

const mernQuestions: QuestionSeed[] = [
  {
    title: "Implement a debounce function",
    prompt:
      "Write a JavaScript function `debounce(fn, delay)` that returns a debounced version of `fn` — it should only invoke `fn` after `delay` ms have passed since the last time the debounced function was called.",
    type: "code",
    difficulty: "easy",
    idealAnswerPoints: [
      "Uses closure to track a timeout id",
      "Clears the previous timeout on each call",
      "Correctly forwards arguments and `this` context",
    ],
    codeLanguage: "javascript",
  },
  {
    title: "What does React's useEffect cleanup function do?",
    prompt:
      "What does the cleanup function returned from a React useEffect hook do, and when does it run?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: [
      "Runs before the component re-renders the effect or unmounts, to clean up subscriptions/timers",
      "Runs only once when the component mounts",
      "Prevents the component from re-rendering",
      "Deletes the component's state",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "The cleanup function runs before the next effect execution and when the component unmounts, letting you clean up subscriptions, timers, or listeners.",
  },
  {
    title: "Explain how the Node.js event loop handles concurrency",
    prompt:
      "Node.js is single-threaded, yet it can handle many concurrent connections. Explain how the event loop makes this possible, and what kinds of work can block it.",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Non-blocking I/O offloaded to libuv's thread pool or the OS",
      "Event loop phases (timers, I/O callbacks, etc.)",
      "CPU-bound synchronous work blocks the loop",
    ],
  },
  {
    title: "Write an Express request-logging middleware",
    prompt:
      "Write an Express.js middleware function that logs the HTTP method, URL, and response time for every incoming request.",
    type: "code",
    difficulty: "easy",
    idealAnswerPoints: [
      "Records start time before calling next()",
      "Hooks into the 'finish' event on res to log after the response completes",
      "Calls next() to continue the middleware chain",
    ],
    codeLanguage: "javascript",
  },
  {
    title: "Modeling a many-to-many relationship in MongoDB",
    prompt:
      "You're building a MERN app where users can join multiple groups, and groups have multiple users. Describe how you'd model this in MongoDB, and the tradeoffs of embedding vs. referencing.",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Discusses referencing with ObjectId arrays or a join collection",
      "Covers embedding tradeoffs (document size limits, duplication)",
      "Considers query patterns that drive the choice",
    ],
  },
  {
    title: "What is the purpose of a React list 'key' prop?",
    prompt: "In React, what is the purpose of the 'key' prop when rendering a list of elements?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: [
      "Helps React identify which items changed, were added, or removed for efficient re-rendering",
      "Sets the CSS class of the element",
      "Defines the order elements are fetched from an API",
      "Encrypts the list data",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "Keys give list items a stable identity across renders so React's reconciliation can efficiently update, reorder, or remove elements instead of re-rendering the whole list.",
  },
];

const javaQuestions: QuestionSeed[] = [
  {
    title: "Reverse a singly linked list",
    prompt: "Write a Java method that reverses a singly linked list in place and returns the new head.",
    type: "code",
    difficulty: "easy",
    idealAnswerPoints: [
      "Iterative approach with prev/current/next pointers",
      "O(n) time, O(1) space",
      "Handles empty list and single-node list edge cases",
    ],
    codeLanguage: "java",
  },
  {
    title: "Difference between == and .equals() in Java",
    prompt:
      "Explain the difference between using == and .equals() to compare two String objects in Java, and why this trips up many beginners.",
    type: "subjective",
    difficulty: "easy",
    idealAnswerPoints: [
      "== compares references, .equals() compares content",
      "Explains String pool / interning",
      "Recommends always using .equals() for content comparison",
    ],
  },
  {
    title: "Which Spring annotation injects a dependency by type?",
    prompt: "Which Spring annotation is used to inject a dependency by type into a bean?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: ["@Autowired", "@Controller", "@RequestMapping", "@Entity"],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "@Autowired tells Spring to resolve and inject a matching bean automatically, typically by type.",
  },
  {
    title: "Implement a thread-safe singleton",
    prompt:
      "Write a thread-safe Singleton class in Java without using an enum, ensuring the instance is created lazily and only once even under concurrent access.",
    type: "code",
    difficulty: "medium",
    idealAnswerPoints: [
      "Double-checked locking with a volatile instance field, or a static holder class",
      "Explains why naive lazy initialization isn't thread-safe",
      "Avoids unnecessary synchronization overhead on every call",
    ],
    codeLanguage: "java",
  },
  {
    title: "How does JVM garbage collection work?",
    prompt:
      "Explain, at a high level, how garbage collection works in the JVM — the generational heap structure and when objects get collected.",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Young/old generation split, minor vs. major GC",
      "Objects promoted after surviving collections",
      "Mentions a common collector (e.g. G1) at a high level",
    ],
  },
  {
    title: "What is the main benefit of using an interface in Java?",
    prompt: "What is the main benefit of defining and using an interface in Java?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: [
      "It defines a contract that multiple unrelated classes can implement, enabling polymorphism",
      "It allows multiple inheritance of implementation",
      "It automatically makes a class thread-safe",
      "It speeds up compilation",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "Interfaces define a contract (method signatures) that any class can implement, enabling polymorphism without requiring a shared class hierarchy.",
  },
];

const pythonDataScienceQuestions: QuestionSeed[] = [
  {
    title: "Find and remove duplicate rows with pandas",
    prompt:
      "Given a pandas DataFrame `df`, write code to find and remove duplicate rows, keeping the first occurrence.",
    type: "code",
    difficulty: "easy",
    idealAnswerPoints: [
      "Uses df.duplicated() to identify duplicates",
      "Uses df.drop_duplicates(keep='first')",
      "Notes how to check duplicates on a subset of columns",
    ],
    codeLanguage: "python",
  },
  {
    title: "Python list vs. NumPy array",
    prompt:
      "Explain the key differences between a Python list and a NumPy array, and why NumPy arrays are preferred for numerical computing.",
    type: "subjective",
    difficulty: "easy",
    idealAnswerPoints: [
      "NumPy arrays are homogeneous and contiguous in memory, enabling vectorized operations",
      "Lists are more flexible but slower for numeric computation",
      "Mentions broadcasting as a NumPy-specific capability",
    ],
  },
  {
    title: "Filling missing values with the column mean",
    prompt:
      "Which pandas expression fills missing values in a column with that column's mean?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: [
      "df['col'].fillna(df['col'].mean())",
      "df['col'].dropna()",
      "df['col'].isnull()",
      "df['col'].unique()",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "fillna() replaces missing values; passing the column's mean fills gaps with that statistic, a common imputation strategy.",
  },
  {
    title: "Compute a rolling average without pandas",
    prompt:
      "Write a Python function that computes the rolling average of a list of numbers over a given window size, without using pandas.",
    type: "code",
    difficulty: "medium",
    idealAnswerPoints: [
      "Uses a sliding window / deque approach for O(n) time",
      "Handles a window size larger than the list",
      "Returns correct averages aligned to window positions",
    ],
    codeLanguage: "python",
  },
  {
    title: "Handling an imbalanced dataset",
    prompt:
      "You're training a binary classifier and 95% of your training data belongs to one class. Explain how you'd approach this imbalance.",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Discusses resampling (oversampling minority/undersampling majority), SMOTE",
      "Mentions class weighting in the loss function",
      "Notes evaluating with precision/recall/F1 or AUC instead of accuracy",
    ],
  },
];

const sqlQuestions: QuestionSeed[] = [
  {
    title: "Find the second-highest salary",
    prompt:
      "Given a table employees(id, name, salary), write a SQL query to find the second-highest distinct salary.",
    type: "code",
    difficulty: "medium",
    idealAnswerPoints: [
      "Uses DISTINCT with ORDER BY + LIMIT/OFFSET, or a subquery with MAX",
      "Handles ties correctly (distinct values)",
      "Considers an alternative using DENSE_RANK() as a window function",
    ],
    codeLanguage: "sql",
  },
  {
    title: "Which JOIN keeps all left-table rows?",
    prompt:
      "Which JOIN returns all rows from the left table, and matched rows from the right table (NULLs where there's no match)?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: ["LEFT JOIN", "INNER JOIN", "RIGHT JOIN", "CROSS JOIN"],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "LEFT JOIN keeps every row from the left table, filling in NULLs for right-table columns when there's no match.",
  },
  {
    title: "Departments with more than 5 employees",
    prompt:
      "Given employees(id, name, department_id), write a query that returns each department_id and its employee count, only for departments with more than 5 employees.",
    type: "code",
    difficulty: "medium",
    idealAnswerPoints: [
      "Uses GROUP BY department_id with COUNT(*)",
      "Filters groups with HAVING, not WHERE",
      "Correct aggregate column naming/aliasing",
    ],
    codeLanguage: "sql",
  },
  {
    title: "What does a database index primarily improve?",
    prompt: "What does adding a database index primarily improve, and what's the tradeoff?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: [
      "Read/lookup query performance, at some cost to write performance",
      "Data type validation",
      "Automatic backups",
      "Network latency",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "Indexes speed up lookups and filtering by avoiding full table scans, but add overhead to inserts/updates since the index must also be maintained.",
  },
  {
    title: "Normalization vs. denormalization",
    prompt:
      "Explain what database normalization is, the problems it solves, and describe a scenario where you'd deliberately denormalize a schema.",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Explains normal forms reduce redundancy/anomalies",
      "Gives a concrete denormalization example (e.g. read-heavy reporting, cached aggregates)",
      "Discusses the read/write tradeoff",
    ],
  },
];

const tableauQuestions: QuestionSeed[] = [
  {
    title: "Dimension vs. measure in Tableau",
    prompt:
      "Explain the difference between a dimension and a measure in Tableau, and give an example of each from a sales dataset.",
    type: "subjective",
    difficulty: "easy",
    idealAnswerPoints: [
      "Dimensions are qualitative/categorical (e.g. region, product name)",
      "Measures are quantitative/aggregatable (e.g. sales, profit)",
      "Notes dimensions can sometimes be converted to measures and vice versa",
    ],
  },
  {
    title: "What is a calculated field used for?",
    prompt: "What is a calculated field in Tableau used for?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: [
      "Creating a new field derived from existing data using a formula",
      "Connecting to a new data source",
      "Changing the color palette of a chart",
      "Filtering rows before they load into Tableau",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "Calculated fields let you define new data (ratios, custom groupings, conditional logic) using formulas based on existing fields.",
  },
  {
    title: "Optimizing a slow Tableau dashboard",
    prompt:
      "A stakeholder complains that your Tableau dashboard takes too long to load. Walk through how you'd diagnose and improve its performance.",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Checks number of live queries vs. extracts",
      "Reduces marks/data volume, filters, and unnecessary calculated fields on load",
      "Considers using extracts and aggregating data at the source",
    ],
  },
  {
    title: "Best chart for part-to-whole relationships",
    prompt:
      "Which Tableau chart type is best suited for showing part-to-whole relationships across a few categories?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: [
      "Pie chart or stacked bar chart",
      "Scatter plot",
      "Box-and-whisker plot",
      "Heat map",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "Pie charts and stacked bar charts are designed to show how parts contribute to a whole — many analysts prefer stacked bars over pies for readability.",
  },
];

const powerBiQuestions: QuestionSeed[] = [
  {
    title: "Power Query vs. DAX",
    prompt:
      "In Power BI, explain the difference between what Power Query is used for versus DAX, and when you'd reach for each.",
    type: "subjective",
    difficulty: "easy",
    idealAnswerPoints: [
      "Power Query = ETL/data shaping before it loads into the model",
      "DAX = calculations/measures on the loaded data model",
      "Gives an example of each (e.g. Power Query to unpivot, DAX for a year-over-year measure)",
    ],
  },
  {
    title: "What does a DAX measure represent?",
    prompt: "What does a DAX measure like `Total Sales = SUM(Sales[Amount])` represent?",
    type: "mcq",
    difficulty: "medium",
    mcqOptions: [
      "An aggregation calculated dynamically based on the current filter context",
      "A static value fixed at data load time",
      "A new column added to the Sales table",
      "A relationship between two tables",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "Measures are calculated on the fly using the current filter/row context, unlike calculated columns which are computed once and stored per row.",
  },
  {
    title: "Why star schemas help Power BI performance",
    prompt:
      "Explain what a star schema is and why modeling your Power BI data as a star schema (rather than one large flat table) generally improves performance and usability.",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Fact table + dimension tables, single-direction relationships",
      "Smaller, more compressible tables improve the VertiPaq engine's performance",
      "Simplifies DAX and avoids ambiguous relationship paths",
    ],
  },
  {
    title: "Drilling from year down to day",
    prompt:
      "Which Power BI feature lets end users drill from a yearly total down to quarter, month, and day?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: [
      "Drillthrough / hierarchy drill-down on a date hierarchy",
      "Bookmarks",
      "Q&A visual",
      "Row-level security",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "Date hierarchies (Year > Quarter > Month > Day) combined with drill-down controls let users progressively zoom into more granular time periods.",
  },
];

const mlAiQuestions: QuestionSeed[] = [
  {
    title: "Explain the bias-variance tradeoff",
    prompt:
      "Explain the bias-variance tradeoff in machine learning, and how it relates to underfitting and overfitting.",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "High bias = underfitting, high variance = overfitting",
      "Explains the tradeoff as model complexity increases",
      "Mentions techniques to manage it (regularization, more data, cross-validation)",
    ],
  },
  {
    title: "Best metric for an imbalanced classifier",
    prompt:
      "Which metric is most appropriate for evaluating a classifier on a highly imbalanced dataset?",
    type: "mcq",
    difficulty: "medium",
    mcqOptions: [
      "Precision, recall, or F1 score (not raw accuracy)",
      "Accuracy",
      "Mean squared error",
      "R-squared",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "On imbalanced data, accuracy can look great by just predicting the majority class; precision/recall/F1 (or AUC) better reflect performance on the minority class.",
  },
  {
    title: "Implement k-nearest neighbors from scratch",
    prompt:
      "Write Python code that implements a simple k-nearest neighbors classifier from scratch (given training points with labels, predict the label of a new point) — you may use NumPy but not scikit-learn.",
    type: "code",
    difficulty: "medium",
    idealAnswerPoints: [
      "Computes distance (e.g. Euclidean) from the query point to all training points",
      "Selects the k nearest, takes a majority vote",
      "Considers tie-breaking and the choice of k",
    ],
    codeLanguage: "python",
  },
  {
    title: "What overfitting looks like, and how to reduce it",
    prompt:
      "Describe what overfitting looks like when training a model, and describe three concrete techniques to reduce it.",
    type: "subjective",
    difficulty: "easy",
    idealAnswerPoints: [
      "Training accuracy high, validation/test accuracy much lower",
      "Names techniques: regularization, dropout, more data/augmentation, early stopping, simpler model",
      "Explains why each technique helps",
    ],
  },
  {
    title: "Purpose of an activation function",
    prompt: "In a neural network, what is the purpose of an activation function?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: [
      "Introduces non-linearity so the network can learn complex patterns",
      "Normalizes the input data before training",
      "Reduces the number of parameters in the model",
      "Speeds up data loading",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "Without a non-linear activation function, stacking layers collapses into a single linear transformation — activation functions let networks approximate complex, non-linear relationships.",
  },
  {
    title: "Supervised vs. unsupervised vs. reinforcement learning",
    prompt:
      "Explain the difference between supervised, unsupervised, and reinforcement learning, with an example use case for each.",
    type: "subjective",
    difficulty: "easy",
    idealAnswerPoints: [
      "Supervised: labeled data, e.g. spam classification",
      "Unsupervised: no labels, e.g. customer segmentation/clustering",
      "Reinforcement: agent learns via rewards/penalties, e.g. game-playing agents",
    ],
  },
];

const aptitudePuzzleQuestions: QuestionSeed[] = [
  {
    title: "Speed calculation",
    prompt: "A train travels 60 km in 45 minutes. What is its speed in km/h?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: ["80 km/h", "60 km/h", "90 km/h", "75 km/h"],
    mcqCorrectIndex: 0,
    mcqExplanation: "Speed = distance / time = 60 km / 0.75 h = 80 km/h.",
  },
  {
    title: "Ratio of boys to girls",
    prompt:
      "If the ratio of boys to girls in a class is 3:2 and there are 30 students total, how many girls are there?",
    type: "mcq",
    difficulty: "easy",
    mcqOptions: ["12", "15", "18", "20"],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "A 3:2 ratio splits 30 students into 5 parts of 6 each — 3 parts (18) are boys, 2 parts (12) are girls.",
  },
  {
    title: "Puzzle: the two guards, one door",
    prompt:
      "You face two doors, one leads to freedom and one to doom. Two guards stand watch — one always tells the truth, one always lies, but you don't know which is which. You may ask exactly one guard one question. What do you ask, and why does it work?",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Asks a self-referential question like 'what would the other guard say is the door to freedom' and picks the opposite",
      "Explains why the liar's lie about the truth-teller's answer, and the truth-teller's truth about the liar's answer, both converge on the wrong door",
      "Demonstrates the logic clearly, not just the answer",
    ],
  },
  {
    title: "Markup and discount",
    prompt:
      "A shopkeeper marks up an item by 25% then offers a 20% discount on the marked price. What is the net effect on the original price?",
    type: "mcq",
    difficulty: "medium",
    mcqOptions: [
      "A 0% change (net price equals original price)",
      "A 5% increase",
      "A 5% decrease",
      "A 10% decrease",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "1.25 × 0.80 = 1.00 — the markup and discount exactly cancel out, so the final price equals the original price.",
  },
  {
    title: "Puzzle: measuring 4 liters with 3L and 5L jugs",
    prompt:
      "You have an unmarked 3-liter jug and an unmarked 5-liter jug, and unlimited water. Describe a sequence of steps to measure out exactly 4 liters.",
    type: "subjective",
    difficulty: "medium",
    idealAnswerPoints: [
      "Provides a valid sequence of fill/pour/empty steps ending in exactly 4 liters in one jug",
      "Explains the reasoning at each step",
      "Verifies the final state has exactly 4 liters",
    ],
  },
  {
    title: "Coded word pattern",
    prompt:
      "In a certain code, 'LISTEN' is written as 'ENLIST'. Using the same logic, how would 'RESCUE' most likely be rearranged in that code system?",
    type: "mcq",
    difficulty: "medium",
    mcqOptions: [
      "It's an anagram — any rearrangement using the same letters, e.g. 'SECURE'",
      "The reverse of the word",
      "The word shifted by one letter",
      "The word with vowels removed",
    ],
    mcqCorrectIndex: 0,
    mcqExplanation:
      "LISTEN and ENLIST are anagrams of each other — the pattern is anagram-based coding, so RESCUE's code would be another anagram, like SECURE.",
  },
];

const TRACK_QUESTIONS: Record<string, QuestionSeed[]> = {
  dsa: dsaQuestions,
  "system-design": systemDesignQuestions,
  behavioral: behavioralQuestions,
  "mern-stack": mernQuestions,
  "java-backend": javaQuestions,
  "python-data-science": pythonDataScienceQuestions,
  sql: sqlQuestions,
  tableau: tableauQuestions,
  "power-bi": powerBiQuestions,
  "ml-ai": mlAiQuestions,
  "aptitude-puzzles": aptitudePuzzleQuestions,
};

function rubricIdFor(
  question: QuestionSeed,
  trackSlug: string,
  rubricIds: { technical: string; behavioral: string; code: string },
): string | undefined {
  if (question.type === "mcq") return undefined;
  if (question.type === "code") return rubricIds.code;
  return trackSlug === "behavioral" ? rubricIds.behavioral : rubricIds.technical;
}

async function main() {
  const existingQuestionCount = await prisma.question.count();
  if (existingQuestionCount > 0) {
    console.log("Questions already seeded, skipping track/rubric/question seed.");
  } else {
    const technical = await prisma.rubric.create({ data: technicalRubric });
    const behavioral = await prisma.rubric.create({ data: behavioralRubric });
    const code = await prisma.rubric.create({ data: codeRubric });
    const rubricIds = { technical: technical.id, behavioral: behavioral.id, code: code.id };

    for (const track of TRACKS) {
      const createdTrack = await prisma.track.create({ data: track });
      const questions = TRACK_QUESTIONS[track.slug] ?? [];

      for (const q of questions) {
        await prisma.question.create({
          data: {
            title: q.title,
            prompt: q.prompt,
            type: q.type,
            difficulty: q.difficulty,
            idealAnswerPoints: q.idealAnswerPoints ?? [],
            codeLanguage: q.codeLanguage,
            mcqOptions: q.mcqOptions ?? [],
            mcqCorrectIndex: q.mcqCorrectIndex,
            mcqExplanation: q.mcqExplanation,
            trackId: createdTrack.id,
            rubricId: rubricIdFor(q, track.slug, rubricIds),
          },
        });
      }
    }

    const totalQuestions = Object.values(TRACK_QUESTIONS).reduce((sum, arr) => sum + arr.length, 0);
    console.log(`Seeded ${TRACKS.length} tracks and ${totalQuestions} questions.`);
  }

  await seedRoleAccount("instructor", "INSTRUCTOR_EMAILS");
  await seedRoleAccount("admin", "ADMIN_EMAILS");

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
