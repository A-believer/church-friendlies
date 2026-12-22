import type { Difficulty, Question } from "./questions";

type Entry = [string, string, string, string, string, string];

const entries: Partial<Record<Difficulty, Entry[]>> = {
  easy: [
    ["What does Matthew say the name Immanuel means?", "God with us", "God saves", "Prince of peace", "God is gracious", "Matthew 1:23"],
    ["According to John, what did the Word become when He lived among us?", "Flesh", "An angel", "A king of Rome", "A written scroll", "John 1:1-14"],
    ["What did Paul say is God's gift, received through faith?", "Salvation", "A royal title", "A long life", "A large fortune", "Ephesians 2:8-9"],
    ["What happened to Jesus on the third day after His death, according to Paul?", "He rose from the dead", "He was crowned king in Rome", "He went to Egypt", "He began building the temple", "1 Corinthians 15:3-4"],
    ["What happened to the disciples at Pentecost in Acts?", "They were filled with the Holy Spirit", "They became Roman officials", "They sailed to Cyprus", "They rebuilt the temple", "Acts 2:1-4"],
    ["Who preached to the crowd on the day of Pentecost in Acts?", "Peter", "Judas Iscariot", "Pilate", "Nicodemus", "Acts 2:14-41"],
    ["Which group lists the four New Testament Gospels?", "Matthew, Mark, Luke, John", "Matthew, Acts, Romans, John", "Mark, Acts, Luke, Romans", "John, Romans, James, Acts", "Matthew 1:1; Mark 1:1; Luke 1:1-4; John 1:1-18"],
    ["Who did Jesus call out of the tomb after four days?", "Lazarus", "Peter", "Nicodemus", "Zacchaeus", "John 11:17-44"],
  ],
  medium: [
    ["What did Thomas call Jesus when he saw Him after the resurrection?", "My Lord and my God", "The governor of Judea", "The son of Zechariah", "The high priest", "John 20:24-29"],
    ["According to Romans, what did Christ do for people while they were still sinners?", "Died for them", "Made them rulers", "Sent them to Egypt", "Built them a temple", "Romans 5:6-8"],
    ["What did Peter tell the crowd to do after his Pentecost sermon?", "Repent and be baptized", "Travel to Rome", "Build a new temple", "Return to fishing", "Acts 2:37-41"],
    ["Who and Barnabas taught the church at Antioch for a year?", "Saul", "Stephen", "Philip", "James", "Acts 11:25-26"],
    ["According to Ephesians, what is the purpose of the good works believers are created to do?", "To live in the works God prepared", "To earn a place in the Roman army", "To replace faith in Christ", "To become temple priests", "Ephesians 2:8-10"],
    ["Which early church leader was imprisoned with Silas in Philippi?", "Paul", "Peter", "Barnabas", "James", "Acts 16:22-26"],
  ],
  hard: [
    ["According to Hebrews, why did Jesus share in humanity's flesh and blood?", "To deliver those held in slavery by fear of death", "To establish a Roman kingdom", "To replace the prophets with angels", "To avoid suffering", "Hebrews 2:14-18"],
    ["In Romans 4, whose faith was counted as righteousness before he was circumcised?", "Abraham's", "Moses'", "David's", "Aaron's", "Romans 4:9-12"],
    ["What question led to the gathering of apostles and elders in Jerusalem?", "Whether Gentile believers must be circumcised", "Whether Paul could visit Rome", "Whether the temple should move to Antioch", "Whether the disciples should leave Galilee", "Acts 15:1-6"],
    ["Who reported signs and wonders among the Gentiles at the Jerusalem gathering?", "Paul and Barnabas", "Peter and John", "Stephen and Philip", "Timothy and Silas", "Acts 15:12"],
    ["According to Philippians 2, what form did Christ take when He humbled Himself?", "The form of a servant", "The form of a Roman ruler", "The form of a temple priest", "The form of a prophet's servant", "Philippians 2:5-8"],
    ["What does Paul say the one man's obedience brings in contrast to Adam's disobedience?", "Righteousness for many", "An earthly kingdom", "A new priestly tribe", "An end to all work", "Romans 5:18-19"],
  ],
  expert: [
    ["According to Hebrews, why is Jesus able to help those who are tempted?", "He suffered when He was tempted", "He never experienced suffering", "He was a Levite priest", "He ruled from Jerusalem", "Hebrews 2:17-18"],
    ["In 1 Corinthians 15, what does Paul say follows Christ's resurrection for those who belong to Him?", "Their resurrection at His coming", "A return to the law of Moses", "Their appointment as rulers", "The rebuilding of the temple", "1 Corinthians 15:20-23"],
    ["At the Jerusalem gathering, whose account of Gentiles receiving the Spirit did Peter describe?", "His own experience with Gentiles", "Paul's experience in Rome", "Stephen's vision", "Philip's visit to Samaria", "Acts 15:7-9; 10:44-48"],
    ["Which prophet did James cite when speaking about Gentiles seeking the Lord at the Jerusalem gathering?", "Amos", "Isaiah", "Micah", "Habakkuk", "Acts 15:13-18; Amos 9:11-12"],
    ["According to Romans 6, what does baptism into Christ's death point toward for believers?", "Walking in newness of life", "Becoming members of Levi", "Avoiding every temptation", "Receiving political authority", "Romans 6:3-4"],
    ["In Colossians 1, how does Paul say God made peace through Christ?", "Through the blood of His cross", "Through the rebuilding of the temple", "Through a treaty with Rome", "Through the ministry of angels", "Colossians 1:19-20"],
  ],
};

export const FAITH_QUESTIONS: Question[] = (Object.keys(entries) as Difficulty[]).flatMap(difficulty =>
  (entries[difficulty] ?? []).map(([question, answer, a, b, c, reference], i) => ({
    id: `faith-${difficulty}-${i + 1}`, difficulty, question,
    options: [answer, a, b, c] as Question["options"], reference,
  }))
);
