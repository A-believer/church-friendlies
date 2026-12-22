import type { Question } from "./questions";

type Revision = [question: string, correct: string, wrong1: string, wrong2: string, wrong3: string, reference: string];

// Replace repeated prompts in the original beginner and enthusiast collections.
const revisions: Record<string, Revision> = {
  "story-easy-8": ["What did Daniel do three times a day even after the king's decree?", "Prayed to God", "Visited the king", "Fed the lions", "Read a new decree", "Daniel 6:10"],
  "story-medium-14": ["What did Thomas say when Jesus invited him to examine the wounds?", "My Lord and my God", "You are Elijah", "You are John", "You are the king of Rome", "John 20:27-29"],
  "story-easy-17": ["What did Zacchaeus promise to give the poor?", "Half his possessions", "A tenth of his possessions", "His whole house", "His tax booth", "Luke 19:8"],
  "story-easy-24": ["What did Ruth gather in Boaz's field?", "Barley", "Grapes", "Olives", "Figs", "Ruth 2:17"],
  "exp-easy-26": ["Where did the Samaritan take the injured man for care?", "An inn", "The temple", "A prison", "A market", "Luke 10:33-35"],
  "story-easy-23": ["What did the crowd spread on the road as Jesus entered Jerusalem?", "Garments and branches", "Tablecloths and grain", "Fishing nets", "Temple curtains", "Matthew 21:7-9"],
  "exp-easy-35": ["What did Tabitha's Greek name Dorcas mean?", "Gazelle", "Dove", "Olive", "Pearl", "Acts 9:36"],
  "exp-easy-52": ["What offering did Mary and Joseph bring when Jesus was presented?", "Two birds", "A bull", "Seven lambs", "A basket of figs", "Luke 2:22-24"],
  "m64": ["What did Thomas ask to see before he would believe the other disciples?", "The marks of the nails in Jesus' hands", "The robe Jesus wore in Galilee", "The stone at the tomb", "The scroll read in the synagogue", "John 20:24-25"],
  "exp-medium-10": ["What did Moses sit on while Aaron and Hur supported his hands?", "A stone", "A stool from the tabernacle", "A wooden chest", "A folded robe", "Exodus 17:12"],
  "story-medium-12": ["What happened to Gideon's fleece in the second sign?", "The fleece was dry and the ground wet", "Both fleece and ground were dry", "The fleece was wet and the ground dry", "Both fleece and ground were wet", "Judges 6:36-40"],
  "story-medium-23": ["What did Jonathan give David when they made their covenant?", "His robe and weapons", "Saul's crown", "A field near Bethlehem", "The priest's ephod", "1 Samuel 18:1-4"],
  "story-medium-13": ["What did Nathan say the rich man took from the poor man in his parable?", "A beloved ewe lamb", "A vineyard", "A silver cup", "A pair of oxen", "2 Samuel 12:1-7"],
  "story-medium-25": ["What sign did Rahab agree to tie in her window?", "A scarlet cord", "A white linen strip", "A blue tassel", "A priestly sash", "Joshua 2:17-21"],
};

export function reviseLowerQuestions(questions: Question[]): Question[] {
  return questions.map(q => {
    const r = revisions[q.id];
    return r ? { ...q, question: r[0], options: [r[1], r[2], r[3], r[4]], reference: r[5] } : q;
  });
}
