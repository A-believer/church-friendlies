import type { LawEpisode } from "./law-content";

type LetterBook = { description: string; episodes: LawEpisode[] };
const rows = (data: [number, number, string, string, string][]): LawEpisode[] =>
  data.map(([start, end, title, summary, lesson]) => ({ start, end, title, summary, lesson }));

export const letterContent: Record<string, LetterBook> = {
  Romans: { description: "Paul’s account of the good news, grace, shared life and hope for Jew and Gentile.", episodes: rows([
    [1, 4, "The Need for Good News and the Gift of Grace", "Paul describes humanity’s need, rejects boasting and presents Abraham as an example of trust counted as righteousness.", "The good news is received through faith and offered without ethnic privilege."],
    [5, 8, "Life in Christ and the Spirit", "Paul traces peace, new life and freedom from condemnation, describing the Spirit’s work and hope amid suffering.", "Life in the Spirit gives believers hope and confidence in God’s love."],
    [9, 16, "Mercy, Shared Life and a United Mission", "Paul wrestles with Israel’s place, calls the community to renewed life and mutual welcome, and describes his mission and travel plans.", "The diverse community is called to humility, hospitality and unity in Christ."]
  ]) },
  "1 Corinthians": { description: "Paul addresses divisions, worship, love, spiritual gifts and resurrection hope.", episodes: rows([
    [1, 4, "A Divided Church and the Wisdom of the Cross", "Paul challenges factions built around leaders and contrasts worldly status with the message of Christ crucified.", "The cross reshapes how the church understands wisdom, leadership and boasting."],
    [5, 10, "Holiness, Freedom and Care for Others", "Paul addresses conflict, lawsuits, sexual ethics, marriage, food offered to idols and the use of Christian freedom.", "Freedom is guided by love and concern for another person’s conscience."],
    [11, 16, "Worship, Love and Resurrection", "Paul corrects abuses at the shared meal, teaches about spiritual gifts and love, and defends the resurrection.", "Gifts serve the whole community, and resurrection grounds hope and faithful work."]
  ]) },
  "2 Corinthians": { description: "Paul reflects on ministry, weakness, reconciliation and generous giving.", episodes: rows([
    [1, 7, "Comfort, Reconciliation and Open Hearts", "Paul explains his changed travel plans, describes ministry through hardship and urges reconciliation and renewed trust.", "God’s strength is made visible through fragile servants and a ministry of reconciliation."],
    [8, 9, "The Collection for Jerusalem", "Paul encourages the Corinthians to complete their gift for believers in need, pointing to generosity freely offered.", "Giving is framed as willing participation in shared care, not compulsion."],
    [10, 13, "A Defense of Apostolic Ministry", "Paul answers rival claims, refuses to boast in status and speaks of weakness, correction and restoration.", "His account measures leadership by service and faithfulness rather than impressive appearances."]
  ]) },
  Galatians: { description: "Paul defends the gospel of grace and calls believers to freedom shaped by love.", episodes: rows([
    [1, 2, "One Gospel for the Nations", "Paul recounts his call and explains his meeting with Jerusalem leaders and confrontation over table fellowship.", "The welcome of Gentile believers is central to the truth of the gospel."],
    [3, 4, "Promise, Faith and Adoption", "Paul reads the promise to Abraham in light of Christ and describes believers as children and heirs.", "Belonging comes through God’s promise rather than taking on the markers of the law."],
    [5, 6, "Freedom and the Fruit of the Spirit", "Paul warns against using freedom for self-interest and describes life shaped by the Spirit and mutual care.", "Freedom finds its purpose in loving service and bearing one another’s burdens."]
  ]) },
  Ephesians: { description: "A vision of grace, unity in Christ and a community equipped to live in peace.", episodes: rows([
    [1, 3, "Blessing, Grace and One Reconciled People", "The letter celebrates God’s work in Christ, describes salvation as grace and prays for readers to grasp the breadth of divine love.", "People once separated are joined into one community through Christ."],
    [4, 5, "A New Way to Live Together", "Paul calls the church to unity, truthfulness, forgiveness, love and wise conduct as children of light.", "Unity grows through patience, truthful speech and the varied gifts of the community."],
    [6, 6, "Standing Firm Together", "The letter addresses households and urges believers to put on God’s armor and remain steadfast in prayer.", "The image of armor presents spiritual endurance as a shared, prayerful practice."]
  ]) },
  Philippians: { description: "A joyful appeal to unity, humility and perseverance in Christ.", episodes: rows([
    [1, 2, "Joyful Partnership and the Mind of Christ", "Paul writes from imprisonment, encourages unity and points to Christ’s self-emptying humility.", "The community’s unity grows as members look to one another’s interests."],
    [3, 4, "Pressing On with Joy and Peace", "Paul warns against misplaced confidence, describes pressing toward the goal and gives thanks for the Philippians’ support.", "Joy and peace are practiced through prayer, gratitude and attention to what is good."]
  ]) },
  Colossians: { description: "The supremacy of Christ and a renewed life rooted in him.", episodes: rows([
    [1, 2, "Christ at the Center", "The letter celebrates Christ’s place in creation and reconciliation and warns readers not to be taken captive by empty claims.", "The fullness believers seek is found in Christ, who reconciles and sustains all things."],
    [3, 4, "A Renewed Community and Faithful Witness", "Readers are urged to put away destructive habits, practice compassion and gratitude, and speak graciously with outsiders.", "The new life in Christ is expressed through relationships, work and generous speech."]
  ]) },
  "1 Thessalonians": { description: "Encouragement for a young church facing pressure, with hope in Christ’s return.", episodes: rows([
    [1, 3, "A Young Church Stands Firm", "Paul remembers the Thessalonians’ welcome of the message, their changed lives and his longing to see them again.", "Their faith, love and hope become an example to other communities."],
    [4, 5, "Holy Living and Hope for the Future", "Paul encourages love and holiness, comforts those grieving and calls the church to readiness and mutual encouragement.", "Hope in Christ’s coming comforts the grieving and supports faithful life now."]
  ]) },
  "2 Thessalonians": { description: "Steadfastness under persecution and counsel about the day of the Lord.", episodes: rows([
    [1, 1, "Endurance and Justice", "Paul gives thanks for the community’s growing faith and love and speaks of God’s justice amid persecution.", "The letter encourages endurance while placing final justice in God’s hands."],
    [2, 3, "Hold Fast and Keep Doing Good", "Paul addresses confusion about the day of the Lord, urges steadfastness and asks the community to avoid idleness while continuing to do good.", "Hope and expectation are paired with steady, responsible work and mutual care."]
  ]) },
  "1 Timothy": { description: "Guidance for teaching, worship, leadership and care in the church.", episodes: rows([
    [1, 1, "Guard the Teaching and Practice Love", "The letter warns against distracting speculation and recalls mercy shown to Paul as a model of patience.", "Sound teaching aims at love arising from a sincere heart and faithful life."],
    [2, 3, "Prayer and Trusted Leadership", "Instructions address prayer and gathered worship, then describe character expected of overseers and deacons.", "Leadership is measured through maturity, self-control and care for others."],
    [4, 6, "Train in Faith and Care for the Community", "Timothy is urged to teach by example, care for different generations and handle wealth with contentment and generosity.", "Faithful ministry combines disciplined teaching with practical care and freedom from greed."]
  ]) },
  "2 Timothy": { description: "Paul’s final charge to guard the gospel, teach faithfully and endure hardship.", episodes: rows([
    [1, 2, "Guard the Gift and Pass It On", "Paul urges Timothy not to be ashamed, to rely on grace and to entrust the teaching to reliable people.", "The gospel is preserved through courage, endurance and faithful teaching across generations."],
    [3, 4, "Continue in Scripture and Finish the Race", "The letter warns of difficult times, commends Scripture and charges Timothy to proclaim the message faithfully.", "Steadfast ministry continues through hardship with patience and clear teaching."]
  ]) },
  Titus: { description: "Teaching that forms trustworthy leaders and communities devoted to good works.", episodes: rows([
    [1, 1, "Appointing Trustworthy Leaders", "Titus is told to appoint elders of sound character and to address teaching that disrupts households.", "Credible leadership joins sound teaching with a life that reflects it."],
    [2, 3, "Grace Trains a People for Good Works", "The letter gives guidance for community life, recalls salvation as mercy and calls believers to devote themselves to good works.", "Grace forms a people marked by self-control, kindness and active service."]
  ]) },
  Philemon: { description: "Paul appeals for a relationship transformed by the gospel and received as family.", episodes: rows([
    [1, 1, "Receive Onesimus as a Beloved Brother", "Paul writes to Philemon about Onesimus, appealing for a willing response and a welcome that recognizes him as family in Christ.", "The appeal invites a relationship shaped by love, fellowship and a new understanding of kinship."]
  ]) },
  Hebrews: { description: "A sustained call to perseverance centered on Jesus as high priest and mediator of a new covenant.", episodes: rows([
    [1, 4, "The Son and a Greater Rest", "Hebrews presents the Son as God’s decisive word, warns against drifting and invites readers to enter God’s rest.", "The community is urged to listen carefully and hold fast to its confession."],
    [5, 10, "Jesus the High Priest and the Better Covenant", "The letter explores Jesus’ priesthood, compares the old and new covenants and describes the once-for-all offering.", "Jesus’ faithful mediation gives the community confidence to draw near to God."],
    [11, 13, "Faith, Endurance and Love in Practice", "Examples of faith lead into a call to run with endurance, accept correction, love one another and offer praise.", "Perseverance takes shape in worship, hospitality, solidarity and practical love."]
  ]) },
  James: { description: "Practical wisdom about trials, speech, impartiality, faith and care for neighbors.", episodes: rows([
    [1, 1, "Wisdom in Trials", "James encourages endurance through testing, asks readers to seek wisdom and warns against hearing without doing.", "Faith matures as the word is practiced in patient and compassionate action."],
    [2, 3, "Living Faith, Just Speech", "The letter rejects favoritism, says faith is shown by works and warns that the tongue can both bless and harm.", "Living faith is visible in mercy, impartiality and disciplined speech."],
    [4, 5, "Humility, Patience and Prayer", "James challenges envy and arrogance, warns the wealthy against exploitation and calls the community to patience and prayer.", "Dependence on God leads to humility, justice and care for those who suffer."]
  ]) },
  "1 Peter": { description: "Hope and holy living for communities facing hardship and social pressure.", episodes: rows([
    [1, 2, "Living Hope and a New Identity", "Peter celebrates a living hope, calls readers to holiness and describes them as a people built into a spiritual house.", "A shared identity in Christ supports faithful conduct in an unfamiliar setting."],
    [3, 5, "Doing Good through Suffering", "The letter addresses household relationships, encourages patient goodness and urges elders and communities to care for one another.", "Suffering does not cancel the call to humility, courage and mutual care."]
  ]) },
  "2 Peter": { description: "A call to grow in virtue, remember the prophetic message and resist corrupt teaching.", episodes: rows([
    [1, 1, "Grow in Faith and Remember the Witness", "Readers are urged to grow in virtue, and the author recalls the transfiguration as a witness to Christ’s majesty.", "Remembered testimony and disciplined growth steady the community."],
    [2, 3, "Discernment and the Promise of the Lord’s Day", "The letter warns against exploitative teachers and explains that the apparent delay is an occasion for patience and holy living.", "Hope for the new creation encourages lives marked by peace and faithfulness."]
  ]) },
  "1 John": { description: "Assurance, truth and love in a community learning to recognize faithful life.", episodes: rows([
    [1, 2, "Walking in Light and Knowing the Advocate", "The letter invites honest confession, describes Jesus as advocate and calls readers to love one another rather than the world’s destructive desires.", "Life in the light joins truth about sin with trust in God’s forgiveness."],
    [3, 5, "Love, Discernment and Assurance", "Readers are told to test claims, love in action and trust the testimony about Jesus as they receive assurance of life.", "Love for one another is a concrete sign of knowing God and abiding in life."]
  ]) },
  "2 John": { description: "A brief appeal to walk in truth and love while discerning teaching about Christ.", episodes: rows([
    [1, 1, "Keep Walking in Truth and Love", "The elder rejoices that some are walking in truth, commands mutual love and warns against teaching that denies Jesus Christ’s coming in the flesh.", "Truth and love belong together in both welcome and discernment."]
  ]) },
  "3 John": { description: "A personal letter praising generous hospitality and challenging self-serving leadership.", episodes: rows([
    [1, 1, "Support Faithful Messengers", "The elder praises Gaius for welcoming traveling workers, contrasts him with Diotrephes and commends Demetrius.", "Hospitality becomes practical partnership in the work of truth."]
  ]) },
  Jude: { description: "A short warning to defend the faith and remain in God’s love with mercy toward others.", episodes: rows([
    [1, 1, "Contend for Faith and Show Mercy", "Jude warns about corrupt teachers, recalls examples of judgment and urges readers to build one another up in faith.", "The closing charge pairs vigilance with prayer, hope and mercy toward those who doubt."]
  ]) },
};
