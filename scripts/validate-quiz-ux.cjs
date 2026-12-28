// Exercise the real quiz component with an isolated, deterministic game service.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const ts = require("typescript");
const { JSDOM } = require("jsdom");
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
global.window = dom.window;
global.document = dom.window.document;
global.HTMLElement = dom.window.HTMLElement;
Object.defineProperty(global, "navigator", { value: dom.window.navigator, configurable: true });
global.IS_REACT_ACT_ENVIRONMENT = true;
const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
function load(file, deps = {}) {
  const localRequire = createRequire(path.resolve(file));
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  new Function("exports", "require", js)(exports, name => name in deps ? deps[name] : localRequire(name));
  return exports;
}
const questions = load("src/lib/questions.ts");
const timing = load("src/lib/battle-timing.ts");
const xp = load("src/lib/player-xp.ts");
const gameArt = load("src/components/GameModeArt.tsx");
const sectionArt = load("src/components/SectionArt.tsx", { "./GameModeArt": gameArt });
let now = 1_800_000_000_000, timers = new Map(), timerId = 0;
const originalNow = Date.now, originalTimeout = global.setTimeout, originalClear = global.clearTimeout;
Date.now = () => now;
global.setTimeout = (fn, delay = 0) => {
  const id = ++timerId;
  timers.set(id, { fn, at: now + delay });
  return id;
};
global.clearTimeout = id => timers.delete(id);
async function advance(ms) {
  now += ms;
  for (let guard = 0; guard < 20; guard++) {
    const due = [...timers].filter(([, t]) => t.at <= now);
    if (!due.length) return;
    await act(async () => { for (const [id, t] of due) { timers.delete(id); t.fn(); } });
  }
  throw Error("Timer loop");
}
let level, battle, index, starts, deadline, answers, awaiting, failAction;
function snapshot() {
  const finished = index === questions.QUESTIONS_PER_GAME;
  const question = finished || awaiting || now < starts ? null : {
    id: "q" + index, difficulty: level, question: "Question " + index, options: ["right", "a", "b", "c"],
  };
  return { roundId: "round", index, score: answers.reduce((sum, a) => sum + a.points, 0),
    finished, awaitingNext: awaiting, question, answers, starts, deadline, serverNow: now };
}
async function gameRequest(body) {
  if (body.action === failAction) { failAction = undefined; throw Error("Connection interrupted"); }
  if (body.action === "start") {
    level = body.level; index = 0; answers = []; awaiting = false;
    starts = now + (battle ? timing.BATTLE_START_DELAY_MS : 0);
    deadline = starts + questions.TIME_LIMIT[level] * 1000;
  } else if (body.action === "resume") {
    if (awaiting) { awaiting = false; starts = now; deadline = starts + questions.TIME_LIMIT[level] * 1000; }
    if (battle && index > 0) return { ...snapshot(), opponentAnswer: { index: index - 1, choice: "a" } };
  } else if (body.action === "answer") {
    assert.equal(body.index, index);
    const result = { questionId: "q" + index, question: { id: "q" + index, difficulty: level,
      question: "Question " + index, options: ["right", "a", "b", "c"], reference: "Reference " + index },
      chosen: body.choice, correct: body.choice === "right", points: body.choice === "right" ? questions.LEVEL_INFO[level].weight : 0 };
    answers.push(result); index++;
    if (index < questions.QUESTIONS_PER_GAME) {
      if (battle) { starts = deadline + timing.BATTLE_REVEAL_MS; deadline = starts + questions.TIME_LIMIT[level] * 1000; }
      else { awaiting = true; starts = 0; deadline = 0; }
    }
    return { ...snapshot(), result };
  } else throw Error("Unexpected action");
    return snapshot();
}
const Quiz = load("src/components/QuizRunner.tsx", {
  "framer-motion": {
    AnimatePresence: ({ children }) => children,
    motion: {
      p: ({ children, initial, animate, transition, ...rest }) => React.createElement("p", rest, children),
      div: React.forwardRef((props, ref) => {
        const { initial, animate, exit, transition, ...rest } = props;
        return React.createElement("div", { ...rest, ref });
      }),
      button: React.forwardRef((props, ref) => {
        const { whileTap, ...rest } = props;
        return React.createElement("button", { ...rest, ref });
      }),
      span: React.forwardRef((props, ref) => {
        const { animate, transition, ...rest } = props;
        return React.createElement("span", { ...rest, ref });
      }),
    },
  },
  "@/lib/game-client": { gameRequest }, "@/lib/questions": questions, "@/lib/battle-timing": timing,
  "@/lib/player-xp": xp,
  "./QuizVisuals": {
    QuizQuestionCard: ({ children, headingRef }) => React.createElement("h2", { ref: headingRef, tabIndex: -1 }, children),
    QuizOption: ({ children, onClick, disabled, extra }) => React.createElement("button", { onClick, disabled }, children, extra),
  },
  "@/components/LanguageProvider": { useLanguage: () => ({ language: "en", ready: true }) },
  "./QuestionLearning": { default: () => null },
  "./SectionArt": sectionArt,
  "./GameMenuLink": { default: () => null },
}).default;
const click = async button => { assert.ok(button); await act(async () => button.click()); };
const button = (container, text) => [...container.querySelectorAll("button")].find(b => b.textContent.includes(text));
async function main() {
  for (const mode of ["solo", "daily", "battle", "challenge"]) for (const difficulty of questions.LEVELS) {
    battle = mode === "battle" || mode === "challenge";
    const container = document.createElement("div"); document.body.append(container);
    const root = createRoot(container);
    let finished;
    await act(async () => root.render(React.createElement(Quiz, {
      level: difficulty, profile: { denomKey: "church" }, daily: mode === "daily", matchId: battle ? "match" : undefined,
      opponent: battle ? { name: "Other Church", answered: 1 } : undefined,
      onFinish: (...args) => { finished = args; }, waitingSlot: battle ? React.createElement("p", null, "Preparing battle") : undefined,
    })));
    if (battle) {
      assert.match(container.textContent, /Preparing battle/);
      await advance(timing.BATTLE_START_DELAY_MS + 100);
    }
    for (let i = 0; i < questions.QUESTIONS_PER_GAME; i++) {
      assert.match(container.textContent, new RegExp("Question " + i));
      assert.equal(document.activeElement.tagName, "H2");
      if (mode === "solo" && difficulty === "easy" && i === 0) {
        failAction = "answer";
        await click(button(container, "right"));
        assert.match(container.textContent, /Connection interrupted/);
        await click(button(container, "Retry submission"));
      } else await click(button(container, "right"));
      assert.match(container.textContent, /Correct!/);
      assert.match(container.textContent, new RegExp("Reference " + i));
      if (!battle) {
        assert.equal(button(container, "Next question"), undefined);
        await advance(2_499);
        assert.match(container.textContent, new RegExp("Reference " + i));
        if (difficulty === "easy" && i === 0) {
          failAction = "resume";
        }
        await advance(1);
        if (difficulty === "easy" && i === 0) {
          assert.match(container.textContent, /Reconnecting/);
          await advance(500);
        }
      } else {
        if (i === 0) {
          await advance(50);
          assert.match(container.textContent, /Other Church/);
          assert.match(container.textContent, /Question 0/);
        }
        await advance(timing.BATTLE_REVEAL_MS);
        if (i < questions.QUESTIONS_PER_GAME - 1) {
          await advance(Math.max(0, starts - now) + 100);
        }
      }
    }
    assert.ok(finished);
    assert.equal(finished[1], questions.QUESTIONS_PER_GAME * questions.LEVEL_INFO[difficulty].weight);
    await act(async () => root.unmount()); container.remove(); timers.clear();
  }
  console.log("Quiz interaction checks passed for all mode/difficulty combinations.");
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => {
  Date.now = originalNow; global.setTimeout = originalTimeout; global.clearTimeout = originalClear; dom.window.close();
});
