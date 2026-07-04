import { PrismaClient, UserRole } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEV_SEED_PASSWORD = "ChangeMe123!";

async function seedRoleAccount(role: UserRole, envVar: string) {
  const email = (process.env[envVar] ?? "").split(",")[0]?.trim();
  if (!email) {
    console.log(`Skipping ${role} seed account — ${envVar} not set.`);
    return;
  }

  const passwordHash = await bcrypt.hash(DEV_SEED_PASSWORD, 10);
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
    `Seeded ${role} account: ${email} / password: ${DEV_SEED_PASSWORD}`,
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

const dsaQuestions = [
  {
    title: "Two Sum",
    prompt:
      "Given an array of integers and a target, describe an approach to find two numbers that add up to the target. Discuss the time and space complexity of your approach.",
    difficulty: "easy" as const,
    idealAnswerPoints: [
      "Uses a hash map to store seen values and complements",
      "Achieves O(n) time, O(n) space",
      "Handles duplicate values and no-solution case",
    ],
  },
  {
    title: "Detect a cycle in a linked list",
    prompt:
      "Explain how you would determine whether a singly linked list contains a cycle, without using extra space proportional to the list length.",
    difficulty: "easy" as const,
    idealAnswerPoints: [
      "Uses Floyd's tortoise and hare (slow/fast pointers)",
      "O(n) time, O(1) space",
      "Explains why the pointers must eventually meet if a cycle exists",
    ],
  },
  {
    title: "LRU cache design",
    prompt:
      "Design a Least Recently Used (LRU) cache with O(1) get and put operations. Walk through the data structures you'd use and why.",
    difficulty: "medium" as const,
    idealAnswerPoints: [
      "Combines a hash map with a doubly linked list",
      "Explains how get/put update recency in O(1)",
      "Discusses eviction of the least recently used entry",
    ],
  },
  {
    title: "Merge k sorted lists",
    prompt:
      "Given k sorted linked lists, describe an efficient algorithm to merge them into one sorted list. Analyze the time complexity.",
    difficulty: "medium" as const,
    idealAnswerPoints: [
      "Uses a min-heap of size k",
      "O(N log k) time where N is total elements",
      "Considers divide-and-conquer merge as an alternative",
    ],
  },
  {
    title: "Longest substring without repeating characters",
    prompt:
      "Given a string, explain how to find the length of the longest substring without repeating characters.",
    difficulty: "medium" as const,
    idealAnswerPoints: [
      "Sliding window with a set or map of last-seen indices",
      "O(n) time, O(min(n, charset)) space",
      "Handles window shrink correctly on repeat",
    ],
  },
  {
    title: "Word ladder shortest transformation",
    prompt:
      "Given a start word, end word, and a dictionary, describe how to find the shortest transformation sequence changing one letter at a time, where each intermediate word must exist in the dictionary.",
    difficulty: "hard" as const,
    idealAnswerPoints: [
      "Models the problem as a graph and BFS for shortest path",
      "Discusses building adjacency efficiently (wildcard buckets)",
      "Analyzes time complexity in terms of word length and dictionary size",
    ],
  },
];

const systemDesignQuestions = [
  {
    title: "Design a URL shortener",
    prompt:
      "Design a URL shortening service like bit.ly. Cover the API, data model, ID generation strategy, and how you'd handle scale.",
    difficulty: "medium" as const,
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
    difficulty: "medium" as const,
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
    difficulty: "hard" as const,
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
    difficulty: "hard" as const,
    idealAnswerPoints: [
      "Discusses optimistic locking or transactions to prevent double-booking",
      "Covers timezone handling",
      "Addresses notification/reminder flow",
    ],
  },
];

const behavioralQuestions = [
  {
    title: "Tell me about a time you disagreed with a teammate",
    prompt:
      "Describe a situation where you disagreed with a teammate or manager on a technical decision. How did you handle it, and what was the outcome?",
    difficulty: "easy" as const,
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
    difficulty: "medium" as const,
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
    difficulty: "medium" as const,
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
    difficulty: "hard" as const,
    idealAnswerPoints: [
      "Clear timeline of detection, diagnosis, and resolution",
      "Describes specific actions the candidate personally took",
      "Includes a follow-up/prevention step after the incident",
    ],
  },
];

async function main() {
  const existingQuestionCount = await prisma.question.count();
  if (existingQuestionCount > 0) {
    console.log("Questions already seeded, skipping rubric/question seed.");
  } else {
    const technical = await prisma.rubric.create({ data: technicalRubric });
    const behavioral = await prisma.rubric.create({ data: behavioralRubric });

    for (const q of dsaQuestions) {
      await prisma.question.create({
        data: { ...q, category: "dsa", rubricId: technical.id },
      });
    }

    for (const q of systemDesignQuestions) {
      await prisma.question.create({
        data: { ...q, category: "system_design", rubricId: technical.id },
      });
    }

    for (const q of behavioralQuestions) {
      await prisma.question.create({
        data: { ...q, category: "behavioral", rubricId: behavioral.id },
      });
    }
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
