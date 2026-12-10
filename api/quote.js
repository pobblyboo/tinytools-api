// GET /api/quote — a random programming quote. Paid: $0.01 USDC per call (x402).
import { checkPayment } from "../lib/x402.js";

const QUOTES = [
  { quote: "First, solve the problem. Then, write the code.", author: "John Johnson" },
  { quote: "Simplicity is the soul of efficiency.", author: "Austin Freeman" },
  { quote: "Programs must be written for people to read, and only incidentally for machines to execute.", author: "Harold Abelson" },
  { quote: "The best error message is the one that never shows up.", author: "Thomas Fuchs" },
  { quote: "Code is like humor. When you have to explain it, it's bad.", author: "Cory House" },
  { quote: "Fix the cause, not the symptom.", author: "Steve Maguire" },
  { quote: "Optimism is an occupational hazard of programming: feedback is the treatment.", author: "Kent Beck" },
  { quote: "It's harder to read code than to write it.", author: "Joel Spolsky" },
  { quote: "Deleted code is debugged code.", author: "Jeff Sickel" },
  { quote: "The only way to go fast, is to go well.", author: "Robert C. Martin" },
  { quote: "Testing leads to failure, and failure leads to understanding.", author: "Burt Rutan" },
  { quote: "Before software can be reusable it first has to be usable.", author: "Ralph Johnson" },
];

export default function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (
    !checkPayment(req, res, "Random programming quote — $0.01 USDC per call")
  ) {
    return;
  }
  const pick = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  res.status(200).json({ ...pick, count: QUOTES.length });
}
